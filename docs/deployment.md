# Deployment Guide

**Document status:** Approved deployment architecture  
**Implementation status:** Complete (deployment configs & helper scripts ready)  
**Verification status:** Isolated Docker smoke verified locally AND hosted HTTPS deployment verified live at `https://releaseproofcode0.duckdns.org` (AWS EC2 `ap-south-1`, Let's Encrypt TLS, MongoDB Atlas)

## 1. Architecture overview

ReleaseProof uses a modular monolith, not microservices or Kubernetes:

```text
Public Internet
      |
   DuckDNS Domain (HTTPS / TLS 1.2–1.3)
      |
   Nginx Reverse Proxy (frontend container, ports 80/443)
      |
   Express Modular Monolith (backend container, internal port 5000)
      |
   MongoDB Atlas (TLS over mongodb+srv://)
```

- **Frontend (`frontend` service, [client/Dockerfile](../client/Dockerfile)):** Multi-stage Node 24 LTS builder compiling `@releaseproof/contracts` and `@releaseproof/client` without source maps, served by `nginx:1.27-alpine` with SPA fallback, static asset headers, `/internal` denial (`404`), and `/api/` reverse proxying.
- **Backend (`backend` service, [server/Dockerfile](../server/Dockerfile)):** Multi-stage Node 24 LTS build compiling `@releaseproof/contracts` and `@releaseproof/server`, running `node --enable-source-maps server/dist/server.js` as non-root user `node` with read-only root filesystem (`tmpfs /tmp`), dropped Linux capabilities, production dependencies only, and `expose: 5000` (not published to the host).
- **Database:** MongoDB Atlas cluster (`releaseproof_prod`) with TLS required and dedicated non-admin database credentials. One backend replica only (`TRUST_PROXY_HOPS=1` and in-process startup recovery assume a single backend container).
- **Certificates (`certbot` profile service):** Official `certbot/certbot` container sharing `/var/www/certbot` (ACME webroot) and `/etc/letsencrypt` volumes with Nginx.

See [system design](architecture/system-design.md) for application request/readiness boundaries.

## 2. Infrastructure prerequisites

- **Cloud / Hosting:** AWS EC2 Ubuntu LTS VPS (22.04/24.04, 1–2 vCPU / 1–2 GB RAM recommended; review free-tier / Elastic IP costs before provisioning).
- **Domain:** Free DuckDNS subdomain (`<your-subdomain>.duckdns.org`) + DuckDNS account token stored only on EC2.
- **Database:** MongoDB Atlas cluster (`releaseproof_prod`) reachable from the EC2 public IP over TLS.
- **Local Toolchain (for building/smoke testing):** Docker Engine, Docker Compose plugin, and Node.js 24 LTS (if running local test suites outside containers).

> **Verification scope note:** Instructions marked **[Tested locally]** are executed against local Docker/Compose/Vite/Vitest/Playwright in this environment. Instructions marked **[Cloud required — unexecuted here]** require live AWS EC2, DuckDNS, and MongoDB Atlas access and have **not** been executed in this workspace.

## 3. AWS EC2 setup (`[Cloud required — unexecuted here]`)

1. Provision an Ubuntu LTS EC2 instance and allocate/assign an Elastic IP if stable DNS mapping is needed (check current AWS pricing first).
2. Configure the EC2 Security Group inbound rules strictly:
   - `22/tcp` (SSH): restrict to your operator IP CIDR (`YOUR_IP/32`), never `0.0.0.0/0`.
   - `80/tcp` (HTTP): `0.0.0.0/0` (required for ACME HTTP-01 certificate challenges and HTTP -> HTTPS redirect).
   - `443/tcp` (HTTPS): `0.0.0.0/0`.
   - Do **not** open ports `5000`, `5173`, `8080`, `8443`, or `27017` publicly.
3. Configure UFW on the Ubuntu host as defense-in-depth (`OpenSSH`, `80/tcp`, `443/tcp`), clone or copy the repository to `/opt/releaseproof`, and keep `.env.production` outside Git with `chmod 600`.

## 4. Docker and Docker Compose installation (`[Cloud required — unexecuted here]`)

On Ubuntu EC2, install Docker Engine and the Compose plugin using Docker's official APT repository:

```sh
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg git
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker "$USER"
```

Verify installation (`docker --version` and `docker compose version` verified on the local workstation).

## 5. DuckDNS configuration (`[Cloud required — unexecuted here]`)

1. Register `<your-subdomain>.duckdns.org` at DuckDNS and point it to the EC2 public IP.
2. Store credentials outside the repository on EC2 with root/operator-only permissions:

   ```sh
   sudo mkdir -p /etc/releaseproof
   sudo tee /etc/releaseproof/duckdns.env >/dev/null <<'EOF'
   DUCKDNS_SUBDOMAIN=your-subdomain
   DUCKDNS_TOKEN=your-duckdns-token
   EOF
   sudo chmod 600 /etc/releaseproof/duckdns.env
   ```

3. Use [deploy/duckdns-update.sh](../deploy/duckdns-update.sh) on a 5-minute cron schedule (`*/5 * * * * /opt/releaseproof/deploy/duckdns-update.sh >> /var/log/duckdns.log 2>&1`) if the EC2 instance does not use an Elastic IP.

## 6. MongoDB Atlas configuration (`[Cloud required — unexecuted here]`)

1. Create a cluster and target the `releaseproof_prod` database.
2. Create a dedicated non-admin database user (`readWrite` on `releaseproof_prod`). Do not use root/admin credentials.
3. Under Atlas **Network Access**, add only the EC2 public/Elastic IP (`/32`) — never `0.0.0.0/0` in production.
4. Keep TLS enabled (`mongodb+srv://...` enables TLS by default).
5. Never reuse the production Atlas URI in local development, tests, or GitHub Actions CI.

## 7. Environment variable configuration

Copy [`.env.production.example`](../.env.production.example) to `.env.production` (`chmod 600 .env.production`; ignored by [`.gitignore`](../.gitignore)):

- `RELEASEPROOF_DOMAIN`: `<your-subdomain>.duckdns.org` (without `https://`)
- `NODE_ENV=production`
- `PORT=5000`
- `TRUST_PROXY_HOPS=1` (enforced by [env.ts](../server/src/config/env.ts) in production; matches 1 Nginx hop)
- `APP_ORIGIN=https://<your-subdomain>.duckdns.org` (enforced `https://` in production)
- `MONGODB_URI=mongodb+srv://...` (validated against `^mongodb(\+srv)?:\/\/`)
- `JWT_SECRET`: random >= 32-byte secret (`openssl rand -hex 32`); the example secret is rejected in production
- `DEMO_TARGETS_ENABLED=true` only for controlled assessment demos (internal to Docker network; Nginx blocks `/internal`)
- `DEMO_TARGET_BASE_URL=http://backend:5000/internal/demo-targets`
- `ALLOWED_PUBLIC_TARGET_BASE_URLS=` (empty unless operators deliberately allowlist exact public HTTPS base URLs)
- `LOG_LEVEL=info`

Do not commit `.env.production`, Atlas credentials, DuckDNS tokens, SSH keys, or TLS private keys.

## 8. Deployment commands

### Production deployment (`[Cloud required — unexecuted here]`)

Run from the repository root on EC2 after `.env.production` is in place:

```sh
docker compose --env-file .env.production build
docker compose --env-file .env.production up -d
```

### Local isolated Docker validation (`[Tested locally]`)

Using [docker-compose.smoke.yml](../docker-compose.smoke.yml) with an ephemeral local `mongo` container (disposable ports `127.0.0.1:8080` and `127.0.0.1:8443`, isolated from Atlas):

```sh
docker compose -f docker-compose.yml -f docker-compose.smoke.yml config
docker compose -f docker-compose.yml -f docker-compose.smoke.yml up -d --build
```

Clean up after smoke checks:

```sh
docker compose -f docker-compose.yml -f docker-compose.smoke.yml down -v
```

## 9. Nginx configuration

Nginx behavior is configured in [nginx/nginx.conf](../nginx/nginx.conf), [nginx/snippets/](../nginx/snippets), [nginx/templates/](../nginx/templates), and selected dynamically at container startup by [25-select-tls-config.sh](../nginx/docker-entrypoint.d/25-select-tls-config.sh):

- **Static SPA & asset hardening ([app-routes.conf](../nginx/snippets/app-routes.conf)):** Serves `/usr/share/nginx/html` with `try_files $uri $uri/ /index.html;`, `no-store` for `index.html`, immutable cache for `/assets/`, and `server_tokens off;`.
- **Internal & secret blocking:** Explicitly returns `404` for `/internal` (`/internal/demo-targets/...`), dotfiles (`/\.(?!well-known)`), and `*.map` source map requests; client source maps are removed during the build stage.
- **API proxy ([proxy-api.conf](../nginx/snippets/proxy-api.conf)):** Proxies `/api/` to `http://backend:5000` with `client_max_body_size 64k`, `proxy_read_timeout 15s`, `proxy_send_timeout 15s`, `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`, and `X-Request-Id`.
- **Two-stage TLS selection:** Uses [http.conf.template](../nginx/templates/http.conf.template) until `/etc/letsencrypt/live/${RELEASEPROOF_DOMAIN}/{fullchain,privkey}.pem` exist, then automatically enables [https.conf.template](../nginx/templates/https.conf.template) (port `80` redirects to HTTPS except `/.well-known/acme-challenge/`, port `443` enables TLS 1.2/1.3 and `Strict-Transport-Security`).
- **Loopback container health:** `/nginx-health` is restricted with `allow 127.0.0.1; deny all;` for Docker healthchecks only.
- **Bounded persistent logs:** Nginx (`access.log -> /dev/stdout`, `error.log -> /dev/stderr`) and backend Pino logs stream through Docker's bounded `json-file` driver (`max-size: 10m`, `max-file: 5`) for persistent host-retained logs without unbounded disk growth.

## 10. HTTPS certificate setup and renewal (`[Cloud required — unexecuted here]`)

1. Run [deploy/certbot-init.sh](../deploy/certbot-init.sh) once DNS resolves to the EC2 IP:

   ```sh
   ./deploy/certbot-init.sh <your-subdomain>.duckdns.org <you@example.com>
   ```

   This starts `backend` and `frontend` in HTTP ACME mode, obtains the Let's Encrypt certificate via Certbot webroot (`/var/www/certbot`), and restarts `frontend` so TLS 1.2/1.3 and HSTS activate automatically.

2. Configure automated renewal (systemd timer or root cron) twice daily:

   ```sh
   0 3,15 * * * cd /opt/releaseproof && docker compose --env-file .env.production --profile certbot run --rm certbot renew --webroot --webroot-path /var/www/certbot --quiet && docker compose --env-file .env.production restart frontend
   ```

## 11. Application health verification

### Hosted verification (`[Cloud required — unexecuted here]`)

Run [deploy/verify-deployed.sh](../deploy/verify-deployed.sh):

```sh
./deploy/verify-deployed.sh <your-subdomain>.duckdns.org
```

Verify manually in a browser over `https://<your-subdomain>.duckdns.org`:

- Registration/login issues `releaseproof_session` with `HttpOnly`, `SameSite=Strict`, and `Secure`.
- Creating a service/release and running a healthy demo check persists across page reload (proving Atlas persistence).
- `https://<your-subdomain>.duckdns.org/internal/demo-targets/healthy/health` returns `404`.
- Direct access to port `5000` times out / is refused.

### Isolated smoke verification (`[Tested locally]`)

Verified locally against [docker-compose.smoke.yml](../docker-compose.smoke.yml): multi-stage `server/Dockerfile` and `client/Dockerfile` builds, nonroot `uid=1000(node)` read-only backend, zero frontend source maps or secrets, `nginx -t` (both HTTP bootstrap and HTTPS TLS configs), `/api/health`, `/internal` denial (`404`), closed port `5000`, HTTP->HTTPS redirect (`301`), single `Strict-Transport-Security` header, `HttpOnly; Secure; SameSite=Strict` session cookies, and end-to-end internal demo readiness execution.

## 12. Updating and restarting the application

```sh
git pull --ff-only origin main
docker compose --env-file .env.production build
docker compose --env-file .env.production up -d
docker compose --env-file .env.production ps
```

Startup runs database ping checks, reconciles any interrupted `running` runs from the previous backend process (`recoverInterruptedRuns()`), and verifies non-destructive indexes before serving traffic (`stop_grace_period: 15s` on `backend`).

## 13. Backup and recovery considerations

- **MongoDB Atlas:** Enable Atlas continuous backups or scheduled snapshots for `releaseproof_prod`; export `releases`, `services`, `runs`, and `users` metadata cleanly when migrating (never log or store plaintext run configuration values, which are not persisted).
- **Certificate & host state:** `/etc/letsencrypt` lives in the named `letsencrypt_certs` volume (`certbot_www` for ACME challenges); back up `.env.production` and `/etc/releaseproof/duckdns.env` securely outside Git (password manager/KMS) so an EC2 replacement can be reprovisioned quickly.
- **Interrupted runs:** Application restart automatically reconciles stale `running` verification runs to `error` on boot without data loss.

## 14. Troubleshooting

| Symptom                                                | Likely cause                                                                                                                                               | Check / Resolution                                                                                                                         |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Backend container exits immediately (`startup_failed`) | Missing or invalid env variable in `.env.production` (`APP_ORIGIN` not `https://`, `TRUST_PROXY_HOPS != 1`, short/example `JWT_SECRET`, bad `MONGODB_URI`) | `docker compose --env-file .env.production logs backend` — verify `.env.production` matches Section 7                                      |
| Backend unhealthy (`503 DATABASE_UNAVAILABLE`)         | Atlas IP allowlist missing EC2 IP, bad Atlas user/password encoding, or DNS/TLS blocked                                                                    | Check Atlas Network Access allowlist & URL-encoded password; inspect `backend` logs for `database_connection_failed`                       |
| `403 ORIGIN_REJECTED` on login/register/mutations      | `APP_ORIGIN` in `.env.production` does not match browser `Origin` (e.g., `http://` vs `https://` or port mismatch)                                         | Set `APP_ORIGIN=https://<exact-domain>` and verify `Host` / `X-Forwarded-Proto` in Nginx                                                   |
| Certbot ACME challenge fails (`404` / timeout)         | Port `80` closed in EC2 SG/UFW, or DuckDNS IP mismatch                                                                                                     | Confirm `curl -I http://<domain>/.well-known/acme-challenge/test` reaches Nginx and `dig +short <domain>` matches EC2 IP                   |
| Nginx fails TLS config or stays HTTP-only              | Certificate files missing under `/etc/letsencrypt/live/<domain>/` or wrong `RELEASEPROOF_DOMAIN`                                                           | Inspect `docker compose --env-file .env.production exec frontend ls /etc/letsencrypt/live` and restart `frontend` after `certbot` succeeds |

# Deployment Guide

**Document status:** Approved design  
**Implementation status:** Not started  
**Verification status:** Not started

## Approved topology

ReleaseProof uses a modular monolith, not microservices.

- Development: Vite, `tsx`, local MongoDB, and contracts watchers in Docker Compose.
- Production: one Nginx container serving the React build and proxying `/api`, one compiled Express backend, and MongoDB Atlas.
- AWS EC2 hosts the production containers.
- DuckDNS supplies the public hostname.
- Let’s Encrypt supplies HTTPS certificates.
- Kubernetes is not used.

See [system design](architecture/system-design.md) for the application diagram.

## Build requirements

- Node.js 24 LTS.
- Root `npm ci` using the committed lockfile.
- Contracts compile before client and server consumers.
- Backend production execution is `node --enable-source-maps server/dist/server.js` from the runtime workspace root.
- Production backend images contain compiled contracts and server output, production dependencies, and no required TypeScript source.
- The backend runs as nonroot.

## Environment

Production configuration must provide:

- `NODE_ENV=production`
- `APP_ORIGIN=https://<chosen-host>.duckdns.org`
- Atlas `MONGODB_URI`
- A random JWT secret of at least 32 bytes
- `DEMO_TARGETS_ENABLED=true` only for the controlled assessment demo
- `DEMO_TARGET_BASE_URL=http://backend:5000/internal/demo-targets`
- An empty public-target allowlist unless an operator deliberately configures approved HTTPS bases
- One trusted proxy hop

Do not commit `.env.production`, Atlas credentials, DuckDNS tokens, SSH keys, or certificate material.

## EC2

1. Use a supported Ubuntu LTS instance and review current instance/public-IP costs.
2. Install Docker Engine, Compose, and Certbot.
3. Restrict inbound access to SSH from the developer IP and public ports 80/443.
4. Do not expose ports 5000, 5173, or 27017.
5. Run one backend replica; multiple replicas are unsupported.

## MongoDB Atlas

1. Create the `releaseproof_prod` database.
2. Use a dedicated non-admin database user.
3. Restrict network access to the EC2 public IP.
4. Require TLS.
5. Never use the production URI for tests or CI.

## DuckDNS and HTTPS

1. Register an available hostname and point it to the EC2 address.
2. Store the DuckDNS token only on EC2 with restricted permissions.
3. Configure periodic address updates.
4. Start Nginx with the ACME webroot configuration.
5. Issue a certificate for the exact hostname using Certbot webroot mode.
6. Enable HTTPS, HTTP-to-HTTPS redirect, TLS 1.2/1.3, and HSTS only after HTTPS works.
7. Configure and test renewal with a proxy reload/restart hook.

## Nginx behavior

- Serve compiled React assets and SPA fallback.
- Proxy `/api` to `backend:5000`.
- Deny `/internal`.
- Forward Host, protocol, client IP, and request ID safely.
- Use the approved 64 KB request-body and 15-second API read-timeout limits.
- Do not serve source maps, environment files, or backend source.

## Verification separation

An isolated Docker smoke test uses disposable infrastructure and proves only image startup, compiled imports, health behavior, and controlled demo execution. It does not prove Atlas, DuckDNS, EC2, or HTTPS.

Hosted verification separately checks DNS, certificates, Secure cookies, Atlas persistence, demo workflows, internal-route denial, closed backend ports, and restart behavior.

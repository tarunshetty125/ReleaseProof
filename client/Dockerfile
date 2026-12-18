# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS builder
WORKDIR /app

ARG VITE_DEMO_TARGET_BASE_URL=http://backend:5000/internal/demo-targets
ENV VITE_DEMO_TARGET_BASE_URL=${VITE_DEMO_TARGET_BASE_URL}

COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/package.json
COPY client/package.json client/package.json
COPY server/package.json server/package.json

RUN npm ci -w @releaseproof/contracts -w @releaseproof/client --include-workspace-root

COPY tsconfig.base.json ./
COPY packages/contracts/ packages/contracts/
COPY client/ client/

RUN npm run build --workspace @releaseproof/contracts \
 && npm run build --workspace @releaseproof/client \
 && find /app/client/dist -name '*.map' -delete

FROM nginx:1.27-alpine AS runtime

RUN rm -f /etc/nginx/conf.d/default.conf \
 && mkdir -p /var/www/certbot /etc/nginx/snippets /etc/nginx/templates-src /var/log/nginx

COPY --from=builder /app/client/dist /usr/share/nginx/html
COPY nginx/nginx.conf /etc/nginx/nginx.conf
COPY nginx/snippets/ /etc/nginx/snippets/
COPY nginx/templates/ /etc/nginx/templates-src/
COPY nginx/docker-entrypoint.d/25-select-tls-config.sh /docker-entrypoint.d/25-select-tls-config.sh

RUN chmod +x /docker-entrypoint.d/25-select-tls-config.sh

EXPOSE 80 443

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1/nginx-health"]

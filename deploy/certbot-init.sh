#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 2 ]]; then
  echo "Usage: $0 <duckdns-domain> <acme-email>" >&2
  exit 1
fi

DOMAIN="$1"
EMAIL="$2"
ENV_FILE="${ENV_FILE:-.env.production}"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "Missing environment file: ${ENV_FILE}" >&2
  exit 1
fi

docker compose --env-file "${ENV_FILE}" up -d backend frontend
docker compose --env-file "${ENV_FILE}" --profile certbot run -T --rm certbot certonly \
  --webroot \
  --webroot-path /var/www/certbot \
  --email "${EMAIL}" \
  --agree-tos \
  --no-eff-email \
  --non-interactive \
  -d "${DOMAIN}"

docker compose --env-file "${ENV_FILE}" restart frontend
echo "TLS enabled for https://${DOMAIN}"

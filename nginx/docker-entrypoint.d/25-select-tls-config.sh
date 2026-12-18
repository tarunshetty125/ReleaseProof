#!/bin/sh
set -eu

DOMAIN="${RELEASEPROOF_DOMAIN:-localhost}"
case "${DOMAIN}" in
  *[!A-Za-z0-9.-]*|"")
    echo "Invalid RELEASEPROOF_DOMAIN value." >&2
    exit 1
    ;;
esac

export RELEASEPROOF_DOMAIN="${DOMAIN}"

CERT_DIR="/etc/letsencrypt/live/${DOMAIN}"
if [ -f "${CERT_DIR}/fullchain.pem" ] && [ -f "${CERT_DIR}/privkey.pem" ]; then
  printf 'add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;\n' > /etc/nginx/snippets/hsts.conf
  envsubst '${RELEASEPROOF_DOMAIN}' < /etc/nginx/templates-src/https.conf.template > /etc/nginx/conf.d/default.conf
  echo "Nginx configured for HTTPS (${DOMAIN})."
else
  printf '# HSTS inactive until TLS certificates exist\n' > /etc/nginx/snippets/hsts.conf
  envsubst '${RELEASEPROOF_DOMAIN}' < /etc/nginx/templates-src/http.conf.template > /etc/nginx/conf.d/default.conf
  echo "Nginx configured for HTTP ACME bootstrap (${DOMAIN})."
fi

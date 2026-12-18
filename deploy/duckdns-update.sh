#!/usr/bin/env bash
set -euo pipefail

# Reads DUCKDNS_SUBDOMAIN and DUCKDNS_TOKEN from /etc/releaseproof/duckdns.env (chmod 600).
ENV_FILE="${DUCKDNS_ENV_FILE:-/etc/releaseproof/duckdns.env}"
if [[ ! -r "${ENV_FILE}" ]]; then
  echo "DuckDNS environment file not readable: ${ENV_FILE}" >&2
  exit 1
fi

# shellcheck disable=SC1090
source "${ENV_FILE}"

if [[ -z "${DUCKDNS_SUBDOMAIN:-}" || -z "${DUCKDNS_TOKEN:-}" ]]; then
  echo "DUCKDNS_SUBDOMAIN and DUCKDNS_TOKEN must be set in ${ENV_FILE}." >&2
  exit 1
fi

RESPONSE="$(
  curl --silent --show-error --fail --max-time 15 \
    "https://www.duckdns.org/update?domains=${DUCKDNS_SUBDOMAIN}&token=${DUCKDNS_TOKEN}&ip="
)"

if [[ "${RESPONSE}" != "OK" ]]; then
  echo "DuckDNS update failed with response: ${RESPONSE}" >&2
  exit 1
fi

echo "DuckDNS record updated for ${DUCKDNS_SUBDOMAIN}.duckdns.org"

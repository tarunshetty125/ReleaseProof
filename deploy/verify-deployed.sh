#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 <duckdns-domain>" >&2
  exit 1
fi

DOMAIN="$1"
BASE_URL="https://${DOMAIN}"

echo "1. Checking HTTP -> HTTPS redirect..."
HTTP_CODE="$(curl --silent --output /dev/null --write-out "%{http_code}" "http://${DOMAIN}/")"
if [[ "${HTTP_CODE}" != "301" ]]; then
  echo "Expected HTTP 301 redirect, got ${HTTP_CODE}" >&2
  exit 1
fi

echo "2. Checking frontend HTTPS headers and SPA response..."
HEADERS="$(curl --silent --show-error --head --fail "${BASE_URL}/")"
echo "${HEADERS}" | grep -iq "strict-transport-security"

echo "3. Checking production /api/health..."
HEALTH_BODY="$(curl --silent --show-error --fail "${BASE_URL}/api/health")"
echo "${HEALTH_BODY}" | grep -q '"status":"ok"'
echo "${HEALTH_BODY}" | grep -q '"database":"up"'

echo "4. Verifying public /internal routes are denied..."
INTERNAL_CODE="$(curl --silent --output /dev/null --write-out "%{http_code}" "${BASE_URL}/internal/demo-targets/healthy/health")"
if [[ "${INTERNAL_CODE}" != "404" ]]; then
  echo "Expected 404 for public /internal route, got ${INTERNAL_CODE}" >&2
  exit 1
fi

echo "5. Verifying backend port 5000 is not directly reachable..."
if curl --silent --connect-timeout 3 --max-time 5 "http://${DOMAIN}:5000/api/health" >/dev/null 2>&1; then
  echo "SECURITY FAILURE: Port 5000 is exposed publicly!" >&2
  exit 1
fi

echo "All hosted HTTPS checks passed for ${BASE_URL}."

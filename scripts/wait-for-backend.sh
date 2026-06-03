#!/usr/bin/env bash
# Block until FastAPI /api/health returns 200, then exit 0.
# Used by `dev:all` to gate Vite startup so the proxy never fires
# requests against a not-yet-listening :8200.
set -euo pipefail

URL="${HEALTH_URL:-http://127.0.0.1:8200/api/health}"
TIMEOUT="${HEALTH_TIMEOUT:-60}"
INTERVAL="${HEALTH_INTERVAL:-0.25}"

echo "[wait] polling ${URL} (timeout ${TIMEOUT}s)"
deadline=$(( $(date +%s) + TIMEOUT ))

while :; do
  if curl -fsS -o /dev/null --max-time 2 "$URL"; then
    echo "[wait] backend ready"
    exit 0
  fi
  if (( $(date +%s) >= deadline )); then
    echo "[wait] timeout waiting for ${URL}" >&2
    exit 1
  fi
  sleep "$INTERVAL"
done

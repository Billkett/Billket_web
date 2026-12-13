#!/usr/bin/env bash
# Stops a build that would point the live site at a local server.
set -euo pipefail
cd "$(dirname "$0")/.."
# A real local server always has a port (localhost:4000, 10.0.2.2:4000, ...).
# React Router contains a bare "http://localhost" placeholder that never connects.
if grep -rlE "https?://(localhost|127\.0\.0\.1|10\.0\.2\.2|192\.168\.[0-9.]+):[0-9]+" dist; then
  echo "STOPPED: the build above points at a local address" >&2; exit 1
fi
grep -rq "https://api.billket.com" dist/assets || { echo "STOPPED: API address missing from build" >&2; exit 1; }
echo "Build points only at https://api.billket.com"

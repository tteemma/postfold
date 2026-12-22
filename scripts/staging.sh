#!/usr/bin/env bash
set -euo pipefail
export TEST_IMAGE=${1:?test image required}
export TEST_SECRET="$(openssl rand -hex 32)"
export TLS_DIR="$(mktemp -d)"
project="pftls$(openssl rand -hex 6)"
compose_tls(){ docker compose --env-file /dev/null -p "$project" -f tests/load/compose.yaml -f tests/load/tls.yaml "$@"; }
trap 'compose_tls down -v; rm -f "$TLS_DIR/fullchain.pem" "$TLS_DIR/privkey.pem"; rmdir "$TLS_DIR"' EXIT
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj '/CN=localhost' -addext 'subjectAltName=DNS:localhost' -keyout "$TLS_DIR/privkey.pem" -out "$TLS_DIR/fullchain.pem"
compose_tls up --wait
port=$(compose_tls port edge 443 | cut -d: -f2)
probe(){ curl --noproxy '*' --cacert "$TLS_DIR/fullchain.pem" --resolve "localhost:$port:127.0.0.1" --max-time 10 --retry 4 --retry-all-errors -fsS "https://localhost:$port$1"; }
probe /api/ready | grep -F '"ready"'
probe /post-1 | grep -F 'Post title 1' >/dev/null
probe /post-1-comments | grep -F 'Comment 0' >/dev/null
compose_tls exec -T edge nginx -t

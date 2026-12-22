#!/usr/bin/env bash
set -euo pipefail

container=$(docker run -d -p 127.0.0.1::3000 \
    --mount "type=bind,source=$PWD/tests/api.mjs,target=/tmp/api.mjs,readonly" \
    -e POSTFOLD_JWT_SECRET="$(openssl rand -hex 32)" \
    -e POSTS_ORIGIN=http://127.0.0.1:3217 \
    -e S3_ENDPOINT=http://127.0.0.1:3217 -e S3_BUCKET=fixtures \
    -e AWS_REGION=us-east-1 -e AWS_ACCESS_KEY_ID=fixture -e AWS_SECRET_ACCESS_KEY=fixture \
    "${1:-postfold:ci}")
trap 'docker rm -f "$container" >/dev/null' EXIT
trap 'docker logs "$container"' ERR

docker exec -d "$container" node /tmp/api.mjs
url="http://$(docker port "$container" 3000/tcp)"
curl --fail --silent --show-error --retry 10 --retry-all-errors --retry-delay 1 --max-time 15 "$url/api/health" | grep -F '"status":"ok"' >/dev/null
curl --fail --silent --show-error --max-time 10 "$url/api/ready" | grep -F '"status":"ready"' >/dev/null
curl --fail --silent --show-error --retry 10 --retry-all-errors --retry-delay 1 --max-time 15 "$url/api/covers/1" -o /dev/null
curl --fail --silent --show-error --max-time 20 "$url/post-1" | grep -F 'Post title 1' >/dev/null
curl --fail --silent --show-error --max-time 20 "$url/post-1-comments" | grep -F 'Comment 0' >/dev/null

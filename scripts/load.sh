#!/usr/bin/env bash
set -euo pipefail
export TEST_IMAGE=${1:?local test image required} PROFILE=${2:-smoke}
export TEST_SECRET="$(openssl rand -hex 32)"
project="pfload$(openssl rand -hex 6)"
compose_load(){ docker compose --env-file /dev/null -p "$project" -f tests/load/compose.yaml "$@"; }
trap 'compose_load down -v --remove-orphans' EXIT
docker image inspect "$TEST_IMAGE" >/dev/null
compose_load up --pull never --wait app
compose_load run --rm --name "$project-k6" load &
pid=$!
while kill -0 "$pid" 2>/dev/null; do
    if [ "$(df -Pk . | awk 'END{print $4}')" -lt 4194304 ]; then
        echo "Stopping load test: less than 4 GiB available" >&2
        docker stop "$project-k6" || true
        exit 1
    fi
    sleep 5
done
wait "$pid"

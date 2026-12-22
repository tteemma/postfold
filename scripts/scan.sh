#!/usr/bin/env bash
set -euo pipefail
dir=$(mktemp -d)
trap 'rm -f "$dir/image.tar"; rmdir "$dir"' EXIT
docker save "${1:?local test image required}" > "$dir/image.tar"
docker run --rm -v "$dir:/scan:ro" aquasec/trivy@sha256:bcc376de8d77cfe086a917230e818dc9f8528e3c852f7b1aff648949b6258d1c image   --disable-telemetry --skip-version-check --scanners vuln --severity CRITICAL,HIGH --exit-code 1 --input /scan/image.tar

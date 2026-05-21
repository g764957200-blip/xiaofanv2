#!/usr/bin/env bash
# Run on the WSL host. Refreshes .sandcastle/issues-snapshot.json for the planner.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${ROOT}/.sandcastle/issues-snapshot.json"
REPO="${GITHUB_REPO:-g764957200-blip/xiaofanv2}"
ENV_FILE="${ROOT}/.sandcastle/.env"

cd "${ROOT}"

# Never let a broken shell proxy override direct access (WSL TUN is often enough).
unset HTTPS_PROXY HTTP_PROXY ALL_PROXY https_proxy http_proxy all_proxy

if [[ -f "${ENV_FILE}" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "${ENV_FILE}"
  set +a
fi

if ! gh issue list \
  --repo "${REPO}" \
  --state open \
  --label Sandcastle \
  --json number,title,labels \
  --limit 50 \
  --jq '[.[] | {number, title, labels: [.labels[].name]}]' \
  > "${OUT}.tmp"; then
  echo "gh failed (network/proxy?). Keeping existing ${OUT}" >&2
  rm -f "${OUT}.tmp"
  if [[ -f "${OUT}" ]]; then
    exit 0
  fi
  echo "No snapshot fallback. Set HTTPS_PROXY in .sandcastle/.env and retry." >&2
  exit 1
fi

mv "${OUT}.tmp" "${OUT}"
echo "Wrote ${OUT} ($(wc -c < "${OUT}") bytes)"

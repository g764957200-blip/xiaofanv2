#!/usr/bin/env bash
# Quick checks before npm run sandcastle
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="${ROOT}/.sandcastle/.env"
IMAGE="${SANDCASTLE_IMAGE:-sandcastle:xiaofanv2}"

cd "${ROOT}"
[[ -f "${ENV_FILE}" ]] && set -a && source "${ENV_FILE}" && set +a

unset HTTPS_PROXY HTTP_PROXY ALL_PROXY https_proxy http_proxy all_proxy

echo "== WSL host =="
WIN_HOST="$(grep -m1 '^nameserver ' /etc/resolv.conf 2>/dev/null | awk '{print $2}' || true)"
echo "Windows host (from resolv.conf): ${WIN_HOST:-unknown}"
echo "HTTPS_PROXY=${HTTPS_PROXY:-<unset>}"
echo "CURSOR_API_KEY=${CURSOR_API_KEY:+set}${CURSOR_API_KEY:-<unset>}"
echo "GH_TOKEN=${GH_TOKEN:+set}${GH_TOKEN:-<unset>}"

GH_IP="$(getent ahostsv4 api.github.com 2>/dev/null | awk '{print $1; exit}' || true)"
if [[ "${GH_IP}" == 198.18.* ]]; then
  echo ""
  echo "!! Clash fake-ip DNS (198.18.x.x) — gh/agent often fail until proxy or DNS is fixed"
  echo "   1) Clash: enable「允许局域网 / Allow LAN」, note HTTP port (e.g. 7890)"
  echo "   2) WSL test: bash -c 'echo >/dev/tcp/${WIN_HOST:-10.255.255.254}/7890'"
  echo "   3) If open, add to .sandcastle/.env: HTTPS_PROXY=http://${WIN_HOST}:7890"
  echo "   Or disable Clash TUN for WSL / use real DNS (see README Sandcastle section)"
fi

if [[ -n "${WIN_HOST}" ]]; then
  if bash -c "echo >/dev/tcp/${WIN_HOST}/7890" 2>/dev/null; then
    echo "Clash HTTP port ${WIN_HOST}:7890: open"
  else
    echo "Clash HTTP port ${WIN_HOST}:7890: closed (enable Allow LAN or fix port)"
  fi
fi

echo ""
echo "== GitHub (gh) =="
if timeout 12 gh api user -q .login 2>/dev/null; then
  echo "gh: OK"
else
  echo "gh: FAILED (snapshot fetch will keep issues-snapshot.json)"
fi

echo ""
echo "== Host Cursor CLI =="
if command -v agent >/dev/null; then
  if timeout 15 agent --list-models 2>/dev/null | head -1 | grep -q .; then
    echo "agent --list-models: OK"
  else
    echo "agent --list-models: FAILED"
  fi
  if timeout 45 agent -p "reply OK" --model auto --trust --output-format text 2>&1 | grep -qiE '^(OK|ok)'; then
    echo "agent -p (sandcastle uses this): OK"
  else
    echo "agent -p: FAILED — Sandcastle will show 'Connection stalled' until API path works"
    timeout 45 agent -p "reply OK" --model auto --trust 2>&1 | head -3 || true
  fi
else
  echo "agent CLI not on PATH"
fi

echo ""
echo "== Git worktree in Docker (UID 1000, ADR-0006 mounts) =="
WT="${ROOT}/.sandcastle/worktrees/_doctor-wt"
BR="sandcastle/_doctor-wt"
git worktree remove --force "${WT}" 2>/dev/null || true
git branch -D "${BR}" 2>/dev/null || true
git worktree add -b "${BR}" "${WT}" HEAD >/dev/null
TMPGIT="$(mktemp)"
echo "gitdir: /.sandcastle-parent-git/worktrees/_doctor-wt" >"${TMPGIT}"
chmod a+r "${TMPGIT}"
if docker run --rm --network host --entrypoint bash \
  -v "${WT}:/home/agent/workspace" \
  -v "${ROOT}/.git:/.sandcastle-parent-git" \
  -v "${TMPGIT}:/home/agent/workspace/.git:ro" \
  -u 1000:1000 "${IMAGE}" -lc \
  'git config --global --add safe.directory /home/agent/workspace && git -C /home/agent/workspace rev-parse --abbrev-ref HEAD' 2>&1; then
  echo "worktree git: OK"
else
  echo "worktree git: FAILED (repo under /root needs Sandcastle git mount patch)"
fi
git worktree remove --force "${WT}" 2>/dev/null || true
git branch -D "${BR}" 2>/dev/null || true
rm -f "${TMPGIT}"

echo ""
echo "== Docker (network=host) Cursor reachability =="
docker run --rm --network host --entrypoint bash \
  -e CURSOR_API_KEY="${CURSOR_API_KEY:-}" \
  -e HTTPS_PROXY="${HTTPS_PROXY:-}" \
  -e HTTP_PROXY="${HTTP_PROXY:-}" \
  "${IMAGE}" -lc 'curl -sS -o /dev/null -w "api2.cursor.sh %{http_code}\n" --connect-timeout 10 https://api2.cursor.sh || true'

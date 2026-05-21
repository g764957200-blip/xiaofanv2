#!/usr/bin/env bash
set -euo pipefail

WS="/home/agent/workspace"

# Worktree sandboxes: verify git metadata is visible before agents run git commands.
if [[ -f "${WS}/.git" ]]; then
  gitdir="$(sed -n 's/^gitdir: //p' "${WS}/.git" | tr -d '\r')"
  if [[ -n "${gitdir}" && ! -e "${gitdir}" ]]; then
    echo "bootstrap: missing gitdir ${gitdir} — run npm run sandcastle:clean on host" >&2
    exit 1
  fi
fi

git config --global --add safe.directory "${WS}" 2>/dev/null || true

if ! touch "${WS}/.sandcastle-write-test" 2>/dev/null; then
  echo "bootstrap: ${WS} is not writable by UID $(id -u) — run sandcastle from host with onWorktreeReady chown" >&2
  exit 1
fi
rm -f "${WS}/.sandcastle-write-test"

exit 0

#!/usr/bin/env bash
# Run on the WSL host before Sandcastle (root + container UID 1000 workflow).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
AGENT_UID="${SANDCASTLE_AGENT_UID:-1000}"
AGENT_GID="${SANDCASTLE_AGENT_GID:-1000}"

cd "${ROOT}"

# Main repo must stay owned by the host user running npm (usually root in WSL).
# Only worktrees get chown to AGENT_UID in main.mts host.onWorktreeReady.
repo_uid="$(stat -c '%u' "${ROOT}")"
host_uid="$(id -u)"
if [[ "${repo_uid}" == "${AGENT_UID}" && "${host_uid}" != "${AGENT_UID}" ]]; then
  echo "ensure-host-git: restoring ${ROOT} ownership to ${host_uid} (was ${AGENT_UID})" >&2
  chown -R "${host_uid}:$(id -g)" "${ROOT}"
fi

git config --global --add safe.directory "${ROOT}" 2>/dev/null || true
# Worktrees are chown 1000 for Docker; host Sandcastle still runs git as root.
if [[ "$(id -u)" = "0" ]]; then
  git config --global --add safe.directory '*' 2>/dev/null || true
fi

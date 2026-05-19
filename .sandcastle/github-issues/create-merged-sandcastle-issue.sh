#!/usr/bin/env bash
# Create one consolidated bug issue on Yibeibankaishui/sandcastle
#
# Fine-grained PAT (github_pat_*) CANNOT create issues on others' repos → use one of:
#   A) Classic PAT with public_repo → export GH_TOKEN=ghp_...
#   B) gh OAuth (recommended): unset GH_TOKEN && gh auth login
#
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
BODY_FILE="$(dirname "$0")/00-merged-all-bugs.md"
REPO="Yibeibankaishui/sandcastle"
TITLE="[Field Report] WSL2 root + Docker init — 8 bugs consolidated"

[[ -f "$BODY_FILE" ]] || { echo "Missing $BODY_FILE"; exit 1; }

if ! command -v gh >/dev/null 2>&1; then
  echo "Install gh: sudo apt install gh"
  exit 1
fi

# If GH_TOKEN is fine-grained, it blocks cross-repo issue create. Prefer gh session.
if [[ -n "${GH_TOKEN:-}" ]] && [[ "$GH_TOKEN" == github_pat_* ]]; then
  echo "Note: Fine-grained PAT cannot open issues on $REPO."
  echo "Trying gh without GH_TOKEN (uses gh auth login OAuth)..."
  unset GH_TOKEN
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "Run: gh auth login"
  echo "Then re-run this script."
  exit 1
fi

gh issue create --repo "$REPO" \
  --title "$TITLE" \
  --body-file "$BODY_FILE" \
  --label bug

echo "Done: https://github.com/$REPO/issues"

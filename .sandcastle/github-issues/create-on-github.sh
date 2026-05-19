#!/usr/bin/env bash
# Create Sandcastle Docker init bug reports on GitHub Issues.
# Run from project root (network to api.github.com required):
#   bash .sandcastle/github-issues/create-on-github.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
BODY_DIR="$(dirname "$0")"
# Target repo: owner/name (e.g. Yibeibaikaishui/their-repo). Override via GITHUB_REPO or REPO env.
REPO="${GITHUB_REPO:-${REPO:-g764957200-blip/xiaofanv2}}"
if [[ "$REPO" != */* ]]; then
  echo "ERROR: REPO must be 'owner/repo', not just '$REPO'."
  echo "Example: GITHUB_REPO=Yibeibaikaishui/sandcastle bash $0"
  exit 1
fi
GH_TOKEN=$(grep -E '^GH_TOKEN=' .sandcastle/.env | cut -d= -f2- | tr -d '"' | tr -d "'")
[[ -n "$GH_TOKEN" ]] || { echo "GH_TOKEN missing in .sandcastle/.env"; exit 1; }

echo "Checking GitHub token..."
auth_code=$(curl -sS --connect-timeout 90 --max-time 180 -o /tmp/gh_auth.json -w "%{http_code}" \
  -H "Authorization: Bearer $GH_TOKEN" \
  -H "Accept: application/vnd.github+json" \
  "https://api.github.com/user")
if [[ "$auth_code" != "200" ]]; then
  echo "ERROR: GitHub token invalid (HTTP $auth_code)."
  cat /tmp/gh_auth.json 2>/dev/null || true
  echo ""
  echo "Update GH_TOKEN in .sandcastle/.env (Issues: Read and write on ${REPO})."
  exit 1
fi
echo "Token OK ($(python3 -c "import json; print(json.load(open('/tmp/gh_auth.json'))['login'])"))"
echo "Target repo: ${REPO}"

api() {
  local method="$1" path="$2"
  shift 2
  curl -sS --connect-timeout 90 --max-time 180 -X "$method" \
    -H "Authorization: Bearer $GH_TOKEN" \
    -H "Accept: application/vnd.github+json" \
    -H "Content-Type: application/json" \
    "https://api.github.com/repos/${REPO}${path}" \
    "$@"
}

create_issue() {
  local title="$1" body_file="$2"
  python3 -c "
import json, sys
print(json.dumps({
  'title': sys.argv[1],
  'body': open(sys.argv[2], encoding='utf-8').read(),
  'labels': ['bug', 'Sandcastle', 'documentation'],
}))
" "$title" "$body_file" | api POST "/issues" -d @- | python3 -c "
import json, sys
raw = sys.stdin.read()
try:
  d = json.loads(raw)
except json.JSONDecodeError:
  print('ERROR: empty or invalid API response (network timeout?)', file=sys.stderr)
  sys.exit(1)
if 'number' not in d:
  print(d, file=sys.stderr)
  sys.exit(1)
print(d['number'], d['html_url'])
"
}

if ! api GET "/labels/Sandcastle" 2>/dev/null | grep -q '"name": "Sandcastle"'; then
  api POST "/labels" -d '{"name":"Sandcastle","color":"1D76DB","description":"Sandcastle agent backlog"}' >/dev/null
  echo "Created label: Sandcastle"
fi

mapfile -t ISSUES < <(printf '%s\n' \
  "01-bug-uid-mismatch.md|[Sandcastle Docker Init] Bug 1: Docker UID 不匹配" \
  "02-bug-bootstrap-worktree.md|[Sandcastle Docker Init] Bug 2: bootstrap-generator worktree 无效" \
  "03-bug-docker-build-usermod.md|[Sandcastle Docker Init] Bug 3: root 构建镜像 usermod 失败" \
  "04-bug-cursor-cli-timeout.md|[Sandcastle Docker Init] Bug 4: Cursor CLI 下载超时" \
  "05-bug-gh-token-missing.md|[Sandcastle Docker Init] Bug 5: GH_TOKEN 未配置" \
  "06-bug-no-git-remote.md|[Sandcastle Docker Init] Bug 6: 无 git remote" \
  "07-bug-remote-url-duplicated.md|[Sandcastle Docker Init] Bug 7: origin URL 重复拼接" \
  "08-bug-git-push-tls.md|[Sandcastle Docker Init] Bug 8: git push TLS 握手失败")

declare -a NUMS=() URLS=()

for entry in "${ISSUES[@]}"; do
  file="${entry%%|*}"
  title="${entry#*|}"
  [[ -f "$BODY_DIR/$file" ]] || { echo "Missing $BODY_DIR/$file"; exit 1; }
  read -r num url < <(create_issue "$title" "$BODY_DIR/$file")
  NUMS+=("$num")
  URLS+=("$url")
  echo "Created #$num — $url"
done

{
  echo "## 说明"
  echo ""
  echo "本次 **Sandcastle + Docker** 初始化问题汇总（WSL2 root、\`sandcastle:xiaofanv2\`、sandcastle 0.5.9）。"
  echo ""
  echo "| # | Issue |"
  echo "|---|-------|"
  for idx in "${!NUMS[@]}"; do
    n=$((idx + 1))
    echo "| ${n} | #${NUMS[$idx]} |"
  done
  echo ""
  echo "## 稳定初始化检查清单"
  echo ""
  echo "1. 镜像 AGENT_UID/GID=1000 + \`main.mts\` containerUid/Gid: 1000"
  echo "2. 存在 \`.sandcastle/bootstrap.sh\`"
  echo "3. \`.sandcastle/.env\` 配置 CURSOR_API_KEY、GH_TOKEN"
  echo "4. \`git remote\` 正确且能 push"
  echo "5. 至少 1 个 open 且带 **Sandcastle** 标签的 Issue"
} > "$BODY_DIR/.index-body.md"

read -r index_num index_url < <(create_issue "[Sandcastle Docker Init] 问题汇总（索引）" "$BODY_DIR/.index-body.md")
rm -f "$BODY_DIR/.index-body.md"

echo ""
echo "Index: #$index_num — $index_url"
echo "Done. Open: https://github.com/${REPO}/issues"

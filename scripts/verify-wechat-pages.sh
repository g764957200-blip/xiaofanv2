#!/usr/bin/env bash
# Run in WSL from repo root; paste output if DevTools still cannot find pages.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
echo "Repo: $ROOT"
echo "HEAD: $(git rev-parse --short HEAD 2>/dev/null || echo '?')"
echo "miniprogramRoot: miniprogram/"
node -e "
const fs = require('fs');
const path = require('path');
const app = JSON.parse(fs.readFileSync('miniprogram/app.json', 'utf8'));
const root = path.join(process.cwd(), 'miniprogram');
let ok = true;
for (const page of app.pages) {
  const base = path.join(root, page);
  for (const ext of ['.wxml', '.wxss', '.js', '.json']) {
    const f = base + ext;
    const exists = fs.existsSync(f);
    console.log((exists ? 'OK  ' : 'MISS') + '  ' + f);
    if (!exists) ok = false;
  }
}
process.exit(ok ? 0 : 1);
"

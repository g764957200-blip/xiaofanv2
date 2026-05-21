# Clash + WSL + Sandcastle 网络设置

Sandcastle 在 WSL 里需要同时打通：

| 组件 | 用途 | 失败时的表现 |
|------|------|----------------|
| `gh` | 刷新 `issues-snapshot.json` | `198.18.0.x` 超时，沿用旧快照 |
| `agent -p` | planner / implementer（核心） | `Connection stalled` |
| Docker `network: host` | 容器与 WSL 共用网络 | 与宿主机相同 |

仅 `curl https://api2.cursor.sh` 或 `agent --list-models` 成功 **不够**，必须以 **`agent -p` 能回复** 为准。

---

## 推荐方案：Clash 开「允许局域网」+ WSL 走 HTTP 代理

适合：日常已用 Clash 翻墙，希望 WSL 与 Windows 浏览器走同一出口。

### 1. Windows：Clash 设置

以 **Clash Verge Rev** / **Clash for Windows** 为例（名称因版本略有不同）：

1. **保持 Clash 已启动**（托盘图标在、系统代理或 TUN 已开）。
2. 打开 **设置 / Settings**：
   - **允许局域网 / Allow LAN**：**开启**
   - **局域网绑定 / Bind Address**：`0.0.0.0` 或 `*`（不要只绑 `127.0.0.1`，否则 WSL 连不上）
3. 记下 **HTTP 代理端口**（常见 `7890`，以界面为准；Mixed 端口也可，需支持 HTTP CONNECT）。
4. 若仍 `Connection refused`：在 **防火墙** 里允许 Clash 的「专用网络」入站，或临时关 Windows 防火墙试一次。

### 2. WSL：测端口（不要多写句号）

```bash
# 10.255.255.254 来自 cat /etc/resolv.conf 的 nameserver（WSL 访问 Windows 的地址）
PORT=7890   # 改成你 Clash 里的 HTTP 端口

bash -c "echo >/dev/tcp/10.255.255.254/${PORT}"
```

- **无输出、退出码 0** → 继续第 3 步  
- **`Connection refused`** → 回到第 1 步，确认 Allow LAN、端口、Clash 在运行  
- **`7890.: Invalid argument`** → 命令里端口后多了 `.`，删掉句号

### 3. 配置 `.sandcastle/.env`

在已有 `CURSOR_API_KEY`、`GH_TOKEN` 下 **增加**（端口与第 2 步一致）：

```env
HTTPS_PROXY=http://10.255.255.254:7890
HTTP_PROXY=http://10.255.255.254:7890
NO_PROXY=localhost,127.0.0.1,10.0.0.0/8
```

说明：

- `fetch-issues.sh` 会先清掉 shell 里错误的代理，再 `source` 本文件，因此 **只在这里写代理** 即可。
- `main.mts` 会把上述变量传入 Docker（`network: host`），容器内 `agent` / `gh` 也会走代理。

**不要**在 WSL 全局 `~/.bashrc` 里写死 `HTTPS_PROXY`，端口未开时反而害惨所有命令。

### 4. 验收（通过后再跑 Sandcastle）

```bash
cd ~/projects/xiaofanv2
npm run sandcastle:doctor
```

必须看到：

- `Clash HTTP port ...: open`
- `gh: OK`（或至少 issues 快照已存在且你接受暂时不刷新）
- **`agent -p (sandcastle uses this): OK`**
- `worktree git: OK`

然后：

```bash
npm run sandcastle
```

---

## 备选方案：WSL 不用 Clash 代理，改用真实 DNS

适合：不想开 Allow LAN，或代理端口始终 refused；能接受 WSL 访问 GitHub/Cursor **直连**（无墙）或只靠 Clash **TUN 全局**且配置正确。

### 症状

`getent hosts api.github.com` 显示 `198.18.x.x`，但 **没有** 可用的 `10.255.255.254:端口` → fake-ip 解析了，流量却走不通。

### 步骤（WSL2）

1. **不要** 在 `.sandcastle/.env` 里写 `HTTPS_PROXY`（或注释掉）。
2. 编辑 `/etc/wsl.conf`（需 sudo）：

   ```ini
   [network]
   generateResolvConf = false
   ```

3. 固定 DNS（sudo）：

   ```bash
   sudo rm -f /etc/resolv.conf
   printf 'nameserver 8.8.8.8\nnameserver 1.1.1.1\n' | sudo tee /etc/resolv.conf
   ```

4. Windows PowerShell：**`wsl --shutdown`**，重新打开 WSL。
5. 检查：

   ```bash
   getent hosts api.github.com   # 不应再是 198.18.x.x
   gh api user -q .login
   agent -p "reply OK" --model auto --trust
   ```

若直连仍超时，说明本机出网仍需 Clash，请回到 **推荐方案** 开 Allow LAN。

---

## 常见问题

### `Connection stalled`（Sandcastle planner）

- 几乎总是 **`agent -p` 不通**，按上面 doctor 修到 `agent -p: OK`。
- Sandcastle 已带 `--trust`，无需再交互确认工作区。

### `gh` → `198.18.0.219` 超时

- 与 Cursor 同类：fake-ip + 无代理或未开 LAN。
- 有旧 `issues-snapshot.json` 时 Sandcastle 仍能规划，但无法拉最新 issue。

### 代理写了仍失败

1. 端口是否与 Clash 界面 **完全一致**（HTTP，不是仅 SOCKS 端口，除非客户端支持）。
2. WSL 测端口命令 **末尾不要有句号**。
3. Clash 规则是否把 `cursor.sh` / `github.com` 设为 **PROXY** 而非错误 DIRECT。
4. 试 `curl -x http://10.255.255.254:7890 -I https://api.github.com`（替换端口）。

### 不要

- 在端口 **refused** 时仍写 `HTTPS_PROXY`（所有 HTTPS 都会立刻失败）。
- 依赖 `agent --list-models` 判断「网络已好」（列表接口与会话接口路径不同）。

---

## `dubious ownership`（主仓库被 chown 成 1000）

若 planner 在宿主机报 `dubious ownership in repository at '.../xiaofanv2'`：

- 原因：整个项目被 `chown -R 1000:1000` 过，但你在 **root** 下跑 `npm run sandcastle`。
- 修复：`bash .sandcastle/ensure-host-git.sh`（`npm run sandcastle` 已自动调用），或手动 `sudo chown -R root:root ~/projects/xiaofanv2`。
- **不要**对项目根目录做 `chown 1000`；只对 `.sandcastle/worktrees/<name>` 授权（由 `onWorktreeReady` 自动做）。

## Implementer 0 commits（权限）

若 planner/implementer 无 git 报错但 **0 commits**：

- 日志里出现 `workspace is root-owned`、在 `/home/agent/xiaofan-wt` 等路径提交 → 容器 UID 1000 写不了 worktree。
- `main.mts` 已用 `host.onWorktreeReady: chown -R 1000:1000`；`bootstrap.sh` 会检测 workspace 可写。
- 再跑：`npm run sandcastle:clean && npm run sandcastle`

## Git worktree 报错（implementer / `safe.directory`）

若 planner 成功但 implementer 报：

`fatal: not a git repository: .../.git/worktrees/sandcastle-issue-...`

说明 `node_modules/@ai-hero/sandcastle` 是旧包（未含 Linux `/root` 挂载修复）。在仓库根目录执行：

```bash
cd ../sandcastle && npm run build && cd ../xiaofanv2
npm run sandcastle:reinstall
npm run sandcastle:clean
npm run sandcastle
```

## 一键自检命令

```bash
npm run sandcastle:doctor
```

文档与 `.env.example` 保持同步；有问题先看 doctor 输出里的 `!! Clash fake-ip` 提示行。

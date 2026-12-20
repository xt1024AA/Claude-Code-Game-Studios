# Game Studios for DeepSeek Harness

把 [Claude Code Game Studios](../README.zh-CN.md) 1.3.0 改造成 DeepSeek Harness（DSH）的持久插件（bundle）。装上后，DSH 会话里会多出 78 个游戏开发技能、49 个专家 agent 人设，以及一条把工作区 `.claude/hooks/` 接到 DSH 事件循环的钩子桥。

- 包名：`dsh-game-studios`
- 版本：`1.3.0-dsh.2`
- 兼容：DSH `^0.3.0-rc.4`（在 0.3.0-rc.4 上开发）
- 许可：MIT（继承上游）

## 安装

插件包位于仓库的 `dsh-plugin/` 目录。它是标准 DSH bundle（`package.json` 的 `dsh.bundle.patch` 指向 `cordis.patch.yml`），不需要构建步骤。

1. 在 DSH Web GUI 打开 **Plugins** → **Add plugin**，选择本目录（绝对路径，例如 `D:\DS\Game-Studios\dsh-plugin`）。
2. 或者让 agent 调用 `plugin_manager` 的 `install_bundle`，`target` 指向同一目录。
3. 新开一个会话。技能目录中会出现这 78 个技能，`/start`、`/prototype`、`/next-step` 等可直接输入。

> 插件装好后对所有工作区生效：技能随包携带；钩子只在工作区向上能找到 `.claude/settings.json` 与 `.claude/hooks/` 时运行（也就是本模板及其派生项目）。

## 包含内容

| 资产 | 数量 | 说明 |
| --- | --- | --- |
| 技能（`skills/`） | 78 | 从 `.claude/skills/` 同步。保留名称、描述与 `disable-model-invocation` / `user-invocable` 语义；通过 `ctx.skills` 以 bundled provider（rank 600）注册，出现在会话技能目录，并可用 `/名称` 直接调用。 |
| 专家人设（`agents/`） | 49 | 从 `.claude/agents/` 同步。通过 `game_studios_agents` 列出和读取；DSH 不会自动把它们注册成 49 个 subagent preset。 |
| 钩子桥（`lib/hooks.js`） | — | 在 DSH 事件上运行工作区 `.claude/hooks/` 里的脚本，保持原脚本不改。 |

技能里的 Claude Code 专用写法已由同步脚本改写为 DSH 写法：`${CLAUDE_SKILL_DIR}` 路径、``!`...` `` 预处理、`$ARGUMENTS`、`AskUserQuestion`、`TodoWrite`、`WebSearch`、`WebFetch`、`Skill` / `Agent` 工具名等。原始 `.claude/` 文件保持不变，仓库仍可被 Claude Code 使用。

## 同名技能重命名

DSH 合并技能目录时按名称去重；本插件以 bundled rank 600 注册，其他来源的同名技能可能覆盖本插件的版本。实测本机 profile 中 `dsh-mattpocock-skills-deck` 已提供 `code-review` 与 `prototype`，因此本插件把这两个技能**在插件内**改名为带 `game-studios-` 前缀的名称；仓库 `.claude/skills/` 的原始技能名保持不变，Claude Code 用法不受影响。

| 上游技能（`.claude/skills/`） | 本插件技能名（`dsh-plugin/skills/`） | DSH 中的调用 |
| --- | --- | --- |
| `code-review` | `game-studios-code-review` | `/game-studios-code-review` |
| `prototype` | `game-studios-prototype` | `/game-studios-prototype` |

- 改名由 `scripts/sync-assets.mjs` 里的 `SKILL_RENAME` 映射完成：同步时改写输出目录名、`SKILL.md` frontmatter 的 `name` 与 `description`，以及随包技能与专家人设正文里的斜杠调用引用（例如 `/prototype` → `/game-studios-prototype`、`/code-review` → `/game-studios-code-review`）。
- 只改技能名与调用引用：`prototypes/` 目录、`the prototype` 等普通词、`.claude/skills/prototype/...` 这类指向仓库原始文件的路径保持不变。
- 随包技能总数仍是 78 个；以后若发现新的同名技能，在 `SKILL_RENAME` 里加一行映射并重新运行 `node dsh-plugin/scripts/sync-assets.mjs` 即可。

## 工具

| 工具 | 只读 | 说明 |
| --- | --- | --- |
| `game_studios_probe` | 是 | 报告插件版本、随包技能/人设数量、技能提供器是否注册、当前工具面、工作区是否带工作室钩子，以及钩子桥解析到的 bash 路径。 |
| `game_studios_agents` | 是 | `action: "list"`（默认）列出 49 个人设摘要；`action: "read", name: "<名称>"` 返回该人设的完整指令、模型档位、工具授权与技能。 |

## 钩子桥

钩子只在找到工作区根（`project.yaml`、`.claude/settings.json` 或 `.claude/hooks/`）且 `.claude/settings.json` 含 `hooks` 时运行。脚本收到的 stdin JSON 沿用 Claude Code 的字段（`hook_event_name`、`session_id`、`cwd`、`tool_name`、`tool_input` 等）。

| Claude Code 钩子 | DSH 挂载点 | 运行脚本 | 行为 |
| --- | --- | --- | --- |
| `SessionStart` | `agent/created`（startup/resume/clear/compact） | `session-start.sh`、`detect-gaps.sh` | 普通输出作为该会话的运行时上下文（`systemPrompt.context`，名为 `game-studios:session-context`）。 |
| `PreToolUse`（Bash/PowerShell） | `tools/pre-execute` | `validate-commit.sh`、`validate-push.sh` | 退出码 2 拒绝调用；其余警告附在工具结果后。 |
| `PreToolUse`（Write/Edit） | `tools/pre-execute` | `validate-registry.sh`、`validate-write.sh` | 退出码 2 拒绝；警告附在结果后。 |
| `PreToolUse`（Read） | `tools/pre-execute` | `validate-read.sh` | 退出码 2 拒绝整文件读取大文档（读取守卫）。 |
| `PostToolUse`（Write/Edit） | `tools/post-execute` | `validate-assets.sh`、`validate-skill-change.sh` | 警告附在工具结果后。 |
| `Stop` | `agent/turn-stopping` | `session-stop.sh` | 后台运行，不阻塞回合。 |
| `SubagentStart` / `SubagentStop` | `subagent/start` / `subagent/end` | `log-agent.sh` / `log-agent-stop.sh` | 后台写审计日志。 |
| `PreCompact` | `session/event`（`compaction/start`） | `pre-compact.sh` | 后台写压缩日志。 |
| `Notification` | 未接入 | `notify.sh` | DSH 有自己的审批与空闲界面。 |

说明与限制：

- 工具名映射：`read`→`Read`、`write`→`Write`、`edit`→`Edit`、`win_bash`/`bash`→`Bash`、`pwsh`/`powershell`→`PowerShell`。`apply_patch` 不映射（其参数不是 `file_path` 形状）。
- 警告与提示以 `[Game Studios hooks]` 文本块追加到对应工具结果末尾；阻断（退出码 2）返回 `deny` 并把 stderr 作为原因。
- 为降低开销，桥在 JS 层先做与脚本一致的快速过滤（例如只有命令里出现 `git commit` 才启动 `validate-commit.sh`），不会改变脚本本身的判断。
- 宿主进程不依赖 PATH 里的 `bash`：桥按 `DSH_GAME_STUDIOS_BASH` → `CLAUDE_CODE_GIT_BASH_PATH` → Git for Windows 常见安装目录 → DSH 自带 win-bash 运行时（`~/.dsh/win-bash/runtime/*/usr/bin/bash.exe`）→ `where bash` 的顺序解析 bash，并把 bash 目录与 Git 的 `cmd`/`bin`/`usr/bin`/`mingw64/bin` 前置到子进程 PATH，脚本里的 `git`、coreutils 与 `bash` 子调用都能找到。
- 找不到 bash 时钩子跳过，并在下一次工具结果里提示一次（安装 Git for Windows 或设置 `DSH_GAME_STUDIOS_BASH` 即可），技能与工具不受影响。
- 在 `cordis.patch.yml` 的该行 `config` 里设 `hooks: false` 可整体关闭钩子桥。

## 开发

```bash
# 从 .claude/skills 与 .claude/agents 重新生成随包资源
node dsh-plugin/scripts/sync-assets.mjs

# 运行插件测试（Node 22+）
node --test dsh-plugin/test/
# 或
npm test --prefix dsh-plugin
```

改动 `index.js` 或 `lib/` 后需要重启 DSH 或重新加载插件；改动 `skills/` / `agents/` 重新同步即可。

## 已知限制

- **同名技能**：DSH 在合并技能目录时按优先级去重。本插件以 bundled rank 600 注册；`code-review` 与 `prototype` 已在本插件内改名为 `game-studios-code-review` / `game-studios-prototype`（见「同名技能重命名」）。其余技能若与工作区/用户技能或其他插件同名，仍可能被覆盖。
- **技能预处理**：Claude Code 的 ``!`command` `` 在 DSH 中不会自动执行；同步脚本把它改写成“先运行这条命令”的说明，由模型按需执行。`allowed-tools` 不生效，权限由 DSH 的权限预设与沙箱决定。
- **agent 人设**：只是随包指令文本；DSH 的 `subagent` 工具不会自动按人设路由。调用 `game_studios_agents` 读取后，把内容作为 `subagent` 的 `prompt` 传给子代理。
- **`disable-model-invocation` 技能**：8 个技能（`changelog`、`day-one-patch`、`dev-story`、`help`、`hotfix`、`launch-checklist`、`settings`、`story-done`）不出现在模型技能目录，但用户仍可用 `/名称` 直接调用。
- **钩子覆盖**：只接入了 `.claude/settings.json` 中当前启用的 8 类钩子；`notify.sh` 未接入。`validate-write.sh` 对子代理的写限制依赖 `agent_type`，桥用会话 `origin: "subagent"` 推断并传 `subagent`。
- **上下文注入**：SessionStart 输出在 `agent/created` 时运行并写入运行时上下文；`/compact` 后若 DSH 没有触发新的 `agent/created`，上下文不会自动重跑（DSH 的压缩摘要已保留会话状态）。
- **跨平台**：在 Windows 上需要 Git for Windows（或 DSH 自带的 win-bash 运行时）；桥会自动定位 bash，找不到时跳过钩子并提示一次。`game_studios_probe` 的 `hooksAvailable` 只反映工作区文件是否存在，`bashAvailable` / `bashPath` 报告解析结果。

## 目录结构

```
dsh-plugin/
├─ package.json          # bundle 清单（dsh.bundle.patch、engines.dsh、exports）
├─ cordis.patch.yml      # 向 profile 插入 dsh-game-studios 行
├─ index.js              # Host 插件入口：工具、技能提供器、钩子桥
├─ lib/
│  ├─ assets.js          # 读取随包技能/人设与 frontmatter
│  └─ hooks.js           # 运行 .claude/hooks 脚本并解析输出
├─ skills/               # 78 个技能（由 scripts/sync-assets.mjs 生成）
├─ agents/               # 49 个人设（同上）
├─ locale/{en,zh}.json   # 插件管理器显示的标题与描述
├─ icon.svg              # 插件图标
├─ scripts/sync-assets.mjs
└─ test/plugin.test.mjs
```

## 许可

MIT，继承自 Claude Code Game Studios。

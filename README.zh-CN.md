<p align='center'>
  <h1 align='center'>Claude Code Game Studios</h1>
  <p align='center'>
    描述一款游戏。Claude Code 会问你几个问题，写一份单页简报，
    并据此构建一个可玩的浏览器游戏。
    <br />
    之后，你可以一步步地修改它、扩展它并完成它。
  </p>
</p>

<p align='center'>
  <a href='LICENSE'><img src='https://img.shields.io/badge/license-MIT-blue.svg' alt='MIT License'></a>
  <a href='https://code.claude.com/docs'><img src='https://img.shields.io/badge/built%20for-Claude%20Code-f5f5f5?logo=anthropic' alt='Built for Claude Code'></a>
  <a href='https://www.buymeacoffee.com/donchitos3'><img src='https://img.shields.io/badge/Buy%20Me%20a%20Coffee-Support%20this%20project-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black' alt='Buy Me a Coffee'></a>
  <a href='https://github.com/sponsors/Donchitos'><img src='https://img.shields.io/badge/GitHub%20Sponsors-Support%20this%20project-ea4aaa?style=for-the-badge&logo=githubsponsors&logoColor=white' alt='GitHub Sponsors'></a>
</p>

<p align='center'>
  <a href='README.md'>English</a> | <a href='README.zh-CN.md'>简体中文</a>
</p>

> 本文是 [README.md](README.md) 的简体中文翻译，内容以英文原版为准。

---

## 做一款游戏

在仓库副本中打开 Claude Code，然后说出你想要什么：

```
/prototype a fishing game where the rare fish only bite at dusk
```

1. **几个问题。** 只问一轮，问题根据游戏类型挑选：哪些选择会塑造这款游戏、它应该带来什么感觉、画面风格如何、难度多大、目标是什么。每个问题都有常规答案，所以回答“你来定”也可以。如果想法比较模糊（比如“一个赛车游戏”），会先给出两到三个一句话的提案供你选择。
2. **一页简报。** `design/game-brief.md`：原样保留你输入的文字，以及画面风格、第一分钟体验、挑战、功能特性，还有留待以后处理的内容。你读过之后说“构建它”，或者先做修改。
3. **首个构建。** 一个位于 `prototypes/<name>/` 的浏览器游戏，双击即可打开：所有图形都是绘制出来的，不使用 emoji 美术，不抄袭其他游戏，也不会简单到无聊。你的会话会按自身的投入程度来构建它（“用中等力度构建”会更便宜、更精简）。
4. **交付前先检查。** 在无头浏览器中模拟几次按键，确认游戏能无报错地打开并响应操作；文字过小、重叠或超出屏幕，以及画面卡死的问题会在一轮内修复；简报中的每一行都会根据截图和代码标记为已实现、缺失或损坏，无法检查的则标记为未评估。真正的测试是你亲自游玩：交接卡片会说明哪些通过了、哪些仍有问题、哪些是猜测的，并以“尚未由真人游玩”结尾。

之后，游戏就交给你来玩了。再往后：

- **通过提要求来修改。** 每次修改都会对照你要求保留和避免的内容进行检查，你接受的每次修改都会成为一个可以回退到的检查点。要求调参时，游戏会获得一个调参面板，每个数值都有对应的滑块。
- **分享。** 生成一份干净副本，去掉调参面板和工作文件，可直接用于 itch.io 或通过链接分享。
- **扩展。** 当你喜欢它时，它会变成一个真正的 Web 项目（Vite 和 TypeScript，数值放在数据文件中，带有测试和构建），你可以每次坐下来只加一个功能：说出下一个功能，它就会被构建、检查并提交。每次添加功能后，都会用相同的随机种子重新试玩，并向你展示任何变化。故事（`/create-stories`、`/dev-story`、`/story-done`）只在你主动要求时才会使用。
- **完成。** `/cut` 会提出需要砍掉的内容、一份打磨清单，以及游戏上市销售的日期。

已经有浏览器游戏了？`/prototype --from <path>` 会把一份副本原样引入，之后可以用同样的方式修改和扩展。

## 已被验证的能力

- **首个构建。** 在针对三个游戏创意的盲测对比中，由问题生成的简报三次都被选中，胜过手写简报。用两种简报构建的全部六款游戏，测试者都表示愿意继续开发，因此在游戏本身这一项上，两种简报打成平手。
- **扩展。** 有一款游戏从首个构建开始，经过六个故事，成长为一款测试者愿意继续开发的游戏。这只是一个样本，尚不构成规律。
- **尚未验证：** 引擎路线（Godot、Unity、Unreal），以及用设计文档深化某个系统。两者都已构建完成并通过框架自身的检查，但尚未做过像上面那样的测试。

游戏本身刻意**不**随仓库发布：这是一个供你克隆并开始自己项目的模板，把别人的游戏放在你的仓库里只会是杂物，而不是证据。

---

## 目录

- [快速开始](#快速开始)
- [引擎](#引擎)
- [配置](#配置)
- [升级](#升级)
- [项目结构](#项目结构)
- [钩子、权限与规则](#钩子权限与规则)
- [工作室模式](#工作室模式)
- [设计理念](#设计理念)
- [自定义](#自定义)
- [平台支持](#平台支持)
- [社区](#社区)
- [支持本项目](#支持本项目)
- [许可证](#许可证)

---

## 快速开始

### 前置条件

- [Git](https://git-scm.com/)
- [Claude Code](https://code.claude.com/docs/en/setup) — 推荐使用原生安装器（`npm install -g @anthropic-ai/claude-code` 也可以，需要 Node.js 22+）
- [Python 3](https://www.python.org/) — 每个 skill 和 hook 都会用它读取 `project.yaml`；没有它，所有设置都会静默回退到默认值
- Bash — 运行所有 hook；macOS 和 Linux 自带，Windows 上则随 [Git for Windows](https://git-scm.com/downloads/win) 提供。Windows 上没有 Bash 时，hook 会自行跳过，会话启动时会提示检查已关闭
- **Chrome、Edge 或 Chromium** — `/prototype` 会在其中运行并截图每个游戏；没有它，这些检查会被标记为未评估
- **推荐安装**：[Node.js](https://nodejs.org/)（用于把游戏扩展成 Web 项目、3D 游戏的 three.js，以及 Web 引擎的构建和测试）和 [jq](https://jqlang.github.io/jq/)（用于 hook 校验）

如果缺少可选工具，hook 会优雅降级——你只会失去校验——但有一个刻意的例外：当暂存区包含数据 JSON 且没有 Python 来校验它时，提交会被阻止。

### 安装设置

1. **克隆或作为模板使用**：
   ```bash
   git clone https://github.com/Donchitos/Claude-Code-Game-Studios.git my-game
   cd my-game
   ```

2. **在项目根目录打开 Claude Code**（即包含 `CLAUDE.md` 和 `project.yaml` 的目录）并启动会话：
   ```bash
   claude
   ```
   如果在 `src/` 这样的子目录中启动，就会跳过项目的 hook、拒绝规则和“先询问”权限模式。

3. **输入 `/prototype` 和你的想法**，或者**运行 `/start`**，它会询问你目前处于什么阶段（想做一款游戏、有想法或还没有、已有清晰设计、已有作品），并引导你进入正确的工作流。不做任何假设。

   其他入口：
   - `/next-step` — 无论你处在哪一步，都会告诉你下一步该做什么
   - `/brainstorm` — 从零开始探索游戏创意
   - `/setup-engine godot 4.7` — 如果你已经确定引擎，直接配置它
   - `/project-stage-detect` — 分析已有项目

## 引擎

| 引擎 | `engine.name` | 代码根目录 | 说明 |
|------|---------------|-----------|------|
| **Web** | `Web` | `src/` | 新项目的默认选项。一次性原型完全不需要引擎；扩展后的游戏是 Web 项目。`/setup-engine web` 提供起始模板：无额外依赖、three.js、Phaser 或 PixiJS |
| **Godot 4** | `Godot` | `src/` | GDScript、C# 或 GDExtension |
| **Unity** | `Unity` | `Assets/` | Unity 只编译 `Assets/` 和 `Packages/` |
| **Unreal Engine 5** | `Unreal` | `Source/<Module>/` | C++ 和蓝图 |

`/setup-engine` 会锁定引擎版本并写入参考文档（`docs/engine-reference/<engine>/`）。未设置引擎时，`/prototype` 会先在浏览器中构建；玩过游戏之后再选择引擎。各引擎的目录和默认命令都来自同一张表 `.claude/engines/engines.tsv`。如果你的代码或测试放在别处，请在 `project.yaml` 中设置 `engine.code_root` 或 `engine.test_root`。

## 配置

仓库根目录的 `project.yaml` 是工作室行为方式的唯一事实来源——包括引擎、命名约定，以及控制每个 skill 执行多少流程的 `modes` 块。`/start` 会为你写好它，你很少需要手动编辑。

最重要的问题是 **`modes.rigor`** —— 可选 `minimal`、`standard` 或 `full`。它是六个独立开关的统一入口（`workflow` —— 要求哪些 GDD 章节、`docs.density`、`qa.level`、`story_granularity`、`review_mode` —— 有多少总监 agent 审查你的工作，以及 `team.size`），所以 `/start` 只问一次，而不是问六次：

- **`minimal`**（默认）—— 轻量路径。不要求 GDD，文档精简，QA 证据最少，单人审查。`/prototype`（问题、简报、首个构建）→ 游玩并修改 → 在 PROCEED 后扩展 → 每次坐下来只加一个功能：说出功能，它就会被构建、检查并提交。故事（`/create-stories` → `/dev-story` ↔ `/story-done`）只在你要求时使用。
- **`standard`** —— 要求 5 个 GDD 章节，文档深度均衡，标准 QA 证据，精简审查。
- **`full`** —— 全部 8 个 GDD 章节，详尽文档，每种故事类型都要求完整 QA 证据，完整总监审查。

默认使用 `minimal`，因为更重的档位需要花更多成本才能得到可运行的代码，却不会带来更好的结果，而且新人接手项目时也得不到什么回报。当项目成长时，用一次 `/project-settings` 调用就能调高它——`/next-step` 和 `/gate-check` 看到迹象时会主动建议。

两个“逃生舱”可以避免一个设置变成一刀切的工具。**`system_overrides`** 可以让单个系统采用比项目其余部分更高的标准——比如你的战斗系统得到完整流程，而其他部分保持轻量。**`testing.strict`** 按测试类型（逻辑、集成、视觉、UI、配置）分别设置：缺少证据时是阻止故事关闭，还是仅发出警告。

如果你想混搭，六个底层开关中的任何一个仍然可以单独设置（例如 `workflow: full` 搭配 `docs.density: terse` —— 全面但紧凑）。其中两个——`review_mode`（`full` / `lean` / `solo`）和 `team.size`——还是**个人级**的：rigor 设置的是团队默认值，但你可以在被 git 忽略的 `project.local.yaml` 中按开发者覆盖，而无需改动共享配置。`modes.automation`（AI 行动前多久暂停询问一次）不属于 rigor，同样可以个人覆盖。`project.goal`（game jam 游戏、业余爱好、要卖的游戏等等）是你对这款游戏的期望；`/start` 会猜测它，`/cut` 会读取它。

使用 `/project-settings` skill 查看或修改任意设置：

```
/project-settings                              # 查看生效中的配置
/project-settings modes.review_mode            # 查看单个设置
/project-settings modes.rigor=full             # 写入 project.yaml（团队级）
/project-settings --local modes.review_mode=solo   # 写入 project.local.yaml（仅自己）
```

完整 schema 和各项设置的行为：`.claude/docs/effects-map.md`。

## 升级

已经在使用旧版本模板？请参阅 [UPGRADING.md](UPGRADING.md)，其中包含分步迁移说明、各版本之间的变更明细，以及哪些文件可以安全覆盖、哪些需要手动合并。

## 项目结构

```
CLAUDE.md                           # 主配置
project.yaml                        # 项目设置：引擎、模式、目标
.claude/
  settings.json                     # 钩子、权限与安全规则
  agents/                           # 49 个 agent 定义（Markdown + YAML frontmatter）
  skills/                           # 75 个 skill，另有三个旧名称（各占一个子目录）
  hooks/                            # 18 个脚本（bash）—— 15 个事件钩子、它们引用的
                                    #   两个辅助脚本（yaml-helper.sh、update-check.sh），
                                    #   以及一个需要你自己接入的可选诊断脚本
  scripts/                          # skill 和 hook 调用的辅助脚本；每个 .sh 都有 --help
  rules/                            # 14 条按路径生效的编码规范
  genres/                           # 类型表与视觉风格指南，/prototype 据此提问并构建
  engines/                          # 引擎表（engines.tsv）与 Web 起始模板
  statusline.sh                     # 状态栏脚本（上下文百分比、模型、阶段、史诗面包屑）
  docs/
    workflow-catalog.yaml           # 7 阶段流水线定义（供 /next-step 读取）
    templates/                      # 62 个文档模板（含逐节写作指引）
prototypes/                         # 一次性原型，每个一个文件夹（与 src/ 隔离）
references/                         # 可选：你喜欢的图片和声音，供 /prototype 使用
src/                                # 游戏源代码（Godot、Web）。代码根目录因引擎而异：
                                    #   Unity 只编译 Assets/，Unreal 从 Source/<Module>/ 构建
assets/                             # 美术、音频、特效、着色器、数据文件
design/                             # 游戏简报、GDD、叙事文档、关卡设计
docs/                               # 技术文档、ADR、引擎参考
tests/                              # 测试套件（单元、集成、性能、试玩）
tools/                              # 构建与流水线工具
production/                         # 冲刺计划、里程碑、发布跟踪
studio-tests/                       # 针对 skill 和 agent 自身的 QA —— 见下文
```

### 测试你的自定义改动

Claude Code Game Studios 是一个供你编辑的模板。`studio-tests/` 用来检查你编辑或新写的 skill 是否仍然站得住脚——它包含全部 75 个 skill 和 49 个 agent 的目录、按类别划分的质量评分标准、行为规格，以及编写自定义规格的模板。

```
/skill-test static [name]     # 结构检查器 —— 7 项合规检查
/skill-test category [name]   # 按类别划分的质量评分标准
/skill-test spec [name]       # 行为规格断言
/skill-test audit             # 覆盖 skill 与 agent 的覆盖率报告
/skill-improve [name]         # 测试-修复-复测循环；分数变化时保留或回退
```

它测试的是**框架**，而不是你的游戏——游戏测试位于 `tests/`。

## 钩子、权限与规则

**钩子**会在每个会话中自动运行：

| 钩子 | 触发时机 | 作用 |
|------|---------|------|
| `validate-commit.sh` | PreToolUse（Bash、PowerShell） | 检查硬编码值、TODO 格式、JSON 有效性、设计文档章节——如果命令不是 `git commit` 则提前退出 |
| `validate-push.sh` | PreToolUse（Bash、PowerShell） | 对推送到受保护分支，以及 `git tag`、`git merge`、`gh release`、`butler push` 和 `steamcmd +run_app_build` 发出警告——其他命令提前退出 |
| `validate-read.sh` | PreToolUse（Read） | 拒绝整文件读取超过 40 KB 的设计文档，并返回其标题，让重试时改为读取某一节（`features.read_guard`） |
| `validate-write.sh` | PreToolUse（Write/Edit） | 当写入会违反 skill 声明的规则时发出警告（从不阻止）：永不覆盖的文件、配置守卫、原型边界、本地化冻结 |
| `validate-registry.sh` | PreToolUse（Write/Edit） | 当对实体或 TR-ID 注册表的写入会删除或重新编号条目，或设置其表头未列出的状态时发出警告 |
| `validate-assets.sh` | PostToolUse（Write/Edit） | 检查 `assets/`、`Assets/` 或 `Content/` 下的数据文件 JSON，以及 Godot `assets/` 下的资源命名——文件不在这些目录下则提前退出 |
| `session-start.sh` | 会话打开 | 显示当前分支和最近提交，便于定位 |
| `detect-gaps.sh` | 会话打开 | 检测全新项目（建议运行 `/start`）以及已有代码或原型时缺失的设计文档 |
| `pre-compact.sh` | 压缩前 | 记录压缩操作（其输出不会到达 Claude——之后由 `session-start.sh` 恢复上下文） |
| `notify.sh` | 权限提示，或空闲约一分钟 | 通过 PowerShell 显示 Windows 系统通知 |
| `session-stop.sh` | 每次响应结束（后台） | 将 `active.md` 归档到会话日志，并记录 git 活动 |
| `log-agent.sh` | agent 启动 | 审计记录开始——记录子 agent 调用 |
| `log-agent-stop.sh` | agent 停止 | 审计记录结束——补全子 agent 记录 |
| `validate-agent-artifact.sh` | agent 停止 | 当子 agent 停止时未写入其任务书指定的文件则发出警告 |
| `validate-skill-change.sh` | PostToolUse（Write/Edit） | 建议在修改 `.claude/skills/` 后运行 `/skill-test` |

> **注意**：`validate-commit.sh`、`validate-push.sh`、`validate-read.sh`、`validate-write.sh`、`validate-registry.sh`、`validate-assets.sh` 和 `validate-skill-change.sh` 会在每次 Bash、PowerShell、Read、Write 或 Edit 工具调用时触发，并在命令或文件路径无关时立即退出（exit 0）。这是正常的钩子行为——不是性能问题。

`settings.json` 中的**权限规则**会自动放行测试运行和框架的只读辅助脚本，并在 Bash 和 PowerShell 工具中阻止危险操作（强制推送、`rm -rf`、读取 `.env` 文件）。诸如 `git status`、`git log` 和 `ls` 这样的只读命令无需规则：Claude Code 会直接运行而不询问。`git` 规则会匹配 `git` 之后的任意文本，因此一条 git 命令只要文本中出现了 `push` 且后面又跟着 ` +` 或 ` -f`、出现了 `clean` 且后面跟着 ` -f`，或者出现了 `reset` 且后面跟着 `--hard`——包括类似 `git commit -m "push + pull"` 这样的提交信息——也会被拒绝：请换个措辞。

### 按路径生效的规则

编码规范会根据文件位置自动强制执行。下面的路径是 Godot 的布局。每条规则同样会匹配 Unity 和 Unreal 的布局：代码规则匹配 `Assets/**/Gameplay/` 下的 C# 和 `Source/**/Gameplay/` 下的 C++（以及 `Core`、`AI`、`Networking`、`UI`），数据规则匹配 `Assets/**/Data/` 和 `Content/**/Data/` 下的 JSON，着色器按文件类型匹配，测试规则匹配 `Assets/Tests/` 下的 C# 和 `Source/**/Tests/` 下的 C++。

| 路径 | 强制要求 |
|------|----------|
| `src/gameplay/**` | 数据驱动数值、使用 delta time、不引用 UI |
| `src/core/**` | 热路径零分配、线程安全、API 稳定 |
| `src/ai/**` | 性能预算、可调试性、数据驱动参数 |
| `src/networking/**` | 服务器权威、消息版本化、安全 |
| `src/ui/**` | 不持有游戏状态、支持本地化、无障碍 |
| `design/gdd/**` | 按 `modes.workflow` 要求章节、公式格式、边界情况 |
| `design/narrative/**` | 设定一致性、角色口吻、正典级别 |
| `assets/data/**/*.json` | JSON 有效性、命名约定、schema 规则 |
| `assets/shaders/**` | 命名约定、性能目标、跨平台规则 |
| `**/*.tscn`, `**/*.tres` | 场景与资源文件尽量在编辑器中修改；安全的文本编辑规则 |
| `tests/**` | 测试命名、覆盖率要求、fixture 模式 |
| `prototypes/**` | 一次性原型的调参值放在 `config.js` 中并使用带种子的随机数；对引擎原型和纸面原型放宽标准 |

## 工作室模式

上面的一切都是轻量路径：一份简报、一个你亲手玩的游戏、扩展时每次坐下来加一个功能。对于团队、长期项目，或者想要完整文档流程的人，同一个项目还提供**工作室模式**：按工作室层级组织的 49 个专业 agent、每个系统一份设计文档、架构决策、史诗与冲刺、阶段关卡，以及协调多个 agent 完成单个功能的 `team-*` 流水线。当成长中的游戏变大时（大约九个故事或功能），`/next-step` 会建议你切换一次。

### 包含什么

| 类别 | 数量 | 说明 |
|------|------|------|
| **Agent** | 49 | 覆盖设计、编程、美术、音频、叙事、QA 和制作的专业子 agent |
| **Skill** | 75 | 覆盖每个工作流阶段的斜杠命令（`/prototype`、`/start`、`/design-system`、`/create-epics`、`/create-stories`、`/dev-story`、`/story-done` 等） |
| **钩子** | 15 | 在提交、推送、资源变更、设计文档读取、写入与注册表、会话生命周期、agent 审计记录和缺口检测上的自动校验 |
| **规则** | 14 | 编辑玩法、引擎、AI、UI、网络代码、场景和资源文件等时强制执行的按路径编码规范 |
| **模板** | 62 | 用于 GDD、UX 规格、ADR、冲刺计划、HUD 设计、无障碍等的文档模板 |

### 工作室层级

Agent 分为三个层级，与真实工作室的运作方式相对应：

```
第一层 — 总监
  creative-director    technical-director    producer

第二层 — 部门主管
  game-designer        lead-programmer       art-director
  audio-director       narrative-director    qa-lead
  release-manager      localization-lead

第三层 — 专员
  gameplay-programmer  engine-programmer     ai-programmer
  network-programmer   tools-programmer      ui-programmer
  systems-designer     level-designer        economy-designer
  technical-artist     sound-designer        writer
  world-builder        ux-designer           prototyper
  performance-analyst  devops-engineer       analytics-engineer
  security-engineer    qa-tester             accessibility-specialist
  live-ops-designer    community-manager
```

每个 agent 都在其 frontmatter 中声明了模型：三位总监要求使用 Opus，`lead-programmer` 和十五位专员指定 Sonnet，其余三十个 agent **继承你当前会话的模型**。请把层级理解为角色的资历，而不是计费方案——工作室的大部分都运行在你已经在用的模型上。

### 引擎专员

模板包含面向三大主流引擎的 agent 集合。请使用与你的项目匹配的那一套（Web 项目使用通用程序员）：

| 引擎 | 主管 agent | 子专员 |
|------|-----------|--------|
| **Godot 4** | `godot-specialist` | GDScript、着色器、GDExtension |
| **Unity** | `unity-specialist` | DOTS/ECS、着色器/特效、Addressables、UI Toolkit |
| **Unreal Engine 5** | `unreal-specialist` | GAS、蓝图、网络复制、UMG/CommonUI |

### 斜杠命令

在 Claude Code 中输入 `/` 即可访问全部 75 个 skill（另有三个旧名称会指向新名称）：

**做游戏**
`/prototype` `/cut`

**上手与导航**
`/start` `/next-step` `/project-stage-detect` `/setup-engine` `/adopt` `/project-settings`

**游戏设计**
`/brainstorm` `/map-systems` `/design-system` `/quick-design` `/review-all-gdds` `/propagate-design-change`

**美术与资源**
`/art-bible` `/asset-spec` `/asset-audit`

**UX 与界面设计**
`/ux-design` `/ux-review`

**架构**
`/create-architecture` `/architecture-decision` `/architecture-review` `/create-control-manifest`

**故事与冲刺**
`/create-epics` `/create-stories` `/dev-story` `/sprint-plan` `/sprint-status` `/story-readiness` `/story-done` `/estimate`

**审查与分析**
`/design-review` `/code-review` `/balance-check` `/content-audit` `/scope-check` `/perf-profile` `/tech-debt` `/gate-check` `/consistency-check` `/security-audit`

**QA 与测试**
`/qa-plan` `/smoke-check` `/soak-test` `/regression-suite` `/test-setup` `/test-helpers` `/test-evidence-review` `/test-flakiness` `/skill-test` `/skill-improve`

**制作**
`/milestone-review` `/retrospective` `/bug-report` `/bug-triage` `/reverse-document` `/playtest-report`

**发布**
`/release-checklist` `/launch-checklist` `/write-changelog` `/patch-notes` `/hotfix` `/day-one-patch`

**创意与内容**
`/vertical-slice` `/onboard` `/localize`

**团队编排**（协调多个 agent 完成单个功能）
`/team-combat` `/team-narrative` `/team-ui` `/team-release` `/team-polish` `/team-audio` `/team-level` `/team-live-ops` `/team-qa`

### 工作室模式产出的是游戏还是文档？

这是个好问题，答案来自实测。团队用同一份简报，在不同 `modes.rigor` 级别下构建游戏，并统计各自在**写第一行游戏代码之前**产出的文档数量。最轻和最重的对比：

| `modes.rigor` | 写第一行游戏代码前的文档数 | 耗时 |
|---|---:|---:|
| `minimal` | **1**（那一页简报） | 0 分钟 |
| `standard` | 30 | 58 分钟 |

它们都产出了可运行、经过测试的游戏。随后两位盲审者和一次真人试玩把 `standard` 构建排在**最后**——多出来的 29 份文档换来的是可追溯性，而不是更好的游戏。这就是默认采用轻量路径的原因。

### 它会运行游戏并观察它

测试通过并不能说明菜单有没有画到屏幕外，所以，一个改动了玩家可见内容的故事，在游戏被启动、观察，并把截图保存到 `production/qa/evidence/` 之前，不算关闭。解析检查不等于运行。这条规则在每个 rigor 级别都成立，包括 `minimal`——它虽然免除了自动化测试，但并没有免除“看一眼”的要求。

### Agent 协作

Agent 遵循结构化的委派模型：

1. **纵向委派** — 总监委派给主管，主管委派给专员
2. **横向咨询** — 同层 agent 可以互相咨询，但不能做有约束力的跨领域决策
3. **冲突解决** — 分歧上报给共同的上级（设计类找 `creative-director`，技术类找 `technical-director`）
4. **变更传播** — 跨部门变更由 `producer` 协调
5. **领域边界** — 未经明确委派，agent 不修改自己领域之外的文件

### 协作，而非自主

这**不是**一个自动驾驶系统。每个 agent 都遵循严格的协作协议：

1. **询问** — agent 在提出方案前先提问
2. **给出选项** — agent 展示 2-4 个方案及其优缺点
3. **由你决定** — 用户始终拥有决定权
4. **起草** — agent 在定稿前先展示草稿
5. **批准** — 未经你确认，不会写入任何内容

控制权始终在你手里。agent 提供的是结构和专业能力，而不是自主权。

在项目根目录启动终端会话时，默认就是这种协作方式。`guided` 和 `autonomous` 自动化设置，以及 Claude Code 自身的自动模式，会用一部分询问换取速度；进入自动模式的路径见 [setup-requirements.md](.claude/docs/setup-requirements.md)。

## 设计理念

本模板立足于专业的游戏开发实践：

- **可玩优先** — 先有能玩的游戏，再有关于它的文档
- **MDA 框架** — 用机制（Mechanics）、动态（Dynamics）、美学（Aesthetics）分析游戏设计
- **自我决定理论** — 用自主（Autonomy）、胜任（Competence）、归属（Relatedness）分析玩家动机
- **心流设计** — 通过挑战与技能的平衡提升玩家投入度
- **巴特尔玩家类型** — 用于受众定位与验证
- **验证驱动开发** — 先写测试，再写实现

## 自定义

这是一个**模板**，而不是锁死的框架。一切都可以自定义：

- **增删 agent** — 删除不需要的 agent 文件，为你的领域添加新的文件
- **编辑 agent 提示词** — 调整 agent 行为，加入项目专属知识
- **修改 skill** — 调整工作流以匹配你团队的流程
- **添加规则** — 为你的项目目录结构创建新的按路径生效规则
- **调整钩子** — 调整校验严格程度，添加新的检查
- **选择引擎** — web、Godot、Unity 或 Unreal（见[引擎](#引擎)）；使用匹配的 agent 集合，或者一个都不用
- **调整流程重量** — `project.yaml` 中的 `modes.rigor` 及其底层开关（见[配置](#配置)）。任何带审查关卡的 skill 都可以用 `--review solo` 在单次运行中覆盖。

## 平台支持

主要开发环境是 **Windows 10** 搭配 Git Bash。钩子和脚本同样在 **macOS**（自带的 bash 3.2 和 BSD 工具，无论有没有 `jq`）以及 **Linux** 上测试过。所有钩子都使用 POSIX 兼容的写法（用 `grep -E` 而不是 `grep -P`），并为缺失的工具提供回退。`notify.sh` 钩子使用 PowerShell 发送 Windows 系统通知，在其他平台上为空操作——macOS/Linux 的桌面通知尚未接入。如果遇到任何平台相关的问题，欢迎提交 issue。

## 社区

- **讨论** — [GitHub Discussions](https://github.com/Donchitos/Claude-Code-Game-Studios/discussions)：提问、分享想法、展示你的作品
- **Issue** — [Bug 报告与功能请求](https://github.com/Donchitos/Claude-Code-Game-Studios/issues)

---

## 支持本项目

Claude Code Game Studios 是免费开源的。如果它为你节省了时间，或者帮助你发布了游戏，可以考虑支持它的持续开发：

<p>
  <a href="https://www.buymeacoffee.com/donchitos3"><img src="https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy Me a Coffee"></a>
  &nbsp;
  <a href="https://github.com/sponsors/Donchitos"><img src="https://img.shields.io/badge/GitHub%20Sponsors-ea4aaa?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="GitHub Sponsors"></a>
</p>

- **[Buy Me a Coffee](https://www.buymeacoffee.com/donchitos3)** — 一次性支持
- **[GitHub Sponsors](https://github.com/sponsors/Donchitos)** — 通过 GitHub Sponsors 的定期支持

赞助资金用于支持维护 skill、添加新 agent、跟进 Claude Code 和引擎 API 的变化，以及回应社区 issue 所花费的时间。

---

*为 Claude Code 构建。持续维护与扩展——欢迎通过 [GitHub Discussions](https://github.com/Donchitos/Claude-Code-Game-Studios/discussions) 贡献。*

## 许可证

MIT 许可证。详见 [LICENSE](LICENSE)。


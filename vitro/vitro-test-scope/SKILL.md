---
name: vitro-test-scope
description: 在 lab 或其他仓库选择 Python、JavaScript、TypeScript、React、Three.js、Node 和 pnpm 测试，按需构建，提交前自动验证 Git 暂存区并核对本轮回执。覆盖混合仓库、资源、路由、配置与构建复用。
---

# 按变更选择测试、构建与提交验证

新建或维护测试、调整门禁、发现慢测时先按 [tenet-test-architecture](../../tenet/tenet-test-architecture/SKILL.md) 设计和改进。实际处理超过 45 秒（不含排队）暂停提交，定位原因并记录处置。

## 先选范围

在支持的项目中，运行测试或决定是否构建前，先用受信任的 `lab` 中的本地持续集成查询目标工作树。混合改动一次传给 `select`，再分别按技术栈验收。检查目标仓库的 `AGENTS.md`、门禁和本次授权。Python 同时遵守 `vitro-python-testing`，不能自行启动全仓测试。

```powershell
$工具 = 'D:/02-Coding/vitro_union/lab/孵化器/本地持续集成/__main__.py'
$解释器 = "$HOME/.conda/envs/vt/python.exe"
& $解释器 -I -B -X utf8 $工具 select --root . --changed '相对路径' --output '本地测试留痕/本地持续集成/日常/选择.json'
```

- 指定本轮改动的实际路径，重复 `--changed` 可包含源码、资源、测试、配置、删除和改名前后的路径。也可用 `--base HEAD` 比对 Git 或用 `--changes-file` 提供清单。Git 不包含被忽略且未跟踪的文件。报告出现 `local_untracked` 时检查未纳管的本地留痕，必要时用 `--base HEAD --include-local` 复核。
- 检查 `candidate`、`conservative`、`uncertainties`、`fallback_reasons`。有 `web` 时检查项目、版本、依赖链、原生动作、未映射文件及风险。`repository` 中的空列表表示建议全仓。零候选、工具不可用、发现缺口与旧报告都不能证明无需验证。
- 普通查询不执行仓库代码。仅在可信工作树按需使用 `--collect-python` 或 `--collect-playwright` 核对原生清单。新增或删除、配置变化、切换工作树或结果可疑时重新选择，必要时加 `--verify`。清单和构建命中均不能用作测试通过证据。

按版仓库将暂存路径、原生登记与筛选结果交叉核对，检查下游版本及合集。图过期时先修正。核对每次必跑目标是否遮蔽局部检查。通用 `--mode audit` 只对照原受影响范围，需要全量证据时另跑仓库完整入口。解析缓存只复用相同输入的静态结果，引用目标、实际交付文件和本次执行结果仍要核实。

查看 `impact.baseline`、`impact.deferred`、`impact.summary` 和动作的 `traces`。对照 `setup`、`case`、`page` 阶段的脚本记录、资源和部分页面操作。观察到页面调用无法证明某项断言只依赖哪个值。基于单函数轨迹的选测不扩展到多文件或生成页。独立声明的 `daily` 可合并多个符合条件的输入。完整受影响范围用 `--mode affected`，同一暂存树对照用 `--mode audit`。 仅消费固定内联脚本的构建可声明 `scriptInputs`，先证明没有其它读取。

## 提交前主动运行

在允许执行代码的目标工作树中，Agent 按 `tenet-repository-test-gate` 仅暂存本次修改，用同一可信入口运行以下步骤。`verify` 内部对暂存内容重新选择，无须再传 `--base`、`--changed` 或旧报告。普通新仓库可直接调用，不要求有 `scope` 脚本、专用配置或 Git 钩子。

```powershell
$入口 = @('-I', '-B', '-X', 'utf8', $工具, 'verify', '--root', '.', '--staged')
$结果 = & $解释器 @入口 --progress | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or !$结果.ok_to_commit) { throw ($结果 | ConvertTo-Json -Depth 6) }
$结果 | ConvertTo-Json -Depth 8
```

核对 `status`、`actions`、`issues`、`notes`、`snapshot`，补齐项目另行要求的验收。紧邻提交执行 `& $解释器 @入口 --check $结果.run_id`，要求退出码为零、`status=confirmed`、`ok_to_commit=true`。已接入的仓库也可以从头到尾使用 `pnpm --silent scope verify` 和 `pnpm --silent scope verify --check 回执编号`。提交已核对的索引。修改或重新暂存后重新验证。

默认 `--mode auto` 可对有可靠证据的 Web 修改按原生用例选测。检查 `impact.summary`、`case_check`、`file_check`。选择依据不清时使用 `--mode affected`。接入或调整选测规则、调查漏选时使用 `--mode audit`，检查 `outside_proposal` 与未执行的后续动作。审计受阻时先排查原因，修复后再审计。项目完整门禁独立保留。

`--plan` 只预览。`docs_only` 没有执行测试。`needs_review`、`blocked`、`failed` 或缺少回执时按门禁调查，禁止当作通过。使用 `--output` 时看 `verification_status` 和实际报告。Python 解释器、补查用例、全仓授权见 `vitro-python-testing`。

### 核对日常声明与诊断

`daily.inputs` 只适用于已定位的单个受跟踪脚本或样式修改。启用后核对 `impact.audit_reason`、`impact.deferred` 和 `impact.node_deferred`。可选 `daily.nodeFallback` 用包内同目录的 `*.daily.test.mjs` 缩小 Node 包级兜底，保留关联、必跑、直接读源和实际读到改动文件的测试。间接调用文件接口的助手首次仍要检查，只有成功采集到测试入口、工具和环境相同且两棵树除本轮文件外完全相同，才可以复用间接读取记录。分开报告首次和复用耗时。只有同时声明独立专项与完整流程的原生规格才参与。首次即可按声明执行。不能排除动态依赖时使用 `--mode affected` 或显式关联。

按 `quality.slowest_ms` 查耗时，结合 `traces` 中的页面、文件读取和 `mapped.entryLines` 分析。可选 `daily.sourceMaps` 指向仓库内忽略目录，映射按生产脚本摘要保存，禁止随站发布。缺失轨迹不能用来排除测试。审计按相同暂存树比较浏览器身份和 Node 文件，分别核对建议外的失败及未运行项。

大型 Python 首次验证见 [文件级核查](references/cli.md#python-首次验证范围过大)。`select` 保留候选和保守清单。先读 `python_impact` 与 `verify --staged --plan`，核实补查项后运行实际验证。

## 执行与交付

1. 对声明 `.test-scope.json` 的网页项目，先用 `web --stage quick` 或 `web --stage check` 预览本轮计划。仅对可信且已获准执行的项目加 `--run`。已接入的项目可用 `pnpm scope plan --stage check --changed 路径` 预览，`pnpm scope check --changed 路径` 会先重新选择再执行。
2. 普通编辑先运行相关规则或源码检查。交互改动验证真实组件、浏览器和宿主。仅在验收需要生产或离线页面时准备对应产物。开发服务器已能验证的行为无需反复全仓打包。不要同时再跑覆盖相同工作的聚合脚本。
3. `build` 核对需要的构建目标，`publish` 准备项目声明的发布目录，`gate` 仅调用已声明的门禁。三者均不能替代仓库明确要求的操作。区分产物可用、已经部署和用户实际打开的版本，保护共享资源。`--force` 只用于确需重建的目标。
4. 核对退出码、`status`、`issues` 和每项 `state`。失败、未命中、未执行或部分验证必须说明。遇到缺口按实际入口补查，完成后按照 `tenet-repository-test-gate` 报告覆盖、失败与限制。若相关输入再次发生变化，重新选择并验证。

[命令与接入方法](references/cli.md)说明环境变量、阶段、收集和复用条件。

## 模式和耗时诊断

Python 先看 `python_imports` 的 `mode`、`max_depth` 和收集耗时。深度只提示风险，不能据此缩减范围。对照方法见 [命令说明](references/cli.md#python-导入对照)。

`verify` 是唯一提交验证动词。默认 `--mode auto` 日常验证，`--mode affected` 执行完整受影响范围，`--mode audit` 在此基础上对照快速方案。兼容参数 `--tier`，不要混用两个模式参数。回执仍读 `tier`。

在同一工作树执行 `& $解释器 -I -B -X utf8 $工具 diagnose --root . --limit 5`，指定本轮可追加 `--run-id 编号`。新版启动器可用 `pnpm scope diagnose`。未同步启动器时直接用 Python。只读历史，不执行验证。查看 `performance` 的队列、慢动作、慢例和同组趋势。默认 25 秒，`.test-verify.json` 可设 `budgetSeconds` 为 1 至 45 的整数。实际处理超过 45 秒（不含排队）暂停提交，定位、处置并记录原因。遇到通用误判按工具目录的 `维护指南.md` 主动修复并补回归。

## 全局输入

仅默认自动模式尝试缩小全局检查。查看 `global_analysis`。单独修改根目录 `tsconfig*.json` 的受支持诊断开关、两版都显式 `noEmit: true` 时，可运行声明的类型检查和必跑项目。pnpm 9 仅在局部 importer 变化、对应清单同时改动、安装锁一致、工作区和动作能定位时按包分析。根依赖、共享解析、构建语义、无法归类的配置仍需保留原门禁。用 `--mode affected` 核对未精简范围。

## 预检、隔离和失败续跑

真实提交验证先看 `preflight`，缺工具时核对目标工作树的安装位置。Python 目录之间互相污染可用 `--isolate-pytest`。修改过代码后，重新暂存并使用[日常修复验证](references/cli.md#修复代码后重新验证)，核对 `incremental` 和本轮新回执。若输入未变且存在 `resumable`，先按[续跑条件](references/cli.md#失败后续跑)核实全部成功前缀，再决定是否在原命令追加 `--resume 失败编号`。无明确依据时完整重验。

---
name: vitro-test-scope
description: 在 lab 或其他仓库选择 Python、JavaScript、TypeScript、React、Three.js、Node 和 pnpm 测试，按需构建，提交前自动验证 Git 暂存区并核对本轮回执。覆盖混合仓库、资源、路由、配置与构建复用。
---

# 按变更选择测试、构建与提交验证

## 先选范围

在支持的项目中，运行测试或决定是否构建前，先用受信任的 `lab` 中的筛选器查询目标工作树。混合改动一起提交给筛选器，再分别按技术栈验收。检查目标仓库的 `AGENTS.md`、门禁和本次授权。Python 同时遵守 `vitro-python-testing`，不能自行启动全仓测试。

```powershell
$工具 = 'D:/02-Coding/vitro_union/lab/孵化器/测试范围筛选器/__main__.py'
$解释器 = "$HOME/.conda/envs/vt/python.exe"
& $解释器 -I -B -X utf8 $工具 select --root . --changed '相对路径' --output '本地测试留痕/测试范围筛选器/日常/选择.json'
```

- 指定本轮改动的实际路径，重复 `--changed` 可包含源码、资源、测试、配置、删除和改名前后的路径。也可用 `--base HEAD` 比对 Git 或用 `--changes-file` 提供清单。Git 不包含被忽略且未跟踪的文件。报告出现 `local_untracked` 时检查未纳管的本地留痕，必要时用 `--base HEAD --include-local` 复核。
- 检查 `candidate`、`conservative`、`uncertainties`、`fallback_reasons`。有 `web` 时检查项目、版本、依赖链、原生动作、未映射文件及风险。`repository` 中的空列表表示建议全仓。零候选、工具不可用、发现缺口与旧报告都不能证明无需验证。
- 普通查询不执行仓库代码。仅在可信工作树按需使用 `--collect-python` 或 `--collect-playwright` 核对原生清单。新增或删除、配置变化、切换工作树或结果可疑时重新选择，必要时加 `--verify`。清单和构建命中均不能用作测试通过证据。

按版仓库将暂存路径、原生登记与筛选结果交叉核对，检查下游版本及合集。图过期时先修正。核对每次必跑目标是否遮蔽局部检查。通用 `--tier audit` 只对照原受影响范围，需要全量证据时另跑仓库完整入口。解析缓存只复用相同输入的静态结果，引用目标、实际交付文件和本次执行结果仍要核实。

查看 `impact.baseline`、`impact.deferred`、`impact.summary` 和动作的 `traces`。对照 `setup`、`case`、`page` 阶段的脚本记录、资源和部分页面操作。观察到页面调用无法证明某项断言只依赖哪个值。多文件或生成页一起变更时保留原范围。完整受影响范围用 `--tier affected`，同一暂存树对照用 `--tier audit`。 仅消费固定内联脚本的构建可声明 `scriptInputs`，先证明没有其它读取。

## 提交前主动运行

在允许执行代码的目标工作树中，Agent 按 `tenet-repository-test-gate` 仅暂存本次修改，用同一可信入口运行以下步骤。`verify` 内部对暂存内容重新选择，无须再传 `--base`、`--changed` 或旧报告。普通新仓库可直接调用，不要求有 `scope` 脚本、专用配置或 Git 钩子。

```powershell
$入口 = @('-I', '-B', '-X', 'utf8', $工具, 'verify', '--root', '.', '--staged')
$结果 = & $解释器 @入口 --progress | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or !$结果.ok_to_commit) { throw ($结果 | ConvertTo-Json -Depth 6) }
$结果 | ConvertTo-Json -Depth 8
```

核对 `status`、`actions`、`issues`、`notes`、`snapshot`，补齐项目另行要求的验收。紧邻提交执行 `& $解释器 @入口 --check $结果.run_id`，要求退出码为零、`status=confirmed`、`ok_to_commit=true`。已接入的仓库也可以从头到尾使用 `pnpm --silent scope verify` 和 `pnpm --silent scope verify --check 回执编号`。提交已核对的索引。修改或重新暂存后重新验证。

默认 `--tier auto` 可对有可靠证据的 Web 修改按原生用例选测。检查 `impact.summary`、`case_check`、`file_check`。选择依据不清时使用 `--tier affected`。接入或调整选测规则、调查漏选时使用 `--tier audit`，检查 `outside_proposal` 与未执行的后续动作。审计受阻时先排查原因，修复后再审计。项目完整门禁独立保留。

`--plan` 只预览。`docs_only` 没有执行测试。`needs_review`、`blocked`、`failed` 或缺少回执时按门禁调查，禁止当作通过。使用 `--output` 时看 `verification_status` 和实际报告。Python 解释器、补查用例、全仓授权见 `vitro-python-testing`。

## 执行与交付

1. 对声明 `.test-scope.json` 的网页项目，先用 `web --stage quick` 或 `web --stage check` 预览本轮计划。仅对可信且已获准执行的项目加 `--run`。已接入的项目可用 `pnpm scope plan --stage check --changed 路径` 预览，`pnpm scope check --changed 路径` 会先重新选择再执行。
2. 普通编辑先运行相关规则或源码检查。交互改动验证真实组件、浏览器和宿主。仅在验收需要生产或离线页面时准备对应产物。开发服务器已能验证的行为无需反复全仓打包。不要同时再跑覆盖相同工作的聚合脚本。
3. `build` 核对需要的构建目标，`publish` 准备项目声明的发布目录，`gate` 仅调用已声明的门禁。三者均不能替代仓库明确要求的操作。区分产物可用、已经部署和用户实际打开的版本，保护共享资源。`--force` 只用于确需重建的目标。
4. 核对退出码、`status`、`issues` 和每项 `state`。失败、未命中、未执行或部分验证必须说明。遇到缺口按实际入口补查，完成后按照 `tenet-repository-test-gate` 报告覆盖、失败与限制。若相关输入再次发生变化，重新选择并验证。

[命令与接入方法](references/cli.md)说明环境变量、阶段、收集和复用条件。

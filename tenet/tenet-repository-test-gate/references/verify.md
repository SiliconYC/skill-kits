# 验证即将提交的 Git 索引

从可信目标工作树根执行。确认工具和解释器的绝对路径，分别遵循项目与 `tenet-python-env-selection` 的环境约定。下面展示 Windows 的常见部署。其他机器可通过 `VITRO_SCOPE_CLI` 和 `VITRO_SCOPE_PYTHON` 指定同一工具的本机位置。未知来源的项目须先确认执行权限。

```powershell
$工具 = $env:VITRO_SCOPE_CLI
if (!$工具) { $工具 = 'D:/02-Coding/vitro_union/lab/孵化器/本地持续集成/__main__.py' }
$解释器 = $env:VITRO_SCOPE_PYTHON
if (!$解释器) { $解释器 = "$HOME/.conda/envs/vt/python.exe" }
$入口 = @('-I', '-B', '-X', 'utf8', $工具, 'verify', '--root', '.', '--staged')
$验证 = & $解释器 @入口 --progress | ConvertFrom-Json
$返回码 = $LASTEXITCODE
$验证 | ConvertTo-Json -Depth 8
if ($返回码 -ne 0 -or !$验证.ok_to_commit) { throw '请处理验证结果' }
```

核对本轮动作和项目规定的其他验收。准备用同一暂存区提交时再执行以下命令。用 `--python` 指定了目标解释器时，两次均传入同一解释器。

```powershell
$核对 = & $解释器 @入口 --check $验证.run_id | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or !$核对.ok_to_commit -or $核对.status -ne 'confirmed') {
    throw '回执已失效，重新验证本次暂存内容'
}
```

- 全程用同一入口。已有 `scope` 脚本的仓库也可依次用 `pnpm --silent scope verify` 和 `pnpm --silent scope verify --check 回执编号`。未接入的新仓库直接执行上面的命令。
- 快速验证由同一入口的默认 `--mode auto` 触发。Agent 要执行命令并读回结果。工具不会注册系统 Git 钩子。旧版 `pnpm scope` 启动器还没有 `verify` 时，直接使用可信的 Python 入口。
- 需要宽范围对照时执行 `& $解释器 @入口 --mode audit --progress` 或 `pnpm --silent scope verify --mode audit`。看 `impact.summary` 的 `mode`、`proposed`、`scheduled`、`outside_unpassed`，核对各步的 `case_check` 和 `file_check`。有遗漏先调查，不能用普通验证绕过。审计通过后用最新的 `run_id` 复核，可同时加 `--mode audit` 指定所需凭据。
- 仅需恢复精简前的原范围可传 `--mode affected`。它和审计均不会将局部结果自动升级成全仓证明。
- `--plan` 只预览。使用 `--output` 时将完整结果保存在仓库外或已被 Git 忽略的本地留痕中，读取摘要的 `verification_status`、`ok_to_commit` 及报告文件。普通 `select` 和日常的 `quick` 都不能产生提交回执。
- 验证会运行仓库代码。不要使用目标仓库里来源不明的工具副本，不擅自安装依赖、不自动发布、不把命令写入 Git 钩子。
- Python 相关补查可重复传入 `--pytest 相对路径`。全仓运行只在得到明确授权后加 `--allow-full-python`。混合项目分别核对各技术栈证据。
- 验证局部暂存时不能把工作目录里的未提交修复带进来。遇到不支持的隔离条件，使用独立工作树或可核实的等效原生入口，保护其他人的修改。仅确认最近一次成功的本机回执，有效期 15 分钟。失效时对真实提交内容重跑，不能复用旧的测试结论。

## Python 首次验证范围过大

当 Python 候选和保守文件的并集达到 100 份，或至少 30 份且占已知 Python 测试一半时，先读 `python_impact`。原始 `candidate`、`conservative` 供对照，`combined` 去重，`extra` 仅计保守新增，`catalog` 是已发现的测试文件数。查看 `hubs` 找出多条理由链经过的组件。文件数不代表用例数。

- `mode=files` 给出静态建议。核对 `selected_files`、`chains`、`fixtures`、`dynamic` 和 `mandatory`。实际采用看验证报告的 `applied`，实际执行看 `actions`。新增的 `--pytest` 只做补查。默认按变更测试、直接消费者和间接消费者依次运行，含已识别 GUI 依赖的目录分进程。首个失败后检查未执行的后续动作。
- `mode=review` 时查 `reason` 和 `unproven`。若仅保守范围大幅扩大，按提示核对静态候选并用 `--pytest` 补查。若候选已接近全仓或仍有不明入口，先核实变更边界、插件、共享夹具、外部读者和专项验收，必要时经授权按 `--mode affected` 验证。不得把 `needs_review`、空计划、预览或失败前已通过的部分当作提交许可。
- `forecast_seconds` 取最近至多五次相同文件分组、成功且无复用的 pytest 动作耗时中位数，缺样本时为 `null`。预测和文件占比都不能用来跳过测试。实际处理超过 45 秒查 `diagnose`，排队另计。
- 反射、运行时拼接、注解求值、插件注册和跨进程读取可能逃过静态推断。对这些入口补测。改变选测逻辑时用同树 `--mode audit` 对比失败清单，区分未执行与已通过。全仓测试仍须单独授权。

## 模式和耗时诊断

若回执含 `python_imports`，先查收集开销、最深包和实际模式。对照导入优化要保留相同解释器、工作树和测试清单。切换 `VITRO_CI_NAMESPACE` 后重新验证，不能沿用旧回执。

`verify` 是唯一提交验证动词。默认 `--mode auto` 日常验证，`--mode affected` 执行完整受影响范围，`--mode audit` 在此基础上对照快速方案。兼容参数 `--tier`，不要混用两个模式参数。回执仍读 `tier`。

在同一工作树执行 `& $解释器 -I -B -X utf8 $工具 diagnose --root . --limit 5`，指定本轮可追加 `--run-id 编号`。新版启动器可用 `pnpm scope diagnose`。未同步启动器时直接用 Python。只读历史，不执行验证。查看 `performance` 的队列、慢动作、慢例和同组趋势。默认 25 秒，`.test-verify.json` 可设 `budgetSeconds` 为 1 至 45 的整数。实际处理超过 45 秒（不含排队）暂停提交，定位、处置并记录原因。遇到通用误判按工具目录的 `维护指南.md` 主动修复并补回归。

## 执行前检查与测试隔离

实际 `verify --staged` 在启动测试前检查所选动作的解释器、pytest 可发现性、Node 与 pnpm 入口、可识别的本地工具和无前置的安装记录。对包含 Python 测试的包，也检查包目录下 Python 源文件中形如 `["pnpm", "exec", "vite", ...]` 的字面命令。查看 `preflight` 和 `issues`。缺少工具时先核对当前工作树、锁文件和安装位置。工具不安装依赖。动态命令、全局服务与浏览器就绪情况仍需真实执行确认。`--plan` 只用于预览。

每个原生验证动作单独使用临时目录，进程结束时回收。Windows 对子进程中含空值的 Git 注入配置转换表示，逐字节核实 Git 读取结果一致。保留用户环境和配置。验证子进程与续跑指纹都隔离外层调用编号 `CODEX_TOOL_CALL_ID` 和包装命令 `npm_lifecycle_script`，测试不得依赖这两项。不要输出配置值或凭据。

若多个 pytest 目录会共享 Qt 对象、全局注册器或环境状态，给原命令加 `--isolate-pytest`。已选文件按父目录分组，显式传入的目录整体保留给 pytest 递归收集。各组串行、独立启动，遇错停止，保留未执行组。需要拆分同一目录树时改为给出实际子目录，不要同时指定共同父目录。分组会重复会话夹具，先确认测试可独立运行。同组内部、固定端口、真实设备和外部应用仍需项目自行隔离。

## 修复代码后重新验证

先检查原报告的失败信息，修复后只暂存本次应提交内容。在原工作树再次执行原来的日常 `verify --staged` 或 `pnpm --silent scope verify`，保留必要的补查目录和隔离选项。不要把旧失败编号传给改过代码的验证。先按当前 HEAD 和整个暂存树选测，再比较上次失败快照与当前暂存树。不能只验证最后一次修复的差异。

- 默认 `--mode auto` 只考虑本工作树最近一次日常失败。证据最多保留 900 秒，沿用证据的连续修复不续期。首次提交也支持。成功后不跨提交保存测试成绩。计划预览与诊断不执行复用。
- 优先验证上次失败的独立步骤和文件。pytest 按原生用例身份优先运行旧失败，重试时遇错尽早停止。没有执行的项目仍待验证。文件内存在失败、跳过或收集不完整时，不把该文件记为可复用。
- pytest 重新收集并核对参数实例，记录执行、夹具准备和清理。Node 使用文件事件，Vitest 和 Playwright 使用原生报告。仅识别可枚举的标准命令。无文件参数的标准 Vitest 和 Playwright 入口需要再列举用例，历史可复用部分不足 3 秒时直接执行原命令。Playwright 的外部导航、共享服务、项目依赖、重试和专项轨迹不提供通用复用证明。
- 复核测试文件、导入闭包、祖先 `conftest.py`、声明或观测到的资源、工具与依赖标记。新增、删除、改名、配置或非源码输入变化，使用完整计划。前置产物、发布、强制检查、未知动态输入、共享状态和不完整报告不能用历史通过代替。遇到无法自动识别的外部数据或时间依赖，主动用 `--mode affected` 重新执行。独立测试不得依赖其它测试留下的副作用。
- 查看 `incremental.changed`、`first`、`executed_files`、`reused_files` 和动作的 `file_results`。只统计有文件证据的执行项。整组 pytest 仅完成收集时标注 `collection_only`。历史通过数见 `historical_cases`，不能计入本轮通过。历史用例累计毫秒 `historical_ms` 可能包含并行时间，不等于实际节省的墙钟时间。
- 无论复用多少，仍需所有必跑项有有效证据，检查新回执的 `ok_to_commit`，紧邻提交用新编号 `verify --staged --check`。对选测逻辑有疑问或修改了验证工具时，在相同暂存树执行 `--mode audit`，核对实际结果与缺失项。审计不使用历史测试结果，不能加 `--resume`，审计后只复核最新回执。强制验收照常执行。

## 失败后续跑

本节只适用于输入未变时显式使用 `--resume` 的情况。

先查看首个失败动作、`failure_examples` 和 `diagnose`。如果因一次性外部故障失败，且已核实 `resumable` 列出的所有前置测试均独立、没有后续动作需要的副作用，外部数据、服务和未跟踪依赖也没有改变，可给原验证命令追加 `--resume 失败编号`。下例沿用原来的两个测试目录与隔离方式，`$失败` 是上次失败回执的 JSON 对象。

```powershell
& $解释器 -I -B -X utf8 $工具 verify --root . --staged --isolate-pytest --pytest tests/a --pytest tests/b --resume $失败.run_id
```

只有最近一次失败的普通工作树验证可提供一次续跑，窗口为失败后 900 秒。实际重新选测、预检并核对本机记录。HEAD、暂存树、工作树、工具、级别、计划、环境、Git 配置或已核实的安装标记变化时，去掉 `--resume` 重新验证。修改测试或业务代码后，按上一节用普通日常命令重新验证。不确定外部输入、需要全新结果、存在共享副作用或项目明确要求重跑时，执行原完整命令。不得以此跳过必要验收。

若上轮修复验证把旧失败组提前，续跑会先核对原计划和环境，再在相同的连续独立测试中还原执行顺序。只保存优先组标识，命令来自本轮计划。优先组不再独立、跨越其他步骤或还原后与成功前缀不符时，按原命令重新验证。不要改写回执或手动跳过前置组。

只续用计划开头连续成功的独立 pytest 或直接 Node 测试，不跨越构建、浏览器、安装、发布、失败或未执行的步骤。需要轨迹或专项审计证据的步骤保留原执行要求。构建与安装仍按原规则核对产物。报告中 `resumed` 和 `resumed_from` 标出来源，`executed=false`。历史 pytest 数量保存在 `previous_counts`，跳过项不能计为通过。失败编号不能提交。续跑完成后用新的 `run_id` 执行 `verify --staged --check`，不要追加续跑、隔离或范围参数。

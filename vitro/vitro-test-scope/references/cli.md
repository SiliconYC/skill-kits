# 逐步使用本地持续集成

工具实现和协议由可信的 `lab/孵化器/本地持续集成` 维护，唯一 Python 入口是 `__main__.py`。使用现成的 Python 3.11 或更新版本。项目只需描述边界。工具不会替每个仓库复制解析器。

## 提交验证

使用当前工作树的正常索引。原生检查会清除临时 Git 环境变量。若默认索引与临时索引的基准或暂存树不一致，工具阻止执行。请在干净的独立工作树正常暂存并验证。

```powershell
& $解释器 -I -B -X utf8 $工具 verify --root . --staged --plan
& $解释器 -I -B -X utf8 $工具 verify --root . --staged --progress
& $解释器 -I -B -X utf8 $工具 verify --root . --staged --check 回执编号
```

- 先确认可信项目及授权。第二条命令实际运行项目代码，取出 `run_id` 供最后一条使用。快速核验限同一工作树、基准、暂存树、工具、解释器及环境标记，取最近一次的本机通过记录，15 分钟后失效。原地生成或复用的登记构建产物会在提交前重新核对。任何环境或依赖实质变化都应重新运行。核验不会把外部 JSON 当成通过回执。
- 工作树干净时原地验证。未暂存或未跟踪的内容可能改变测试结果，小型项目会尝试隔离暂存副本。普通独立 pnpm 单包可在锁文件与安装记录一致且没有本地链接时连接已装依赖。存在工作区链接、超大资产等不能安全隔离的情况时，改用独立工作树。不要自动暂存、清理或藏起别人的文件。
- 常见 pytest、pnpm 单包和工作区先用零配置识别。只在确认支持时把文件范围交给运行器，检查实际选中的命令。浏览器场景、动态路由、定制产物等按需用 `.test-scope.json` 声明。仓库提交时的固定检查和全局门禁可在 `.test-verify.json` 中补充。两者均可省略。
- 运行阶段才读取实际用例位置。默认 `--mode auto` 对可识别的低风险 Web 改动尝试精简。遇到不透明入口时保留原动作。核对 `impact.summary` 和 `actions`，区分 `collection.count`、原受影响量、建议量和实际通过量。不得用发现数量冒充已经执行。
- `--mode affected` 保留原受影响范围。`--mode audit` 执行原受影响范围，对照原生实例和 Node 文件。审计未通过时同一工作树的同一文件同类变更会暂停精简，重新审计通过后恢复。用 `--check 回执编号 --mode audit` 可确认级别。没有可精简项时照常处理原动作。
- 已声明的多包项目可用 `direct: true` 的 `links` 以 `{name}` 在目录和测试文件间建立约定。核对 `web.widened` 和 `web.unmapped`，保留例外入口。普通新项目先使用已有原生脚本。
- 完整说明及 JSON Schema 位于可信 lab 的 `孵化器/本地持续集成/资料/协议/提交验证.md`。开发时的 `select` 和 `web` 保持原义。`verify` 的 `policy` 描述静态选择的限制，实际自动验证单独查看 `ok_to_commit`、各动作状态和验收要求。

## Python 首次验证范围过大

当 Python 候选和保守文件的并集达到 100 份，或至少 30 份且占已知 Python 测试一半时，先读 `python_impact`。原始 `candidate`、`conservative` 供对照，`combined` 去重，`extra` 仅计保守新增，`catalog` 是已发现的测试文件数。查看 `hubs` 找出多条理由链经过的组件。文件数不代表用例数。

- `mode=files` 给出静态建议。核对 `selected_files`、`chains`、`fixtures`、`dynamic` 和 `mandatory`。实际采用看验证报告的 `applied`，实际执行看 `actions`。新增的 `--pytest` 只做补查。默认按变更测试、直接消费者和间接消费者依次运行，含已识别 GUI 依赖的目录分进程。首个失败后检查未执行的后续动作。
- `mode=review` 时查 `reason` 和 `unproven`。若仅保守范围大幅扩大，按提示核对静态候选并用 `--pytest` 补查。若候选已接近全仓或仍有不明入口，先核实变更边界、插件、共享夹具、外部读者和专项验收，必要时经授权按 `--mode affected` 验证。不得把 `needs_review`、空计划、预览或失败前已通过的部分当作提交许可。
- `forecast_seconds` 取最近至多五次相同文件分组、成功且无复用的 pytest 动作耗时中位数，缺样本时为 `null`。预测和文件占比都不能用来跳过测试。实际处理超过 45 秒查 `diagnose`，排队另计。
- 反射、运行时拼接、注解求值、插件注册和跨进程读取可能逃过静态推断。对这些入口补测。改变选测逻辑时用同树 `--mode audit` 对比失败清单，区分未执行与已通过。全仓测试仍须单独授权。

## Python 导入对照

`select --collect-python` 的 `discovery.entries[]` 与 `verify` 的 `actions[]` 可提供 `python_imports`。仅匹配原生实现的 CPython 3.11 在独立 pytest 子进程自动启用 `single_pass`。`custom`、`unsupported` 和 `disabled` 均保留原生路径处理。`max_depth` 至少 12 层时检查 `example`，有 `collection_seconds` 时再结合实际耗时判断。诊断不会改范围。

固定环境和输入，分别用默认值与子进程环境 `VITRO_CI_NAMESPACE=off` 重新收集，使用 `select --verify` 避免命中旧清单。核对用例顺序、模块来源和搜索路径。开关纳入指纹，最终提交使用同一环境取得和核验回执。不要修改系统环境或补包入口。

可信 lab 内的 `G_套件/C_服务/A_零件/x200_系统管理/命名空间路径.py` 同时供 CI 和 Ceno 使用。共享源码参与收集和验证身份，缺件时 CI 恢复原生。只在原生路径未变时复用现有结果，`single_pass` 表示装入成功，不代表每条导入都走了快路径。Ceno Qt 桌面另用 `CENO_STARTUP_NAMESPACE=off`，验证步骤见 `vitro-python-testing` 的 `references/tools.md`。

## 选择与按需收集

以下命令从目标工作树根运行。`$工具` 与 `$解释器` 见 [主说明](../SKILL.md)。

```powershell
& $解释器 -I -B -X utf8 $工具 select --root . --base HEAD
& $解释器 -I -B -X utf8 $工具 select --root . --changed 'tests/game.spec.ts' --collect-playwright --collect-budget 15
& $解释器 -I -B -X utf8 $工具 select --root . --changed 'src/game.py' --collect-python $解释器 --collect-root . --collect-budget 10
& $解释器 -I -B -X utf8 $工具 service status --root .
& $解释器 -I -B -X utf8 $工具 service stop --root .
```

`--collect-python` 指向目标项目实际使用的可信解释器。Playwright 只用本地 `@playwright/test` 列出清单，核对文件、项目和数量。两者都会执行项目的发现代码。测试入口、配置、夹具、注册输入或环境变化可能使清单失效。将动态读取的文件和环境变量补入 `collectionInputs` 与 `collectionEnv`。普通 `select` 和 `web` 预览保持静态。`web --run` 将要执行含 `@specs` 的动作时自动核对清单。Node、tsx 等直接按测试文件执行。监听有缺口时重新扫描，`--service off` 可独立运行。

## Web 动作

```powershell
& $解释器 -I -B -X utf8 $工具 web --root . --changed 'src/changed.ts' --stage check
& $解释器 -I -B -X utf8 $工具 web --root . --changed 'src/changed.ts' --stage check --run --progress
& $解释器 -I -B -X utf8 $工具 web --root . --target web-host --run
```

将示例路径或目标替换为项目实际值。`--target` 用于明确的既有目标，不可用来绕过依赖变更调查。`--output` 保存完整 JSON。成功的计划只有 `planned` 或 `reusable`。执行的有效结果为 `completed`，子项分别说明 `passed` 与 `reused`。`no_targets`、`blocked`、`failed` 均不能作为通过证据。查看 `issues`、`other_checks`、`actions[].log_tail` 和退出码，处理失败后重试。混合改动仍须单独完成 Python 验收。

`pnpm scope` 是可选入口。项目脚本加载分发的 `vitro-test-scope/scripts/web.cjs`。`select` 只查询，`plan` 只预览。`quick`、`check`、`build`、`publish`、`gate` 会执行对应阶段。未给来源时按 `--base HEAD` 查询，建议明确列出当前改动，避免并行任务相互干扰。没有声明某阶段时查阅项目原生入口。

`untrackedLocal` 只用于仓库明确声明的未跟踪留痕。看 `local_untracked` 的样例和数量，`pnpm scope select --include-local` 可复查全部 Git 变动。已纳管文件、重命名双方和显式清单保留。普通源码引用的资源会重新纳入。`localReviewers` 仅供核实过的留痕生成工具和审片页。`independentPython` 逐个声明独立脚本，真实消费关系与 Python 验证仍然有效。不能拿这些规则屏蔽交付资产。

部署不同可用 `VITRO_SCOPE_LAUNCHER`、`VITRO_SCOPE_PYTHON`、`VITRO_SCOPE_CLI` 分别指定启动脚本、解释器及 `__main__.py` 的受信任绝对路径。不要从陌生仓库加载工具副本。`VITRO_SCOPE_RUNTIME` 仅用于隔离测试或独立用户缓存，日常保持默认以便共用队列。

## 复用条件

按工作树、目标定义、锁文件、工具链、构建参数、环境变量、实际输入与前置输出核对。通常还会读取跨目录的静态导入。执行中源码、显式输入或构建产物改变需重新核验。上次成功且本地输出完整一致才能复用。仅刷新页面时，还需核对未改动的装配输入和原有输出。产物移动、损坏或失效就重新构建。未在声明中覆盖的外部输入、网络依赖、手工导出和发布环境须单独验证。不能证明可复用的目标应关闭复用或强制重建。

同一工作树的动作串行执行，重任务在本机共享队列。出现 `[等待]` 时不要再开一组相同任务。只在核对独立文件、无需浏览器和打包器的短检查中使用 `light`，时限为 10 秒。单项执行上限在 `web` 默认 900 秒，在 `verify` 默认 1800 秒。按项目实测设置 `--timeout`，不要用它延长排队。

完整协议及示例见可信 `lab` 的 `孵化器/本地持续集成/资料/协议/网页范围与构建.md`。

## 模式和耗时诊断

`verify` 是唯一提交验证动词。默认 `--mode auto` 日常验证，`--mode affected` 执行完整受影响范围，`--mode audit` 在此基础上对照快速方案。兼容参数 `--tier`，不要混用两个模式参数。回执仍读 `tier`。

在同一工作树执行 `& $解释器 -I -B -X utf8 $工具 diagnose --root . --limit 5`，指定本轮可追加 `--run-id 编号`。新版启动器可用 `pnpm scope diagnose`。未同步启动器时直接用 Python。只读历史，不执行验证。查看 `performance` 的队列、慢动作、慢例和同组趋势。默认 25 秒，`.test-verify.json` 可设 `budgetSeconds` 为 1 至 45 的整数。实际处理超过 45 秒（不含排队）暂停提交，定位、处置并记录原因。遇到通用误判按工具目录的 `维护指南.md` 主动修复并补回归。

## 混合提交的扩大范围

`select` 报告有 `web.local_fallback_inputs` 时，检查每条 `fallback_reasons`。仅在项目已声明 `trackImports: false` 且其余网页输入逐一命中 `check` 时，才可按 `vitro-python-testing` 显式补查 Python 并同时执行网页门禁。检查 `web.python_test_inputs` 中的资料与候选测试，路径常量不能证明断言有效。不要为通过本次提交而关闭导入追踪。未映射测试、解析缺口和未知输入需补齐依据再验证。

## 处理慢测与排队

先查 `diagnose` 的 `failed_cases` 和原始回执的 `actions[].failure_examples`。遇到长流水线末尾失败，先单独复现失败动作，修复后再按暂存树完成全部必跑验证。原始结果可能含异常片段，分享前先检查。没有用例计时记录不能证明没有慢项。

- 使用 `--output` 时从标准输出摘要或 JSON 文件都能读取排队和处理时长。先看 `active_seconds`。45 秒警戒和日常预算只计算实际处理，包含分析、收集、执行和核验。总时间 `elapsed_seconds` 另含 `queue_seconds`。测试脚本内部的固定等待仍是测试成本。
- 排队看 `queue_breakdown`、`queue_predecessors` 和 `scheduler`。前方 PID 只反映登记当时的情况。不同工作树优先独立验证。同一工作树、同仓浏览器或发布、未核准独立运行的聚合门禁、显式共享资源按登记顺序等待。声明 `parallelReadOnly` 前核实跨工作树安全。只有 `verify` 实际编入只读批次的门禁（`parallel_read_only=true`）才免占同仓网页资源。浏览器、`@specs` 收集、发布、显式共享资源仍互斥。`web --run` 不读取此声明。不要重复提交同一任务，不要杀其他 Agent 的进程。
- 默认累计等待上限为 60 秒与 `--timeout` 中较小值。延长单项执行时限不会同步延长排队。排队超时没有通过回执，先查实际占用、工作树和暂存内容。必要时单独设置 `--queue-timeout 秒数`，不要循环重试或用私有运行目录绕开限流。不同仓库若共用固定端口或设备，各调用方使用相同的 `VITRO_CI_RESOURCE`。

本机普通执行位按逻辑处理器数分档。少于 6 个用 1 位，6～11 个用 2 位，12～15 个用 3 位，16～19 个用 4 位，20 个起用 5 位。可统一设置 `VITRO_CI_SLOTS` 为 1～5 的整数。多进程共用同一运行目录和配置。单轮内部允许的只读并行与执行位上限分开计算。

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

只续用计划开头连续成功的独立 pytest 或直接 Node 测试，不跨越构建、浏览器、安装、发布、失败或未执行的步骤。需要轨迹或专项审计证据的步骤保留原执行要求。构建与安装仍按原规则核对产物。报告中 `resumed` 和 `resumed_from` 标出来源，`executed=false`。历史 pytest 数量保存在 `previous_counts`，跳过项不能计为通过。失败编号不能提交。续跑完成后用新的 `run_id` 执行 `verify --staged --check`，不要追加续跑、隔离或范围参数。

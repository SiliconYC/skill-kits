# 逐步使用筛选器

工具实现和协议由可信的 `lab/孵化器/测试范围筛选器` 维护，唯一 Python 入口是 `__main__.py`。使用现成的 Python 3.11 或更新版本。项目只需描述边界。工具不会替每个仓库复制解析器。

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

同一工作树的动作串行执行，重任务在本机共享队列。出现 `[等待]` 时不要再开一组相同任务。只在核对独立文件、无需浏览器和打包器的短检查中使用 `light`，时限为 10 秒。完整门禁可能超过默认的 900 秒，按项目实测设置 `--timeout 3600` 等合适的时限。

完整协议及示例见可信 `lab` 的 `孵化器/测试范围筛选器/资料/协议/网页范围与构建.md`。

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

## 模式和耗时诊断

`verify` 是唯一提交验证动词。默认 `--mode auto` 日常验证，`--mode affected` 执行完整受影响范围，`--mode audit` 在此基础上对照快速方案。旧 `--tier` 和旧目录 `孵化器/测试范围筛选器` 继续兼容，不要混用两个模式参数。回执仍读 `tier`。

在同一工作树执行 `& $解释器 -I -B -X utf8 $工具 diagnose --root . --limit 5`，指定本轮可追加 `--run-id 编号`。新版启动器可用 `pnpm scope diagnose`。未同步启动器时直接用 Python。只读历史，不执行验证。查看 `performance` 的队列、慢动作、慢例和同组趋势。默认 25 秒，`.test-verify.json` 可设 `budgetSeconds` 为 1 至 45 的整数。超过 45 秒暂停提交，定位、处置并记录原因。遇到通用误判按工具目录的 `维护指南.md` 主动修复并补回归。

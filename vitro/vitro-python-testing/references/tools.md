# 本地持续集成使用指南

## 一、工具简介

`本地持续集成` 位于可信 lab 的 `孵化器/本地持续集成/`。

唯一入口是 `孵化器/本地持续集成/__main__.py`，实现位于可信 lab 的 `孵化器/本地持续集成/实现/`。模块方式及直接执行入口均可用；非仓库根目录调用时，使用入口的绝对路径并通过 `--root` 指定目标仓库。

它通过文件归属和依赖推导影响范围，默认静态分析。可在可信目标环境按需补充 pytest 收集。

**`select` 不运行测试用例，原生收集会加载项目代码、夹具和插件。** 动态关系需要补查。Web 项目显式执行的 `web --run` 见 `vitro-test-scope`，不能用它替代 Python 测试。

## 暂存后的自动验证

在可信目标根目录调用可信入口，`$工具` 指向上述 `__main__.py`，`$解释器` 是按环境规范选定的绝对路径。工具与目标解释器不同时分别指定。以下示例中的补查路径须换为实际项目内的相关测试。

```powershell
$入口 = @('-I', '-B', '-X', 'utf8', $工具, 'verify', '--root', '.', '--staged', '--python', $解释器)
& $解释器 @入口 --plan
$验证 = & $解释器 @入口 --pytest '组件/tests' --progress | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or !$验证.ok_to_commit) { throw ($验证 | ConvertTo-Json -Depth 6) }
$验证.actions
& $解释器 @入口 --check $验证.run_id
```

普通项目先不加 `--pytest`。确认实际范围、失败和其它门禁，再紧邻提交执行最后一步，核验退出码、`status=confirmed` 及 `ok_to_commit`。若工作树、暂存区或环境变化，按新快照复验。

## 二、使用方法

以下 PowerShell 示例从目标仓库根执行。从其他位置调用时把 `$项目` 设为目标根的绝对路径，`--changed` 仍相对该根。部署不同则替换工具位置，静态分析只需 Python 3.11 或更高版本。

### 1. 指定变更文件（推荐）

```powershell
$入口 = 'D:/02-Coding/vitro_union/lab/孵化器/本地持续集成/__main__.py'
$项目 = (Get-Location).Path
$py = "$HOME/.conda/envs/vt/python.exe"
& $py -I -B -X utf8 $入口 select --root $项目 --changed "模块/文件.py"
```

多个文件可以重复使用 `--changed` 参数。应提供完整的变更清单，包括新增、修改、删除的文件。

### 2. 根据 Git 差异自动分析

```powershell
& $py -I -B -X utf8 $入口 select --root $项目 --base HEAD
```

此方式包含相对基准的已提交差异、暂存与未暂存变更，以及未跟踪文件。

注意：

- `HEAD` 不会包含已经提交到当前 `HEAD` 的变更。分析功能分支时，应选择能够覆盖本次开发工作的正确基准。
- Git 忽略且未纳管的文件不会被自动发现，需要显式提供。
- `--changes-file` 读取 `{"schema_version":1,"changes":["src/main.py"]}`，清单路径用绝对路径。`--changed`、`--base` 和 `--changes-file` 三种输入方式互斥。

### 3. 保存报告与使用缓存

可添加以下参数：

- `--output "$项目/本地测试留痕/本地持续集成/日常/选择.json"`：保存完整 JSON 报告，终端仅输出简短收据。
- 默认服务自动管理解析缓存。需要指定持久缓存时加 `--cache "$项目/本地测试留痕/本地持续集成/日常/解析缓存.json"`。显式缓存会在内容变化时写回。

### 4. 按需驻留

`select` 和 `inventory` 自动启动或复用本机服务。不同工作树独立维护，默认空闲 900 秒回收。正常调用不必先查状态或每次停止。服务不可达时自动改用独立分析，检查 `runtime.note`。已提交的分析等待超时会报错，先查在途状态再试。

```powershell
& $py -I -B -X utf8 $入口 service status
& $py -I -B -X utf8 $入口 service stop --root $项目
```

- `--service off` 适合一次性 CI 或明确不希望启动服务的任务。
- `--verify` 强制重新枚举和校验源码。切换分支后存在疑点、漏报怀疑或环境变化时可用。仅加 `--verify` 不启动 pytest。
- 联调或自动测试需用独立的 `VITRO_SCOPE_RUNTIME` 绝对路径隔离实例，在 `finally` 中停止测试实例。不要对共享实例执行 `service stop --all`。

### 5. 核对可信 pytest 入口

先确认目标解释器及工作目录。以下示例假设已将目标项目的解释器绝对路径赋给 `$目标解释器`，目标从仓库根运行 pytest。

```powershell
& $py -I -B -X utf8 $入口 select --root $项目 --changed "模块/文件.py" --collect-python $目标解释器
```

多个独立入口可重复指定 `--collect-root`，传相对仓库根的项目目录。默认各入口共享最多 1 秒收集时间，还受本次静态分析后 3 秒剩余预算限制。已知首次初始化较慢、值得单独核实时，可显式设置 `--collect-budget 10`。不要无条件对全仓发起昂贵的收集。已决定执行相同范围时可直接用实际执行结果核对。

`discovery.entries` 为空表示仅静态分析。`collected` 是本次观察，`reused` 是历史文件清单。核对 `native_only`、`static_only` 与 `unmapped`，遇到 `budget`、`timeout`、`failed`、`partial` 时按实际入口补查。同一入口可共享核验结果。存在 `conftest.py` 或参数化等动态信号时不跨次复用。相同输入和预算下，失败后 5 秒内不会重复拉起。插件或未跟踪环境输入变化后，使用 `--verify --collect-python $目标解释器`。

## 三、结果解读

重点检查以下字段：

| 字段 | 含义 |
|---|---|
| `runtime` | 本次运行模式、刷新方式、工作树版本和核验依据 |
| `discovery` | 采用的配置与原生收集差异 |
| `no_static_consumer` | `uncertainties` 中未追到静态测试的变更，其他文件已命中时也要查 |
| `candidate` | 根据已识别依赖推导出的候选测试范围 |
| `conservative` | 考虑部分未知依赖及全局影响后的保守范围 |
| `uncertainties` | 静态分析无法确认的依赖或其他问题 |
| `fallback_reasons` | 扩大保守范围的原因 |
| `suggested_commands` | 推荐测试命令，仅供参考，尚未执行 |

`candidate` 和 `conservative` 均有 `mode` 字段：

- `none` 表示没有识别出关联测试，仍要核对动态依赖、项目布局及自定义测试。
- `subset`：选中了部分测试，可读取 `test_files`。
- `repository`：范围扩大至全仓。此时 `test_files=[]` 是压缩表示，**不是零测试**。

注意：保守范围也不是完整依赖覆盖的保证。应结合实际变更和不确定性判断验证范围。

## 四、执行测试

在目标仓库根使用目标项目的解释器和测试入口执行相关测试。`shadow_only` 和 `full_suite_required` 是分析协议字段，不授予全仓测试权限。若项目使用 pytest，可按实际文件执行以下命令。

```powershell
python -X utf8 -m pytest "模块/tests/test_功能.py" -q
```

执行前须确认测试文件列表和命令范围。

**特别注意：不得在没有测试文件参数时直接运行 `pytest -q`。这可能触发全仓测试。**

`select` 返回的推荐命令不构成全仓测试授权。无法确认覆盖范围时，遵守主 Skill 的授权与报告要求。

## 五、使用限制

1. 静态分析可能遗漏动态导入、运行时资源读取或其他隐式依赖。
2. 范围分析成功不代表测试通过。Windows 超长的测试清单使用 pytest 8.2 起支持的参数文件。核对 `actions[].files` 和 `test_counts`，不得直接截短测试列表。
3. 缓存仅用于加速分析，不保存测试通过结果。

工具的其他参数及分析细节，可按需查阅 lab 下的 `孵化器/本地持续集成/README.md` 和 `孵化器/本地持续集成/资料/协议/协议.md`。测试执行政策始终以主 Skill 为准。

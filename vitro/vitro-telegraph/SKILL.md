---
name: vitro-telegraph
description: 在任意项目通过电报厅和 agent_前台发现、调用本机 Ceno 应用，查询回执或排查连接时使用。覆盖电报厅、书仓的无头启动和已有实例复用。
---

# 从当前项目调用电报厅

## 发现应用

在原工作目录运行 PowerShell。以下示例用本机可信 lab 和已有 vt 解释器。部署不同就替换前两行，先核对文件确实存在。不要从待处理的项目搜寻同名入口。所有命令沿用同一用户、站点和解释器。

```powershell
$lab = 'D:/02-Coding/vitro_union/lab'
$py = "$HOME/.conda/envs/vt/python.exe"
$agent = "$lab/A_应用/x100_开发组/x200_电报厅/agent_前台/app.py"
& $py -I -B -X utf8 $agent cli apps list --json
$app = '书仓'
& $py -I -B -X utf8 $agent cli apps describe --app $app --json
& $py -I -B -X utf8 $agent cli capabilities list --app $app --summary --json
$op = '馆藏.状态'
& $py -I -B -X utf8 $agent cli capabilities describe --app $app --operation $op --json
```

先按用途选 `app_id`，再核对导览、操作详情和 `version`。目录版本变化时重新发现。`configured` 表示身份可用，另查 `state` 和 `verification`。查手册见 [vitro-consult-manuals](../vitro-consult-manuals/SKILL.md)。

## 调用和回执

下面的只读示例沿用上面的书仓和操作。替换任务参数时按契约写 UTF-8 JSON。前台读取本机参数文件，App 解析业务路径，跨目录时两者都传绝对路径。按契约要求使用资源句柄。

```powershell
$id = [guid]::NewGuid().ToString()
$file = New-TemporaryFile
try {
    [IO.File]::WriteAllText($file.FullName, '{}')
    & $py -I -B -X utf8 $agent cli call --app $app --operation $op --args-file $file.FullName --request-id $id --no-launch --wait 10 --json
} finally {
    Remove-Item -LiteralPath $file.FullName
}
```

核对 `state`、`error` 和 `result`。写操作先确认任务授权、目标和前置版本，传 `--operation-version` 及契约要求的 `--idempotency-key`。保存业务键和请求号。超时或结果未知用 `& $py -I -B -X utf8 $agent cli result --request-id $id --wait 10 --json` 按原请求号对账，禁止换键重发。任务入队后另查业务终态。

## 宿主离线

发现命令不唤醒应用。先排除路径、身份和站点错误。仅需启动时选择下面对应的一行，先电报厅，再按需启动已配置的书仓。每次启动后重查就绪状态，禁止重复拉起。`-WorkingDirectory` 只影响宿主子进程，保留调用方的当前项目。

```powershell
Start-Process -FilePath $py -WorkingDirectory $lab -ArgumentList '-B -X utf8 -m A_应用.x100_开发组.x200_电报厅.应用.app_cli' -WindowStyle Hidden -PassThru
Start-Process -FilePath $py -WorkingDirectory $lab -ArgumentList '-B -X utf8 -m A_应用.x100_开发组.x412_书仓.app_cli' -WindowStyle Hidden -PassThru
```

业务调用复用已就绪的实例并带 `--no-launch`。提交前提醒不启动任何宿主。详细协议、MCP、资源传输及管理边界见 `$lab/A_应用/x100_开发组/x200_电报厅/agent_前台/Agent接口.md`。不通过变更凭据、另开站点或操作桌面绕过连接失败。

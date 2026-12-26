---
name: vitro-ai-toolbox
description: 仅在用户明确要求使用 AI 工具箱时使用，包括显式调用 $vitro-ai-toolbox。
---

# 使用 AI 工具箱

通过 [vitro-consult-manuals](../vitro-consult-manuals/SKILL.md) 查《AI 工具箱使用手册》的「查找工具与入口」。工具说明由 lab 维护，也可直接搜索并读取当前实现附带的文档。核对参数、返回值、写入范围后再调用。

用已有 vt 解释器在目标项目运行下面的 Python 代码（PowerShell 7 可将 UTF-8 代码通过管道传给 `& "$HOME/.conda/envs/vt/python.exe" -I -B -X utf8 -`）。若部署不同，替换为可信的 lab 绝对路径和已有解释器。仅调整当前进程的导入路径，保留目标工作目录。

```python
import sys
from pathlib import Path

lab = Path("D:/02-Coding/vitro_union/lab")
sys.path.insert(0, str(lab))
from 孵化器.AI_工具箱.AI_工具箱_入口 import AI_工具箱_类

工具箱 = AI_工具箱_类(arg_Agent="Codex", arg_上下文="核对当前项目的 Python 扫描参数")
print([项["工具名"] for 项 in 工具箱.api_搜索("扫描")])
print(工具箱.api_读取文档("通用_python_反模式扫描器"))
```

- 按任务替换 Agent、上下文和工具名。用 `工具箱.api_调用(工具名, **参数)` 取得原生结果。保留数组等原生参数类型。
- 项目根、输入和保存目录显式传目标项目的绝对路径。扫描器的目标列表按该项目根填写。例如在目标根执行 `工具箱.api_调用("通用_python_反模式扫描器", arg_项目根目录=Path.cwd(), arg_目标列表=["src/main.py"], arg_扫描项目="超大脚本")`。替换示例文件，核实实际扫描清单。Ceno 专用巡查需对应应用登记。
- 调用记录由工具箱统一保存，`api_扫描留痕` 在 lab 下归档，按回执找索引。修正前审阅计划，按授权应用。图标选取另见 [vitro-tabler-svg-search](../vitro-tabler-svg-search/SKILL.md)。

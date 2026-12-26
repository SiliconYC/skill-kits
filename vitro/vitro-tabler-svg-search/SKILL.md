---
name: vitro-tabler-svg-search
description: 在任意项目为按钮、菜单、工具栏或状态提示挑选、补充、替换图标，查找 Tabler SVG，或核对图标短路径时使用。用 AI 工具箱无头搜索内置素材。绘制新图、编辑 SVG 内容或搜索外部素材时不触发。
---

# 选择内置 SVG 图标

先看相邻控件的图标风格和调用方式。把意图转成简短的英文动作或物件名，例如“搜索”用 `search`，“收藏”可分别查 `star`、`heart`、`bookmark`。填入实际 Agent 和任务。

用已有 vt 解释器在目标项目运行下面的 Python 代码（PowerShell 7 可将 UTF-8 代码通过管道传给 `& "$HOME/.conda/envs/vt/python.exe" -I -B -X utf8 -`）。若部署不同，替换为可信的 lab 绝对路径和已有解释器。仅调整当前进程的导入路径，保留目标工作目录。

```python
import sys
from pathlib import Path

lab = Path("D:/02-Coding/vitro_union/lab")
sys.path.insert(0, str(lab))
from 孵化器.AI_工具箱.AI_工具箱_入口 import AI_工具箱_类

工具箱 = AI_工具箱_类("Codex", "为搜索框挑选线框图标")
结果 = 工具箱.api_调用("SVG关键词搜索", arg_关键词="search magnifier", arg_风格="outline", arg_数量=5)
print(结果)
```

- 风格可选 `outline`、`filled`，省略时查两种。空格分隔的词必须全部命中。结果过多时加限定词或把 `下一偏移` 传入 `arg_偏移`。无匹配时减词、换同义词或放宽风格。
- 根据 `列表` 各项的名称、分类和标签判断含义。需要核对时把完整短路径（如 `outline/search.svg`）作为关键词精确查询。只采用实际命中的 `短路径`，沿用调用处的图标接口。
- 无需打开飞将、操作剪贴板或请用户挑图。查不到合适图标时说明缺口，不猜文件名。更多参数用 `工具箱.api_读取文档("SVG关键词搜索")` 核对。
- 短路径相对于 lab 的图标资产包。外部工程需要实际文件时，使用 `from G_套件.A_配置 import 顶级路径库`，按 `lab / 顶级路径库.tabler_svg_图标库_资产包 / 项["短路径"]` 读取命中项，检查文件存在。按目标项目的资源约定和许可要求接入，避免在业务代码里写死本机路径。

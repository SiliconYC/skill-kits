# skill-kits

给本地 Agent 软件使用的 skill 套装。

- [tenet](tenet/)：通用开发约定与 Skill。
- [builder](builder/)：构建、编译与打包技能；包含 [PyInstaller 体积优化](builder/builder-pyinstaller-size-optimization/SKILL.md)。
- [vitro](vitro/) 提供本机 lab 的公共工具。各 Skill 可从目标项目调用，不需要在项目中复制 lab。按实际部署核对 lab 根目录与 Python 解释器。

## Tenet 开发规范

新建大型系统或重构现有大型系统时，先按[成熟方案优先](tenet/tenet-reuse-first/SKILL.md)查证业内通行做法，确定哪些能力可以直接复用，哪些需要自研。

| 任务 | Python | React |
| --- | --- | --- |
| 编写、重构与审查 | [通用规范](tenet/tenet-python-general/SKILL.md) | [通用规范](tenet/tenet-react-general/SKILL.md) |
| 编写测试与组织验收 | [测试规范](tenet/tenet-python-testing/SKILL.md) | [测试规范](tenet/tenet-react-testing/SKILL.md) |
| 组织组件与公开入口 | [内聚组件](tenet/tenet-python-component-layout/SKILL.md) | [内聚组件](tenet/tenet-react-component-layout/SKILL.md) |

提交前由 Agent 按[仓库测试门禁](tenet/tenet-repository-test-gate/SKILL.md)调用本机 `verify --staged`，取得实际结果并核验回执。Python 和 React 分别保留各自的测试设计与验收规范。

## Vitro 公共工具

| 任务 | Skill |
| --- | --- |
| 发现应用、调用和查询回执 | [vitro-telegraph](vitro/vitro-telegraph/SKILL.md) |
| 查阅书仓 | [vitro-consult-manuals](vitro/vitro-consult-manuals/SKILL.md) |
| 提交前提醒与手动巡检 | [vitro-review-manual-scope](vitro/vitro-review-manual-scope/SKILL.md) |
| 显式使用 AI 工具箱 | [vitro-ai-toolbox](vitro/vitro-ai-toolbox/SKILL.md) |
| 选择 Tabler 图标 | [vitro-tabler-svg-search](vitro/vitro-tabler-svg-search/SKILL.md) |
| 跨仓库选择测试、核对 Web 构建与提交验证 | [vitro-test-scope](vitro/vitro-test-scope/SKILL.md) |
| 筛选并执行 Python 测试 | [vitro-python-testing](vitro/vitro-python-testing/SKILL.md) |
| C++ 构建与测速 | [vitro-cpp-service](vitro/vitro-cpp-service/SKILL.md) |

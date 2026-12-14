# PhotonWeave 光芯片设计验证

打开 dist/index.html 即可在本地提交网表、查看链路功率、回放工况及定位错误。原阵列工作台在 dist/simulator.html。命令行需要 Node.js 18+，无依赖安装。

## Agent 接口

评测方选择冻结合同 mzi、bank 或 hex，agent 返回一个 UTF-8 JSON 设计文件。每个提交独立求解。命令行从文件或标准输入读取网表，stdout 始终输出 JSON。退出码 0 表示通过、1 表示性能未通过、2 表示输入、结构或求解错误。最后一个可选参数生成可离线交互的工程图 HTML，需提供新文件名。

```sh
node bench.cjs example mzi > design.json
node bench.cjs verify mzi design.json run.html > result.json
node bench.cjs verify mzi - < design.json
node tests/benchmark.cjs
```

设计根对象含 schema（整数 1）、type、nodes、edges。nodes 由包含唯一 id 的记录组成；标识须以大写字母开头，可含大写字母、数字和下划线，最多 12 字符。edges 是 [源端口, 目的端口] 数组。每个外部和单元端口均须使用一次；a/b 为输入，c/d 为输出。求解与记录顺序无关。根级元数据不参与打分；单元中的未知参数会触发错误。example 输出可复现的可行基线，可改动连接和各单元参数后重新提交。

| 合同 | 单元字段 | 工况与目标 | 验收阈值 |
|---|---|---|---|
| mzi | q 上臂、p 输出相移 DAC | I1–I4 在 1548、1550、1552 nm 反序映射到 O4–O1 | 6 单元以内，目标 ≥0.95 mW，任何旁路 ≤0.02 mW，加热 ≤600 mW |
| bank | q 环 DAC、r 半径 µm、channel 基准谐振通道 1–4 | WDM 每次注入一个波长，1548–1551 nm 依次落到 D1–D4 | 4 单元以内，目标 ≥0.75 mW，任何旁路含 THRU ≤0.15 mW，加热 ≤250 mW |
| hex | q/p 上下臂 DAC、ra/rb 上下环 DAC、r 两环半径 µm | 6 个边界输入逐一激励，在三个 MZI 合同波长各路由到下一输出，I6 回到 O1 | 单胞 6 单元，目标 ≥0.8 mW，任何旁路 ≤0.1 mW，加热 ≤900 mW |

每工况输入 1 mW。波长回放为离散稳态工况。每个复振幅端口联立求解，包含闭环反馈。网络内部可有相干功率积累。report.frames 含工况、单元入射/输出光功率及加热功耗、各输出口功率、按 edges 原顺序排列的链路功率和目标。issues 提供稳定的 code、severity、part 与适用时的零基 frame。警告不单独触发失败。report.metrics 提供最差目标功率、峰值泄漏和总热功耗。任务合同、求解器和每次提交的输入通过版本与报告保留。

## 模型适用范围

本版本是公开、确定性的紧凑模型 benchmark。DAC 为 0–255 整数。依据附带的开源 gdsfactory strip 截面，权重环半径下限 3.5 µm，演示搜索上限 30 µm。六边形环半径按项目窗口 6–18 µm。TiW 电流密度与截面对应每通道 30 mA 上限，202 Ω 加热器，假设 Pπ 为 80 mW。全部合同使用固定模型与端口激励；本版未评测流片 DRC/LVS、热串扰、统计良率或实测闭环。参数资料见原站工艺说明及 dist/sources/presets.py。

# PhotonWeave 光芯片设计验证

在项目目录运行 python3 -m http.server 8765 --directory dist，打开本地首页选择阵列、任务和 DAC。仿真、验证和单元的器件参考共享当前标签页的实验配置。独立扫参工具位于 simulator.html?sweep=1。命令行需要 Node.js 18+，无依赖安装。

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

## 七胞冻结网表与 136 路 DAC

进入 dist/hex7.html。七个完整六边形共享八条边，每个不同边对应一只双 MRR 的 MZI。62 条双向内部连接、12 个外部/测试/终端端点占满 136 个引脚。网表版本 hex7-portmap-1；在“Agent 配置与端口表”可导出节点、胞、a/b/c/d 参考位置、内部连接及边界端口。links 的 a、b 是 ports 的零基下标。每个 TBU 两端对应 a/b 和 c/d，反向使用正向散射块的转置。

```sh
node bench.cjs example hex7 > controls.json
node bench.cjs verify hex7 controls.json replay.html > report.json
node tests/hex7.cjs
```

支持裸 136 元 JSON 数组或 {type:"hex7", topology:"hex7-portmap-1", dac:[…]}。每只 TBU 占连续 4 个整数码，顺序为上臂、下臂、上环、下环，T01 使用数组 0–3。示例是初始配置，可用于核对失败定位。返回码 0/1/2 分别为通过标称初筛、性能失败和输入无效。

一次提交固定同一 DAC 向量。报告给出 5 个 B 参考波长、8 个 C 输入/波长和 44 个 D 输入/波长工况；C/D 另附 4×4 复矩阵、有效效率和保真度。完整五端口谱采用 in1 单位入射，1540–1560 nm 每 0.05 nm 取样，滤波筛查在各波段内寻找局部峰并检查中心误差、峰间距与延迟起伏。报告 frames[].related 给出在当前输入与观测端之间正反向场重叠最大的链路，i 指向 mesh.links，pin 到单元编号为 floor(pin/4)。这是场关联定位。求解范围是全阵列标称稳态，任务 B 的单胞隔离、D 的自适应谱细化和任务书中的物理签核还需独立验证。

## 冻结七胞的参考配置

打开七胞工作台会载入 B 基线并选中通过工况。原默认配置可在“默认”按钮中复现。切换 B/C/D 会替换全部 136 路码并重新运行相同的验证器。调参后标记为自定义。五个端口均提供默认与当前配置的同色虚实线叠加。复振幅矩阵在同一输入顺序、波长和输出参考面下对照。失败表列出各门槛、默认值、当前值与超差量。

| 配置 | 本任务通过数 | 原默认 → 优化结果 |
|---|---:|---|
| B 滤波 | 2/5 | 1548.286 nm 与 1549.471 nm 均满足全部 B 单通道门槛；默认通过 0 个 |
| C 双波长路由 | 0/8 | 平均保真度 0.1095 → 0.6135 |
| D 宽带路由 | 0/44 | 平均保真度 0.0325 → 0.4921 |

固定模型 hex7-portmap-1，网表 JSON 的 SHA-256 为 ebcf4b966e64620ff23235f83d9fe2d6cffeafd8bb9508cf94b652597e2719b4。tests/hex7-baselines.cjs 另外检查求解器与器件模型的文件散列。冻结接线下，匹配的 out3 和 out5 的入射场为零。out2=T17.d 只依赖 T17.a；out4=T21.a 通过 T21.d←T17.c 也只依赖 T17.a。对于四个西侧输入，第 2、4 输出行成比例，故 rank(U)≤3。对本任务的酉目标矩阵 P，|tr(P†U)|²≤rank(U)·||U||²_F，因此 F≤0.75。C/D 在此硬件上无法达到逐波长 0.90、平均 0.95 的合同要求。基线保留全部失败工况。

```sh
node bench.cjs baseline hex7 B > baseline-b.json
node bench.cjs verify hex7 baseline-b.json replay.html > result.json
node tests/hex7-baselines.cjs
```

上例的验证退出码为 1，因为完整 57 项合同仍有失败；result.json 和 replay.html 可正常使用。Three.js 0.160.1 与许可证随包提供，场景从网表生成 34 个双环单元、62 条内部链路及外部接口。点击可选中器件或链路，放大所选 TBU 可观察双环和加热器。厚度、器件细节与外部接入线仅用于结构示意。无 WebGL 时可使用二维端口图。

### 搜索与复验

离线搜索使用 Python、NumPy、SciPy 和 Node。运行平台或复验整数配置只需 Node。search.py 用稀疏复数联立方程及正反向场导数优化连续加热相位，再舍入为 0–255 整数。B 的候选继续约束带内相位斜率并检查峰位置，C/D 用原 JS 求解器逐码局部搜索。所发布的通过数全部来自未修改的 Hex7.measure。

```sh
python optimization/search.py B b0.json
python optimization/refine_filter.py b0.json b2.json 2 350
python optimization/refine_filter.py b2.json b23.json 23 700
python optimization/search.py C c0.json
node optimization/polish.cjs C c0.json c1.json
python optimization/search.py D d0.json
node optimization/polish.cjs D d0.json d1.json
```

浮点搜索轨迹会随线性代数库而变化。已发布整数码以 dist/hex7-baselines.js 为准。

## 双版本七胞对照

v1 保留原始网表、默认配置和 B/C/D 基线。v2 的最小化范围是保留 62 条内部连线、同侧交换边界引出端、保持固定的西入东出封装引脚。交换西侧 in1(T04.c) 与 testW(T04.a)，东侧 out4(T21.a) 与 testE(T18.d)。out2 仍接 T17.d。每一侧各一次互换；单改西侧保留 out2/out4 行依赖，单改东侧保留西端 in1/in2 通过 T03.c 的单通道瓶颈。此定义下至少需要两次互换。v2 的出入射参考面仍为 TBU 引脚，三维外引走线为封装接入示意，未回标封装路径长度。

hex7-portmap-2 使用相同器件模型、求解器和通过判据。构建脚本为 optimization/build-hex7-v2.cjs。原默认 DAC 同时施加于两版，在 C/D 的全部 13 个波长，原版秩为 3，新版秩为 4（σ₁ × 10⁻⁹ 容差）。1541.134 nm 新版奇异值为 0.821957、0.649710、0.374426、0.048816。

| 任务 | v1 各自基线 | v2 各自基线 | v2 最差 F | v2 最差串扰 | v2 最差插损 |
|---|---|---|---:|---:|---:|
| C | 0/8，平均 F 0.6135 | 8/8，平均 F 0.9995 | 0.9995 | −30.43 dB | 0.56 dB |
| D | 0/44，平均 F 0.4921 | 44/44，平均 F 0.9943 | 0.9887 | −27.57 dB | 5.58 dB |

C 与 D 各使用一个 136 路整数量化控制向量；D 结果针对约定的 11 波长标称初筛。界面点网表按钮保留当前 DAC、输入、波长与相机视角，点 C/D 基线加载所选硬件的优化码。对照表另列两版各自基线，3D 紫色外引线标示改接位置。v2 的 B 按钮复用旧版 B 码，供交叉测试。本次未优化新版 B。

    node bench.cjs baseline hex7-v2 C > v2-c.json
    node bench.cjs verify hex7-v2 v2-c.json c.html > c-report.json
    node bench.cjs baseline hex7-v2 D > v2-d.json
    node bench.cjs verify hex7-v2 v2-d.json d.html > d-report.json
    node tests/hex7-v2.cjs

verify 同时评价 B/C/D，退出状态仍取决于全部 57 个工况；读取 frames 中对应 task 的 pass 判据可复核单任务成绩。hex7 仍指定原版。裸数组须随任务参数指定版本，带 topology 的配置若与指定网表不匹配会被拒绝。

### main 自动发布

[打开 PhotonWeave 实验台](https://chenerb.github.io/photonweave-demo/)。main 的回归测试全部通过后，工作流将该提交的 dist/ 文件树同步到独立公开库 chenerb/photonweave-demo 的 main，由 GitHub Pages 发布。源仓库和 agent-kit.zip 保持私有。在 Pages 生成的实验分享链接可以直接在未登录的浏览器中打开。

推送到 main 后，GitHub Actions 运行 tests/ 下的全部 .cjs 回归套件。全部通过后，发布作业从同一提交收集 dist/ 静态资源，在原 Sites 网址原子替换整份实验台。部署作业读回提交号和资源包摘要，并校验首页、七胞页面和前端脚本。重新发布旧内容请在 main 上创建 revert 提交。

发布凭据存于仓库 Actions secrets。SITES_SERVICE_ACCESS 用于 Sites 私有访问，SITES_RELEASE_KEY 用于写入发布包。网站代码和资源的更新走此流程。修改承载发布接口的 deploy/worker.mjs、写入密钥指纹或存储绑定时，需通过 Sites 重新部署宿主，构建命令为 node deploy/build.mjs。

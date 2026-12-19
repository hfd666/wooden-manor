# 积木庄园 V0.16.0：深拆星发数窗口（方案 A）

- 分支：`feat/v0.15-complete`
- 日期：2026-12-19
- 版本：`package.json` / `index.html` 0.16.0；规则版本 `RULE_VERSION=4`；记录键 `wooden-manor:records:v4`

## 背景

V0.15.0 中深拆星的条件是“**任意发数**拆到 H%”。由于同一局可以继续打到 100%，且每 0.1% 加 7 分没有发数衰减，只要多打几发就必然拿到深拆 +1500 与第三颗星：26 发磨到 100% 同样显示 10000 分 / 三星“拆解大师”。真正的技术门槛只剩巧拆星。

## 规则变更（方案 A）

- 每关新增 `deepShots`（D，深拆发数窗口）；D ≥ P，且 D 取 P 或 P+1。
- 深拆星：**前 D 发内**确认拆除率达到 `deep`（H%）。与巧拆一样，按每块首次越线的 `creditShot` 归属，窗口之后确认的积木不计入 `deepTenths`。
- 得分公式不变：`tenths × 7 + 1500×巧拆 + 1500×深拆`，满分 10000。
- 后果：
  - 26 发磨到 100%：若前 P 发内已通关 → 2 星（通关+巧拆）8500 分；若连巧拆也没拿到 → 1 星 7000 分。不再出现满分或三星。
  - 3 星必须同时满足：通关、P 发内到 G%、D 发内到 H%；10000 分仍需三颗星加 100% 拆除。
- 新增快照/记录字段 `deepTenths`（前 D 发结束时的累计千分位拆除率）。

## 每关 D 与真实炮位标定

`scripts/visible-routes-test.mjs` 用固定炮位 `launchAt` 对十关逐一实射（桌面物理模式；塔桥与帕特农同时校验移动/桌面结果完全一致）。逐发拆除率（%）与星级序列：

| 关 | 关卡 ID | G / P / H / D | 真实炮位路线逐发拆除率 | 通关发 | 深拆发 | 星级序列 |
|---|---|---|---|---:|---:|---|
| 01 | `tower-bridge` | 70 / 3 / 85 / 4 | 34.7 → 72.9 → 81.4 → 90 → 93 | 2 | 4 | 0 2 2 3 3 |
| 02 | `taj-mahal` | 70 / 4 / 85 / 5 | 21.4 → 42.8 → 71.1 → 79.6 → 88.2 | 3 | 5 | 0 0 2 2 3 |
| 03 | `colosseum` | 70 / 4 / 85 / 5 | 33.6 → 55.8 → 59.7 → 83.5 → 92.7 | 4 | 5 | 0 0 0 2 3 |
| 04 | `arc-triomphe` | 75 / 3 / 80 / 4 | 3.2 → 22.3 → 79.7 → 80.1 | 3 | 4 | 0 0 2 3 |
| 05 | `notre-dame` | 75 / 4 / 85 / 5 | 27.9 → 60.6 → 83.5 → 84.0 → 85.0 → 86.9 | 3 | 5 | 0 0 2 2 3 3 |
| 06 | `parthenon` | 75 / 3 / 80 / 3 | 70 → 75.7 → 83.3 | 2 | 3 | 0 2 3 |
| 07 | `himeji` | 75 / 4 / 82 / 5 | 5.3 → 59.4 → 68.4 → 77.5 → 83.6 | 4 | 5 | 0 0 0 2 3 |
| 08 | `angkor-wat` | 75 / 5 / 85 / 6 | 16.2 → 18.1 → 54.8 → 70 → 83.7 → 86.6 | 5 | 6 | 0 0 0 0 2 3 |
| 09 | `neuschwanstein` | 75 / 5 / 82 / 5 | 10.4 → 20.8 → 34.1 → 52.6 → 86.6 | 5 | 5 | 0 0 0 0 3 |
| 10 | `saint-basil` | 75 / 5 / 82 / 5 | 0.6 → 6.5 → 12.5 → 23.1 → 84.3 | 5 | 5 | 0 0 0 0 3 |

- 旧关卡测试（居中 impulse 夹具）的路线全部保持通过；巴黎圣母院“先上层”路线第 6 发才到 85.4%，第 5（D）发时仅 74.0%，按新规则为 1 星（测试已改为断言 deep 窗口过期）。
- `scripts/worker-engine-test.mjs` 的 `progressFor` 用例新增“慢发积木不计入深拆窗口”断言；`scoring-test` 对每一关验证 26 发 100% 慢拆固定为 2 星 8500 分（前 P 发已通关前提下），并覆盖 `deepTenths` 临界值 849/850。

## 代码改动

- `src/level-catalog.js`：十关新增 `deepShots`（塔桥 4、泰姬陵 5、斗兽场 5、凯旋门 4、圣母院 5、帕特农 3、姬路 5、吴哥 6、新天鹅堡 5、圣瓦西里 5）。
- `src/scoring.js`：`RULE_VERSION=4`；`assess()` 接收 `deepTenths`，`deep = deepTenths >= deep*10`，返回值带 `deepTenths`。
- `src/demolition.js`：`progressFor(parts,total,{goal,par,deepShots})` 输出 `deepTenths`（`creditShot <= deepShots` 的累计拆除率）。
- `src/physics-engine.js`：重置与快照新增 `deepTenths`。
- `src/round-flow.js`：`observe()` 传入并比较 `deepTenths`。
- `src/records.js`：`RECORD_KEY` 升 `wooden-manor:records:v4`；校验 `quickTenths ≤ deepTenths ≤ tenths`、`shots ≤ par` 时 `quickTenths === tenths`、`shots ≤ deepShots` 时 `deepTenths === tenths`、`deep` 标志一致；v3 记录不再读取。
- `src/ui/objectives.js`：第三颗星文案 `深拆 D 发内·H%`。
- `src/ui/game-controls.js`：已通关未深拆时提示“再拆 x% 可获深拆星（还剩 N 发）”；窗口过期后提示“重试时 D 发内拆到 H% 可获深拆星”。
- `src/ui/pass-dialog.js`：
  - 深拆窗口内未得深拆：规则“再拆 x% 可获深拆星和 1500 分（限 D 发内）”，主按钮“继续拆到 H%”（关闭保留现场）。
  - 窗口过期且缺巧拆：“P 发内拆到 G% 可集齐三星”，主按钮“重试 · P 发内通关”。
  - 窗口过期、已有巧拆缺深拆：“D 发内拆到 H% 可获深拆星和 1500 分”，主按钮“重试挑战”。
  - 三星：保持“再挑战”/满分文案。
  - `passSummary` 新增 `retry` 标记，主按钮据此选择飞离保留现场或重置重开。
- `src/ui/level-picker.js` / `src/style.css`：行内目标改为 `G% 通关 · 巧拆 P 发 · 深拆 D 发内 H%`（字号 2.65cqw 保证单行不折行）；结算弹窗三颗星行改为弹性分布，避免长文案相互重叠。
- 版本：`package.json` 0.16.0、`index.html` meta `game-version` 0.16.0。

## 验证

- `npm test`：27 组脚本 / **42 项 PASS**，EXIT=0（新增十关真实炮位路线 12 条输出；总耗时约 +13 秒）。
- 无头 Chrome 实测 320 / 360 / 375 / 390 / 430 宽：HUD 第三颗星文案、选关每行目标文案、结算弹窗星级行均无溢出、无折行、无重叠。
- `npm run build` 成功。

## 注意与未验证项

- 旧 v3 记录（无 `deepTenths`）按新规则无法校验，已不并入 v4 新榜；v1/v2 仅保留为内部旧版快照，不在界面展示。
- 本次未重做关卡几何与炮位；真实炮位路线由现有几何与 `launchAt` 标定，若后续调整部件结构或质量，需要重新用 `scripts/visible-routes-test.mjs` 校准 D。
- 真机帧率/发热、真人首次通关率与发数中位数仍属人工验收项（同 V0.15）。

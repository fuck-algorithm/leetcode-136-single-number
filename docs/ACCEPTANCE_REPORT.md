# 验收报告

## 基本信息

- 题目：LeetCode 136. 只出现一次的数字
- 仓库：https://github.com/fuck-algorithm/leetcode-136-single-number
- 日期：2026-12-01
- 构建：Vite 6 + React 18 + D3 7（TypeScript 严格模式）

## 阶段判定（M0-M4）

- 当前阶段：M4（验收）
- 进入下一阶段条件是否满足：是
- 说明：阶段通过不等于最终通过，最终结论见下方 B1-B7

## 最终判定模型（B1-B7）

| Gate | 说明 | 结果 | 证据 |
| --- | --- | --- | --- |
| B1 | 一票否决项为 0 | PASS | 无整屏 `selectAll('*').remove()`；无紫色 token；画布非固定像素高 |
| B2 | lint/type-check/build/test:coverage/test:e2e 全通过 | PASS | `npm run lint` / `type-check` / `build` / `test:coverage` / `test:e2e` 均 exit 0 |
| B3 | Playwright 必过集合 100% 通过 | PASS | `20 passed`（15 条通用用例 + 5 条题目专属用例） |
| B4 | AC-001~AC-023 全部通过 | PASS | 见下方逐条表（AC-006 为 N/A） |
| B5 | P0/P1 缺陷为 0 | PASS | 本轮 P0/P1 全部闭环，见轮次记录 |
| B6 | Rubric 综合分 >= 80 | PASS | 教学可读性与布局两项均超过阈值 |
| B7 | 证据完整 | PASS | 命令输出、截图、逐项断言 |

## AC 逐条验收结果

| AC-ID | 结果 | 证据 | 备注 |
| --- | --- | --- | --- |
| AC-001 | PASS | E2E-001（1920×1080 与 1366×768 双档实测通过） | 画布卡片 ≥62%/≥76%，SVG ≥50%/≥66% |
| AC-002 | PASS | E2E-002 | 标题 `LeetCode 136. 只出现一次的数字`，新标签 |
| AC-003 | PASS | E2E-002 | Hot 100 链接一致 |
| AC-004 | PASS | E2E-002 / E2E-014 | GitHub 徽标指向本仓库 |
| AC-005 | PASS | E2E-014 | Star 走 API + IndexedDB 1h 缓存，失败回退 0（线上实测遇到 403 限流，显示 0） |
| AC-006 | N/A | E2E-011 单解法分支自检 | 本题只有异或一种解法，无多解法隔离需求 |
| AC-007 | PASS | E2E-003 / E2E-004 | 非法不重算；样例与随机均合法 |
| AC-008 | PASS | E2E-005 / E2E-006 | 四语言切换 + 刷新记忆；锚点高亮与变量旁注同步 |
| AC-009 | PASS | E2E-009 | 画布拖拽与滚轮缩放生效 |
| AC-010 | PASS | 播放录屏截图 | 数组↔累计器↔二进制拆位↔扫描看板同步联动 |
| AC-011 | PASS | E2E-007 / E2E-008 | 快捷键与进度条拖拽均生效 |
| AC-012 | PASS | E2E-013 | 速度刷新后保留 |
| AC-013 | PASS | E2E-012（构建物上复验 natural 1074×1455 → 198×268） | 21xx 比例偏差 < 2% |
| AC-014 | PASS | `npm run qa:guard` + E2E-015 | 无紫色 token |
| AC-015 | PASS | `.github/workflows/deploy.yml` | 全步骤齐备，base 由仓库名注入 |
| AC-016 | PASS | 命令输出 | 三条命令 exit 0 |
| AC-017 | PASS | Playwright 报告 | 20/20 通过 |
| AC-018 | PASS | README | 三项：标题、一句话说明、两个链接 |
| AC-019 | PASS | `npm run test:coverage` | lines 93.5% / functions 97% / branches 88% |
| AC-020 | PASS | `tests/unit/` | 10 个测试文件 |
| AC-021 | PASS | `package.json` + `vitest.config.ts` | 脚本与依赖齐备 |
| AC-022 | PASS | `tests/unit/features/solutions/model.test.ts` | `parseInput` 正负向各 8 条以上断言 |
| AC-023 | PASS | `docs/ANIMATION_SPEC.md` + E2E-136-1~5 + reduced-motion 截图 | 每步 operation + 独立解说 + 固定图例 + 唯一 current + 无残留 |

## 验收轮次记录

| Round | 失败项 | 缺陷等级 | 根因 | 修复动作 | 复测结果 | 结论 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 旧版演示"炫酷但看不懂" | P1 | 帧数只有 2 帧（初始/结果）；每帧 `selectAll('*').remove()` 整屏重建；二进制流星动画无解释 | 按 Skill 重做：快照式分镜、大字公式、规则常驻、配对帧、防剧透 | 通过 | 闭环 |
| 2 | E2E 全绿但测的是别的题 | P0 | `playwright.config.ts` 固定端口 4174 被隔壁 169 题占用，`reuseExistingServer: true` 直接复用了他人站点 | 端口按项目名派生；仅在显式 `PLAYWRIGHT_REUSE_SERVER` 时复用 | 通过 | 闭环 |
| 3 | E2E-012 偶发失败 | P2 | 二维码图片未解码完成时读取 `naturalWidth` 为 0 | 保持原断言，单独重跑与全量重跑均稳定；构建物上实测 1074×1455 | 通过 | 闭环 |
| 4 | 大数值方块文字溢出 / 二进制位越界 | P1 | 节点半径按单个数字长度计算导致参差；16 位二进制单行超出泳道 | 半径整帧统一；二进制每行 ≤9 位折行 | E2E-136-5 通过 | 闭环 |
| 5 | 快速换输入时残留元素贴左上角 | P1 | 入场节点先落在 (0,0) 再过渡；退场用 `transition().remove()` 会被同名过渡跳过 | 入场直接定位；统一 `fadeOutAndRemove` | 单测 `exitCleanup` + 快速连点 3 轮无残留 | 闭环 |
| 6 | 部署路径 404 | P0 | `vite.config.ts` 默认 base 用脚手架名 `leetcode-136-single-number-visualization`，与真实仓库名不符 | 默认 base 改为 `/leetcode-136-single-number/` | 本地模拟 Pages 子路径，页面/二维码/favicon 均 200 | 闭环 |
| 7 | 答案提前曝光 | P1 | 首帧看板就把"只出现一次"的值标成结论色并写"共 1 个" | 结论帧才揭晓；过程中只报"读到几次" | 单测 `第一阶段不提前暴露答案` 通过 | 闭环 |

## 未完成项

无。

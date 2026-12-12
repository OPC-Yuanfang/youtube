# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
_(none yet)_

## Open issues
- 2026-12-11 · 平台已补齐 lib/shipsite-funnel.js，SiteChrome.tsx 的三处 chrome 违规已修复（渲染 config.nav、可选 currentPath、usePathname + "use client"），build check 已通过 — 勿再对 SiteChrome 退回旧写法或手写 funnel 文件。 — why: run_d1c85260-e9f 第 2 次 build check 通过；tsc --noEmit 干净。 (from run_d1c85260-e9f)
- 2026-12-11 · 本树构建被平台缺口卡住：lib/shipsite-funnel.js 缺失且只读（SiteEvents.tsx 无条件 import 它，prebuild 不生成，git 历史也没有），npm run build 与 shipsite-check 都在 Turbopack「Module not found: ../lib/shipsite-funnel」失败；已 hand_off 平台补文件或改由构建产出。 — why: SiteEvents.tsx:14 + lib/shipsite-funnel.d.ts 声明了 installShipsiteFunnel；.cache/shipsite-check/last.log 是证据。平台补齐后直接重跑 npx shipsite-check --route /，勿再手写该文件（会被拒）。 (from run_d1c85260-e9f)

## Lessons
- 2026-12-11 · shipsite_contact_messages 必须保持收件箱契约形状 (id "msg_"+16hex, path, payload JSON {name,email,message}, created_at)；限流元数据放单独的 shipsite_contact_rate_limits 表（迁移 0004）。勿改回平面列 (name/email/ip_hash)，否则 Studio 收件箱读不到行。 — why: run_d1c85260-e9f 后修复发现：QA 留言写入但收件箱显示"无行"，根因是旧表列形状与契约不符；修复已在 preview+production 应用迁移 0004 并端到端验证。 (from run_f19d673b-096)
- 2026-12-11 · 首页首屏已按「取景器工作台」画过一次（render 1/1 用完）：首屏=一行标题+全宽白卡工具+五档帧墙结果；实测修复清单（帧墙布局不塌、手机表格转行卡、控件边框 3:1、tier-save :active、working 态 progressbar 带 aria-valuenow、结果入场动画、FAQ 去分隔线、mono 只用于尺寸数字、补 error 态）已全部写进 visual_recipe.css 与 route_states — why: 渲染已花完，QA 将按契约与实测发现复测；下轮勿重画首页，勿删 variant_defaults 里的控件规格（组件检查按它扫描）。 (from run_40fa58d3-a02-design)

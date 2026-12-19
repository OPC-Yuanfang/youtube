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
- 2026-12-17 · 收款接线在本站保持关闭：owner 尚未添加 PAYMENT_MERCHANT_ID/PAYMENT_PRIVATE_KEY/PAYMENT_TEST_*（check_site_setup secrets present=[]，ownerNotAdded 列出全部四个），域名 domain=null，站点按 freeFirstLaunch/publicSalesAllowed=false 免费首发，pricing 的 requiredS — why: run 2026-12-17 experiment checkout_wire_20261217 要求接通收款：核实 check_site_setup payments status=pending「the site's own Worker does not report them bound yet」，worker.mjs 只有 contact/events/stats 三个 API；平台规则禁止在站点仍在搭建/预览地址注册 webhook，修复轮不得打开收款。 (from run_01756c98-95d)
- 2026-12-11 · 平台已补齐 lib/shipsite-funnel.js，SiteChrome.tsx 的三处 chrome 违规已修复（渲染 config.nav、可选 currentPath、usePathname + "use client"），build check 已通过 — 勿再对 SiteChrome 退回旧写法或手写 funnel 文件。 — why: run_d1c85260-e9f 第 2 次 build check 通过；tsc --noEmit 干净。 (from run_d1c85260-e9f)
- 2026-12-11 · 本树构建被平台缺口卡住：lib/shipsite-funnel.js 缺失且只读（SiteEvents.tsx 无条件 import 它，prebuild 不生成，git 历史也没有），npm run build 与 shipsite-check 都在 Turbopack「Module not found: ../lib/shipsite-funnel」失败；已 hand_off 平台补文件或改由构建产出。 — why: SiteEvents.tsx:14 + lib/shipsite-funnel.d.ts 声明了 installShipsiteFunnel；.cache/shipsite-check/last.log 是证据。平台补齐后直接重跑 npx shipsite-check --route /，勿再手写该文件（会被拒）。 (from run_d1c85260-e9f)

## Lessons
- 2026-12-17 · 免费首发站点上 /api/pay/checkout 线上 404 是站点策略性关闭（无自有域名、公开展售未开启），不是代码故障；不应尝试接线修复，待公开展售开启后再接线并验证测试下单。 — why: 2026-12-17 结账步实验 chase 了不存在的代码问题，浪费一轮；根因是免费首发策略。 (from dijiang:turn_de06b439fda74e259857)
- 2026-12-13 · design_system.variant_defaults 与 visual_recipe.css 必须逐值一致：渲染实测修掉的值（控件边线 #9aa1a9→#6b7480）要同步改文档里的 variant_defaults，否则构建按文档造回阻断值。 — why: turn 2 自查发现 variant_defaults 仍写 #9aa1a9（实测 2.6:1 阻断），已改 #6b7480 并通过 check_design。 (from run_f7d82f7c-df1-design)
- 2026-12-13 · 首页首屏控件实测修复已写回 visual_recipe.css：控件边线必须用 #6b7480（对白 ≥3:1，#9aa1a9 只有 2.6:1 会阻断）、tier-copy 要有 hover/:active、tier-badge 必须横向排版（writing-mode:horizontal-tb，竖排是实测缺陷）、错误时刻 data-state="error" 要画出、结果行入场动画配 prefers-reduced-motion 直 — why: render_draft 2026-12-11 实测 measured_broken 四条阻断，修复已并入契约样式表，工程师按它建站。 (from run_f7d82f7c-df1-design)
- 2026-12-13 · check_design 的 components 检查按正文关键词扫描：正文组件章节必须逐条写出 primary button、secondary button、not-ready (disabled) state、upload area、text input、select、slider 这些英文名（中文别名不够）；JSON 契约里 route_compositions 收尾括号易失衡，整份重写时逐条数 {"entry":{"comp — why: run 本轮第 2–5 次 check_design 连续因 components 与 JSON 解析失败返工，找到规律后才通过。 (from run_f7d82f7c-df1-design)
- 2026-12-11 · shipsite_contact_messages 必须保持收件箱契约形状 (id "msg_"+16hex, path, payload JSON {name,email,message}, created_at)；限流元数据放单独的 shipsite_contact_rate_limits 表（迁移 0004）。勿改回平面列 (name/email/ip_hash)，否则 Studio 收件箱读不到行。 — why: run_d1c85260-e9f 后修复发现：QA 留言写入但收件箱显示"无行"，根因是旧表列形状与契约不符；修复已在 preview+production 应用迁移 0004 并端到端验证。 (from run_f19d673b-096)
- 2026-12-11 · 首页首屏已按「取景器工作台」画过一次（render 1/1 用完）：首屏=一行标题+全宽白卡工具+五档帧墙结果；实测修复清单（帧墙布局不塌、手机表格转行卡、控件边框 3:1、tier-save :active、working 态 progressbar 带 aria-valuenow、结果入场动画、FAQ 去分隔线、mono 只用于尺寸数字、补 error 态）已全部写进 visual_recipe.css 与 route_states — why: 渲染已花完，QA 将按契约与实测发现复测；下轮勿重画首页，勿删 variant_defaults 里的控件规格（组件检查按它扫描）。 (from run_40fa58d3-a02-design)

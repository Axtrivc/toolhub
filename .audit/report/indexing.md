# ToolHub 收录诊断 · 阶段 2

2026-11-25 · 比较从本地 main（3d9f55ad）构建的基线和 site-optimization 静态导出。GSC 覆盖截止 11 月 16 日，效果区间 8 月 24 日至 11 月 23 日。线上探测针对当时已部署版本。

## 修复与决定（按影响排序）

| 状态 | 事项 | 证据与处理 |
|---|---|---|
| 待决定 | 226 个「已发现」和 7 个「已抓取」 | coverage-issues.csv 只有分类计数。先导出各原因及已收录 URL，再对照工具词数、来源页、分类及最早发布提交。 |
| 已修 | 批量刷新工具 lastmod | 基线提交的 354 个日期全部在 11 月；基线按原脚本重新构建还会把 62 个工具刷新为改版日。新脚本按 Git 提交时间、英文正文、路由、独享组件及单条元数据/FAQ/公式记录计算，并跳过已审核提交。 |
| 待决定 | 参数化导航 | 373 个正式页面中有 6,394 个带参数的站内锚点，24 种目标。Footer、HomeSitemap、ToolDirectoryCards、ToolHubExplorer 是确切来源。待批准后调整抓取入口，保留用户筛选行为。 |
| 待决定 | GSC 报出的 7 个 404 和 1 个重定向错误 | 无示例 URL。Git 主线历史与静态出链未发现已撤销的真实页面；已建立 public/_redirects，实际 301 为 0 条。 |
| 已修 | 错误模板继承首页 canonical 和 index | 基线的 /404.html、/404/、/_not-found/ 同时输出 noindex、index 和首页 canonical。保留原界面，服务端错误路由清除继承值；三个导出文件实测仅一个 noindex，无 canonical。 |
| 已修 | 浏览器缓存跟随跳转后的成功响应 | public/sw.js 过去按 fresh.ok 缓存；新的两个缓存分支均要求 !fresh.redirected，并提升版本以清理旧缓存。普通 200、跟随跳转的 200、404 各验证两条分支。无法从此推出 GSC 个案根因。 |
| 已修 | sitemap 收录资格 | published 与 indexable 共用注册信息。显式 indexable=false 将同步输出 noindex,follow 并从 sitemap 排除，尚无工具设置该值。已下线的项目按 published 过滤。没有 priority/changefreq。 |
| 待决定 | 移动端遮挡 | 五页没有横向滚动。新访客横幅在四页盖住首屏控件，详见下表。 |

## GSC 能回答什么

coverage-daily.csv 在 10 月 16/17 日记录的是**所有未收录原因合计**从 148 到 259，已收录两天均为 137。无法把 +111 直接归给“已发现”。同日 Git 6316fb10 的说明为新增 111 个工具。推测两者有关，依据为时间和数量吻合；缺逐 URL 状态、Googlebot 日志以及上线时间证据，无法认定每个新增页的归属或抓取优先级被调低。11 月 16 日是 142 收录、258 未收录；未收录构成为 226 已发现、17 备用、7 已抓取、7 未找到及 1 重定向错误。

pages.csv 显示过去曾获展示的类型包括单位换算、最低还款、通用贷款和开发工具；其中 51 个工具及 7 个其他页面一级保护。哪类页面“当前已收录/未收录”的词数、外部链接、内链、分类与发布时间对照均为**无数据**。没有 coverage-urls 目录。没有展示、页面短或较新均不能用来判定收录状态。

daily.csv 和 devices.csv 合计均为 147 展示、0 点击（8 月 3、9 月 115、10 月 24、11 月截至 23 日 5）。pages.csv 的按页行相加为 201，两个口径分别报告。设备分解为桌面 139、手机 6、平板 2。低手机展示量与本地遮挡没有已证实的因果关系。

## 路由历史与线上重定向

遍历 main 可达历史的 app/tools、app/blog 的 page 文件，共 366 个不同工具/文章路由，均仍存在。枚举不同 Git blob，lib/tools.ts 43 版、lib/related-tools.ts 10 版、lib/blog-posts.ts 5 版、app/sitemap.ts 10 版；历史未跟踪生成的 sitemap.xml。扫描其余已提交 app 页面也未找到消失的路由。项目外旧部署、从未进 Git 的文件及外部拼错地址无数据。

源码扫描覆盖 app、components、lib、hooks、public，正式导出扫描覆盖全部 HTML 的相对、绝对、含查询及片段的同站锚点。aes-gcm 和 rwxr-xr-x 在 related-tools 的关键词数组，线上同名猜测路径均为 404；example.com/blog/free-tools 和 how-to-brew-coffee 均为示例域名；batch 文件名是模块路径。它们都没有已发布旧地址证据。没有为其增加跳转。没有转到首页或 /tools/ 的通配规则；当前规则集无链无环。

| curl GET 探测地址 | 状态或失败位置 |
|---|---|
| https://toolhub.axtrivc.com/ | 200 |
| https://toolhub.axtrivc.com/tools/length-converter | 308 → 200 |
| https://toolhub.axtrivc.com/tools/length-converter/ | 200 |
| https://toolhub.axtrivc.com/tools/length-converter/?value=73 | 200 |
| https://toolhub.axtrivc.com/?q=length | 200 |
| https://toolhub.axtrivc.com/tools/aes-gcm/ | 404 |
| https://toolhub.axtrivc.com/tools/rwxr-xr-x/ | 404 |
| https://toolhub.axtrivc.com/nonexistent-toolhub-audit-check/ | 无 HTTP 响应，curl 35（TLS 握手失败） |
| http://toolhub.axtrivc.com/tools/length-converter/ | 无 HTTP 响应，curl 52（连接未返回响应） |
| https://www.toolhub.axtrivc.com/tools/length-converter/ | 无 HTTP 响应，curl 35（TLS 握手失败） |
| http://www.toolhub.axtrivc.com/tools/length-converter/ | 无 HTTP 响应，curl 52（连接未返回响应） |

_redirects 只处理该 Pages 项目的静态规则；functions/api/stats.ts 的范围仅为统计接口。真实案例到手后分别请求有无尾斜杠，记录每一跳 Location；仅为确实退役且有等价内容的旧地址添加两条精确 301，直接到最终 HTTPS 带斜杠路径。如样本跨主机或协议，在 Cloudflare 核对 Pages 自定义域、DNS/证书、SSL/TLS、Always Use HTTPS 和 Redirect/Bulk Redirect Rules 的目标及顺序，按真实链消除往返。当前无证据要求创建 www 域名。[Cloudflare Pages 跳转规则](https://developers.cloudflare.com/pages/configuration/redirects/)

## 备用 URL 与内链

线上已取回 /?category=Finance%20Calculators 与 /?q=length 的 HTML，两者 canonical 均为根路径。长度换算的两种斜杠写法最后都指向带斜杠的自身。百分比分享参数样本的独立线上 GET 因 TLS 握手失败；本地导出指向干净工具 URL。lib/useUrlState.ts 在水合后读取 query 并通过 replaceState 写入，静态导航中只检出 category 和 hub 两种参数。页脚含 17 个分类，与 17 个备用网页数相同；这是推测线索，不能当作 Google 的 17 条明细。

普通页面的首页最短距离为自身 1 页、一次点击 41 页、两次点击 331 页。58 个保护 URL 中 1 个首页、20 个一步、37 个两步。没有孤立正式页；仅 speech-to-text 有 2 个不同来源，1 个来源的页面为 0。/tools/ 的静态列表可通往全部工具。来源为附录的 HTML 锚点图，排除自链、错误页和同一来源重复锚点。

建议保留首页 → /tools/ → 工具的两跳路径；把分类过滤按钮及现有收藏/分享状态与静态分类导航分别验证。将页脚分类入口指向目录内稳定的分类片段，或批准后的小型编辑精选分类页，用已有标签保留筛选交互，旧 query 深链接仍需可用。相关推荐保留 1–2 个同类轮换位置保障入站覆盖，其余位置按主题给重点页。比如最低还款优先固定月供还清工具，减少目前出现的加密收益、DCA、折旧跨意图链接。通过资格过滤避免推荐已合并或 noindex 页，再生成 relatedIndex，逐页回归两跳与入站覆盖。

## 元数据、正文与静态导出

376 个 HTML 含 3 个错误模板。373 个正式页各有一个自身绝对 canonical、结尾斜杠、一个 H1，robots 允许收录。sitemap 的 373 个不同地址逐个匹配文件与 canonical。1077 个 JSON-LD script 均可解析。未发现正式页的完全重复标题或描述，短标题（<18 字符）、短描述（<50 字符）均为 0。基于去品牌后小写字符三元组 Dice ≥0.85 筛查高相似元数据，没有达到阈值的描述。以下两对标题均体现实际任务，没有参数占位符错误。

| 字段 | 页面一 | 页面二 | 相似度 |
|---|---|---|---:|
| title | /tools/cube-calculator/ | /tools/sphere-calculator/ | 88.89% |
| title | /tools/hourly-to-salary-calculator/ | /tools/salary-converter/ | 94.87% |

工具独有正文词数、FAQ、公式、示例及最近邻逐页见 tool-audit.csv。公式/FAQ、正文和静态链接保留在 HTML；未改变计算逻辑。样本文本的相似度低，模板与搜索意图仍需分别判断。

## Lastmod 的证据与边界

Google 建议填写能与页面最近一次实质更新核对的日期，并说明其忽略 priority 和 changefreq。日期修正本身不会给出未来收录数量。[Google Search Central 的 sitemap 说明](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

原 manifest 与新 manifest 都有 354 项。最终分布为 8 月 9 项、9 月 43 项、10 月 287 项、11 月 15 项。长度换算为 9 月 6 日，阅读时长为 11 月 20 日。binary-to-text 的英文 FAQ 和生肖公式示例在 4c86aa50 确有修改，保留其 11 月 1 日。该次提交也只为 CronParserClient 等组件更新了开发注释。对独享组件与路由比较去除注释的语法树后，5 个工具回到较早的真实修订日。没有用构建时间或人为分摊日期。忽略清单包含 59000553 的清理、3d9f55ad 的已合并改版及 1d756317 的词典加载优化。预留后续改版和阶段 6 哈希。混合提交没有全局忽略。

逐项比较可归属的英文记录；共用批次组件的改动如果没有同步路由、正文或注册记录，仍需人工复核归属。模块级布局变更亦需维护忽略清单。浅仓库保留已提交清单。独立临时 Git 仓库验证单个 FAQ 改动仅更新所属页、只改译文不更新英文页、审核过的重构被跳过、真实英文改动更新。

## 390 × 844 首访移动检查

本地导出、127.0.0.1:3101、playwright-core 驱动 Windows Edge、触摸模拟、全新存储。等待同意框和字体；用 elementFromPoint 检测首屏工具控件中心是否被同意框覆盖。未接入真实广告投放，不代表真机或有填充广告的效果。

| 工具 | 文档宽 px | 顶部广告占高 px | 工具起始 y | 横幅遮住的首屏控件数 | 小目标初筛 |
|---|---:|---:|---:|---:|---:|
| length-converter | 390 | 0 | 379 | 2 | 20 |
| credit-card-minimum-payment-calculator | 390 | 0 | 445 | 3 | 20 |
| volume-converter | 390 | 0 | 379 | 2 | 20 |
| percentage-calculator | 390 | 0 | 379 | 1 | 20 |
| gpt-token-counter | 390 | 0 | 379 | 0 | 20 |

五页横幅矩形均约 358 × 193 px，位于 y=563–756。每页初筛 20 个宽或高小于 24 px 的锚点/控件，包括键盘聚焦时才展开的跳过链接，以及高约 17 px 的面包屑和页脚分类链接。初筛未作间距例外判断。优先复核信用卡页的三个控件，再评估缩短或移动横幅；视觉改动须另行确认。

## 全页证据附录

入站列为不同正式来源页数；深度来自首页广度优先搜索。正文按源码声明的英文静态内容计算。错误页没有作为正式页面进入图。

| 路径 | canonical | robots | H1 数 | JSON-LD 数 | 入站 | 首页深度 |
|---|---|---|---:|---:|---:|---:|
| / | / | index, follow | 1 | 1 | 372 | 0 |
| /404.html | 无（错误模板） | noindex | 1 | 0 | 0 | — |
| /404/ | 无（错误模板） | noindex | 1 | 0 | 0 | — |
| /_not-found/ | 无（错误模板） | noindex | 1 | 0 | 0 | — |
| /about/ | /about/ | index, follow | 1 | 0 | 372 | 1 |
| /blog/ | /blog/ | index, follow | 1 | 1 | 372 | 1 |
| /blog/canine-nutrition-and-calorie-guide/ | /blog/canine-nutrition-and-calorie-guide/ | index, follow | 1 | 1 | 4 | 2 |
| /blog/client-side-cryptography-web-crypto-guide/ | /blog/client-side-cryptography-web-crypto-guide/ | index, follow | 1 | 1 | 5 | 2 |
| /blog/fire-movement-retire-early-playbook/ | /blog/fire-movement-retire-early-playbook/ | index, follow | 1 | 1 | 3 | 2 |
| /blog/home-flooring-and-renovation-math/ | /blog/home-flooring-and-renovation-math/ | index, follow | 1 | 1 | 4 | 2 |
| /blog/how-i-built-toolhub/ | /blog/how-i-built-toolhub/ | index, follow | 1 | 1 | 5 | 2 |
| /blog/hysa-vs-cd-wealth-building-guide/ | /blog/hysa-vs-cd-wealth-building-guide/ | index, follow | 1 | 1 | 4 | 2 |
| /blog/llm-api-pricing-and-tokenomics/ | /blog/llm-api-pricing-and-tokenomics/ | index, follow | 1 | 1 | 6 | 2 |
| /blog/metabolism-fasting-and-calorie-deficit/ | /blog/metabolism-fasting-and-calorie-deficit/ | index, follow | 1 | 1 | 4 | 2 |
| /blog/mortgage-loan-calculators/ | /blog/mortgage-loan-calculators/ | index, follow | 1 | 1 | 6 | 2 |
| /blog/mortgage-piti-and-amortization-guide/ | /blog/mortgage-piti-and-amortization-guide/ | index, follow | 1 | 1 | 5 | 2 |
| /blog/pricing-strategies-margin-vs-markup/ | /blog/pricing-strategies-margin-vs-markup/ | index, follow | 1 | 1 | 4 | 2 |
| /blog/saas-unit-economics-cac-ltv-churn/ | /blog/saas-unit-economics-cac-ltv-churn/ | index, follow | 1 | 1 | 5 | 2 |
| /contact/ | /contact/ | index, follow | 1 | 0 | 372 | 1 |
| /privacy/ | /privacy/ | index, follow | 1 | 0 | 372 | 1 |
| /terms/ | /terms/ | index, follow | 1 | 0 | 372 | 1 |
| /tools/ | /tools/ | index, follow | 1 | 1 | 355 | 1 |
| /tools/401k-match-calculator/ | /tools/401k-match-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/add-line-numbers/ | /tools/add-line-numbers/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/aes-encrypt-decrypt/ | /tools/aes-encrypt-decrypt/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/age-calculator/ | /tools/age-calculator/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/age-difference-calculator/ | /tools/age-difference-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/amazon-seller-fee-calculator/ | /tools/amazon-seller-fee-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/amortization-table-generator/ | /tools/amortization-table-generator/ | index, follow | 1 | 3 | 9 | 2 |
| /tools/angle-converter/ | /tools/angle-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/annuity-calculator/ | /tools/annuity-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/apy-calculator/ | /tools/apy-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/area-converter/ | /tools/area-converter/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/ascii-table/ | /tools/ascii-table/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/aspect-ratio-calculator/ | /tools/aspect-ratio-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/auto-loan-calculator/ | /tools/auto-loan-calculator/ | index, follow | 1 | 3 | 8 | 1 |
| /tools/average-calculator/ | /tools/average-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/base-converter/ | /tools/base-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/base64-decoder/ | /tools/base64-decoder/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/base64-encoder/ | /tools/base64-encoder/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/bayes-theorem-calculator/ | /tools/bayes-theorem-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/bcrypt-hash-generator/ | /tools/bcrypt-hash-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/bill-split-calculator/ | /tools/bill-split-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/binary-to-text/ | /tools/binary-to-text/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/biweekly-mortgage-payment-calculator/ | /tools/biweekly-mortgage-payment-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/bmi-calculator/ | /tools/bmi-calculator/ | index, follow | 1 | 3 | 7 | 1 |
| /tools/bmr-calculator/ | /tools/bmr-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/board-foot-calculator/ | /tools/board-foot-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/body-fat-calculator/ | /tools/body-fat-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/body-surface-area-calculator/ | /tools/body-surface-area-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/bond-yield-calculator/ | /tools/bond-yield-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/border-radius-generator/ | /tools/border-radius-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/bpm-tap-counter/ | /tools/bpm-tap-counter/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/bread-hydration-calculator/ | /tools/bread-hydration-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/break-even-calculator/ | /tools/break-even-calculator/ | index, follow | 1 | 3 | 10 | 2 |
| /tools/btu-calculator/ | /tools/btu-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/business-days-calculator/ | /tools/business-days-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/cac-ltv-calculator/ | /tools/cac-ltv-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/caffeine-calculator/ | /tools/caffeine-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/calorie-calculator/ | /tools/calorie-calculator/ | index, follow | 1 | 3 | 8 | 2 |
| /tools/capital-gains-tax-estimator/ | /tools/capital-gains-tax-estimator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/car-cost-calculator/ | /tools/car-cost-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/car-lease-calculator/ | /tools/car-lease-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/cash-back-calculator/ | /tools/cash-back-calculator/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/cat-age-calculator/ | /tools/cat-age-calculator/ | index, follow | 1 | 3 | 4 | 2 |
| /tools/cat-food-calculator/ | /tools/cat-food-calculator/ | index, follow | 1 | 3 | 4 | 2 |
| /tools/cd-calculator/ | /tools/cd-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/character-frequency/ | /tools/character-frequency/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/chinese-zodiac-calculator/ | /tools/chinese-zodiac-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/chmod-calculator/ | /tools/chmod-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/christmas-budget-calculator/ | /tools/christmas-budget-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/circle-calculator/ | /tools/circle-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/closing-cost-calculator/ | /tools/closing-cost-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/code-beautifier/ | /tools/code-beautifier/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/coffee-ratio-calculator/ | /tools/coffee-ratio-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/coin-flip/ | /tools/coin-flip/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/college-savings-calculator/ | /tools/college-savings-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/color-contrast-checker/ | /tools/color-contrast-checker/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/color-converter/ | /tools/color-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/color-palette-generator/ | /tools/color-palette-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/combination-calculator/ | /tools/combination-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/commission-calculator/ | /tools/commission-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/commute-cost-calculator/ | /tools/commute-cost-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/compound-interest-calculator/ | /tools/compound-interest-calculator/ | index, follow | 1 | 3 | 21 | 2 |
| /tools/concrete-calculator/ | /tools/concrete-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/confidence-interval-calculator/ | /tools/confidence-interval-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/context-window-checker/ | /tools/context-window-checker/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/contractor-vs-employee-calculator/ | /tools/contractor-vs-employee-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/conversion-rate-calculator/ | /tools/conversion-rate-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/cooking-converter/ | /tools/cooking-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/credit-card-minimum-payment-calculator/ | /tools/credit-card-minimum-payment-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/credit-card-payoff-calculator/ | /tools/credit-card-payoff-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/credit-card-validator/ | /tools/credit-card-validator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/cron-expression-generator/ | /tools/cron-expression-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/cron-parser/ | /tools/cron-parser/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/crypto-profit-calculator/ | /tools/crypto-profit-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/css-clamp-calculator/ | /tools/css-clamp-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/css-gradient-generator/ | /tools/css-gradient-generator/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/css-minifier/ | /tools/css-minifier/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/css-shadow-generator/ | /tools/css-shadow-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/csv-to-finetune-jsonl/ | /tools/csv-to-finetune-jsonl/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/csv-to-json/ | /tools/csv-to-json/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/csv-to-markdown-table/ | /tools/csv-to-markdown-table/ | index, follow | 1 | 3 | 4 | 2 |
| /tools/csv-to-sql-converter/ | /tools/csv-to-sql-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/cube-calculator/ | /tools/cube-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/curl-converter/ | /tools/curl-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/data-storage-converter/ | /tools/data-storage-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/date-difference-calculator/ | /tools/date-difference-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/days-countdown-calculator/ | /tools/days-countdown-calculator/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/dca-calculator/ | /tools/dca-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/deck-board-calculator/ | /tools/deck-board-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/delay-time-calculator/ | /tools/delay-time-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/density-converter/ | /tools/density-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/depreciation-calculator/ | /tools/depreciation-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/dew-point-calculator/ | /tools/dew-point-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/diaper-cost-calculator/ | /tools/diaper-cost-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/dice-roller/ | /tools/dice-roller/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/discount-calculator/ | /tools/discount-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/dividend-calculator/ | /tools/dividend-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/docker-run-to-compose/ | /tools/docker-run-to-compose/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/dog-age-calculator/ | /tools/dog-age-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/dog-food-calculator/ | /tools/dog-food-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/down-payment-calculator/ | /tools/down-payment-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/download-time-calculator/ | /tools/download-time-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/drywall-calculator/ | /tools/drywall-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/dti-calculator/ | /tools/dti-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/ebay-fee-calculator/ | /tools/ebay-fee-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/electricity-cost-calculator/ | /tools/electricity-cost-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/email-extractor/ | /tools/email-extractor/ | index, follow | 1 | 3 | 4 | 2 |
| /tools/embedding-price-calculator/ | /tools/embedding-price-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/emergency-fund-calculator/ | /tools/emergency-fund-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/energy-converter/ | /tools/energy-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/epoch-converter/ | /tools/epoch-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/etsy-fee-calculator/ | /tools/etsy-fee-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/ev-charging-cost-calculator/ | /tools/ev-charging-cost-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/faq-schema-generator/ | /tools/faq-schema-generator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/favicon-generator/ | /tools/favicon-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/fence-calculator/ | /tools/fence-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/fiber-intake-calculator/ | /tools/fiber-intake-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/final-grade-calculator/ | /tools/final-grade-calculator/ | index, follow | 1 | 3 | 3 | 2 |
| /tools/find-and-replace/ | /tools/find-and-replace/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/fire-calculator/ | /tools/fire-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/flooring-calculator/ | /tools/flooring-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/flow-rate-converter/ | /tools/flow-rate-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/fraction-calculator/ | /tools/fraction-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/freelance-invoice-generator/ | /tools/freelance-invoice-generator/ | index, follow | 1 | 3 | 8 | 2 |
| /tools/freelance-rate-calculator/ | /tools/freelance-rate-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/frequency-converter/ | /tools/frequency-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/fuel-cost-calculator/ | /tools/fuel-cost-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/fuel-economy-converter/ | /tools/fuel-economy-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/generator-wattage-calculator/ | /tools/generator-wattage-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/gpa-calculator/ | /tools/gpa-calculator/ | index, follow | 1 | 3 | 3 | 2 |
| /tools/gps-coordinate-converter/ | /tools/gps-coordinate-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/gpt-token-counter/ | /tools/gpt-token-counter/ | index, follow | 1 | 3 | 7 | 1 |
| /tools/grade-calculator/ | /tools/grade-calculator/ | index, follow | 1 | 3 | 3 | 2 |
| /tools/graphql-formatter/ | /tools/graphql-formatter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/gravel-calculator/ | /tools/gravel-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/gross-up-calculator/ | /tools/gross-up-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/gym-cost-per-visit-calculator/ | /tools/gym-cost-per-visit-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/hash-comparator/ | /tools/hash-comparator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/hash-generator/ | /tools/hash-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/heart-rate-zone-calculator/ | /tools/heart-rate-zone-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/heat-index-calculator/ | /tools/heat-index-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/hmac-generator/ | /tools/hmac-generator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/hourly-to-salary-calculator/ | /tools/hourly-to-salary-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/house-flip-calculator/ | /tools/house-flip-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/htaccess-redirect-generator/ | /tools/htaccess-redirect-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/html-escape/ | /tools/html-escape/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/html-tag-stripper/ | /tools/html-tag-stripper/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/html-unescape/ | /tools/html-unescape/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/http-status-code-lookup/ | /tools/http-status-code-lookup/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/hysa-calculator/ | /tools/hysa-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/iban-validator/ | /tools/iban-validator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/ideal-weight-calculator/ | /tools/ideal-weight-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/image-compressor/ | /tools/image-compressor/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/image-resizer/ | /tools/image-resizer/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/image-to-base64/ | /tools/image-to-base64/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/income-tax-estimator/ | /tools/income-tax-estimator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/inflation-calculator/ | /tools/inflation-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/intermittent-fasting-calculator/ | /tools/intermittent-fasting-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/ip-checker/ | /tools/ip-checker/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/ip-subnet-calculator/ | /tools/ip-subnet-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/json-diff/ | /tools/json-diff/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/json-formatter/ | /tools/json-formatter/ | index, follow | 1 | 3 | 7 | 1 |
| /tools/json-minifier/ | /tools/json-minifier/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/json-repair/ | /tools/json-repair/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/json-schema-generator/ | /tools/json-schema-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/json-to-csv/ | /tools/json-to-csv/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/json-to-typescript/ | /tools/json-to-typescript/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/json-to-zod/ | /tools/json-to-zod/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/jwt-decoder/ | /tools/jwt-decoder/ | index, follow | 1 | 3 | 7 | 1 |
| /tools/jwt-generator/ | /tools/jwt-generator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/keycode-info/ | /tools/keycode-info/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/lcm-gcd-calculator/ | /tools/lcm-gcd-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/led-resistor-calculator/ | /tools/led-resistor-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/length-converter/ | /tools/length-converter/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/line-diff-checker/ | /tools/line-diff-checker/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/list-diff/ | /tools/list-diff/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/llm-api-cost-calculator/ | /tools/llm-api-cost-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/llm-cost-calculator/ | /tools/llm-cost-calculator/ | index, follow | 1 | 3 | 7 | 1 |
| /tools/loan-calculator/ | /tools/loan-calculator/ | index, follow | 1 | 3 | 18 | 1 |
| /tools/log-filter-tool/ | /tools/log-filter-tool/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/lorem-ipsum-generator/ | /tools/lorem-ipsum-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/lottery-odds-calculator/ | /tools/lottery-odds-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/lowercase-converter/ | /tools/lowercase-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/macro-calculator/ | /tools/macro-calculator/ | index, follow | 1 | 3 | 8 | 2 |
| /tools/markdown-fence-extractor/ | /tools/markdown-fence-extractor/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/markdown-to-html/ | /tools/markdown-to-html/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/markdown-toc-generator/ | /tools/markdown-toc-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/markup-calculator/ | /tools/markup-calculator/ | index, follow | 1 | 3 | 9 | 2 |
| /tools/mass-converter/ | /tools/mass-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/mileage-reimbursement-calculator/ | /tools/mileage-reimbursement-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/mime-type-lookup/ | /tools/mime-type-lookup/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/morse-code-translator/ | /tools/morse-code-translator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/mortgage-affordability-calculator/ | /tools/mortgage-affordability-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/mortgage-calculator/ | /tools/mortgage-calculator/ | index, follow | 1 | 3 | 8 | 1 |
| /tools/mulch-calculator/ | /tools/mulch-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/naming-case-converter/ | /tools/naming-case-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/net-worth-calculator/ | /tools/net-worth-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/nginx-config-generator/ | /tools/nginx-config-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/nps-calculator/ | /tools/nps-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/number-to-words-converter/ | /tools/number-to-words-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/numeral-system-converter/ | /tools/numeral-system-converter/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/ohms-law-calculator/ | /tools/ohms-law-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/one-rep-max-calculator/ | /tools/one-rep-max-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/open-graph-generator/ | /tools/open-graph-generator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/openai-tools-builder/ | /tools/openai-tools-builder/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/options-profit-calculator/ | /tools/options-profit-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/overtime-calculator/ | /tools/overtime-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/ovulation-calculator/ | /tools/ovulation-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/pace-calculator/ | /tools/pace-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/paint-calculator/ | /tools/paint-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/passphrase-generator/ | /tools/passphrase-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/password-entropy-checker/ | /tools/password-entropy-checker/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/password-generator/ | /tools/password-generator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/password-strength-checker/ | /tools/password-strength-checker/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/paver-calculator/ | /tools/paver-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/paypal-fee-calculator/ | /tools/paypal-fee-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/pdf-compressor/ | /tools/pdf-compressor/ | index, follow | 1 | 3 | 3 | 2 |
| /tools/pdf-merger/ | /tools/pdf-merger/ | index, follow | 1 | 3 | 3 | 2 |
| /tools/pdf-splitter/ | /tools/pdf-splitter/ | index, follow | 1 | 3 | 3 | 2 |
| /tools/percentage-calculator/ | /tools/percentage-calculator/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/percentile-calculator/ | /tools/percentile-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/permutation-calculator/ | /tools/permutation-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/png-to-webp-converter/ | /tools/png-to-webp-converter/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/pool-volume-calculator/ | /tools/pool-volume-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/power-converter/ | /tools/power-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/pregnancy-due-date-calculator/ | /tools/pregnancy-due-date-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/pregnancy-weight-gain-calculator/ | /tools/pregnancy-weight-gain-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/pressure-converter/ | /tools/pressure-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/prime-factorization-calculator/ | /tools/prime-factorization-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/prime-number-checker/ | /tools/prime-number-checker/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/profit-margin-calculator/ | /tools/profit-margin-calculator/ | index, follow | 1 | 3 | 10 | 2 |
| /tools/prompt-template-filler/ | /tools/prompt-template-filler/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/property-tax-calculator/ | /tools/property-tax-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/prorated-rent-calculator/ | /tools/prorated-rent-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/protein-intake-calculator/ | /tools/protein-intake-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/pto-accrual-calculator/ | /tools/pto-accrual-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/px-to-rem/ | /tools/px-to-rem/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/qr-code-generator/ | /tools/qr-code-generator/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/quadratic-equation-solver/ | /tools/quadratic-equation-solver/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/race-time-predictor/ | /tools/race-time-predictor/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/raised-bed-soil-calculator/ | /tools/raised-bed-soil-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/random-choice-picker/ | /tools/random-choice-picker/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/random-number-generator/ | /tools/random-number-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/random-team-generator/ | /tools/random-team-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/ratio-calculator/ | /tools/ratio-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/reading-level-checker/ | /tools/reading-level-checker/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/reading-speaking-time/ | /tools/reading-speaking-time/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/rectangle-calculator/ | /tools/rectangle-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/refinance-break-even-calculator/ | /tools/refinance-break-even-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/regex-tester/ | /tools/regex-tester/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/remove-duplicate-lines/ | /tools/remove-duplicate-lines/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/remove-line-breaks/ | /tools/remove-line-breaks/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/rent-budget-calculator/ | /tools/rent-budget-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/rent-vs-buy-calculator/ | /tools/rent-vs-buy-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/rental-property-calculator/ | /tools/rental-property-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/resistor-color-code-calculator/ | /tools/resistor-color-code-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/retirement-calculator/ | /tools/retirement-calculator/ | index, follow | 1 | 3 | 10 | 2 |
| /tools/reverse-stripe-fee-calculator/ | /tools/reverse-stripe-fee-calculator/ | index, follow | 1 | 3 | 8 | 2 |
| /tools/reverse-text/ | /tools/reverse-text/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/robots-txt-generator/ | /tools/robots-txt-generator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/roi-calculator/ | /tools/roi-calculator/ | index, follow | 1 | 3 | 9 | 2 |
| /tools/roman-numeral-converter/ | /tools/roman-numeral-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/roofing-calculator/ | /tools/roofing-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/rot13-converter/ | /tools/rot13-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/roth-ira-calculator/ | /tools/roth-ira-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/runway-calculator/ | /tools/runway-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/saas-ltv-churn-calculator/ | /tools/saas-ltv-churn-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/salary-converter/ | /tools/salary-converter/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/sales-tax-calculator/ | /tools/sales-tax-calculator/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/sample-size-calculator/ | /tools/sample-size-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/savings-goal-calculator/ | /tools/savings-goal-calculator/ | index, follow | 1 | 3 | 7 | 2 |
| /tools/scientific-notation-converter/ | /tools/scientific-notation-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/screen-time-calculator/ | /tools/screen-time-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/secret-key-generator/ | /tools/secret-key-generator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/secret-santa-generator/ | /tools/secret-santa-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/self-employment-tax-calculator/ | /tools/self-employment-tax-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/sentence-case-converter/ | /tools/sentence-case-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/shoe-size-converter/ | /tools/shoe-size-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/simple-interest-calculator/ | /tools/simple-interest-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/sleep-calculator/ | /tools/sleep-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/slope-calculator/ | /tools/slope-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/slug-generator/ | /tools/slug-generator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/slug-to-title/ | /tools/slug-to-title/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/smoking-cost-calculator/ | /tools/smoking-cost-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/social-security-break-even-calculator/ | /tools/social-security-break-even-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/sort-lines/ | /tools/sort-lines/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/speech-to-text/ | /tools/speech-to-text/ | index, follow | 1 | 3 | 2 | 2 |
| /tools/speed-converter/ | /tools/speed-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/sphere-calculator/ | /tools/sphere-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/sql-formatter/ | /tools/sql-formatter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/square-fee-calculator/ | /tools/square-fee-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/srt-subtitle-shift/ | /tools/srt-subtitle-shift/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/ssh-key-generator/ | /tools/ssh-key-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/standard-deviation-calculator/ | /tools/standard-deviation-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/steps-to-calories-calculator/ | /tools/steps-to-calories-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/steps-to-miles-calculator/ | /tools/steps-to-miles-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/stock-average-calculator/ | /tools/stock-average-calculator/ | index, follow | 1 | 3 | 8 | 2 |
| /tools/student-loan-payment-calculator/ | /tools/student-loan-payment-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/subscription-cost-calculator/ | /tools/subscription-cost-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/svg-minifier/ | /tools/svg-minifier/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/svg-to-image/ | /tools/svg-to-image/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/take-home-pay-calculator/ | /tools/take-home-pay-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/tdee-calculator/ | /tools/tdee-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/temperature-converter/ | /tools/temperature-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/text-cleaner/ | /tools/text-cleaner/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/text-diff/ | /tools/text-diff/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/text-size-estimator/ | /tools/text-size-estimator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/text-to-binary/ | /tools/text-to-binary/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/text-to-list/ | /tools/text-to-list/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/time-card-calculator/ | /tools/time-card-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/time-converter/ | /tools/time-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/timezone-converter/ | /tools/timezone-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/tip-calculator/ | /tools/tip-calculator/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/tire-size-calculator/ | /tools/tire-size-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/title-case-converter/ | /tools/title-case-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/token-visualizer/ | /tools/token-visualizer/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/toml-to-json/ | /tools/toml-to-json/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/tone-generator/ | /tools/tone-generator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/trapezoid-calculator/ | /tools/trapezoid-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/treasury-bill-calculator/ | /tools/treasury-bill-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/triangle-calculator/ | /tools/triangle-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/typing-speed-test/ | /tools/typing-speed-test/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/unicode-character-lookup/ | /tools/unicode-character-lookup/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/unit-price-calculator/ | /tools/unit-price-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/uppercase-converter/ | /tools/uppercase-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/url-decoder/ | /tools/url-decoder/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/url-encoder/ | /tools/url-encoder/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/url-extractor/ | /tools/url-extractor/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/url-query-parser/ | /tools/url-query-parser/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/user-agent-parser/ | /tools/user-agent-parser/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/username-generator/ | /tools/username-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/utm-link-builder/ | /tools/utm-link-builder/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/uuid-generator/ | /tools/uuid-generator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/vo2-max-calculator/ | /tools/vo2-max-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/voltage-divider-calculator/ | /tools/voltage-divider-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/volume-converter/ | /tools/volume-converter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/waist-to-height-ratio-calculator/ | /tools/waist-to-height-ratio-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/wallpaper-calculator/ | /tools/wallpaper-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/water-intake-calculator/ | /tools/water-intake-calculator/ | index, follow | 1 | 3 | 7 | 1 |
| /tools/webp-to-png-converter/ | /tools/webp-to-png-converter/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/wedding-budget-calculator/ | /tools/wedding-budget-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/week-number-calculator/ | /tools/week-number-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/weight-converter/ | /tools/weight-converter/ | index, follow | 1 | 3 | 7 | 1 |
| /tools/weight-loss-goal-calculator/ | /tools/weight-loss-goal-calculator/ | index, follow | 1 | 3 | 6 | 2 |
| /tools/wheel-spinner/ | /tools/wheel-spinner/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/whitespace-remover/ | /tools/whitespace-remover/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/wind-chill-calculator/ | /tools/wind-chill-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/word-counter/ | /tools/word-counter/ | index, follow | 1 | 3 | 7 | 1 |
| /tools/wordle-solver/ | /tools/wordle-solver/ | index, follow | 1 | 3 | 6 | 1 |
| /tools/xml-formatter/ | /tools/xml-formatter/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/yaml-to-json/ | /tools/yaml-to-json/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/youtube-money-calculator/ | /tools/youtube-money-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/z-score-calculator/ | /tools/z-score-calculator/ | index, follow | 1 | 3 | 5 | 2 |
| /tools/zodiac-sign-calculator/ | /tools/zodiac-sign-calculator/ | index, follow | 1 | 3 | 6 | 2 |

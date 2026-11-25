# ToolHub 综合优化验收

2026-11-25 至 2026-11-26 · 独立工作树 `D:\ToolHub-wt\site-optimization` · 分支 `site-optimization`。验收使用本机 3101 端口的 Next.js 生产静态导出。main 和生产站没有发布本次变更。

## 提交与合并顺序

| 阶段 | 提交 | 交付 |
|---|---|---|
| 1 | `59000553` | 归档旧文档与截图，清理跟踪缓存。清理前后导出路径归一化后均为 3,810 个。 |
| 2 | `d68e1acc`、`6b8b6f15` | 按真实英文内容更新 lastmod，调整抓取元数据，排除纯注释编辑。 |
| 3 | `15238568` | 354 个工具的静态正文、相似度、入链、覆盖状态证据和保护级别。 |
| 4 | `d038fe12` | 金融算例、转换表、文章及工具双向链接规划。 |
| 5 | `dee22b48` | 三组合并、分类入口、相关推荐、短页补强与三篇金融文章。 |
| 6 | `40f96c9f` | 改版对齐、手机同意栏、独立工具入口、按需词典和静态导航文件修复。 |
| 5 补充验收 | `0dc514bf` | 锁定法规版本，让西语和德语读者看到同一发卡行适用范围，分享链接可以重现输入和解码选项。 |

阶段 6 开始前，`git rev-list --count main..redesign-warm-editorial` 为 0，两分支均为 `3d9f55ad`；`git rebase main` 返回已是最新。建议发布时先确认改版仍在目标 main，再合并本分支。若 main 继续改版，重点核对 ToolLayout、CookieConsent、首页目录、各工具页入口以及新拆出的工具组件。性能提交的完整哈希列入 `.lastmod-ignore-revs`，两次真实内容提交保留为修订依据。最终复核发现拆分组件时有三个工具丢失原文件的历史修订：shoe-size-converter、generator-wattage-calculator、gps-coordinate-converter。三个旧文件各自仅服务该工具；Git 提交 `63d4556` 可见鞋码匹配、设备功率或坐标转换实现的实际修改。日期生成器已接回旧文件路径。这三页保留 2026-10-18，与阶段 5 基线相同。对照阶段 5 与最终构建，351 个工具日期差异为 0。[逐项日期比对](../../.perf/qa/tool-dates.json) 构建生成的日期清单依约从提交中还原。

## 收录与抓取

截至 11 月 16 日，GSC 记录 142 个已编入索引、258 个未编入。后者包含 226 个已发现尚未编入、17 个备用页、7 个已抓取尚未编入、7 个 404 和 1 个重定向错误。10 月 16–17 日的 148→259 是未收录原因的合计。新增工具与上涨时间接近，逐 URL 抓取情况及因果关系都缺少证据。效果报告有 147 次展示、0 次点击；按页导出的行之和使用另一口径。58 个有历史展示的地址受保护。

最终检查时 `D:\ToolHub\.audit\gsc\coverage-urls\` 缺少逐 URL 数据。阶段 3 的 tool-audit.csv 保留为审计快照。未将历史展示换算为当前收录状态，也没有为 GSC 的 404 或重定向错误添加推测规则。独有英文正文中位数 475.5 词，最高正文相似度 8.40%。本次新增 noindex 为 **0**。

| 正式导出指标 | 优化前 | 仅合并 | 加入新文章后 |
|---|---|---|---|
| 工具数 | 354 | 351 | 351 |
| sitemap URL | 373 | 370（同口径推算） | 373 |
| 已发布文章 | 12 | 12 | 15 |
| 带参数的内链 | 6,394 | — | 0 |

最终全量扫描中，sitemap 的 373 个地址均有对应 HTML、自指 canonical 和可收录指令。内部死链、指向旧工具页的链接及缺失的目录分类锚点均为 0。351 个工具各有相关推荐入链，首页到所有工具的最大距离为 2 次点击。主页和目录分类计数由同一已发布注册表产生。未新增金融目录或工具。

## 精确跳转、推荐和内容

| 旧路径（真实 301 源） | Location |
|---|---|
| `/tools/base64-decoder` | `/tools/base64-encoder/#decode` |
| `/tools/base64-decoder/` | `/tools/base64-encoder/#decode` |
| `/tools/url-decoder` | `/tools/url-encoder/#decode` |
| `/tools/url-decoder/` | `/tools/url-encoder/#decode` |
| `/tools/html-unescape` | `/tools/html-escape/#decode` |
| `/tools/html-unescape/` | `/tools/html-escape/#decode` |

本地 HTTP 验证覆盖六种源写法。浏览器验证解码模式、复制结果、复制模式入口，以及点击分享输入后在新页还原内容。三组都保留原编码 URL。标题、H1、描述、FAQ 和关键词覆盖两个方向。URL 工具的组件/整段 URI 与加号处理选项可随输入一起分享。旧的首页 category 和 hub 深链可继续筛选；移动和桌面目录链接可直接抓取。推荐优先下一步任务，并用同类环中的相邻工具维持入链。

原 16 个短正文页面均已处理，合并来源的独有内容归入保留页。相同审计口径下，351 个成品工具中独有英文正文低于 150 词的页面为 0。输入示例包括 UTF-8 字节、CSV 字段缺失、JSON 尾逗号、文本差异、正方体边长和大小写扩展。

`base64-decoder`, `url-decoder`, `url-encoder`, `character-frequency`, `cube-calculator`, `email-extractor`, `html-tag-stripper`, `json-formatter`, `json-minifier`, `json-to-csv`, `lowercase-converter`, `sentence-case-converter`, `text-diff`, `text-to-binary`, `title-case-converter`, `uppercase-converter`

优先页已加强信用卡最低还款、length-converter、volume-converter、loan-calculator、percentage-calculator、weight-converter、data-storage-converter 和 word-counter。信用卡定义在工具控件前，说明 $25 下限、600 个月上限及宽限期的适用条件。身高表含 5′0″–6′6″ 共 19 行。量杯表使用美制 customary cup，含七种用量。

剩余 12 个优先页面列在下方。auto-loan-calculator 已有文章回链，其原定独立加强项目仍在清单中。

| 后续工具页 | 审计中待处理的具体内容 |
|---|---|
| gpt-token-counter | 估算与模型实际分词可能不同；补同一段代码、英文和混合语言样本的估算偏差表，注明分词器版本。 |
| gpa-calculator | 加入一张可重算的多课程成绩单，给每科标学分，展示加权计算并标注采用的 GPA 标尺。 |
| aspect-ratio-calculator | 现有 fit/fill 说明旁增加同一原图填入两种画布时的裁切像素和留白对照。 |
| date-difference-calculator | 用 2 月 28 日跨闰日的例子并列纳入/排除终止日的结果，注明界面的实际约定。 |
| saas-ltv-churn-calculator | 补相同客单价下月流失率变化的寿命和 LTV 敏感度表，注明毛利口径及稳定流失假设。 |
| macro-calculator | 将已有比例换算成同一能量目标下三类营养素克数，给通用参考来源、适用人群和取整差额。 |
| freelance-invoice-generator | 展示两条服务明细、数量与费率如何汇总到一张示例发票；明确浏览器本地记录的保存边界。 |
| roi-calculator | 同一总回报分别持有 1/3/5 年，核对年化列，单列现金流时点不满足简单 ROI 假设的反例。 |
| salary-converter | 现有等值表以每周 40 小时为主；补不同周工时的税前等值表，注明内置每年 52 周假设及无薪休假的适用限制。 |
| auto-loan-calculator | 以相同车价分开列置换金额、首付、税费和贷款额，标注税基假定，展示期限对月供、利息的不同影响。 |
| rent-vs-buy-calculator | 在现有 worked example 旁给出持有年限和贷款利率的敏感度矩阵，分别列出模型采用的费用假设与用户可调输入。 |
| tdee-calculator | 在已有活动系数说明后给同一人的两个活动情景，列模型估算范围及何时需要个体化评估。 |

## 新文章与算例

三篇文章均有英、西、德正文、静态英文 HTML、canonical、BlogPosting、现有金融免责声明，以及工具与文章间的回链。下表按英文导语、正文小标题、段落和表格单元格计数，排除来源列表、免责声明、文章标题和推荐链接。[计数及来源](../../.perf/qa/article-words.json)

| 文章 | 英文词数 |
|---|---|
| reading-the-36-month-payoff-box | 210 |
| 36-48-or-60-months-on-the-same-car-loan | 197 |
| what-one-rate-point-does-to-a-loan | 202 |

1. [Reading the 36-Month Payoff Box](https://toolhub.axtrivc.com/blog/reading-the-36-month-payoff-box/) 对照账单最低额与固定三年付款。法规使用 CFPB 2026-04-08 版，查阅于 2026 年 11 月。[§1026.7(b)(12)](https://www.consumerfinance.gov/rules-policy/regulations/1026/2026-04-08/7/) · [Appendix M1](https://www.consumerfinance.gov/rules-policy/regulations/1026/2026-04-08/m1/)
2. [36, 48 or 60 Months on the Same Car Loan](https://toolhub.axtrivc.com/blog/36-48-or-60-months-on-the-same-car-loan/) 固定本金比较期限。[CFPB 车贷报价比较，查阅于 2026 年](https://www.consumerfinance.gov/ask-cfpb/how-do-i-compare-auto-loan-offers-what-should-i-look-at-besides-the-monthly-payment-en-753/)
3. [What One Rate Point Does to a Loan](https://toolhub.axtrivc.com/blog/what-one-rate-point-does-to-a-loan/) 展示利率百分点、相对利率变化和实际月供变化；链接普通贷款与百分比计算器。[CFPB 对利率、费用及总付款的说明，查阅于 2026 年](https://www.consumerfinance.gov/ask-cfpb/how-do-i-compare-auto-loan-offers-what-should-i-look-at-besides-the-monthly-payment-en-753/)

| 工具与输入 | 实际月付或首期 | 实际总利息 | 期数 |
|---|---|---|---|
| 信用卡 $5,000，19.99%，最低 2%，下限 $25 | $100.00（$83.29 利息，$16.71 本金） | $20,151.45 | 523 |
| 普通贷款 $5,000，19.99%，3 年 | $185.79 | $1,688.53 | 36 |
| 车贷及普通贷款 $20,000，6%，3 年 | $608.44 | $1,903.79 | 36 |
| 车贷及普通贷款 $20,000，6%，4 年 | $469.70 | $2,545.63 | 48 |
| 车贷及普通贷款 $20,000，6%，5 年 | $386.66 | $3,199.36 | 60 |
| 普通贷款 $20,000，7%，5 年 | $396.02 | $3,761.44 | 60 |

车价 $25,000，首付 $5,000，抵扣和销售税均为 0。等额月付使用 P × r / (1 − (1+r)⁻ⁿ)，r 为年百分率除以 1,200，零利率使用 P/n。总息按未显示舍入的还款计划计算，美元显示到分。第一期信用卡最低额取比例额与 $25 中较大值并受余额限制，后续逐月计提利息、应用最低额、更新余额，600 月停止。两套模型分别见 `components/calculators/LoanCalculatorClient.tsx`、`AutoLoanCalculatorClient.tsx` 和 `CreditCardMinimumCalculatorClient.tsx`。$0 购买利息是符合免息期、没有残余利息且全额按期支付的情景假设。

发卡行示例使用 Wells Fargo Choice Privileges Mastercard 2024 年第二季度协议第 20 节和 Chase 对多数账户的解释，均在 2026 年核对。实际卡片按持卡人协议执行。[Wells Fargo 协议](https://files.consumerfinance.gov/a/assets/credit-card-agreements/pdf/QCCA2Q2024/WELLS_FARGO_BANK_NATIONAL_ASSOCIATION/Choice_Privileges%C2%AE_Mastercard%C2%AE_Credit_Card_Account_Agreement-377698.pdf) · [Chase 说明](https://www.chase.com/personal/credit-cards/education/basics/how-to-calculate-your-minimum-credit-card-payment)

转换表按 1 英寸 = 2.54 cm、1 美制 customary cup = 236.5882365 mL 运算。73 英寸工具输出 185.42 cm；1 杯和 ¼ 杯分别输出 236.5882、59.1471 mL。身高表显示两位小数，烹饪表显示一位。3.5 lb 显示 1.5876 kg。10 MiB 是 10,485,760 字节，10 MB 是 10,000,000 字节。算例使用各工具自身定义的转换因子；几何、百分比与文本转换的浏览器实际输出保存在 [49 条示例记录](../../.perf/qa/examples.json)。金融数据另见 [浏览器输入与返回值](../../.perf/qa/stage5.json)。

## 性能与回归

本地 Edge 手机视口 390 × 844，CPU 4 倍减速，逐页新浏览器上下文，禁用 Service Worker 和第三方请求。从导航至 load 后 2.2 秒统计实际请求的同源 JS，每个文件单独 gzip 后求和。LCP、CLS 取自 PerformanceObserver；TBT 是 FCP 后观测窗口内每个长任务超过 50ms 的部分之和。单次实验室采样会受本机调度影响。基线静态服务未配置统计后端，终测通过原 Pages Function 和本地 SQLite 接口适配运行，未使用生产 D1。

| 页面 | 原始 JS KiB 前 → 后 | gzip KiB 前 → 后 | LCP ms 前 → 后 | TBT ms 前 → 后 | CLS 前 → 后 |
|---|---|---|---|---|---|
| / | 1017.3 → 705.3 | 287.4 → 213.9 | 648 → 1420 | 71 → 872 | 0.0108 → 0 |
| /tools/ | 1056.0 → 834.9 | 301.2 → 258.1 | 2996 → 1776 | 1720 → 1431 | 0 → 0 |
| /blog/ | 1007.7 → 757.5 | 284.4 → 231.6 | 832 → 448 | 295 → 49 | 0 → 0 |
| /blog/reading-the-36-month-payoff-box/ | 1317.9 → 757.5 | 399.6 → 231.6 | 1556 → 520 | 3 → 306 | 0 → 0 |
| /tools/loan-calculator/ | 1790.4 → 834.9 | 572.7 → 258.1 | 4596 → 284 | 875 → 524 | 0 → 0 |
| /tools/mortgage-calculator/ | 1907.6 → 829.2 | 610.9 → 254.2 | 2940 → 516 | 499 → 1031 | 0 → 0 |
| /tools/credit-card-minimum-payment-calculator/ | 1874.1 → 860.8 | 602.1 → 267.5 | 1668 → 1096 | 1419 → 728 | 0 → 0 |
| /tools/length-converter/ | 1845.2 → 889.6 | 590.8 → 275.8 | 2392 → 332 | 1499 → 819 | 0 → 0.423 |
| /tools/word-counter/ | 1739.8 → 784.7 | 556.3 → 242.0 | 3116 → 536 | 522 → 644 | 0 → 0 |
| /tools/json-formatter/ | 1742.1 → 775.2 | 557.0 → 238.2 | 3556 → 1612 | 182 → 666 | 0 → 0 |
| /tools/regex-tester/ | 1744.7 → 789.5 | 556.5 → 242.0 | 3576 → 836 | 247 → 527 | 0 → 0 |
| /tools/qr-code-generator/ | 1776.4 → 821.2 | 569.4 → 254.9 | 2500 → 596 | 513 → 535 | 0 → 0 |
| /tools/bmi-calculator/ | 1750.2 → 795.2 | 558.5 → 244.1 | 1100 → 560 | 1879 → 122 | 0 → 0 |
| /tools/password-generator/ | 1737.5 → 782.4 | 555.4 → 241.1 | 3636 → 284 | 2028 → 732 | 0.0005 → 0.0005 |
| /tools/pdf-splitter/ | 2174.6 → 791.5 | 733.9 → 244.9 | 1836 → 508 | 772 → 418 | 0 → 0 |
| /tools/ip-checker/ | 1673.0 → 673.6 | 533.9 → 202.6 | 1840 → 828 | 2535 → 1352 | 0 → 0 |

16 个页面的原始和 gzip JS 均减少。TBT 有 9 页下降、7 页上升。首页 TBT 从 71 ms 升至 872 ms，LCP 从 648 ms 升至 1,420 ms。下表对其中 5 个页面使用同一个 Pages Function 和 SQLite 后端，交替打开阶段 5 与最终构建，每版本每页各测 3 次，列各指标中位数。每次新建冷浏览器上下文；不同运行触发的预取请求及长任务有波动。

| 同后端交替复测（各 3 次） | LCP ms 前 → 后 | TBT ms 前 → 后 | CLS 前 → 后 |
|---|---|---|---|
| / | 2492 → 2896 | 1836 → 3120 | 0 → 0.423 |
| /blog/reading-the-36-month-payoff-box/ | 2312 → 1276 | 2657 → 1505 | 0 → 0 |
| /tools/word-counter/ | 2316 → 2404 | 1750 → 1631 | 0 → 0 |
| /tools/json-formatter/ | 2080 → 1272 | 2837 → 2467 | 0 → 0 |
| /tools/loan-calculator/ | 1072 → 2592 | 4501 → 2402 | 0 → 0 |

首页复测的 LCP 和 TBT 中位数均上升。另做的布局位移追踪在两个版本都捕获过 0.423 的位移，来源为页脚，当时 Cookie 横幅尚未出现。旧、新版的另一些运行也记录到 0，现有样本不足以归因于某项改动。上线后应优先核对首页与贷款页的真实用户 LCP、INP 和 CLS，并单独跟踪首页首屏出现页脚的问题。[30 次原始采样](../../.perf/qa/paired-perf.json) 和 [布局位移记录](../../.perf/qa/home-shifts.json)

基线 word-counter 请求中，有 545,406 字节的共享 chunk、243,698 字节的注册表/相关推荐 chunk，以及 134,181 字节含西德双语工具标题和摘要的 chunk。拆分了 46 个批量/多工具入口；共享帮助函数单独保留。服务器只向每页传入其推荐、下一步、FAQ、公式和当前文章。工具词典和通用界面词典按语言加载；每个工具自身的双语说明仍随工具提供。搜索索引在打开面板或主页输入搜索词后加载。PDF、二维码、Markdown 净化和 bcrypt 的代码按操作加载。常用按钮和图表使用 CSS 简单动画。SW 更新缓存版本，对 HTML 和无哈希导航文件优先联网验证。离线浏览器测试确认旧版本缓存清除、无关缓存保留且已打开工具可离线重新加载。Windows 构建补全了浏览器所请求的扁平 RSC 文件名。

词典切换的冷、热请求见 [语言验收](../../.perf/qa/locales.json)。西语和德语分别记录独立网络请求；首次切至西语新增 104,990 字节 JS（gzip 37,324 字节），随后首次切至德语新增 58,095 字节（gzip 21,178 字节）。同次访问回切英语及再次切西语时，新增 JS 均为 0 字节。旧词典 chunk 大小包含共用界面代码。各页面原始模块明细见 [基线](../../.perf/baseline.json) 与 [终测](../../.perf/after.json)。

浏览器执行 HTML 中的内联流式还原，阻止外部应用脚本以免实时计算冲淡静态正文，等待 H1 可见并展开 FAQ 后读取 innerText。阶段 6 提交单独与阶段 5 基线比较，351 个工具和全部 373 个 sitemap 页面的去脚本文本均相同。此后内容验收补充的可见差异为三个编解码页新加“分享输入”按钮，以及账单文章两条来源标注的版本日期。英、西、德切换继续使用已有网址。全部路径和差异保存在[逐页比对](../../.perf/qa/static-text-diff.json)、[基线全文](../../.perf/baseline-text.json)和[终测全文](../../.perf/after-text.json)。

五页首次访问时，手机同意栏与可滚动内容占用两个独立区域。各页同意栏顶边和内容区底边均为 781px，栏高 63px。对每个工具控件在滚动区内的可见矩形中心运行 elementFromPoint。面包屑和页脚分类目标均至少 24px。

| 页面 | 旧横幅遮挡数 | 新横幅遮挡数 |
|---|---|---|
| length-converter | 2 | 0 |
| credit-card-minimum-payment-calculator | 3 | 0 |
| volume-converter | 2 | 0 |
| percentage-calculator | 1 | 0 |
| gpt-token-counter | 0 | 0 |

15 个工具各测了输入与结果更新、复制摘要、打开分享链接恢复输入、历史、打印调用、收藏、深色模式、西语与德语切换。120 组检查通过，运行时异常及控制台错误均为 0。打印验收到浏览器打印调用。另验证 PDF 选页下载后重读尺寸、二维码更新、bcrypt 生成与校验、Markdown 预览、键盘搜索和旧筛选深链。[15 页记录](../../.perf/qa/flows6.json) · [按需组件验收](../../.perf/qa/heavy6.json) · [五页手机记录](../../.perf/qa/mobile6.json)

共留有 56 张工具内容与文章的桌面、手机截图。两种宽度均检查 H1 及横向溢出，也检查了车贷页回链。lint、生产 build、smoke、20 项搜索测试和 16 项 scratchpad 测试通过。现场用户指标、线上边缘规则和未来 Google 抓取结果尚待发布后验证。

## 发布前后由站点所有者核对

1. 在 Cloudflare 核对 ToolHub 的 Pages 自定义域、目标主机 DNS 与证书；若接收 `www.toolhub.axtrivc.com`，也要核实其 DNS、代理和证书。核对 SSL/TLS 概览的加密模式。使用自管 HTTPS 源站时确认 Full (strict) 的证书和主机名有效。[Cloudflare Full (strict)](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/)
2. 在 SSL/TLS → Edge Certificates 核对 Always Use HTTPS 的实际状态。在 Rules → Redirect Rules 核对 www 转到 `https://toolhub.axtrivc.com` 的匹配条件、顺序、路径和查询保留。检查旧 Page Rules、Workers 和自定义域跳转是否造成多跳或循环。前一次 http 返回 curl 52，www/TLS 探测无有效响应，只能确定该网络未取得 HTTP 状态。[Always Use HTTPS](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/always-use-https/) · [Redirect Rules](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/)
3. 从外部网络运行 `curl -sS -D - -o /dev/null URL` 看首跳，再运行 `curl -sSL -o /dev/null -w "%{http_code} %{num_redirects} %{url_effective}\n" URL` 跟踪终点。Windows 用 curl.exe 并把 /dev/null 换为 NUL。对 http/https、www/无 www、带/不带斜杠逐项测；六个获批源都应首跳 301、无链直达保留页，Location 带 #decode，目标返回 200。浏览器验证默认解码及分享回放。可在另一网络或 [HTTP Status](https://httpstatus.io/) 复核。[Pages 跳转规则](https://developers.cloudflare.com/pages/configuration/redirects/)
4. 部署日志应能看到日期生成器写出 351 个工具日期。若出现 `shallow git history`，脚本会回退到已提交的清单，应获取完整 Git 历史后重建。发布并确认正式站的 sitemap、canonical、导航和 301 后，在 Search Console 重新提交 sitemap，对重点页面请求编入索引。有逐 URL 示例后再核对 404 / 重定向错误，只对已验证修复的原因点击“验证修复”。若获取 coverage-urls 导出，更新 tool-audit.csv 的收录状态和保护级别。
5. 之后 4–6 周按相同口径观察已编入、已发现未编入、重点查询及 URL 检查结果。观察期间暂停新增工具。旧 `nul` 没有被 Git 跟踪；如主目录仍存在该文件，站点所有者可在 cmd 使用 `del "\\?\D:\ToolHub\nul"` 清理。

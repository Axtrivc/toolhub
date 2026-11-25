# 工具内容审计 · 阶段 3

## 收录规模与保护条件

建议当前维持 354 个可收录工具、373 条 sitemap URL。若 GSC URL 检查确认三个转出页均未收录、未受保护，且逐项同意迁移，则第一批目标为 **351 个工具、370 条 sitemap URL**。每确认一组扣减一个，不先设削减配额。硬性 noindex 名单为空，0/354（0%）。

pages.csv 的 58 个 URL 全部一级保护，其中 51 个工具，另有 7 个站点或文章 URL。CSV 的“无”仅指现有证据未授予一级或二级标记。因为覆盖率导出没有 URL 明细，354 个工具的当前状态均为未知，二级总数无数据。效果表缺行填“无数据”。历史展示不能替代当前 URL 检查。

## 功能重叠及迁移候选

| 转出页 | 候选保留页 | 迁移及验证 |
|---|---|---|
| base64-decoder | base64-encoder | 两页共用 Base64CodecTool。合并 Common Decode Scenarios、损坏输入、URL-safe 字母表、缺少填充、UTF-8 错误示例及解码 FAQ。原解码入口应打开解码模式，并验证复制和分享。 |
| url-decoder | url-encoder | 两页共用 URLCodecTool。迁移双重编码、百分号不完整、组件与完整 URI 的区别，测试旧解码入口、空格和非 ASCII 字符。 |
| html-unescape | html-escape | 两页共用 HTMLEscapeTool。迁移命名、十进制、十六进制实体和多次转义示例、逆向 FAQ，测试旧入口的初始模式。 |

三组都未出现在 pages.csv。实施前查两端的 GSC 当前状态，已受保护的一端只能保留；两端都受保护时保留两个 URL。仅把旧链接永久转到正确模式，HTML canonical 始终指向保留页。现阶段仅列候选。

## 已比较并建议保留的页面

| 已检查的页面 | 判定依据 |
|---|---|
| age-calculator / age-difference-calculator / date-difference-calculator / days-countdown-calculator | 生日年龄、两人年龄差、两日期跨度和未来倒数的输入语义不同。后三个有展示。分别保留，与闰年、含首尾日说明互链。 |
| cron-parser / cron-expression-generator | 前者读已有表达式并显示运行时间，后者从预设或字段生成表达式。解析器有展示，两个入口保留。 |
| loan-calculator / auto-loan-calculator / student-loan-payment-calculator | 通用等额付款、车辆置换和费用、学生贷款情景不同。通用与车贷均有展示。 |
| mortgage-calculator / mortgage-affordability-calculator / biweekly-mortgage-payment-calculator / amortization-table-generator | 月供及 PITI、按收入估可负担购房价、双周还款、逐期清单是不同输出；用相关推荐串起流程。 |
| length-converter / volume-converter / weight-converter / mass-converter | 前两者量纲不同。后两者单位集有交集，mass 覆盖 carat、grain；四个 URL 均有展示，全部保留。 |
| hourly-to-salary-calculator / salary-converter | 标题相似。salary 是一级保护；前者含按日输出，保留独立入口，先补同口径年薪表。 |
| word-counter / reading-speaking-time / character-frequency / text-size-estimator | 字数、朗读时间、字符频率和字节数分别解决不同任务。 |
| uppercase-converter / lowercase-converter / title-case-converter / sentence-case-converter / naming-case-converter | 前四种可共享输入，但标题、句子边界、代码标识符的转换约定不同。未取得覆盖明细和旧入口交互对照前全部保留。 |

## 正文与模板

以导出的英文 HTML 为准。采集 ToolLayout 的文章、可展开 FAQ 和公式，按段落、列表、表格单元、代码块抽取，去除导航、页头、页脚、广告、交互表单、免责声明、相关推荐、公式通用引言以及在至少五页完全相同的块。词数为英文及数字词元估计。FAQ 是可展开的标准 FAQ 数。公式包括专用公式区或标有公式的章节。示例按明确的示例词及算例标记识别，隐含演示可能被漏计。入站数按独立的正式 HTML 来源页去重，自链不计。相似度为全体工具两两比较的英文连续三词集合 Jaccard 系数，不衡量功能等价性。

独有正文中位数 475.5 词，范围 98–1283，少于 150 词共 16 页。最高相似度 8.40%。英语正文重复制不足以解释 226 个未抓取 URL。

组合/排列计算器共用相同的四段标题；这组与 TDEE/热量计算器的正文三词重合均约 8.4%，立方体/球体约 6.6%。email-extractor 与 html-tag-stripper 的四段标题也相同，独有正文较短。可分别展示实际输入输出、适用边界和误差，不能按模板或字数直接 noindex。每个工具的最近邻及数值见 CSV。

## 优先加强的 20 页

均有历史展示，平均排名 2–30。先按可见需求选，再兼顾信用、贷款、收入与健康；没有按“当前已收录”补选，因为逐页状态无数据。

| 工具 | 展示 / 平均排名 | 当前可补的具体内容 |
|---|---:|---|
| credit-card-minimum-payment-calculator | 18 / 25.83 | 将首期还款拆分提前；给现有 5,000 美元案例标明固定下限、利息计提和全额还款条件，并对照一份有年份的发卡行协议。 |
| length-converter | 49 / 7.14 | 现有 Quick Reference 混合里程和门框高度；增加 5′0″–6′6″ 逐英寸的静态身高表，明确 6′1″ 的厘米值。 |
| volume-converter | 9 / 2.22 | 现有换算散在列表中；把 ¼、⅓、½、1、2 US cups 的毫升与美制液盎司并列，表头标单位制和舍入精度。 |
| percentage-calculator | 7 / 3.43 | 已有四种百分比公式；用同一组 20→25 的数区分上涨百分比、百分点及反向求原值。 |
| gpt-token-counter | 7 / 4.43 | 估算与模型实际分词可能不同；补同一段代码、英文和混合语言样本的估算偏差表，注明分词器版本。 |
| weight-converter | 5 / 4.4 | 增加公斤、磅和盎司在同一行的行李示例，分别给出精确系数和展示舍入。 |
| data-storage-converter | 5 / 4.6 | 已有十进制与二进制解释；把同一标称容量在 GB 与 GiB 下的数值并列，注明容量与传输速率的区别。 |
| loan-calculator | 5 / 26.4 | 以相同本金、利率分别跑 36/48/60 月，给出月供、总利息和最后一期的舍入说明。 |
| word-counter | 4 / 3.25 | 用一行包含连字符、缩写、表情和换行的输入展示计数边界，和界面结果逐项核对。 |
| gpa-calculator | 4 / 6.25 | 加入一张可重算的多课程成绩单，给每科标学分，展示加权计算并标注采用的 GPA 标尺。 |
| aspect-ratio-calculator | 3 / 4.33 | 现有 fit/fill 说明旁增加同一原图填入两种画布时的裁切像素和留白对照。 |
| date-difference-calculator | 3 / 7 | 用 2 月 28 日跨闰日的例子并列纳入/排除终止日的结果，注明界面的实际约定。 |
| saas-ltv-churn-calculator | 3 / 7 | 补相同客单价下月流失率变化的寿命和 LTV 敏感度表，注明毛利口径及稳定流失假设。 |
| macro-calculator | 3 / 7.67 | 将已有比例换算成同一能量目标下三类营养素克数，给通用参考来源、适用人群和取整差额。 |
| freelance-invoice-generator | 2 / 3 | 展示两条服务明细、数量与费率如何汇总到一张示例发票；明确浏览器本地记录的保存边界。 |
| roi-calculator | 2 / 8.5 | 同一总回报分别持有 1/3/5 年，核对年化列，单列现金流时点不满足简单 ROI 假设的反例。 |
| salary-converter | 2 / 8 | 现有等值表以每周 40 小时为主；补不同周工时的税前等值表，注明内置每年 52 周假设及无薪休假的适用限制。 |
| auto-loan-calculator | 1 / 6 | 以相同车价分开列置换金额、首付、税费和贷款额，标注税基假定，展示期限对月供、利息的不同影响。 |
| rent-vs-buy-calculator | 1 / 9 | 在现有 worked example 旁给出持有年限和贷款利率的敏感度矩阵，分别列出模型采用的费用假设与用户可调输入。 |
| tdee-calculator | 2 / 8 | 在已有活动系数说明后给同一人的两个活动情景，列模型估算范围及何时需要个体化评估。 |

## 英语、西班牙语与德语

| 方案 | 开发与维护 | JS 与索引影响 | 风险及决定 |
|---|---|---|
| A · 独立 /es/、/de/ 和双向 hreflang | 高。逐页翻译、URL、服务端输出、canonical、互指、自指、sitemap 与语言切换都要验。 | 仅工具即可多 708 个 URL；按路由隔离词典可减少跨语言 JS，实际节省量无数据。 | 英文的发现积压尚未消化，立即铺开会增加抓取与校订需求。以后可仅验证少量成熟页面。 |
| B · 移除 es/de | 中。清点组件、字典、设置及测试。 | 减少翻译代码，首载降幅取决于既有懒加载；现有英文 URL 数相同。 | 现有读者失去切换功能；没有地区语言使用数据支持删除。 |
| C · 维持现有切换 | 低。保留单一英文静态 canonical。 | 不产生额外可索引 URL，仍负担翻译代码；第 6 阶段可实测按需加载。 | **推荐 C**。保留用户功能，先改善英文页。es/de 独立落地页与流量归因数据均不存在。 |

依据为 lib/i18n、ToolLayout 的 locale 选择、每篇文章的 SSR 英文与水合后切换、373 条 sitemap 路径。A、B 的体积影响为推测，尚未做相应构建。

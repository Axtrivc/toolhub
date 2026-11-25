# ToolHub 内容规划 · 待确认

## 建议先做的三项

1. **改信用卡最低还款工具页。** 先让读者看懂自己这期应还多少，再解释持续只还最低额的累计成本。保留现有 URL、计算公式和交互。
2. **给长度、体积换算页补可引用的静态表。** 先做有查询依据的英尺英寸身高表，再做美制烹饪体积表。两页分别调整 title 和 description。
3. **发布第一篇配套金融文章。** 主题为如何读懂信用卡账单的最低还款警示和 36 个月估算。工具页承接计算类查询，文章承接读账单类查询。拟首批三篇文章为下表第 1、2、3 项。

## 1 · 最低还款工具与配套文章

过去三个月，工具页有 18 次展示、平均排名 25.83。queries.csv 有四条最低还款变体，分别 8、4、4、1 次展示，其中完全匹配 “how is credit card minimum payment calculated” 的一条为 1 次、平均排名 20。查询导出无页面维度，不把四行强行归到这个 URL。

**工具页的首屏答案。** 在已有介绍的位置直接解释，最低还款额由持卡协议规定，可以按余额比例与固定下限比较，也可以在本金比例上加本期利息、约定费用，再与下限比较。标明旧欠款、低余额结清、取整及具体收费项目以协议为准。首段之后用“本工具采用的规则”接第一期结果。已有公式、长文和 FAQ 经过校订后保留；将靠后的重复说明移到首次出现的位置。

**有年份的实际条款。** 2024 年第二季度存档的 Wells Fargo Choice Privileges Mastercard 协议第 20 节，把新余额的 1%、当期利息及列明费用之和与 25 美元比较，取较高者，另加逾期额；余额小于下限时按协议结清，并有向上取整规定。引用时列明产品、版本和条款，和本站简化公式并排呈现。第二个发行方可用 Chase 公开说明作对照，注明页面查阅年份 2026，特定产品仍查本卡协议。[Wells Fargo 2024 协议，第 20 节](https://files.consumerfinance.gov/a/assets/credit-card-agreements/pdf/QCCA2Q2024/WELLS_FARGO_BANK_NATIONAL_ASSOCIATION/Choice_Privileges%C2%AE_Mastercard%C2%AE_Credit_Card_Account_Agreement-377698.pdf) · [Chase 对计算方式的说明](https://www.chase.com/personal/credit-cards/education/basics/how-to-calculate-your-minimum-credit-card-payment)

**可核算的本站案例。** 本轮在本地 Edge 实际读取默认输入与结果。初始余额 $5,000，APR 19.99%，最低比例 2%，固定下限 $25，无新消费和费用，利率不变。首期支付 $100，其中利息 $83.29、本金 $16.71；模型显示持续只付最低额需 **523 个月**，累计利息 **$20,151.45**。计算来自 `components/calculators/batch8Calculators.tsx`。每月先按 APR/12 对当月初余额计息，付款为余额比例与下限较大者，并封顶于应结清额。各期按未舍入余额迭代，展示时取两位小数。600 个月的计算上限须说明；遇到不摊还情景时不要输出保证还清的期限。

**全额还款比较。** 单列一个有购买宽限期、本期购买余额符合免息条件、到期全额付清且没有遗留利息的情景。该情景在本期结清、购买利息为 $0，和上述最低额模拟相比，模型中的额外利息为 $20,151.45。对已经循环计息的余额、预借现金或失去宽限期的交易，要提示可能仍有应计或尾随利息。不要把历史账单的既有欠息清零。[CFPB 信用卡协议术语，2026 年查阅](https://www.consumerfinance.gov/data-research/credit-card-data/know-you-owe-credit-cards/credit-card-contract-definitions/)

**配套文章拟题。** *How to Read Your Credit Card Statement’s 36-Month Payoff Estimate*。文章先标出账单的余额、最低额和披露框，再解释只按最低额与固定月付的估算条件、36 个月披露的适用例外、为何与本站简化模型可能不同，最后引导读者用个人余额重算。页面标题避开计算器主查询。工具页用“读懂账单的 36 个月估算”回链。法规以写稿时有效版本复核，对照 12 CFR §1026.7(b)(12) 与 Appendix M1；避免承诺每张账单一定展示同一三栏。[CFPB Regulation Z §1026.7，2026 年查阅](https://www.consumerfinance.gov/rules-policy/regulations/1026/7/) · [Appendix M1 估算规则](https://www.consumerfinance.gov/rules-policy/regulations/1026/m1/)

## 2 · 两个换算页

| 页面 | 可直接用的表格与校验 | 拟议英文元数据 |
|---|---|---|
| length-converter | 将现有混合实例列表扩充为 5′0″–6′6″ 身高表。每行保留英尺英寸、总英寸、厘米，说明输入方式及四舍五入。6′1″ = 73 in × 2.54 = 185.42 cm。对应查询导出中的 “+6 feet 1 inch in cm”（3 展示，平均排名 10.67）。 | Title “Length Converter and Feet–Inches to CM Height Chart”。Description “Convert metric and US lengths and look up heights in feet, inches and centimeters, including 6 ft 1 in.” |
| volume-converter | 美制 ¼、⅓、½、1、2 cups 对应 mL、US fl oz、tbsp；1 US cup = 236.5882365 mL，表中展示 236.59 mL，所有列从未舍入的工具系数生成。另列美制与英制品脱的区别，英制数值单独查权威表。 | Title “Volume Converter and US Cups to mL Chart”。Description “Convert US cups, tablespoons and fluid ounces to milliliters with a kitchen reference chart and clear US unit labels.” |

length 有 49 次展示、平均排名 7.14；volume 有 9 次、2.22。以 `generatedClients.tsx` 的长度配置和 `batch2Clients.tsx` 中 VolumeConverterClient 的美制系数验收。原始 HTML 中检查表头、单元格和单位；按首尾值与边界抽查工具输出。查表用的美制 cup 应与食谱近似量分开注明。[NIST 2026 Handbook 130 换算表](https://www.nist.gov/system/files/documents/2025/12/23/2026_HB_130_Full-Document-20251223.pdf) · [NIST SP 811 单位系数](https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8)

前述对照表已用本地 3101 端口的正式导出抽查。Edge 中选定输入与输出单位后，73 in 显示 185.42 cm，1 US cup 显示 236.5882 mL，¼ US cup 显示 59.1471 mL。拟刊表的两位小数精度仅用于显示。

## 3 · 金融文章备选

除第 1 项有邻近 GSC 查询外，其余选题只有定性意图判断，需求量无数据。以下每一个目标工具都在 tool-audit.csv 的“加强”清单中。拟议差异点是各稿要交付的可引用数据，尚无逐篇竞品排名或流量数据。

| 顺序与拟题 | 目标查询与读者意图 | 关联工具 slug | 结构与可引用的差异点 |
|---|---|---|---|
| 1 · Reading the 36-Month Payoff Box | credit card statement 36 month payoff estimate；读懂账单 | credit-card-minimum-payment-calculator | 对照账单字段、适用例外、模型差异；附按同一余额生成的首月拆分与累计成本表。 |
| 2 · 36, 48 or 60 Months on the Same Car Loan | 36 vs 48 vs 60 month car loan total interest；选择期限 | auto-loan-calculator、loan-calculator | 固定车价、首付和利率，仅变期限；并列融资额、月供、总息，再用普通贷款交叉核对同本金场景。 |
| 3 · Biweekly vs Semimonthly Pay at the Same Salary | biweekly vs semimonthly gross pay chart；对照工资单 | salary-converter | 年薪不变，24 与 26 次支付分别换算，附多档年薪税前表及每期取整误差；标明本站固定 26 期的口径。 |
| 4 · What One Rate Point Does to a Loan | one percentage point loan rate difference；比较报价 | loan-calculator、percentage-calculator | 固定本金和期限，对照利率上调一个百分点前后的月供与总息；给出利率变化与付款变化的不同分母。 |
| 5 · Same Total ROI, Different Holding Periods | total return vs annualized return examples；解读回报 | roi-calculator | 固定期初/期末值，列 1、3、5 年的结果；展示负回报情景，列出中途现金流使模型失效的边界。 |
| 6 · Rent or Buy Across Holding Periods | rent vs buy holding period comparison；比较持有期 | rent-vs-buy-calculator | 固定房价、首付与租金，交叉比较利率和持有年数；表下注明模型赋予升值、成本的假设，分开列可调与固定项。 |
| 7 · How Churn Changes Customer Lifetime Value | monthly churn LTV sensitivity table；估客户价值 | saas-ltv-churn-calculator | 固定客单价与毛利率，分别变动流失率，制成可转载的情景表；列出稳定流失假设和零流失边界。承接现有 SaaS 总览的细分查询。 |
| 8 · Where a Larger Car Down Payment Goes | car down payment interest savings table；分配首付 | auto-loan-calculator | 固定车价和贷款期限，比较三档首付；逐行解释少借本金与少付利息的区别，单列税费及置换设置。 |
| 9 · What Raise Restores Your Previous Salary? | percentage raise needed after a pay cut；求恢复原薪的涨幅 | percentage-calculator、salary-converter | 固定原名义年薪，列不同降薪幅度和恢复到原薪所需涨幅，用每期工资复核非对称结果。 |
| 10 · Hourly Offers With Different Weekly Hours | compare hourly offers different hours per week；比较工作报价 | salary-converter | 两份时薪报价在不同周工时下的年薪和月均值；表中显式采用 52 个带薪周，另外标明未建模的福利、无薪假和加班溢价。 |
| 11 · How Far Can Rent Rise Before the Comparison Changes? | rent vs buy break even monthly rent example；对租金做敏感度分析 | rent-vs-buy-calculator | 固定购买与持有假设，逐级提高比较租金，记录两边净成本差额和方向变化；仅在与第 6 项有独立查询需求时单发。 |

拟首批三稿各保留一份包含输入、公式出处、工具页面实际输出和舍入规则的记录。不同付款计划或不同交易条款应分行，避免把情景数值写成市场平均。发卡条款以具体产品和年份引用；其他金融规则只在有权威、适用来源时纳入。文章使用现有金融 Disclaimer，并在每个关键假设旁交代适用条件。

**竞品对照（2026-11-25 查阅）。** 以下对照对应上表全部选题；不据此估算流量。

- 第 1 项与发卡行的计算说明衔接。Chase 解释最低额构成，拟稿则用持卡人的账单披露框、三年估算例外和本站逐期结果作对照。[Chase 最低还款说明](https://www.chase.com/personal/credit-cards/education/basics/how-to-calculate-your-minimum-credit-card-payment)
- 第 2、4、8 项对照通用月供及车贷计算器。读者可在同一张表中读取固定本金的三种期限、单一百分点变动，或同一车价下的三档首付，并用给出的输入重算每一行。[车贷计算器](https://www.calculator.net/auto-loan-calculator.html) · [月供计算器](https://www.calculator.net/payment-calculator.html)
- 第 3、9、10 项对照不同发薪周期的收入换算。稿件分别交付 24/26 期对照、降薪后复原的非对称涨幅和两份工作报价的周工时对照，均显示税前口径和舍入误差。[Salary Calculator](https://www.calculator.net/salary-calculator.html)
- 第 5 项对照通过投资金额、回款和持有时间求 ROI 的计算器。本站拟稿固定首尾金额，逐行改变持有期，使读者可直接引用同一总回报对应的不同年化值。[ROI Calculator](https://www.calculator.net/roi-calculator.html)
- 第 6、11 项对照多输入的租买模型。本站简化工具排除了税费、维护、升值和机会成本，稿件只在其可解释的假设下展示期限矩阵或租金交叉点，同时列明与多成本模型结果不宜直接对齐的原因。[Rent vs. Buy Calculator](https://www.calculator.net/rent-vs-buy-calculator.html)
- 第 7 项对照 ChartMogul 对线性流失模型的说明。稿件提供可独立复算的流失率阶梯表，并列出实际群组早期流失较高时会产生的偏差。[ChartMogul LTV 说明](https://chartmogul.com/saas-metrics/ltv/)

## 4 · 内链地图与现有文章衔接

| 路径 | 读者行动与链接位置 |
|---|---|
| 首页 → /tools/ → 优先工具 | 保留目录里可爬的静态锚点。用现有分类标签引导到栏目内片段；全部 58 个保护 URL 现在均已在两跳以内。 |
| 最低还款工具 ↔ 36 个月账单文 | 工具结果下方链接账单解释，文章在比较表后直接链接工具。现有 mortgage-loan-calculators 仅在最低还款段加相关入口。 |
| 车贷期限文 ↔ auto-loan-calculator、loan-calculator | 车贷页指向有首付和置换输入的示例，通用贷款页指向等本金期限表。文章底部卡片只显示这两个相关工具。 |
| 工资发放频率文 ↔ salary-converter | 工具换算结果链接 24/26 期口径，文章按期工资表链接回同一工具。 |
| 长度 / 体积页 → 自身对照表 | 用页内片段到身高或美制体积表，读者可直接分享。分类入口链接干净工具 URL。 |

**分类页建议。** 暂缓新增 `/tools/finance/`。已有 /tools/ 可在两次点击内覆盖全站。先集中首页、现有相关文章、目录和相关推荐到有证据的金融页；如 GSC 和站内导航显示需求，再做有独有选择指南的单个金融目录，按债务、住房、收入、回报分组，保留原工具 URL，提供静态链接、自指 canonical、可维护的实际条目。单纯复制现有 74 个金融工具的列表对收录的增益无数据。

**写稿落点。** 12 篇原文章由 `lib/blog-posts.ts` 登记，`app/blog/<slug>/page.tsx` 提供英文 SEO 元数据、日期、正文和结构化数据，`lib/i18n/blog-article-*.ts` 与 `blog-articles.ts` 提供 en/es/de 的文章块。BlogArticleBody 注册并渲染，BlogArticleFooter 通过 featuredToolSlugs 向 BlogToolsBanner 传卡片。现有 ArticleBlock 支持段落、列表、子标题、代码及工具卡；拟做的可引用表要在静态 HTML 用语义化 table 输出。Disclaimer 当前接收工具分类，写金融稿时复用其 finance 类型文案；保持手动语言切换和 SSR 英文。工具回链放正文已有的相关段，使用普通可爬链接。

**去重范围。** 既有 12 篇覆盖按揭总览、PITI 摊还、现金配置、FIRE、SaaS、浏览器加密、代谢、LLM 定价、毛利与加成、宠物热量、装修、建站回顾。车贷稿固定车辆融资情景；账单稿聚焦警示框和法定披露；工资稿聚焦发薪频率。现有按揭、SaaS 等长文继续承担各自总览意图。三篇新稿都等确认后再写。

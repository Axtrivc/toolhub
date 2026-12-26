import type { ToolMeta } from './tool-types'

/**
 * Next Steps 子主题推荐器
 *
 * 严格优先「同分类 + 同子主题标签」,彻底消除宽泛分类轮转带来的跨领域乱推
 * (Tip → T-Bill、Pace → Pregnancy、BTU → Coffee、Cube → Dew Point)。
 * 宁缺毋滥:没有共享子主题标签或足够领域词元的候选一律不推荐。
 */

const TAG_RULES: Array<[string, RegExp]> = [
  // Finance & checkout / fees / tax / pay
  ['tipping', /\btip calculator\b|\btipping\b|gratuity/],
  ['split-bill', /\bbill[- ]split\b|\bbill splitter\b|split the bill/],
  ['checkout-math', /tip calculator|bill split|sales tax|discount calculator|unit price calculator/],
  ['sales-tax', /sales[- ]tax|\bvat\b|reverse tax|\bgst\b/],
  ['income-tax', /income[- ]tax|federal tax|tax bracket|\bfica\b/],
  ['capital-gains', /capital gains|crypto tax/],
  ['property-tax', /property[- ]tax|millage/],
  ['processing-fees', /\bfees?\b/],
  ['marketplace-fees', /\betsy fees?\b|\bebay fees?\b|amazon seller fee|\bseller fees?\b/],
  ['pricing-margin', /commission calculator|markup calculator|profit[- ]margin|break[- ]even calculator|gross margin/],
  ['salary-wage', /salary|hourly wage|wage to|paycheck|payroll|take[- ]home pay/],
  ['overtime-pay', /overtime pay|overtime calculator|time and a half/],
  ['mortgage', /mortgage|refinance|amortization|closing cost|down payment|house affordability|biweekly payment/],
  ['loan', /\bloan\b|\bloans\b/],
  ['credit-card', /credit card|minimum payment/],
  ['apr-apy', /\bapy\b|\bapr\b|annual percentage yield/],
  ['savings-rate', /hysa|high yield savings|certificate of deposit|\bcd calculator\b/],
  ['savings-goal', /savings goal|compound interest/],
  ['retirement', /retirement|\b401k\b|pension|social security|annuity|fire movement|early retirement|\bfire calculator\b/],
  ['bond-rates', /treasury[- ]bill|\bt[- ]bill\b|bond yield|yield to maturity/],
  ['yield-income', /dividend yield|dividend calculator/],
  ['dividend-drip', /\bdividend\b|\bdrip\b/],
  ['investment-return', /\broi\b|return on investment|\birr\b|\bnpv\b/],
  ['dca-stocks', /dollar cost averaging|\bdca\b|stock average/],
  ['inflation', /inflation|purchasing power/],
  ['budget-household', /net worth|budget calculator|household budget|rent budget|christmas budget|subscription cost|diaper cost/],
  ['baby-budget', /diaper cost|baby budget|child cost/],
  ['car-finance', /car lease|car cost|auto loan|ev charging/],
  ['real-estate-invest', /rental property|house flip|real estate investment|rental yield/],
  ['startup-metrics', /runway calculator|burn rate|cac[- ]ltv|saas[- ]ltv|churn/],
  ['freelance-billing', /freelance|invoice/],
  ['marketing-metrics', /conversion rate|net promoter|\bnps\b/],

  // Health, fitness, fertility
  ['running-pace', /running pace|\bpace\b|race time|race predictor/],
  ['pregnancy-fertility', /pregnancy|pregnant|ovulation|due date|luteal|fertile window/],
  ['calorie-energy', /\bbmr\b|basal metabolic|\btdee\b|\bcalorie (calculator|intake|deficit|burned|needs)\b|daily calorie/],
  ['macros-nutrition', /macro calculator|\bmacros\b|protein intake|fiber intake/],
  ['body-composition', /\bbmi\b|body fat|ideal weight|waist to height|body surface|lean body mass/],
  ['strength-lifting', /one rep max|\b1rm\b|strength training|epley|brzycki/],
  ['cardio-fitness', /vo2 max|heart rate zone|target heart rate|steps to miles/],
  ['hydration-water', /water intake|daily hydration/],
  ['daily-wellness-timing', /sleep calculator|water intake|intermittent fasting/],
  ['fasting-schedule', /intermittent fasting/],
  ['caffeine', /\bcaffeine\b/],

  // Math, geometry, statistics, weather, number formats
  ['weather-humidity', /wind chill|heat index|dew point|relative humidity/],
  ['geometry-shapes', /\bgeometry\b|circle calculator|triangle calculator|rectangle calculator|\bcube\b|sphere|cylinder|cone calculator|pyramid|pythagorean|trapezoid/],
  ['volume-solid', /volume calculator|volume of a (cube|sphere|cylinder|cone)/],
  ['prime-theory', /\bprime\b|primes/],
  ['fraction-ratio', /\bfractions?\b|\bratios?\b/],
  ['percent-math', /\bpercentage\b|\bpercent of\b|percent change/],
  ['descriptive-stats', /mean median|standard deviation|variance calculator|average calculator/],
  ['percentile-stats', /percentile|quartile|interquartile/],
  ['probability-stats', /\bprobability\b|bayes|expected value/],
  ['combinatorics', /combination|permutation|factorial/],
  ['algebra-equations', /quadratic|linear equation|slope calculator|exponent calculator|logarithm|\blcm\b|\bgcd\b/],
  ['number-formats', /roman numeral|number to words|scientific notation/],

  // Home, DIY, energy, cooking
  ['construction-materials', /concrete|drywall|flooring|roofing|siding|deck board|fence calculator|paver|wallpaper|mulch|gravel|board foot|raised bed soil/],
  ['home-energy-hvac', /\bbtu\b|hvac|air conditioner|air conditioning|generator wattage|electricity cost|\bwattage\b/],
  ['coffee-brew', /coffee ratio|coffee to water|brew coffee/],
  ['kitchen-ratios', /coffee ratio|bread hydration|dough hydration|recipe scaler/],
  ['pool-care', /pool volume|pool pump/],

  // Electronics & circuits (also shares category after Stage 4 move)
  ['electronics-circuits', /ohms law|ohms-law|ohm's law|led resistor|resistor color|voltage divider/],

  // Developer & data formats
  ['json-tools', /\bjson\b/],
  ['csv-data', /\bcsv\b/],
  ['sql-tools', /\bsql\b/],
  ['xml-tools', /\bxml\b/],
  ['yaml-tools', /\byaml\b/],
  ['markdown-tools', /markdown/],
  ['regex-tools', /regex|regular expression/],
  ['toml-tools', /\btoml\b/],
  ['graphql-tools', /graphql/],
  ['base64-tools', /base64/],
  ['url-codec', /url encoder|url decoder|url encode|percent encoding/],
  ['html-entities', /html entities|html entity/],
  ['html-markup', /html tag|html escape|html unescape|strip html|html to text/],
  ['unicode-tools', /unicode|ascii table/],
  ['docker-tools', /docker/],
  ['htaccess-tools', /htaccess|apache redirect/],
  ['web-config-seo', /open graph|meta tag|favicon|robots\.txt|robots txt|htaccess|nginx|sitemap xml/],
  ['ip-network', /subnet|\bcidr\b|ip checker|ip address|ipv4|ipv6|netmask/],
  ['curl-api', /\bcurl\b/],
  ['code-encoder-pair', /morse code|rot13|base32/],

  // Security, passwords, hashes, keys
  ['passwords', /password|passphrase/],
  ['encryption-ciphers', /aes[- ]encrypt|encryption|\bdecrypt\b|\baes\b/],
  ['hash-checksums', /\bhash\b|sha256|sha-256|\bmd5\b|checksum/],
  ['jwt-tools', /\bjwt\b|json web token/],
  ['key-pairs', /ssh key|api key|secret key|private key/],

  // Text processing & case / cleaning
  ['text-case', /uppercase|lowercase|title case|sentence case|case converter|naming case|camel case|snake case|slug to title/],
  ['slug-text', /slug to title|slug generator/],
  ['text-cleaning-lines', /whitespace remover|text cleaner|remove duplicate lines|sort lines|remove line breaks|sort text/],
  ['text-counting', /word counter|character counter|character frequency/],
  ['readability-text', /reading level|readability/],
  ['text-diff-tools', /text diff|line diff|diff checker/],
  ['text-replace-edit', /find and replace|reverse text|add line numbers|text to list/],
  ['transcript-counting', /speech to text|word counter|character counter/],

  // Audio & speech / music rhythm
  ['audio-domain', /speech to text|tone generator|bpm tap|delay time calculator|audio frequency/],
  ['music-rhythm', /\bbpm\b|tempo|delay time|beats per minute/],

  // AI & tokens
  ['llm-pricing', /llm cost|llm api cost|model pricing/],
  ['tokens-context', /token counter|context window/],
  ['embeddings-ai', /embedding/],
  ['prompt-tools', /prompt template|prompt generator/],
  ['ai-output-json', /json repair|json to zod/],

  // Web design, color, CSS
  ['color-tools', /color palette|color converter|hex to rgb|rgb to hex|color picker/],
  ['contrast-a11y', /contrast checker|color contrast/],
  ['css-shape-layout', /border radius|aspect ratio/],
  ['css-shadow-glass', /box shadow|glassmorphism|css shadow/],
  ['css-gradient', /gradient/],
  ['css-typography', /css clamp|fluid typography/],
  ['image-convert-web', /image resizer|image compressor|webp to png|png to webp|svg to png|svg minifier/],
  ['qr-tools', /qr code/],

  // Time, dates
  ['date-diff-days', /date difference|days between|date calculator|business days/],
  ['work-hours-time', /time card|pto accrual|paid time off/],
  ['timezone-convert', /time zone|timezone/],
  ['countdown-time', /countdown|days until/],

  // Games, pets, education, PDF, zodiac
  ['random-pickers', /random choice|wheel spinner|random team|random name|secret santa/],
  ['word-games', /wordle|anagram/],
  ['pet-care', /dog age|cat age|cat food|dog food/],
  ['grades-gpa', /grade calculator|gpa calculator/],
  ['zodiac-horoscope', /zodiac/],
  ['pdf-tools', /\bpdf\b/],
]

const STOP_TOKENS = new Set([
  'calculator', 'calculators', 'calc', 'calculate', 'calculation', 'online', 'free', 'converter', 'convert',
  'conversion', 'tool', 'tools', 'generator', 'generate', 'estimator', 'estimate', 'checker', 'check', 'and',
  'the', 'for', 'with', 'from', 'into', 'per', 'between', 'what', 'how', 'much', 'many', 'your', 'any', 'all',
  'best', 'simple', 'easy', 'advanced', 'numbers', 'number', 'value', 'values', 'rate', 'cost', 'price',
  'point', 'time', 'date', 'day', 'days', '2024', '2025', '2026', '2027', 'new', 'pro', 'to', 'of', 'in',
  'on', 'by', 'or', 'vs', 'a', 'an', 'is', 'my', 'it', 'that', 'this', 'make', 'using', 'works', 'work',
  'break', 'even', 'area', 'energy', 'power', 'volume', 'size', 'length', 'month', 'months', 'year', 'years',
  'converter', 'math', 'maths', 'multi', 'dual',
])

function slugTokens(tool: ToolMeta): Set<string> {
  const out = new Set<string>()
  for (const tok of tool.slug.toLowerCase().split(/[^a-z0-9]+/)) {
    if (tok.length >= 3 && !STOP_TOKENS.has(tok) && !/^\d+$/.test(tok)) out.add(tok)
  }
  return out
}

const tagCache = new WeakMap<ToolMeta, Set<string>>()
function tagsOf(tool: ToolMeta): Set<string> {
  const cached = tagCache.get(tool)
  if (cached) return cached
  const slugSpaced = tool.slug.replace(/-/g, ' ')
  const hay = `${slugSpaced} ${tool.slug} ${tool.name.toLowerCase()} ${(tool.keywords ?? []).join(' ').toLowerCase()}`
  const tags = new Set<string>()
  for (const [tag, re] of TAG_RULES) {
    if (re.test(hay)) tags.add(tag)
  }
  // 同族转换器本身就是同一子主题(单位换算),保证转换器之间推荐仍是同分类同类工具
  if (tool.category === 'Unit Converters') tags.add('unit-conversion-family')
  tagCache.set(tool, tags)
  return tags
}

export function getSubtopicTagsForTest(tool: ToolMeta): string[] {
  return [...tagsOf(tool)]
}

function relationScore(cur: ToolMeta, cand: ToolMeta, curTags: Set<string>, curTokens: Set<string>): number {
  if (cand.slug === cur.slug || !cand.published) return -1
  const cTags = tagsOf(cand)
  let sharedTags = 0
  for (const t of curTags) if (cTags.has(t)) sharedTags++
  const cTokens = slugTokens(cand)
  let sharedTokens = 0
  for (const t of curTokens) if (cTokens.has(t)) sharedTokens++

  const sameCat = cand.category === cur.category
  const qualifies =
    sharedTags >= 1 ||
    (sameCat && sharedTokens >= 1) ||
    sharedTokens >= 2
  if (!qualifies) return -1
  return sharedTags * 20 + Math.min(sharedTokens, 4) * 4 + (sameCat ? 25 : 0)
}

/** 计算某工具的 Next Steps slug 列表(0–2 个强相关工具,宁缺毋滥) */
export function pickNextToolSlugs(current: ToolMeta, published: ToolMeta[]): string[] {
  const bySlug = new Map(published.map((t) => [t.slug, t]))
  const curTags = tagsOf(current)
  const curTokens = slugTokens(current)

  const picked: string[] = []
  const seen = new Set<string>([current.slug])

  const tryAdd = (slug: string): boolean => {
    if (seen.has(slug)) return false
    const cand = bySlug.get(slug)
    if (!cand || !cand.published || cand.slug === current.slug) return false
    if (relationScore(current, cand, curTags, curTokens) < 0) return false
    seen.add(slug)
    picked.push(slug)
    return true
  }

  for (const s of current.nextTools ?? []) {
    if (picked.length >= 2) break
    tryAdd(s)
  }
  if (picked.length >= 2) return picked.slice(0, 2)

  const ranked: Array<{ slug: string; score: number }> = []
  for (const cand of published) {
    if (seen.has(cand.slug)) continue
    const score = relationScore(current, cand, curTags, curTokens)
    if (score >= 0) ranked.push({ slug: cand.slug, score })
  }
  ranked.sort((a, b) => b.score - a.score || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
  for (const r of ranked) {
    if (picked.length >= 2) break
    if (!seen.has(r.slug)) {
      seen.add(r.slug)
      picked.push(r.slug)
    }
  }
  return picked.slice(0, 2)
}

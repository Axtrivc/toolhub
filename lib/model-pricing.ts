/**
 * LLM API 价格表 —— 集中管理,供 GPT Token Counter / LLM Cost / Context Window 等共用
 *
 * 数据源:各厂商官方定价页(OpenAI / Anthropic / Google AI Studio / DeepSeek /
 *        xAI / Moonshot / Alibaba Model Studio / Z.ai / Mistral),
 *        以 OpenRouter 模型列表(openrouter.ai/api/v1/models)交叉核对。
 * 最后核对:2026-12-11(PRICING_CHECKED 常量,UI 文案引用它)
 *
 * 维护:API 价格随时变动,建议每月核对一次,只改本文件数字即可,组件零改动。
 *       注意 OpenRouter 顶层 pricing 有时是第三方托管价(如 Kimi),以厂商官方为准。
 *
 * 价格口径:
 *   - 均为「输入(未缓存) / 输出」每百万 token 的美元标准价(非 batch、非 priority)。
 *   - cacheInputPer1M 为提示词缓存命中后的输入单价;缺省视为无缓存折扣。
 *   - contextWindow 为官方标称的输入+输出共享上下文窗口(token 数),
 *     供 context-window-checker 等工具派生展示(单一数据源,勿在组件内另建表)。
 *   - DeepSeek 峰谷定价:高峰为 UTC 01:00-04:00、06:00-10:00(北京时间
 *     9:00-12:00、14:00-18:00),仅工作日;周末与中国法定节假日全天为空闲价,
 *     空闲价为高峰价的一半。Flash 现为 V4.1 Flash(1017),旧名仍可调用。
 */

/** 价格表最后核对日期(展示在各工具说明里) */
export const PRICING_CHECKED = '2026-12-11'


export interface ModelPrice {
  id: string
  label: string
  /** USD / 1M 输入 token（未缓存） */
  inputPer1M: number
  /** USD / 1M 输出 token */
  outputPer1M: number
  /** 官方标称上下文窗口(token;输入与输出共享) */
  contextWindow: number
  /** USD / 1M 输入 token(提示词缓存命中;缺省 = 无缓存折扣) */
  cacheInputPer1M?: number
}

export interface ModelGroup {
  provider: string
  models: ModelPrice[]
}

export const MODEL_GROUPS: ModelGroup[] = [
  {
    provider: 'OpenAI',
    models: [
      { id: 'gpt-6-2-astra', label: 'GPT-6.2 Astra', inputPer1M: 8.0, outputPer1M: 40.0, contextWindow: 1_050_000, cacheInputPer1M: 0.4 },
      { id: 'gpt-6-2-sol', label: 'GPT-6.2 Sol', inputPer1M: 2.0, outputPer1M: 10.0, contextWindow: 1_050_000, cacheInputPer1M: 0.1 },
      { id: 'gpt-6-1-terra', label: 'GPT-6.1 Terra', inputPer1M: 1.0, outputPer1M: 5.0, contextWindow: 1_050_000, cacheInputPer1M: 0.05 },
      { id: 'gpt-6-luna', label: 'GPT-6 Luna', inputPer1M: 0.1, outputPer1M: 0.5, contextWindow: 1_050_000, cacheInputPer1M: 0.01 },
    ],
  },
  {
    provider: 'Anthropic',
    models: [
      { id: 'claude-fable-5-2', label: 'Claude Fable 5.2', inputPer1M: 8.0, outputPer1M: 40.0, contextWindow: 1_000_000, cacheInputPer1M: 0.2 },
      { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', inputPer1M: 4.0, outputPer1M: 20.0, contextWindow: 1_000_000, cacheInputPer1M: 0.2 },
      { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', inputPer1M: 2.0, outputPer1M: 10.0, contextWindow: 1_000_000, cacheInputPer1M: 0.1 },
      { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', inputPer1M: 0.1, outputPer1M: 0.5, contextWindow: 1_000_000, cacheInputPer1M: 0.01 },
    ],
  },
  {
    provider: 'Google',
    models: [
      { id: 'gemini-4-argon', label: 'Gemini 4 Argon', inputPer1M: 4.0, outputPer1M: 20.0, contextWindow: 1_048_576, cacheInputPer1M: 0.2 },
      { id: 'gemini-4-neon', label: 'Gemini 4 Neon', inputPer1M: 3.0, outputPer1M: 15.0, contextWindow: 1_048_576, cacheInputPer1M: 0.15 },
      { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen', inputPer1M: 1.5, outputPer1M: 7.5, contextWindow: 1_048_576, cacheInputPer1M: 0.075 },
      { id: 'gemini-3-8-flash', label: 'Gemini 3.8 Flash', inputPer1M: 0.75, outputPer1M: 3.75, contextWindow: 1_048_576, cacheInputPer1M: 0.075 },
    ],
  },
  {
    provider: 'DeepSeek',
    models: [
      { id: 'deepseek-v4-pro-offpeak', label: 'DeepSeek V4 Pro (off-peak)', inputPer1M: 0.66, outputPer1M: 1.98, contextWindow: 1_048_576, cacheInputPer1M: 0.022 },
      { id: 'deepseek-v4-pro-peak', label: 'DeepSeek V4 Pro (peak)', inputPer1M: 1.32, outputPer1M: 3.96, contextWindow: 1_048_576, cacheInputPer1M: 0.044 },
      { id: 'deepseek-v4-1-flash-offpeak', label: 'DeepSeek V4.1 Flash (off-peak)', inputPer1M: 0.15, outputPer1M: 0.6, contextWindow: 1_048_576, cacheInputPer1M: 0.003 },
      { id: 'deepseek-v4-1-flash-peak', label: 'DeepSeek V4.1 Flash (peak)', inputPer1M: 0.3, outputPer1M: 1.2, contextWindow: 1_048_576, cacheInputPer1M: 0.006 },
    ],
  },
  {
    provider: 'xAI',
    models: [
      { id: 'grok-4-7', label: 'Grok 4.7', inputPer1M: 2.0, outputPer1M: 6.0, contextWindow: 500_000, cacheInputPer1M: 0.5 },
    ],
  },
  {
    provider: 'Moonshot',
    models: [
      { id: 'kimi-k3-1-pro', label: 'Kimi K3.1 Pro', inputPer1M: 2.0, outputPer1M: 10.0, contextWindow: 1_048_576, cacheInputPer1M: 0.2 },
    ],
  },
  {
    provider: 'Alibaba',
    models: [
      { id: 'qwen4-max', label: 'Qwen4 Max', inputPer1M: 1.5, outputPer1M: 4.5, contextWindow: 1_000_000, cacheInputPer1M: 0.075 },
    ],
  },
  {
    provider: 'Zhipu',
    models: [
      { id: 'glm-5-4', label: 'GLM-5.4', inputPer1M: 1.4, outputPer1M: 4.4, contextWindow: 1_048_576, cacheInputPer1M: 0.26 },
    ],
  },
  {
    provider: 'Mistral',
    models: [
      { id: 'mistral-large-4', label: 'Mistral Large 4', inputPer1M: 0.7, outputPer1M: 2.1, contextWindow: 1_048_576, cacheInputPer1M: 0.07 },
    ],
  },
]

/** 扁平列表，供组件按 id 查找默认/选中模型 */
export const MODEL_PRICES: ModelPrice[] = MODEL_GROUPS.flatMap((g) => g.models)

/**
 * 上下文窗口对照表(派生数据,勿手改):
 * 从 MODEL_PRICES 归一化派生 —— 同一模型的峰/谷价条目合并为一条,
 * 按窗口从大到小排序,供 context-window-checker 直接渲染。
 * 保持本表为唯一来源:新增模型只改 MODEL_GROUPS,此处自动跟随。
 */
export interface ContextModel {
  id: string
  label: string
  ctx: number
}

export const CONTEXT_MODELS: ContextModel[] = Object.values(
  MODEL_PRICES.reduce<Record<string, ContextModel>>((acc, m) => {
    // 峰谷拆分条目(deepseek-*-offpeak/peak)归并到同一模型家族
    const family = m.id.replace(/-(?:off-?)?peak$/, '')
    if (!acc[family]) acc[family] = { id: family, label: m.label.replace(/ \((?:off-)?peak\)/, ''), ctx: m.contextWindow }
    return acc
  }, {}),
).sort((a, b) => b.ctx - a.ctx || a.label.localeCompare(b.label))

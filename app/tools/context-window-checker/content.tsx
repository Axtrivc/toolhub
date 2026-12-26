/**
 * ContextWindowChecker 长文正文 —— 工具说明(英文;SSR 恒英文,与全站一致)
 */

export function ContextWindowCheckerContent() {
  return (
    <section className="prose-content mt-10 max-w-3xl">
      <h2>Why windows matter now</h2>
      <p>Modern models range from 128k to 2M tokens (model window limits checked 2026-12) — but long prompts still degrade reasoning (the "lost in the middle" effect) and cost real money per request. Fitting is necessary, not sufficient.</p>
      <h2>How the estimate works</h2>
      <p>Latin text approximates 4 characters per token; CJK characters run ~1.1 tokens each. Real tokenizers vary by 5-10% per model — treat the bars as gauge, not odometer.</p>
      <h2>Reserve headroom for output</h2>
      <p>The window is shared: prompt + response must fit together. Worked example on a 128k (128,000-token) model window (checked 2026-12): a 12,800-token prompt fills exactly 10.00% and leaves 115,200 tokens of headroom, whereas a 1,000-token prompt on a 2M-token window is 0.05% — and a tiny 100-token prompt on a 1M+ window is under 0.01%, shown here as &lt;0.01% rather than scientific notation. Keep long prompts under ~80% of the window unless streaming.</p>
      <h2>Trimming strategies</h2>
      <p>System prompts compress well (drop few-shot examples first), retrieved documents should re-rank before stuffing, and chat history benefits from summarizing turns older than a dozen.</p>
    </section>
  )
}

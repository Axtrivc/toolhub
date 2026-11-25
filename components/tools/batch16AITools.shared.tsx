'use client'



/**
 * 第十六批:AI 工作流工具(2025-08 第四轮扩张)
 * JSON Repair / Code Block Extractor / Prompt Template Filler / Tools JSON Builder
 */

export const selVars = { borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }

/** 扫描字符串感知的括号栈,补齐截断尾部。
 *  对「错位闭合」做容忍:占位示例 `{ "name": "Ada", tags: ['math',}` 里 } 试图闭合 [
 *  ——旧实现直接弹栈,末尾补全出一对错乱括号,连 UI 占位提示都修不好。
 *  现改为按类型匹配才弹栈,错位闭合符丢弃,最后按剩余开括号逐层补全。 */
export function closeTruncated(s: string): string {
  const stack: string[] = []
  let out = ''
  let inStr = false
  let esc = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (inStr) {
      out += c
      if (esc) esc = false
      else if (c === '\\') esc = true
      else if (c === '"') inStr = false
      continue
    }
    if (c === '"') { inStr = true; out += c; continue }
    if (c === '{' || c === '[') { stack.push(c); out += c; continue }
    if (c === '}' || c === ']') {
      const want = stack[stack.length - 1]
      if ((c === '}' && want === '{') || (c === ']' && want === '[')) {
        stack.pop()
        out += c
        continue
      }
      continue // 错位闭合:结构上视为手误的闭合符,丢弃
    }
    out += c
  }
  if (inStr) { out += '"' }
  out = out.replace(/[,:\s]+$/, '')
  while (stack.length) {
    out += stack.pop() === '{' ? '}' : ']'
  }
  return out
}

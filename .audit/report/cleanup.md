# 阶段 1 · 根目录盘点

2026-11-25。主目录仅用于列名和核对 Git 索引。所有变更均在从 main（3d9f55ad）建立的独立工作树执行。

逐项检查文件名在 scripts、.github、构建配置、README、应用源码中的字面引用。常规依赖和生成目录仅记典型引用。主目录未跟踪的本地资料保持原位。仓库文档和说明图继续保留在 docs/；README 使用 docs/assets/hero-dark.png。

| 根目录条目 | main 基线 / 主目录 Git 索引 | 引用位置 | 处置 |
|---|---|---|---|
| `.audit` | 未跟踪 / 未跟踪 | 未检出 | 原位保留；仅新增 .audit/report 中的阶段交付 |
| `.backups` | 未跟踪 / 未跟踪 | 未检出 | 本机工具、配置或缓存；忽略并原位保留 |
| `.git` | 未跟踪 / 未跟踪 | Git / Next.js / TypeScript 标准目录或产物 | 保留 |
| `.kimi-code` | 未跟踪 / 未跟踪 | 未检出 | 本机工具、配置或缓存；忽略并原位保留 |
| `.mimosa` | 未跟踪 / 未跟踪 | lib/i18n/tools-l10n/.mimosa/hook-status/sess_dwf-dwfrun-24d39cad-3469-4457-9356-570dac21f11b-actor_5_10-a0390a4153.json:13, lib/i18n/tools-l10n/.mimosa/hook-status/sess_dwf-dwfrun-26fe1bd0-c01a-43ec-8c6d-40fc0674d9ed-actor_5_1-f8c0131e19.json:13, lib/i18n/tools-l10n/.mimosa/hook-status/sess_dwf-dwfrun-85ae5620-cabf-42c2-8cd8-ca21599a016d-actor_12_35-936d94d14d.json:13 | 本机工具、配置或缓存；忽略并原位保留 |
| `.next` | 未跟踪 / 未跟踪 | Git / Next.js / TypeScript 标准目录或产物 | 保留 |
| `.playwright-mcp` | 未跟踪 / 未跟踪 | 未检出 | 本机工具、配置或缓存；忽略并原位保留 |
| `.redesign-ref` | 未跟踪 / 未跟踪 | 未检出 | 原位保留；仅新增 .audit/report 中的阶段交付 |
| `.redesign-shots` | 未跟踪 / 未跟踪 | 未检出 | 原位保留；仅新增 .audit/report 中的阶段交付 |
| `.serena` | 未跟踪 / 未跟踪 | 未检出 | 本机工具、配置或缓存；忽略并原位保留 |
| `.tmp-audit-json-schema` | 未跟踪 / 未跟踪 | 未检出 | 本机临时产物；忽略 |
| `.tmp-cron` | 未跟踪 / 未跟踪 | 未检出 | 本机临时产物；忽略 |
| `.tmp-cron-test.js` | 未跟踪 / 未跟踪 | 未检出 | 本机临时产物；忽略 |
| `.tmp-l10n-count.js` | 未跟踪 / 未跟踪 | 未检出 | 本机临时产物；忽略 |
| `.tmp.b54-zh-checkboxes.png` | 未跟踪 / 未跟踪 | 未检出 | 本机临时产物；忽略 |
| `.tmp.mobile-audit` | 未跟踪 / 未跟踪 | scripts/mobile-audit.mjs:183 | 本机临时产物；忽略 |
| `.vscode` | 未跟踪 / 未跟踪 | 未检出 | 本机工具、配置或缓存；忽略并原位保留 |
| `.workbuddy` | 未跟踪 / 未跟踪 | 未检出 | 本机工具、配置或缓存；忽略并原位保留 |
| `.wrangler` | 未跟踪 / 未跟踪 | 未检出 | 本机工具、配置或缓存；忽略并原位保留 |
| `.zcode` | 未跟踪 / 未跟踪 | lib/i18n/tools-l10n/.mimosa/hook-status/sess_dwf-dwfrun-26fe1bd0-c01a-43ec-8c6d-40fc0674d9ed-actor_5_1-f8c0131e19.json:7 | 本机工具、配置或缓存；忽略并原位保留 |
| `AdSense-Analysis-report.html` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `GLM-CONTENT-TASKS-v1.md` | 未跟踪 / 未跟踪 | scripts/audit-gaps.py:6 | 本地忽略；保留原件，不导入仓库 |
| `GLM-FIX-TASKS-v4.md` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `GLM-FIX-TASKS-v5.md` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `GLM-FIX-TASKS-v6.md` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `GLM-FIX-TASKS-v7.md` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `GLM-FIX-TASKS.md` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `ToolHub-域名与收款指南.html` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `ToolHub-成本保底营收.html` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `__pycache__` | 未跟踪 / 未跟踪 | 未检出 | 本机临时产物；忽略 |
| `code-review-report-v2.html` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `code-review-report-v3.html` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `code-review-report-v4.html` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `code-review-report-v5.html` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `code-review-report.html` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `code-review-tasks.txt` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `diagnose-1920-fullscreen.png` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `diagnose-loan-midsection.png` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `fixed-loan-centered.png` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `hero-dark.svg` | 跟踪 / 跟踪 | 未检出 | git mv 至 docs/archive/screenshots/；仓库中唯一需要迁移的根目录历史图 |
| `hub-alignment-fixed.png` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `ipchecker-fixed-snapshot.yml` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `next-env.d.ts` | 未跟踪 / 未跟踪 | Git / Next.js / TypeScript 标准目录或产物 | 保留 |
| `node_modules` | 未跟踪 / 未跟踪 | Git / Next.js / TypeScript 标准目录或产物 | 保留 |
| `nul` | 未跟踪 / 未跟踪 | 未检出 | 两份索引均未跟踪；主目录由所有者按需删除 |
| `out` | 未跟踪 / 未跟踪 | Git / Next.js / TypeScript 标准目录或产物 | 保留 |
| `preview-loan-desktop-full.png` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `preview-loan-formula-faq.png` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `preview-loan-header-fav.png` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `preview-loan-mobile-header.png` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `preview-loan-top.png` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `project-overview.html` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `project-review-report.html` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `qa-hub-cards-en-row1.png` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `qa-hub-cards-en.png` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `qa-hub-cards-row1.png` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `qa-hub-cards-row2.png` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `submit-urls.txt` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `tool-names-copy.html` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `tool-reorder-plan.md` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
| `tsconfig.tsbuildinfo` | 未跟踪 / 未跟踪 | Git / Next.js / TypeScript 标准目录或产物 | 保留 |
| `verify-centered-4321.png` | 未跟踪 / 未跟踪 | 未检出 | 本地忽略；保留原件，不导入仓库 |
另有 7 个嵌套的 lib/i18n/tools-l10n/.mimosa/ 钩子缓存已用 git rm --cached 取消跟踪，磁盘原件保留。清理前后分别导出 3,810 个文件。三个 Next.js manifest 的随机 build ID 目录名不同，归一化该段后文件清单完全一致，其余 3,807 个路径逐字相同。npm ci、npm run lint 和 npm run build 均通过。

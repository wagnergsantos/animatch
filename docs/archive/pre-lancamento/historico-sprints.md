# Pré-Lançamento — Histórico das Sprints 0 a 2 (AniMatch)

**Arquivado em:** 12/12/2026 · **Origem:** seções 2–3 de [roadmap_ordem_execucao.md](../../roadmap_ordem_execucao.md) · **Status:** ✅ Concluído

> Registro imutável das tabelas detalhadas das Sprints 0a, 0b, 1 e 2. Decisões e análises: [rfc-reestruturacao-roadmap.md](./rfc-reestruturacao-roadmap.md), [sprint-0a-seguranca.md](./sprint-0a-seguranca.md), [sprint-1.md](./sprint-1.md), [sprint-2-onboarding-demo.md](./sprint-2-onboarding-demo.md).

## Calendário executado

| Fase | Datas | Entrega | Status |
|---|---|---|---|
| **Sprint 0a** | 08/12 – 09/12/2026 | Segurança pré-lançamento, confiabilidade e URL centralizada (`0.1`–`0.7`) | ✅ (`5c0a753`) |
| **Sprint 0b** | 10/12 – 12/12/2026 | `0.8 PF A0` (baseline `vite preview`) + `0.9` saneamento documental | ✅ |
| **Sprint 1** | 13/12 – 21/12/2026 | CSP páginas legais (`#47`), cartão social, analytics (`1.3`), histórico de busca (`SE 4.3`), auditoria a11y (`1.6`) | ✅ (`ef4b1d1`–`6844ac7`) |
| **Sprint 2** | 22/12/2026 – 02/01/2027 | Seletor de temas (`TH F1+F3+F4+5.1`) + onboarding/demo (`#58`) | ✅ |
| **Sprint 3 (parcial)** | 12/12/2026 | CI/E2E verdes, auditoria go-live e `scripts/smoke-prod.mjs` | ✅ (`126de8f`) |

## Sprint 0 — Segurança, Baseline e Fechamento

| # | Item | Status | Critério de aceite / Referência |
|---|---|---|---|
| 0.1 | **S5-a `mal-proxy.ts`**: allowlist de origens via env, timeout 10s/página + teto global 25s (HTTP 504), `Vary: Origin`, consolidação Cloudflare-only | ✅ (`#40`) | Testes em `functions/api/functions.test.ts` e `src/api/providers/mal.test.js` |
| 0.2 | **S5-b `translate.ts`**: allowlist compartilhada (sem `*.pages.dev` e sem `localhost` em prod), Edge Cache sem envenenamento de CORS + `Vary: Origin`, timeout 15s | ✅ (`#41`) | Testes em `functions/api/functions.test.ts` |
| 0.3 | **S5-c CSP única**: remover meta CSP de `index.html`, remover wildcard `https:` de `img-src` em `public/_headers`, `Cache-Control: no-cache` para `/sw.js` | ✅ (`#42`) | Console sem violação de CSP em `vite preview` |
| 0.4 | **S5-d Exclusão de conta LGPD**: sessão mantida + `role="alert"` traduzido em falha de RPC/rede | ✅ (`#43`) | `AuthContext.test.jsx`, `SettingsPage.test.jsx`; i18n pt-BR/en/ja |
| 0.5 | **S5-e Service Worker**: `CACHE_NAME` versionado, navegação network-first, `/api/*` e cross-origin fora do SW | ✅ (`#44`) | `src/sw.test.js` + `vite preview` |
| 0.6 | **S5-f Limpeza Supabase**: remover `supabase/functions/mal-proxy`, `cors.ts` sem `github.io`, textos legais | ✅ (`#45`) | `legalPages.test.js` |
| 0.7 | **S5-g URL centralizada**: `shared/siteConfig.js`, `%VITE_SITE_URL%`, `robots.txt`/`sitemap.xml` no build, proxy dev | ✅ (`#46`) | `dist/index.html` sem literal `%VITE_SITE_URL%` |
| 0.8 | **PF A0**: baseline em `vite preview` (CPU 4x + Fast 4G) e decisão G1/G2 | ✅ (`#48`) | G1 (A3) e G2 (C1) aprovados em [performance.md](../../specs/performance.md) |
| 0.9 | **Saneamento documental**: RFC aplicada, `MAP P3–P4` descartado, `sync-backlog-ideias.mjs` + issues `label: idea` | ✅ (`#49`) | Nenhum item pendente só em `docs/archive/` |

## Sprint 1 — Confiabilidade, Analytics, UX e A11y

| # | Item | Critério de aceite |
|---|---|---|
| `#47` | **Páginas legais CSP-safe**: `<script>` inline → `public/legal-lang.js` via `build-legal-pages.mjs` | 0 `<script>` inline / `on*=` (Vitest + jsdom) |
| 1.2 | **Cartão social**: `public/og-image.jpg` (1200×630, 91.6 KB), `summary_large_image`, URLs absolutas via `%VITE_SITE_URL%` | Revalidar nos validadores externos pós-B1 |
| 1.3 | **Cloudflare Web Analytics** + política (`legalContent.js` pt-BR/en/ja) publicada antes do toggle | Zero violação de CSP |
| 1.5 | **SE 4.3 — histórico de busca** em `localStorage`, máx. 10 termos, dropdown acessível, limpo em `clearAllLocalData()` | Testes de gravação, deduplicação, limite, LGPD e teclado |
| 1.6 | **Auditoria visual/a11y**: `agent-browser` + Lighthouse (desktop/mobile) + literais fixos | Zero violação crítica; Lighthouse a11y ≥ 95 |

> `TH F1+F3` (ex-1.1) migrou para a Sprint 2; `SE 2.3` (ex-1.4) descartado por redundância com o `AnimeDetailDrawer`.

## Sprint 2 — Engajamento para o Lançamento

| # | Item | Critério de aceite |
|---|---|---|
| 2A-1 | **TH F1 + F3 + F4 + 5.1**: `settings.theme` fonte única, `public/theme-init.js`, teste WCAG 2.2 AA no CI, `ThemePicker` + tema `abyss-dark` | "Pronto quando" das Fases 1, 3 e 4 + E2E Playwright |
| 2A-2 | **Onboarding/demo para visitante** (`#58`): modo demo 1 clique (`src/data/demoDataset.js`), banner de saída, dicas por provedor | Testes unitários e E2E |

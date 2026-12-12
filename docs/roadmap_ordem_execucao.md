# Roadmap Consolidado — Ordem Ideal de Execução (AniMatch)

**Repositório:** `wagnergsantos/animatch`
**Atualizado em:** 12/12/2026 (RFC [reestruturacao-roadmap-pre-lancamento.md](./designs/reestruturacao-roadmap-pre-lancamento.md) aplicada)
**Escopo:** Documento mestre de planejamento para o **pré-lançamento em 30 dias** e pós-lançamento. Organizado em **3 trilhas** (Código Pré-Lançamento, Infra/Dependências Externas e Pós-Lançamento).

---

## 1. Mapa de Documentos e Governança

| Tipo | Fonte de Verdade | Documentos / Regra |
|---|---|---|
| **Plano e ordem** | Este arquivo | `docs/roadmap_ordem_execucao.md` |
| **`[SPEC PRONTA]`** | Docs ativos em `docs/` | [roadmap-theme-selector.md](./roadmap-theme-selector.md), [spec-anime-map-ponte.md](./spec-anime-map-ponte.md), [roadmap_performance.md](./roadmap_performance.md), [roadmap_monetizacao_adsense.md](./roadmap_monetizacao_adsense.md), [ROADMAP_SCORING_ENGINE.md](./ROADMAP_SCORING_ENGINE.md) |
| **Designs / RFCs** | `docs/designs/` | [reestruturacao-roadmap-pre-lancamento.md](./designs/reestruturacao-roadmap-pre-lancamento.md), [sprint-0a-seguranca-pre-lancamento.md](./designs/sprint-0a-seguranca-pre-lancamento.md) |
| **`[IDEIA]`** | **GitHub Issues (`label: idea`)** | Espelho gerado automaticamente em [backlog_ideias.md](./backlog_ideias.md) via `npm run sync:ideas` (nunca editar à mão) |
| **Histórico imutável** | `docs/archive/` | Apenas itens 100% concluídos ou descartados. Nenhum item pendente pode ter sua única descrição em `archive/`. |

**Regra de promoção:** nenhuma `[IDEIA]` entra em sprint sem critério de aceite escrito.

---

## 2. Calendário Pré-Lançamento

| Fase | Datas | Entrega | Status |
|---|---|---|---|
| **Sprint 0a** | 08/12 – 09/12/2026 | Segurança pré-lançamento, confiabilidade e URL centralizada (`0.1`–`0.7`) | ✅ Concluída (`5c0a753`) |
| **Sprint 0b** | 10/12 – 12/12/2026 | `0.8 PF A0` (baseline `vite preview`) + `0.9` saneamento documental | ✅ Concluída (`0.8` ✅, `0.9` ✅) |
| **Sprint 1** | 13/12 – 21/12/2026 | Confiabilidade CSP (`#47`), cartão social (`og-image.jpg`), analytics (`1.3`), histórico de busca (`SE 4.3`), auditoria a11y (`1.6`) | ✅ Concluída (`ef4b1d1`–`6844ac7`) |
| **Sprint 2** | 22/12/2026 – 02/01/2027 | Fundação + seletor de temas (`TH F1+F3+F4+5.1`) + onboarding/demo (`#58`) | ✅ Concluída (`2A-1` ✅, `2A-2` ✅) |
| **Sprint 3** | 03/01 – 07/01/2027 | Go-live e smoke test no domínio próprio | ⏳ Planejada |
| **Marco B1 (CF5)** | **até 21/12/2026** | Domínio próprio internacional ativo + WAF Rate Limiting | ⏳ Caminho crítico |

> [!WARNING]
> A Sprint 2 cruza Natal e Ano-Novo. Se a disponibilidade cair, cortar primeiro `2A-2` (onboarding/demo) e manter `2A-1` (seletor de temas + `abyss-dark`), que já tem spec pronta.

---

## 3. Trilha A — Código Pré-Lançamento

### Sprint 0 — Segurança, Baseline e Fechamento (08/12 – 12/12)

| # | Item | Status | Critério de aceite / Referência |
|---|---|---|---|
| 0.1 | **S5-a `mal-proxy.ts`**: allowlist de origens via env, timeout 10s/página + teto global 25s (HTTP 504), `Vary: Origin`, consolidação Cloudflare-only | ✅ (`#40`, `5c0a753`) | Testes em `functions/api/functions.test.ts` e `src/api/providers/mal.test.js` |
| 0.2 | **S5-b `translate.ts`**: allowlist compartilhada (sem `*.pages.dev` e sem `localhost` em prod), Edge Cache sem envenenamento de CORS + `Vary: Origin`, timeout 15s | ✅ (`#41`, `5c0a753`) | Testes em `functions/api/functions.test.ts` |
| 0.3 | **S5-c CSP única**: remover meta CSP de `index.html`, remover wildcard `https:` de `img-src` em `public/_headers`, `Cache-Control: no-cache` para `/sw.js` | ✅ (`#42`, `5c0a753`) | Validar console sem violação de CSP em `vite preview` |
| 0.4 | **S5-d Exclusão de conta LGPD**: `AuthContext.deleteAccount` e `SettingsPage` mantêm sessão e exibem `role="alert"` traduzido em falha de RPC/rede | ✅ (`#43`, `5c0a753`) | Testes em `AuthContext.test.jsx` e `SettingsPage.test.jsx`; i18n pt-BR/en/ja |
| 0.5 | **S5-e Service Worker**: `CACHE_NAME` versionado no build (`dist/sw.js`), navegação network-first com fallback `/index.html`, `/api/*` e cross-origin fora do SW | ✅ (`#44`, `5c0a753`) | Testes em `src/sw.test.js` + verificação em `vite preview` |
| 0.6 | **S5-f Limpeza Supabase**: remover `supabase/functions/mal-proxy`, atualizar `supabase/functions/_shared/cors.ts` sem `wagnergsantos.github.io`, atualizar textos legais | ✅ (`#45`, `5c0a753`) | `legalPages.test.js` verde |
| 0.7 | **S5-g URL centralizada**: `shared/siteConfig.js`, `%VITE_SITE_URL%` com fallback no Vite, reescrita de `dist/robots.txt` e `dist/sitemap.xml`, proxy dev reescrevendo `Origin`/`Referer` | ✅ (`#46`, `5c0a753`) | `dist/index.html` sem literal `%VITE_SITE_URL%` |
| 0.8 | **PF A0**: medição baseline em `vite build && vite preview` (CPU 4x + Fast 4G) e decisão G1/G2 | ✅ (`#48`) | G1 (A3) e G2 (C1) **aprovados** em [roadmap_performance.md](./roadmap_performance.md); `0` erros de CSP e SW ativo |
| 0.9 | **Saneamento documental**: aplicar RFC, descartar `MAP P3–P4 (TMDB)`, criar `scripts/sync-backlog-ideias.mjs` + `docs/backlog_ideias.md` e issues `label: idea` | ✅ (`#49`) | Nenhum item pendente com descrição apenas em `docs/archive/` |

> **Achado colateral registrado fora da Sprint 0a:** `#47` — extrair `<script>` inline do seletor de idioma de `public/privacidade.html`, `public/termos.html` e `public/sobre.html` para `/legal-lang.js`.

### Sprint 1 — Confiabilidade, Analytics, UX e A11y (13/12 – 21/12)

> Especificação aprovada em [sprint-1-pre-lancamento.md](./designs/sprint-1-pre-lancamento.md). `TH F1+F3` (ex-1.1) migrou para a Sprint 2 (junto com `TH F4+5.1`) e `SE 2.3` (ex-1.4) foi descartado por redundância com o `AnimeDetailDrawer`.

| # | Item | Origem | Critério de aceite |
|---|---|---|---|
| `#47` | **Páginas legais CSP-safe**: extrair `<script>` inline de `privacidade.html`, `termos.html` e `sobre.html` para `public/legal-lang.js` (`animatch_lang`, `try/catch`, `aria-pressed`) via `build-legal-pages.mjs` | Sprint 0a / RFC | 0 `<script>` inline / `on*=` (teste Vitest + jsdom) e 0 violações de CSP em produção |
| 1.2 | **Cartão social**: `public/og-image.jpg` (1200×630, `< 300 KB`), `twitter:card="summary_large_image"`, `og:image`/`twitter:image` absolutos via `%VITE_SITE_URL%` | RFC §4 | `og-image.jpg` em 1200×630 e `< 300 KB` (91.6 KB); prévia válida no X/LinkedIn/Discord/WhatsApp (revalidar pós-B1) |
| 1.3 | **Cloudflare Web Analytics**: ativação automática no Cloudflare Pages + atualização de `src/locales/legalContent.js` (`pt-BR`/`en`/`ja`) publicada **antes** do toggle | RFC §5 | Visitas em produção no painel; zero violação de CSP; política atualizada |
| 1.5 | **SE 4.3 — histórico de busca**: grava em `localStorage` (`STORAGE_KEYS.SEARCH_HISTORY`) no `Enter` e ao abrir `AnimeDetailDrawer` com busca ativa (`len >= 2`), máx. 10 termos únicos, dropdown acessível (`roving focus`, `useDismiss`, remoção individual, limpar tudo) e limpo em `clearAllLocalData()` | [ROADMAP_SCORING_ENGINE.md](./ROADMAP_SCORING_ENGINE.md) | Testes de gravação, deduplicação, limite, limpeza LGPD e teclado verdes |
| 1.6 | **Auditoria visual/a11y**: `agent-browser` + `npx lighthouse` (desktop e mobile) + correção de literais fixos (`FilterBar.jsx`, `App.jsx`). *(Playwright mantido para camada E2E / Sprint 2 `TH F4` / CI)* | RFC §4 | Zero violação crítica; Lighthouse a11y ≥ 95 |

### Sprint 2 — Engajamento para o Lançamento (22/12/2026 – 02/01/2027)

| # | Item | Origem | Critério de aceite |
|---|---|---|---|
| 2A-1 | **TH F1 + F3 + F4 + 5.1** ✅: fonte única `settings.theme`, `public/theme-init.js`, teste WCAG 2.2 AA no CI, `ThemePicker` em Configurações e `LoginScreen` + tema `abyss-dark` (OLED) | [roadmap-theme-selector.md](./roadmap-theme-selector.md) | Critérios "Pronto quando" das Fases 1, 3 e 4 (+ E2E Playwright) |
| 2A-2 | **Onboarding/demo para visitante** (`#58`) ✅ — modo demo 1 clique com dataset local curado (`src/data/demoDataset.js`), banner de saída e dicas contextuais por provedor | [onboarding-demo-visitante.md](./designs/onboarding-demo-visitante.md) | Critérios de aceite da spec + testes unitários e E2E |

### Sprint 3 — Go-Live (03/01 – 07/01/2027)

- `npm run lint`, `npm run check:i18n`, `npm run test`, `npm run build` verdes no CI (`.github/workflows/ci.yml`).
- Smoke test no domínio próprio: login, carregamento de listas (AniList, Kitsu, MAL), tradução de sinopse, troca de tema, exclusão de conta em conta de teste.
- Confirmar regras de Rate Limiting do WAF ativas (rajada → HTTP 429).
- Revisar `robots.txt`, `sitemap.xml`, `sobre.html`, `termos.html` e `privacidade.html`.

---

## 4. Trilha B — Infra e Dependências Externas

- **B1 — CF5 Domínio próprio (caminho crítico, até 21/12/2026):**
  1. Comprar domínio internacional (sem `.br`) no Cloudflare Registrar.
  2. Adicionar custom domain no Cloudflare Pages.
  3. Configurar **Bulk Redirects** de `animatch-app.pages.dev` → domínio próprio.
  4. Criar regras de **Rate Limiting no WAF** para `/api/mal-proxy*` e `/api/translate*` (ex.: 30 req/min por IP → HTTP 429).
  5. Configurar `VITE_SITE_URL` e `ALLOWED_ORIGINS` (Cloudflare Pages e Supabase) com o novo domínio.
  6. Atualizar `Site URL` e `Redirect URLs` no Supabase Auth.
  7. Migrar/apontar Cloudflare Web Analytics para o domínio próprio e revalidar cartão social (`og-image.jpg`) nos validadores externos.
  8. Validar instalação PWA e escopo de `manifest.json`.
- **B2 — C8 Login Discord/Twitch (`#56`):** após B1 (callbacks OAuth finais + CDNs de avatar na CSP + política de privacidade).
- **B3 — AD3 → AD4 → AD5 (AdSense):** após B1 + tráfego inicial medido pelo analytics ([roadmap_monetizacao_adsense.md](./roadmap_monetizacao_adsense.md)).

---

## 5. Trilha C — Pós-Lançamento (orientada por dados)

1. **`MAP P1+P2`** ([spec-anime-map-ponte.md](./spec-anime-map-ponte.md)) — fundação de identidade e franquias (`anime-map.json`).
2. **`C2`** (`#50`) — Exportação XML MAL dentro do app (com `idMal` resolvido pelo `MAP P2`).
3. **`C4`** (`#52`) — Feedback 👍/👎 nos cards + snackbar de *undo*.
4. **`C3`** (`#51`) — Watch Queue.
5. **`C5`** (`#53`) / **`C6`** (`#54`) — Notificações por diff e recomendações pós-conclusão.
6. **Condicionais (só com gatilho atendido):** `PF A3` / Web Worker (se G1/G2 em `0.8`), `MAP P5 Simkl` (`#57`), `B3` (`#21`), `C7` (`#55`), `TH F2+F5`, `AD6`, sanitizador `<3` (`#59`).

---

## 6. Itens Descartados / Arquivados

- **`❌ Descartado` — `MAP P3–P4 (TMDB)`**: licença não comercial do TMDB conflita com monetização futura via AdSense (decisão de 08/12/2026).
- **Descartados / concluídos anteriormente:** `V2` A7, A8, B2 (removido em 07/12/2026), B4b, C1 (implementado); `SE` 1.4, 1.5, 2.2 (removido), 2.3 (`dominantFactor`, descartado em 10/12/2026 por redundância com `AnimeDetailDrawer`), 3.2–3.6, 5.1 Genre Mixer; `PF` B1/B3; `#36`, `#37`, `#38` (parte visual concluída; *undo* em `C4`).
- **Arquivados (`docs/archive/` — imutável):** `roadmap_v2.md`, `seguranca_privacidade.md` (S1–S4 e L1–L5), `spec-melhoria-sistema-cores.md`, `repaginada/`, `superpowers/`, `roadmap_migracao_cloudflare.md`, `plano_implementacao_estatisticas.md`, `PHASE_A1_A2_SPEC.md`, `animatch-revisao-consolidada.md`.

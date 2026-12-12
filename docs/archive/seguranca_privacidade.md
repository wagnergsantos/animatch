# Segurança da Informação & Adequação Legal — Histórico Concluído (AniMatch)

**Repositório:** wagnergsantos/animatch
**Consolidado em:** 05/12/2026 (mescla de `roadmap_seguranca.md` e `roadmap_legal_privacidade.md`) · **Atualizado em:** 12/12/2026 (inclui `S5` da Sprint 0a, itens das Sprints 1–2 e auditoria `PB-1`)
**Status:** ✅ **100% Concluído** (`S1–S5` e `L1–L6`)

> Registro consolidado das entregas de hardening de segurança ("5 Portas Abertas") e adequação legal/privacidade (LGPD, GDPR, ECA/ECA Digital, LDA, LPI, LBI / WCAG 2.2 AA). Para novas auditorias, usar a skill `security-legal-audit`. Detalhe técnico do `S5`: [sprint-0a-seguranca.md](./pre-lancamento/sprint-0a-seguranca.md).

---

## 1. Premissas Legais e de Produto

1. **Natureza Gratuita (pré-AdSense):** Regras de e-commerce (Decreto 7.962/13, CDC Art. 49) não se aplicam. Para futura monetização com anúncios e CMP, ver [monetizacao-adsense.md](../specs/monetizacao-adsense.md).
2. **Sem Cookies de Rastreamento (estado atual):** Apenas `localStorage` e `IndexedDB` estritamente necessários para sessão e modo offline. Cloudflare Web Analytics opera sem cookies e sem PII.
3. **Metadados e Capas:** Carregamento informativo direto das CDNs oficiais (AniList, Kitsu, MAL) com atribuição explícita e canal DMCA/LGPD.

---

## 2. Segurança da Informação & Hardening (`S1–S5`)

| Código | Issue | Entrega | Principais arquivos / controles | Status |
|---|---|---|---|---|
| **S1** *(antigo A14)* | #26 | CORS restrito (`getCorsHeaders` com allowlist), rate-limit por IP no `mal-proxy`, teto de páginas (`MAX_PAGES` no `mal-proxy` e `kitsu.js`), retry HTTP `429` com `Retry-After` e `Content-Security-Policy` | `supabase/functions/_shared/cors.ts`, `functions/api/mal-proxy.ts`, `src/api/errors.js`, `src/api/providers/{anilist,kitsu}.js` | ✅ |
| **S2** | #31 | Validação estrita de `username` (`isValidUsername`), prevenção de SSRF em paginação (`paging.next` / `links.next` restritos aos domínios oficiais) e sanitização de URLs externas (`isSafeExternalUrl`) | `src/api/index.js`, `src/App.jsx`, `mal-proxy`, `kitsu.js`, `src/logic/streaming.js`, cards e modais | ✅ |
| **S3** | #32 | Constraints SQL em `user_settings` (`jsonb <= 64 KB`) e `user_anime_lists` (`entries <= 5 MB`, `provider` enum, `username` 1–60 chars) somadas ao RLS ativo | `supabase/migrations/` | ✅ |
| **S4** | #33 | `.env.development` desrastreado, `.env.example` e `supabase/functions/.env.example` sem valores, trava em `src/supabase.js` contra `sb_secret_`/`service_role`, deploy CI falhando sem secrets, `config.toml` com confirmações + senha mín. 8 chars | `.env.example`, `src/supabase.js`, `.github/workflows/ci.yml`, `supabase/config.toml`, `AuthModal.jsx` | ✅ |
| **S5-a** | #40 | `mal-proxy.ts`: allowlist de origens via `ALLOWED_ORIGINS`, timeout 10s/página + teto global 25s (HTTP 504), `Vary: Origin`, erro 500 genérico, proxy MAL Cloudflare-only | `functions/api/mal-proxy.ts`, `functions/_lib/`, `src/api/providers/mal.js` | ✅ (`5c0a753`) |
| **S5-b** | #41 | `translate.ts`: allowlist compartilhada (sem `*.pages.dev`/`localhost` em prod), Edge Cache sem CORS envenenado + `Vary: Origin`, timeout 15s | `functions/api/translate.ts` | ✅ (`5c0a753`) |
| **S5-c** | #42 | CSP única em `public/_headers` (meta CSP removida, sem wildcard `https:` em `img-src`), `Cache-Control: no-cache` em `/sw.js` | `public/_headers`, `index.html` | ✅ (`5c0a753`) |
| **S5-d** | #43 | Exclusão de conta LGPD preserva sessão e exibe `role="alert"` traduzido em falha de RPC/rede | `src/auth/AuthContext.jsx`, `src/components/SettingsPage.jsx` | ✅ (`5c0a753`) |
| **S5-e** | #44 | Service Worker com `CACHE_NAME` versionado no build, navegação network-first, `/api/*` e cross-origin fora do SW | `public/sw.js`, `vite.config.js` | ✅ (`5c0a753`) |
| **S5-f** | #45 | Remoção de `supabase/functions/mal-proxy` e da origem legada `wagnergsantos.github.io` em `cors.ts` | `supabase/functions/_shared/cors.ts`, `src/locales/legalContent.js` | ✅ (`5c0a753`) |
| **S5-g** | #46 | URL de produção centralizada (`shared/siteConfig.js`, `%VITE_SITE_URL%`, reescrita de `robots.txt`/`sitemap.xml`, proxy dev reescrevendo `Origin`/`Referer`) | `shared/siteConfig.js`, `vite.config.js` | ✅ (`5c0a753`) |
| **S5-h** | #47 | Páginas legais CSP-safe: `<script>` inline extraído para `public/legal-lang.js` | `scripts/build-legal-pages.mjs`, `public/*.html` | ✅ (Sprint 1) |

---

## 3. Adequação Legal, Privacidade & Acessibilidade (`L1–L6`)

| Código | Issue | Entrega | Base Legal / Principais controles | Status |
|---|---|---|---|---|
| **L1** | #27 | Filtro +18 / Safe Mode automático nos 3 providers (`mal-proxy` sem `nsfw=true` + descarte `nsfw === 'black'`; AniList `isAdult`; Kitsu `nsfw` / `R18`) | ECA (Arts. 74–79), ECA Digital (Lei 15.211/25), LGPD Art. 14 | ✅ |
| **L2** | #28 | Sincronização em nuvem restrita a contas vinculadas em `linked_usernames`, com banner explícito de confirmação para contas não vinculadas | LGPD Art. 6º, III e Art. 7º | ✅ |
| **L3** | #29 | Policy `FOR DELETE` em `user_settings`, RPC `delete_own_account()` com cascade, `deleteCloudAnimeList` ao desvincular, `clearAllLocalData()` no logout/botão em Settings e botão limpar histórico no `LoginScreen` | LGPD Art. 18, IV/VI e GDPR Art. 17 | ✅ |
| **L4** | #30 | Páginas/modal Sobre, Privacidade & Termos (`public/privacidade.html`, `termos.html`, `sobre.html`), consentimento 16+ gravando `accepted_terms_at` + `terms_version`, reset de senha, tipografia local (`'Inter', system-ui, -apple-system, sans-serif`, sem Google Fonts CDN), favicon autoral e limpeza de assets | LGPD Arts. 8º/9º/33/41, GDPR, LDA, LPI, CDC Art. 37 | ✅ |
| **L5** | #34 | Teclado em tags/tabelas ordenáveis (`TasteProfile`, `StatisticsView`), hook `useModalFocusTrap` nos modais, `role="img"` + `aria-label` no canvas Wrapped, `aria-hidden` em emojis decorativos, contraste ≥ 4.5:1 no rodapé Wrapped e i18n | LBI (Lei 13.146/15 Art. 63) e WCAG 2.2 Nível AA | ✅ |
| **L6** | — | Sprint 1–2: Cloudflare Web Analytics declarado na política (`legalContent.js` pt-BR/en/ja) antes do toggle; histórico de busca (`SE 4.3`) incluído em `clearAllLocalData()`; auditoria a11y (Lighthouse ≥ 95); teste WCAG 2.2 AA de contraste dos temas no CI | LGPD Arts. 6º/9º, LBI / WCAG 2.2 AA | ✅ |

### 3.1 Auditoria Pós-Sprints 1–2 (`PB-1`, 12/12/2026)

Auditoria executada com a skill `security-legal-audit` sobre o repositório completo, com foco especial nas entregas pós-S5 (Cloudflare Web Analytics, Modo Demo, Seletor de Temas/`public/theme-init.js` e `scripts/smoke-prod.mjs`).

- **Resultado final pós-correções:** **0 achados críticos** e **0 achados altos pendentes**.
- **Correções aplicadas em `PB-1`:**
  1. **Google OAuth + consentimento 16+/Termos (Alto → ✅):** `AuthModal.jsx` passou a exigir a marcação do checkbox 16+/Termos na aba `signup` antes de iniciar `signInWithOAuth` (exibindo aviso na aba `login`), gravando aceite pendente em `sessionStorage` e sincronizando `accepted_terms_at` + `terms_version` via `AuthContext.jsx` / `session.js` (`updateUserMetadata`) após o retorno OAuth.
  2. **Páginas legais unificadas e sem AdSense prematuro (Médio → ✅):** `scripts/build-legal-pages.mjs` passou a gerar `public/privacidade.html`, `public/termos.html` e `public/sobre.html` a partir da fonte única `src/locales/legalContent.js`, eliminando divergências e removendo menções prematuras ao Google AdSense até a fase `B3`.
  3. **Transferência internacional LGPD Arts. 9º e 33 (Médio → ✅):** adicionada seção 11 em `src/locales/legalContent.js` (`pt-BR`, `en`, `ja`) e `public/privacidade.html` declarando processamento em infraestrutura externa da Cloudflare e do Supabase *(texto marcado para revisão jurídica eventual)*.
  4. **Isolamento do Modo Demo (Médio → ✅):** `App.jsx` deixou de sobrescrever `STORAGE_KEYS.PROVIDER` ao iniciar o demo e passou `onLinkedUsernamesChange={undefined}`; `SettingsPage.jsx` desabilita gestão/vínculo de contas quando `isDemoMode` está ativo.
  5. **Contraste & PWA (Baixo → ✅):** `offline-mode-badge` em `Dashboard.jsx` migrado de `#fbbf24` inline para tokens semânticos (`--color-warning`, `--match-tier-mid-*`); `public/manifest.json` alinhado ao `#0e1a2b` de `nautical-dark`.
- **Itens informativos / conferências externas (não bloqueantes):**
  - *Capas locais / OG Image:* `public/*-sample.*` na landing e `public/og-image.jpg` (avaliar com advogado substituição por URLs de CDN/arte autoral; mantidas por decisão de escopo).
  - *Dados de teste em `scripts/`*: `scripts/kitsu_mal_export.xml(.gz)` contém export pessoal do autor no repositório público.
  - *i18n pontual:* 4 `title`/mensagem de erro em PT-BR (`LoginScreen.jsx`, `Dashboard.jsx`, `App.jsx`) fora de `t()`.
  - *Painéis externos (verificar no go-live B1):* Cloudflare Pages env vars de produção (`VITE_SUPABASE_*`, `VITE_SITE_URL`, `ALLOWED_ORIGINS`, `MAL_CLIENT_ID`), Web Analytics cookieless sem Zaraz/pixels extras, Supabase Auth (`Confirm email` + senha mín. 8 chars) e região do projeto Supabase.

---

## 4. Pendências vivas (fora deste histórico)

Controles que dependem do domínio próprio ou de fases futuras ficam **somente** em [roadmap_ordem_execucao.md](../roadmap_ordem_execucao.md):

- **B1:** WAF Rate Limiting (`/api/mal-proxy*`, `/api/translate*` → HTTP 429), `ALLOWED_ORIGINS`/`VITE_SITE_URL` e Supabase Auth no domínio novo. Validação: `npm run smoke:prod -- <URL> --check-waf`.
- **B2:** CDNs de avatar Discord/Twitch na CSP + política de privacidade (`C8`, `#56`).
- **B3:** CMP / Consent Mode v2 antes de qualquer script do AdSense (`AD3`).

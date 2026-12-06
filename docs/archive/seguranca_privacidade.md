# Segurança da Informação & Adequação Legal — Histórico Concluído (AniMatch)

**Repositório:** wagnergsantos/animatch
**Consolidado em:** 05/12/2026 (mescla de `roadmap_seguranca.md` e `roadmap_legal_privacidade.md`)
**Status:** ✅ **100% Concluído** (`S1–S4` e `L1–L5`)

> Registro consolidado das entregas de hardening de segurança ("5 Portas Abertas") e adequação legal/privacidade (LGPD, GDPR, ECA/ECA Digital, LDA, LPI, LBI / WCAG 2.2 AA). Para novas auditorias, usar a skill `security-legal-audit`.

---

## 1. Premissas Legais e de Produto

1. **Natureza Gratuita (pré-AdSense):** Regras de e-commerce (Decreto 7.962/13, CDC Art. 49) não se aplicam. Para futura monetização com anúncios e CMP, ver [roadmap_monetizacao_adsense.md](../roadmap_monetizacao_adsense.md).
2. **Sem Cookies de Rastreamento (estado atual):** Apenas `localStorage` e `IndexedDB` estritamente necessários para sessão e modo offline.
3. **Metadados e Capas:** Carregamento informativo direto das CDNs oficiais (AniList, Kitsu, MAL) com atribuição explícita e canal DMCA/LGPD.

---

## 2. Segurança da Informação & Hardening (`S1–S4`)

| Código | Issue | Entrega | Principais arquivos / controles | Status |
|---|---|---|---|---|
| **S1** *(antigo A14)* | #26 | CORS restrito (`getCorsHeaders` com allowlist), rate-limit por IP no `mal-proxy`, teto de páginas (`MAX_PAGES` no `mal-proxy` e `kitsu.js`), retry HTTP `429` com `Retry-After` e `Content-Security-Policy` | `supabase/functions/_shared/cors.ts`, `supabase/functions/mal-proxy/index.ts`, `functions/api/mal-proxy.ts`, `src/api/errors.js`, `src/api/providers/{anilist,kitsu}.js`, `index.html` | ✅ |
| **S2** | #31 | Validação estrita de `username` (`isValidUsername`), prevenção de SSRF em paginação (`paging.next` / `links.next` restritos aos domínios oficiais) e sanitização de URLs externas (`isSafeExternalUrl`) | `src/api/index.js`, `src/App.jsx`, `mal-proxy`, `kitsu.js`, `src/logic/streaming.js`, cards e modais | ✅ |
| **S3** | #32 | Constraints SQL em `user_settings` (`jsonb <= 64 KB`) e `user_anime_lists` (`entries <= 5 MB`, `provider` enum, `username` 1–60 chars) somadas ao RLS ativo | `supabase/migrations/` | ✅ |
| **S4** | #33 | `.env.development` desrastreado, `.env.example` e `supabase/functions/.env.example` sem valores, trava em `src/supabase.js` contra `sb_secret_`/`service_role`, deploy CI falhando sem secrets, `config.toml` com confirmações + senha mín. 8 chars | `.env.example`, `src/supabase.js`, `.github/workflows/ci.yml`, `supabase/config.toml`, `AuthModal.jsx` | ✅ |

---

## 3. Adequação Legal, Privacidade & Acessibilidade (`L1–L5`)

| Código | Issue | Entrega | Base Legal / Principais controles | Status |
|---|---|---|---|---|
| **L1** | #27 | Filtro +18 / Safe Mode automático nos 3 providers (`mal-proxy` sem `nsfw=true` + descarte `nsfw === 'black'`; AniList `isAdult`; Kitsu `nsfw` / `R18`) | ECA (Arts. 74–79), ECA Digital (Lei 15.211/25), LGPD Art. 14 | ✅ |
| **L2** | #28 | Sincronização em nuvem restrita a contas vinculadas em `linked_usernames`, com banner explícito de confirmação para contas não vinculadas | LGPD Art. 6º, III e Art. 7º | ✅ |
| **L3** | #29 | Policy `FOR DELETE` em `user_settings`, RPC `delete_own_account()` com cascade, `deleteCloudAnimeList` ao desvincular, `clearAllLocalData()` no logout/botão em Settings e botão limpar histórico no `LoginScreen` | LGPD Art. 18, IV/VI e GDPR Art. 17 | ✅ |
| **L4** | #30 | Páginas/modal Sobre, Privacidade & Termos (`public/privacidade.html`, `termos.html`, `sobre.html`), consentimento 16+ gravando `accepted_terms_at` + `terms_version`, reset de senha, fonte `Inter` local (`@fontsource/inter`), favicon autoral e limpeza de assets | LGPD Arts. 8º/9º/33/41, GDPR, LDA, LPI, CDC Art. 37 | ✅ |
| **L5** | #34 | Teclado em tags/tabelas ordenáveis (`TasteProfile`, `StatisticsView`), hook `useModalFocusTrap` nos modais, `role="img"` + `aria-label` no canvas Wrapped, `aria-hidden` em emojis decorativos, contraste ≥ 4.5:1 no rodapé Wrapped e i18n | LBI (Lei 13.146/15 Art. 63) e WCAG 2.2 Nível AA | ✅ |

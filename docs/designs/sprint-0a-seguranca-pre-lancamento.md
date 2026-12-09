# Sprint 0a — Segurança Pré-Lançamento, Confiabilidade e URL Centralizada (0.1–0.7)

* **Author:** wagnergsantos
* **Date:** 2026-12-08 (revisado em 2026-12-09)

## Overview

A Sprint 0 do plano de pré-lançamento ([reestruturacao-roadmap-pre-lancamento.md](./reestruturacao-roadmap-pre-lancamento.md)) foi dividida em duas etapas: **Sprint 0a** (execução técnica dos itens `0.1`–`0.7`) e **Sprint 0b** (medição `PF A0` e saneamento documental, `0.8`–`0.9`).

A Sprint 0a corrige 7 lacunas verificadas no código antes do lançamento do Animatch:
1. Blindar os dois endpoints Cloudflare Pages Functions (`/api/mal-proxy` e `/api/translate`) com validação de origem compartilhada, timeouts controlados e eliminação de CORS envenenado no Edge Cache.
2. Consolidar o proxy do MyAnimeList exclusivamente na Cloudflare, removendo a duplicidade com a Edge Function do Supabase.
3. Consolidar a Content Security Policy (CSP) em `public/_headers`, removendo a meta tag duplicada em `index.html` e o wildcard `https:` de `img-src`.
4. Corrigir a exclusão de conta (LGPD) para impedir logout/limpeza local quando o RPC do Supabase falha.
5. Versionar o Service Worker no build com navegação network-first e excluir `/api/*` e origens externas do cache do SW.
6. Remover a origem legada `wagnergsantos.github.io` de `supabase/functions/_shared/cors.ts`.
7. Centralizar a URL de produção (`VITE_SITE_URL`, com fallback único em `https://animatch-app.pages.dev` até a compra do domínio próprio na Trilha B1).

## Analysis

A revisão multi-lente sobre o código real identificou lacunas críticas que quebrariam o ambiente de desenvolvimento ou a produção se os itens `0.1`–`0.7` fossem implementados apenas pela tabela da RFC:

### 1. Riscos Críticos e Pontos Cegos Verificados no Código

1. **Bloqueio de `localhost` em produção quebra `npm run dev` (`0.1`, `0.2`)**:
   - `vite.config.js:37-44` faz proxy de `/api/translate` e `/api/mal-proxy` diretamente para `https://animatch-app.pages.dev` (`changeOrigin: true` reescreve apenas `Host`, não `Origin`/`Referer`).
   - `src/api/synopsisTranslator.js:123-150` também envia chamadas diretas para `https://animatch-app.pages.dev/api/translate` quando o hostname local é `localhost` ou `127.0.0.1`.
   - Bloquear `localhost` em produção sem ajustar o fluxo local faz todas as chamadas de MAL e tradução retornarem HTTP 403 durante `npm run dev`.
2. **Placeholder `%VITE_SITE_URL%` sem fallback nativo no Vite (`0.7`)**:
   - Quando `VITE_SITE_URL` não está definida no ambiente, o Vite deixa o texto literal `%VITE_SITE_URL%` em `dist/index.html` (`canonical`, `og:url`). É necessário garantir o fallback no `vite.config.js` (via env default ou hook `transformIndexHtml`).
3. **CORS envenenado e `Response` imutável em `functions/api/translate.ts` (`0.2`)**:
   - `cache.put(cacheKey, successResponse.clone())` (linha 325) grava o header `Access-Control-Allow-Origin` do primeiro chamador, e a linha 208 retorna `cachedResponse` direto sem `Vary: Origin`.
   - No runtime Cloudflare Workers, `cachedResponse.headers` é imutável. A resposta armazenada no cache precisa omitir `Access-Control-Allow-Origin`, e todo cache hit deve construir uma nova `Response(cachedResponse.body, { status, headers })` com os headers CORS calculados para a requisição atual e `Vary: Origin`.
4. **Acoplamento oculto entre `mal-proxy.ts` e `src/api/providers/mal.js` (`0.1`, `0.6`)**:
   - `src/api/providers/mal.js:1,30-53` ainda importa `supabaseClient` e faz fallback para `supabaseClient.functions.invoke('mal-proxy')`.
   - Todos os 9 testes em `src/api/providers/mal.test.js` mockam `supabaseClient.functions.invoke`, não `fetch('/api/mal-proxy')`.
   - Se o proxy retornar HTTP 504 em JSON, `handleProxyResponse` (`mal.js:25`) hoje lança `NonRetryableError`, impedindo uso de stale cache/retry (`RetryableError`). Além disso, o timeout global (~25s) deve usar `remainingMs = Math.min(10_000, deadline - Date.now())` com `AbortSignal.timeout(remainingMs)` por página, evitando dependência de `AbortSignal.any`.
   - `src/locales/legalContent.js` (fonte do `prebuild` que gera `public/privacidade.html`) ainda declara que o proxy roda na Cloudflare e no Supabase.
5. **Três armadilhas no Service Worker (`0.5`)**:
   - `public/sw.js` é copiado sem bundling pelo Vite para `dist/sw.js`. A injeção de versão deve ocorrer no `dist/sw.js` via plugin Vite (`writeBundle`/`closeBundle`), mantendo `public/sw.js` limpo no git.
   - Navegações com query string (ex.: `/?user=foo&provider=anilist`) não casam com `caches.match(event.request)` quando apenas `./index.html` está em cache; o fallback offline de navegação deve consultar `caches.match('/index.html')`.
   - `public/_headers` precisa definir `Cache-Control: no-cache` para `/sw.js`, e o `fetch` listener deve ignorar `/api/*` e toda requisição cross-origin (`url.origin !== self.location.origin`), não apenas `graphql.anilist.co`.
6. **Auditoria de CSP (`0.3`) e achado colateral nas páginas legais**:
   - Confirmado no código (`SettingsPage.jsx:361-366`, `privacidade.html:122`): o app **não** exibe avatar do Google OAuth. Logos de streaming e placeholders usam SVG inline / `data:image/svg+xml`. Remover `https:` de `img-src` mantendo `*.anilist.co`, `*.kitsu.io`, `*.kitsu.app` e `*.myanimelist.net` é seguro.
   - Achado colateral: `public/privacidade.html:250-267`, `public/termos.html:183-200` e `public/sobre.html:167-184` contêm `<script>` inline para troca de idioma, que já são bloqueados pela regra `/*` (`script-src 'self'`) de `public/_headers`.
7. **Páginas estáticas e gerador (`0.7`)**:
   - `package.json:13` roda `node scripts/build-legal-pages.mjs` no `prebuild`, sobrescrevendo `public/privacidade.html`.
   - `privacidade.html`, `termos.html` e `sobre.html` usam apenas links relativos — não têm `animatch-app.pages.dev` hardcoded. Apenas `index.html`, `robots.txt`, `sitemap.xml`, `translate.ts`, `vite.config.js`, `synopsisTranslator.js` e `supabase/functions/_shared/cors.ts` contêm a URL fixa.
8. **Exclusão de conta LGPD (`0.4`)**:
   - `src/auth/session.js:63-66` usa RPC `delete_own_account`.
   - `src/auth/AuthContext.jsx:89-96` não possui `try/catch` nem verifica `res.error` antes de limpar dados locais e encerrar a sessão; `AuthContext.test.jsx` não tem testes para `deleteAccount`.
   - `src/components/SettingsPage.jsx:300-315` ignora `{ error }` nos dois ramos e não renderiza alerta acessível (`role="alert"`) em caso de falha.

### 2. Contradições Inventivas e Ideal Final Result

1. **Ergonomia de desenvolvimento local × Bloqueio de `localhost` em produção**:
   - *Contradição*: produção deve rejeitar `localhost` para evitar abuso cross-origin, mas `npm run dev` consome `/api/*` em produção via proxy do Vite.
   - *Resolução*: separar por camada — o proxy de dev do `vite.config.js` reescreve `Origin`/`Referer` para a `SITE_URL` (zero infraestrutura adicional), enquanto produção bloqueia `localhost` integralmente.
2. **Fallback zero-config × Fonte única de URL em 3 runtimes (Vite, Cloudflare Workers, Deno)**:
   - *Ideal Final Result*: um módulo pequeno sem dependências (`shared/siteConfig.js` com `DEFAULT_SITE_URL = 'https://animatch-app.pages.dev'`) importado por `vite.config.js`, `functions/_lib/` e scripts de build; no Deno (`supabase/functions/_shared/cors.ts`), ler `ALLOWED_ORIGINS` / `SITE_URL` do ambiente com o mesmo fallback. A futura troca para domínio próprio exige apenas atualizar variáveis de ambiente e 1 constante.
3. **Edge Cache compartilhado (`caches.default`) × CORS por origem**:
   - *Resolução*: desacoplar o corpo cacheado do envelope CORS — armazenar apenas o payload JSON e metadados de cache; aplicar `corsHeaders` + `Vary: Origin` em nova `Response` a cada resposta servida.

### 3. Ordem Sugerida de Execução (Sprint 0a)

1. `0.7` (módulo central `shared/siteConfig.js` + fallback de `%VITE_SITE_URL%` + geração de `dist/sitemap.xml` e `dist/robots.txt`)
2. `0.1` + `0.2` (helper compartilhado de origem/CORS em `functions/_lib/` + hardening de `mal-proxy.ts` e `translate.ts` + atualização de `src/api/providers/mal.js` e testes)
3. `0.6` (`supabase/functions/_shared/cors.ts` + remoção de `supabase/functions/mal-proxy`)
4. `0.3` (CSP única em `public/_headers` + `Cache-Control: no-cache` para `/sw.js` + remoção da meta CSP em `index.html`)
5. `0.4` (exclusão de conta LGPD em `AuthContext.jsx` e `SettingsPage.jsx` + i18n pt-BR/en/ja + testes)
6. `0.5` (versionamento do SW no build + network-first na navegação + exclusão de `/api/*` e cross-origin + testes + `vite preview`)

## Goals vs. Non-Goals

* **In-Scope Goals:**
  * Executar os itens `0.1`–`0.7` como **Sprint 0a**, com todos os testes (`vitest`), `oxlint`, `check:i18n` e `vite build` passando.
  * Consolidar o proxy MAL exclusivamente na Cloudflare (`functions/api/mal-proxy.ts`).
  * Centralizar `VITE_SITE_URL` / fallback `https://animatch-app.pages.dev` para facilitar a futura migração de domínio (`CF5`).
  * Eliminar duplicação de CSP e wildcard `https:` em `img-src`.
  * Garantir integridade da exclusão de conta LGPD em falhas de rede/RPC.
  * Versionar o Service Worker com atualização segura em novos deploys.
* **Out-of-Scope Non-Goals:**
  * Itens da **Sprint 0b** (`0.8 PF A0` medição baseline e `0.9` saneamento documental/issues).
  * Compra e configuração do domínio próprio e regras de Rate Limiting no WAF (`CF5`, Trilha B1).
  * Suporte a preview deploys `*.pages.dev` de branches/PRs.
  * Adoção de `vite-plugin-pwa` / Workbox para o Service Worker.
  * Itens da Sprint 1 em diante (`TH F1+F3`, `og-image`, Cloudflare Web Analytics, `SE 2.3`, `SE 4.3`).

## Alternatives Weighed

* **Manter `supabase/functions/mal-proxy` como fallback de produção**: Rejeitado pelo autor — gera duplicidade de manutenção e divergência de comportamento entre Cloudflare e Supabase.
* **Usar `vite-plugin-pwa` / Workbox no item `0.5`**: Rejeitado por YAGNI — o `public/sw.js` atual (~60 linhas) + um plugin Vite curto (~15 linhas) que injeta hash de build no `dist/sw.js` resolve o versionamento sem adicionar dependência nem complexidade de build.
* **Reescrever `sobre.html` e `termos.html` com gerador de build no item `0.7`**: Rejeitado — auditoria do código confirmou zero URLs hardcoded nesses arquivos; apenas `dist/sitemap.xml`, `dist/robots.txt` e `dist/index.html` precisam da URL centralizada.
* **Incluir `*.googleusercontent.com` na CSP `img-src` por precaução (`0.3`)**: Rejeitado — auditoria confirmou que o app não renderiza foto de perfil do Google OAuth.
* **Manter timeout apenas por página (10s × 10 = 100s) em `mal-proxy.ts`**: Rejeitado — substitui-se por timeout de 10s por página combinado com teto global de ~25s (`remainingMs`), evitando travamento longo e estouro silencioso do worker.
* **Usar `wrangler pages dev` como fluxo obrigatório de dev local (Opção B)**: Rejeitado em favor da Opção A (proxy Vite reescreve `Origin`/`Referer` em dev + testes unitários das Functions no `vitest`) — `wrangler` exige `.dev.vars` com credenciais remotas (`MAL_CLIENT_ID`, Workers AI) e dois processos locais para uso diário, sem ganho proporcional.
* **Manter `localhost` em `ALLOWED_ORIGINS` de produção até a compra do domínio (Opção C)**: Rejeitado — mantém a brecha de abuso a partir de `localhost` aberta em produção.
* **Corrigir o `<script>` inline do seletor de idioma nas páginas legais (`privacidade.html`, `termos.html`, `sobre.html`) dentro da Sprint 0a**: Rejeitado pelo autor — entra como issue separada para não inflar o escopo de `0.1`–`0.7`.
* **Antecipar otimizações de performance do comparativo de provedores (Kitsu waterfall, posters `large`, duplo render) para a Sprint 0a**: Rejeitado — os dados coletados em `localhost:5173` (dev mode) entram como insumo da **Sprint 0b (`0.8 PF A0`)** para revalidação em `vite build && vite preview`, sem atrasar segurança/LGPD/SW.
* **Executar `0.1`–`0.9` como bloco único**: Rejeitado pelo autor em favor da separação **Sprint 0a (`0.1`–`0.7`)** e **Sprint 0b (`0.8`–`0.9`)**.

## Key Decisions & Staging for Next Steps

Decisões resolvidas para avançar para `/egm-draft` / implementação:
* **Separação da Sprint 0**: Sprint 0a (`0.1`–`0.7`) e Sprint 0b (`0.8 PF A0` + `0.9` saneamento documental).
* **Fluxo local `npm run dev` × bloqueio de `localhost` em produção (Opção A)**: produção rejeita `localhost` e `127.0.0.1`; `vite.config.js` reescreve `Origin`/`Referer` no proxy dev para `SITE_URL`; `src/api/synopsisTranslator.js` passa a chamar apenas `/api/translate` relativo (passando pelo proxy em dev e same-origin em prod); Functions validadas via `vitest`.
* **Proxy MAL Cloudflare-only (`0.1`/`0.6`)**: remover fallback do Supabase em `src/api/providers/mal.js`, migrar os 9 testes de `src/api/providers/mal.test.js` para mock de `fetch('/api/mal-proxy')`, mapear HTTP 504/5xx para `RetryableError` (preservando stale cache), remover `supabase/functions/mal-proxy/`, atualizar `src/locales/legalContent.js` e trocar `DEFAULT_ALLOWED_ORIGIN` em `supabase/functions/_shared/cors.ts`.
* **Fallback centralizado de URL (`0.7`)**: `shared/siteConfig.js` com `DEFAULT_SITE_URL = 'https://animatch-app.pages.dev'`, fallback garantido em `vite.config.js` para `%VITE_SITE_URL%`, e geração de `dist/sitemap.xml` e `dist/robots.txt` no build.
* **Timeout do proxy MAL (`0.1`)**: 10s por página + teto global de ~25s (`remainingMs`), sem `AbortSignal.any`.
* **Edge Cache + CORS em `translate.ts` (`0.2`)**: armazenar resposta no `caches.default` sem `Access-Control-Allow-Origin` e reconstruir `new Response(...)` com `corsHeaders` + `Vary: Origin` em todo cache hit.
* **CSP e páginas legais (`0.3`)**: `public/_headers` como fonte única (sem `https:` em `img-src`, com `Cache-Control: no-cache` para `/sw.js`); abrir **issue separada** para extrair o `<script>` inline do seletor de idioma de `privacidade.html`, `termos.html` e `sobre.html` para `/legal-lang.js`.
* **Validação do SW (`0.5`)**: testes unitários da lógica de roteamento/cache + verificação em `vite preview`.
* **Insumo registrado para Sprint 0b (`0.8 PF A0`)**: perfil comparativo dos 3 provedores em dev mode (`AniList 3.71s`, `MAL 3.25s`, `Kitsu 10.78s`) destacou 3 sinais reais para revalidar em `vite build && vite preview`: waterfall do Kitsu (`7.26s`), posters `large` em MAL/Kitsu vs `medium` no AniList, e duplo render do `RecommendationGrid`.

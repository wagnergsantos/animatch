# Reestruturação do Roadmap de Execução e Governança Documental (Pré-Lançamento Animatch)

* **Author:** wagnergsantos
* **Date:** 2026-12-07 (revisado em 2026-12-08)
* **Status:** ✅ Aplicada em [roadmap_ordem_execucao.md](../../roadmap_ordem_execucao.md) em 2026-12-09 (registro histórico da decisão)

> [!IMPORTANT]
> Até a aplicação desta RFC, [roadmap_ordem_execucao.md](../../roadmap_ordem_execucao.md) continua sendo o documento mestre. Ao aplicar, o mestre passa a refletir as trilhas abaixo e esta RFC vira registro histórico da decisão (ver §6).

## Overview

Reestruturar [roadmap_ordem_execucao.md](../../roadmap_ordem_execucao.md) e a organização dos documentos pendentes em `docs/` para um plano factível de **pré-lançamento em 30 dias**. O Animatch já está estável para uso, mas ainda não foi lançado oficialmente. O plano prioriza três pilares — **segurança pré-lançamento**, **melhorias de layout/UX** e **funcionalidades de engajamento** — com **domínio próprio internacional comprado antes do lançamento**, **analytics desde o primeiro dia** e eliminação de itens ativos perdidos sem especificação em `docs/archive/`.

### Calendário proposto

| Fase | Datas | Entrega |
|---|---|---|
| Sprint 0 | 08/12 – 12/12/2026 | Segurança pré-lançamento + PF A0 + saneamento documental |
| Sprint 1 | 13/12 – 21/12/2026 | Primeira impressão, UX, a11y e analytics |
| Sprint 2 | 22/12/2026 – 02/01/2027 | Seletor de temas + onboarding/demo |
| Sprint 3 | 03/01 – 07/01/2027 | Go-live e smoke test |
| **Prazo da compra do domínio (CF5)** | **até 21/12/2026** | Domínio ativo antes da Sprint 3 |

> [!WARNING]
> A Sprint 2 cruza Natal e Ano-Novo. Se a disponibilidade cair, cortar primeiro o polimento de onboarding/demo (2A-2) e manter o seletor de temas (2A-1), que tem spec pronta.

## Analysis

### 1. Gaps de Segurança e Confiabilidade Pré-Lançamento (verificados no código em `1b953d7`)

O documento atual declara [seguranca_privacidade.md](../seguranca_privacidade.md) como "100% concluído". A inspeção do código encontrou estas lacunas:

1. **Proxy MAL de produção aberto (`functions/api/mal-proxy.ts`)**: Diferente da Edge Function do Supabase (`supabase/functions/mal-proxy/index.ts`), responde com `Access-Control-Allow-Origin: *` (linhas 173 e 185), não valida `Origin`/`Referer`/`Sec-Fetch-Site`, não define `AbortSignal.timeout` no `fetch()` (linha 138), expõe `"MAL_CLIENT_ID não configurado na Cloudflare."` no erro 500 (linha 214) e limita taxa apenas com um `Map` em memória por isolate (linha 13). Permite abuso externo da cota do `MAL_CLIENT_ID`.
2. **Proxy de tradução abusável (`functions/api/translate.ts`)**: Consome cota de **Cloudflare Workers AI** (custo direto). Problemas:
   * `isAllowedOrigin()` (linhas 46–59) aceita **qualquer** `*.pages.dev` (qualquer pessoa publica um site nesse domínio) e mantém `localhost`/`127.0.0.1` em produção.
   * `if (!originStr) return true` (linha 47): requisições sem `Origin`, `Referer` e `Sec-Fetch-Site` (ex.: `curl`, scripts) passam.
   * Rate limit também em `Map` em memória por isolate (linha 22).
   * Origem de fallback fixa em `https://animatch-app.pages.dev` (linha 63) — quebra no domínio próprio.
3. **CSP duplicada com wildcard (`index.html:7-8` × `public/_headers:2`)**: Ambas terminam `img-src` com `https:`, o que anula a allowlist de imagens. `index.html` mantém `localhost`/`127.0.0.1` (HTTP e WebSocket) na meta tag de produção. Duas CSPs ativas são aplicadas em conjunto (interseção), então qualquer divergência bloqueia recursos de forma silenciosa.
4. **Exclusão de conta ignora falha da nuvem (LGPD)**:
   * `src/auth/AuthContext.jsx:89-96`: `deleteAccount()` limpa dados locais, faz logout e zera o usuário mesmo quando `apiDeleteOwnAccount()` retorna `error`.
   * `src/components/SettingsPage.jsx:300-315`: `handleConfirmDeleteAccount()` chama `onLogout()` sem checar o retorno; o ramo `else` repete o mesmo defeito.
   * Resultado: em falha de rede/RPC, o usuário é desconectado acreditando que a conta foi apagada.
5. **Service Worker serve versões antigas (`public/sw.js`)**:
   * `CACHE_NAME = 'animatch-v1'` fixo (linha 1). A limpeza de caches antigos no `activate` já existe (linhas 16–24), mas **nunca dispara** porque o nome nunca muda.
   * Estratégia cache-first para **todo** GET same-origin (linhas 36–58): inclui `index.html` (risco de tela branca após deploy, pois o HTML antigo aponta para chunks removidos) e as respostas de `GET /api/mal-proxy` (o usuário vê primeiro a lista MAL desatualizada).
6. **Origem padrão obsoleta no Supabase (`supabase/functions/_shared/cors.ts:9`)**: `DEFAULT_ALLOWED_ORIGIN = 'https://wagnergsantos.github.io'` (legado GitHub Pages).
7. **URLs de produção fixas no código**: `animatch-app.pages.dev` aparece em `index.html:12,16` (`canonical`, `og:url`), `functions/api/translate.ts:51,63`, `vite.config.js:38,42` (proxy de dev), `public/sitemap.xml`, `public/robots.txt` e páginas estáticas de `public/`. Não existe variável de ambiente central para a URL do site.

Verificado e **sem problema**: `supabase/functions/.env` está no `.gitignore` e não é versionado; não há `dangerouslySetInnerHTML` em `src/`.

**Fora de segurança (bug de texto, prioridade baixa):** `src/lib/synopsisSanitizer.js:46-51` decodifica `&lt;`/`&gt;` antes de remover tags com regex, apagando trechos legítimos como `<3`. Não gera XSS (React renderiza como texto). Registrado como `[IDEIA]` no backlog, fora das sprints.

### 2. Erros de Dependência e Lacunas no Roadmap Atual

* **Onda 1 subespecificada**: Apenas `1.5 (TH F1+F3)` tem spec pronta ([roadmap-theme-selector.md](../../specs/theme-selector.md)). `1.1 (CF5)` perdeu a seção original (§6) ao arquivar [roadmap_v2.md](../roadmap_v2.md). `1.2 (SE 4.3)`, `1.3 (C2)` e `1.4 (C8)` têm 1–2 linhas sem critério de aceite.
* **C2 (Export XML MAL) fora de ordem**: O importador do MAL exige `<series_animedb_id>` válido. Sem o `anime-map` (MAP P2), listas Kitsu/AniList sem `idMal` geram XML incompleto ou exigem fallback descartável.
* **Onda 0 incompleta**: `0.1–0.4` concluídos; `0.5 (PF A0)` segue aberto.
* **TMDB ainda listado como condicional**: Contraria a decisão de preservar AdSense (licença TMDB é não comercial).
* **Sem cartão social**: `index.html:19,25` usa `og:image`/`twitter:image` = `/favicon.svg` (relativo e SVG, ignorado por Discord, X, WhatsApp e Reddit) e `twitter:card="summary"`.
* **Sem medição**: O foco é engajamento, mas o app não tem analytics nem métrica de sucesso definida. `AD6` depende de analytics que não existem.

### 3. Por que comprar o domínio antes do lançamento

Navegadores isolam `localStorage`, IndexedDB e Service Worker por origem. Migrar de `animatch-app.pages.dev` para o domínio próprio **depois** do lançamento faria:
* visitantes sem conta perderem tema, cache de listas e histórico de busca;
* usuários logados precisarem entrar de novo (a nuvem restaura listas e configurações);
* PWAs instalados continuarem apontando para a origem antiga.

Além disso, a regra de **Rate Limiting do WAF** da Cloudflare só existe em zona com domínio próprio (não em `*.pages.dev`). Comprar antes garante que o lançamento já tenha proteção na borda para `/api/mal-proxy` e `/api/translate`. Por isso `CF5` entra no caminho crítico, com prazo até 21/12/2026.

### 4. Plano Reordenado em 3 Trilhas

#### Trilha A — Código Pré-Lançamento

**Sprint 0 — Segurança e Fechamento (08/12 – 12/12)**

| # | Item | Critério de aceite |
|---|---|---|
| 0.1 | **S5-a `mal-proxy.ts`**: allowlist de origens via env `ALLOWED_ORIGINS` (`context.env`), rejeitar requisição sem `Origin`/`Referer` quando `Sec-Fetch-Site` também estiver ausente, `AbortSignal.timeout(10_000)`, erro 500 genérico, `Vary: Origin` | Teste vitest cobre origem permitida, origem negada, requisição sem cabeçalhos e timeout |
| 0.2 | **S5-b `translate.ts`**: mesma allowlist via env (remover `endsWith('.pages.dev')`, `localhost` e `127.0.0.1` em produção; liberar só em dev), rejeitar requisição sem cabeçalhos de origem, fallback de origem lido do env | Mesmos casos de teste do 0.1 |
| 0.3 | **S5-c CSP única**: remover a meta CSP de `index.html` e manter `public/_headers` como fonte única; remover `https:` de `img-src` após auditar origens reais de imagem (AniList, Kitsu, MAL/Jikan, logos de streaming) | Nenhuma imagem quebrada em `login`, `dashboard`, `settings`, `statistics` e no Drawer; console sem violação de CSP |
| 0.4 | **S5-d Exclusão de conta**: `deleteAccount()` só limpa dados/desloga se `res.error` for nulo; `SettingsPage` (ambos os ramos) mostra erro traduzido e mantém a sessão em caso de falha | Teste cobre sucesso e falha do RPC; chave i18n nova em pt-BR/en/ja |
| 0.5 | **S5-e Service Worker**: `CACHE_NAME` versionado no build (ex.: hash/versão injetada pelo Vite); navegação (`index.html`) em **network-first** com fallback ao cache; `/assets/*` (com hash) em cache-first; `/api/*` **fora** do SW | Após novo deploy, recarregar carrega HTML novo; resposta de `/api/mal-proxy` nunca vem do cache do SW |
| 0.6 | **S5-f `cors.ts`**: trocar `DEFAULT_ALLOWED_ORIGIN` pela origem de produção (via env) | Origem desconhecida recebe a origem de produção, não `github.io` |
| 0.7 | **S5-g URL do site centralizada**: `VITE_SITE_URL` para o front (Vite substitui `%VITE_SITE_URL%` em `index.html`) e env equivalente nas Functions/Supabase; script de build gera `sitemap.xml` e `robots.txt` a partir dela; atualizar links fixos das páginas estáticas de `public/` | Busca por `animatch-app.pages.dev` no código-fonte retorna só o fallback de dev em `vite.config.js` e `synopsisTranslator.js` |
| 0.8 | **PF A0**: medição baseline (~1h) em [roadmap_performance.md](../../specs/performance.md); decidir G1/G2 | G1 e G2 marcados como aprovado ou descartado |
| 0.9 | **Saneamento documental**: aplicar §6 (governança), marcar MAP P3–P4 como `❌ Descartado`, criar `docs/backlog_ideias.md` e issues `label: idea` | Nenhum item pendente com descrição só em `docs/archive/` |

**Sprint 1 — Primeira Impressão, UX, A11y e Analytics (13/12 – 21/12)**

| # | Item | Critério de aceite |
|---|---|---|
| 1.1 | **TH F1 + F3** ([spec](../../specs/theme-selector.md)): fonte única `settings.theme`, migração de legados, `public/theme-init.js`, teste WCAG 2.2 AA no CI | Critérios "Pronto quando" das Fases 1 e 3 da spec |
| 1.2 | **Cartão social**: `public/og-image.png` (1200×630), `twitter:card="summary_large_image"`, `og:image`/`twitter:image` absolutos via `%VITE_SITE_URL%` | Prévia correta no validador de cartões do X/LinkedIn e no Discord |
| 1.3 | **Cloudflare Web Analytics** (detalhes em §5) | Painel mostra visitas do ambiente de produção; CSP sem violação; política de privacidade atualizada |
| 1.4 | **SE 2.3 — fator dominante semântico** (promovido a spec aqui): `scoreRecommendations()` passa a expor `dominantFactor ∈ {taste, community, anchor, discovery}`; o Drawer mostra 1 linha traduzida explicando o fator | Teste unitário para os 4 fatores; i18n nos 3 idiomas |
| 1.5 | **SE 4.3 — histórico de busca** (promovido a spec aqui): busca por título do Dashboard; grava o termo ao confirmar busca (Enter ou seleção de resultado), não a cada tecla; máximo 10 termos únicos, mais recente primeiro; sugestões ao focar o campo, com botão de remover item e "limpar histórico"; armazenado em IndexedDB e incluído em `clearAllLocalData()` | Testes de gravação, deduplicação, limite e limpeza LGPD; navegação por teclado no menu de sugestões |
| 1.6 | **Auditoria visual/a11y**: Lighthouse + axe nas telas principais (desktop e mobile) | Zero violação crítica de axe; Lighthouse a11y ≥ 95 |

**Sprint 2 — Engajamento para o Lançamento (22/12/2026 – 02/01/2027)**

| # | Item | Critério de aceite |
|---|---|---|
| 2A-1 | **TH F4 + 5.1** ([spec](../../specs/theme-selector.md)): `ThemePicker` em Configurações e na `LoginScreen` + tema `abyss-dark` | Critério "Pronto quando" da Fase 4 da spec |
| 2A-2 | **Onboarding/demo para visitante** — `[IDEIA]` até ter spec. Pré-requisito: escrever spec curta (problema, fluxo, telas afetadas, critério de aceite) **antes de 22/12**; sem spec até lá, o item sai da Sprint 2 | Spec aprovada; critério definido nela |

**Sprint 3 — Go-Live (03/01 – 07/01/2027)**
* `npm run lint`, `npm run test`, `npm run check:i18n`, `npm run build`.
* Smoke test no domínio próprio: login, carregamento de listas (AniList, Kitsu, MAL), tradução de sinopse, troca de tema, exclusão de conta em conta de teste.
* Confirmar regras de Rate Limiting ativas (teste com rajada de requisições → HTTP 429).
* Revisar `robots.txt`, `sitemap.xml`, `sobre.html`, `termos.html` e `privacidade.html`.

#### Trilha B — Infra e Dependências Externas (em paralelo à Trilha A)

**B1 — CF5 Domínio próprio (caminho crítico, até 21/12/2026)**
1. Comprar domínio internacional sem `.br` no Cloudflare Registrar.
2. Adicionar custom domain no projeto Cloudflare Pages.
3. Redirecionar `animatch-app.pages.dev` → domínio próprio (a verificar na documentação da Cloudflare: o `_redirects` do Pages não faz redirect por domínio; o caminho documentado é **Bulk Redirects**).
4. Criar **regras de Rate Limiting no WAF** (plano gratuito) para `/api/mal-proxy*` e `/api/translate*` (ex.: 30 req/min por IP → HTTP 429).
5. Definir `VITE_SITE_URL` e `ALLOWED_ORIGINS` (Pages e Supabase) com o domínio novo.
6. Atualizar `Site URL` e `Redirect URLs` no Supabase Auth.
7. Ativar Cloudflare Web Analytics para o domínio (ver §5).
8. Validar instalação do PWA e escopo do `manifest.json` no domínio novo.

**B2 — C8 Login Discord/Twitch**: após B1 (callbacks OAuth já no domínio final). Exige incluir CDNs de avatar (ex.: Discord, Twitch) no `img-src` da CSP e atualizar a política de privacidade.

**B3 — AD3 → AD4 → AD5 (AdSense)**: após B1 + tráfego inicial medido pelo analytics.

#### Trilha C — Pós-Lançamento (orientada por dados)
`MAP P1+P2` (primeiro item pós-lançamento) → `C2` (Export XML MAL, com `idMal` resolvido) → `C4` (👍/👎 + undo) → `C3` (Watch Queue) → `C5`/`C6` → condicionais (`PF A3`/Worker se G1/G2, `MAP P5 Simkl`, `B3/#21`, `TH F2+F5`, `AD6`, monitoramento de erros em produção se o volume de reports justificar).

### 5. Analytics — Cloudflare Web Analytics (Sprint 1, item 1.3)

**Por que esta opção:** gratuita, sem cookies e sem coleta de dados pessoais identificáveis, então não exige banner de consentimento (CMP) — diferente do AdSense (AD3).

**Implementação:**
* Ativar no painel da Cloudflare (Web Analytics) para o projeto Pages / domínio.
* A ativação automática injeta `https://static.cloudflareinsights.com/beacon.min.js` e envia dados para `https://cloudflareinsights.com/cdn-cgi/rum`. A CSP atual (`script-src 'self'`) **bloqueia** esse script. Ajustar `public/_headers`:
  * `script-src 'self' https://static.cloudflareinsights.com`
  * `connect-src ... https://cloudflareinsights.com`
* Atualizar `public/privacidade.html` (e versões traduzidas, se houver) informando o uso de analytics sem cookies.

**O que mede e o que não mede:**
* Mede: visitas, páginas vistas, origem do tráfego (referrer), país, dispositivo e Core Web Vitals (LCP, INP, CLS) de usuários reais.
* **Não mede eventos personalizados.** Como o app troca de tela pelo estado `screen` (sem mudar a URL), o painel não diferencia `login`, `dashboard`, `settings` e `statistics`. Se for preciso medir funil (ex.: quantos visitantes chegam ao dashboard), avaliar pós-lançamento atualizar a URL com `history.pushState` por tela ou adotar uma ferramenta com eventos.

**Métricas de sucesso do lançamento (primeiros 30 dias após go-live):**
* Visitas únicas por semana e principais referrers (onde divulgar mais).
* Taxa de retorno (visitantes que voltam na semana seguinte), aproximada pelo painel.
* Core Web Vitals no percentil 75 dentro de "bom" (LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1).
* Contas criadas no Supabase Auth (contagem direta no painel do Supabase).

### 6. Modelo de Governança Documental

1. **`docs/archive/` é imutável**: só histórico de itens 100% concluídos ou descartados. Nenhum item pendente pode ter sua única descrição em `archive/`.
2. **Fonte de verdade por tipo:**
   * **Plano e ordem**: [roadmap_ordem_execucao.md](../../roadmap_ordem_execucao.md) (após aplicar esta RFC).
   * **`[SPEC PRONTA]`**: documento ativo com arquitetura, arquivos afetados e critério de aceite (`roadmap-theme-selector.md`, `spec-anime-map-ponte.md`, `roadmap_performance.md`, `roadmap_monetizacao_adsense.md`). Itens promovidos dentro desta RFC (1.4, 1.5) contam como spec pronta pelo critério de aceite descrito na tabela.
   * **`[IDEIA]`**: GitHub Issue com `label: idea` e 4 campos (*Problema, Dependências, Esforço, Gatilho*). **A issue é a fonte primária.**
   * **`docs/backlog_ideias.md`**: espelho de leitura rápida, **gerado** a partir de `gh issue list --label idea` (script em `scripts/`), nunca editado à mão. Evita que issue e arquivo divirjam.
3. **Regra de promoção**: nenhuma `[IDEIA]` entra em sprint sem critério de aceite escrito.

## Goals vs. Non-Goals

* **In-Scope Goals:**
  * Corrigir os 7 gaps de segurança/confiabilidade da §1 (`S5-a` a `S5-g`).
  * Comprar e configurar o domínio próprio antes do go-live, com Rate Limiting no WAF.
  * Ativar Cloudflare Web Analytics na Sprint 1 e definir métricas de sucesso.
  * Encerrar a Onda 0 executando `PF A0`.
  * Reestruturar [roadmap_ordem_execucao.md](../../roadmap_ordem_execucao.md) nas 3 trilhas.
  * Descartar `MAP P3–P4 (TMDB)` em todos os docs ativos.
  * Entregar primeira impressão/UX: zero flash + WCAG no CI, cartão social, `SE 2.3`, `SE 4.3`, seletor de temas.
* **Out-of-Scope Non-Goals:**
  * Tokenização das ~600 cores fixas e paletas não azuladas (`TH F2+F5`).
  * `C2` antes do `MAP P2`.
  * Features de retenção sem spec (`C3`–`C7`, `B3`, `MAP P5`) antes de dados reais de uso.
  * AdSense (`AD3–AD5`) e OAuth Discord/Twitch (`C8`) antes do lançamento.
  * Analytics com eventos personalizados ou funil por tela.
  * Monitoramento de erros em produção (Sentry/OpenTelemetry) antes do lançamento.
  * Correção do sanitizador de sinopse (`<3`) — fica no backlog de ideias.

## Alternatives Weighed

* **Executar a Onda 1 original como está**: Rejeitado — 4 de 5 itens sem spec, `CF5` acoplado a código, `C2` com retrabalho certo e gaps de segurança ignorados.
* **Manter TMDB (`MAP P3–P4`) como condicional**: Rejeitado pelo autor — conflita com monetização futura via AdSense.
* **Reescrever todos os roadmaps antes de codar**: Rejeitado por risco de paralisia — só o mestre, o descarte do TMDB e a casa das ideias são saneados agora.
* **`MAP P1+P2` na Sprint 2 (Opção 2B)**: Rejeitado pelo autor — ~2 semanas de infraestrutura pouco visível no lançamento; vira primeiro item pós-lançamento.
* **Lançar em `pages.dev` e migrar o domínio depois**: Rejeitado pelo autor — a troca de origem apaga dados locais de visitantes, exige novo login e deixa PWAs na origem antiga; além disso, o lançamento sairia sem Rate Limiting no WAF.
* **Manter duas CSPs com teste de paridade**: Rejeitado em favor de CSP única em `public/_headers` — elimina a duplicação em vez de vigiá-la; o servidor de dev do Vite não precisa da meta tag.
* **Desativar o cache de navegação no Service Worker**: Rejeitado em favor de network-first na navegação + `CACHE_NAME` versionado — corrige a tela branca e mantém PWA e fallback offline.
* **Analytics com cookies (ex.: Google Analytics)**: Rejeitado para o lançamento — exigiria CMP/consentimento antes do AdSense; Cloudflare Web Analytics cobre as métricas iniciais sem cookies.
* **Editar `docs/backlog_ideias.md` à mão junto com as issues**: Rejeitado — duas fontes editáveis divergem; o arquivo passa a ser gerado das issues.

## Key Decisions & Staging for Next Steps

* **Foco dos 30 dias**: lançamento + engajamento + segurança pré-lançamento (`S5`).
* **Monetização × TMDB**: monetização futura preservada → `MAP P3–P4` descartado.
* **Domínio**: comprado **antes** do lançamento (prazo 21/12/2026); `CF5` sai da trilha "opcional" e entra no caminho crítico do go-live.
* **Rate limiting**: CORS/origem/timeout no código na Sprint 0 + regras de Rate Limiting no WAF para `/api/mal-proxy*` e `/api/translate*` ao ativar o domínio.
* **Analytics**: Cloudflare Web Analytics na Sprint 1, com CSP e política de privacidade ajustadas.
* **Sprint 2**: Opção 2A (seletor de temas + `abyss-dark`); onboarding/demo depende de spec até 22/12.
* **Service Worker**: `CACHE_NAME` versionado, network-first na navegação, `/api/*` fora do SW.
* **CSP**: fonte única em `public/_headers`.
* **Governança**: GitHub Issues (`label: idea`) como fonte primária; `docs/backlog_ideias.md` gerado por script.

**Próximo passo:** aplicar esta RFC em [roadmap_ordem_execucao.md](../../roadmap_ordem_execucao.md) e abrir as issues da Sprint 0 (`gh issue create`), ou detalhar com `/egm:egm-draft docs/designs/reestruturacao-roadmap-pre-lancamento.md`.

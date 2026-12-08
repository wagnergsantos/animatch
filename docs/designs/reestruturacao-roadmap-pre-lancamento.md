# Reestruturação do Roadmap de Execução e Governança Documental (Pré-Lançamento Animatch)

* **Author:** wagnergsantos
* **Date:** 2026-12-07

## Overview

Reestruturar [roadmap_ordem_execucao.md](../roadmap_ordem_execucao.md) e a organização dos documentos pendentes em `docs/` para um plano factível de **pré-lançamento em 30 dias**. O Animatch já está estável para uso, mas ainda não foi lançado oficialmente. O plano revisado prioriza três pilares — **segurança pré-lançamento**, **melhorias de layout/UX** e **funcionalidades de engajamento** — desacoplando dependências financeiras/externas (domínio próprio internacional, OAuth de terceiros, AdSense) para não travar entregas de código, e eliminando o acúmulo de itens ativos perdidos sem especificação em `docs/archive/`.

## Analysis

### 1. Gaps Reais de Segurança Pré-Lançamento (achados no código)

O documento atual declara [seguranca_privacidade.md](../archive/seguranca_privacidade.md) como "100% concluído". A inspeção do código revelou seis lacunas concretas que precisam ser corrigidas antes de abrir o app ao público:

1. **Proxy MAL de produção aberto (`functions/api/mal-proxy.ts`)**: Diferente da Edge Function do Supabase (`supabase/functions/mal-proxy/index.ts`), o proxy do Cloudflare Pages responde com `Access-Control-Allow-Origin: *` (linhas 173 e 185), não valida `Origin`/`Referer`, não exige credencial, não define `AbortSignal.timeout` no `fetch()` (linha 138), expõe `"MAL_CLIENT_ID não configurado na Cloudflare."` no erro 500 (linha 214) e faz rate limiting apenas em um `Map` em memória por isolate (linha 13). Isso permite abuso externo da cota do `MAL_CLIENT_ID`.
2. **CSP duplicada com drift e wildcard perigoso (`index.html` × `public/_headers`)**: Ambas as CSPs incluem `img-src ... https:` no final da diretiva, anulando a allowlist explícita de domínios de imagem. Além disso, `index.html:8` mantém `localhost` e `127.0.0.1` (HTTP e WebSocket) na meta tag de produção, sem teste automatizado de paridade entre os dois arquivos.
3. **Falha silenciosa na exclusão de conta LGPD (`src/auth/AuthContext.jsx:89-96`)**: `deleteAccount()` limpa dados locais, faz logout e zera o estado de usuário mesmo quando `apiDeleteOwnAccount()` retorna `error`. Em falha de rede ou RPC, o usuário é desconectado acreditando que a conta foi removida da nuvem.
4. **Service Worker com risco de tela branca em deploy (`public/sw.js:26-58`)**: Usa `CACHE_NAME = 'animatch-v1'` fixo com estratégia cache-first para rotas same-origin (`index.html` e futuro `/data/anime-map.json`). Após um novo deploy, usuários recorrentes podem carregar um `index.html` antigo apontando para chunks com hash removidos.
5. **Origem padrão obsoleta no Supabase (`supabase/functions/_shared/cors.ts:9`)**: `DEFAULT_ALLOWED_ORIGIN` ainda aponta para `https://wagnergsantos.github.io`.
6. **Sanitizador de sinopse (`src/lib/synopsisSanitizer.js:46-51`)**: Decodifica `&lt;`/`&gt;` antes de remover tags com regex. Seguro contra XSS enquanto renderizado como texto React (sem `dangerouslySetInnerHTML`), mas corrompe sinopses legítimas com `<3` ou comparações matemáticas.

### 2. Erros de Dependência e Lacunas no Roadmap Atual

* **Onda 1 subespecificada**: Apenas `1.5 (TH F1+F3)` possui especificação pronta ([roadmap-theme-selector.md](../roadmap-theme-selector.md)). `1.1 (CF5)` perdeu sua seção original (§6) ao arquivar [roadmap_v2.md](../archive/roadmap_v2.md). `1.2 (SE 4.3)`, `1.3 (C2)` e `1.4 (C8)` têm descrições de 1–2 linhas sem critérios de aceite.
* **C2 (Export XML MAL) fora de ordem**: O importador XML do MAL exige `<series_animedb_id>` válido. Implementar C2 na Onda 1 antes do `anime-map` (Onda 2) produz XML inválido/incompleto para usuários de Kitsu/AniList ou exige um fallback descartável.
* **CF5 travando código**: Colocar a compra do domínio internacional como item `1.1` acopla entregas de código a uma restrição financeira externa.
* **Onda 0 incompleta**: Itens `0.1–0.4` estão concluídos, mas `0.5 (PF A0)` (medições baseline de performance para decidir Gates G1/G2) permanece aberto.
* **TMDB ainda listado como condicional**: Contraria a decisão fechada de manter a porta aberta para AdSense (licença TMDB é não comercial).
* **Gap de lançamento em redes sociais (`index.html:19,25`)**: `og:image` e `twitter:image` apontam para `/favicon.svg` (URL relativa e formato SVG, ignorados por Discord, X/Twitter, WhatsApp e Reddit). Links compartilhados no lançamento saem sem cartão visual.

### 3. Proposta de Reordenação — 3 Trilhas Desacopladas (30 Dias)

#### Trilha A — Código Pré-Lançamento (zero bloqueio financeiro)
* **Sprint 0 — Fechamento e Segurança Pré-Lançamento (Dias 1–5)**
  * **S5 (Hardening)**: Corrigir `functions/api/mal-proxy.ts` (allowlist CORS, checagem `Origin`/`Sec-Fetch-Site`, timeout 10s, erro 500 genérico, mantendo rate-limit em memória como defesa básica enquanto estiver em `pages.dev`), remover `https:` wildcard e `localhost` da CSP de produção + teste vitest de paridade (`index.html` × `public/_headers`), corrigir tratamento de erro em `deleteAccount()`, trocar `public/sw.js` para `network-first` em navegação (`index.html`) e `/data/*` com limpeza de caches antigos no `activate` (mantendo `cache-first` apenas em `/assets/*` com hash), atualizar `cors.ts`.
  * **PF A0 (Onda 0.5)**: Rodar medição baseline (~1h) em [roadmap_performance.md](../roadmap_performance.md) e encerrar formalmente a decisão binária de G1/G2.
  * **Saneamento documental**: Aplicar a nova governança (`docs/backlog_ideias.md` + GitHub Issues `label: idea`) e marcar MAP P3–P4 (TMDB) como `❌ Descartado`.
* **Sprint 1 — Primeira Impressão, UX e Acessibilidade (Dias 6–14)**
  * **TH F1 + F3**: Fonte única `settings.theme`, migração de valores legados, `public/theme-init.js` (elimina flash no tema claro) e teste WCAG 2.2 AA no CI.
  * **Card Social de Lançamento**: Criar `public/og-image.png` (`1200x630`), `twitter:card="summary_large_image"` e URLs absolutas via `VITE_SITE_URL`.
  * **Quick Wins de UX**: `SE 4.3` (histórico de busca recente, especificando input, gatilho de gravação e limpeza LGPD) e `SE 2.3` (fator dominante semântico na explicabilidade do Drawer).
  * **Auditoria visual/a11y**: Lighthouse + axe nas telas principais (desktop e mobile).
* **Sprint 2 — Entrega de Engajamento para Lançamento (Dias 15–26)**
  * **Opção 2A (selecionada)**: `TH F4 + 5.1` (`ThemePicker` em Configurações e `LoginScreen` + tema `abyss-dark` OLED, spec já pronta) + polimento de onboarding/demo para visitante testar sem conta.
* **Sprint 3 — Go-Live e Smoke Test (Dias 27–30)**
  * Rodar `npm run lint`, `npm run test`, `npm run check:i18n`, `npm run build`, smoke test em produção e revisão de `robots.txt`, `sitemap.xml` e páginas legais.

#### Trilha B — Infra e Dependências Externas (Paralela e Não-Bloqueante)
* **B1 — CF5 (Domínio internacional sem `.br`)**: Checklist restaurado — compra Cloudflare Registrar → custom domain + redirect 301 de `animatch-app.pages.dev` → ativar **Cloudflare WAF Rate Limiting Rule** (tier gratuito) na rota `/api/mal-proxy*` → atualizar `VITE_SITE_URL` (`canonical`, `og:url`, `og:image`, `sitemap.xml`, `robots.txt`) → atualizar `ALLOWED_ORIGINS` (Cloudflare e Supabase) → atualizar `Site URL`/`Redirect URLs` no Supabase Auth → validar PWA.
* **B2 — C8 (Login Discord/Twitch)**: Executar apenas após `CF5` (evita reconfigurar callbacks OAuth).
* **B3 — AD3 → AD4 → AD5 (AdSense)**: Executar apenas após `CF5` + tráfego inicial.

#### Trilha C — Pós-Lançamento (Orientada a Demanda Real)
* `MAP P1+P2` (primeiro item pós-lançamento) → `C2` (Export XML MAL, já com `idMal` resolvido) → `C4` (👍/👎 + undo) → `C3` (Watch Queue) → `C5`/`C6` → condicionais (`PF A3`/Worker se G1/G2, `MAP P5 Simkl`, `B3/#21`, `TH F2+F5`, `AD6`).

### 4. Contradições Inventivas e Ideal Final Result

* **Velocidade de lançamento (30 dias) × Profundidade de engenharia (`MAP P1+P2`)**: Separar o valor visível no Dia 1 (segurança S5, zero flash, OG card, `abyss-dark`) da infraestrutura invisível de dados (`MAP`). O `MAP Patch 1` pode rodar como GitHub Action silenciosa coletando dados de cobertura/conflito antes de acoplar o `Patch 2` no cliente. *Trade-off:* multi-conta no soft-launch continua usando a deduplicação atual até `MAP P2`.
* **Incerteza financeira do domínio (`CF5`) × Dependências de URL (`C8`, `AD`, SEO)**: Parametrizar URLs canônicas/OG/CORS via `VITE_SITE_URL` e `ALLOWED_ORIGINS` ("lançamento agnóstico de domínio"). Se o domínio não for comprado a tempo, o app lança em `animatch-app.pages.dev` e migra com 1 alteração de env + redirect 301 sem retrabalho de código. *Trade-off:* AdSense e `C8` seguem aguardando o domínio próprio.
* **Rastreabilidade documental × Custo de manutenção (dev solo)**: Mover ideias de 1 linha (`C2–C8`, `B3`) para GitHub Issues com label `idea` (e manter resumo leve em `docs/backlog_ideias.md`) e converter invariantes críticos em testes de CI (paridade CSP, contraste WCAG). *Trade-off:* exige disciplina no uso de labels/templates.
* **Ideal Final Result**: Em 30 dias, o Animatch vai ao ar publicamente sem brechas críticas de segurança, com boa primeira impressão (sem flash de tema, cartão OG válido, SW sem tela branca em deploy), pronto para receber o domínio próprio sem retrabalho e com documentação enxuta onde nenhum item ativo reside em `docs/archive/`.

### 5. Modelo de Governança Documental

1. **`docs/archive/` é imutável**: Contém apenas histórico de itens 100% concluídos ou descartados. Nenhum item pendente pode ter sua única descrição em `archive/`.
2. **Separação por maturidade**:
   * `[SPEC PRONTA]`: Documento ativo com arquitetura, arquivos afetados e critérios de aceite (`roadmap-theme-selector.md`, `spec-anime-map-ponte.md`, `roadmap_performance.md`, `roadmap_monetizacao_adsense.md`).
   * `[IDEIA]`: Itens sem especificação (`C2–C8`, `B3`, `SE 4.3` até detalhar). Mantidos como GitHub Issues (`label: idea`) com 4 campos (*Problema, Dependências, Esforço, Gatilho*) e resumidos em `docs/backlog_ideias.md`, referenciados no documento mestre apenas como ponteiro.
3. **Regra de promoção**: Nenhuma `[IDEIA]` entra na Sprint ativa sem critérios de aceite definidos.

## Goals vs. Non-Goals

* **In-Scope Goals:**
  * Corrigir os 6 gaps reais de segurança e confiabilidade pré-lançamento (`S5`).
  * Encerrar formalmente a Onda 0 executando `PF A0`.
  * Reestruturar [roadmap_ordem_execucao.md](../roadmap_ordem_execucao.md) em 3 trilhas (Pré-Lançamento 30 dias, Infra Paralela, Pós-Lançamento).
  * Descartar oficialmente `MAP P3–P4 (TMDB)` em todos os docs ativos.
  * Restaurar o checklist técnico de `CF5` e estabelecer governança que separa `[SPEC PRONTA]` de `[IDEIA]` fora de `docs/archive/`.
  * Entregar melhorias de primeira impressão/UX (zero flash + WCAG CI, OG card PNG `1200x630`, quick wins de UX) dentro de 30 dias.
* **Out-of-Scope Non-Goals:**
  * Implementar tokenização das ~600 cores fixas e paletas não azuladas (`TH F2+F5`) antes do lançamento.
  * Implementar `C2` (Export XML MAL) antes do `anime-map` (`MAP P2`).
  * Construir features de retenção de médio prazo sem spec (`C3`, `C4`, `C5`, `C6`, `C7`, `B3`, `MAP P5 Simkl`) antes de validar uso real pós-lançamento.
  * Configurar AdSense (`AD3–AD5`) ou OAuth Discord/Twitch (`C8`) antes da aquisição do domínio próprio.

## Alternatives Weighed

* **Executar a Onda 1 original (`CF5`, `SE 4.3`, `C2`, `C8`, `TH F1+F3`) como está**: Rejeitado pelos Goldfishes e pelo autor — 4 de 5 itens carecem de spec executável, `CF5` bloqueia código por restrição financeira, `C2` gera retrabalho certo antes de `MAP P2` e o pacote ignora lacunas reais de segurança pré-lançamento.
* **Manter TMDB (`MAP P3–P4`) como condicional**: Rejeitado pelo autor — conflita com o objetivo de monetizar via AdSense no futuro; manter vivo gera ruído de planejamento.
* **Reescrever todos os roadmaps individuais antes de codar**: Rejeitado por risco de paralisia por planejamento — apenas o documento mestre, a marcação de descarte do TMDB e a casa das `[IDEIA]`s precisam ser saneados agora.
* **Priorizar `MAP P1+P2` na Sprint 2 (Opção 2B) em vez de `TH F4+5.1` (Opção 2A)**: Rejeitado pelo autor para a janela de pré-lançamento — `MAP P1+P2` consome ~2 semanas e entrega infraestrutura menos visível no Dia 1; fica como primeiro item pós-lançamento (Trilha C), desbloqueando `C2`.
* **Desativar totalmente o cache de navegação no `public/sw.js`**: Descartado em favor de `network-first` para HTML/JSON + `cache-first` apenas em `/assets/*` com hash — corrige o risco de tela branca em ~20 linhas preservando o PWA instalável e fallback offline.

## Key Decisions & Staging for Next Steps

Todas as decisões de ideação fechadas:
* **Foco dos próximos 30 dias**: Lançamento + engajamento + segurança pré-lançamento (`S5`).
* **Monetização × TMDB**: Monetização futura preservada → `MAP P3–P4 (TMDB)` descartado definitivamente.
* **Sprint 2 (Dias 15–26)**: **Opção 2A** (`TH F4+5.1` seletor de temas + `abyss-dark` OLED + polimento de onboarding/demo). `MAP P1+P2` entra como primeiro item da Trilha C (pós-lançamento).
* **Lançamento agnóstico de domínio**: Se `CF5` não estiver comprado até o Dia 20, lançar em `animatch-app.pages.dev` parametrizado via `VITE_SITE_URL` e aplicar redirect 301 quando o domínio internacional entrar.
* **Governança das `[IDEIA]`s (`C2–C8`, `B3`)**: **GitHub Issues** (`label: idea`) como fonte primária + **`docs/backlog_ideias.md`** leve no repositório para consulta rápida offline (nenhum item ativo permanece em `docs/archive/`).
* **Rate-limit do `mal-proxy` em produção**: Restrição de CORS/`Origin`/`Sec-Fetch-Site` + timeout + erro genérico já na Sprint 0 (em `pages.dev`); ativação da **Cloudflare WAF Rate Limiting Rule** (tier gratuito) na rota `/api/mal-proxy*` acoplada ao checklist de `CF5` (WAF rules exigem zona com domínio próprio na Cloudflare).
* **Estratégia do `public/sw.js`**: **`network-first`** para navegação (`index.html`) e JSON dinâmico (`/data/*`), mantendo `cache-first` apenas em `/assets/*` com hash do Vite + limpeza de caches antigos no `activate` (elimina tela branca em deploy sem perder PWA instalável).

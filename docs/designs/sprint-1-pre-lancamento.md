# Plano de Execução — Sprint 1 Pré-Lançamento (AniMatch)

*   **Author:** wagnergsantos
*   **Status:** Approved
*   **Date:** 2026-12-10

--------------------------------------------------------------------------------

## Overview

Este documento especifica a execução da **Sprint 1 (13/12 – 21/12/2026)** do pré-lançamento do AniMatch (`docs/roadmap_ordem_execucao.md`), rodando em paralelo ao Marco B1 (compra e ativação do domínio próprio + WAF). O objetivo é encerrar pendências de confiabilidade em produção, habilitar telemetria sem cookies, entregar histórico de busca no Dashboard e validar acessibilidade antes do congelamento para a Sprint 2.

O escopo consolidado cobre cinco frentes técnicas e uma de governança: correção da quebra de CSP nas páginas legais (`#47`), validação do cartão social já existente (`1.2`), ativação do Cloudflare Web Analytics com atualização de privacidade (`1.3`), histórico de busca recente em `localStorage` (`1.5 / SE 4.3`), auditoria visual e de acessibilidade com `agent-browser` e Lighthouse (`1.6`), além da sincronização dos roadmaps ativos.

## The Problem

Antes de liberar o tráfego de lançamento e iniciar o refactor de temas na Sprint 2, o produto apresenta cinco lacunas concretas:

1. **Seletor de idioma quebrado em produção nas páginas legais (`#47`):** a CSP definida em `public/_headers` (`script-src 'self' https://static.cloudflareinsights.com`) bloqueia o `<script>` inline de `public/privacidade.html`, `public/termos.html` e `public/sobre.html`. Visitantes em inglês ou japonês não conseguem alternar o idioma, o console registra violação de CSP e as páginas ainda usam a chave obsoleta `animatch_language` em vez de `animatch_lang` (usada pelo SPA). Além disso, `public/privacidade.html` é regerado no `prebuild` por `scripts/build-legal-pages.mjs`, o que sobrescreve edições manuais no HTML.
2. **Cartão social acima do teto do WhatsApp (`1.2`):** `index.html` e `public/og-image.png` já existem, mas o artefato foi verificado em `624.663 bytes (~610 KB)` — acima do limite de `300 KB` do WhatsApp — e ainda requer compressão, verificação de substituição de `%VITE_SITE_URL%` em `dist/index.html` e teste nos validadores externos.
3. **Ausência de medição de visitas e Core Web Vitals reais (`1.3`):** embora a CSP já permita `static.cloudflareinsights.com` e `cloudflareinsights.com`, o Cloudflare Web Analytics ainda não foi ativado no projeto Pages e a política de privacidade (`src/locales/legalContent.js`) não informa o uso de analytics sem cookies.
4. **Fricção na re-busca no Dashboard (`1.5 / SE 4.3`):** usuários que pesquisam títulos recorrentemente no filtro do Dashboard precisam redigitar os termos a cada sessão. A especificação original previa IndexedDB, o que exigiria migração de schema (`DB_VERSION: 1 → 2`) e risco de eviction no cache LRU para guardar menos de `4 KB` de dados.
5. **Falta de baseline formal de acessibilidade (`1.6`):** existem textos fixos fora de i18n (`"Ordem: "` em `FilterBar.jsx` e `"Carregando..."` em `App.jsx`), botões de idioma sem `aria-pressed` nas páginas legais e nenhuma auditoria consolidada de axe e Lighthouse nas 4 telas e 4 modais principais em desktop e mobile.

## Goals

*   **`#47` — Conformidade CSP e idioma unificado nas páginas legais:** zero tags `<script>` inline e zero handlers `on*=` em `public/privacidade.html`, `public/termos.html` e `public/sobre.html`; idioma sincronizado via `animatch_lang` (com fallback para `animatch_language`), `try/catch` e `aria-pressed`; contrato protegido por teste automatizado em Vitest.
*   **`1.2` — Cartão social verificado:** `public/og-image.jpg` (migrado de `og-image.png`) validado em `1200×630` e peso `< 300 KB`, `dist/index.html` sem literal `%VITE_SITE_URL%` e prévia confirmada nos validadores sociais (com revalidação pós-B1 registrada).
*   **`1.3` — Analytics sem cookies operacional:** Cloudflare Web Analytics ativado via integração automática do Cloudflare Pages, exibindo visitas reais no painel com zero violação de CSP e divulgação atualizada nos três idiomas (`pt-BR`, `en`, `ja`) em `src/locales/legalContent.js` e `public/privacidade.html`.
*   **`1.5 (SE 4.3)` — Histórico de busca recente no Dashboard:** até 10 termos únicos (case-insensitive, `trim`, máximo de 100 caracteres, mais recente primeiro) persistidos em `localStorage` (`STORAGE_KEYS.SEARCH_HISTORY`), gravados no `Enter` e ao abrir `AnimeDetailDrawer` com busca ativa (`len >= 2`), limpos por `clearAllLocalData()` (LGPD), e dropdown acessível (remoção individual, limpar histórico, teclado e i18n `pt-BR`/`en`/`ja`).
*   **`1.6` — Auditoria visual e a11y aprovada:** zero violação crítica de axe nas 4 telas (`login`, `dashboard`, `settings`, `statistics`) e 4 modais (`AnimeDetailDrawer`, `AuthModal`, `LegalModal`, `WrappedModal`) em desktop e mobile via `agent-browser`, Lighthouse a11y `≥ 95` via `npx lighthouse` contra `vite preview`, e correção dos literais fixos pré-existentes.
*   **Governança documental:** `docs/roadmap_ordem_execucao.md` e `docs/ROADMAP_SCORING_ENGINE.md` atualizados com o escopo real da Sprint 1 e o papel explícito do Playwright na camada E2E.

## Non-Goals

*   **`1.1 (TH F1+F3)` — Fundação de temas e teste de contraste CI:** adiado integralmente para a Sprint 2 (junto com `TH F4 + 5.1`), evitando estado intermediário descartável em `SettingsPage.jsx`. Na Sprint 2, `2A-2` (onboarding/demo) permanece como primeiro corte em caso de redução de capacidade.
*   **`1.4 (SE 2.3)` — `dominantFactor` em `scoreRecommendations()`:** descartado por redundância com as explicações já renderizadas em `AnimeDetailDrawer` (`Match %`, pesos dinâmicos, âncoras, gêneros e badges).
*   **Instalação de `@axe-core/playwright` ou binários do Playwright na Sprint 1:** os binários não estão instalados localmente; o Playwright permanece reservado para a camada **E2E** (`e2e/critical-flows.spec.js`, cobertura de `TH F4` na Sprint 2 e execução futura no GitHub Actions CI).
*   **Unificação de `public/termos.html` com `src/locales/legalContent.js`:** a divergência estrutural entre as 6 seções do HTML estático e as 9 seções do modal fica registrada como dívida separada fora da Sprint 1.
*   **Execução do Marco B1 (domínio próprio e WAF):** trilha paralela de infraestrutura, fora do escopo de código desta sprint.

## Critical User Journeys (CUJs)

### CUJ 1: Troca de idioma nas páginas legais sem violação de CSP (`#47`)

*   **Given**: Um usuário com idioma `en` ou `ja` salvo no SPA (`localStorage['animatch_lang']`), ou um visitante novo, acessando `/privacidade.html`, `/termos.html` ou `/sobre.html` em produção com CSP ativa (`script-src 'self' https://static.cloudflareinsights.com`, sem `'unsafe-inline'`).
*   **When**: A página carrega e o usuário alterna o idioma nos botões `PT-BR`, `EN` e `日本語`.
*   **Then**: A página abre já no idioma salvo no SPA, o clique alterna o conteúdo imediatamente, `aria-pressed` e `document.documentElement.lang` são atualizados, a preferência é gravada em `animatch_lang` sem falhar se o `localStorage` estiver bloqueado, e o console registra zero violações de CSP.

### CUJ 2: Reutilização e limpeza LGPD do histórico de busca (`1.5 / SE 4.3`)

*   **Given**: Um usuário no Dashboard com recomendações carregadas e histórico de busca vazio.
*   **When**: O usuário digita `"Frieren"` e pressiona `Enter` (ou digita `"Vivy"` e toca diretamente no card para abrir o `AnimeDetailDrawer`), depois limpa o campo e foca o input de busca novamente.
*   **Then**: O dropdown acessível exibe `["Vivy", "Frieren"]` (mais recente primeiro); o usuário pode navegar por `ArrowDown`/`ArrowUp`, selecionar um termo, remover um item individual, limpar todo o histórico ou fechar o menu com `Escape` sem apagar o texto digitado. Ao executar "Limpar dados locais" em Configurações (`clearAllLocalData()` dispara `handleLogout()` e desmonta o `Dashboard`), ao entrar novamente no Dashboard o histórico aparece vazio ao focar o input.

### CUJ 3: Telemetria sem cookies e transparência de privacidade (`1.3`)

*   **Given**: O app publicado no Cloudflare Pages com Cloudflare Web Analytics ativado automaticamente no projeto.
*   **When**: Um usuário acessa a aplicação e abre a Política de Privacidade tanto no `LegalModal` quanto em `/privacidade.html` (em `pt-BR`, `en` ou `ja`).
*   **Then**: O beacon do Cloudflare carrega sem erro de CSP, o painel do Cloudflare registra a visita e ambas as versões da Política de Privacidade exibem o mesmo texto atualizado informando a medição sem cookies e o armazenamento do histórico de busca local.

### CUJ 4: Compartilhamento social e validação de acessibilidade (`1.2` + `1.6`)

*   **Given**: Build de produção (`npm run build`) servido via `vite preview` e publicado no Cloudflare Pages.
*   **When**: O link é testado em validadores de cartão social e as 4 telas + 4 modais principais são auditados com `agent-browser` (axe + console CSP) e `npx lighthouse` em desktop e mobile.
*   **Then**: O cartão social renderiza a imagem `1200×630` (`< 300 KB`) com URL absoluta; o axe reporta zero violações críticas; o Lighthouse atinge acessibilidade `≥ 95`; e não há textos fixos fora de i18n nem violações de CSP.

## Technical Plan (Architecture)

A arquitetura da Sprint 1 organiza-se em quatro trilhas técnicas independentes, sem alteração de schema no Supabase nem migração de IndexedDB.

### 1. Páginas Legais CSP-Safe e Privacidade Unificada (`#47` + `1.3`)

`public/privacidade.html` é um artefato gerado no `prebuild` (`scripts/build-legal-pages.mjs` a partir de `src/locales/legalContent.js`), enquanto `public/termos.html` e `public/sobre.html` são arquivos estáticos mantidos manualmente. Para eliminar o bloqueio pela CSP (`script-src 'self'`) e manter `LegalModal.jsx` sincronizado com `/privacidade.html`:

*   **Script externo compartilhado (`public/legal-lang.js`):** extraído do bloco inline atual e carregado com `<script src="/legal-lang.js" defer></script>` nas 3 páginas legais.
    *   Resolução de idioma em ordem de precedência: `localStorage.getItem('animatch_lang')` → fallback legado `localStorage.getItem('animatch_language')` → `navigator.language` → `'pt-BR'`.
    *   Normalização bidirecional explícita: qualquer código `'pt*'` (`'pt-BR'`, `'pt'`) mapeia para `'pt'` no DOM legal (`data-lang="pt"` e `body.className = 'lang-pt'`), aplica `document.documentElement.lang` com o código canônico (`'pt-BR'`, `'en'`, `'ja'`) e persiste o código canônico do SPA (`'pt-BR'`, `'en'`, `'ja'`) em `animatch_lang` dentro de `try/catch` (tolerante a storage bloqueado).
    *   Acessibilidade: atualiza classe `.active` e `aria-pressed="true|false"` em cada botão `.lang-switch button`.
*   **Fonte única de privacidade (`src/locales/legalContent.js`):** atualizar os três idiomas (`pt-BR`, `en`, `ja`) para:
    1. Informar o uso do **Cloudflare Web Analytics** (medição agregada sem cookies e sem rastreamento individual).
    2. Alinhar PT-BR §3 para citar também o **histórico de buscas recentes** em `localStorage` (já citado em EN e JA).
    3. Atualizar `lastUpdated` nos três idiomas.
*   **Contrato de teste (`src/locales/legalPages.test.js`):** adicionar asserções Vitest garantindo que `public/privacidade.html`, `public/termos.html` e `public/sobre.html` possuem `0` tags `<script>` inline, `0` atributos `on*=` e incluem `<script src="/legal-lang.js" defer></script>`.

```text
src/locales/legalContent.js (pt-BR / en / ja)
   ├──► LegalModal.jsx (SPA runtime)
   └──► scripts/build-legal-pages.mjs (prebuild)
           └──► public/privacidade.html ──┐
                public/termos.html      ──┼──► <script src="/legal-lang.js" defer>
                public/sobre.html       ──┘          │
                                                     ▼
                                      localStorage['animatch_lang']
                                      (fallback 'animatch_language')
```

### 2. Cloudflare Web Analytics e Cartão Social (`1.3` + `1.2`)

*   **Cloudflare Web Analytics (`1.3`):** ativar via integração automática do projeto no painel do **Cloudflare Pages** (sem snippet manual com token fixo em `index.html`). A CSP em `public/_headers` já permite `script-src 'self' https://static.cloudflareinsights.com` e `connect-src ... https://cloudflareinsights.com`. Ao concluir o Marco B1 (domínio próprio), basta apontar o Web Analytics para o domínio novo no painel, sem novo deploy de código.
*   **Cartão Social (`1.2`):** `index.html`, `vite.config.js` (`siteUrlPlugin`) e `public/og-image.png` já existem. A entrega consiste em validar:
    1. Dimensões exatas (`1200×630`) e peso `< 300 KB` (limite do WhatsApp): `public/og-image.png` foi verificado em `624.663 bytes (~610 KB)`. Decisão: migrar direto para `public/og-image.jpg` (JPEG qualidade 88, ~100–150 KB, sem transparência necessária e sem novas dependências) via `scripts/generate-og-image.mjs`, atualizar `og:image`/`twitter:image` em `index.html` e remover `public/og-image.png`.
    2. Saída de `dist/index.html` após `npm run build` sem o literal `%VITE_SITE_URL%`.
    3. Prévia nos validadores externos (X, LinkedIn, Discord, WhatsApp), com revalidação registrada no checklist pós-B1.

### 3. Histórico de Busca Recente no Dashboard (`1.5 / SE 4.3`)

Para manter o histórico síncrono, sem migração de IndexedDB e sem risco de eviction pelo LRU de `idbCache.js`, os últimos 10 termos únicos são persistidos em `localStorage` sob `STORAGE_KEYS.SEARCH_HISTORY = 'animatch_search_history'` (incluído em `KNOWN_LOCAL_STORAGE_KEYS`, portanto limpo automaticamente por `clearAllLocalData()`). O escopo é intencionalmente **por dispositivo/origem** (mesma fronteira de `animatch_recent_users`).

*   **Camada de dados (`src/lib/searchHistory.js`):** encapsula leitura, normalização (`trim`, colapso de espaços, mínimo 2 e máximo 100 chars), deduplicação case-insensitive (mais recente no topo, teto de 10 itens) e tolerância a `localStorage` indisponível ou corrompido.
*   **Gatilhos de captura e ciclo de vida (`Dashboard.jsx` → `FilterBar.jsx`):**
    *   **Gatilho 1 (`Enter`):** submissão explícita no campo de busca aplica o filtro imediatamente e grava o termo.
    *   **Gatilho 2 (clique em card com busca ativa):** ao abrir `AnimeDetailDrawer` a partir do `RecommendationGrid` com termo ativo (`len >= 2`), `Dashboard.jsx` grava o termo — cobrindo busca instantânea e mobile sem gravar em `blur`.
    *   **Limpeza LGPD:** `SettingsPage` aciona `clearAllLocalData()`, que dispara `handleLogout()` em `App.jsx` e desmonta o `Dashboard`; ao montar novamente, o estado lê o `localStorage` já limpo (dispensando re-leitura redundante em cada `onFocus`).
*   **Contrato de acessibilidade e foco (`FilterBar.jsx` + `FilterBar.module.css`):**
    *   Renderiza apenas quando aberto **e** houver pelo menos 1 termo salvo (nunca exibe container vazio).
    *   Evita botões aninhados dentro de `role="option"`: popover (`role="region"` com rótulo traduzido) contendo controles irmãos de seleção e remoção individual, mais ação "Limpar histórico".
    *   **Foco e clique:** fechar ao perder foco para fora do grupo da busca ou via `useDismiss`, preservando cliques internos antes do fechamento.
    *   **Teclado e fechamento:** reutiliza o hook `useDismiss` já existente em `FilterBar.jsx` para clique-fora e `Escape` (com `Escape` fechando o popover primeiro sem apagar o texto do input); `ArrowDown`/`ArrowUp` percorrem as sugestões via roving focus nos botões da lista, e `Enter` aplica a sugestão ativa e fecha o popover.
    *   **Internacionalização:** todas as strings e rótulos ARIA mapeados em `pt-BR`, `en` e `ja` com paridade verificada por `npm run check:i18n`.

```text
[FilterBar: input #filter-search]
   │  ├── Enter ────► onSearchChange + recordSearchTerm() ──────► animatch_search_history
   │  └── Dropdown ─► Select / Remove / Clear (useDismiss) ─────► animatch_search_history
   │
[Dashboard: onCardClick]
   └── if searchQuery.trim().length >= 2 ──► recordSearchTerm() ► animatch_search_history

[SettingsPage: clearAllLocalData()]
   └── limpa KNOWN_LOCAL_STORAGE_KEYS + handleLogout() (desmonta Dashboard)
       └── novo acesso ao Dashboard ──► monta com histórico vazio ([])
```

### 4. Auditoria Visual, A11y e Correções de i18n (`1.6`)

*   **Correções pré-auditoria já mapeadas:**
    *   Substituir literal `"Ordem: "` em `src/components/FilterBar.jsx:322` por chave i18n (`filter.genreSortPrefix`) nos 3 idiomas.
    *   Substituir `<p>Carregando...</p>` em `src/App.jsx:23` por texto traduzido ou fallback neutro acessível (`role="status"`).
*   **Execução da auditoria (sobre `npm run build && npm run preview`):**
    *   **Matriz de cobertura:** 4 telas (`login`, `dashboard`, `settings`, `statistics`) e 4 modais (`AnimeDetailDrawer`, `AuthModal`, `LegalModal`, `WrappedModal`), em viewports desktop (`1280×800`) e mobile (`390×844`), além das 3 páginas legais estáticas.
    *   **Ferramental:** `agent-browser` para navegação interativa, validação de console (0 erros/violações de CSP) e execução de `axe-core` sobre cada estado; `npx lighthouse` contra `vite preview` para medição de acessibilidade (`≥ 95`).
    *   **Escopo de correção:** corrigir todas as violações `critical` do axe (ARIA, foco, teclado, landmarks, alvos de toque) e qualquer violação de contraste que bloqueie `Lighthouse a11y ≥ 95` sem exigir tokenização global de paleta (reservada para a Sprint 2, `TH F1+F3+F4`).
    *   **Camada E2E (Playwright):** mantida separada para Sprint 2 (`TH F4`) e futura integração no GitHub Actions CI, sem instalação de binários locais na Sprint 1.

## Alternatives Considered

### Alternative A: Manter `1.1 (TH F1+F3)` na Sprint 1

*   **Pros**: Adiantaria o script anti-flash (`public/theme-init.js`) e o teste automatizado de contraste WCAG no CI antes da Sprint 2, além de aliviar a carga de fim de ano.
*   **Cons**: A Fase 1 remove o modo `'system'` e o listener `matchMedia`, mas o novo `ThemePicker` só entra na Fase 4 (Sprint 2). Isso obrigaria a manter um estado intermediário descartável no controle segmentado de `SettingsPage.jsx`.
*   **Reason for Rejection**: Rejeitado: evita retrabalho de UI descartável entre F1 e F4, concentrando `TH F1+F3+F4+5.1` na Sprint 2 com plano de contingência explícito em `Risks & Mitigations`.

### Alternative B: Implementar `1.4 (SE 2.3 — dominantFactor)`

*   **Pros**: Exporia um rótulo semântico único (`taste`, `community`, `anchor`, `discovery`) no objeto retornado por `scoreRecommendations()`.
*   **Cons**: `AnimeDetailDrawer.jsx` já exibe Match %, pesos dinâmicos (`taste` vs `community`), obras âncora, gêneros contribuintes e badges (`ACCLAIMED`, `PERSONAL_BET`, `STRONG_CONSENSUS`, `DISCOVERY`). Um rótulo adicional repetiria informação já visível e aumentaria superfície de testes e i18n sem ganho claro de decisão.
*   **Reason for Rejection**: Rejeitado: redundante com a explicação atual do `AnimeDetailDrawer`.

### Alternative C: Armazenar `SE 4.3` em IndexedDB (store dedicada v2)

*   **Pros**: Seguiria literalmente a nota original em `docs/ROADMAP_SCORING_ENGINE.md` e isolaria o histórico da cota de `localStorage`.
*   **Cons**: Exige bump de schema (`DB_VERSION: 1 → 2` em `src/cache/idbCache.js`), tratamento de `onupgradeneeded` sem perder cache existente, leitura assíncrona ao focar o input (risco de atraso visual no dropdown) e cuidado extra para escapar da eviction LRU de 20 entradas — tudo isso para guardar no máximo 10 strings (`< 4 KB`).
*   **Reason for Rejection**: Rejeitado: `localStorage` é síncrono, dispensa migração de schema e já é limpo automaticamente por `clearAllLocalData()` via `KNOWN_LOCAL_STORAGE_KEYS`.

### Alternative D: Gatilho estritamente `Enter`-only ou `blur` em `SE 4.3`

*   **Pros**: `Enter`-only é simples de implementar; `blur` capturaria qualquer busca abandonada ao sair do campo.
*   **Cons**: `FilterBar.jsx` filtra em tempo real (debounce de 250ms). Com `Enter`-only, usuários que digitam e tocam diretamente no card filtrado (especialmente no mobile) nunca gravam termos, deixando o histórico vazio na prática. Já o `blur` grava prefixos parciais ou buscas canceladas ao clicar fora.
*   **Reason for Rejection**: Rejeitado: substituído por gravação acoplada à intenção (`Enter` + abertura do `AnimeDetailDrawer` com busca ativa de `len >= 2`), mantendo `blur` descartado.

### Alternative E: Snippet manual de Cloudflare Web Analytics em `index.html`

*   **Pros**: Permite controle explícito do `<script>` no código-fonte e independência do painel do Pages.
*   **Cons**: Acopla o token do beacon ao domínio provisório `animatch-app.pages.dev`, exigindo edição de código e novo deploy quando o domínio próprio entrar no Marco B1.
*   **Reason for Rejection**: Rejeitado: a ativação automática no projeto Cloudflare Pages elimina token hardcoded e simplifica a migração no B1.

### Alternative F: Instalar `@axe-core/playwright` + binários do Playwright na Sprint 1 (`1.6`)

*   **Pros**: Entregaria regressão automatizada de acessibilidade executável por linha de comando e reaproveitável no refactor de temas da Sprint 2.
*   **Cons**: Os binários do Playwright não estão instalados localmente nesta máquina (o autor utiliza `agent-browser`) e o CI atual (`.github/workflows/ci.yml`) ainda não executa Playwright.
*   **Reason for Rejection**: Adiado para fora da Sprint 1: `1.6` roda com `agent-browser` + `npx lighthouse` sem instalar binários locais agora; Playwright permanece previsto explicitamente para a camada **E2E** (`e2e/critical-flows.spec.js`, Sprint 2 `TH F4` e futura execução no GitHub Actions CI).

### Alternative G: Editar `public/privacidade.html` diretamente (`#47` + `1.3`)

*   **Pros**: Alteração pontual direta no arquivo servido em produção.
*   **Cons**: `package.json` executa `node scripts/build-legal-pages.mjs` no `prebuild`, sobrescrevendo `public/privacidade.html` a partir de `src/locales/legalContent.js` e dessincronizando o conteúdo exibido no `LegalModal.jsx`.
*   **Reason for Rejection**: Rejeitado: alterações devem ser feitas em `src/locales/legalContent.js` e `scripts/build-legal-pages.mjs`, gerando `public/privacidade.html` no build.

## Non-Functional Requirements

*   **Security & Privacy (CSP e LGPD):**
    *   Zero scripts inline e zero handlers `on*=` nas páginas legais (`public/privacidade.html`, `public/termos.html`, `public/sobre.html`), mantendo `script-src 'self' https://static.cloudflareinsights.com` em `public/_headers` sem `'unsafe-inline'`.
    *   Cloudflare Web Analytics opera sem cookies e sem PII; política de privacidade atualizada nos 3 idiomas e publicada em produção antes de ativar o Web Analytics no painel.
    *   Histórico de busca (`animatch_search_history`) permanece estritamente local (escopo por dispositivo/origem, igual a `animatch_recent_users`) e é apagado integralmente por `clearAllLocalData()`.
*   **Performance & Storage:**
    *   Histórico limitado a 10 termos de até 100 caracteres (`< 4 KB` em `localStorage`, considerando delimitadores JSON e caracteres UTF-8/UTF-16 em japonês), leitura síncrona sem impacto no render inicial nem no debounce de 250ms da busca.
    *   `public/legal-lang.js` carregado com `defer` (`< 1 KB`), sem dependências externas.
    *   Cartão social (`public/og-image.png` ou fallback `public/og-image.jpg`) mantido em `1200×630` e `< 300 KB` para compatibilidade com WhatsApp e demais crawlers sociais.
*   **Rollout & Rollback:**
    *   Ordem de publicação para `1.3`: fazer deploy do build com `public/privacidade.html` atualizado **antes** de ativar o Cloudflare Web Analytics no painel do Pages, evitando janela de telemetria não divulgada.
    *   Todas as mudanças de código são retrocompatíveis (`public/legal-lang.js` lê `animatch_lang` com fallback para `animatch_language`; `readSearchHistory()` tolera storage vazio ou corrompido).
    *   Cloudflare Web Analytics pode ser desativado instantaneamente no painel do Cloudflare Pages sem rollback de código.

## Risks & Mitigations

*   **Sobrecarga na Sprint 2 (Natal/Ano-Novo, 22/12 – 02/01):** ao migrar `TH F1+F3` para a Sprint 2 junto com `TH F4 + 5.1`, o escopo de temas cresce em uma semana de capacidade reduzida. *Mitigação:* (1) cortar `2A-2` (onboarding/demo) primeiro; (2) plano de contingência secundário: entregar `TH F1+F3+F4` apenas com os dois temas náuticos e adiar `5.1` (`abyss-dark`) para pós-lançamento, preservando a data de Go-Live (03/01).
*   **Janela sem regressão automatizada de a11y no CI:** adiar `TH F3` (teste de contraste WCAG em Vitest) e manter `@axe-core/playwright` fora da Sprint 1 deixa o período entre Sprint 1 e Sprint 2 sem verificação automática de acessibilidade no CI. *Mitigação:* aceitar esta janela explicitamente até a entrega de `TH F3` na Sprint 2 e re-auditar manualmente telas alteradas antes do Go-Live (Sprint 3).
*   **Compressão PNG de `public/og-image.png` insuficiente:** o PNG atual (~610 KB, com capas fotográficas e gradientes) pode não cair abaixo de `300 KB` apenas com otimização lossless. *Mitigação:* testar quantização PNG-8 primeiro; se permanecer `≥ 300 KB`, alternar `scripts/generate-og-image.mjs` para saída JPEG (`public/og-image.jpg`, qualidade 85–90, ~90–140 KB) e atualizar `og:image` / `twitter:image` em `index.html`.
*   **Privacidade em dispositivos compartilhados (`SE 4.3`):** `animatch_search_history` é global por origem no `localStorage`, então outro usuário no mesmo navegador sem executar limpeza local pode visualizar buscas recentes. *Mitigação:* trade-off aceito (idêntico a `animatch_recent_users`), mitigado pelo botão "Limpar histórico" no próprio dropdown e pela limpeza integral em `clearAllLocalData()`.
*   **Ativação prematura do Web Analytics (`1.3`):** habilitar o beacon no painel antes do deploy da política atualizada geraria janela sem divulgação. *Mitigação:* condicionar a ativação no painel do Cloudflare Pages à confirmação do deploy contendo `public/privacidade.html` atualizado.

## Additional Resources

*   [roadmap_ordem_execucao.md](../roadmap_ordem_execucao.md) — Roadmap consolidado pré-lançamento.
*   [reestruturacao-roadmap-pre-lancamento.md](./reestruturacao-roadmap-pre-lancamento.md) — RFC da reestruturação em 3 trilhas (§4 e §5).
*   [roadmap-theme-selector.md](../roadmap-theme-selector.md) — Especificação de `TH F1–F5` (adiada para Sprint 2).
*   [ROADMAP_SCORING_ENGINE.md](../ROADMAP_SCORING_ENGINE.md) — Referência original de `SE 2.3` e `SE 4.3`.

## Future Improvements

*   **Unificação de `public/termos.html`:** alinhar as 6 seções estáticas (que ainda citam AdSense) com as 9 seções de `src/locales/legalContent.js` via `scripts/build-legal-pages.mjs`.
*   **Automação E2E no GitHub Actions CI:** habilitar execução de Playwright (`e2e/critical-flows.spec.js` + `TH F4` + `@axe-core/playwright`) no runner do CI sem exigir binários locais.
*   **Revalidação pós-B1:** revalidar cartão social (`og:image`) e apontar Cloudflare Web Analytics para o domínio próprio após a conclusão do Marco B1.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

### Target Files to Create/Modify

#### 1. `public/legal-lang.js` (Create)

*   **Type / Scope**: Script estático cliente (`#47`, carregado via `<script src="/legal-lang.js" defer></script>`).
*   **Proposed Changes**: Extrair o seletor de idioma das páginas legais estáticas para um arquivo externo compatível com `script-src 'self'`.
    *   Ler idioma em ordem de precedência dentro de `try/catch`: `localStorage.getItem('animatch_lang')` → fallback `localStorage.getItem('animatch_language')` → `navigator.language` → `'pt-BR'`.
    *   Normalização bidirecional: mapear `'pt*'` (`'pt-BR'`, `'pt'`) → `'pt'` para o DOM legal (`document.body.className = 'lang-pt'`, `data-lang="pt"`), aplicar `document.documentElement.lang` com o código canônico (`'pt-BR'`, `'en'`, `'ja'`), atualizar classe `.active` e `aria-pressed="true|false"` nos botões `.lang-switch button`.
    *   Persistir sempre o código canônico do SPA (`'pt-BR'`, `'en'`, `'ja'`) em `localStorage.setItem('animatch_lang', ...)` dentro de `try/catch` para tolerar storage bloqueado.

#### 2. `src/locales/legalContent.js` (Modify)

*   **Type / Scope**: Conteúdo legal compartilhado entre `LegalModal.jsx` e `scripts/build-legal-pages.mjs` (`1.3` + `1.5`).
*   **Proposed Changes**:
    *   Atualizar `privacy` §8 (*Cookies e Armazenamento Local*) nos 3 idiomas (`pt-BR`, `en`, `ja`) para informar o uso de **Cloudflare Web Analytics** (medição agregada sem cookies e sem rastreamento individual).
    *   Alinhar PT-BR §3 (Armazenamento local) para incluir explicitamente o **histórico de buscas recentes** em `localStorage` (igualando EN e JA).
    *   Atualizar `lastUpdated` nos 3 idiomas para a data da alteração.

#### 3. `scripts/build-legal-pages.mjs` (Modify)

*   **Type / Scope**: Script `prebuild` gerador de `public/privacidade.html` (`#47`).
*   **Proposed Changes**:
    *   Remover o bloco `<script>...</script>` inline (linhas 184–201) e substituí-lo por `<script src="/legal-lang.js" defer></script>`.
    *   Adicionar `aria-pressed="true"` no botão inicial `PT-BR` e `aria-pressed="false"` nos botões `EN` e `日本語` no template HTML.

#### 4. `public/privacidade.html` (Modify — gerado via `prebuild`)

*   **Type / Scope**: Página legal estática (`#47` + `1.3`).
*   **Proposed Changes**: Regerar executando `node scripts/build-legal-pages.mjs` após atualizar os arquivos 2 e 3 (nunca editar manualmente).

#### 5. `public/termos.html` e `public/sobre.html` (Modify)

*   **Type / Scope**: Páginas legais/institucionais estáticas (`#47`).
*   **Proposed Changes**: Substituir o bloco `<script>...</script>` inline de cada arquivo por `<script src="/legal-lang.js" defer></script>` e adicionar `aria-pressed` inicial nos botões `.lang-switch button`.

#### 6. `src/locales/legalPages.test.js` (Modify)

*   **Type / Scope**: Teste unitário Vitest (`#47` + `1.3`).
*   **Proposed Changes**:
    *   Adicionar teste de contrato CSP verificando em `public/privacidade.html`, `public/termos.html` e `public/sobre.html`: `0` tags `<script>` com conteúdo inline, `0` atributos `on*=`, presença de `<script src="/legal-lang.js" defer></script>` e `aria-pressed` nos botões de idioma.
    *   Adicionar testes de runtime em jsdom exercitando `public/legal-lang.js`: precedência (`animatch_lang` → `animatch_language` → `navigator.language` → `'pt-BR'`), normalização `'pt-BR' ↔ 'pt'`, clique nos botões, `aria-pressed`, `document.documentElement.lang` e tolerância a `SecurityError` em `localStorage.getItem`/`setItem`.
    *   Verificar que `public/privacidade.html` e `legalContent.js` mencionam Cloudflare Web Analytics nos 3 idiomas.

#### 7. `public/og-image.jpg` (Create), `public/og-image.png` (Delete), `scripts/generate-og-image.mjs` (Modify) e `index.html` (Modify)

*   **Type / Scope**: Artefato de cartão social (`1.2`).
*   **Proposed Changes**:
    *   Atualizar `scripts/generate-og-image.mjs`: trocar saída para `public/og-image.jpg`, configurar JPEG (`quality: 88`) em ambos `renderWithPlaywright` (`type: 'jpeg', quality: 88`) e `renderWithSystemBrowser` (`format: 'jpeg', quality: 88`), e substituir `readPngDimensions()` por leitura de dimensões JPEG (SOF0/SOF2) + validação de tamanho `< 300 KB`.
    *   Gerar `public/og-image.jpg` (`1200×630`, `< 300 KB`) e remover `public/og-image.png`.
    *   Atualizar `og:image` e `twitter:image` em `index.html` para `%VITE_SITE_URL%/og-image.jpg`.

#### 8. `src/lib/storageKeys.js` (Modify)

*   **Type / Scope**: Registro central de chaves de storage (`1.5`).
*   **Proposed Changes**: Adicionar `SEARCH_HISTORY: 'animatch_search_history'` em `STORAGE_KEYS`. Como `KNOWN_LOCAL_STORAGE_KEYS` deriva de `Object.values(STORAGE_KEYS)`, a nova chave passa automaticamente a ser limpa por `clearAllLocalData()`.

#### 9. `src/lib/searchHistory.js` (Create)

*   **Type / Scope**: Módulo utilitário de persistência local (`1.5 / SE 4.3`).
*   **Proposed Changes**: Implementar `normalizeSearchTerm` (função pura) e funções de leitura/escrita em `localStorage` protegidas por `try/catch`:
    *   `MAX_SEARCH_HISTORY = 10`, `MIN_SEARCH_TERM_LENGTH = 2`, `MAX_SEARCH_TERM_LENGTH = 100`.
    *   `normalizeSearchTerm(raw)`: se `typeof raw !== 'string'` retorna `''`; aplica `trim()`, colapso de espaços internos, truncamento em 100 chars; retorna `''` se `< 2` chars.
    *   `readSearchHistory()`: lê `STORAGE_KEYS.SEARCH_HISTORY`, filtra/normaliza apenas strings válidas (descartando entradas corrompidas ou não-string) e limita a 10; retorna `[]` em erro ou JSON inválido.
    *   `recordSearchTerm(term)`: normaliza, deduplica case-insensitive (preservando a grafia mais recente no topo), limita a 10 itens, salva e retorna o array atualizado.
    *   `removeSearchTerm(term)` (comparação case-insensitive) e `clearSearchHistory()`: atualizam o storage e retornam o array resultante.

#### 10. `src/lib/searchHistory.test.js` (Create)

*   **Type / Scope**: Teste unitário Vitest (`1.5`).
*   **Proposed Changes**: Cobrir gravação, normalização (`trim`, espaços múltiplos, descarte `< 2` chars, cap 100 chars), deduplicação case-insensitive com reordenação para o topo, limite de 10 termos, remoção individual, limpeza total, dados corrompidos no `localStorage`, storage indisponível (throw) e limpeza integrada via `clearAllLocalData()`.

#### 11. `src/components/Dashboard.jsx` e `src/components/Dashboard.test.jsx` (Modify)

*   **Type / Scope**: Orquestrador da tela principal e testes (`1.5`).
*   **Proposed Changes**:
    *   Manter estado `searchHistory` inicializado via `readSearchHistory()` e callbacks `handleRecordSearch`, `handleRemoveSearchHistory`, `handleClearSearchHistory` (sem `handleSyncSearchHistory`, pois `onClearLocalData()` dispara `handleLogout()` em `App.jsx` e desmonta o `Dashboard`).
    *   Passar `searchHistory`, `onRecordSearch`, `onRemoveSearchHistory` e `onClearSearchHistory` para `FilterBar`.
    *   Em `onCardClick` do `RecommendationGrid`, quando `searchQuery.trim().length >= 2`, chamar `handleRecordSearch(searchQuery)` antes de abrir `AnimeDetailDrawer`.
    *   Adicionar testes em `Dashboard.test.jsx` cobrindo gravação ao clicar em card com busca ativa.

#### 12. `src/components/FilterBar.jsx`, `src/components/FilterBar.module.css` e `src/components/FilterBar.test.jsx` (Modify)

*   **Type / Scope**: Componente de filtros/busca, estilos CSS Modules e testes (`1.5` + `1.6`).
*   **Proposed Changes**:
    *   Substituir literal `"Ordem: "` (linha 322) por `t('filter.genreSortPrefix')` (`1.6`).
    *   No input `#filter-search`: ao focar, abrir o popover apenas se `searchHistory.length > 0`; no `Enter`, aplicar busca imediata, chamar `onRecordSearch(localSearch)` e fechar o popover; não gravar em `blur`; ao digitar (`onChange`), manter o popover fechado/fechar para focar nos resultados filtrados. Usar wrapper `onBlur` checando `!e.currentTarget.contains(e.relatedTarget)` para preservar cliques nos botões do popover antes do fechamento.
    *   Renderizar popover acessível (`role="region"`, `aria-label` traduzido) usando CSS Modules com tokens de `src/index.css`: lista `<ul>` de linhas com botão de seleção do termo (atualiza `localSearch`, chama `onSearchChange(term)` imediatamente sem debounce, chama `onRecordSearch(term)` para subir ao topo e fecha o popover) + botão irmão de remoção individual (`aria-label` traduzido; se remover o último item, fecha o popover e devolve foco a `#filter-search`) + ação "Limpar histórico" (limpa, fecha e devolve foco a `#filter-search`).
    *   Suporte de teclado e fechamento: reutilizar `useDismiss` de `FilterBar.jsx` para clique fora e `Escape`; no `onKeyDown` do `#filter-search`, executar `if (e.key === 'Escape' && isHistoryOpen) { e.preventDefault(); closeHistory(); }` para impedir que `<input type="search">` apague o texto digitado; usar **roving focus** (`ArrowDown` / `ArrowUp` movendo o foco DOM entre os botões de sugestão, sem `aria-activedescendant`) e `Enter` acionando o botão focado.
    *   Expandir `FilterBar.test.jsx` cobrindo foco com histórico vazio/preenchido, `Enter`, seleção de sugestão, remoção individual, "limpar histórico", retorno de foco, navegação por teclado (`ArrowDown`/`ArrowUp`/`Escape` sem limpar texto) e ausência de gravação no `blur`.

#### 13. `src/App.jsx` (Modify)

*   **Type / Scope**: Fallback de carregamento Suspense (`1.6`).
*   **Proposed Changes**: Em `LoadingFallback` (linhas 19–27): usar `useTranslation()` com `t('login.loading')` (chave já existente nos 3 locales) dentro de container `role="status"`, trocar `color: '#fff'` por `var(--color-ink)` (preserva contraste no tema claro) e remover a tag `<style>` inline (pois `@keyframes spin` já está definido globalmente em `src/index.css:278–280`).

#### 14. `src/locales/pt-BR.json`, `src/locales/en.json` e `src/locales/ja.json` (Modify)

*   **Type / Scope**: Dicionários i18n (`1.5` + `1.6`).
*   **Proposed Changes**: Adicionar com paridade entre os 3 idiomas (validado por `npm run check:i18n`):
    *   `filter.genreSortPrefix`: `"Ordem: "` / `"Sort: "` / `"並び順: "`.
    *   `filter.recentSearches`: `"Buscas recentes"` / `"Recent searches"` / `"最近の検索"`.
    *   `filter.removeSearchTerm`: `"Remover busca {{term}}"` / `"Remove search {{term}}"` / `"「{{term}}」を履歴から削除"`.
    *   `filter.clearSearchHistory`: `"Limpar histórico"` / `"Clear history"` / `"履歴をクリア"`.
    *   *(Loading fallback reutiliza `login.loading`, já presente nos 3 idiomas.)*

#### 15. `docs/roadmap_ordem_execucao.md` e `docs/ROADMAP_SCORING_ENGINE.md` (Modify)

*   **Type / Scope**: Documentação de governança (`Sprint 1`).
*   **Proposed Changes**:
    *   Em `docs/roadmap_ordem_execucao.md`: mover `1.1 (TH F1+F3)` para a Sprint 2 (junto com `2A-1`), marcar `1.4 (SE 2.3)` como descartado por redundância, incluir `#47` na Sprint 1, atualizar `1.5 (SE 4.3)` para `localStorage` + gatilho `Enter`/clique em card, registrar `agent-browser` + `npx lighthouse` em `1.6` (e Playwright mantido para E2E), e anotar revalidação do cartão social + migração do Web Analytics no checklist do Marco B1.
    *   Em `docs/ROADMAP_SCORING_ENGINE.md`: atualizar status de `2.3` (descartado por redundância) e `4.3` (persistência em `localStorage`).

#### 16. Configuração Externa — Painel Cloudflare Pages (`1.3`)

*   **Type / Scope**: Infraestrutura externa (sem arquivo de código).
*   **Proposed Changes**: Ativar **Cloudflare Web Analytics** via integração automática do projeto Pages (sem snippet hardcoded), validar recebimento de visitas no painel e ausência de violações de CSP no console em produção.

### Ordem de Execução (Fases & Checkpoints)

1. **Fase 1 (`#47` + `1.3` privacidade + `1.2` OG image):** Itens 1–7 → checkpoint: `npm run build && npm run test` verdes (`legalPages.test.js` sem inline scripts + `public/og-image.jpg` `< 300 KB`).
2. **Fase 2 (`1.5 / SE 4.3` histórico de busca + correções i18n):** Itens 8–14 → checkpoint: `npm run lint && npm run check:i18n && npm run test && npm run build` verdes.
3. **Fase 3 (`1.6` auditoria visual/a11y/CSP):** executar auditoria com `agent-browser`, `npx @axe-core/cli` e `npx lighthouse`; corrigir eventuais violações `critical` encontradas (ou abrir issue se exigir refactor estrutural).
4. **Fase 4 (governança + deploy + gate pós-deploy `1.3`):** Item 15 → deploy no Cloudflare Pages com `public/privacidade.html` atualizado → **gate obrigatório pós-deploy**: só então executar Item 16 (ativar Cloudflare Web Analytics no painel) e validar CSP live + cartão social.

### Verification Plan

*   **Static Analysis & Linting**: `npm run lint` (`oxlint`) — 0 erros.
*   **i18n Parity**: `npm run check:i18n` — paridade entre `pt-BR`, `en` e `ja`.
*   **Unit & Component Tests**: `npm run test` (`vitest run`) — 0 falhas, incluindo `src/locales/legalPages.test.js` (contrato CSP + runtime jsdom de `legal-lang.js`), `src/lib/searchHistory.test.js`, `src/components/FilterBar.test.jsx` e `src/components/Dashboard.test.jsx`.
*   **Compilation/Build**: `npm run build` (`prebuild` + `vite build`) — verificar `dist/index.html` sem literal `%VITE_SITE_URL%`, `public/og-image.jpg` em `1200×630` e `< 300 KB`, e `public/privacidade.html` sem `<script>` inline.
*   **Visual, CSP & A11y Audit (`1.6`)**:
    *   **A11y + Visual (`npm run preview`):** usar `agent-browser` nas 2 telas (`login`, `dashboard`), 2 abas internas (`settings`, `statistics`), 4 modais (`AnimeDetailDrawer`, `AuthModal`, `LegalModal`, `WrappedModal`) e 3 páginas legais (`privacidade.html`, `termos.html`, `sobre.html`) em desktop (`1280×800`) e mobile (`390×844`), combinando com `npx @axe-core/cli` para confirmar `0` violações `critical`.
    *   **Lighthouse (`npm run preview`):** executar `npx lighthouse <url> --only-categories=accessibility` (desktop `--preset=desktop` e mobile padrão) em `/` e páginas legais: confirmar pontuação `≥ 95`.
    *   **CSP Live (`public/_headers`):** validar `0` violações de CSP no console via `npx wrangler pages dev dist` ou preview deploy do Cloudflare Pages (pois `vite preview` ignora `public/_headers`).
*   **External Validation (`1.2` + `1.3`)**:
    *   Validar prévia do cartão social (`og-image.jpg`) em X/LinkedIn/Discord/WhatsApp após deploy no Pages (com revalidação agendada para pós-B1).
    *   Confirmar visitas ativas no painel do Cloudflare Web Analytics com `0` violações de CSP em produção.

--------------------------------------------------------------------------------

*Drafted with EGM*

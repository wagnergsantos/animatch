# Spec — 2A-2: Onboarding e Modo Demo para Visitante (`#58`)

* **Author:** wagnergsantos
* **Date:** 2026-12-12
* **Status:** Approved
* **Issue:** `#58`

## 1. Problema

Visitantes que chegam à `LoginScreen` sem uma conta pública em AniList, Kitsu ou MyAnimeList (ou sem lembrar o username no momento) não conseguem acessar o Dashboard real para experimentar o motor de recomendações, os filtros, o assistente *"O que assistir hoje"*, o `AnimeDetailDrawer`, as Estatísticas e o Wrapped. Isso aumenta o abandono no primeiro acesso.

## 2. Fluxo e Escopo

### 2.1 Modo Demo em 1 clique
1. Na `LoginScreen`, exibimos um botão secundário **"Explorar demonstração"** (`data-testid="try-demo-btn"`) no Hero (ao lado do CTA principal quando o usuário não está logado com conta vinculada) e logo abaixo do formulário de username.
2. Ao clicar, `App.jsx` carrega um **dataset local estático curado** (`src/data/demoDataset.js`, ~20 animes `COMPLETED` com notas variadas + ~16 `PLANNING` de diferentes gêneros, formatos, durações e streamings) — **zero chamadas a APIs externas**, carregamento instantâneo, imune a rate limit e funcional offline.
3. O app transita para o `Dashboard` real em `isDemoMode = true`:
   - Exibe banner discreto no topo (`role="status"`, `data-testid="demo-mode-banner"`) informando que são dados de exemplo, com botão **"Usar minha conta"** (`data-testid="exit-demo-btn"`).
   - No header, o identificador exibe um selo de demonstração (sem link externo quebrado para perfil de provedor).
   - Todas as funcionalidades de exploração funcionam normalmente (abas de feed, filtros, gênero, *"O que assistir hoje"*, `AnimeDetailDrawer`, Estatísticas, Wrapped, troca de tema/idioma).
4. **Isolamento de estado:**
   - Entrar em modo demo **não** grava `STORAGE_KEYS.USERNAME`, **não** adiciona em `recentUsers`, **não** altera `linked_usernames`, **não** escreve `?user=` na URL e **não** dispara sincronização na nuvem.
   - Sair do modo demo (`onExitDemo`) retorna à `LoginScreen` preservando tema e idioma escolhidos pelo visitante.

### 2.2 Micro-onboarding no formulário de entrada
- Abaixo do campo de username na `LoginScreen`, exibimos dica contextual específica do provedor selecionado (onde encontrar o username e confirmar que a lista está pública no AniList, Kitsu ou MyAnimeList), mantendo o visual enxuto.

## 3. Telas e Arquivos Afetados

- `src/data/demoDataset.js` (novo) — dataset estático curado no formato normalizado do app.
- `src/App.jsx` — estado `isDemoMode`, handlers `handleStartDemo` e `handleExitDemo`.
- `src/components/LoginScreen.jsx` + `src/components/LoginScreen.module.css` — botão *"Explorar demonstração"* (Hero + formulário) e dica contextual por provedor.
- `src/components/Dashboard.jsx` + `src/components/Dashboard.module.css` — banner de modo demo, header sem link externo no modo demo e bloqueio de refresh/ensemble de rede no modo demo.
- `src/locales/pt-BR.json`, `src/locales/en.json`, `src/locales/ja.json` — traduções 100% sincronizadas.
- `src/App.test.jsx` / `e2e/critical-flows.spec.js` — testes unitários e E2E do fluxo completo de demonstração.

## 4. Critérios de Aceite

1. Visitante clica em *"Explorar demonstração"* na `LoginScreen` e entra no Dashboard com recomendações, filtros, *"O que assistir hoje"*, Drawer e Estatísticas funcionando sem nenhuma requisição de rede.
2. Banner de modo demonstração fica visível e o botão *"Usar minha conta"* retorna à `LoginScreen` sem perder tema/idioma.
3. Modo demo não polui `recentUsers`, `STORAGE_KEYS.USERNAME`, `linked_usernames` nem parâmetros de URL.
4. Dica contextual muda conforme o provedor selecionado (AniList / Kitsu / MAL).
5. `npm run lint`, `npm run check:i18n`, `npm run test` e `npm run build` passam sem erros.

# Copilot Instructions - Animatch

## Diretrizes de Execução e Performance (Fast Track)

### 1. Classificação de Complexidade

#### ⚡ Tarefas Simples / Pontuais (Modo Direto - Fast Track)
- **Definição**: Alterações em 1 a 3 arquivos, pequenos bugfixes, ajustes de UI, adição de props/contadores simples.
- **REGRA**:
  - **NÃO** acione fluxos pesados de subagentes ou múltiplas etapas burocráticas de revisão.
  - Edite o código diretamente na branch ativa, execute a validação necessária e conclua de forma rápida.

#### 🏗️ Tarefas Complexas / Multissistemas
- **Definição**: Refatorações amplas, novas integrações de API complexas, novos módulos do sistema.
- **REGRA**: Utilize planejamento detalhado e decomposição em etapas.

### 2. Gestão de Tarefas e Backlog (GitHub Issues & gh CLI)
- **Fonte de Verdade**: As tarefas, backlog e bugs são gerenciados via **GitHub Issues** no repositório `wagnergsantos/animatch`.
- **Ferramenta**: Utilize a **GitHub CLI (`gh`)** para interagir com o repositório:
  - Listar tarefas: `gh issue list`
  - Criar tarefas/bugs: `gh issue create`
  - Ver detalhes: `gh issue view <id>`
  - Fechar issue: `gh issue close <id>`
- **Commits & PRs**: Sempre referenciar a issue correspondente nas mensagens de commit e PRs (ex: `Fixes #X` ou `Ref #X`), seguindo Conventional Commits.

## Comandos

- Instalar: `npm ci` · Dev: `npm run dev` (o `predev` sobe o Supabase local via `scripts/ensure-supabase.mjs`; também `supabase:start|stop|status` e `dev:web`)
- Lint: `npm run lint` (oxlint) · Testes: `npm run test` (vitest run, jsdom) · E2E: `npm run test:e2e` (Playwright) · Build: `npm run build` (`prebuild` gera páginas legais via `scripts/build-legal-pages.mjs`; `build:analyze` gera relatório do bundle)
- Teste único: `npx vitest run src/logic/recommender.test.js` ou `npx vitest run -t "nome do teste"`
- Auditoria i18n: `npm run check:i18n` (sincroniza chaves de `pt-BR`, `en`, `ja` em `src/locales/`)
- CI (`.github/workflows/ci.yml`) roda `npm ci`, lint, test e build; todos devem passar.

## Arquitetura (visão geral)

SPA React 19 + Vite 5, JavaScript/JSX puro, **sem React Router**: `src/App.jsx` controla o fluxo pelo estado `screen` (`login`, `loading`, `dashboard`, `settings`, `statistics`) e por modais.

- `src/api/providers/`: adapters que normalizam AniList (GraphQL), Kitsu (REST) e MAL ao mesmo formato de anime. MAL **sempre** passa por proxy (CORS): `supabase/functions/mal-proxy/index.ts` (dev/Supabase) e `functions/api/mal-proxy.ts` (Cloudflare Pages). Alterações no proxy devem ser mantidas nas duas implementações.
- `src/logic/`: domínio puro (recommender, ensemble, similarity, diversity, analytics, statistics, streaming, wrappedGenerator), com testes `*.test.js` ao lado do código; orquestrado na UI por `src/hooks/useProgressiveRecommendationPipeline`.
- Cache em 3 níveis: memória (`cache/apiCache.js`) → IndexedDB (`cache/idbCache.js`) → Supabase (`cache/cloudListSync.js`, tabelas `user_anime_lists`/`user_settings` com RLS). Migrações SQL ficam em `supabase/`.
- `src/auth/AuthContext`: sessão via Supabase Auth.

## Convenções

- Estilo apenas com CSS Modules (`Componente.module.css`) usando tokens de `src/index.css`.
- Todo texto visível via `useTranslation()`; adicionar a chave nos três locales (`pt-BR`, `en`, `ja`), nunca texto fixo no JSX.
- Modais usam `useModalFocusTrap` e fecham com `Escape`; elementos interativos com ARIA e teclado.
- Sinopses/HTML externos passam por `src/lib/synopsisSanitizer.js` antes de renderizar.
- Detalhes adicionais: `AGENTS.md`, `DESIGN.md`, `PRODUCT.md`.


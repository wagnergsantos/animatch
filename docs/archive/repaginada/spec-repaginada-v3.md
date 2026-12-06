# AniMatch — Especificação Técnica & Plano de Execução (Repaginada v3)

> 🗄️ **Arquivado em 06/12/2026 — ✅ Implementada** (commit `43dfa92` e seguintes). Pendências remanescentes: #38 (legenda de selos/undo). Ver [roadmap_ordem_execucao.md](../../roadmap_ordem_execucao.md).

> Base: mockups v0 (produção atual), v1, v2 e v3 (refinamento interativo).
> Este documento serve como especificação definitiva e plano de execução para implementação na worktree.

---

## 1. Decisões Fechadas de Produto

- [x] **Remover "Ocultar"**: AniMatch é estritamente somente leitura em relação aos provedores (AniList/Kitsu/MAL). Sem persistência falsa.
- [x] **Banir o termo "MMR" da UI**: Termo interno do algoritmo. Linguagem para o usuário: "Variedade" ou modo "Destaques / Coleções".
- [x] **Escopo 100% Plan-to-Watch (PTW)**: As recomendações atuam exclusivamente sobre a lista de planejados do usuário. A visão "Da temporada" filtra os itens da PTW em exibição na temporada atual (não é catálogo externo avulso).
- [x] **Ações Rápidas no Card**: Desktop usa hover discreto. Em touch/mobile, botões de ação fixos visíveis via media query `@media (hover:none), (pointer:coarse)`.
- [x] **Card Unificado (Portrait & Landscape 16:10)**: O mesmo componente suporta modo retrato (3:4) e paisagem (16:10 para Top Picks e Hero).
- [x] **Hierarquia de Scores no Card**:
  - `Match XX%` em destaque (badge colorido por tier: 90+ verde, 80-89 azul, 70-79 âmbar).
  - `★ X.X geral` discreto ao lado (nota da comunidade).
  - Decomposição detalhada (gosto pessoal vs comunidade) fica 100% no Drawer para manter o card limpo e escaneável.
- [x] **Drawer com 2 Notas Explícitas**:
  - Cabeçalho exibe as 2 notas escritas exatamente como no modal v0: `Match: X.X/10` e `Comunidade: X.X/10`.
  - Explicabilidade em 3 barras: Gênero, Âncora (com a nota dada pelo usuário: *"Você deu ★ 9.0 para Black Clover"*) e Comunidade.
- [x] **Barra Completa de Gêneros Híbrida**: Barra com rolagem horizontal no topo exibindo notas e contagem do perfil (`Ação ★ 8.8 (11)`) + select no popover de filtros.

---

## 2. Arquitetura de Componentes & Estado

### 2.1 Prevenção de Conflito de Estado
- O estado `viewMode` já existe em [src/components/Dashboard.jsx](file:///C:/Sistemas/Projetos/animes/src/components/Dashboard.jsx) e controla exclusivamente `'grid'` vs `'list'` (persistido em `STORAGE_KEYS.VIEW_MODE`).
- **Novo estado dedicado**: `feedMode` com valores `'foryou'` (Destaques com carrosséis), `'pure'` (Mais afins) e `'season'` (Da temporada).
- **Nova chave de storage**: `STORAGE_KEYS.RECOMMENDATION_VIEW = 'animatch_rec_view'`.

### 2.2 Centralização do Drawer
- `AnimeCard` delega o clique via `onCardClick` para o `Dashboard.jsx`.
- Um único `AnimeDetailDrawer` é instanciado no nível do Dashboard, prevenindo vazamento de memória e múltiplos listeners de acessibilidade.

### 2.3 Dados de Âncora Nativos
- `src/logic/recommender.js` já gera `rec.anchorAnimes` contendo `title`, `coverImage` e `score` (nota dada pelo usuário). Esses dados alimentam diretamente os carrosséis e o Drawer sem necessidade de mocks.

---

## 3. Plano de Execução Detalhado (8 Fases)

### Fase 1: Setup da Git Worktree & Portas Paralelas
1. Commitar a pasta `docs/repaginada/` no `master`:
   ```powershell
   git add docs/repaginada/
   git commit -m "docs: adicionar mockups e especificacao tecnica da repaginada v3"
   ```
2. Criar a worktree isolada:
   ```powershell
   git worktree add ../animes-repaginada -b feat/repaginada-v3
   cd ../animes-repaginada
   npm install
   ```
3. Execução paralela:
   - **v0 atual**: `npm run dev` na porta `5173` (pasta principal).
   - **v3 repaginada**: `npm run dev -- --port 5174` na porta `5174` (pasta `../animes-repaginada`).

### Fase 2: Design Tokens & Variáveis CSS
- Inserir variáveis em [src/index.css](file:///C:/Sistemas/Projetos/animes/src/index.css) (dark e light) com contraste WCAG AA:
  - `>= 90%`: `var(--match-tier-top)` (#10b981 / #059669).
  - `80–89%`: `var(--match-tier-high)` (#0ea5e9 / #0284c7).
  - `70–79%`: `var(--match-tier-mid)` (#f59e0b / #d97706).

### Fase 3: Componente `AnimeCard` Unificado
- Arquivos: [src/components/AnimeCard.jsx](file:///C:/Sistemas/Projetos/animes/src/components/AnimeCard.jsx) e `AnimeCard.module.css`.
- Adicionar prop `variant = 'portrait' | 'landscape'` (16:10 para Hero/Top Picks).
- Implementar badge de Match com classes `tier-top`, `tier-high` e `tier-mid`.
- Ações rápidas no card persistentes em touch via `@media (hover: none), (pointer: coarse)`.
- Atualizar testes em [src/components/AnimeCard.test.jsx](file:///C:/Sistemas/Projetos/animes/src/components/AnimeCard.test.jsx).

### Fase 4: `AnimeDetailDrawer` Acessível
- Arquivos: `src/components/AnimeDetailDrawer.jsx` e `AnimeDetailDrawer.module.css`.
- Integração com [src/hooks/useModalFocusTrap.js](file:///C:/Sistemas/Projetos/animes/src/hooks/useModalFocusTrap.js):
  - Foco inicial no botão ✕, fechamento com `Escape`, retorno de foco ao card disparador e bloqueio de scroll de fundo.
- Header com 2 notas explícitas escritas: `Match: X.X/10` e `Comunidade: X.X/10`.
- Gráfico de 3 barras: Gênero, Âncora (com a nota que o usuário deu à âncora) e Comunidade.
- Sinopse com tradução sob demanda via `useTranslatedSynopsis` e serviços de streaming com flag `✓ Na sua assinatura`.
- Criar suíte de testes `AnimeDetailDrawer.test.jsx`.

### Fase 5: Feed Curado, Carrosséis e Navegação Segmentada
- Arquivos: `src/components/RowCarousel.jsx`, [src/components/RecommendationGrid.jsx](file:///C:/Sistemas/Projetos/animes/src/components/RecommendationGrid.jsx) e [src/components/Dashboard.jsx](file:///C:/Sistemas/Projetos/animes/src/components/Dashboard.jsx).
- Criar `RowCarousel` com scroll snap e botões laterais com rolagem suave.
- No modo `foryou` (`Destaques`):
  1. Top Picks (3 cards landscape 16:10).
  2. Prateleiras horizontais por âncora (*"Porque você amou X ★ 9.0"*).
  3. Grade final de títulos restantes com paginação progressiva.
- Modos `pure` (ranking direto por Match) e `season` (PTW em exibição na temporada).

### Fase 6: Barra de Gêneros Completa & Assistente Rápido
- Criar `src/components/GenrePillsBar.jsx`:
  - Barra rolável horizontal combinando contagem de planejados com a média histórica do usuário (`Ação ★ 8.8 (11)`).
- Criar `src/components/AssistantBox.jsx` ("🎯 O que assistir hoje?"):
  - Filtros de tempo (Noite ≤6 eps, Semana ≤13 eps, Maratona) e vibe.
  - Feedback dinâmico de contagem: *"X opções encontradas para esta vibe"*.
- Debounce de 250ms no input de busca em [src/components/FilterBar.jsx](file:///C:/Sistemas/Projetos/animes/src/components/FilterBar.jsx).
- Restaurar ordenação "Título A–Z" no select.

### Fase 7: Franquias Inline & Skeletons
- Expansão inline em sanfona (`🔗 Franquia` e `🔗 Adaptação alternativa`) sem desalinhar os carrosséis nem os grids.
- Skeletons responsivos para os formatos portrait e landscape.

### Fase 8: Internacionalização (i18n), FAQ & Validação
- Paridade de chaves i18n em `pt-BR.json`, `en.json` e `ja.json`.
- Atualizar FAQ da landing page com os 5 tópicos obrigatórios:
  1. O que é o Match (%) e como é calculado.
  2. Critérios dos selos Joia Rara e Popular.
  3. Como funciona o modo Descobrir/Variedade.
  4. Disponibilidade em "Onde Assistir / Na sua assinatura".
  5. Escopo baseado na lista Plan-to-Watch.
- Bateria de testes: `npm run lint`, `npm run check:i18n`, `npm run test` (todos os 580 testes passando) e `npm run build`.

---

## 4. Critérios de Aceite (DoD)

1. **Ambiente Paralelo**: v0 ativo na porta 5173 e v3 ativo na porta 5174 sem colisão de estado.
2. **Acessibilidade Completa**: Drawer fecha com `Esc`, prende foco e devolve foco ao card disparador.
3. **Escaneabilidade do Card**: `Match XX%` destacado em pill colorido + comunidade discreta. Sem poluição no card.
4. **Touch Friendly**: Dispositivos touch exibem botões de ação do card sem depender de hover de mouse.
5. **Feed & Carrosséis**: Modo Destaques renderiza Top Picks 16:10, carrosséis por âncora e grid paginado.
6. **Zero Quebras**: 100% dos testes unitários passando (`npm run test`), linter zerado e build Vite sem erros.

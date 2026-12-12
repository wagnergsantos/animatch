# Design System — AniMatch

**Atualizado em:** 12/12/2026 (sincronizado com o sistema multi-tema e layout pós-Sprints 0–2)

## 1. Arquitetura de Temas & Cores

O AniMatch utiliza um sistema **multi-tema** baseado em paletas independentes com `kind` explícito (`'dark'` | `'light'`), definido em [`src/lib/theme.js`](src/lib/theme.js) e estilizado em [`src/index.css`](src/index.css).

- **Atributos aplicados em `<html>`:**
  - `data-palette="<id>"` define os tokens base da paleta (usado também localmente nos cartões de prévia do `ThemePicker`).
  - `data-theme="dark" | "light"` é derivado de `kind`, controla `color-scheme` e fornece os tokens compartilhados dependentes de polaridade (`--match-tier-*`, `--indigo*`, `--subscription-badge*`, `--badge-*`).
- **Prevenção de Flash (Anti-FOUC):** [`public/theme-init.js`](public/theme-init.js) roda de forma síncrona no `<head>` de [`index.html`](index.html), compatível com a CSP (`script-src 'self'`), lendo `localStorage['animatch_theme']` (com fallback único para `prefers-color-scheme` no primeiro acesso).
- **Contrato Automatizado WCAG 2.2 AA:** [`src/lib/theme.contrast.test.js`](src/lib/theme.contrast.test.js) valida no CI que todo tema registrado em `THEMES` declara os 19 tokens obrigatórios e atinge ≥ `4.5:1` para texto/status e ≥ `3.0:1` para `--color-border-strong`.

### Catálogo de Paletas Atuais

| ID | Nome | `kind` | `--color-bg` | `--color-surface` | `--color-primary` | `--color-accent` |
|---|---|---|---|---|---|---|
| `nautical-dark` *(padrão)* | Náutica Escuro | `dark` | `#0e1a2b` | `#16253b` | `#4da8da` | `#ffc83d` |
| `abyss-dark` | Abissal (OLED) | `dark` | `#020202` | `#07090b` | `#00bcbc` | `#d79628` |
| `nautical-light` | Náutica Claro | `light` | `#e9f1f5` | `#ffffff` | `#1b5276` | `#ffc83d` |

### Tokens Semânticos Obrigatórios

- **Superfícies (60%):** `--color-bg` (`--surface-1`), `--color-surface` (`--surface-2`), `--color-border` (`--surface-3`), `--color-border-strong`
- **Tipografia e Navegação (30%):** `--color-ink` (`--text-1`, `--text-primary`), `--color-muted` (`--text-2`, `--text-secondary`), `--color-primary`, `--color-primary-hover`, `--color-primary-active`, `--color-primary-ink`, `--color-primary-glow`, `--color-primary-badge-bg`
- **Acentos (10%):** `--color-accent`, `--color-accent-hover`, `--color-accent-ink`, `--color-accent-text`
- **Estados:** `--color-error`, `--color-success`, `--color-warning`
- **Camada de Polaridade (`[data-theme="dark" | "light"]`):**
  - Match tiers: `--match-tier-top*`, `--match-tier-high*`, `--match-tier-mid*`
  - Franquias & Assinaturas: `--indigo*`, `--subscription-badge*`
  - Badges de destaque: `--badge-acclaimed-*`, `--badge-personal-bet-*`, `--badge-consensus-*`, `--badge-discovery-*`

---

## 2. Tipografia

- **Família:** `'Inter', system-ui, -apple-system, sans-serif` (`--font-family` em [`src/index.css`](src/index.css)). Zero dependências de Google Fonts CDN (nenhum envio de IP para terceiros).
- **Escala modular (razão 1.2):**

| Token | Tamanho | Uso principal |
|---|---|---|
| `--text-xs` | `0.694rem` | Badges, micro-rótulos, avisos de privacidade |
| `--text-sm` | `0.833rem` | Metadados, subtítulos de card, ações secundárias |
| `--text-base` | `1rem` | Corpo de texto padrão |
| `--text-md` | `1.2rem` | Subtítulos de seção |
| `--text-lg` | `1.44rem` | Títulos de seção e cards de configuração |
| `--text-xl` | `1.728rem` | Títulos de modal e cabeçalhos intermediários |
| `--text-2xl` | `2.074rem` | Títulos de página e hero |

- **Ritmo:** `--line-height-body: 1.5`, `--line-height-heading: 1.2`, `text-wrap: balance` em `h1–h3`, `max-width: 65ch` e `text-wrap: pretty` em `p`.

---

## 3. Espaçamento, Raios, Z-Index e Movimento

- **Spacing:** `--space-1` (`0.25rem`), `--space-2` (`0.5rem`), `--space-3` (`0.75rem`), `--space-4` (`1rem`), `--space-6` (`1.5rem`), `--space-8` (`2rem`), `--space-12` (`3rem`), `--space-16` (`4rem`), `--space-24` (`6rem`).
- **Radius:** `--radius-sm` (`0.375rem`), `--radius-md` (`0.75rem`), `--radius-lg` (`1rem`), `--radius-full` (`9999px`).
- **Z-index scale:** `--z-dropdown` (`100`), `--z-sticky` (`200`), `--z-modal-backdrop` (`300`), `--z-modal` (`400`), `--z-toast` (`500`).
- **Motion:**
  - Padrão: `--transition-default: 200ms cubic-bezier(0.16, 1, 0.3, 1)`.
  - Loading de imagens/conteúdo: skeleton shimmer (`.skeleton` / `.anime-card__image-skeleton`).
  - Acessibilidade: `@media (prefers-reduced-motion: reduce)` zera `--transition-default` (`0ms`) e desabilita animações decorativas.
  - Foco visível global: `:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px; }`.

---

## 4. Componentes Principais

- **Cards de Anime ([`AnimeCard.jsx`](src/components/AnimeCard.jsx)):**
  - Fundo `--color-surface`, borda `--color-border`, glow `--color-primary-glow` no hover/foco.
  - Modos de imagem `portrait` (`3/4`) e `landscape` (`16/10`), badge de Match (`--match-tier-*`), score da comunidade, badges semânticos (`ACCLAIMED`, `PERSONAL_BET`, `STRONG_CONSENSUS`, `DISCOVERY`), pílulas de gênero e destaque lateral para continuações agrupadas por franquia (`.anime-card--franchise-child`).
- **Seletor de Temas ([`ThemePicker.jsx`](src/components/ThemePicker.jsx)):**
  - `variant="grid"` em [`SettingsPage.jsx`](src/components/SettingsPage.jsx) e `variant="compact"` (popover) na top-nav de [`LoginScreen.jsx`](src/components/LoginScreen.jsx).
  - Cartões agrupados em Escuros / Claros com `role="radiogroup"` / `role="radio"`, navegação por setas + `Home`/`End`, prévia de 4 faixas (`bg`, `surface`, `primary`, `accent`) aplicando `data-palette` e `data-theme` locais.
- **Filtros & Assistente ([`FilterBar.jsx`](src/components/FilterBar.jsx), [`AssistantBox.jsx`](src/components/AssistantBox.jsx)):**
  - Busca com histórico recente em `localStorage`, filtros por gênero, formato, ano, badge, temporada, streaming e diversidade (MMR), além do assistente rápido de humor/tempo disponível.
- **Modais e Gavetas Acessíveis:**
  - Todos os modais/drawers implementam focus trap e fechamento por `Escape` via [`useModalFocusTrap.js`](src/hooks/useModalFocusTrap.js): [`AnimeDetailDrawer.jsx`](src/components/AnimeDetailDrawer.jsx) (`width: min(460px, 100%)`), [`AuthModal.jsx`](src/components/AuthModal.jsx) (`max-width: 440px`), [`LegalModal.jsx`](src/components/LegalModal.jsx), [`WrappedModal.jsx`](src/components/WrappedModal.jsx) (canvas `1200×630` com `role="img"` + `aria-label`), [`GenreOriginModal.jsx`](src/components/GenreOriginModal.jsx) e [`GenreRecommendationModal.jsx`](src/components/GenreRecommendationModal.jsx).

---

## 5. Layout e Telas

- **Landing / Login ([`LoginScreen.jsx`](src/components/LoginScreen.jsx)):**
  - Top-nav (`max-width: 960px`) com marca, login em nuvem opcional, seletor de idioma (`pt-BR`/`en`/`ja`) e `ThemePicker` compacto.
  - Hero (`max-width: 760px`) com CTA principal e botão de Modo Demonstração em 1 clique.
  - Grid de 3 cards de exemplo (`max-width: 900px`), caixa de busca com seletor de provedor (`max-width: 500px`), FAQ (`max-width: 820px`) e [`InstitutionalFooter.jsx`](src/components/InstitutionalFooter.jsx).
- **Dashboard ([`Dashboard.jsx`](src/components/Dashboard.jsx)):**
  - Container único centralizado (`max-width: 1200px`), banners contextuais (Modo Demo, conta não vinculada, Modo Offline/Stale, baixa confiança, diversidade).
  - Abas: Recomendações (`RecommendationGrid` com modos `foryou`/`pure`/`season`, grid `repeat(auto-fill, minmax(220px, 1fr))`, destaques `minmax(280px, 1fr)` e visualização em lista), Estatísticas ([`StatisticsPage.jsx`](src/components/StatisticsPage.jsx)) e Configurações ([`SettingsPage.jsx`](src/components/SettingsPage.jsx), `max-width: 820px`).

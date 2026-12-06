# Spec: Atualização do Sistema de Cores (Paleta Náutica 60-30-10)

## 1. Objetivo

Adotar a paleta náutica na proporção **60-30-10** nos temas claro e escuro, **mesclando** os novos valores aos tokens existentes de `src/index.css` (sem remover tokens em uso) e garantindo contraste WCAG 2.2 AA em todos os pares texto/fundo e componente/fundo usados pela UI.

> A troca de valores **exige** migração pontual de componentes (seção 5): hoje vários componentes fixam a cor do texto sobre fundos `--color-primary`/`--color-accent` (`#fff`, `#000`, `var(--color-ink)`, `oklch(...)`), o que quebra o contraste com a nova paleta.

## 2. Decisões

| Tema | Decisão |
| :--- | :--- |
| Tema padrão | **Escuro permanece padrão.** O seletor `:root, html[data-theme="dark"]` continua carregando o tema escuro; `html[data-theme="light"]` sobrescreve. Isso preserva o comportamento atual de `index.css:9-10`. |
| Detecção do sistema | **Sem bloco `@media (prefers-color-scheme)` no CSS.** `App.jsx`, `SettingsPage.jsx` e `ThemeToggle.jsx` já resolvem o tema via JS e sempre aplicam `data-theme` no `<html>`. |
| Estratégia | **Merge, não substituição.** Alterar apenas os valores listados e adicionar tokens novos; demais tokens (`--match-tier-*`, `--indigo*`, `--subscription-badge*`, `--badge-*`, tipografia, espaçamento etc.) permanecem intactos. |
| Formato | Hex (`#rrggbb`) para os tokens da paleta, facilitando auditoria de contraste. |

## 3. Especificação de Tokens

Contrastes calculados pela fórmula de luminância relativa WCAG 2.x. Mínimos: texto normal 4.5:1 (AA) / 7:1 (AAA); componentes de UI e texto grande 3:1 (SC 1.4.11 / 1.4.3).

### 3.1. Tema escuro (`:root, html[data-theme="dark"]`) — padrão

| Fatia | Papel | Nome | Token | Valor | Contraste |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 60% | Fundo base | Azul casco | `--color-bg` | `#0e1a2b` | — |
| 60% | Cards / modais | Azul convés | `--color-surface` | `#16253b` | — |
| 60% | Divisor decorativo | Azul escotilha | `--color-border` | `#243854` | 1.47 bg / 1.30 surface (decorativo, isento) |
| 60% | Borda de controle | Azul amarra | `--color-border-strong` *(novo)* | `#5a7391` | 3.58 bg / 3.15 surface ✅ 1.4.11 |
| 30% | Texto principal | Branco vela | `--color-ink` | `#e9f1f5` | 15.29 bg ✅ AAA |
| 30% | Texto secundário | Névoa noturna | `--color-muted` | `#94a9be` | 7.22 bg / 6.37 surface ✅ AA |
| 30% | Primária / links | Azul mar aberto | `--color-primary` | `#4da8da` | 6.60 bg / 5.82 surface ✅ AA |
| 30% | Primária hover | — | `--color-primary-hover` | `#6bb9e3` | primary-ink 8.05 |
| 30% | Primária active | — | `--color-primary-active` | `#3d95c6` | primary-ink 5.25 |
| 30% | Texto sobre primária | — | `--color-primary-ink` *(novo)* | `#0e1a2b` | 6.60 sobre `#4da8da` ✅ AA |
| 10% | Acento / CTA | Amarelo boia | `--color-accent` | `#ffc83d` | 11.31 bg (também usável como texto) |
| 10% | Acento hover | Amarelo farol | `--color-accent-hover` *(novo)* | `#ffd56b` | accent-ink 12.47 |
| 10% | Texto sobre acento | — | `--color-accent-ink` *(novo)* | `#0e1a2b` | 11.31 sobre `#ffc83d` ✅ AAA |
| 10% | Acento como texto/ícone | — | `--color-accent-text` *(novo)* | `#ffc83d` | 11.31 bg ✅ AAA |

### 3.2. Tema claro (`html[data-theme="light"]`)

| Fatia | Papel | Nome | Token | Valor | Contraste |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 60% | Fundo base | Branco vela | `--color-bg` | `#e9f1f5` | — |
| 60% | Cards / painéis | Branco espuma | `--color-surface` | `#ffffff` | — |
| 60% | Divisor decorativo | Névoa salina | `--color-border` | `#cfdbe3` | 1.23 bg / 1.41 surface (decorativo, isento) |
| 60% | Borda de controle | Cabo de aço | `--color-border-strong` *(novo)* | `#6f8499` | 3.38 bg / 3.86 surface ✅ 1.4.11 |
| 30% | Texto principal | Azul casco | `--color-ink` | `#0e1a2b` | 15.29 bg ✅ AAA |
| 30% | Texto secundário | Aço naval | `--color-muted` | `#465c73` | 6.04 bg / 6.91 surface ✅ AA |
| 30% | Primária / links | Azul maré | `--color-primary` | `#1b5276` | 7.30 bg ✅ AAA |
| 30% | Primária hover | — | `--color-primary-hover` | `#154360` | primary-ink 10.48 |
| 30% | Primária active | — | `--color-primary-active` | `#10354f` | primary-ink 12.77 |
| 30% | Texto sobre primária | — | `--color-primary-ink` *(novo)* | `#ffffff` | 8.35 sobre `#1b5276` ✅ AAA |
| 10% | Acento (fill) | Amarelo boia | `--color-accent` | `#ffc83d` | 1.35 bg / 1.55 surface ❌ **somente como fundo**, nunca como texto ou borda; botões precisam de limite ≥ 3:1 (ver 5.3) |
| 10% | Acento hover | — | `--color-accent-hover` *(novo)* | `#f5b820` | accent-ink 9.79 |
| 10% | Texto sobre acento | — | `--color-accent-ink` *(novo)* | `#0e1a2b` | 11.31 sobre `#ffc83d` ✅ AAA |
| 10% | Acento como texto/ícone | Latão bússola | `--color-accent-text` *(novo)* | `#8a5a00` | 5.18 bg / 5.93 surface ✅ AA |

### 3.3. Tokens derivados (atualizar valores, manter nomes)

| Token | Escuro | Claro |
| :--- | :--- | :--- |
| `--color-primary-glow` | `rgb(77 168 218 / 0.15)` | `rgb(27 82 118 / 0.15)` |
| `--color-primary-badge-bg` | `rgb(77 168 218 / 0.15)` | `rgb(27 82 118 / 0.12)` |

### 3.4. Tokens fora do escopo (manter como estão)

- `--color-error`, `--color-success`, `--color-warning`: manter valores atuais; validar contraste sobre os novos `--color-bg`/`--color-surface` no teste visual (seção 6) e ajustar apenas se reprovar.
- Aliases `--surface-1..3`, `--text-1/2`, `--text-primary/secondary`, `--accent`: manter, pois já apontam para os tokens base.
- `--match-tier-*`, `--indigo*`, `--subscription-badge*`, `--badge-*`: sem alteração.

## 4. Implementação de Referência (`src/index.css`)

Apenas as linhas alteradas/adicionadas; o restante de cada bloco permanece.

```css
:root,
html[data-theme="dark"] {
  color-scheme: dark;

  /* 60% — Superfícies e estrutura */
  --color-bg: #0e1a2b;
  --color-surface: #16253b;
  --color-border: #243854;
  --color-border-strong: #5a7391;

  /* 30% — Tipografia e navegação */
  --color-ink: #e9f1f5;
  --color-muted: #94a9be;
  --color-primary: #4da8da;
  --color-primary-hover: #6bb9e3;
  --color-primary-active: #3d95c6;
  --color-primary-ink: #0e1a2b;
  --color-primary-glow: rgb(77 168 218 / 0.15);
  --color-primary-badge-bg: rgb(77 168 218 / 0.15);

  /* 10% — Acentos */
  --color-accent: #ffc83d;
  --color-accent-hover: #ffd56b;
  --color-accent-ink: #0e1a2b;
  --color-accent-text: #ffc83d;

  /* ...demais tokens existentes inalterados... */
}

html[data-theme="light"] {
  color-scheme: light;

  --color-bg: #e9f1f5;
  --color-surface: #ffffff;
  --color-border: #cfdbe3;
  --color-border-strong: #6f8499;

  --color-ink: #0e1a2b;
  --color-muted: #465c73;
  --color-primary: #1b5276;
  --color-primary-hover: #154360;
  --color-primary-active: #10354f;
  --color-primary-ink: #ffffff;
  --color-primary-glow: rgb(27 82 118 / 0.15);
  --color-primary-badge-bg: rgb(27 82 118 / 0.12);

  --color-accent: #ffc83d;
  --color-accent-hover: #f5b820;
  --color-accent-ink: #0e1a2b;
  --color-accent-text: #8a5a00;

  /* ...demais tokens existentes inalterados... */
}
```

## 5. Migração de Componentes (obrigatória)

### 5.1. Texto sobre fundo primário → `var(--color-primary-ink)`

Sem esta troca, os pares reprovam: claro `#000`/`#1b5276` = 2.52, `ink`/`#1b5276` = 2.09; escuro `#fff`/`#4da8da` = 2.65.

Inventário obtido com a regex `background(-color)?:\s*[^;]*var\(--color-primary[,)]` em `src/**/*.{css,jsx}` (cobre `background-color`, fallbacks `var(--color-primary, #…)` e estilos inline). Remover também os fallbacks hex (`#6366f1`, `#0ea5e9`, `#38bdf8`, `#3b82f6`), já que o token é sempre definido.

| Arquivo | Seletor | Valor atual de `color` |
| :--- | :--- | :--- |
| `AnimeDetailDrawer.module.css` | bloco com `background: var(--color-primary, #38bdf8)` (~671) | `#000` |
| `AnimeDetailModal.module.css` | blocos com `var(--color-primary, #6366f1)` (~351, ~362) | `#ffffff` |
| `AnimeRow.module.css` | bloco com `var(--color-primary, #3b82f6)` (~197) | `#ffffff` |
| `AssistantBox.module.css` | bloco com `var(--color-primary, #0ea5e9)` (~71) | `#ffffff` |
| `AuthModal.module.css` | `.activeTab` (~108), `.submitButton` (~162) | `#000000` |
| `Dashboard.jsx` | botão `confirm-link-account-btn` (~478, inline) | `'#fff'` |
| `DecisionModal.module.css` | `.activeTab` (~106) e blocos ~240, ~283 | `#000000` |
| `GenrePillsBar.module.css` | pill ativa (~52) | `#ffffff` |
| `LoginScreen.module.css` | bloco com `var(--color-primary, #6366f1)` (~116) | `#fff` |
| `ProviderTabs.module.css` | `.tab-group--active` (~33) e texto de `.tab-btn` dentro dela | herdado — definir explicitamente |
| `SettingsPage.module.css` | bloco com `var(--color-primary, #6366f1)` (~412) | `#ffffff` |
| `FilterBar.module.css` | `.filter-toggle__track::after` (thumb, ~253) quando marcado | `background: var(--text-1)` → usar `var(--color-primary-ink)` no estado `:checked` (componente, mín. 3:1; hoje 2.34 escuro / 2.09 claro) |
| `AnimeCard.module.css` | `.anime-card__anilist-quickbtn:hover` (~159) | `#ffffff` |
| `AnimeCard.module.css` | `.anime-card__quick-action-btn:hover` (~671) | `#ffffff` |
| `AnimeDetailModal.module.css` | `.anime-modal__close:hover` (~49) | herdado — definir explicitamente |
| `AnimeDetailModal.module.css` | `.anime-modal__streaming-btn:hover` (~338) | `var(--color-bg)` |
| `AnimeDetailModal.module.css` | bloco com `background: var(--color-primary)` (~416) | `#ffffff` |
| `FilterBar.module.css` | botão com `background: var(--color-primary)` (~356) | `var(--color-ink, #0b0b0b)` |
| `GenreOriginModal.module.css` | `.genre-origin-modal__filter-btn` (~135) | `var(--color-ink)` |
| `LoginScreen.module.css` | botão principal (~181) | `oklch(0.12 0.02 240)` |
| `LoginScreen.module.css` | `.example-badge--top` (~428) | `#000000` |
| `LoginScreen.module.css` | `.example-quick-link:hover` (~475) | `#000000` |
| `LoginScreen.module.css` | `.provider-pill--active` (~687) | `var(--color-bg)` |
| `LoginScreen.module.css` | botão de submit (~764) | `oklch(0.12 0.02 240)` |
| `ResultsActions.module.css` | `.icon-btn--active` (~39) | `var(--color-ink, #0b0b0b)` |
| `SettingsPage.module.css` | `.settings-page__btn--primary` (~653) | `#fff` |
| `StatisticsView.module.css` | `.year-toggle-btn--active` (~175) | `#ffffff` |
| `TasteProfile.module.css` | `.taste-badge--filled` (~28) | `var(--color-ink)` |

Onde houver `:hover` com `background: var(--color-primary)` fixo, preferir `var(--color-primary-hover)`.

### 5.2. Acento usado como texto → `var(--color-accent-text)`

No claro, `#ffc83d` sobre `#e9f1f5` = 1.35.

| Arquivo | Linha | Atual |
| :--- | :--- | :--- |
| `GenreOriginModal.module.css` | ~123 | `color: var(--accent)` |
| `GenreRecommendationModal.module.css` | ~40 | `color: var(--accent)` |
| `StatisticsView.module.css` | ~100 | `color: var(--color-accent)` |
| `RecommendationReason.module.css` | ~133 | `color: var(--color-accent, #4ade80)` |
| `Dashboard.module.css` | ~10 | `border: 1px solid var(--accent)` (1.55 sobre surface no claro) → `--color-accent-text` |

**`FloatingRandomizerButton.module.css` (~10):** o gradiente `linear-gradient(135deg, var(--color-primary), var(--color-accent))` com `color: #ffffff` reprova nas duas pontas no escuro, e no claro mistura um extremo escuro (`#1b5276`) com um claro (`#ffc83d`), sem cor de texto que passe AA nos dois. Trocar por preenchimento sólido `--color-accent` + texto/ícone `--color-accent-ink` (hover `--color-accent-hover`).

### 5.3. Bordas e limites de controles interativos

- Inputs, selects, checkboxes, toggles e botões outline cuja borda é o único indicador visual do componente devem usar `--color-border-strong` (SC 1.4.11). `--color-border` fica restrito a divisores e contornos decorativos de cards.
- **CTAs com fundo `--color-accent` no tema claro** (1.35–1.55 contra bg/surface) precisam de `border: 1px solid var(--color-accent-text)` (5.18/5.93) para que o limite do botão atinja 3:1. No escuro a borda é dispensável (11.31).

### 5.4. Overrides manuais de tema

Revisar e, quando possível, remover overrides que passam a ser redundantes com os tokens:

- `AnimeCard.module.css`: blocos `[data-theme="light"]` (~366, ~432-452).
- `SettingsPage.module.css`: blocos `:global([data-theme="dark"])` (~215, ~223).

### 5.5. Tokens inexistentes referenciados

Estes tokens nunca foram definidos em `index.css` e sempre caem no fallback índigo/azul antigo, destoando da paleta:

| Arquivo | Linhas | Uso atual | Substituir por |
| :--- | :--- | :--- | :--- |
| `AnimeDetailModal.module.css` | ~195, ~197, ~233, ~299 | `rgba(var(--color-primary-rgb, 99, 102, 241), α)` | `--color-primary-badge-bg` (fundos) / `--color-primary-glow` (bordas, sombras) |
| `SettingsPage.module.css` | ~195, ~246, ~463 | `var(--color-primary-subtle, rgba(…))` | `--color-primary-glow` (anel de foco, ~195) / `--color-primary-badge-bg` (fundos) |

### 5.6. `theme-color` do navegador

- `index.html:11`: `<meta name="theme-color" content="#0e1117">` → `#0e1a2b`.
- Ao trocar de tema (`App.jsx`, `SettingsPage.jsx`, `ThemeToggle.jsx`), atualizar o `content` da meta para `#0e1a2b` (escuro) ou `#e9f1f5` (claro). Centralizar em um helper único para não triplicar a lógica.

### 5.7. Cores fixas (follow-up, fora deste escopo)

Há centenas de valores `#hex`/`rgba()`/`oklch()` fixos em `src/components/*.module.css` (destaques: `AnimeDetailDrawer`, `AnimeCard`, `LoginScreen`, `SettingsPage`). Abrir issue separada para migrá-los a tokens; nesta entrega, corrigir apenas os que reprovarem no teste visual da seção 6. Gradientes sem texto sobreposto (ex.: barra em `AnimeDetailDrawer.module.css` ~473) não exigem `--color-primary-ink`.

## 6. Critérios de Aceite

1. `npm run lint`, `npm run test` e `npm run build` passam.
2. Nenhum token existente removido de `src/index.css` (diff só altera valores listados e adiciona os tokens novos).
3. Sem preferência salva, o app abre no **tema escuro** (comportamento atual preservado); alternar em Configurações e no `ThemeToggle` aplica o tema claro corretamente.
4. Verificação manual/automática (axe ou Lighthouse) em **ambos os temas** nas telas `login`, `dashboard`, `settings`, `statistics` e nos modais `AnimeDetailModal`, `DecisionModal`, `WrappedModal`, `AuthModal`, sem violações de `color-contrast`.
5. Todos os itens das seções 5.1, 5.2, 5.5 e 5.6 migrados. A regex `background(-color)?:\s*[^;]*var\(--color-primary[,)]` em `src/**/*.{css,jsx}` não retorna regras com texto em cor fixa, e `--color-primary-rgb` / `--color-primary-subtle` não aparecem mais no código.
6. Estados `:hover`, `:active` e `:focus-visible` dos CTAs primários e de acento mantêm contraste ≥ 4.5:1 do texto e indicador de foco ≥ 3:1.

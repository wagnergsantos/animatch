# Roadmap: Seletor de Temas

> **Status (12/12/2026):** Fases 1, 3, 4 e 5.1 (`abyss-dark`) ✅ concluídas na Sprint 2 (`2A-1`). **Pendentes (Trilha C, condicionais):** Fase 2 (tokenização das cores fixas) e Fase 5 (paletas não azuladas).

## 1. Objetivo

Permitir que o usuário escolha entre múltiplos temas visuais (ex.: Náutica Escuro, Náutica Claro, Sakura, Cyberpunk). Cada tema é uma **unidade independente** com um único tipo (`dark` ou `light`); não é obrigatório que todo tema tenha versão clara e escura. O catálogo pode ter, por exemplo, 5 temas escuros e 3 claros.

## 2. Decisões

| Tema | Decisão |
| :--- | :--- |
| Modelo | Tema = `{ id, kind: 'dark' \| 'light', themeColor }`. Sem combinação paleta × modo. |
| Modo "Sistema" | **Removido.** O tema salvo pelo usuário é a única fonte da verdade. |
| Primeiro acesso | Sem tema salvo, `prefers-color-scheme` é lido **uma única vez** para escolher `nautical-dark` ou `nautical-light`; o resultado é gravado. |
| Atributos no `<html>` | `data-palette="<id>"` define os tokens; `data-theme="dark\|light"` é **derivado** de `kind` e preserva `color-scheme` e os overrides existentes (`AnimeCard.module.css`, `SettingsPage.module.css`). |
| Tema padrão (fallback) | `nautical-dark`, definido no bloco `:root` do `index.css`. |
| Persistência | `settings.theme` (id do tema) em `useUserSettings`, sincronizado no Supabase via `user_settings.settings` (JSONB, **sem migração SQL**). |
| `ThemeToggle` | Substituído por um **seletor compacto** (popover) na `LoginScreen`, reaproveitando o mesmo componente do seletor de Configurações. Usuários deslogados não acessam Configurações. |
| Seletores CSS | Blocos de tema usam `[data-palette="<id>"(` **sem `html`**, para que cartões de prévia com `data-palette` local recebam os tokens. Tokens dependentes apenas de `kind` (`--match-tier-*`, `--indigo*`, `--subscription-badge*`, `--badge-*`) ficam em `[data-theme="dark"(` / `[data-theme="light"(` e são herdados por qualquer tema do mesmo tipo. |
| Anti-flash | Script externo síncrono `public/theme-init.js`, compatível com a CSP atual (`script-src 'self'` em `index.html` e `public/_headers`). Sem script inline nem hash. |

## 3. Estado Atual (referência)

- `src/lib/theme.js`: `THEME_COLORS` com `dark`/`light`; `resolveTheme()` trata `system`; `applyThemeToDocument()` aplica `data-theme` e `meta[name="theme-color"(`.
- `src/hooks/useUserSettings.js:14`: `DEFAULT_SETTINGS.theme = 'dark'`.
- **Estado duplicado:** além de `settings.theme`, `App.jsx:71`, `SettingsPage.jsx:200-211` e `ThemeToggle.jsx:9-21` leem/gravam `localStorage['animatch_theme'(` (`STORAGE_KEYS.THEME`) de forma independente.
- `src/components/SettingsPage.jsx:628-663`: controle segmentado Claro/Escuro/Sistema.
- `src/components/ThemeToggle.jsx`: usado em `LoginScreen.jsx:163`, alterna claro/escuro.
- `index.html`: sem script antes do React → *flash* do tema escuro para quem usa o claro.
- ~600 cores fixas (`#hex`, `rgba()`, `oklch()`) em `src/components/*.module.css` (maiores: `AnimeDetailDrawer` 109, `AnimeCard` 92, `LoginScreen` 50, `AnimeRow` 43, `SettingsPage` 42).

## 4. Fases

### Fase 1 — Fundação (sem mudança visual)

1. **Registro de temas** em `src/lib/theme.js`:
   ```js
   export const THEMES = {
     'nautical-dark':  { kind: 'dark',  themeColor: '#0e1a2b' },
     'nautical-light': { kind: 'light', themeColor: '#e9f1f5' },
   }
   export const DEFAULT_THEME = 'nautical-dark'
   ```
   - `resolveThemeId(value)`: normaliza valores legados (ver item 3) e ids desconhecidos → `DEFAULT_THEME`.
   - `applyThemeToDocument(id)`: aplica `data-palette`, `data-theme` (de `kind`) e `theme-color`.
   - Remover `resolveTheme('system')` e o listener de `matchMedia` em `SettingsPage.jsx`.
2. **Fonte única de estado:** `settings.theme` passa a ser o único estado. `App.jsx` aplica o tema e espelha o id em `STORAGE_KEYS.THEME` (usado apenas pelo script anti-flash). `SettingsPage` e `ThemeToggle` deixam de ler/gravar essa chave diretamente.
3. **Migração de valores legados** (local e nuvem, na leitura em `useUserSettings`):
   | Valor salvo | Novo id |
   | :--- | :--- |
   | `'dark'` | `nautical-dark` |
   | `'light'` | `nautical-light` |
   | `'system'` | `prefers-color-scheme` no momento da migração → `nautical-light` / `nautical-dark` |
   | ausente / inválido | ver ordem de precedência abaixo |

   **Ordem de precedência na migração única** (importante para visitantes: hoje `ThemeToggle` e `SettingsPage` gravam só em `animatch_theme`, enquanto `useUserSettings` lê apenas `animatch_settings`, que pode não existir ou ter o padrão `theme: 'dark'`):
   1. `animatch_theme` (`STORAGE_KEYS.THEME`), se contiver um valor legado ou id válido;
   2. `settings.theme` de `animatch_settings` / nuvem, se for um id válido ou valor legado;
   3. `prefers-color-scheme` (regra de primeiro acesso).

   Para usuários logados, o valor da nuvem prevalece após o login, como já acontece hoje. O valor migrado é gravado de volta (`animatch_settings` e `animatch_theme`) para não repetir a conversão.
4. **CSS:** renomear os blocos de `index.css` para `:root, [data-palette="nautical-dark"(` e `[data-palette="nautical-light"(` (**sem `html`**, ver seção 2). Mover para `[data-theme="dark"(` / `[data-theme="light"(` os tokens que dependem apenas de `kind` (`--match-tier-*`, `--indigo*`, `--subscription-badge*`, `--badge-*`), mantendo o escuro também em `:root`.
5. **Script anti-flash** em `public/theme-init.js`, carregado de forma **síncrona** no `<head>` de `index.html` com `<script src="/theme-init.js"></script>`, antes do CSS e do bundle. Passa na CSP `script-src 'self'` sem hash.
   - Lê `localStorage['animatch_theme'(`, aplica `data-palette`/`data-theme` e `theme-color`. Também converte `'dark'`/`'light'` legados; `'system'` resolve com `prefers-color-scheme`.
   - Contém o mapa mínimo `id → kind/themeColor`, duplicado de `THEMES`. Um teste vitest deve garantir que os dois mapas fiquem sincronizados.
   - Envolver tudo em `try/catch` (localStorage bloqueado não pode quebrar a página).
6. **Tokens de status em hex:** converter `--color-error`, `--color-success` e `--color-warning` dos temas náuticos (`index.css:30-32`, `148-150`) de `oklch()` para hex, pré-requisito do parser da Fase 3.

**Pronto quando:** comportamento visual idêntico ao atual; testes de `useUserSettings` cobrem a migração dos três valores legados e o caso do visitante que só tem `animatch_theme`; sem flash ao recarregar no tema claro.

### Fase 2 — Tokenização das cores fixas (pré-requisito para paletas não azuladas)

1. Migrar cores fixas dos `*.module.css` para tokens de `index.css` (spec `docs/archive/spec-melhoria-sistema-cores.md`, seção 5.7), priorizando por volume: `AnimeDetailDrawer`, `AnimeCard`, `LoginScreen`, `AnimeRow`, `SettingsPage`.
2. Criar tokens semânticos onde faltar (ex.: `--color-overlay`, `--color-scrim`, `--color-chart-*`, `--color-shadow`) em vez de reaproveitar tokens com papel diferente.
3. **Consolidação cromática nos cards** (reduzir competição de famílias de cor sobre a paleta ativa):
   - **Match tiers:** derivar uma única vez no `:root` a partir dos tokens semânticos do tema via `var()` + `color-mix(in srgb, ...)` (`--match-tier-top` → `--color-success`, `--match-tier-high` → `--color-primary`, `--match-tier-mid` → `--color-warning`), herdando automaticamente em qualquer tema novo sem repetir nos blocos `[data-palette(` (já blindados pelo teste de `error/success/warning` na Fase 3).
   - **Provider pills (no card):** migrar de cores fixas de marca para `--color-primary-badge-bg` (ou `color-mix`) + texto `--color-primary` (hover `--color-primary` / `--color-primary-ink`).
   - **Subscription ("Na sua assinatura"):** substituir `--subscription-badge*` por `--color-primary-badge-bg` + texto `--color-primary` (preservando a proporção 60-30-10 sem inflacionar `--color-accent`).
   - **Franchise badge:** substituir `--indigo*` por tratamento neutro (`--color-surface` + `--color-border` + `--color-muted`/`--color-ink`), removendo `--indigo*` e `--subscription-badge*` de `index.css`.
4. **Fora do escopo de tokenização:** logos de marca de terceiros (provedores/streamings) e, provisoriamente, os 4 badges de categoria (`--badge-acclaimed`, `--badge-personal-bet`, `--badge-consensus`, `--badge-discovery`) — decidir na revisão visual se ficam como exceção semântica documentada ou se também são reduzidos à paleta do tema.
5. Remover overrides `[data-theme="light"(` que se tornarem redundantes.

**Pronto quando:** a regex `#[0-9a-fA-F({3,8}\b|rgba?\(\s*\d|oklch\(` nos `*.module.css` retorna apenas exceções documentadas.

### Fase 3 — Contrato de tokens e teste de contraste

1. Definir a **lista obrigatória de tokens** que todo tema precisa declarar (`--color-bg`, `--color-surface`, `--color-border`, `--color-border-strong`, `--color-ink`, `--color-muted`, `--color-primary(-hover|-active|-ink|-glow|-badge-bg)`, `--color-accent(-hover|-ink|-text)`, `--color-error|success|warning`, mais os criados na Fase 2).
2. Teste vitest (`src/lib/theme.contrast.test.js`) que, para **cada tema** em `THEMES`:
   - lê os valores do bloco `[data-palette="<id>"(` de `index.css`;
   - falha se faltar algum token obrigatório;
   - valida os mínimos WCAG 2.2:
     | Par | Mínimo |
     | :--- | :--- |
     | `ink` / `bg`, `ink` / `surface` | 4.5 |
     | `muted` / `bg`, `muted` / `surface` | 4.5 |
     | `primary` / `bg`, `primary` / `surface` (texto de link) | 4.5 |
     | `error`, `success`, `warning` / `bg`, `surface` | 4.5 |
     | `primary-ink` / `primary`, `primary-hover`, `primary-active` | 4.5 |
     | `accent-ink` / `accent`, `accent-hover` | 4.5 |
     | `accent-text` / `bg`, `accent-text` / `surface` | 4.5 |
     | `border-strong` / `bg`, `border-strong` / `surface` | 3.0 |
   - valida que `kind` corresponde à luminância do `--color-bg` (escuro < 0.2, claro > 0.5).
3. Exige que os tokens de tema sejam hex para o parser do teste.

**Pronto quando:** o teste roda no CI (`npm run test`) e passa para os dois temas náuticos.

### Fase 4 — Seletor na UI

1. **Configurações** (`SettingsPage.jsx`): substituir o controle segmentado por uma grade de cartões de tema agrupada em **Escuros** e **Claros**.
   - Cada cartão mostra nome e prévia (faixas de `bg`, `surface`, `primary`, `accent`) usando os tokens do próprio tema. O cartão recebe `data-palette="<id>"` **e** `data-theme="<kind>"` locais, para herdar também os tokens dependentes de `kind`.
   - `role="radiogroup"` com `role="radio"` / `aria-checked`, navegação por setas, foco visível.
   - Aplicação imediata ao selecionar (preview ao vivo) e persistência via `updateSetting('theme', id)`.
   - Extrair a grade para um componente reutilizável (`ThemePicker`) com variantes `grid` (Configurações) e `compact` (LoginScreen).
2. **LoginScreen:** substituir o `ThemeToggle` pelo `ThemePicker` em modo `compact`: um botão de ícone que abre um popover com a lista de temas agrupada em Escuros/Claros.
   - Popover acessível: `aria-expanded`/`aria-haspopup`, fecha com `Escape` e clique fora, devolve o foco ao botão.
   - Persiste pelo mesmo caminho de Configurações (`updateSetting('theme', id)`); visitantes gravam em `animatch_settings` local, e o valor sobe para a nuvem após o login.
   - Remover `ThemeToggle.jsx` e `ThemeToggle.test.jsx`.
3. **i18n** (`pt-BR`, `en`, `ja`), usar a skill `i18n-tools` e `npm run check:i18n`:
   - remover `settings.theme_light`, `settings.theme_dark`, `settings.theme_system`;
   - adicionar `settings.theme_group_dark`, `settings.theme_group_light` e `themes.<id>.name` para cada tema.

**Pronto quando:** usuário troca de tema em Configurações, o tema persiste após reload e login em outro dispositivo; E2E Playwright cobre a troca e a persistência.

### Fase 5 — Novos temas

Para cada tema novo:
1. Adicionar entrada em `THEMES` e no mapa de `public/theme-init.js`.
2. Adicionar bloco `[data-palette="<id>"(` em `index.css` com todos os tokens obrigatórios; os tokens de `kind` são herdados de `[data-theme="<kind>"(`.
3. Adicionar `themes.<id>.name` nos três locales.
4. Rodar o teste de contraste (Fase 3) e uma verificação visual (axe/Lighthouse) nas telas `login`, `dashboard`, `settings`, `statistics` e nos modais principais.

Candidatos iniciais (a definir): Sakura (claro), Cyberpunk (escuro), Matcha (claro), Midnight (escuro).

### 5.1. Temas reaproveitados da paleta anterior (OKLCH ciano/âmbar)

A paleta usada antes da Náutica (`git log -- src/index.css`) foi a base de onde saíram as cores fixas dos componentes. Por isso ela **não depende da Fase 2** e pode entrar logo após a Fase 4. Valores convertidos de OKLCH para hex e contrastes calculados (WCAG 2.x).

#### `abyss-dark` — Abissal (escuro, quase preto, ideal para OLED)

| Token | Valor | Origem | Contraste |
| :--- | :--- | :--- | :--- |
| `--color-bg` | `#020202` | anterior | — |
| `--color-surface` | `#07090b` | anterior | — |
| `--color-border` | `#141618` | anterior | decorativo |
| `--color-border-strong` | `#5b5e60` | **novo** | 3.18 bg / 3.05 surface |
| `--color-ink` | `#e5e8eb` | anterior | 16.93 bg |
| `--color-muted` | `#7e8183` | anterior | 5.27 bg / 5.09 surface |
| `--color-primary` | `#00bcbc` | anterior | 8.89 bg / 8.51 surface |
| `--color-primary-hover` | `#00d1d2` | **novo** | primary-ink 10.92 |
| `--color-primary-active` | `#00a7a7` | **novo** | primary-ink 7.00 |
| `--color-primary-ink` | `#020202` | **novo** | 8.89 |
| `--color-accent` | `#d79628` | anterior | 8.21 bg |
| `--color-accent-hover` | `#eba941` | **novo** | accent-ink 10.16 |
| `--color-accent-ink` | `#020202` | **novo** | 8.21 |
| `--color-accent-text` | `#d79628` | **novo** | 8.21 bg / 7.87 surface |
| `--color-error` | `#e94646` | anterior | 5.36 bg |
| `--color-success` | `#22c373` | anterior | 9.01 bg |
| `--color-warning` | `#eab532` | anterior | 11.02 bg |

`themeColor`: `#020202`.

#### `abyss-light` — Abissal Claro (opcional)

> Fundo muito próximo do Náutica Claro (`#eff2f5` vs. `#e9f1f5`); a diferenciação vem só do ciano/âmbar. Incluir apenas se a prévia no seletor mostrar distinção suficiente.

| Token | Valor | Origem | Contraste |
| :--- | :--- | :--- | :--- |
| `--color-bg` | `#eff2f5` | anterior | — |
| `--color-surface` | `#ffffff` | anterior | — |
| `--color-border` | `#d5d8da` | anterior | decorativo |
| `--color-border-strong` | `#7b8186` | **novo** | 3.51 bg / 3.94 surface |
| `--color-ink` | `#080c0f` | anterior | 17.52 bg |
| `--color-muted` | `#484e52` | anterior | 7.52 bg / 8.44 surface |
| `--color-primary` | `#007272` | **ajustado** (era `#008282`, 4.01 ❌) | 5.12 bg / 5.75 surface |
| `--color-primary-hover` | `#006262` | **novo** | primary-ink 7.18 |
| `--color-primary-active` | `#005959` | **novo** | primary-ink 8.16 |
| `--color-primary-ink` | `#ffffff` | **novo** | 5.75 |
| `--color-accent` | `#916100` | **ajustado** (era `#986600`, 4.47 ❌) | 4.78 bg / 5.37 surface |
| `--color-accent-hover` | `#7e5400` | **novo** | accent-ink 6.66 |
| `--color-accent-ink` | `#ffffff` | **novo** | 5.37 |
| `--color-accent-text` | `#916100` | **novo** | 4.78 bg / 5.37 surface |
| `--color-error` | `#d40924` | anterior | 4.84 bg |
| `--color-success` | `#007742` | **ajustado** (era `#00884d`, 4.04 ❌) | 5.03 bg |
| `--color-warning` | `#7e5e00` | **ajustado** (era `#b48700`, 2.92 ❌) | 5.36 bg |

`themeColor`: `#eff2f5`.

Diferente da Náutica Clara, aqui o acento é escuro e usado com texto branco. O contrato de tokens (Fase 3) cobre os dois casos, porque valida `accent-ink` sobre `accent` em vez de assumir uma cor.

Para os dois temas, `--color-primary-glow` e `--color-primary-badge-bg` usam o `primary` com alfa 0.15 / 0.12. Os demais tokens (`--match-tier-*`, `--badge-*`, `--indigo*`) seguem os valores anteriores do mesmo `kind`.

## 5. Dependências entre Fases

```
Fase 1 ──► Fase 3 ──► Fase 4 ──► Fase 5
Fase 2 ─────────────────────────► Fase 5
```

- A Fase 4 pode ser entregue só com os dois temas náuticos.
- Os temas Abissal (5.1) não dependem da Fase 2 e podem entrar logo após a Fase 4.
- A Fase 2 é obrigatória antes de temas com matiz diferente do azul (Sakura, Matcha); temas azulados/neutros podem entrar antes.

## 6. Critérios de Aceite Globais

1. `npm run lint`, `npm run test`, `npm run build` e `npm run check:i18n` passam.
2. Usuários existentes com `'dark'`, `'light'` ou `'system'` salvos são migrados sem perder a aparência atual.
3. Nenhum *flash* de tema incorreto ao recarregar a página.
4. Nenhuma violação de `color-contrast` (axe) em nenhum tema.
5. `STORAGE_KEYS.THEME` só é escrito por um único ponto (`App.jsx` ou `theme.js`).

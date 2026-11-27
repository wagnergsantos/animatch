# AniMatch — Sugestões Priorizadas (pós-revisão v0 → v1 → v2)

> Baseado na análise dos mockups `AniMatch — Mockup v0 (Versão Atual)`,
> `AniMatch — Mockup de Recomendações` (v1) e `AniMatch — Mockup de Recomendações v2`.
> Itens marcados com `[prod]` serão resolvidos na versão definitiva — mantidos aqui
> como lembrete de verificação antes do go-live.

---

## Decisões já tomadas (não reabrir)

- [x] **Remover "Ocultar"** — o AniMatch é só-leitura sobre AniList/Kitsu/MAL; ocultar criaria expectativa falsa de alteração no provedor. Feedback negativo futuro, se existir, será explícito ("Não me interessa" + motivo), sem prometer sync.
- [x] **Não usar o termo "MMR"** na UI — termo interno do algoritmo. Linguagem do usuário: "variedade" / "balanceado".
- [x] Manter fallback de capa por gradiente (hash) — funciona bem como placeholder.

---

## P0 — Coerência do produto

- [ ] **Modelo de score unificado**: nota prevista na escala do usuário como métrica **primária** ("★ 8.5 pra você"); Match % como **secundária** (tier pequeno ao lado). Eliminar a terceira nota solta ("8.3/10" da v0). Definir em glossário interno o que cada número significa.
- [ ] **Fallback touch para ações rápidas** (Similares / Franquia / provedor): `@media (hover: none)` deixa as ações sempre visíveis; alternativa: botão "⋯" com mini-menu. Hoje hover é o único caminho.
- [ ] **[prod]** Fechar drawer com `Esc`, foco inicial no botão fechar, foco retorna ao card ao fechar (focus trap leve).
- [ ] **[prod]** Auditoria de contraste no tema claro + estados de foco visíveis em todos os controles interativos.
- [ ] **Bloco de franquia sem quebrar o grid**: `grid-column: 1 / -1` para o bloco expandido, ou lista de filhos dentro do próprio drawer com mini-carrossel.

## P1 — Polimento

- [ ] **Undo/snackbar** para qualquer ação destrutiva futura (ex.: "Não me interessa" → snackbar "Desfazer").
- [ ] **[prod]** Persistência de estado (filtros, tema, visão ativa) em `localStorage`.
- [ ] **Tiers de Match com escala de cor** (90+ verde, 80–89 azul, 70–79 âmbar) em vez do binário atual.
- [ ] **Legenda dos selos**: o que é "Joia Rara"? "Popular"? Tooltip ou seção "Como recomendamos".
- [ ] **Explicar a variação no modo Descobrir**: quando o balanceamento reordenar o feed, nota sutil ("reordenado para variar suas recomendações").
- [ ] **Toolbar de filtros sticky** ao rolar.
- [ ] Reintroduzir **ordenação "Título A–Z"** (existia na v0, sumiu na v1/v2).
- [ ] **Visão "Da temporada"**: mostrar estúdio, dia de exibição e episódios exibidos até agora.
- [ ] **Drawer — conectar explicação à realidade do usuário**: ao lado da barra "Proximidade com {âncora}", mostrar a nota que o usuário deu à âncora ("você deu 9/10 a Black Clover").
- [ ] **[prod]** Debounce na busca; busca por gênero/estúdio como nice-to-have.

## P2 — Diferenciais

- [ ] **Skeletons** de carregamento nos grids/carrosséis.
- [ ] **Onboarding de termos**: tooltip curto na primeira aparição de "Nota prevista", "Afinidade", "Variedade", "Na sua assinatura".
- [ ] **CTA sazonal "Compartilhar Wrapped"** (existia no header da v0, sumiu) — pico de engajamento natural no fim do ano.
- [ ] **Assistente com feedback de contagem** ("3 opções cabem em uma noite") para reforçar que o filtro de tempo funcionou.
- [ ] **[prod]** Tratamento de erro/estado vazio com CTA ("ajustar filtros") além do texto atual.

---

## Checklist de go-live (sintetizando os `[prod]`)

- [ ] Esc fecha drawer + gerenciamento de foco
- [ ] Tema claro com contraste validado (WCAG AA)
- [ ] Foco visível em todos os controles
- [ ] Estado persistido entre sessões
- [ ] Busca com debounce
- [ ] Estado vazio com ação de recuperação
- [ ] Score: uma métrica primária, uma secundária, sem números órfãos

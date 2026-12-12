# Roadmap — Performance & Rendering Progressivo (AniMatch)

**Repositório:** wagnergsantos/animatch
**Atualizado em:** 12/12/2026 (baseline A0 concluído em `vite preview` — Gates G1 e G2 aprovados)
**Status:** Fases A0, A1, A2, A4, B2 e B4 concluídas — **G1 (`A3`)** promovido para a **Janela pré-B1** em [roadmap_ordem_execucao.md](../roadmap_ordem_execucao.md); **G2 (`C1` Web Worker)** mantido na **Trilha C pós-lançamento**.

---

## 1. Status Consolidado

| Item | Tipo | Status | Notas |
|---|---|---|---|
| **A0** Instrumentação de performance (`src/lib/perfMarks.js`) | perf/infra | ✅ Concluído (09/12/2026) | Baseline preenchido via `vite preview` + CDP (CPU 4x + Fast 4G) |
| **A1** Hook `useProgressiveRecommendationPipeline` | perf | ✅ Concluído | `9cc563a`, fix `5def15d` |
| **A2** `RecommendationGrid` em 2 passes | perf/ui | ✅ Concluído | `9cc563a` |
| **A4** Priorização de imagens (`preconnect` + `fetchPriority="high"`) | perf | ✅ Concluído | `AnimeCard`, `AnimeRow`, `index.html` |
| **B2** Motion e `:focus-visible` no card (`prefers-reduced-motion`) | a11y/ui | ✅ Concluído | `AnimeCard.module.css` |
| **B4** Acessibilidade nos filtros + `aria-live` de resultados | a11y | ✅ Concluído | `FilterBar.jsx`, `RecommendationGrid.jsx` |
| **A3** Cache de recomendações pontuadas em IndexedDB | perf | ✅ Gate G1 Aprovado | Mediana `phase2`: 781–1720ms (> 100ms); promovido para a Janela pré-B1 (`PB-3`) |
| **C1** Web Worker para scoring (Phase 2) | perf | ✅ Gate G2 Aprovado | Mediana `phase1`: 232–402ms (> 200ms) + 4–7 Long Tasks > 50ms; entra na Trilha C |
| ~~B1~~ Destaque "Top Match" para scores ≥ 8.5 | ui | ❌ Descartado | Selo removido intencionalmente; substituído pelos tiers de Match da repaginada v3 |
| ~~B3~~ Letter-spacing `-0.05em` em headings | ui | ❌ Descartado | Premissa não conferia com o código |

```mermaid
flowchart LR
  A0["A0 Medições (PERF_BASELINE)"] --> G1{"Phase 2 > 100ms?"}
  G1 -->|sim| A3["A3 Cache de recomendações (IDB)"]
  G1 -->|não| SKIP["A3 adiado"]
  A0 --> G2{"Phase 1 > 200ms ou Long Task > 50ms?"}
  G2 -->|sim| C1["C1 Web Worker"]
  G2 -->|não| SKIP2["C1 descartado"]
```

---

## 2. Protocolo e Baseline de Medição (A0)

### Como ativar
Em `npm run dev`, os logs `[perf] phase1: Xms` aparecem automaticamente no console.
Em produção/auditoria:
```javascript
localStorage.setItem('animatch_debug_perf', '1')
location.reload()
```
No Chrome DevTools > **Performance** > trilha **Timings**: `animatch:phase1` e `animatch:phase2`.

### Protocolo padronizado
- **Perfil:** Chrome DevTools com **CPU Throttling 4x** + **Network Fast 4G**.
- **Cenário A:** Conta AniList com **500+** entradas.
- **Cenário B:** Conta Ensemble com **~1.000** entradas combinadas.
- **Execuções:** 5 cold (cache limpo) e 5 warm (cache de listas ativo no IndexedDB). Registrar mediana.

### Tabela de medições

#### Cenário A: Single Provider (AniList 550 animes: 250 completed + 300 planning)

| Execução | Phase 1 Cold (ms) | Phase 2 Cold (ms) | Phase 1 Warm (ms) | Phase 2 Warm (ms) | Long Task >50ms? |
|---|---|---|---|---|---|
| Run 1 | 682.7 | 845.1 | 225.0 | 843.9 | Sim (6 tasks, max 2564ms) |
| Run 2 | 278.6 | 797.4 | 386.9 | 1045.6 | Sim (5–6 tasks, max 2272ms) |
| Run 3 | 214.6 | 774.7 | 231.6 | 692.1 | Sim (5 tasks, max 2046ms) |
| Run 4 | 237.5 | 627.0 | 202.0 | 747.0 | Sim (5 tasks, max 1904ms) |
| Run 5 | 313.4 | 913.2 | 242.2 | 781.4 | Sim (5–7 tasks, max 2607ms) |
| **MEDIANA** | **278.6** | **797.4** | **231.6** | **781.4** | **Sim (5–7 tasks)** |

#### Cenário B: Ensemble (Multi-provider 1.000 animes: AniList 500 + MAL 500)

| Execução | Phase 1 Cold (ms) | Phase 2 Cold (ms) | Phase 1 Warm (ms) | Phase 2 Warm (ms) | Long Task >50ms? |
|---|---|---|---|---|---|
| Run 1 | 457.8 | 1719.7 | 501.9 | 1504.0 | Sim (5 tasks, max 5035ms) |
| Run 2 | 354.5 | 1508.6 | 318.1 | 1559.5 | Sim (4–5 tasks, max 5254ms) |
| Run 3 | 318.2 | 1856.2 | 473.8 | 1386.8 | Sim (4 tasks, max 5748ms) |
| Run 4 | 367.0 | 2004.2 | 402.1 | 1509.9 | Sim (4 tasks, max 4905ms) |
| Run 5 | 374.1 | 1454.0 | 353.9 | 1368.2 | Sim (4 tasks, max 4965ms) |
| **MEDIANA** | **367.0** | **1719.7** | **402.1** | **1504.0** | **Sim (4–5 tasks)** |

### Gates de decisão (09/12/2026 — `vite preview` + CDP CPU 4x + Fast 4G)

| Gate | Critério | Mediana Medida | Decisão |
|---|---|---|---|
| **Gate G1 (Cache A3)** | Mediana `phase2` > 100ms (throttled 4x) | 781.4–797.4ms (Cen. A) / 1504.0–1719.7ms (Cen. B) | [x] **Aprovado para A3** / [ ] Descartado |
| **Gate G2 (Worker C1)** | Mediana `phase1` > 200ms ou Long Task > 50ms | `phase1` 231.6–402.1ms + 4–7 Long Tasks > 50ms | [x] **Aprovado para C1** / [ ] Descartado |

### Notas adicionais da Sprint 0b (`vite preview`)

#### Cenário C: Kitsu Real (`wagnergsantos`, API real — `vite preview` + CPU 4x + Fast 4G)

| Execução | Wall Cold (ms) | API Total (ms) | Phase 1 Cold (ms) | Phase 2 Cold (ms) | Wall Warm (ms) | Phase 1 Warm (ms) | Phase 2 Warm (ms) | Long Tasks >50ms |
|---|---|---|---|---|---|---|---|---|
| Run 1 | 16910 | 9997.6 | 702.1 | 1388.4 | 4776 | 697.9 | 1042.6 | Sim (5–9 tasks) |
| Run 2 | 14481 | 9638.7 | 521.5 | 1025.6 | 4803 | 502.3 | 1022.7 | Sim (5–8 tasks) |
| Run 3 | 14259 | 8942.4 | 443.7 | 1001.8 | 5358 | 674.3 | 1078.5 | Sim (6–8 tasks) |
| Run 4 | — | — | — | — | 4937 | 544.8 | 1085.4 | Sim (5 tasks) |
| Run 5 | — | — | — | — | 4602 | 564.0 | 997.2 | Sim (5 tasks) |
| **MEDIANA** | **14481** | **9638.7** | **521.5** | **1025.6** | **4803** | **564.0** | **1042.6** | **Sim (5–9 tasks)** |

- **Waterfall Kitsu (revalidado em prod):** `/users` `276–655ms` → `/library-entries` pág. 1 **`8.06–8.70s`** (88% do tempo de API por causa dos 4 `include` sem sparse `fields[...]`) → pág. 2 `615–891ms`. Cachear `username → userId` economiza ~0.3–0.6s; o ganho principal (5–7s) está em enxugar `fields[...]` / `include` na pág. 1.
- **Duplo disparo de `phase1` confirmado em produção:** `phase1Count: 2` em 100% dos runs do AniList e do Kitsu.
- **Smoke check CSP + SW:** `0` erros de console (zero violação de CSP) e Service Worker `/sw.js` ativo.
- **Posters `large` vs `medium` e chunks:** em build de produção (`dist/`), o peso de chunks é bem menor que em dev (`vendor-supabase` `57 KB` gz, `Dashboard` `47 KB` gz, `feature-recommender` `12.9 KB` gz); prioridade pós-lançamento segue: (1) Kitsu sparse `fields`/`include`, (2) eliminar duplo render/duplo `phase1`, (3) A3/C1 (G1+G2 aprovados), (4) posters `medium` nos cards MAL/Kitsu.

---

## 3. A3: Cache de Recomendações em IndexedDB (condicional ao Gate G1)

### Objetivo
Ao reabrir o app com a mesma lista, pular Phase 2 e exibir a lista completa já pontuada.

### Decisões arquiteturais
- **Store dedicada** `recommendations` no IndexedDB (`DB_VERSION` 1 → 2) — não compartilhar LRU com `anime_lists`.
- **Chave:** `recs:<scope>:<entriesHash>:<RECOMMENDER_VERSION>:<optionsHash>:<genre>`
  - `entriesHash`: FNV-1a 32-bit sobre string ordenada de `${media.id}:${status}:${score}:${progress}` (sem username/PII).
  - `RECOMMENDER_VERSION`: constante inteira em `src/logic/recommender.js`, incrementada a cada mudança de fórmula.
  - `optionsHash`: hash de `JSON.stringify(recommenderOptions)`.
- **Valor:** base pontuada enriquecida **sem** filtros secundários e **sem** boosts voláteis (`applyStreamingBoost`, `applyMultiPresenceBoost` seguem em memória).
- **Sem** espelho em `localStorage` (500+ itens estouram cota de 5MB); se IDB indisponível, segue pipeline normal.
- **Política:** TTL **24h**, LRU máx. **5 entradas** por `timestamp`, `clearAllLocalData()` limpa a store (LGPD). Mudança de `sortBy` nunca invalida.
- **Corrida:** flag `settledRef` descarta cache se Phase 2 terminar antes; cleanup cancela ambos.

### Arquivos previstos
- `src/cache/recommendationCache.js` (novo)
- `src/cache/idbCache.js` (`DB_VERSION` 2, nova store, `clearAllLocalData`)
- `src/lib/storageKeys.js` (`IDB_CONFIG.RECS_STORE`)
- `src/logic/recommender.js` (`export const RECOMMENDER_VERSION`)
- `src/hooks/useProgressiveRecommendationPipeline.js`

### Critérios de aceite
- [ ] Hit de cache elimina Phase 2 (verificado via `perfMarks`)
- [ ] Adicionar 1 anime à lista ou bump de `RECOMMENDER_VERSION` → miss
- [ ] Trocar filtro de formato/ano/busca → hit (filtro em memória)
- [ ] IDB indisponível → fallback transparente sem erro
- [ ] `clearAllLocalData` limpa `recommendations`; upgrade v1 → v2 preserva `anime_lists`

---

## 4. C1: Web Worker para Scoring (condicional ao Gate G2)

### Quando implementar
Somente se A0 comprovar `phase1` > 200ms ou long tasks > 50ms em mobile throttled. O scoring é $O(N)$ linear (~2–4ms em desktop) e `postMessage` + `structuredClone` custa ~1–3ms.

### Desenho resumido
- `src/workers/scoring.worker.js` (novo): importa `recommender.js`, recebe `{ entries, genre, options }`.
- `src/hooks/useScoringWorker.js` (novo): wrapper com fallback síncrono (`setTimeout`) para jsdom/navegadores sem `Worker`.
- Vite: `new Worker(new URL('../workers/scoring.worker.js', import.meta.url), { type: 'module' })`.
- Calcula **apenas** Phase 2 (Phase 1 segue síncrona). Cancelamento via `requestId` incremental.
- Validar `worker-src 'self'` na CSP de `index.html`.

### Critérios de aceite
- [ ] Zero long tasks > 50ms durante Phase 2 (4x throttle)
- [ ] Paridade exata com pipeline síncrono
- [ ] Testes passam em jsdom via fallback

---

## 5. Referências
- Ordem de execução consolidada: [roadmap_ordem_execucao.md](../roadmap_ordem_execucao.md)
- Motor de recomendação (item 4.2): [ROADMAP_SCORING_ENGINE.md](./scoring-engine.md)
- Spec arquivada A1/A2: [archive/PHASE_A1_A2_SPEC.md](../archive/PHASE_A1_A2_SPEC.md)

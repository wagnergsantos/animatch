# Roadmap — Performance & Rendering Progressivo (AniMatch)

**Repositório:** wagnergsantos/animatch
**Consolidado em:** 05/12/2026 (mescla de `roadmap_design.md`, `PHASE_A3_B_C_SPEC.md` e `PERF_BASELINE.md`)
**Status:** Fases A0, A1, A2, A4, B2 e B4 concluídas — Aguardando medições G1/G2 para decisão de A3 e C1.

---

## 1. Status Consolidado

| Item | Tipo | Status | Notas |
|---|---|---|---|
| **A0** Instrumentação de performance (`src/lib/perfMarks.js`) | perf/infra | ✅ Código pronto / ⏳ Medição pendente | Falta preencher a tabela de baseline abaixo |
| **A1** Hook `useProgressiveRecommendationPipeline` | perf | ✅ Concluído | `9cc563a`, fix `5def15d` |
| **A2** `RecommendationGrid` em 2 passes | perf/ui | ✅ Concluído | `9cc563a` |
| **A4** Priorização de imagens (`preconnect` + `fetchPriority="high"`) | perf | ✅ Concluído | `AnimeCard`, `AnimeRow`, `index.html` |
| **B2** Motion e `:focus-visible` no card (`prefers-reduced-motion`) | a11y/ui | ✅ Concluído | `AnimeCard.module.css` |
| **B4** Acessibilidade nos filtros + `aria-live` de resultados | a11y | ✅ Concluído | `FilterBar.jsx`, `RecommendationGrid.jsx` |
| **A3** Cache de recomendações pontuadas em IndexedDB | perf | 🟡 Condicional (Gate G1) | Só implementar se `phase2` > 100ms throttled |
| **C1** Web Worker para scoring (Phase 2) | perf | ⚪ Condicional (Gate G2) | Só implementar se `phase1` > 200ms ou long task > 50ms |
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

#### Cenário A: Single Provider (AniList 500+ animes)

| Execução | Phase 1 Cold (ms) | Phase 2 Cold (ms) | Phase 1 Warm (ms) | Phase 2 Warm (ms) | Long Task >50ms? |
|---|---|---|---|---|---|
| Run 1 | - | - | - | - | - |
| Run 2 | - | - | - | - | - |
| Run 3 | - | - | - | - | - |
| Run 4 | - | - | - | - | - |
| Run 5 | - | - | - | - | - |
| **MEDIANA** | **-** | **-** | **-** | **-** | **-** |

#### Cenário B: Ensemble (Multi-provider ~1.000 animes)

| Execução | Phase 1 Cold (ms) | Phase 2 Cold (ms) | Phase 1 Warm (ms) | Phase 2 Warm (ms) | Long Task >50ms? |
|---|---|---|---|---|---|
| Run 1 | - | - | - | - | - |
| Run 2 | - | - | - | - | - |
| Run 3 | - | - | - | - | - |
| Run 4 | - | - | - | - | - |
| Run 5 | - | - | - | - | - |
| **MEDIANA** | **-** | **-** | **-** | **-** | **-** |

### Gates de decisão

| Gate | Critério | Mediana Medida | Decisão |
|---|---|---|---|
| **Gate G1 (Cache A3)** | Mediana `phase2` > 100ms (throttled 4x) | *Aguardando teste* | [ ] Aprovado para A3 / [ ] Descartado |
| **Gate G2 (Worker C1)** | Mediana `phase1` > 200ms ou Long Task > 50ms | *Aguardando teste* | [ ] Aprovado para C1 / [ ] Descartado |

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
- Ordem de execução consolidada: [roadmap_ordem_execucao.md](./roadmap_ordem_execucao.md)
- Motor de recomendação (item 4.2): [ROADMAP_SCORING_ENGINE.md](./ROADMAP_SCORING_ENGINE.md)
- Spec arquivada A1/A2: [archive/PHASE_A1_A2_SPEC.md](./archive/PHASE_A1_A2_SPEC.md)

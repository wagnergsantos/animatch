# Roadmap Consolidado — Ordem Ideal de Execução (AniMatch)

**Repositório:** wagnergsantos/animatch
**Gerado em:** 06/12/2026
**Escopo:** Documento mestre de planejamento. Consolida tudo que **ainda falta implementar** nos roadmaps de `docs/` (ativos e arquivados) e propõe a ordem de execução, com dependências e roadmap de origem.

| Sigla | Roadmap de origem |
|---|---|
| **V2** | [archive/roadmap_v2.md](./archive/roadmap_v2.md) (Frentes A/B/C — arquivado; pendências migradas para cá) |
| **SE** | [ROADMAP_SCORING_ENGINE.md](./ROADMAP_SCORING_ENGINE.md) |
| **PF** | [roadmap_performance.md](./roadmap_performance.md) |
| **AD** | [roadmap_monetizacao_adsense.md](./roadmap_monetizacao_adsense.md) |
| **MAP** | [spec-anime-map-ponte.md](./spec-anime-map-ponte.md) |
| **TH** | [roadmap-theme-selector.md](./roadmap-theme-selector.md) |
| **RV3** | [archive/repaginada/spec-repaginada-v3.md](./archive/repaginada/spec-repaginada-v3.md) (arquivado — implementado) |
| **GH** | GitHub Issues abertas |

> [archive/seguranca_privacidade.md](./archive/seguranca_privacidade.md) está 100% concluído e não gera itens novos (exceto revisão de CSP/política quando AD e MAP Fase 3 entrarem).

---

## 1. Diagnóstico: o que a documentação diz × o que o código mostra

Divergências encontradas ao cruzar os docs com o código em `master` (`af7f66f`):

| Item | Doc diz | Código mostra | Ação |
|---|---|---|---|
| **V2 C1** PWA | 💡 Proposto | ✅ `public/manifest.json`, `public/sw.js`, registro em `src/main.jsx` | ✅ Marcado na V2 (arquivada) |
| **RV3** Repaginada v3 (8 fases) | Sem status | ✅ `AnimeDetailDrawer`, `RowCarousel`, `GenrePillsBar`, `AssistantBox`, `feedMode` (commit `43dfa92` e seguintes) | ✅ Spec arquivada como implementada; restos viraram #37/#38 |
| **GH #37** Ordenação Título A–Z | Aberta | ✅ `FilterBar.jsx:40` (`sort.title`) e `RecommendationGrid.jsx:139` | ✅ **Concluído (07/12/2026)** — i18n sincronizado (3 idiomas), testes adicionados em `FilterBar.test.jsx` e `RecommendationGrid.test.jsx` |
| **SE 3.6** Sprint B (badges/FAQ) | ⏳ Pendente | ✅ `ACCLAIMED` já usa nota amortecida (`calculateDampedCommunityScore`, `recommender.js:818`); FAQ reescrito sem notas de 2 casas | ✅ Marcado como concluído no SE |
| **V2 C2** Export XML MAL | 💡 Proposto | 🟡 Existe só como CLI Python (`scripts/kitsu_to_mal_xml.py`), não no app | Manter pendente (portar para o app) |
| **V2 B2** × **SE 2.2** | B2: propor *toggle* para reativar "Escolha pra mim" · SE 2.2: remover como código morto | `DecisionModal` removido; `FloatingRandomizerButton` removido; `decision.js` removido | ✅ **Decidido & Concluído (Onda 0, 07/12/2026)**: Remover — `AssistantBox` substitui |
| **MAP** Fase 3 (TMDB) × **AD** (AdSense) | — | — | Licença TMDB é **não comercial**: conflita com monetização. Decidir antes de qualquer uma das duas |

---

## 2. Backlog pendente (inventário)

| ID | Item | Origem | Esforço | Tipo |
|---|---|---|---|---|
| #36 | Remover hook depreciado `useRecommendationPipeline` | GH | P | ✅ Concluído (Onda 0, 07/12/2026): Removido — `useProgressiveRecommendationPipeline` substitui |
| B2/2.2 | Decisão: reativar "Escolha pra mim" via toggle **ou** remover `DecisionModal`/`decision.js`/`FloatingRandomizerButton` | V2 + SE | P | ✅ Concluído (Onda 0, 07/12/2026): Removido — `AssistantBox` substitui |
| A0 | Medições de baseline (Gates G1/G2) | PF | P (só medição) | Perf |
| #38 | Legenda de selos/onboarding, nota de "Variedade" reordenada, snackbar de *undo* | GH (resto RV3) | P–M | ✅ Concluído (Onda 0, 07/12/2026): Legenda popover no FilterBar, banner inline de diversidade no Dashboard; *undo* fica para C4 na Onda 4 |
| 4.3 | Histórico de busca recente no IndexedDB | SE (Sprint E) | P | UX |
| CF5 | Domínio próprio (Cloudflare Registrar) + canonical/og:url/sitemap/robots/CSP/Supabase redirects | V2 §6 | P | Infra |
| C2 | Exportação XML (formato MAL) dentro do app | V2 | P | Produto |
| C8 | Social login Discord/Twitch (Supabase Auth) | V2 | P | Produto |
| TH F1+F3 | Fundação de temas (fonte única `settings.theme`, migração legados, anti-flash, teste WCAG no CI) | TH | P | Dívida/Qualidade |
| MAP P1+P2 | `anime-map.json` (ETL Fribb + AniList, Action) + identidade/franquias no cliente | MAP | M–A | Dados/Fundação |
| AD3 | CMP + Google Consent Mode v2 + link de revogação | AD | M | Monetização/Legal |
| AD4 | `ads.txt`, CSP do Google Ads, snippet de verificação | AD | P | Monetização |
| AD5 | Posicionamento dos anúncios (pós-aprovação, CLS controlado) | AD | M | Monetização |
| AD6 | Formulário abaixo do hero (pós-analytics) | AD + V2 §6 | P | Conversão |
| C3 | Watch Queue (fila arrastável, sync `user_settings`) | V2 | M | Produto |
| C4 | Feedback 👍/👎 nos cards | V2 | M | Produto |
| C5 | Notificações in-app por diff de snapshot IDB | V2 | P–M | Produto |
| C6 | Recomendações pós-conclusão ("depois de X") | V2 | M | Produto |
| A3 | Cache de recomendações pontuadas no IDB | PF | M | Perf (condicional G1) |
| C1-PF | Web Worker para scoring | PF | M | Perf (condicional G2) |
| 2.3 | Fator dominante semântico (`taste/community/anchor/discovery`) | SE | P | Explicabilidade |
| TH F4+5.1 | Seletor de temas na UI (Configurações) + `abyss-dark` (OLED) | TH | P–M | Produto/UX |
| TH F2+F5 | Tokenização de ~600 cores fixas + novas paletas não azuladas (Sakura, Cyberpunk, Matcha) | TH | M–A | UX (condicional demanda) |
| MAP P3+P4 | TMDB (sinopse pt-BR, backdrop, streaming por região) | MAP | M | Enriquecimento (condicional licença) |
| MAP P5 | Simkl (somente leitura) | MAP | M–A | Provider (condicional demanda) |
| #21 / B3 | Comparação de perfil entre dois usuários | V2 + GH | M | Produto (condicional demanda) |
| C7 | Calendário "Airing Now" | V2 | M–A | Nice-to-have |

**Arquivados / descartados (não entram na fila):** A7, A8, B4b (V2); 1.4, 1.5, 3.2–3.5, 5.1 Genre Mixer (SE); B1/B3 (PF).

---

## 3. Ordem ideal de execução

Critérios: (1) remover dívida e ambiguidades antes de construir; (2) medir antes de otimizar; (3) entregar ganhos rápidos de baixo risco; (4) construir fundações (domínio, identidade) antes das features que dependem delas; (5) itens condicionais só após seus gates.

```mermaid
flowchart TD
  subgraph O0["Onda 0 — Saneamento (≈1–2 dias)"]
    W0a["Sync docs × código"]
    W0b["#36 remover hook depreciado"]
    W0c["Decisão B2 × SE 2.2"]
    W0d["✅ #37 / SE 3.6 fechado"]
    W0e["✅ #38 legenda/banner diversidade"]
    W0f["PF A0 medições → G1/G2"]
  end
  subgraph O1["Onda 1 — Quick wins + domínio (≈1 semana)"]
    W1a["CF5 domínio próprio"]
    W1b["SE 4.3 histórico de busca"]
    W1c["C2 export XML MAL"]
    W1d["C8 login Discord/Twitch"]
    W1e["TH F1+F3 fundação tema + CI WCAG"]
  end
  subgraph O2["Onda 2 — Fundação de identidade (≈1–2 semanas)"]
    W2a["MAP Patch 1: ETL + Action"]
    W2b["MAP Patch 2: identity.js + franquias"]
  end
  subgraph O3["Onda 3 — Monetização (calendário Google)"]
    W3a["AD3 CMP Consent Mode v2"]
    W3b["AD4 ads.txt + CSP + snippet"]
    W3c["AD5 slots (pós-aprovação)"]
  end
  subgraph O4["Onda 4 — Engajamento"]
    W4a["C5 notificações diff"]
    W4b["C4 feedback 👍/👎 + undo"]
    W4c["C3 Watch Queue"]
    W4d["C6 pós-conclusão"]
    W4e["TH F4+5.1 seletor UI + abyss-dark"]
  end
  subgraph O5["Onda 5 — Condicionais"]
    W5a["PF A3 (se G1)"]
    W5b["PF Worker (se G2)"]
    W5c["MAP TMDB (se licença ok)"]
    W5d["MAP Simkl / B3 / C7 (se demanda)"]
    W5e["AD6 (pós-analytics)"]
    W5f["TH F2+F5 cores fixas + novas paletas"]
  end
  W0c -. "menos CSS fixo" .-> W5f
  W0f --> W5a & W5b
  W1e --> W4e --> W5f
  W1a --> W1d & W3a
  W1c -. "mal_id resolvido" .-> W2b
  W2b --> W4a & W4d & W5c & W5d
  W3a --> W3b --> W3c --> W5e
  W0e --> W4b
```

### Onda 0 — Saneamento (pré-requisito de tudo)

| # | Item | Origem | Por que agora |
|---|---|---|---|
| 0.1 | ~~Atualizar status nos docs~~ ✅ (feito em 06/12/2026, ver §6) · ~~fechar #37 após conferir i18n/testes~~ ✅ (07/12/2026) · ~~atualizar comentários do código que citavam `docs/roadmap_v2.md`~~ ✅ | GH, código | Evita replanejar o que já existe |
| 0.2 | **Decidir B2 × SE 2.2**: ✅ **Concluído (07/12/2026)** — Removidos `DecisionModal`, `FloatingRandomizerButton`, `decision.js`, testes e estado no `Dashboard.jsx`; `AssistantBox` da RV3 substitui | V2, SE | Os dois docs diziam coisas opostas; o `AssistantBox` tornou o modal redundante. Decisão: remover. |
| 0.3 | **#36 remover `useRecommendationPipeline` e testes**: ✅ **Concluído (07/12/2026)** — Removidos `useRecommendationPipeline.js` e `useRecommendationPipeline.test.js`; `Dashboard.jsx` já usava `useProgressiveRecommendationPipeline` | GH | Dívida pequena; reduz superfície antes de mexer no pipeline (A3/MAP) |
| 0.4 | **#38 legenda de selos + banner de diversidade**: ✅ **Concluído (07/12/2026)** — Popover no `FilterBar` (?) com 4 selos, Match e Variedade; banner inline discreto no `Dashboard` quando MMR reordena (`didReorder`); i18n pt-BR/en/ja. *Undo snackbar* fica para C4 na Onda 4 | GH (RV3) | UX quick win; melhora compreensão do Match/selos antes de domínio/AdSense |
| 0.5 | A0: preencher baseline (cenários A/B, throttle 4x) e decidir G1/G2 | PF | Só medição; desbloqueia ou descarta A3 e Worker de vez |

### Onda 1 — Quick wins e domínio próprio

| # | Item | Origem | Dependência / racional |
|---|---|---|---|
| 1.1 | **CF5 domínio próprio** | V2 §6 | Pré-requisito de AdSense (aprovação por domínio), dos redirects OAuth (C8), do canonical/sitemap (SEO) e do escopo do PWA. Fazer cedo evita retrabalho |
| 1.2 | SE 4.3 histórico de busca no IDB | SE | Pequeno, isolado; incluir na limpeza `clearAllLocalData()` (LGPD) |
| 1.3 | C2 export XML MAL no app | V2 | Portar a lógica de `scripts/kitsu_to_mal_xml.py` para JS junto do `ExportSnapshotButton`. Fallback por título pode ser trocado pelo `anime-map` na Onda 2 |
| 1.4 | C8 login Discord/Twitch | V2 | Nativo no Supabase; fazer **depois** de 1.1 para registrar redirects já no domínio final |
| 1.5 | TH F1 + F3: fundação de temas + teste de contraste | TH | Esforço P; elimina estado duplicado (`STORAGE_KEYS.THEME` em 3 lugares), remove flash no tema claro e blinda WCAG 2.2 AA no CI. Não bloqueia domínio/MAP/AdSense |
### Onda 2 — Fundação de identidade e franquias

| # | Item | Origem | Racional |
|---|---|---|---|
| 2.1 | MAP Patch 1: `scripts/build-anime-map.mjs`, overrides, GitHub Action, primeiro JSON | MAP | Sem dependências; conferir branch protection e `_headers` (`/data/*`) |
| 2.2 | MAP Patch 2: `animeMap.js`, `identity.js`, consolidação multi-conta e grid por franquia com fallback para o regex | MAP | Melhora deduplicação do ensemble (B7), franquias (SE 1.3) e é base para C5, C6, B3, TMDB e Simkl. Usar `scripts/regression-benchmark.mjs` para validar |

### Onda 3 — Monetização (em paralelo à Onda 2 quando possível)

| # | Item | Origem | Racional |
|---|---|---|---|
| 3.1 | AD3 CMP + Consent Mode v2 + "Gerenciar cookies" no rodapé | AD | Obrigatório antes de qualquer script de ads (LGPD/GDPR); requer domínio (1.1) |
| 3.2 | AD4 `ads.txt`, CSP (`index.html` **e** `public/_headers`) e snippet de verificação | AD | Submeter o site ao AdSense; o tempo de aprovação do Google corre em paralelo às Ondas 2 e 4 |
| 3.3 | AD5 posicionamento dos slots com `min-height` (CLS) | AD | Só após aprovação |

> ⚠️ **Decisão bloqueante:** monetizar inviabiliza a Fase 3 do MAP (TMDB não comercial) sem licença comercial. Registrar a decisão antes de iniciar 3.1.

### Onda 4 — Engajamento de produto

| # | Item | Origem | Racional |
|---|---|---|---|
| 4.1 | C5 notificações in-app (diff `NOT_YET_RELEASED → RELEASING`) | V2 | Esforço P–M; usa snapshots IDB (B8) e identidade estável (2.2) |
| 4.2 | C4 feedback 👍/👎 + snackbar de *undo* (resto do #38) | V2, GH | Persistir em `user_settings` (não no provider), respeitando a decisão RV3 de "somente leitura" nos provedores |
| 4.3 | C3 Watch Queue | V2 | Mesmo mecanismo de persistência de C4; drag-and-drop acessível por teclado |
| 4.4 | C6 recomendações pós-conclusão | V2 | Reaproveita `similarity.js` + detecção de novos `COMPLETED` no sync |
| 4.5 | SE 2.3 fator dominante semântico | SE | Pequeno; pode acompanhar qualquer ajuste no Drawer |
| 4.6 | TH F4 + 5.1: seletor de temas na UI + `abyss-dark` (OLED) | TH | Depende só de 1.5 (não depende da Fase 2 nem de MAP); entrega personalização visual com baixo custo |

### Onda 5 — Condicionais (só com gatilho atendido)

| Item | Origem | Gatilho |
|---|---|---|
| A3 cache de recomendações no IDB | PF | Gate G1 aprovado (`phase2` > 100ms) — implementar após #36 e MAP P2 (chave de cache depende do pipeline final) |
| Web Worker de scoring | PF | Gate G2 aprovado (`phase1` > 200ms ou long task > 50ms) |
| MAP P3+P4 TMDB | MAP | Licença compatível com a decisão de monetização |
| MAP P5 Simkl | MAP | Demanda real + validação da API oficial |
| #21 B3 comparação de perfis | V2, GH | Demanda validada; fica mais simples após MAP P2 |
| C7 calendário "Airing Now" | V2 | Nice-to-have; reaproveita `feedMode: 'season'` |
| AD6 formulário abaixo do hero | AD | Dados de analytics consolidados |
| TH F2+F5 tokenização (~600 cores fixas) + novas paletas | TH | Demanda por temas não azulados (Sakura/Cyberpunk/Matcha); fazer após Onda 0.2 (evita tokenizar `DecisionModal` se removido) |

---

## 4. Resumo por roadmap

| Roadmap | Pendente real | Onda(s) |
|---|---|---|
| **roadmap_v2** | ~~B2 (decisão)~~ ✅, C2, C3, C4, C5, C6, C7, C8, CF5, B3 | 0, 1, 4, 5 |
| **ROADMAP_SCORING_ENGINE** | ~~2.2 (decisão)~~ ✅, 2.3, 4.3 (3.6 só conferência) | 0, 1, 4 |
| **roadmap_performance** | A0 (medição), A3 e Worker condicionais | 0, 5 |
| **roadmap_monetizacao_adsense** | AD3, AD4, AD5, AD6 | 3, 5 |
| **spec-anime-map-ponte** | Patches 1–5 | 2, 5 |
| **roadmap-theme-selector** | Fases 1–5 (F1+F3 fundação/CI, F4+5.1 seletor/Abissal, F2+F5 condicional) | 1, 4, 5 |
| **repaginada v3** | Concluída; resto do #38 (*undo*) em C4 | 4 |
| **seguranca_privacidade** | Concluído; revisar CSP/política nas Ondas 3 e 5 | — |

## 5. Próximos passos práticos

1. Executar a Onda 0 e atualizar os status neste documento e nos roadmaps ativos de origem.
2. Criar issues no GitHub para os itens das Ondas 1–4 que ainda não têm issue (`gh issue create`), referenciando este documento.
3. Registrar decisão bloqueante (AdSense × TMDB) em seu roadmap de origem.

---

## 6. Organização da documentação (06/12/2026)

| Documento | Situação | Motivo |
|---|---|---|
| `roadmap_ordem_execucao.md` | 🟢 **Mestre** | Backlog pendente + ordem de execução |
| `ROADMAP_SCORING_ENGINE.md` | 🟢 Ativo (referência do algoritmo) | Seção de plano reduzida a tabela de sprints com link para cá |
| `roadmap_performance.md` | 🟢 Ativo | Gates G1/G2 e specs de A3/Worker |
| `roadmap_monetizacao_adsense.md` | 🟢 Ativo | AD3–AD6 |
| `spec-anime-map-ponte.md` | 🟢 Ativo (spec) | Patches 1–5 |
| `roadmap-theme-selector.md` | 🟢 Ativo | Seletor de temas (Fases 1–5) |
| `archive/spec-melhoria-sistema-cores.md` | 🗄️ Arquivado | Paleta náutica 60-30-10 implementada (`8406b23`) |
| `archive/roadmap_v2.md` | 🗄️ Arquivado | Pendências (B2, B3, C2–C8, CF5) migradas para cá; §5/§6 substituídas por link |
| `archive/repaginada/` | 🗄️ Arquivado | Repaginada v3 implementada |
| `archive/seguranca_privacidade.md` | 🗄️ Arquivado | S1–S4 e L1–L5 100% concluídos |
| `archive/superpowers/` | 🗄️ Arquivado | Planos/specs de features já entregues |

Novos roadmaps devem ser registrados na tabela de origens (topo) e ter suas pendências refletidas nas ondas acima.
# Roadmap Consolidado — Ordem de Execução (AniMatch)

**Repositório:** `wagnergsantos/animatch`
**Atualizado em:** 12/12/2026 (consolidação documental pós-Sprints 0–2)
**Escopo:** Documento mestre de planejamento. Código pré-lançamento ✅ concluído; resta o **go-live** (B1 + fechamento da Sprint 3) e o **pós-lançamento** (Trilha C).

---

## 1. Mapa de Documentos e Governança

```
docs/
├── roadmap_ordem_execucao.md   # este arquivo — plano e ordem (fonte de verdade)
├── backlog_ideias.md           # espelho gerado das issues `label: idea` (npm run sync:ideas)
├── specs/                      # [SPEC PRONTA] com itens ainda pendentes
├── designs/                    # RFCs em andamento (vazio quando não há RFC ativa)
└── archive/                    # histórico imutável (100% concluído ou descartado)
    └── pre-lancamento/         # RFC, sprints 0a/1/2 e histórico detalhado
```

| Tipo | Fonte de Verdade | Documentos |
|---|---|---|
| **Plano e ordem** | Este arquivo | — |
| **`[SPEC PRONTA]`** | `docs/specs/` | [anime-map-ponte.md](./specs/anime-map-ponte.md), [performance.md](./specs/performance.md), [theme-selector.md](./specs/theme-selector.md), [monetizacao-adsense.md](./specs/monetizacao-adsense.md), [scoring-engine.md](./specs/scoring-engine.md) (referência do motor) |
| **Designs / RFCs** | `docs/designs/` | Nenhuma RFC ativa. Ao concluir, mover para `docs/archive/<contexto>/`. |
| **`[IDEIA]`** | **GitHub Issues (`label: idea`)** | Espelho em [backlog_ideias.md](./backlog_ideias.md) via `npm run sync:ideas` (nunca editar à mão) |
| **Histórico** | `docs/archive/` | [historico-sprints.md](./archive/pre-lancamento/historico-sprints.md), [seguranca_privacidade.md](./archive/seguranca_privacidade.md) (`S1–S5`, `L1–L6`), demais registros |

**Regras:**
1. Nenhuma `[IDEIA]` entra em sprint sem critério de aceite escrito.
2. Nenhum item pendente pode ter sua única descrição em `archive/`.
3. Spec com todas as fases concluídas ou descartadas → `archive/`.

---

## 2. Status

| Fase | Entrega | Status |
|---|---|---|
| **Sprints 0a, 0b, 1, 2** | Segurança `S5`, baseline PF A0, analytics, cartão social, histórico de busca, a11y, temas, modo demo | ✅ Concluídas ([histórico](./archive/pre-lancamento/historico-sprints.md)) |
| **Sprint 3 — parte código** | CI + E2E verdes no GitHub Actions (`quality` + `e2e` Playwright), auditoria go-live, `scripts/smoke-prod.mjs` | ✅ (`126de8f`, E2E no CI) |
| **Marco B1 (CF5)** | Domínio próprio internacional + WAF Rate Limiting | ⏳ **Caminho crítico** (prazo original 21/12/2026) |
| **Sprint 3 — go-live** | Smoke test no domínio próprio | ⏳ Bloqueada por B1 (planejada 03/01 – 07/01/2027) |

---

## 3. Go-Live

### 3.1 Marco B1 — Domínio próprio (Trilha B)

1. Comprar domínio internacional (sem `.br`) no Cloudflare Registrar.
2. Adicionar custom domain no Cloudflare Pages.
3. Configurar **Bulk Redirects** de `animatch-app.pages.dev` → domínio próprio.
4. Criar regras de **Rate Limiting no WAF** para `/api/mal-proxy*` e `/api/translate*` (ex.: 30 req/min por IP → HTTP 429).
5. Configurar `VITE_SITE_URL` e `ALLOWED_ORIGINS` (Cloudflare Pages e Supabase `SITE_URL`/`ALLOWED_ORIGINS`) com o novo domínio + redeploy.
6. Atualizar `Site URL` e `Redirect URLs` no Supabase Auth (opcional: `additional_redirect_urls` em `supabase/config.toml`).
7. Apontar Cloudflare Web Analytics para o domínio e revalidar `og-image.jpg` nos validadores externos (X, LinkedIn, Discord, WhatsApp).
8. Validar instalação PWA e escopo de `manifest.json`.

> Nenhuma alteração de código é necessária: `DEFAULT_SITE_URL` em `shared/siteConfig.js` é só fallback; build com `VITE_SITE_URL` reescreve `index.html`, `robots.txt` e `sitemap.xml` (validado em 12/12/2026).

### 3.2 Sprint 3 — Fechamento no domínio próprio

- `npm run smoke:prod -- https://<dominio> --check-waf` (rotas, headers de segurança, domínio sem `pages.dev`, WAF → 429).
- Smoke interativo (`agent-browser`): login, listas AniList/Kitsu/MAL, tradução de sinopse, troca de tema, modo demo, exclusão de conta em conta de teste, console sem violação de CSP.

### 3.3 Dependentes de B1

- **B2 — C8 Login Discord/Twitch (`#56`):** callbacks OAuth finais + CDNs de avatar na CSP + política de privacidade.
- **B3 — AD3 → AD4 → AD5 (AdSense):** após tráfego inicial medido ([monetizacao-adsense.md](./specs/monetizacao-adsense.md)).

---

## 4. Janela pré-B1 (opcional, sem dependência de domínio)

Itens que podem entrar antes do go-live enquanto o domínio não é resolvido. **Só entram com aprovação explícita** (regra 1).

| # | Item | Origem | Esforço | Critério de aceite | Status |
|---|---|---|---|---|---|
| PB-0 | **Atualizar `DESIGN.md` e `PRODUCT.md`** | Raiz do repo ([DESIGN.md](../DESIGN.md), [PRODUCT.md](../PRODUCT.md)) | Baixo | Sincronizar `DESIGN.md` com sistema multi-tema atual (`src/index.css`, `src/lib/theme.js`, componentes/layout) e `PRODUCT.md` com produto público multi-provedor + WCAG 2.2 AA; 0 links quebrados | ✅ Concluído (12/12/2026) |
| PB-1 | **Auditoria segurança/legal pós-Sprints 1–2** | skill `security-legal-audit` | Baixo | Auditar entregas pós-S5 (Cloudflare Web Analytics, modo demo, seletor de temas/`theme-init.js`, `smoke-prod.mjs`); 0 achados críticos/altos pendentes; registrar resultado em [seguranca_privacidade.md](./archive/seguranca_privacidade.md) | ✅ Concluído (12/12/2026) |
| PB-2 | **`#59` Sanitizador de sinopse (`<3`)** | Issue `#59` (`src/lib/synopsisSanitizer.js`) | Baixo | Preservar emoticons/expressões como `<3` e `&lt;3` removendo tags HTML antes de decodificar `&lt;`/`&gt;` (ou restringindo remoção a tags válidas) sem deixar tags HTML reais passarem; testes unitários em `src/lib/synopsisSanitizer.test.js` verdes | ✅ Concluído (12/12/2026) |
| PB-3 | **`PF A3` Cache de recomendações em IndexedDB** | [performance.md](./specs/performance.md) §3 (Gate G1 aprovado) | Médio | 5 critérios de aceite de `docs/specs/performance.md` §3 verdes (hit elimina Phase 2 via `perfMarks`, mudança de lista/bump `RECOMMENDER_VERSION` gera miss, filtros secundários dão hit, fallback sem IDB, `clearAllLocalData` limpa `recommendations` e upgrade v1→v2 preserva `anime_lists`) | ⏳ Planejado |

---

## 5. Trilha C — Pós-Lançamento (orientada por dados)

1. **`MAP P1+P2`** ([anime-map-ponte.md](./specs/anime-map-ponte.md)) — identidade entre provedores e franquias (`anime-map.json`).
2. **`C2`** (`#50`) — Exportação XML MAL (com `idMal` resolvido pelo `MAP P2`).
3. **`C4`** (`#52`) — Feedback 👍/👎 nos cards + snackbar de *undo*.
4. **`C3`** (`#51`) — Watch Queue.
5. **`C5`** (`#53`) / **`C6`** (`#54`) — Notificações por diff e recomendações pós-conclusão.
6. **Condicionais (só com gatilho atendido):** `PF C1` Web Worker (Gate G2 aprovado — [performance.md](./specs/performance.md)), `MAP P5 Simkl` (`#57`), `B3` (`#21`), `C7` (`#55`), `TH F2+F5` ([theme-selector.md](./specs/theme-selector.md)), `AD6`.

---

## 6. Itens Descartados / Arquivados

- **`❌ Descartado` — `MAP P3–P4 (TMDB)`**: licença não comercial do TMDB conflita com monetização futura via AdSense (08/12/2026).
- **Descartados / concluídos anteriormente:** `V2` A7, A8, B2, B4b, C1; `SE` 1.4, 1.5, 2.2, 2.3 (redundante com `AnimeDetailDrawer`), 3.2–3.6, 5.1 Genre Mixer; `PF` B1/B3; `#36`, `#37`, `#38` (*undo* em `C4`).
- **Arquivados (`docs/archive/`):** `pre-lancamento/` (RFC de reestruturação, Sprint 0a, Sprint 1, Sprint 2 onboarding/demo, histórico das sprints), `roadmap_v2.md`, `seguranca_privacidade.md`, `spec-melhoria-sistema-cores.md`, `repaginada/`, `roadmap_migracao_cloudflare.md`, `plano_implementacao_estatisticas.md`, `PHASE_A1_A2_SPEC.md`, `animatch-revisao-consolidada.md`.
- **Removidos (12/12/2026):** `docs/archive/superpowers/` e `.superpowers/` (planos/specs de features já entregues; histórico preservado no Git).

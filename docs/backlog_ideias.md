# Backlog de Ideias (`label: idea`)

> [!NOTE]
> Arquivo gerado automaticamente por `npm run sync:ideas` (`scripts/sync-backlog-ideias.mjs`) a partir de `gh issue list --label idea`. **Não edite à mão** — a fonte primária são as GitHub Issues.

**Regra de promoção:** nenhuma `[IDEIA]` entra em sprint sem critério de aceite escrito (ver [roadmap_ordem_execucao.md](./roadmap_ordem_execucao.md)).

| Issue | Ideia | Esforço | Dependências | Gatilho |
|---|---|---|---|---|
| [#21](https://github.com/wagnergsantos/animatch/issues/21) | B3: Comparação de perfil de gosto entre dois usuários | — | — | — |
| [#50](https://github.com/wagnergsantos/animatch/issues/50) | C2: Exportação XML (formato MAL) dentro do app | P | MAP P2 (anime-map.json com idMal resolvido). | Pós-lançamento, após conclusão de MAP P1+P2. |
| [#51](https://github.com/wagnergsantos/animatch/issues/51) | C3: Watch Queue (fila arrastável com sync em user_settings) | M | Persistência em user_settings (mesmo padrão de C4) e drag-and-drop acessível por teclado. | Pós-lançamento, orientada por demanda de usuários recorrentes. |
| [#52](https://github.com/wagnergsantos/animatch/issues/52) | C4: Feedback 👍/👎 nos cards com snackbar de undo | M | Persistência em user_settings (Supabase) + fallback localStorage; incorpora o snackbar de undo pendente da #38. | Pós-lançamento, após coleta inicial de dados de engajamento. |
| [#53](https://github.com/wagnergsantos/animatch/issues/53) | C5: Notificações in-app por diff de snapshot IDB | P–M | Snapshots IndexedDB (B8) + identidade estável (MAP P2). | Pós-lançamento, após MAP P2. |
| [#54](https://github.com/wagnergsantos/animatch/issues/54) | C6: Recomendações pós-conclusão (depois de X) | M | similarity.js + detecção de novos COMPLETED no sync + identidade estável (MAP P2). | Pós-lançamento, após MAP P2. |
| [#55](https://github.com/wagnergsantos/animatch/issues/55) | C7: Calendário Airing Now | M–A | Reaproveita feedMode: 'season'. | Pós-lançamento, nice-to-have se houver demanda. |
| [#56](https://github.com/wagnergsantos/animatch/issues/56) | C8: Social login Discord e Twitch (Supabase Auth) | P | CF5 (domínio próprio para callbacks OAuth finais) + inclusão dos CDNs de avatar na CSP img-src + atualização da política de privacidade. | Trilha B2, após compra e ativação do domínio próprio. |
| [#57](https://github.com/wagnergsantos/animatch/issues/57) | MAP P5: Integração Simkl (somente leitura) | M–A | MAP P2 (anime-map.json) + validação da API oficial Simkl (PIN flow e rate limits). | Pós-lançamento, se houver demanda real de usuários Simkl. |
| [#60](https://github.com/wagnergsantos/animatch/issues/60) | Tour guiado opcional no Modo Demo (3–4 passos) | P | Nenhuma (avaliar lib leve como driver.js ~5 KB gzip ou popover nativo; deve ser estritamente opt-in via botão no banner do demo, acessível por teclado/Escape e responsivo em mobile). | Pós-lançamento, se feedback ou uso real mostrar dúvida recorrente sobre recursos do Dashboard. |
| [#61](https://github.com/wagnergsantos/animatch/issues/61) | Sinopses em japonês (ja) no painel de detalhes | M | Opção (a): escolha/validação de modelo Workers AI para en→ja + prompt por targetLang e ajuste do hook; Opção (b): MAP de identidade (MAP P1+P2). | Pós-lançamento, se houver uso real da interface em ja. |

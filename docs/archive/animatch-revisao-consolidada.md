# AniMatch: revisão de telas — consolidado

Status da revisão do app: landing, recomendações (lista e modal), configurações e estatísticas. Revisão cruzada com capturas de tela enviadas em 2025-11-25 (8 imagens). No início, o que resta; no fim, o que já foi aplicado e confirmado.

## Contexto

- O placeholder do campo muda conforme a plataforma (AniList, Kitsu, MyAnimeList).
- Ao gerar recomendações, o usuário vai para outra tela que já abre com skeletons.
- O login é opcional e serve para armazenar as contas do usuário.
- Terminologia: "Match" e "Comunidade".
- Decidido: o Match exibido é só a nota prevista, sem boost de multipresença e sem selo ★ "Top Match".
- O Match de cada anime é uma média ponderada: Seu Gosto (85%) + Comunidade (15%).

---

## 1. Landing page

### Para depois (requer analytics)

- [ ] **Mover o formulário para logo abaixo do hero** (Hero → Formulário → Como funciona → Exemplo → FAQ). Só vale se, com analytics (planejado para depois do registro do domínio), poucos visitantes chegarem a gerar recomendações. Medir antes: cliques no CTA do hero, visitantes que chegam ao formulário e recomendações geradas. *(Confirmado nas capturas: a ordem atual segue Hero → Como funciona → Exemplo → Formulário → FAQ, sem mudança — como esperado, pois o item depende de dados.)*

---

## 2. Recomendações: lista

### Confirmado nesta rodada
- [x] **Redundância na visão consolidada:** concluído e confirmado.
- [x] **Badges fora do hover:** confirmado. Badges possuem `tabIndex={0}`, expandindo com foco via teclado (`:focus`/`:focus-visible`), e clique/toque móvel aciona `data-expanded="true"` com `aria-label` e transição para `max-width: 280px` (`opacity: 1`).
- [x] **Tooltip do título:** confirmado. Implementado via atributo nativo HTML `title={mainTitle}` no container e no `<h3>`, gerido pelo navegador sobreposto à página, sem corte lateral.
- [x] **Contraste:** medido e confirmado. Subtítulo e metadados (`oklch(0.72 0.005 240)`) sobre o card escuro possuem razão de contraste de 6.34:1 (acima do mínimo de 4,5:1 do WCAG AA); tags (`oklch(0.78)`) e motivo (`oklch(0.85)`) possuem razões superiores a 7:1 e 10:1. No tema claro, cinzas `#4b5563` e `#374151` atingem entre 7.0:1 e 9.3:1.
- [x] **Cards clicáveis com links dentro:** confirmado. O clique nos selos externos (AniList, Kitsu, MAL) dispara `e.stopPropagation()`, abrindo a URL externa sem abrir o modal. O card mantém navegação por teclado (`Tab`, `Enter` e `Space`).
- [x] **Capas abaixo da dobra:** na captura de página inteira, todas as fileiras (até a 6ª e além) aparecem com as capas carregadas. O problema de skeleton era artefato do print antes do carregamento.
- [x] **Âncoras de franquias diferentes:** Gintama cita "Rurouni Kenshin (2023)" e Hunter x Hunter cita "Black Clover" — sem circularidade nos cards.

---

## 3. Recomendações: modal do anime

### Confirmado nesta rodada

- [x] **"Onde assistir" ligado às assinaturas:** implementado e confirmado. A prop `subscriptions` agora é propagada do `Dashboard` para o `RecommendationGrid` e para os componentes `AnimeCard`, `AnimeRow` e `AnimeDetailModal`. Plataformas de streaming assinadas pelo usuário recebem destaque prioritário na ordenação e no visual (`.anime-modal__streaming-btn--subscribed` com badge "Na sua assinatura"), enquanto serviços não assinados ficam discretos (`opacity: 0.65`). Plataformas não atuantes no Brasil (Hulu, YouTube, RetroCrush, Tubi, Peacock, VRV, etc.) são filtradas pela função regional `filterRegionalStreamingLinks`.
- [x] **Fim da sinopse:** confirmado. Implementado via `sanitizeSynopsis` (`synopsisSanitizer.js`): quando o texto do provedor contém menções como `(Source: ...)`, `[Written by ...]` ou `Source: ...`, o crédito é extraído e renderizado no elemento estilizado discreto `.anime-modal__synopsis-source` ("Fonte: ..."). Se o anime de origem não tiver crédito na sinopse (caso do Ippo), o elemento não é injetado.
- [x] **"Combat Sports" traduzido** para "Esportes de Combate" no modal do Hajime no Ippo (os demais gêneros do modal estão em português; "Shounen" mantido como jargão).
- [x] **Ligação do motivo explicada:** "Pelos gêneros em comum: Drama, Shounen, Comédia, Esportes de Combate, Esportes."
- [x] **Âncoras alinhadas:** o texto do Ippo cita 3 âncoras e o bloco abaixo mostra as mesmas 3.
- [x] **Âncora da mesma franquia excluída:** o modal do Hunter x Hunter cita Black Clover, Fullmetal Alchemist: Brotherhood e Demon Slayer — nenhuma da própria franquia.
- [x] **Notas ordenadas e melhor nota destacada** (borda no gênero principal): Drama: 8,06 → Esportes: 7,59 no Ippo; Shounen: 7,99 → Fantasia: 7,90 no Hunter x Hunter.
- [x] **Contraste dos metadados e do título "ONDE ASSISTIR:"** melhorado (visualmente legíveis nas capturas; mensuração exata fica como verificação futura).
- [x] **Card e modal na mesma visão:** Hajime no Ippo e Hunter x Hunter mostram o mesmo Match no card e no modal.

### Melhorias menores

- [x] Ordenar as notas por gênero ou destacar as melhores (feito: ordem decrescente + destaque no principal).

---

## 4. Configurações

### Confirmado nesta rodada

- [x] **Coerência de ícones no restante da página:** concluído. Todos os emojis restantes no seletor de tema (☀️🌙💻) e nos botões de ação ("Sincronizar", "Sincronizar todos os provedores", "Limpar dados locais", "Excluir conta", "Desconectar sessão") foram substituídos por ícones SVG de linha consistentes com o design system (`SyncIcon`, `SunIcon`, `MoonIcon`, `MonitorIcon`, `GlobeIcon`, `BroomIcon`, `TrashIcon`, `LogOutIcon`).
- [x] **Sair da conta e Trocar de conta:** confirmado. "Sair da conta" executa `onSignOut()` e `onLogout()`; "Trocar de conta" na sessão guest executa `onLogout()`. Nenhum dos dois toca no IndexedDB ou LocalStorage. A exclusão de dados locais fica restrita ao botão explícito "Limpar dados locais" na Zona de Risco (`clearAllLocalData`).
- [x] **Última sincronização:** cada conta vinculada mostra "✓ Conectada • Sincronizado há 4 h".
- [x] **Ícones dos títulos de seção** trocados por SVG de linha (sem emojis em ☁️🔗📺🎨📦🚨).

---

## 5. Estatísticas

### Confirmado nesta rodada

- [x] **Definição da base da tabela de gêneros:** implementado e alinhado. A coluna da tabela foi renomeada para "Concluídos" (em português, "Completed" em inglês e "完了" em japonês), e a contagem `count` por gênero em `computeBayesianGenreStats` filtra estritamente animes com status `COMPLETED`, refletindo rigorosamente a mesma base do card principal "Animes concluídos" (292).
- [x] **Paleta dos gráficos e totais:** unificado. O valor dos cards de totais (`.stat-card__value`) foi padronizado para a cor ciano da marca (`var(--color-primary)`), eliminando o dourado destoante e harmonizando com os gráficos de barras por ano, notas e distribuição.
- [x] **Mobile:** confirmado. O container `.genre-table-container` possui `overflow-x: auto` isolado. Em viewports de 375px a tabela de 6 colunas desliza internamente sem provocar rolagem horizontal no body da página.
- [x] **Slider de confiança:** confirmado. O controle deslizante altera o estado reativo `confidenceC` recalculando os dados bayesianos em tempo real via `computeBayesianGenreStats` e reordenando a tabela imediatamente.
- [x] **Gráficos:** confirmado. As barras do gráfico por ano e distribuição de notas utilizam tooltips nativos com atributo `title` formatado (`${year}: ${count} animes` / `Nota ${score}: ${count} animes`).
- [x] **Linha da tabela em hover:** confirmado. A classe `.genre-table__row:hover` aplica `background-color: var(--surface-3)` diretamente no elemento `<tr>`, cobrindo 100% da linha horizontalmente.
- [x] **"Animes assistidos" renomeado para "Animes concluídos"** (292, 4593 episódios, média 8,1) — decisão implementada: conta só concluídos.
- [x] **Planejando (201) = 201 recomendações:** a diferença anterior (199) desapareceu; os números batem.
- [x] **Gráfico "Lançamentos por Ano":** alternância "Assistidos / Todos" implementada, subtítulo presente e rótulos do eixo X a cada 5 anos (1987…2025), sem rótulos colados no fim.
- [x] **Distribuição de notas:** barras de 1 a 3 exibem rótulo "0".
- [x] **Nota explicativa da tabela** em box com contraste adequado ("Ordenado pela pontuação ajustada…").
- [x] **Ícones dos botões de exportação:** sem emoji aparente (texto simples ou SVG discreto).

---

## Resolvido (confirmado nas capturas e iterações anteriores)

**Landing**
- [x] CTA "Experimentar agora ↓" no hero e botão "Entrar para salvar contas" com propósito explícito
- [x] Botão "Gerar Recomendações" reconhecível no estado vazio
- [x] FAQ: primeiro item aberto por padrão, login explicado como opcional, perguntas sem jargão, texto com largura limitada, armazenamento cita o histórico local
- [x] FAQ "Como a nota é calculada?": texto com suavização Bayesiana e média ponderada 85/15 (Match pessoal + Comunidade), confirmado na captura
- [x] Exemplo identificado como perfil fictício; ODDTAXI com "Aclamado pela crítica" no lugar do "Top Match"
- [x] Terminologia "Match" e "Comunidade" em cards, tooltip e FAQ; ícone de info em SVG de linha
- [x] Título do card 3 encurtado e cards alinhados; título e romaji próximos nos cards de anime
- [x] Badges com ícones de linha consistentes
- [x] "Consultas recentes" com botão "Limpar histórico" legível
- [x] "Slice of Life" mantido em inglês de propósito (jargão da comunidade)
- [x] CTA do hero: clique rola até o formulário, foca o campo de usuário e respeita `prefers-reduced-motion`
- [x] Título do card 3 em telas estreitas (320 a 375px) sem estourar o card nem gerar rolagem horizontal
- [x] Ícone de info: tooltip acessível por toque e leitor de tela
- [x] Foco do campo de usuário com borda ciano e glow em `:focus`

**Recomendações**
- [x] Boost de multipresença e selo ★ "Top Match" removidos; Match consolidado coerente com o da visão individual
- [x] Capas carregam (confirmado em captura de página inteira)
- [x] Gêneros dos cards traduzidos para português
- [x] Motivo da recomendação sem truncar, mais variado, com explicação no modal
- [x] Botão de ordenação com rótulo claro ("Ordem: ★ Nota")
- [x] Botão "Escolha pra mim" removido
- [x] Alternância "Grade" / "Lista" com texto visível
- [x] Badges expandem também em foco por teclado e toque
- [x] Tooltip do título e cores com mais contraste
- [x] Acessibilidade do modal: Esc fecha, Tab preso no container, rolagem do fundo travada e foco devolvido ao card ao fechar
- [x] Modal: rodapé compacto só com os provedores onde o anime existe (AniList, MAL), com selos clicáveis no cabeçalho
- [x] Motivo com o mesmo verbo ("amou") no card e no modal
- [x] Sinopse rotulada "(em inglês)" e sem os ">" soltos
- [x] Âncoras do recomendador com peso de similaridade (Jaccard) maior: obras afins passam à frente de animes com gêneros distantes; âncoras do Gintama de franquias diferentes
- [x] "Combat Sports" → "Esportes de Combate"; notas por gênero ordenadas com destaque na principal
- [x] Ligação do motivo ("Pelos gêneros em comum: …") e âncoras textuais = âncoras exibidas
- [x] Âncoras da mesma franquia excluídas (confirmado no modal do Hunter x Hunter)

**Configurações**
- [x] "Zona de risco" separada, com descrição do que cada ação apaga ("Limpar dados locais" não afeta a nuvem; a exclusão não altera as contas nos provedores)
- [x] "Sair da conta" como única saída; "Desconectar sessão atual" removido
- [x] Seletor de tema segmentado (Claro / Escuro / Sistema)
- [x] Título "Contas vinculadas" em português, com status "Conectada"
- [x] Opção de assinaturas reescrita como "Mostrar primeiro os animes das minhas assinaturas", sem "+0.3 pts"
- [x] Texto de "Dados da Lista" descreve a ação real; aba ativa em ciano, igual ao resto do app
- [x] Assinaturas só reordenam a lista, sem alterar o Match exibido
- [x] Exclusão de conta exige digitar "excluir"; botões com intensidades diferentes de vermelho
- [x] Sessão guest mostra "Trocar de conta" e a conectada mostra "Sair da conta"
- [x] Rótulos de Tema, Idioma e Título dos Animes alinhados no topo
- [x] "Contas vinculadas": status "✓ Conectada" acima e botões "Sincronizar" e "Desvincular" em linhas próprias
- [x] "Última sincronização" por conta ("Sincronizado há X h")

**Estatísticas**
- [x] "Total de animes" renomeado para "Animes concluídos" (base: só concluídos, 292)
- [x] Cabeçalho com mais espaço; "Compartilhar Wrapped" não se repete na página; botões de exportação maiores
- [x] Tabela de gêneros traduzida, com rótulos explicados ("Pontuação ajustada", "Peso da confiança"), nota de ordenação e colunas ordenáveis
- [x] Tabela limitada a 10 gêneros com "Ver todos os 44 gêneros"
- [x] Gráfico por ano com subtítulo, rótulos a cada 5 anos e alternância "Assistidos / Todos"
- [x] Distribuição de notas (1 a 10) com rótulo "0" nas barras vazias
- [x] Ícone de lupa dos gêneros em SVG de linha com `aria-label`; contraste dos cabeçalhos e médias elevado
- [x] Ordenação funcional em todas as colunas da tabela
- [x] "Média ponderada" renomeada para "Média suavizada"; "Survival" traduzido para "Sobrevivência"
- [x] Planejando = recomendações (201 = 201)

## Manter

- Landing: headline com destaque em ciano, os 3 passos, a seção de exemplo e a identidade visual.
- Recomendações: busca, filtros, Match contra Comunidade, modal "Por que esse anime?" com notas por gênero e âncoras, "Onde assistir" e links diretos.
- Configurações: contas vinculadas, sincronização em nuvem, escolha de streaming, preferências de interface e "Zona de risco".
- Estatísticas: cards de totais, distribuição por status e de notas, gráfico por ano e gêneros com pontuação ajustada e peso da confiança.

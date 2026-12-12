# AniMatch: especificação técnica consolidada (v2.1)

*Identidade, franquias, enriquecimento TMDB e integração Simkl · 01/12/2026 · Projeto `wagnergsantos/animatch`*

**Status.** Especificação para implementação (`[SPEC PRONTA]`). Fases 1+2 (`MAP P1+P2`) = primeiro item da Trilha C; Fase 3 (TMDB) ❌ descartada; Fase 4 (Simkl, `#57`) condicional. Itens marcados como “confirmar” dependem de verificação na fonte oficial e não devem ser tratados como fatos. A v2.1 integra as correções da revisão da v2; a seção 11 lista o que mudou.

## 1. Objetivo e fases

O AniMatch ganha quatro capacidades, de forma incremental:

1. **Identidade entre provedores:** reconhecer a mesma obra em AniList, MyAnimeList (MAL) e Kitsu.
2. **Franquias:** agrupar obras relacionadas no grid sem confundir identidade de obra com pertencimento a uma franquia.
3. **~~Enriquecimento TMDB~~ (`❌ Descartado`):** descartado em 08/12/2026 por conflito da licença não comercial do TMDB com monetização futura via AdSense (ver [roadmap_ordem_execucao.md((./roadmap_ordem_execucao.md)).
4. **Simkl:** importar, somente leitura, a lista de anime do usuário.

**Fases são capacidades; patches são entregas** (seção 7). As fases 1 e 2 compartilham o mesmo ETL e o mesmo arquivo. A Fase 2 pode ficar desligada com `franchiseEnabled: false`: o ETL grava `franchise = null`, o grid segue no regex e só a Fase 1 está ativa. A Fase 3 não depende do Simkl. A Fase 4 só começa se houver demanda real.

## 2. Decisões arquiteturais

- Manter o frontend e a arquitetura atuais, respeitando as camadas `api/`, `logic/` e `cache/`.
- **Sem tabelas novas no Supabase.** O mapa de identidade é um JSON estático, publicado junto ao app no Cloudflare Pages.
- **Uma fonte externa para o mapa:** `Fribb/anime-lists`. O AniList GraphQL é usado no ETL (IDs, `idMal`, relações tipadas). Sem Manami, AniBridge ou outras bases nesta versão.
- **Não persistir** `row:i`, posição de linha, `franchise` ou qualquer ID interno do mapa em dados do usuário, `localStorage`, IndexedDB ou Supabase. Persistir só `(provedor, id)`.
- **TMDB e Simkl são opcionais.** Ausência ou falha deles não impede o uso do app nem altera a identidade de uma obra.
- **Chaves privadas nunca chegam ao bundle.** Chamadas autenticadas passam por Cloudflare Pages Functions, com rotas permitidas e validação estrita.
- **Sem busca automática por título no TMDB**, e sem IMDb ou TVDB como fallback nesta versão.
- **Fallbacks preservam o comportamento atual.** Se um dado não existir, a UI usa o que já tem, sem inventar conteúdo nem mostrar erro técnico.

## 3. Fluxo

```text
GitHub Actions (diária + manual)
  └─ scripts/build-anime-map.mjs
       ├─ resolve a revisão (SHA) do Fribb e baixa o arquivo
       ├─ percorre o catálogo do AniList
       ├─ resolve identidades, calcula franquias, aplica overrides
       ├─ valida invariantes (tmdb e simkl só a partir das fases 3 e 4)
       └─ grava public/data/anime-map.json (se as linhas mudaram) + relatório
Cloudflare Pages publica o app e o JSON
  └─ src/api/animeMap.js → src/logic/identity.js
       ├─ deduplicação e consolidação de listas
       ├─ agrupamento do grid (com fallback regex)
       └─ referência para enriquecimento sob demanda
Drawer ou hero
  └─ coluna tmdb → /api/tmdb/* → TMDB (cache de borda + cache local)
Conexão Simkl
  └─ PIN → token no dispositivo → /api/simkl/* → Simkl (lista privada, sem cache)
```

## 4. Identidade e franquias (fases 1 e 2)

### 4.1 Fontes

| Fonte | Uso | Observação |
| --- | --- | --- |
| `https://raw.githubusercontent.com/Fribb/anime-lists/<sha>/anime-list-full.json` | Mapeamento AniList, MAL e Kitsu | Fonte comunitária; pode ter lacunas e erros |
| AniList GraphQL (`https://graphql.anilist.co`) | IDs, `idMal` e relações tipadas | Consultado pelo ETL, nunca em tempo de execução |

O Fribb é a única fonte externa de mapeamento. As medições de 01/12/2026 são referências históricas, não garantias de cobertura futura.

**Proveniência.** No início da execução, resolver o `master` do Fribb para o SHA do commit pela API do GitHub e baixar o arquivo por esse SHA, o que torna a geração reproduzível. **Se o SHA não puder ser resolvido, a geração aborta** e o arquivo anterior permanece. Em execução local, `--allow-unpinned` permite usar o `master`, e o relatório marca a fonte como não fixada (`pinned: false`). Registrar no relatório: data de geração, versão do ETL, URL e SHA, SHA-256 dos arquivos de entrada, contagem de linhas e de vínculos por provedor.

### 4.2 Modelo conceitual

- **Identidade da obra:** define se duas entradas de provedores são o mesmo anime. Usada para deduplicação e consolidação.
- **Franquia:** agrupa obras distintas relacionadas. Não significa que sejam a mesma obra.
- **Enriquecimento:** associa metadados opcionais (TMDB, Simkl) a uma identidade já resolvida. Nunca determina identidade.

Temporadas, filmes, OVAs, remakes e spin-offs continuam sendo obras distintas, salvo vínculo explícito e confiável de identidade. Pertencer à mesma franquia **não autoriza** mesclar notas, status, progresso ou metadados de obras diferentes.

### 4.3 Formato do `anime-map.json`

Caminho: `public/data/anime-map.json`. Na Fase 1 são quatro colunas; `tmdb` e `simkl` entram nas fases 3 e 4.

```json
{
  "v": 1,
  "generatedAt": "2026-12-01T06:17:00Z",
  "etlVersion": "2.1.0",
  "source": { "name": "Fribb/anime-lists", "revision": "<sha>", "sha256": "..." },
  "cols": ["anilist", "mal", "kitsu", "franchise"(,
  "rows": [
    [290, 290, 265, 290(,
    [null, 5114, null, null(
  (
}
```

- `cols` define a posição de cada coluna. O cliente localiza os índices pelo nome, nunca presume ordem fixa.
- Cada linha é uma **identidade de obra**, não uma franquia.
- `anilist`, `mal`, `kitsu` (e `simkl` na Fase 4) são inteiros positivos ou `null`.
- `franchise` é o menor AniList ID do grupo, ou `null` para obra isolada.
- `tmdb` (Fase 3) é uma string tipada ou `null`, conforme a seção 5.2.
- A posição da linha é só um índice transitório da versão carregada. Nunca gravar nem usar como identificador persistente.
- Ordenação determinística: AniList crescente (nulos por último), depois MAL e Kitsu.
- Uma linha de `rows` por linha de texto, para o diff do Git mostrar só o que mudou.
- `generatedAt`, `etlVersion` e `source` só são regravados quando as `rows` mudam, para descreverem as linhas realmente publicadas. Sem mudança nas linhas, não há commit.

**Compatibilidade.** Colunas novas entram só no final e são declaradas em `cols`. Clientes antigos ignoram colunas desconhecidas, e coluna ausente equivale a `null`. `v` só sobe em mudança incompatível (formato de `rows` ou significado de coluna existente). Se `v` for maior que o suportado, o cliente ignora o mapa inteiro e mantém o comportamento atual.

**Validação por tipo de coluna.** Não aplicar uma regra genérica de “todo ID é inteiro”. Colunas de ID aceitam só inteiros positivos. `tmdb` aceita só os formatos tipados da seção 5.2. Valor inválido vira `null` e entra no relatório.

### 4.4 ETL: `scripts/build-anime-map.mjs`

- Node 20+, sem dependências, com `fetch` nativo. Execução local: `node scripts/build-anime-map.mjs`.
- `--dry-run`: executa, valida e gera o relatório sem alterar o JSON publicado.
- `--accept-change`: permite uma variação de volume acima do limite, mediante execução intencional.
- `--allow-unpinned`: só para execução local. Permite usar o `master` do Fribb quando o SHA não puder ser resolvido, e o relatório marca a fonte como não fixada. Nunca usado na Action.
- Action **diária** (06:17 UTC) e `workflow_dispatch` com entrada `dry_run`. Diária porque o custo é baixo (\~450 requisições) e os títulos da temporada atual são os que mais sofrem com a defasagem do Fribb. O contador de fallback do cliente (4.10) é uma métrica local e não decide isso sozinho. Semanal só se os termos ou limites do AniList pedirem.
- **Tempo:** `timeout-minutes: 45` no job e limite global de 40 minutos no script, que aborta de forma graciosa (arquivo anterior preservado). Se o AniList estiver com limite reduzido (por exemplo, 30 requisições por minuto, confirmar), \~450 páginas levam cerca de 15 minutos sem retentativas.
- Timeout por requisição, tentativas limitadas, backoff exponencial com jitter e respeito a `Retry-After` em 429. Uma página essencial do AniList que falhar após as tentativas aborta a geração, e o arquivo anterior permanece.
- Requisições em sequência, com pausa entre páginas, para não sobrecarregar o AniList.

#### 4.4.1 Leitura do Fribb

Para cada entrada com ao menos um ID entre AniList, MAL e Kitsu, normalizar os IDs: só inteiros positivos, o resto vira `null`. Linhas sem nenhum ID suportado são descartadas e contadas.

Se `mal_id` vier como lista, ignorar esse ID e registrar a ocorrência. Em 01/12/2026 não há nenhum caso. Se mais de 1% das linhas vier assim, tratar como mudança de estrutura da fonte e abortar.

#### 4.4.2 Percurso do AniList

Paginação por cursor de ID (`Page(page: 1, perPage: 50)` com `media(type: ANIME, id_greater: $cursor, sort: ID)`), obtendo `id`, `idMal` e relações tipadas (`relationType`, `node.id`, `node.type`). Manter `page: 1` evita degradação de offset alto. Pedir `format` só se o relatório for usá-lo.

Antes de implementar, confirmar no schema oficial a query, a paginação, os limites e os termos de uso. Não assumir que \~450 chamadas continuarão permitidas. Normalizar `idMal` para inteiro positivo ou `null`. O mapa só é publicado se o percurso estiver completo.

#### 4.4.3 Fusão de IDs

Invariante: cada par `(provedor, id)` pertence a no máximo uma linha.

| Situação | Ação |
| --- | --- |
| AniList ID já tem linha e `idMal` é nulo | nada |
| AniList ID já tem linha sem MAL e o `idMal` está livre | preencher o MAL ID |
| AniList ID já tem linha com MAL diferente e o `idMal` está livre | trocar pelo do AniList e relatar; o MAL ID antigo fica sem linha (cai na chave sintética `mal:`) |
| `idMal` já pertence a outra linha, com ou sem AniList | manter o valor atual e relatar o conflito. Fundir linhas existentes pode colidir IDs de MAL ou Kitsu, e isso fica para um override `link` |
| AniList ID sem linha e `idMal` pertence a uma linha sem AniList | anexar o AniList ID a essa linha |
| AniList ID sem linha e `idMal` livre ou nulo | criar linha nova (cobre títulos que o Fribb ainda não mapeou) |

- Um vínculo que uniria duas linhas com AniList IDs diferentes nunca funde: registrar o conflito.
- Overrides manuais corrigem vínculos de forma explícita e auditável.
- Toda divergência vai ao relatório com os IDs envolvidos e a decisão tomada.

Implementar com resolução determinística e testes de conflito.

### 4.5 Franquias

Union-Find sobre as linhas, com as relações do AniList:

```js
const EDGE_TYPES    = ['PREQUEL', 'SEQUEL', 'PARENT', 'SIDE_STORY', 'SUMMARY'(;
const STRICT_TYPES  = ['PREQUEL', 'SEQUEL', 'PARENT'(;
const MAX_COMPONENT = 200;
```

Essas listas são uma política inicial, a validar com exemplos reais, não uma definição universal de franquia. `SIDE_STORY` pede atenção especial: provavelmente é o tipo que liga os filmes de One Piece à série (o que se quer) e também o candidato mais provável a unir demais, como *Today’s Menu for the Emiya Family* com *Fate/stay night*, se o AniList o tipar assim (não verificado). Use esse par, One Piece e Fate, para calibrar na primeira semana. Se `SIDE_STORY` precisar sair da lista, avaliar antes o efeito sobre os filmes. Não configurar por grupo; corrigir casos pontuais com `notSameFranchise`.

1. Considerar só relações cujo nó seja `ANIME`.
2. Unir as identidades ligadas por tipos em `EDGE_TYPES`.
3. Aplicar `notSameFranchise` e `sameFranchise` dos overrides.
4. Se um componente exceder `MAX_COMPONENT`, recalculá-lo só com `STRICT_TYPES`.
5. Se ainda exceder, deixar seus membros com `franchise = null` e destacar o caso no relatório.
6. Para cada grupo com duas ou mais obras, usar o menor AniList ID como identificador. Obra isolada recebe `null`.

Ficam de fora, de propósito: `SPIN_OFF`, `ALTERNATIVE`, `CHARACTER`, `ADAPTATION`, `OTHER`, `SOURCE`, `COMPILATION` e `CONTAINS`. Avaliar casos concretos antes de mudar a política. `MAX_COMPONENT` protege contra agrupamentos excessivos; não é regra semântica sobre o tamanho de uma franquia.

O relatório distingue: obra sem relação encontrada; obra sem cobertura de relações (por exemplo, sem AniList); grupo recusado por exceder o limite; vínculo removido ou incluído por override.

O cliente continua usando `extractBaseFranchiseTitle` quando `franchise` for `null`. A franquia serve à organização do grid; não iguala notas nem pontuações de obras diferentes.

### 4.6 Overrides

Caminho: `data/anime-map.overrides.json`. O Fribb não aceita correções, então este arquivo é o único caminho para corrigir um caso.

```json
{
  "franchiseEnabled": true,
  "link": [
    { "ids": [{ "anilist": 1 }, { "mal": 5 }(, "note": "Mesma obra; vínculo ausente na fonte" }
  (,
  "sameFranchise": [
    { "anilist": [10, 20(, "note": "Relação confirmada manualmente" }
  (,
  "notSameFranchise": [
    { "anilist": [30, 40(, "note": "Crossover que não deve unir os grupos" }
  (
}
```

- `link` corrige identidade; `sameFranchise` e `notSameFranchise` corrigem franquia. Toda regra exige `note`.
- Overrides contraditórios ou inválidos abortam a geração.
- **Interruptor de emergência:** `franchiseEnabled: false` grava todas as franquias como `null` e mantém a identidade. Campo ausente vale `true`. Persiste nas execuções diárias, diferente de reverter só o commit do arquivo, que a Action regeneraria no dia seguinte. Para erro pontual, prefira `notSameFranchise`.

### 4.7 Validações do ETL

**Abortar sem substituir o arquivo anterior quando:**

- o Fribb falhar, vier inválido ou mudar de estrutura;
- o SHA do Fribb não puder ser resolvido (salvo `--allow-unpinned`, só em execução local);
- o percurso do AniList estiver incompleto;
- o catálogo ficar abaixo do piso (referência: 30.000 linhas). Vale sempre, inclusive na primeira geração;
- já existir arquivo publicado e as linhas variarem mais de 5%, salvo `--accept-change`. **Na primeira geração não há arquivo anterior:** o gate de variação é pulado e passa a valer na segunda execução;
- houver ID duplicado entre linhas para o mesmo provedor;
- um `franchise` não apontar para um AniList ID existente, ou um grupo tiver menos de duas obras;
- os overrides forem inválidos ou contraditórios.

**Não abortar** (o valor vira `null` e vai ao relatório): referência `tmdb` inválida ou com ID TMDB múltiplo, `simkl_id` inválido, componente de franquia acima do limite. TMDB e Simkl são opcionais e falham de forma aberta.

Piso e limite percentual são alarmes operacionais, não validação de qualidade. Mudanças legítimas devem poder ser aprovadas com `--accept-change` e relatório.

### 4.8 Relatório

`anime-map-report.json`, subido pela Action como artifact com retenção de 30 dias, com: total de linhas e cobertura por provedor; IDs acrescentados, removidos, normalizados ou descartados; conflitos e decisões; SHA e hash das fontes; quantidade e cobertura de franquias; maiores componentes e os acima de 100; casos sem cobertura de relações; cobertura TMDB por tipo e `simkl_id` preenchidos (quando existirem); diferenças em relação ao arquivo anterior.

### 4.9 GitHub Actions

- Workflow diário e `workflow_dispatch` com entrada `dry_run` (YAML no Apêndice B).
- `permissions: contents: write` só para o job que publica.
- Sem percurso completo do AniList em `pull_request`.
- Commit só quando o JSON mudar. O commit dispara o deploy no Cloudflare Pages.
- Em falha, preservar o arquivo anterior e subir o relatório quando possível.
- Workflows agendados em repositório público são desativados após 60 dias sem atividade. Os commits de dados contam como atividade, e o `workflow_dispatch` reativa manualmente.

### 4.10 Cliente: carregamento e resolução

**`src/api/animeMap.js`**

- `loadAnimeMap()` busca `${import.meta.env.BASE_URL}data/anime-map.json` uma vez por sessão, usando o cache HTTP e o ETag do Cloudflare Pages. Sem IndexedDB.
- Lê as colunas pelo nome em `cols`.
- Em erro, mapa incompatível, versão futura ou mapa inválido, retorna `null` e mantém o comportamento atual.
- **Validação defensiva ao carregar:** `buildIndex` devolve `null` (e o mapa é descartado, com aviso em desenvolvimento) se encontrar um ID que não seja inteiro positivo ou o mesmo `(provedor, id)` em duas linhas. O ETL já valida duplicidade, mas o cliente não confia nisso: com `Map.set`, a última ocorrência sobrescreveria a anterior em silêncio.
- Reconstrói os índices a cada carga do mapa. Nunca retém `row:i` entre versões.

**Contrato de entrada.** Cada adaptador em `src/api/` entrega o formato `ProviderEntry` (JSDoc no Apêndice A), com `provider`, `id` nativo, `anilistId`, `malId`, `kitsuId`, `simklId`, `title`, `year`, `updatedAt` e `format`. Os adaptadores mapeiam os payloads reais para esse contrato. Não presumir nomes de campos de APIs externas sem conferir a resposta real.

**Regra de resolução** (código no Apêndice A):

1. **ID nativo** `(provider, id)`. Se achar linha, ela vale. Se IDs secundários apontarem para outra linha, devolve o resultado com `conflict`, mas o nativo prevalece.
2. **IDs secundários.** Se todos apontarem para a mesma linha, vale essa. Se apontarem para linhas diferentes, é conflito: não escolher a primeira, e cair em chave isolada `provider:id`, sem franquia.
3. **Chave sintética compartilhada**, quando não há linha: `mal:{id}`, depois `anilist:{id}`, depois `simkl:{id}`. Ela evita duplicar entre provedores sem depender de título.
4. **Título normalizado + ano**, o comportamento atual, só se não houver nenhum ID compartilhável (por exemplo, Kitsu sem mapeamentos). Não é identidade determinística.

O retorno traz `key`, `franchise`, `via` (`map` ou `fallback`) e, quando houver, `conflict`. `key` e `franchise` valem só em execução.

**Cobertura e conflitos.** `resolveBatch` conta `total`, `byFallback` e `conflicts`, e guarda até 20 amostras de conflito (`conflictSamples`, com os IDs envolvidos). A métrica é local: mede só as listas carregadas naquela execução, serve para testes e avaliação com as suas contas e contas de teste, e não representa a experiência agregada dos usuários. Sozinha, não justifica a frequência do ETL. As amostras são o caminho para corrigir um vínculo errado do Fribb: ver o conflito em desenvolvimento e criar o override `link` no ETL. Tudo fica em memória e pode ser lido em desenvolvimento. Nada é enviado a lugar nenhum.

**Kitsu (spike de 30 minutos antes do patch do cliente).** Confirmar se `include=anime.mappings` devolve `anilist/anime` e `myanimelist/anime` com `externalId`, e validar tempo de resposta/estabilidade mantendo `page[limit(=500` (reduzir se o payload de `included` ficar pesado). Se só um existir, usar o que existir. Se nenhum existir, preservar o fallback atual. Documentar a resposta real usada no adaptador.

**Consolidação de contas.** Status, progresso e nota pertencem à obra na lista, não à franquia. Quando duas entradas resolvem para a mesma obra:

- Normalizar `updatedAt` para época UTC e comparar quando ambos forem válidos. AniList, MAL e Kitsu são tratados como comparáveis (confirmar nos adaptadores). O Simkl só entra na comparação depois de confirmar que o seu timestamp é de alteração da lista, e não de último episódio assistido.
- Em empate (diferença menor que 1 segundo), ausência ou timestamp não comparável: prioridade AniList > MAL > Kitsu > Simkl.
- Não somar progresso de fontes diferentes e não contar a obra duas vezes.

**Usuários sem AniList** continuam funcionando com IDs nativos de MAL e Kitsu e o mapa estático. O AniList não é consultado em tempo de execução para resolver identidade. Sem metadados suficientes para o perfil de gosto, a entrada aparece na lista sem contribuir para o cálculo.

### 4.11 Testes

**ETL:** normalização e rejeição de IDs inválidos; `mal_id` em lista ignorado e relatado; matriz completa de casos do `idMal` (tabela da 4.4.3: preencher, trocar, manter com conflito, anexar, criar); conflito sem fusão indevida; IDs duplicados não ficam em linhas diferentes; overrides de identidade e franquia (inclusive contraditórios); franquias por relações tipadas e limites; interruptor `franchiseEnabled: false`; primeira geração sem arquivo anterior (só vale o piso); variação acima de 5% aborta e `--accept-change` permite; arquivo anterior preservado em qualquer falha; `--dry-run` não altera o publicado; proveniência e hashes no relatório.

**Cliente:** a mesma obra em AniList, MAL e Kitsu resolve para uma identidade; o ID nativo prevalece sobre secundários conflitantes; secundários em linhas diferentes geram conflito e chave isolada; **Fribb errado com adaptador certo:** o nativo prevalece, `conflict` aparece no resultado e em `conflictSamples`, e nenhuma fusão é feita (decisão consciente, documentada por este teste); ordem diferente em `cols` dá o mesmo resultado; colunas ausentes e desconhecidas são toleradas; versão futura ou falha de carregamento mantém o comportamento atual; `row:i` é reconstruído após recarga; usuário sem AniList resolve MAL e Kitsu; título semelhante ou remake não é fundido; `resolveBatch` conta fallbacks e conflitos.

**Também testar.** ETL: SHA do Fribb não resolvido aborta, e `--allow-unpinned` marca a fonte como não fixada. Cliente: mapa com ID duplicado ou inválido é descartado e o app segue com o comportamento atual.

**Regressão.** Um conjunto fixo de 10 a 20 listas de exemplo (AniList, MAL, Kitsu e mistas), com resultado esperado versionado: itens únicos, deduplicações, franquias e as 10 primeiras recomendações. As mudanças precisam ser explicáveis; não se exige ranking idêntico. Garantir: a mesma obra em provedores diferentes aparece uma vez, temporadas distintas continuam distintas, original e remake continuam separados, obra sem mapeamento ou sem franquia usa o comportamento atual, franquias independentes não são unidas.

**Validação manual:** One Piece (série e filmes), Fate, Monogatari, Detective Conan e Isekai Quartet, mais exemplos de remakes, crossovers e spin-offs.

## 5. Fase 3: enriquecimento com TMDB (`❌ Descartado`)

> [!WARNING(
> **Descartado (Patches 3 e 4):** mantido abaixo apenas como registro histórico da spec. A licença gratuita do TMDB é não comercial e conflita com a monetização futura via AdSense (decisão registrada em [roadmap_ordem_execucao.md((./roadmap_ordem_execucao.md)).

### 5.1 Escopo

Sinopse em pt-BR, backdrop 16:9 e disponibilidade de streaming por região (padrão `BR`), buscados **sob demanda** quando o usuário abre um título e guardados em cache. O TMDB enriquece uma obra já identificada; nunca determina identidade.

### 5.2 Coluna `tmdb` no mapa

O ETL da Fase 3 acrescenta `tmdb` no final de `cols`, sem mudar `v`. O valor é uma string tipada ou `null`:

| Dado do Fribb | Valor em `tmdb` |
| --- | --- |
| `themoviedb_id.tv` com `season.tmdb` ≥ 1 | `tv:44298:2` |
| `themoviedb_id.tv` com `season.tmdb` 0 ou ausente | `tv:44298` (nível série; temporada 0 é especial) |
| `themoviedb_id.movie` com 1 ID | `movie:128` |
| `themoviedb_id.movie` com 2 ou mais IDs | `null`, registrado no relatório |
| sem `themoviedb_id` | `null` |

Referência inválida vira `null` e vai ao relatório; nunca aborta a geração. Não há busca por título nem `/find` no ETL (só 164 linhas sem TMDB teriam IMDb ou TVDB, o que não compensa).

**Cobertura medida em 01/12/2026**, nas linhas com AniList: 40% (8.294 de 20.942). Por tipo: TV 72%, OVA 60%, filme 39%, ONA 14%, especial 6%. Só 77 das 13.197 linhas sem AniList têm TMDB. “Sem TMDB” é um caso normal na UI, não um erro.

### 5.3 Proxy: `functions/api/tmdb/[[path((.ts`

- Segredo `TMDB_READ_TOKEN` (o “API Read Access Token”) como variável de ambiente do Pages. Nunca no bundle.
- Só `GET`. Outros métodos devolvem 405. Host de origem fixo.
- Rotas permitidas, com IDs numéricos validados (qualquer outra devolve 404): `/tv/{id}`, `/tv/{id}/images`, `/tv/{id}/watch/providers`, `/tv/{id}/season/{n}`, `/tv/{id}/season/{n}/watch/providers`, `/movie/{id}`, `/movie/{id}/images`, `/movie/{id}/watch/providers`.
- Parâmetros aceitos: `language` e `include_image_language` (o proxy força `pt,en,null` nas rotas de imagens). Qualquer outro devolve 400.
- Não repassar cabeçalhos nem cookies do cliente. Só mesma origem, sem CORS aberto.
- Timeout de 8 segundos e limite de tamanho da resposta (1 MB). Erros devolvem um JSON genérico, sem detalhes internos, e o token nunca vai para log.
- Cache de borda com chave igual ao caminho normalizado mais os parâmetros permitidos: detalhes e imagens 7 dias, `watch/providers` 12 horas, 404 por 24 horas. Respostas 5xx e 429 não são guardadas. Em 429, repassar `Retry-After`; o cliente não repete naquela sessão.

### 5.4 Cliente

- **`src/api/tmdb.js`:** `parseTmdbRef('tv:44298:2')` devolve `{ type, id, season }`, mais `fetchDetails`, `fetchImages` e `fetchWatchProviders`, todas via proxy.
- **`src/logic/enrichment.js`** (funções puras): `pickOverview`, `pickBackdrop`, `groupProviders`.
- **Cache:** `cache/apiCache.js` (LRU), TTL de 7 dias para detalhes e imagens e 12 horas para provedores.

**Sinopse, em ordem:** (1) pt-BR da temporada, se a referência tiver temporada e o texto for utilizável; (2) pt-BR da série ou do filme; (3) sinopse do provedor com a tradução atual por IA; (4) sinopse original. **Utilizável** significa `texto.trim().length >= 40`. O TMDB devolve texto vazio quando não há tradução, e texto abaixo disso conta como ausente.

**Backdrop:** sempre o da série. Pelo que sei, as temporadas do TMDB só têm posters (confirmar). Critérios em ordem: sem idioma (`iso_639_1` nulo); largura de pelo menos 1280 (senão a maior disponível); `vote_average` decrescente. Hero em `w1280` e drawer em `w780`, após conferir esses tamanhos na configuração oficial. Imagem que falhar ao carregar volta ao poster do provedor com desfoque. Nunca copiar para o Storage.

**Onde assistir:**

- Endpoints diretos: temporada (`/tv/{id}/season/{n}/watch/providers`) quando houver temporada, senão série ou filme. Nunca `append_to_response`, porque há relatos de resultado diferente. Se a temporada vier vazia para a região, tentar uma vez o nível da série.
- A resposta traz, por país, `flatrate`, `free`, `ads`, `rent` e `buy`, com nome e logo, mais um `link`. Pelo que lembro, esse `link` aponta para a página do TMDB e não para o provedor (confirmar). Nunca prometer link direto ao provedor.
- Região padrão `BR`, configurável nas preferências (localStorage), validada contra uma lista fixa de códigos ISO 3166-1.
- Bloco no drawer com três grupos: **Assinatura** (`flatrate`), **Grátis** (`free` e `ads`) e **Alugar ou comprar** (`rent` e `buy`, recolhido). Sem dados para a região: “Sem dados de streaming para esta região”.

**Atribuição e licença.** TMDB: logo aprovado, sem alteração, e o aviso de que o produto usa a API do TMDB mas não é endossado nem certificado por ele, na página de créditos. O uso é gratuito para fins não comerciais; se o AniMatch for monetizado, é preciso um acordo comercial. JustWatch: o texto “Dados de streaming por JustWatch” fica visível no próprio bloco, ao lado do dado.

### 5.5 Testes e aceite

- **ETL:** codificação de `tmdb` nos cinco casos da tabela; referência inválida vira `null` sem abortar.
- **Proxy:** rota fora da lista (404), parâmetro desconhecido (400), método não GET (405), cache hit, 429 repassado com `Retry-After`, resposta acima do limite, token ausente sem vazar nada.
- **Cliente:** `parseTmdbRef`; `pickOverview` (vazio e texto curto caem no próximo nível); `pickBackdrop`; `groupProviders`; região sem dados; falha do proxy mantém a UI atual.
- **Aceite:** numa série de TV com TMDB, o drawer mostra sinopse pt-BR, backdrop e streaming com atribuição; num título sem TMDB, a UI é idêntica à atual, sem erro no console; o token não aparece em `dist/`. Teste manual com 5 a 10 títulos conhecidos antes de tornar o bloco padrão, porque a cobertura de streaming de anime no Brasil não foi verificada.

## 6. Fase 4: Simkl

### 6.1 Escopo e condição de início

Importar, **somente leitura**, a lista de anime do usuário (status, nota e progresso). Só começa se houver demanda real. Antes de codar, validar na documentação oficial e com uma conta de desenvolvedor: autenticação, endpoints, campos dos itens, cabeçalhos obrigatórios, rate limit e regras de uso. Não implementar a partir de bibliotecas de terceiros. Fora de escopo: escrita no Simkl, scrobble, filmes e séries que não sejam anime.

### 6.2 Autenticação e o token

- Fluxo por PIN, que segundo as fontes não exige `client_secret` nem redirect URI (confirmar): o cliente pede o código, a UI mostra o código e o link de verificação, e consulta no intervalo que a API informar até receber o token ou expirar.
- O token fica em `localStorage`, nunca no Supabase, em logs ou no bundle. “Desconectar” apaga. Um 401 apaga o token e volta ao estado “Conectar Simkl”.
- **Risco:** qualquer XSS no domínio lê o token. Mitigações: Content-Security-Policy restritiva, nenhum script de terceiros no domínio do app, nenhum HTML vindo de dados externos sem sanitização, e o token nunca em log. Tratar o token como credencial sensível.

### 6.3 Proxy: `functions/api/simkl/[[path((.ts`

- Rotas permitidas: as do PIN, `GET /sync/all-items/anime/` e `GET /sync/activities` (confirmar caminhos na documentação). O resto devolve 404.
- Só `GET`, ou `POST` onde o PIN exigir. Acrescenta `simkl-api-key` (o `client_id`, que pode ser variável pública), `app-name`, `app-version` e `User-Agent`, se as regras exigirem.
- Repassa só o cabeçalho `Authorization` enviado pelo cliente e não guarda token.
- Respostas com `Cache-Control: no-store`. Mesmos limites de timeout e de tamanho do proxy do TMDB.

### 6.4 Adaptador: `src/api/simkl.js`

Devolve `ProviderEntry` (Apêndice A) e usa só a seção `anime`.

| Simkl | AniMatch |
| --- | --- |
| `watching` | em andamento |
| `plantowatch` | planejado |
| `completed` | concluído |
| `dropped` | abandonado |
| `hold` | pausado |
| nota 1 a 10 | nota inteira na escala 0 a 10, ou `null` |
| episódios assistidos e total | progresso, quando houver |

- IDs: preencher `simklId` e também `malId`, `anilistId` e `kitsuId` quando o payload trouxer.
- **`updatedAt`:** usar o timestamp de **modificação da entrada na lista**, se a API fornecer. Se só houver data de atividade de episódio (último assistido), deixar `null`. A consolidação então cai na prioridade AniList > MAL > Kitsu > Simkl, em vez de deixar uma marcação de episódio vencer uma nota mais antiga de outro provedor.
- V1: busca a lista completa sob demanda, com cache de 10 minutos. `sync/activities` fica para otimização posterior.

### 6.5 Identidade e perfil

- O índice inclui `simkl:` (coluna `simkl`, lida pelo nome). Um item do Simkl normalmente traz `mal`, que o liga ao mesmo anime de uma conta MAL; a coluna `simkl` cobre os casos sem `mal`.
- O AniList não é consultado em tempo de execução. O ETL cria linha para todo título do AniList com `idMal`, então um item Simkl com `mal` quase sempre cai numa linha com AniList. Item sem linha com AniList aparece na lista consolidada com o título do Simkl, mas **não contribui para o perfil de gosto**.

### 6.6 UI, testes e aceite

- Na landing, “Simkl” entra no seletor de plataforma. Ao escolhê-lo, no lugar do campo de usuário aparece “Conectar Simkl”, com os estados: não conectado, aguardando código, conectado e expirado. Se as regras da API exigirem link de volta, exibi-lo.
- **Testes (MSW):** mapeamento de status, nota e progresso; entrada sem `mal`; `updatedAt` nulo quando só há atividade de episódio; 401 apaga o token; fluxo PIN (sucesso, expiração, cancelamento); proxy (rotas, `Authorization` repassado sem armazenar, `no-store`); identidade (Simkl com `mal` gera a mesma chave que a entrada MAL; sem `mal` mas com `simkl` na linha resolve; sem nada cai em `simkl:{id}`); coluna `simkl` no ETL.
- **Aceite:** conectar por PIN em menos de um minuto; o mesmo anime em Simkl e MAL aparece uma vez; desconectar apaga o token; o token não aparece no Supabase, em logs nem em `dist/`.

## 7. Plano de implementação

Patches consolidados, cada um passando pelo pipeline de validação (clone → `git apply` → `npm install` → lint → vitest → build).

| Patch | Conteúdo | Antes |
| --- | --- | --- |
| 1. ETL (fases 1 e 2) | `scripts/build-anime-map.mjs`, overrides, Action, primeiro JSON, testes do ETL | nada |
| 2. Cliente (fases 1 e 2) | `animeMap.js`, `identity.js`, adaptadores no contrato, consolidação, grid por franquia com fallback, testes e fixtures de regressão | spike do Kitsu (30 minutos) |
| ~~3. Fase 3, ETL e proxy~~ | `❌ Descartado` — coluna `tmdb`, proxy do TMDB (conflito licença × AdSense) | — |
| ~~4. Fase 3, cliente~~ | `❌ Descartado` — `tmdb.js`, `enrichment.js`, drawer/hero TMDB | — |
| 5. Fase 4 | coluna `simkl`, proxy, adaptador, PIN, identidade, testes | validação do Simkl e demanda real |

Se os patches 3 e 4 ficarem pequenos, juntar em um só. Commits no padrão do projeto, por exemplo `feat(dados): adicionar coluna tmdb ao anime-map`.

## 8. Riscos e pontos a confirmar

| Risco | Mitigação |
| --- | --- |
| Vínculo errado ou defasado no Fribb | Overrides `link`, ETL diário, relatório e `conflictSamples` no cliente |
| Conflito esconde um vínculo errado do Fribb (nativo prevalece) | Teste documentado, `conflictSamples` e override `link` |
| `SIDE_STORY` agrupando demais, ou filmes saindo do grupo | Calibrar com One Piece e Fate; `notSameFranchise` |
| Limites e termos do AniList para o percurso | Confirmar antes de codar; Action semanal como plano B |
| Timeout do job em dia de AniList lento | 45 minutos no job, 40 no script, aborta preservando o arquivo |
| Action agendada desativada após 60 dias sem atividade | Commits de dados contam; `workflow_dispatch` reativa |
| Branch protection na `main` bloqueando `git push` da Action | Conferir regras da `main` antes do primeiro agendamento; usar `concurrency` no workflow para evitar corrida |
| Cache do `anime-map.json` no Cloudflare Pages | Conferir `ETag` e `Cache-Control` no primeiro deploy; se o Pages cachear demais, `public/_headers` com `/data/*` e `Cache-Control: public, max-age=0, must-revalidate` |
| Cobertura de TMDB (40%) e de streaming de anime no Brasil | UI trata “sem TMDB”; teste manual com 5 a 10 títulos |
| Licença do TMDB (uso não comercial) | Revisar se o AniMatch for monetizado |
| Simkl: documentação, timestamp e token | Validar na fonte oficial; `updatedAt` nulo sem data de modificação; CSP e cuidados com XSS |

## 9. Checklist de aceite

**Fases 1 e 2:** a Action roda sozinha, só comita quando as `rows` mudam e preserva o arquivo anterior em qualquer falha; a primeira geração passa só pelo piso; o mesmo anime em duas contas aparece uma vez; `franchiseEnabled: false` gera tudo sem franquias; `byFallback` e `conflicts` legíveis em desenvolvimento; cabeçalhos de cache do JSON conferidos no primeiro deploy; `lint`, `vitest run` e `build` passam.

**Fase 3:** os critérios da 5.5.

**Fase 4:** os critérios da 6.6.

## 10. Referências

- Fribb/anime-lists: `https://github.com/Fribb/anime-lists`
- AniList API: `https://docs.anilist.co`
- Kitsu API: `https://kitsu.docs.apiary.io`
- TMDB API: `https://developer.themoviedb.org`
- Simkl API: `https://simkl.docs.apiary.io`
- Cloudflare Pages, arquivo `_headers`: `https://developers.cloudflare.com/pages/configuration/headers/`
- GitHub Actions, workflows agendados: `https://docs.github.com/actions`

## 11. Mudanças em relação à v2

- Falha aberta para TMDB e Simkl: referência inválida vira `null`; só identidade, franquia e overrides abortam.
- Gate da primeira geração restaurado (só vale o piso).
- Fases definidas como capacidades; patches como entregas; `franchiseEnabled` separa a Fase 1 da Fase 2.
- ETL diário (a v2 dizia semanal), pelo custo baixo e pela defasagem dos títulos novos. O contador `byFallback` voltou como métrica local de teste, e não como critério de cadência.
- Valores padrão onde a v2 dizia “definir depois”: sinopse utilizável, backdrop, timestamps comparáveis, chave isolada em conflito, regra do `idMal` divergente e `mal_id` em lista.
- Mapa de Fase 1 com quatro colunas; `tmdb` e `simkl` entram nas fases 3 e 4.
- Removido o `Media(idMal)` em tempo de execução no Simkl.
- Patches consolidados, em vez de pequenos.
- Proveniência por SHA da fonte, gravada só quando as linhas mudam. SHA não resolvido aborta a geração (exceção só em execução local).
- Listas e formatação corrigidas; código de referência no apêndice.
- Da primeira revisão da v2.1: matriz de casos do `idMal`, teste de “Fribb errado com adaptador certo”, `conflictSamples`, nota de calibração do `SIDE_STORY`, `updatedAt` do Simkl só com data de modificação, timeouts definidos e verificação do cache do JSON.
- Da segunda revisão: validação defensiva do mapa no cliente (ID inválido ou duplicado descarta o mapa).

## Apêndice A: código de referência

```js
/**
 * @typedef {Object} ProviderEntry
 * @property {'anilist'|'mal'|'kitsu'|'simkl'} provider
 * @property {string|number} id               id do próprio provedor
 * @property {number|null} [anilistId(
 * @property {number|null} [malId(
 * @property {number|null} [kitsuId(
 * @property {number|null} [simklId(
 * @property {string} title
 * @property {number|null} [year(
 * @property {string|null} [updatedAt(        ISO; null sem data de modificação da lista
 * @property {string} [format(                TV, MOVIE, OVA..., para o grid
 */

const PROVIDERS = ['anilist', 'mal', 'kitsu', 'simkl'(;

// Devolve null se o mapa for inválido; o app segue com o comportamento atual.
export function buildIndex(map) {
  const col = Object.fromEntries(map.cols.map((c, i) => [c, i());
  const idx = new Map();
  for (let i = 0; i < map.rows.length; i++) {
    for (const p of PROVIDERS) {
      const v = col[p( === undefined ? null : map.rows[i([col[p((;
      if (v == null) continue;
      if (!Number.isInteger(v) || v <= 0) return null;   // ID inválido
      const k = p + ':' + v;
      if (idx.has(k)) return null;                        // duplicado: mapa corrompido
      idx.set(k, i);
    }
  }
  return { idx, col };
}

export function resolveEntry(entry, map, index) {
  const { provider, id, title, year } = entry;
  const ids = {
    anilist: entry.anilistId,
    mal: entry.malId,
    kitsu: entry.kitsuId,
    simkl: entry.simklId,
    [provider(: id,
  };
  const rowOf = (p) => (ids[p( != null ? index?.idx.get(p + ':' + ids[p() : undefined);
  const hit = (i, conflict) => ({
    key: 'row:' + i,
    franchise: map.rows[i([index.col.franchise( ?? null,
    via: 'map',
    ...(conflict && { conflict }),
  });

  const native = rowOf(provider);
  const others = [
    ...new Set(PROVIDERS.filter((p) => p !== provider).map(rowOf).filter((i) => i != null)),
  (;

  // 1. ID nativo prevalece; secundários divergentes viram conflito visível
  if (native != null) {
    const diverge = others.some((i) => i !== native);
    return hit(native, diverge ? { provider, id, native, others } : undefined);
  }
  // 2. Secundários: todos na mesma linha vale; linhas diferentes é conflito isolado
  if (others.length === 1) return hit(others[0();
  if (others.length > 1) {
    return { key: provider + ':' + id, franchise: null, via: 'fallback', conflict: { provider, id, others } };
  }
  // 3. Chave sintética compartilhada entre provedores
  if (ids.mal != null) return { key: 'mal:' + ids.mal, franchise: null, via: 'fallback' };
  if (ids.anilist != null) return { key: 'anilist:' + ids.anilist, franchise: null, via: 'fallback' };
  if (ids.simkl != null) return { key: 'simkl:' + ids.simkl, franchise: null, via: 'fallback' };
  // 4. Título + ano: comportamento atual, só sem ID compartilhável
  return { key: 'title:' + (cleanTitle(title) || 'unknown') + '_' + (year || 'any'), franchise: null, via: 'fallback' };
}

// Mede a cobertura do mapa em memória, nas listas carregadas. Nada é enviado a lugar nenhum.
export function resolveBatch(entries, map, index) {
  const resolved = entries.map((e) => resolveEntry(e, map, index));
  const conflicts = resolved.filter((r) => r.conflict);
  return {
    resolved,
    stats: {
      total: resolved.length,
      byFallback: resolved.filter((r) => r.via === 'fallback').length,
      conflicts: conflicts.length,
      conflictSamples: conflicts.slice(0, 20).map((r) => r.conflict),
    },
  };
}
```

## Apêndice B: workflow da Action

```yaml
name: anime-map
on:
  schedule:
    - cron: "17 6 * * *"
  workflow_dispatch:
    inputs:
      dry_run:
        description: "Roda sem gravar nem commitar"
        type: boolean
        default: false
permissions:
  contents: write
concurrency:
  group: anime-map
  cancel-in-progress: false
jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 45
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - name: Gerar anime-map
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: node scripts/build-anime-map.mjs ${{ inputs.dry_run && '--dry-run' || '' }}
      - name: Subir relatório
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: anime-map-report
          path: anime-map-report.json
          retention-days: 30
      - name: Commit se mudou
        if: ${{ !inputs.dry_run }}
        run: |
          git config user.name "anime-map-bot"
          git config user.email "bot@users.noreply.github.com"
          git add public/data/anime-map.json
          git diff --cached --quiet || (git commit -m "chore(dados): atualizar anime-map" && git push)
```

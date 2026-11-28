# AniMatch

Uma aplicação web para recomendação personalizada e análise de histórico de animes, integrando múltiplos provedores (**AniList**, **Kitsu** e **MyAnimeList**). 

O AniMatch resolve o clássico dilema da "paralisia de escolha" da sua lista: **ele analisa o seu histórico de obras concluídas e avaliadas para classificar e indicar exatamente qual anime da sua lista de planejados (*Plan to Watch / Planning*) você deve assistir a seguir**.

O sistema utiliza **modelos matemáticos e estatísticos determinísticos** (como inferência Bayesiana, análise de *lift* de frequência, similaridade de conteúdo e ensemble de scores) para prever títulos que combinam com seu perfil de gosto — sem uso de caixas-pretas ou inteligência artificial generativa.

---

## Funcionalidades Principais

- **Do Planejado ao Play (Foco em Obras Planejadas)**:
  - Cruza o perfil extraído das suas obras **concluídas** diretamente contra a sua lista de **planejados** (*Plan to Watch* / *Planning*).
  - Responde objetivamente: *"Dentre as dezenas ou centenas de animes que salvei para ver, qual é o melhor para começar agora?"*.
- **Suporte Multi-Provedor**:
  - Conexão direta com **AniList** (GraphQL) e **Kitsu** (REST v3) apenas com o nome de usuário (sem senha).
  - Suporte ao **MyAnimeList (MAL)** através de proxy backend seguro com cache e controle de CORS.
- **Recomendação Personalizada Determinística**:
  - Perfil de Gosto construído com base nas notas e gêneros das obras que você concluiu.
  - Ponderação com médias Bayesianas e ajuste de confiança para evitar distorções estatísticas.
  - Transparência total: cada recomendação exibe o motivo detalhado (*"Por que foi recomendado?"*).
- **Assistente de Decisão ("O que assistir hoje?")**:
  - Filtro interativo para ajudar na escolha imediata com base em tempo disponível, formato (série, filme, OVA) e humor.
- **Anime Wrapped**:
  - Retrospectiva anual completa do seu consumo de animes com conquistas (*badges*), total de dias/horas investidos e gêneros favoritos.
- **Dashboard Analítico**:
  - Visualizações e gráficos de distribuição de notas, formatos, status da coleção e histórico de consumo.
- **Onde Assistir (Streaming)**:
  - Indicação direta de links e disponibilidade das obras em serviços de streaming oficiais.
- **Cache em Três Níveis**:
  - Camada 1: Memória volátil durante a sessão.
  - Camada 2: Armazenamento persistente offline via IndexedDB.
  - Camada 3: Sincronização em nuvem via Supabase para usuários autenticados.
- **Autenticação e Nuvem Opcionais**:
  - Login seguro via Supabase Auth para salvar listas, preferências e tags personalizadas.
  - Isolamento estrito de dados com Row Level Security (RLS) e recurso de exclusão definitiva de conta (LGPD/GDPR).
- **Internacionalização (i18n)**:
  - Suporte completo a 3 idiomas: Português (pt-BR), Inglês (en) e Japonês (ja).
- **Acessibilidade e Usabilidade**:
  - Interface acessível (a11y) com trap de foco em modais, suporte completo a navegação por teclado e temas Dark/Light.

---

## Como o Motor de Recomendação Funciona

Ao contrário de abordagens com IA generativa ou modelos de caixa-preta, o AniMatch opera com um pipeline transparente de análise de dados e estatística focado em ranquear sua lista de interesse:

```
[ Obras Concluídas & Notas ]          [ Lista de Planejados (Planning) ]
               │                                      │
               ▼                                      │
1. Extração do Perfil de Gosto                        │
   (Médias Bayesianas + Lift de Gênero)               │
               │                                      │
               └──────────────┬───────────────────────┘
                              │
                              ▼
2. Cruzamento & Scoring de Afinidade
   (Predição de nota para cada anime planejado)
                              │
                              ▼
3. Penalização de Redundância (MMR para diversidade)
                              │
                              ▼
[ Planejados Priorizados + "Por que foi recomendado?" ]
```

1. **Construção do Perfil (Obras Concluídas)**: O app analisa o seu histórico de animes concluídos e avaliados para calcular a nota média e afinidade com cada gênero, estúdio e temática.
2. **Média Bayesiana Ponderada**: Para evitar que gêneros com poucas avaliações distorçam o perfil (ex.: 1 anime assistido com nota 10), aplica-se suavização Bayesiana:
   $$\bar{R} = \frac{C \cdot m + \sum \text{notas}}{C + n}$$
   onde $C = 25$ é a constante de confiança e $m$ é a média global do usuário.
3. **Análise de Frequência e Lift**: Compara a proporção de gêneros que você assiste em relação à distribuição a priori do mercado (*Genre Frequency Lift*), identificando nichos e preferências genuínas.
4. **Predição e Ranqueamento da Lista de Planejados**: Cruza cada anime presente na sua lista de *Planning / Plan to Watch* com o perfil calculado, calculando a previsão da nota que você daria àquela obra.
5. **Diversidade (MMR)**: Aplica balanceamento de diversidade para evitar que o topo das recomendações seja preenchido apenas por variações da mesma franquia ou gênero idêntico.

> [!NOTE]
> **Separação entre Motor Estatístico e IA**:
> O motor de recomendação do AniMatch é **100% determinístico e estatístico** (inferência bayesiana ponderada, lift de frequência e MMR), sem qualquer uso de LLM ou IA generativa no cálculo de notas e ranqueamento. A IA generativa (Cloudflare Workers AI com Llama 3) é empregada **estritamente na camada de tradução sob demanda** para traduzir sinopses em inglês para o português e japonês quando solicitadas no painel de detalhes.

---

## Como Executar Localmente

### Pré-requisitos
- **Node.js** v18.0.0 ou superior (recomendado v20+)
- **npm** v9 ou superior
- *(Opcional)* **Supabase CLI** e Docker para backend local

### Instalação

1. Clone o repositório:
```bash
git clone https://github.com/wagnergsantos/animatch.git
cd animatch
```

2. Instale as dependências:
```bash
npm install
```

3. Configure o arquivo de ambiente:
```bash
cp .env.example .env.local
```
Preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com as credenciais do seu projeto Supabase (ou use as chaves do ambiente local geradas pelo `supabase start`).

4. Inicie o servidor de desenvolvimento:
```bash
npm run dev
```

5. Acesse no navegador: `http://localhost:5173`.

---

## Infraestrutura & Backend (Supabase)

### 1. Banco de Dados Local e Migrações (RLS)
O projeto utiliza PostgreSQL via Supabase com **Row Level Security (RLS)** ativo em todas as tabelas:
```bash
# Iniciar a stack local (requer Docker)
supabase start

# Aplicar migrations pendentes
supabase db push
```

Tabelas gerenciadas:
- `public.user_settings`: Preferências do usuário, filtros e idioma.
- `public.user_anime_lists`: Listas cacheadas e sincronizadas.
- RPC `delete_own_account()`: Exclusão segura de dados conforme LGPD/GDPR.

### 2. Edge Function `mal-proxy` (MyAnimeList)
As requisições à API do MyAnimeList necessitam de um proxy para contornar restrições de CORS e proteger as credenciais da API:
```bash
# Configurar secret local da function
cp supabase/functions/.env.example supabase/functions/.env
# Preencher MAL_CLIENT_ID com seu Client ID da API MyAnimeList

# Deploy da function em produção
supabase functions deploy mal-proxy
supabase secrets set MAL_CLIENT_ID=seu_client_id_aqui
```

---

## Scripts Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor Vite de desenvolvimento com Hot Module Replacement. |
| `npm run build` | Compila o bundle otimizado para produção na pasta `dist/`. |
| `npm run preview` | Executa um servidor HTTP local para inspecionar a build de produção. |
| `npm run test` | Executa a suíte de testes unitários com o Vitest. |
| `npm run test:watch` | Executa os testes no modo observador interativo. |
| `npm run lint` | Executa o linter ultra-rápido `oxlint` para análise estática. |
| `npm run check:i18n` | Audita e valida a paridade de chaves de tradução entre os dicionários. |

---

## Tecnologias Utilizadas

- **Frontend**: [React 19](https://react.dev/), [Vite](https://vitejs.dev/)
- **Estilização**: CSS Modules com Design Tokens e Variáveis CSS nativas
- **Internacionalização**: [i18next](https://www.i18next.com/) & `react-i18next`
- **APIs de Dados**: AniList (GraphQL), Kitsu (REST v3), MyAnimeList (Proxy Edge Function)
- **Backend & BaaS**: [Supabase](https://supabase.com/) (Auth, PostgreSQL com RLS, Edge Functions)
- **Qualidade & Testes**: [Vitest](https://vitest.dev/), [React Testing Library](https://testing-library.com/), [Oxlint](https://oxc.rs/)
- **Armazenamento no Cliente**: IndexedDB API & Web Storage

---

## Licença

Distribuído sob a licença MIT. Consulte `LICENSE` para mais informações.

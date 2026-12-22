<p align="center">
  <a href="./README.md">English</a> | <strong>Português</strong> | <a href="./README.ja.md">日本語</a>
</p>

> [!NOTE]
> A versão em inglês ([README.md](./README.md)) é a fonte principal e pode estar mais atualizada.

# AniMatch

<div align="center">

![Version](https://img.shields.io/badge/version-v0.9.0-F97316?style=flat)
[![CI](https://img.shields.io/github/actions/workflow/status/wagnergsantos/animatch/ci.yml?branch=master&style=flat&label=CI&logo=githubactions&logoColor=white)](https://github.com/wagnergsantos/animatch/actions/workflows/ci.yml)
![Providers](https://img.shields.io/badge/providers-AniList%20%7C%20Kitsu%20%7C%20MAL-2B3137?style=flat)
![UI Languages](https://img.shields.io/badge/UI-EN%20%7C%20PT--BR%20%7C%20JA-2B3137?style=flat)
![Platform](https://img.shields.io/badge/platform-Web%20SPA%20%7C%20PWA-2B3137?style=flat)
![Accessibility](https://img.shields.io/badge/a11y-WCAG%202.2%20AA-2B3137?style=flat)
[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-2B3137?style=flat)](./LICENSE)

![React 19](https://img.shields.io/badge/React-19-20232A?style=flat&logo=react&logoColor=61DAFB)
![Vite 8](https://img.shields.io/badge/Vite-8-20232A?style=flat&logo=vite&logoColor=646CFF)
![Supabase Auth & RLS](https://img.shields.io/badge/Supabase-Auth%20%26%20RLS-20232A?style=flat&logo=supabase&logoColor=3ECF8E)
![Cloudflare Pages & Workers AI](https://img.shields.io/badge/Cloudflare-Pages%20%26%20Workers%20AI-20232A?style=flat&logo=cloudflarepages&logoColor=F38020)

[![Abrir AniMatch](https://img.shields.io/badge/ABRIR%20ANIMATCH-WEB%20APP-F97316?style=for-the-badge&logo=googlechrome&logoColor=white)](https://animatch-app.pages.dev)
[![Issues e Ideias](https://img.shields.io/badge/ISSUES%20%26%20IDEIAS-GITHUB-24292F?style=for-the-badge&logo=github&logoColor=white)](https://github.com/wagnergsantos/animatch/issues)

</div>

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
  - Suporte ao **MyAnimeList (MAL)** através de **Cloudflare Pages Function** (`/api/mal-proxy`) com cache e controle de CORS.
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
  - **Interface** disponível em 3 idiomas: Português (`pt-BR`), Inglês (`en`) e Japonês (`ja`).
  - **Tradução sob demanda de sinopses** apenas de inglês → português brasileiro (`pt-BR`), ativa somente quando a interface está em português. Em `en` e `ja`, as sinopses permanecem no inglês original entregue pelas APIs.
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
> O motor de recomendação do AniMatch é **100% determinístico e estatístico** (inferência bayesiana ponderada, lift de frequência e MMR), sem qualquer uso de LLM ou IA generativa no cálculo de notas e ranqueamento. A IA generativa (Cloudflare Workers AI com Llama 3, via `functions/api/translate.ts`) é empregada **estritamente na camada de tradução sob demanda de sinopses do inglês para o português brasileiro (`pt-BR`)**, ativa somente quando a interface está em português. Embora a **interface** esteja disponível em 3 idiomas (`pt-BR`, `en` e `ja`), não há tradução automática de sinopses para inglês ou japonês — nesses idiomas, a sinopse exibida é a original em inglês fornecida pelas APIs.

---

## Como Executar Localmente

### Pré-requisitos
- **Node.js** v22.22.2 ou superior (LTS 22/24+)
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

## Infraestrutura & Backend (Supabase & Cloudflare)

### 1. Banco de Dados Local e Migrações (RLS — Supabase)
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

### 2. Proxy MyAnimeList e Tradução (Cloudflare Pages Functions)
As funções serverless de produção rodam exclusivamente como **Cloudflare Pages Functions** em `functions/api/`:
- `functions/api/mal-proxy.ts`: proxy backend para contornar restrições de CORS da API do MyAnimeList e proteger credenciais. Configure o secret `MAL_CLIENT_ID` nas variáveis/secrets do projeto no painel da **Cloudflare Pages**.
- `functions/api/translate.ts`: endpoint de tradução sob demanda de sinopses (**inglês → `pt-BR`**) via Cloudflare Workers AI com cache em KV e Edge Cache (ativo apenas para o destino `pt-BR`).

---

## Scripts Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor Vite de desenvolvimento com Hot Module Replacement. |
| `npm run build` | Compila o bundle otimizado para produção na pasta `dist/`. |
| `npm run preview` | Executa um servidor HTTP local para inspecionar a build de produção. |
| `npm run test` | Executa a suíte de testes unitários com o Vitest. |
| `npm run test:watch` | Executa os testes no modo observador interativo. |
| `npm run test:e2e` | Executa a suíte de testes ponta a ponta (E2E) com Playwright (Chromium). |
| `npm run lint` | Executa o linter ultra-rápido `oxlint` para análise estática. |
| `npm run check:i18n` | Audita e valida a paridade de chaves de tradução entre os dicionários. |

---

## Tecnologias Utilizadas

- **Frontend**: [React 19](https://react.dev/), [Vite](https://vitejs.dev/)
- **Estilização**: CSS Modules com Design Tokens e Variáveis CSS nativas
- **Internacionalização**: [i18next](https://www.i18next.com/) & `react-i18next`
- **APIs de Dados**: AniList (GraphQL), Kitsu (REST v3), MyAnimeList (via Cloudflare Pages Function)
- **Backend & BaaS**: [Supabase](https://supabase.com/) (Auth e PostgreSQL com RLS)
- **Serverless / Edge**: [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/) (proxy MAL e tradução de sinopses via Workers AI)
- **Qualidade & Testes**: [Vitest](https://vitest.dev/), [React Testing Library](https://testing-library.com/), [Oxlint](https://oxc.rs/)
- **Armazenamento no Cliente**: IndexedDB API & Web Storage

---

## Licença

Distribuído sob a licença **GNU Affero General Public License v3.0 (AGPL-3.0)**. Consulte [LICENSE](./LICENSE) para mais informações.

<p align="center">
  <strong>English</strong> | <a href="./README.pt-BR.md">Português</a> | <a href="./README.ja.md">日本語</a>
</p>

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

[![Open AniMatch](https://img.shields.io/badge/OPEN%20ANIMATCH-WEB%20APP-F97316?style=for-the-badge&logo=googlechrome&logoColor=white)](https://animatch-app.pages.dev)
[![Issues & Ideas](https://img.shields.io/badge/ISSUES%20%26%20IDEAS-GITHUB-24292F?style=for-the-badge&logo=github&logoColor=white)](https://github.com/wagnergsantos/animatch/issues)

</div>

A web application for personalized anime recommendations and watch history analysis, integrating multiple providers (**AniList**, **Kitsu**, and **MyAnimeList**).

AniMatch solves the classic "choice paralysis" problem of your list: **it analyzes your history of completed and rated titles to rank and point out exactly which anime from your *Plan to Watch / Planning* list you should watch next**.

The system uses **deterministic mathematical and statistical models** (such as Bayesian inference, frequency *lift* analysis, content similarity, and score ensembling) to predict titles that match your taste profile — with no black boxes or generative AI in ranking.

---

## Key Features

- **From Planning to Play (Focus on Planned Titles)**:
  - Cross-references the profile extracted from your **completed** titles directly against your **planned** list (*Plan to Watch* / *Planning*).
  - Answers objectively: *"Out of the dozens or hundreds of anime I saved to watch, which one is the best to start right now?"*.
- **Multi-Provider Support**:
  - Direct connection to **AniList** (GraphQL) and **Kitsu** (REST v3) using only your username (no password required).
  - Support for **MyAnimeList (MAL)** via a **Cloudflare Pages Function** (`/api/mal-proxy`) with caching and CORS control.
- **Deterministic Personalized Recommendations**:
  - Taste profile built from the scores and genres of the titles you completed.
  - Weighting with Bayesian averages and confidence adjustment to avoid statistical distortion.
  - Full transparency: every recommendation shows its detailed rationale (*"Why was this recommended?"*).
- **Decision Assistant ("What to watch today?")**:
  - Interactive filter to help choose immediately based on available time, format (series, movie, OVA), and mood.
- **Anime Wrapped**:
  - Annual retrospective of your anime consumption with achievements (*badges*), total days/hours invested, and favorite genres.
- **Analytics Dashboard**:
  - Charts and visualizations for score distribution, formats, collection status, and consumption history.
- **Where to Watch (Streaming)**:
  - Direct links and availability of titles on official streaming services.
- **Three-Tier Cache**:
  - Tier 1: Volatile in-memory cache during the session.
  - Tier 2: Persistent offline storage via IndexedDB.
  - Tier 3: Cloud synchronization via Supabase for authenticated users.
- **Optional Authentication & Cloud Sync**:
  - Secure login via Supabase Auth to save lists, preferences, and custom tags.
  - Strict data isolation with Row Level Security (RLS) and permanent account deletion (LGPD/GDPR).
- **Internationalization (i18n)**:
  - **Interface** available in 3 languages: Portuguese (`pt-BR`), English (`en`), and Japanese (`ja`).
  - **On-demand synopsis translation** only from English → Brazilian Portuguese (`pt-BR`), active only when the interface is set to Portuguese. In `en` and `ja`, synopses remain in the original English returned by the APIs.
- **Accessibility & Usability**:
  - Accessible interface (a11y) with modal focus trap, full keyboard navigation support, and Dark/Light themes.

---

## How the Recommendation Engine Works

Unlike generative AI or black-box approaches, AniMatch runs a transparent data analysis and statistics pipeline focused on ranking your watchlist:

```
[ Completed Titles & Scores ]         [ Planned List (Planning) ]
               │                                     │
               ▼                                     │
1. Taste Profile Extraction                          │
   (Bayesian Averages + Genre Lift)                  │
               │                                     │
               └──────────────┬──────────────────────┘
                              │
                              ▼
2. Matching & Affinity Scoring
   (Predicted score for each planned anime)
                              │
                              ▼
3. Redundancy Penalty (MMR for diversity)
                              │
                              ▼
[ Prioritized Planned List + "Why was this recommended?" ]
```

1. **Profile Construction (Completed Titles)**: The app analyzes your completed and rated anime history to compute average scores and affinity across genres, studios, and themes.
2. **Weighted Bayesian Average**: To prevent genres with few ratings from distorting the profile (e.g., 1 watched anime rated 10), Bayesian smoothing is applied:
   $$\bar{R} = \frac{C \cdot m + \sum \text{scores}}{C + n}$$
   where $C = 25$ is the confidence constant and $m$ is the user's global mean.
3. **Frequency & Lift Analysis**: Compares the share of genres you watch against the market prior distribution (*Genre Frequency Lift*), identifying niches and genuine preferences.
4. **Prediction & Ranking of the Planned List**: Matches every anime in your *Planning / Plan to Watch* list against the computed profile, predicting the score you would give that title.
5. **Diversity (MMR)**: Applies diversity balancing to avoid filling the top recommendations solely with entries from the same franchise or identical genre mix.

> [!NOTE]
> **Separation Between Statistical Engine and AI**:
> The AniMatch recommendation engine is **100% deterministic and statistical** (weighted Bayesian inference, frequency lift, and MMR), with no LLM or generative AI involved in scoring or ranking. Generative AI (Cloudflare Workers AI with Llama 3, via `functions/api/translate.ts`) is used **strictly for on-demand translation of synopses from English to Brazilian Portuguese (`pt-BR`)**, active only when the interface is set to Portuguese. Although the **interface** is available in 3 languages (`pt-BR`, `en`, and `ja`), there is no automatic synopsis translation into English or Japanese — in those languages, the displayed synopsis is the original English provided by the APIs.

---

## Running Locally

### Prerequisites
- **Node.js** v22.22.2 or higher (LTS 22/24+)
- **npm** v9 or higher
- *(Optional)* **Supabase CLI** and Docker for the local backend

### Setup

1. Clone the repository:
```bash
git clone https://github.com/wagnergsantos/animatch.git
cd animatch
```

2. Install dependencies:
```bash
npm install
```

3. Configure the environment file:
```bash
cp .env.example .env.local
```
Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with your Supabase project credentials (or use the local keys generated by `supabase start`).

4. Start the development server:
```bash
npm run dev
```

5. Open in your browser: `http://localhost:5173`.

---

## Infrastructure & Backend (Supabase & Cloudflare)

### 1. Local Database and Migrations (RLS — Supabase)
The project uses PostgreSQL via Supabase with **Row Level Security (RLS)** enabled on all tables:
```bash
# Start the local stack (requires Docker)
supabase start

# Apply pending migrations
supabase db push
```

Managed tables:
- `public.user_settings`: User preferences, filters, and language.
- `public.user_anime_lists`: Cached and synced anime lists.
- RPC `delete_own_account()`: Secure account data deletion compliant with LGPD/GDPR.

### 2. MyAnimeList Proxy and Translation (Cloudflare Pages Functions)
Production serverless functions run exclusively as **Cloudflare Pages Functions** under `functions/api/`:
- `functions/api/mal-proxy.ts`: backend proxy to work around MyAnimeList API CORS restrictions and protect credentials. Configure the `MAL_CLIENT_ID` secret in your **Cloudflare Pages** project environment/secrets settings.
- `functions/api/translate.ts`: on-demand synopsis translation endpoint (**English → `pt-BR`**) powered by Cloudflare Workers AI with KV and Edge Cache (active only for the `pt-BR` target).

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Vite development server with Hot Module Replacement. |
| `npm run build` | Compiles the optimized production bundle into `dist/`. |
| `npm run preview` | Starts a local HTTP server to inspect the production build. |
| `npm run test` | Runs the unit test suite with Vitest. |
| `npm run test:watch` | Runs tests in interactive watch mode. |
| `npm run test:e2e` | Runs the end-to-end test suite with Playwright (Chromium). |
| `npm run lint` | Runs the ultra-fast `oxlint` linter for static analysis. |
| `npm run check:i18n` | Audits and validates translation key parity across locale dictionaries. |

---

## Tech Stack

- **Frontend**: [React 19](https://react.dev/), [Vite](https://vitejs.dev/)
- **Styling**: CSS Modules with Design Tokens and native CSS Variables
- **Internationalization**: [i18next](https://www.i18next.com/) & `react-i18next`
- **Data APIs**: AniList (GraphQL), Kitsu (REST v3), MyAnimeList (via Cloudflare Pages Function)
- **Backend & BaaS**: [Supabase](https://supabase.com/) (Auth and PostgreSQL with RLS)
- **Serverless / Edge**: [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/) (MAL proxy and synopsis translation via Workers AI)
- **Quality & Testing**: [Vitest](https://vitest.dev/), [React Testing Library](https://testing-library.com/), [Oxlint](https://oxc.rs/)
- **Client Storage**: IndexedDB API & Web Storage

---

## License

Distributed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**. See [LICENSE](./LICENSE) for more information.

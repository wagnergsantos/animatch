<p align="center">
  <a href="./README.md">English</a> | <a href="./README.pt-BR.md">Português</a> | <strong>日本語</strong>
</p>

> [!NOTE]
> 英語版（[README.md](./README.md)）が原本であり、最新の内容が含まれている場合があります。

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

複数のプロバイダー（**AniList**、**Kitsu**、**MyAnimeList**）と連携し、パーソナライズされたアニメ推薦と視聴履歴分析を提供する Web アプリケーションです。

AniMatch はリスト特有の「どれを見ればいいか迷う」問題を解決します。**視聴済み・評価済みの履歴を分析し、*Plan to Watch / Planning*（視聴予定）リストの中から次にどのアニメを見るべきかを順位付けして提案します**。

ランキングの算出にはブラックボックスや生成 AI を使わず、**決定論的な数学・統計モデル**（ベイズ推論、頻度の *lift* 分析、コンテンツ類似度、スコアアンサンブルなど）を用いて、あなたの好みに合う作品を予測します。

---

## 主な機能

- **視聴予定から再生へ（Planning 作品に特化）**:
  - **視聴済み**作品から抽出した好みプロフィールを、**視聴予定**リスト（*Plan to Watch* / *Planning*）と直接照合します。
  - *「保存した何十・何百ものアニメの中で、今始めるのに一番良い作品はどれか？」* に客観的に答えます。
- **マルチプロバイダー対応**:
  - **AniList**（GraphQL）と **Kitsu**（REST v3）にユーザー名だけで直接接続（パスワード不要）。
  - **MyAnimeList（MAL）** にはキャッシュと CORS 制御を備えた **Cloudflare Pages Function**（`/api/mal-proxy`）経由で対応。
- **決定論的なパーソナライズ推薦**:
  - 視聴済み作品の評価とジャンルをもとに好みプロフィールを構築。
  - ベイズ平均と信頼度調整による重み付けで統計的な歪みを防止。
  - 完全な透明性：各推薦に詳細な理由（*「なぜ推薦されたか？」*）を表示。
- **視聴アシスタント（「今日何を見る？」）**:
  - 空き時間、フォーマット（シリーズ、映画、OVA）、気分からすぐに選べるインタラクティブフィルター。
- **Anime Wrapped**:
  - アチーブメント（*バッジ*）、総視聴日数・時間、お気に入りジャンルをまとめた年間振り返り。
- **分析ダッシュボード**:
  - スコア分布、フォーマット、コレクション状態、視聴履歴のグラフ・可視化。
- **配信サービス情報（Streaming）**:
  - 公式配信サービスへの直接リンクと視聴可否を表示。
- **3 層キャッシュ**:
  - 第 1 層：セッション中の揮発性メモリキャッシュ。
  - 第 2 層：IndexedDB による永続的なオフライン保存。
  - 第 3 層：認証済みユーザー向けの Supabase クラウド同期。
- **任意の認証とクラウド同期**:
  - Supabase Auth による安全なログインでリスト・設定・カスタムタグを保存。
  - Row Level Security（RLS）による厳格なデータ分離と、アカウントの完全削除機能（LGPD/GDPR）。
- **国際化（i18n）**:
  - **インターフェース**は 3 言語に対応：ポルトガル語（`pt-BR`）、英語（`en`）、日本語（`ja`）。
  - **あらすじのオンデマンド翻訳**は英語 → ブラジルポルトガル語（`pt-BR`）のみ対応しており、インターフェースがポルトガル語の場合のみ有効です。`en` および `ja` では、API から返される英語原文のあらすじがそのまま表示されます。
- **アクセシビリティと使いやすさ**:
  - モーダルのフォーカストラップ、完全なキーボード操作、Dark/Light テーマを備えたアクセシブルな UI（a11y）。

---

## 推薦エンジンの仕組み

生成 AI やブラックボックスな手法とは異なり、AniMatch は視聴予定リストの順位付けに特化した透明性の高いデータ分析・統計パイプラインで動作します。

```
[ 視聴済み作品とスコア ]              [ 視聴予定リスト (Planning) ]
               │                                     │
               ▼                                     │
1. 好みプロフィールの抽出                             │
   (ベイズ平均 + ジャンル Lift)                       │
               │                                     │
               └──────────────┬──────────────────────┘
                              │
                              ▼
2. 照合と親和性スコアリング
   (各予定アニメの予測スコア算出)
                              │
                              ▼
3. 冗長性ペナルティ (多様性のための MMR)
                              │
                              ▼
[ 優先順位付けされた予定リスト + 「なぜ推薦されたか？」 ]
```

1. **プロフィール構築（視聴済み作品）**: 視聴済み・評価済みアニメの履歴を分析し、ジャンル・スタジオ・テーマごとの平均評価と親和性を算出します。
2. **重み付きベイズ平均**: 評価件数が少ないジャンルがプロフィールを歪めるのを防ぐため（例：10 点のアニメ 1 本のみ）、ベイズ平滑化を適用します：
   $$\bar{R} = \frac{C \cdot m + \sum \text{scores}}{C + n}$$
   ここで $C = 25$ は信頼度定数、$m$ はユーザー全体の平均スコアです。
3. **頻度と Lift の分析**: 市場の事前分布に対してあなたが視聴するジャンルの割合を比較し（*Genre Frequency Lift*）、ニッチな傾向や本来の好みを特定します。
4. **予測と視聴予定リストのランキング**: *Planning / Plan to Watch* リスト内の各アニメを算出したプロフィールと照合し、あなたがその作品につけそうな予測スコアを計算します。
5. **多様性（MMR）**: 上位の推薦が同じフランチャイズや同一ジャンルばかりで埋まらないよう多様性バランスを適用します。

> [!NOTE]
> **統計エンジンと AI の分離**:
> AniMatch の推薦エンジンは **100% 決定論的かつ統計的**（重み付きベイズ推論、頻度 lift、MMR）であり、スコア計算やランキングに LLM や生成 AI は一切使用していません。生成 AI（Cloudflare Workers AI の Llama 3、`functions/api/translate.ts` 経由）は、インターフェースがポルトガル語に設定されている場合に **英語のあらすじをブラジルポルトガル語（`pt-BR`）へオンデマンド翻訳する層でのみ** 使用されます。**インターフェース**は 3 言語（`pt-BR`、`en`、`ja`）に対応していますが、英語や日本語へのあらすじ自動翻訳は行っていません（これらの言語では API が提供する英語原文が表示されます）。

---

## ローカル実行方法

### 前提条件
- **Node.js** v22.22.2 以上（LTS 22/24+）
- **npm** v9 以上
- *（任意）* ローカルバックエンド用の **Supabase CLI** および Docker

### セットアップ

1. リポジトリをクローン：
```bash
git clone https://github.com/wagnergsantos/animatch.git
cd animatch
```

2. 依存関係をインストール：
```bash
npm install
```

3. 環境変数ファイルを設定：
```bash
cp .env.example .env.local
```
`VITE_SUPABASE_URL` と `VITE_SUPABASE_ANON_KEY` に Supabase プロジェクトの認証情報を入力してください（または `supabase start` で生成されたローカルキーを使用）。

4. 開発サーバーを起動：
```bash
npm run dev
```

5. ブラウザで開く：`http://localhost:5173`

---

## インフラ & バックエンド（Supabase & Cloudflare）

### 1. ローカルデータベースとマイグレーション（RLS — Supabase）
本プロジェクトはすべてのテーブルで **Row Level Security（RLS）** を有効にした Supabase の PostgreSQL を使用しています：
```bash
# ローカルスタックを起動（Docker が必要）
supabase start

# 未適用のマイグレーションを反映
supabase db push
```

管理対象テーブル：
- `public.user_settings`: ユーザー設定、フィルター、言語。
- `public.user_anime_lists`: キャッシュ・同期されたアニメリスト。
- RPC `delete_own_account()`: LGPD/GDPR に準拠した安全なデータ削除。

### 2. MyAnimeList プロキシと翻訳（Cloudflare Pages Functions）
本番のサーバーレス関数はすべて `functions/api/` 配下の **Cloudflare Pages Functions** としてのみ稼働しています：
- `functions/api/mal-proxy.ts`: MyAnimeList API の CORS 制限を回避し認証情報を保護するバックエンドプロキシ。**Cloudflare Pages** プロジェクトの環境変数/シークレット設定で `MAL_CLIENT_ID` を設定してください。
- `functions/api/translate.ts`: Cloudflare Workers AI と KV/Edge Cache を用いたあらすじのオンデマンド翻訳エンドポイント（**英語 → `pt-BR`**、`pt-BR` のみ有効）。

---

## 利用可能なスクリプト

| コマンド | 説明 |
| :--- | :--- |
| `npm run dev` | Hot Module Replacement 付きで Vite 開発サーバーを起動します。 |
| `npm run build` | `dist/` に最適化された本番バンドルをビルドします。 |
| `npm run preview` | 本番ビルドを確認するためのローカル HTTP サーバーを起動します。 |
| `npm run test` | Vitest でユニットテストスイートを実行します。 |
| `npm run test:watch` | インタラクティブなウォッチモードでテストを実行します。 |
| `npm run test:e2e` | Playwright（Chromium）で E2E テストスイートを実行します。 |
| `npm run lint` | 静的解析用の高速リンター `oxlint` を実行します。 |
| `npm run check:i18n` | 翻訳辞書間のキーの整合性を監査・検証します。 |

---

## 使用技術

- **フロントエンド**: [React 19](https://react.dev/), [Vite](https://vitejs.dev/)
- **スタイリング**: デザイントークンとネイティブ CSS 変数を用いた CSS Modules
- **国際化**: [i18next](https://www.i18next.com/) & `react-i18next`
- **データ API**: AniList (GraphQL), Kitsu (REST v3), MyAnimeList (Cloudflare Pages Function 経由)
- **バックエンド & BaaS**: [Supabase](https://supabase.com/) (Auth および RLS 付き PostgreSQL)
- **サーバーレス / Edge**: [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/) (MAL プロキシおよび Workers AI によるあらすじ翻訳)
- **品質 & テスト**: [Vitest](https://vitest.dev/), [React Testing Library](https://testing-library.com/), [Oxlint](https://oxc.rs/)
- **クライアントストレージ**: IndexedDB API & Web Storage

---

## ライセンス

**GNU Affero General Public License v3.0（AGPL-3.0）** の下で配布されています。詳細は [LICENSE](./LICENSE) を参照してください。

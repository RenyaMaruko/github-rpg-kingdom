# デプロイ手順

本番構成（フロントとバックを分離デプロイ）。

| 対象 | デプロイ先 | 本番URL |
| --- | --- | --- |
| フロントエンド (Vite SPA) | **Cloudflare Workers**（静的アセット配信） | https://github-rpg-kingdom.unkuncunk.workers.dev |
| バックエンド (Hono / Node) | **Railway** | https://github-rpg-kingdom-production.up.railway.app |
| データベース (PostgreSQL) | **Railway**（同一プロジェクト内） | （内部接続） |

このリポジトリはモノレポ（pnpm + Turborepo）で、ワークスペースパッケージを
TypeScript ソースのまま参照する構成のため、**本番も `tsx` でソースを直接起動**する。
（`node dist/...` での起動はワークスペース解決の都合で行わない。`tsx` は api/db の dependencies に配置済み）

---

## 本番ネットワーク構成

```
                 ┌─────────────────────────────┐
                 │     ユーザーのブラウザ        │
                 └───────────┬─────────────────┘
                  ① 画面表示  │        ② API 呼び出し（fetch + JWT）
                  （静的SPA）  │           CORS: FRONTEND_URL で許可
              ┌──────────────▼──────────┐   │
              │  Cloudflare Workers       │   │
              │  （Vite SPA 静的配信）     │   │
              │  *.workers.dev            │   │
              │  wrangler.jsonc:          │   │
              │   assets=apps/web/dist    │   │
              │   SPAフォールバック         │   │
              └───────────────────────────┘   │
                  VITE_API_URL で API先を指定 ─┘
                                                │
                                   ┌────────────▼─────────────┐
                                   │  Railway: Hono API (Node)  │
                                   │  *.up.railway.app          │
                                   │  tsx でソース直接起動        │
                                   └─────┬───────────────┬──────┘
                          ③ Drizzle ORM  │               │  ④ GitHub 連携
                          （内部接続）     │               │（OAuth/GraphQL/REST）
                          ┌──────────────▼───┐    ┌──────▼──────────────────┐
                          │ Railway: PostgreSQL│    │ GitHub OAuth / API (外部) │
                          │ DATABASE_URL       │    │ 認可・活動データ取得        │
                          └────────────────────┘    └─────────────────────────┘
```

### ログイン（GitHub OAuth）の流れ
1. ブラウザがフロントから API の認可開始エンドポイントへ → API が GitHub 認可画面URLを返す
2. GitHub が `GITHUB_CALLBACK_URL`（= `<API>/auth/callback`）へリダイレクト
3. API が code をトークンに交換し、アクセストークンを暗号化して DB 保存・JWT を発行
4. API が `${FRONTEND_URL}/auth/callback?token=...` へリダイレクトしてブラウザに JWT を渡す
5. 以降ブラウザは JWT を `Authorization: Bearer` で API を呼ぶ

### 接続に関わる環境変数の対応
- フロント → API: `VITE_API_URL`（ビルド時にバンドルへ埋め込み）
- API の CORS 許可 & ログイン後リダイレクト先: `FRONTEND_URL`
- OAuth コールバック先（API側）: `GITHUB_CALLBACK_URL = <API>/auth/callback`
- DB 接続: `DATABASE_URL`（Railway の Postgres を `${{Postgres.DATABASE_URL}}` で参照）

---

## ビルド・起動コマンド（Railway ダッシュボード設定）

- **Builder**: Railpack（デフォルト）／**Root Directory**: 空（リポジトリ直下）／**Branch**: `main`
- **Build Command**: `pnpm --filter @github-rpg/api build`
- **Pre-deploy step**: `pnpm db:migrate`（デプロイ毎に未適用マイグレーションを反映）
- **Start Command**: `pnpm --filter @github-rpg/api start`（= `tsx src/index.ts`）

> リポジトリ直下の `railway.json` にも同等の定義があるが、現状は Railway ダッシュボード側の設定で運用している。

---

## 1. バックエンド + DB（Railway）

1. Railway で **New Project → Deploy from GitHub repo** → `github-rpg-kingdom` を選択
2. 同じプロジェクトに **New → Database → PostgreSQL** を追加
   - `DATABASE_URL` が発行される（API サービスから参照する）
3. API サービスの **Variables** に環境変数を設定（下記）
4. 保存すると自動で再デプロイ → 起動時に migrate が走る
5. API サービスに公開ドメインを発行（Settings → Networking → Generate Domain）

### API の環境変数

| 変数 | 値 |
| --- | --- |
| `DATABASE_URL` | Railway の Postgres を参照（`${{Postgres.DATABASE_URL}}` で参照変数にする） |
| `FRONTEND_URL` | Cloudflare Pages の本番URL（例 `https://github-kingdom.pages.dev`）。CORS と認証後リダイレクトに使用 |
| `GITHUB_CLIENT_ID` | 本番 GitHub OAuth App の Client ID |
| `GITHUB_CLIENT_SECRET` | 本番 GitHub OAuth App の Client Secret |
| `GITHUB_CALLBACK_URL` | `https://<APIの公開ドメイン>/auth/callback` |
| `JWT_SECRET` | 本番用にランダム生成（`openssl rand -base64 48`） |
| `ENCRYPTION_KEY` | 本番用にランダム生成（`openssl rand -hex 32`）。任意長文字列でも sha256 で32バイトに正規化される |
| `PORT` | Railway が自動注入（コードは `process.env.PORT` 対応済み。手動設定不要） |

---

## 2. 本番用 GitHub OAuth App

ローカル開発用とは別に、本番ドメイン用の OAuth App を用意する
（または既存アプリのコールバックURLに本番分を追加）。

- **Homepage URL**: Cloudflare Pages の本番URL
- **Authorization callback URL**: `https://<APIの公開ドメイン>/auth/callback`
  - GitHub はここ（API）へリダイレクトし、API がトークン交換後に
    `${FRONTEND_URL}/auth/callback?token=...` でフロントへ戻す

発行された Client ID / Secret を Railway の環境変数に設定する。

---

## 3. フロントエンド（Cloudflare Pages）

1. Cloudflare Pages で GitHub リポジトリ `github-rpg-kingdom` を接続
2. ビルド設定:
   - **Build command**: `pnpm install && pnpm --filter @github-rpg/web build`
   - **Build output directory**: `apps/web/dist`
   - **Root directory**: リポジトリルート（モノレポのため）
3. 環境変数（いずれもビルド時にバンドルへ埋め込まれるため、ビルド前に設定）:
   - `VITE_API_URL` = Railway の API 公開URL（例 `https://<api>.up.railway.app`）
   - `VITE_GA_ID`（任意）= Google Analytics の測定ID（`G-XXXXXXXXXX`）。未設定なら計測は無効（GAスクリプトを読み込まない）
4. デプロイ後、発行された Pages のURLを Railway 側の `FRONTEND_URL` に設定（CORS 許可のため）

---

## 4. 初回デプロイ後の動作確認

1. API ルート `https://<api>/` が `{ "message": "GitHub Kingdom API" }` を返す
2. フロントを開き、GitHub ログイン → 同期 → ダッシュボード表示まで通ること
3. ランキング・村・キャラクター詳細が表示されること

---

## 補足

- **トライアル**: Railway の無料トライアルは「$5クレジット または 30日」。
  本番運用を維持するには Hobby プラン（$5/月＋使用量）へのアップグレードが必要。
- **コスト目安（B構成: API+DB を Railway）**: おおよそ $7〜12/月（主に RAM 使用量）。
  DB を Neon 無料に分ければ API 分のみ（〜$5/月）に下げられる。
- 環境変数の値（特に `JWT_SECRET` / `ENCRYPTION_KEY` / OAuth secret）はリポジトリに**コミットしない**。

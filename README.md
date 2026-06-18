# GitHub Kingdom

あなたの GitHub 活動が、ひとつの王国になる。

GitHub の活動（コミット・PR・レビュー・Issue・OSS貢献）を RPG のキャラクター育成と街づくりとして可視化する Web サービス。

## 本番環境

| 対象 | デプロイ先 | URL |
| --- | --- | --- |
| フロントエンド (Vite SPA) | Cloudflare Workers（静的配信） | https://github-rpg-kingdom.unkuncunk.workers.dev |
| バックエンド (Hono / Node) | Railway | https://github-rpg-kingdom-production.up.railway.app |
| データベース (PostgreSQL) | Railway（同一プロジェクト内） | 内部接続 |

### ネットワーク構成（概要）

```
ブラウザ ──①画面表示──> Cloudflare Workers (Vite SPA)
   │
   └──②API呼び出し(JWT)──> Railway: Hono API ──③──> Railway: PostgreSQL
                                  │
                                  └──④──> GitHub OAuth / API（外部）
```

- フロントは `VITE_API_URL` で API のURLを指定（ビルド時に埋め込み）
- API は `FRONTEND_URL` で CORS 許可とログイン後リダイレクト先を指定
- 詳細な構成図・ログインフロー・環境変数・デプロイ手順は **[docs/deployment.md](docs/deployment.md)** を参照

## 技術スタック

- フロント: Vite + React + TypeScript + TanStack Router/Query + Zustand
- バック: Hono（Node.js）+ Hono RPC、4層構成（Route → Service → Model → Repository）
- DB: PostgreSQL + Drizzle ORM（Repository 層で生 SQL）
- 認証: GitHub OAuth + JWT、アクセストークンは AES-256-GCM で暗号化保存
- モノレポ: Turborepo + pnpm（`apps/web`, `apps/api`, `packages/shared`, `packages/db`）

詳細は `docs/tech-stack.md` / `docs/Architecture.md` を参照。

## 開発

```bash
pnpm install
pnpm dev        # フロント(5173) と API(3000) を起動
pnpm test       # テスト
pnpm build      # ビルド
```

ローカルの環境変数はリポジトリ直下の `.env`（コミットしない）。必要なキーは `docs/deployment.md` を参照。

## ドキュメント

- `docs/spec.md` — 製品仕様
- `docs/Architecture.md` — アーキテクチャ
- `docs/tech-stack.md` — 技術選定
- `docs/deployment.md` — デプロイ手順・ネットワーク構成
- `DESIGN.md` / `docs/design-tokens.md` — デザイン

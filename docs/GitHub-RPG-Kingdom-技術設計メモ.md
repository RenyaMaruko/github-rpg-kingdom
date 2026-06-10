# GitHub RPG Kingdom - 技術設計メモ

## GitHub連携方式について

本サービスでは GitHub の活動を取得し、キャラクターや村の成長に反映する。

実装方式として以下の2段階を想定する。

* Phase1：GitHub API
* Phase2：GitHub App + Webhook

---

# なぜGitHub APIだけではダメなのか

例えばユーザーがサイトを開くたびに

```text
GitHub API
↓
コミット取得
↓
経験値計算
↓
画面表示
```

を行う設計はスケールしない。

ユーザー数が増えるほどGitHub APIへのアクセス回数も増える。

また毎回通信が発生するため画面表示も遅くなる。

---

# Phase1

## 目的

MVPを最速で作る。

まずはゲームとして成立させる。

---

## 処理フロー

```text
ユーザー
↓
GitHubログイン
↓
GitHub API
↓
活動履歴取得
↓
キャラクター生成
↓
村生成
```

---

## 取得候補データ

* コミット数
* Pull Request数
* Pull Requestマージ数
* Issue数
* Review数
* OSS活動

---

## 活用例

```text
コミット数 5000
PR数 800
Review数 1200
```

↓

```text
賢者適性 95
戦士適性 70
```

↓

```text
Lv1 賢者見習い
```

---

# レベル設計案

## 案1

GitHub実績から直接レベル計算

例

```text
コミット5000
↓
Lv40
```

問題点

* 新規ユーザーとの差が大きい
* ランキング固定化

---

## 案2（推奨）

GitHub実績は素質のみ反映

例

```text
コミット5000
レビュー1200
```

↓

```text
職業候補：賢者
知力補正：+50
```

↓

ゲーム開始

```text
Lv1
```

からスタート。

プレイヤー全員が同じスタートラインに立てる。

---

# Phase2

## GitHub App導入

GitHub OAuthだけではなく

GitHub App

を導入する。

---

## 理由

GitHubイベントをリアルタイム取得するため。

---

# Webhookとは

GitHubでイベントが発生した時に

GitHub側からサーバーへ通知する仕組み。

---

## イメージ

```text
コミット
↓
GitHub
↓
Webhook
↓
Hono API
↓
DB更新
```

---

## メリット

ユーザーがサイトを開いていなくても反映できる。

---

## 例

深夜

ユーザーがコミット

↓

GitHub

↓

Webhook

↓

DB更新

```text
exp += 10
wood += 5
```

↓

翌朝サイトを見る

↓

村が成長済み

---

# Webhookで反映する内容

## Commit

```text
EXP +10
木材 +5
```

---

## Pull Request作成

```text
EXP +50
鉄鉱石 +10
```

---

## Pull Requestマージ

```text
EXP +100
石材 +20
```

---

## Review

```text
EXP +20
研究ポイント +10
```

---

# APIは不要になるのか

ならない。

WebhookとAPIは役割が異なる。

---

# Webhook

リアルタイム反映担当

```text
コミット
↓
即時反映
```

---

# API

同期担当

```text
過去の活動取得
活動履歴取得
データ補正
```

---

# 理想構成

```text
GitHub
   ↓
Webhook
   ↓
Hono
   ↓
Database

      ↑

GitHub API
      ↑
定期同期バッチ
```

---

# APIを残す理由

Webhookの取りこぼし対策。

---

## 例

GitHub障害

または

サーバーダウン

↓

Webhook受信失敗

↓

経験値反映漏れ

---

夜間バッチ

```text
GitHub API
↓
昨日の活動取得
↓
DBとの差分確認
↓
不足分反映
```

---

# 想定技術構成

## Frontend

* React
* TypeScript

---

## Backend

* Hono

---

## Database

* PostgreSQL

または

* Cloudflare D1

---

## 認証

* GitHub OAuth

---

## GitHub連携

* GitHub API
* GitHub App
* Webhook

---

# 開発ロードマップ

## Phase1

* GitHub OAuth
* GitHub API取得
* キャラクター生成
* 村生成
* ダッシュボード

---

## Phase2

* GitHub App
* Webhook
* リアルタイム成長
* 資源システム

---

## Phase3

* ランキング
* フレンド機能
* ギルド
* レイドボス

---

# 最重要方針

「GitHub APIで毎回取得する」のではなく、

「Webhookで自分のDBへ蓄積する」

設計を基本とする。

画面表示時はGitHubではなく自分のDBを見る。

これにより高速化とスケーラビリティを確保できる。

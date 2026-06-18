/** @type {import('tailwindcss').Config} */
// デザイントークン（/docs/design-tokens.md）を theme.extend に登録する。
// ここに登録した値は `bg-cream` `text-ink` `rounded-card` `shadow-card` `font-num` のように
// 意味ベースのユーティリティクラスとして全画面から利用できる。
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      // ---- カラー（Color System） ----
      colors: {
        // Base Colors
        bg: "#eceef0", // ページ全体の背景
        sidebar: {
          DEFAULT: "#2c3a49", // サイドバー背景
          text: "#cfd8e1", // サイドバー標準テキスト
          "text-active": "#e6edf3", // サイドバーホバー・アクティブテキスト
          "text-muted": "#aeb9c4", // サイドバーナビリンク
          hover: "#36465a", // サイドバーホバー背景
          "active-bg": "#e9edf1", // サイドバーアクティブ項目背景
          "active-text": "#26323e", // サイドバーアクティブ項目テキスト
          border: "#3a4a5b", // サイドバー内ボーダー
        },
        card: "#ffffff", // カード背景

        // Text Colors
        ink: {
          DEFAULT: "#2c3744", // メインテキスト
          soft: "#4a5663", // サブテキスト・ラベル
        },
        muted: "#919ba6", // 補足・非アクティブ

        // Accent Colors (RPG Theme)
        cream: {
          DEFAULT: "#b89a5e", // RPG ゴールドアクセント（メインアクセント）
          soft: "#f7f1e3", // ゴールド系ボタン背景
          line: "#e3d3a8", // ゴールド系ボーダー
        },

        // Functional Colors
        green: {
          DEFAULT: "#3a9d52", // 成功・EXP 獲得・成長表示
          soft: "#eaf5ec", // 成功系の背景
        },
        flame: "#e2883a", // 連続記録・オレンジ系アクセント
        highlight: {
          bg: "#e7f1fb", // ハイライト背景（自分のランキング等）
          line: "#bcd9f3", // ハイライトボーダー
        },

        // EXP Bar Gradient
        exp: {
          start: "#5aa6cf", // EXP バーのグラデーション開始（青）
          end: "#69b98f", // EXP バーのグラデーション終了（緑）
        },

        // Activity Icon Colors
        activity: {
          commit: "#4a8fd6", // コミット関連アイコン背景
          pr: "#e2883a", // Pull Request 関連アイコン背景
          issue: "#c9a23f", // Issue 関連アイコン背景
          review: "#7d8a97", // レビュー関連アイコン背景
        },

        // Stat Colors
        stat: {
          hp: "#e0556b", // HP ステータス
          attack: "#5a6b7a", // 攻撃力ステータス
          intelligence: "#5a8fd0", // 知力ステータス
          dexterity: "#cf9a3f", // 器用さステータス
          luck: "#5aa06a", // 運ステータス
        },

        // Border Colors
        line: {
          DEFAULT: "#e9ebee", // 標準ボーダー
          soft: "#f1f2f4", // 軽いボーダー
        },

        // Overlay Colors（モーダル背面の幕。暖色・柔らかい半透明で発光させない）
        overlay: "rgba(60, 50, 36, 0.28)",

        // Contribution Graph Colors
        contrib: {
          0: "#ebedf0", // 活動なし
          1: "#c9e7cc", // 少量
          2: "#9bd3a0", // 中量
          3: "#62b76e", // 多め
          4: "#2f9244", // 最大
        },

        // Ranking Colors
        rank: {
          gold: "#d9a93a", // 1位
          silver: "#9aa6b2", // 2位
          bronze: "#c08a52", // 3位
        },
      },

      // ---- フォント（Typography） ----
      fontFamily: {
        // UI・本文用
        sans: ["Noto Sans JP", "system-ui", "sans-serif"],
        // 数値用（Outfit）。等幅数字は font-feature-settings: "tnum" を併用する
        num: ["Outfit", "Noto Sans JP", "sans-serif"],
      },

      // ---- フォントサイズ（Typography: Font Sizes） ----
      fontSize: {
        xs: "10.5px", // 曜日ラベル・月ラベル
        sm: "11px", // タイムスタンプ・補足テキスト
        base: "13px", // 標準テキスト・ナビ・カードタイトル
        md: "14px", // サイドバーナビ・ボタンラベル
        lg: "15px", // ブランドロゴテキスト
        xl: "18px", // フィーチャーカード見出し
        "2xl": "23px", // ダッシュボード見出し
        "3xl": "26px", // 活動サマリー数値
        "4xl": "34px", // レベル数値（メイン）
      },

      // ---- 角丸（Radius System） ----
      borderRadius: {
        xs: "2.5px", // 貢献グラフセル
        sm: "7px", // タブ内ボタン
        md: "9px", // ボタン・サブカード・タブグループ
        lg: "11px", // サマリーカード・建物画像・ポートレート
        xl: "14px", // 標準カード
        "2xl": "18px", // メインパネル・フローセクション
        card: "14px", // 標準カード（意味ベースの別名）
      },

      // ---- シャドウ（Shadow System） ----
      boxShadow: {
        // カード全般の穏やかな浮き上がり
        card: "0 1px 2px rgba(28, 40, 52, 0.05), 0 6px 20px rgba(28, 40, 52, 0.05)",
        // サイドバーのアクティブ項目
        "nav-active": "0 2px 8px rgba(0, 0, 0, 0.18)",
        // クイックアクションカード等のホバー時
        hover: "0 4px 14px rgba(0, 0, 0, 0.14)",
      },

      // ---- 余白（Spacing System） ----
      // Tailwind の数値スケールに無いトークン値を意味のある名前で補う
      spacing: {
        "space-1": "3px", // セル間・最小ギャップ
        "space-2": "6px", // アイコンとテキスト間
        "space-3": "9px", // リスト項目間・ステータス行間
        "space-4": "12px", // カード内セクション間・グリッドギャップ
        "space-5": "14px", // ボタン内パディング
        "space-6": "16px", // サイドバーパディング
        "space-7": "18px", // カードパディング・カード間ギャップ
        "space-8": "20px", // パネルパディング
        "space-9": "22px", // ダッシュボードパディング
        "space-10": "24px", // ダッシュボード左右パディング
      },

      // ---- グラデーション（EXP Bar 等） ----
      backgroundImage: {
        // EXP バーのグラデーション（青→緑）
        "exp-bar": "linear-gradient(90deg, #5aa6cf, #69b98f)",
      },

      // ---- アニメーション時間（Motion Design: Timing） ----
      transitionDuration: {
        fast: "150ms", // ホバー・ボタンフィードバック
        normal: "250ms", // トランジション全般
        slow: "600ms", // リフレッシュアイコン回転
      },
    },
  },
  plugins: [],
};

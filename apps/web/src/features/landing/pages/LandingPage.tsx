import { getLoginUrl } from "../../auth";

/**
 * 未認証ユーザーに表示するランディングページ。
 * サービスの紹介と、ログインへの導線（CTA）を提供する。
 *
 * 補足: このページはログインURLのために auth フィーチャーの公開API
 * （auth.api.ts）を import している。利用しているのはURL文字列を生成する
 * ユーティリティ関数（getLoginUrl）だけで、密結合を生むコンポーネントや
 * フックは使っていないため、これは許容される。
 */

// ランディングページの特徴セクションに並べる4項目（アイコン・タイトル・説明文）
const FEATURES = [
  {
    icon: (
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#4a8fd6"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="3.5" />
        <path d="M2 12h6.5M15.5 12H22" />
      </svg>
    ),
    title: "Commit = EXP",
    description:
      "Every commit, PR, issue, and review earns experience points. Your daily coding fuels your character's growth.",
  },
  {
    icon: (
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#e2883a"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </svg>
    ),
    title: "Character Growth",
    description:
      "Level up your character, unlock jobs like Warrior, Sage, and Hero based on your coding style.",
  },
  {
    icon: (
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#3a9d52"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 21V9l8-5 8 5v12H4z" />
        <path d="M9 21v-6h6v6" />
      </svg>
    ),
    title: "Build Your Village",
    description:
      "Watch your kingdom grow as you code. Smithy, castle, library -- each building reflects your activity.",
  },
  {
    icon: (
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#b89a5e"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
      </svg>
    ),
    title: "Share & Compare",
    description:
      "Share your RPG profile on social media. See how your kingdom stacks up against other developers.",
  },
];

export function LandingPage() {
  // GitHub の OAuth ログインURLへ遷移する
  const handleLogin = () => {
    window.location.href = getLoginUrl();
  };

  return (
    <div className="min-h-screen bg-bg font-sans">
      {/* ヒーローセクション */}
      <header className="flex flex-col items-center justify-center px-space-10 pt-[80px] pb-[60px] text-center">
        {/* ロゴアイコン */}
        <div className="grid place-items-center w-16 h-16 mb-space-10 rounded-2xl border border-[#4a5d6e] bg-[linear-gradient(160deg,#3d4f60,#26323e)]">
          <svg viewBox="0 0 24 24" fill="#e9d9a6" width="36" height="36">
            <path d="M5 21V9l7-5 7 5v12h-5v-6h-4v6H5z" />
            <path d="M12 2l1.2 2.2L12 5l-1.2-.8L12 2z" />
          </svg>
        </div>

        <h1
          data-testid="landing-title"
          className="mb-space-4 text-4xl font-black leading-[1.2] tracking-[0.3px] text-ink"
        >
          GitHub RPG Kingdom
        </h1>
        <p
          data-testid="landing-description"
          className="mb-[40px] max-w-[520px] text-[16px] leading-[1.6] text-ink-soft"
        >
          GitHub の活動が RPG になる。
          <br />
          毎日のコミットが経験値に変わり、あなただけのキャラクターと王国が育っていきます。
        </p>

        <button
          onClick={handleLogin}
          data-testid="landing-login-button"
          className="inline-flex items-center justify-center gap-[10px] cursor-pointer rounded-xl border border-cream-line bg-cream-soft px-[32px] py-space-5 text-[16px] font-bold text-[#876f38] shadow-card transition-[background-color,box-shadow] duration-fast ease-in-out hover:bg-[#f1e8d2] hover:shadow-hover"
        >
          <svg width="20" height="20" viewBox="0 0 16 16" fill="#876f38">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
          </svg>
          GitHub でログイン
        </button>
      </header>

      {/* 特徴セクション */}
      <section className="mx-auto max-w-[960px] px-space-10 pb-[60px]">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-space-7">
          {FEATURES.map((feat, i) => (
            <div
              key={i}
              className="flex flex-col items-start gap-space-4 rounded-card border border-line bg-card px-space-7 py-space-10 shadow-card"
            >
              <div className="grid place-items-center w-12 h-12 rounded-xl border border-line bg-[#f4f6f8]">
                {feat.icon}
              </div>
              <h3 className="text-lg font-bold text-ink">{feat.title}</h3>
              <p className="text-base leading-[1.55] text-ink-soft">
                {feat.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* フッター */}
      <footer className="px-space-10 py-space-10 text-center text-[12px] text-muted">
        GitHub RPG Kingdom - Turn your code into an adventure
      </footer>
    </div>
  );
}

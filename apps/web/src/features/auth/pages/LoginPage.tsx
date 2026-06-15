import { getLoginUrl } from "../api/auth.api";

/**
 * ログインページ。
 * サービス名の紹介と「GitHub でログイン」ボタンだけのシンプルな画面。
 */
export function LoginPage() {
  // ボタン押下で GitHub OAuth の認証ページへ遷移する
  const handleLogin = () => {
    window.location.href = getLoginUrl();
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg font-sans">
      <div className="w-[90%] max-w-[400px] rounded-card border border-line bg-card p-[40px] text-center shadow-card">
        <h1 className="mb-[8px] text-2xl font-black text-ink">
          GitHub RPG Kingdom
        </h1>
        <p className="mb-[32px] text-base text-ink-soft">
          GitHub の活動を RPG として可視化しよう
        </p>
        <button
          onClick={handleLogin}
          data-testid="github-login-button"
          className="inline-flex w-full cursor-pointer items-center justify-center gap-[8px] rounded-md border border-cream-line bg-cream-soft px-space-10 py-space-4 text-md font-bold text-[#876f38]"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 16 16"
            fill="#876f38"
          >
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
          </svg>
          GitHub でログイン
        </button>
      </div>
    </div>
  );
}

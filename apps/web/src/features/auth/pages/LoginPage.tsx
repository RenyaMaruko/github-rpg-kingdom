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
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        backgroundColor: "#eceef0",
        fontFamily: "'Noto Sans JP', system-ui, sans-serif",
      }}
    >
      <div
        style={{
          backgroundColor: "#ffffff",
          border: "1px solid #e9ebee",
          borderRadius: "14px",
          padding: "40px",
          boxShadow:
            "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
          textAlign: "center",
          maxWidth: "400px",
          width: "90%",
        }}
      >
        <h1
          style={{
            fontSize: "23px",
            fontWeight: 900,
            color: "#2c3744",
            marginBottom: "8px",
          }}
        >
          GitHub RPG Kingdom
        </h1>
        <p
          style={{
            fontSize: "13px",
            color: "#4a5663",
            marginBottom: "32px",
          }}
        >
          GitHub の活動を RPG として可視化しよう
        </p>
        <button
          onClick={handleLogin}
          data-testid="github-login-button"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            backgroundColor: "#f7f1e3",
            border: "1px solid #e3d3a8",
            borderRadius: "9px",
            padding: "12px 24px",
            fontSize: "14px",
            fontWeight: 700,
            color: "#876f38",
            cursor: "pointer",
            width: "100%",
          }}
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

import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { setToken } from "../../../lib/auth";
import { trackEvent } from "../../../lib/analytics";

/**
 * GitHub OAuth 認証後のコールバックページ。
 * URL のクエリからトークンを取り出して保存し、
 * 成功ならダッシュボードへ、失敗ならログイン画面へ遷移する。
 */
export function AuthCallbackPage() {
  const navigate = useNavigate();

  useEffect(() => {
    // URL のクエリパラメータからトークンを取り出す
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    if (token) {
      // トークンがあれば保存してダッシュボードへ
      setToken(token);
      // ログイン成功を計測
      trackEvent("login", { method: "github" });
      navigate({ to: "/dashboard" });
    } else {
      // トークンが無ければログイン画面へ戻す
      navigate({ to: "/login" });
    }
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg font-sans">
      <p className="text-md text-ink-soft">認証処理中...</p>
    </div>
  );
}

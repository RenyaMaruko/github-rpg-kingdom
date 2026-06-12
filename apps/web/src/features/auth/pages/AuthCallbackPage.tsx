import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { setToken } from "../../../lib/auth";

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
      navigate({ to: "/dashboard" });
    } else {
      // トークンが無ければログイン画面へ戻す
      navigate({ to: "/login" });
    }
  }, [navigate]);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        backgroundColor: "#eceef0",
        fontFamily: "'Noto Sans JP', system-ui, sans-serif",
      }}
    >
      <p style={{ color: "#4a5663", fontSize: "14px" }}>認証処理中...</p>
    </div>
  );
}

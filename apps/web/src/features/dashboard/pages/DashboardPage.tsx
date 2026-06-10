import { useAuth } from "../../auth/hooks/useAuth";
import { removeToken } from "../../../lib/auth";
import { useNavigate } from "@tanstack/react-router";

export function DashboardPage() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    removeToken();
    navigate({ to: "/login" });
  };

  if (isLoading) {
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
        <p style={{ color: "#4a5663", fontSize: "14px" }}>読み込み中...</p>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#eceef0",
        fontFamily: "'Noto Sans JP', system-ui, sans-serif",
      }}
    >
      <header
        style={{
          backgroundColor: "#ffffff",
          borderBottom: "1px solid #e9ebee",
          padding: "12px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          boxShadow:
            "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
        }}
      >
        <h1
          style={{
            fontSize: "15px",
            fontWeight: 700,
            color: "#2c3744",
            margin: 0,
          }}
        >
          GitHub RPG Kingdom
        </h1>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {user && (
            <>
              <img
                src={user.avatarUrl}
                alt={user.username}
                data-testid="user-avatar"
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "50%",
                  border: "1px solid #e9ebee",
                }}
              />
              <span
                data-testid="user-username"
                style={{
                  fontSize: "13px",
                  fontWeight: 700,
                  color: "#2c3744",
                }}
              >
                {user.username}
              </span>
            </>
          )}
          <button
            onClick={handleLogout}
            data-testid="logout-button"
            style={{
              backgroundColor: "#ffffff",
              border: "1px solid #e3d3a8",
              borderRadius: "9px",
              padding: "6px 14px",
              fontSize: "13px",
              fontWeight: 700,
              color: "#8a7338",
              cursor: "pointer",
            }}
          >
            ログアウト
          </button>
        </div>
      </header>
      <main style={{ padding: "22px 24px", maxWidth: "1320px", margin: "0 auto" }}>
        <h2
          style={{
            fontSize: "23px",
            fontWeight: 900,
            color: "#2c3744",
            marginBottom: "18px",
          }}
        >
          ダッシュボード
        </h2>
        <div
          style={{
            backgroundColor: "#ffffff",
            border: "1px solid #e9ebee",
            borderRadius: "14px",
            padding: "18px",
            boxShadow:
              "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
          }}
        >
          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <img
                src={user.avatarUrl}
                alt={user.username}
                style={{
                  width: "64px",
                  height: "64px",
                  borderRadius: "50%",
                  border: "1px solid #e9ebee",
                }}
              />
              <div>
                <p
                  style={{
                    fontSize: "18px",
                    fontWeight: 700,
                    color: "#2c3744",
                    margin: "0 0 4px 0",
                  }}
                >
                  {user.username}
                </p>
                <p
                  style={{
                    fontSize: "13px",
                    color: "#919ba6",
                    margin: 0,
                  }}
                >
                  ようこそ、GitHub RPG Kingdom へ!
                </p>
              </div>
            </div>
          ) : (
            <p style={{ color: "#919ba6", fontSize: "13px" }}>
              ユーザー情報を取得できませんでした
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

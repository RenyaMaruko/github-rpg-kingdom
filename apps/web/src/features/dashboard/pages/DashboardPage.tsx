import { useState, useCallback, useEffect } from "react";
import { useAuth } from "../../../lib/useAuth";
import { removeToken } from "../../../lib/auth";
import { useNavigate } from "@tanstack/react-router";
import { useSync } from "../hooks/useSync";
import { useActivitySummary } from "../hooks/useActivitySummary";
import { useRefresh } from "../hooks/useRefresh";
import { useContributions } from "../hooks/useContributions";
import { useCharacter, CharacterCard } from "../../character";
import { useVillage, VillageCard } from "../../village";
import { ShareButton } from "../../share";
import { Sidebar, MobileHeader } from "../../../components";
import { ActivitySummary } from "../components/ActivitySummary";
import { ContributionGraph } from "../components/ContributionGraph";
import { QuickActions } from "../components/QuickActions";
import { RecentActivities } from "../components/RecentActivities";
import { useRecentActivities } from "../hooks/useRecentActivities";

/**
 * ログイン後のメイン画面となるダッシュボードページ。
 * 認証チェック → 初回同期 → 各種データ取得という流れを束ね、
 * その進行状況に応じて「同期中 / エラー / データ読み込み中 / 完成」の
 * いずれかの状態を表示し分ける。完成状態ではキャラクターカード・活動サマリー・
 * コントリビューショングラフ・最近の活動などを並べて見せる。
 * サイドバー（デスクトップ）とドロワー（モバイル）も合わせて管理する。
 */
export function DashboardPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();
  const {
    isLoading: isSyncCheckLoading,
    isSyncing,
    isCompleted,
    isError,
    errorMessage,
    retry,
  } = useSync();
  const { data: summary } = useActivitySummary(isCompleted);
  const { data: character, isLoading: isCharLoading, error: charError } = useCharacter(isCompleted);
  const { data: village, isLoading: isVillLoading } = useVillage(isCompleted);
  const { data: contributions } = useContributions(isCompleted);
  const { data: recentData } = useRecentActivities(isCompleted);

  // 更新ボタン用のリフレッシュ（自動同期はせず手動のみ）
  const { refresh } = useRefresh();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // モバイルドロワー（1024px以下）の開閉状態 — UI状態のみ
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  // ドロワーを Escape で閉じる / 開いている間は body のスクロールをロックする
  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsDrawerOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [isDrawerOpen]);

  // 更新ボタン押下時の手動リフレッシュ。アイコン回転を見せるため少し遅らせて解除する
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refresh();
    } finally {
      setTimeout(() => setIsRefreshing(false), 600);
    }
  }, [refresh]);

  // ログアウト: トークンを破棄してログイン画面へ遷移する
  const handleLogout = () => {
    removeToken();
    navigate({ to: "/login" });
  };

  // 認証情報の読み込み中
  if (isAuthLoading) {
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
        <p
          data-testid="dashboard-loading"
          style={{ color: "#4a5663", fontSize: "14px" }}
        >
          Loading...
        </p>
      </div>
    );
  }

  // データ取得中は同期/ローディングのオーバーレイを表示する
  const showSyncingState = isSyncCheckLoading || isSyncing;
  const showErrorState = isError;
  // 同期完了後、キャラクター/村のデータが届くまではデータ読み込み中を表示する
  const showDataLoading = isCompleted && (isCharLoading || isVillLoading);

  // 最終更新時刻を整形する
  const lastUpdated = new Date().toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }) + " " + new Date().toLocaleTimeString("ja-JP", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      className="app-shell"
      style={{
        fontFamily: "'Noto Sans JP', system-ui, sans-serif",
        WebkitFontSmoothing: "antialiased",
        lineHeight: 1.45,
      }}
    >
          {/* サイドバー（デスクトップ 1025px以上） */}
          <Sidebar
            user={user}
            characterLevel={character?.level}
            onLogout={handleLogout}
            activeKey="home"
          />

          {/* ハンバーガー付きのモバイルヘッダー（1024px以下） */}
          <MobileHeader onMenuClick={openDrawer} />

          {/* ドロワーのオーバーレイ（クリックで閉じる） */}
          <div
            className={isDrawerOpen ? "drawer-overlay is-open" : "drawer-overlay"}
            onClick={closeDrawer}
            aria-hidden="true"
          />

          {/* モバイルドロワー: サイドバーと同じ内容を左からスライドインで表示する */}
          <div
            className={isDrawerOpen ? "mobile-drawer is-open" : "mobile-drawer"}
            data-testid="mobile-drawer"
            aria-hidden={!isDrawerOpen}
          >
            <Sidebar
              user={user}
              characterLevel={character?.level}
              onLogout={handleLogout}
              onNavigate={closeDrawer}
              activeKey="home"
              isDrawer
            />
          </div>

          {/* ダッシュボード本体 */}
          <div className="dash-main">
            {/* 同期中の状態 */}
            {showSyncingState && (
              <div
                data-testid="sync-loading"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: "60vh",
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
                    maxWidth: "460px",
                    width: "100%",
                  }}
                >
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      border: "4px solid #e9ebee",
                      borderTop: "4px solid #b89a5e",
                      borderRadius: "50%",
                      margin: "0 auto 20px",
                      animation: "spin 1s linear infinite",
                    }}
                  />
                  <h2
                    style={{
                      fontSize: "18px",
                      fontWeight: 700,
                      color: "#2c3744",
                      margin: "0 0 8px 0",
                    }}
                  >
                    {"\u30C7\u30FC\u30BF\u3092\u53D6\u5F97\u4E2D..."}
                  </h2>
                  <p
                    style={{
                      fontSize: "13px",
                      color: "#4a5663",
                      margin: 0,
                    }}
                  >
                    {"\u0047\u0069\u0074\u0048\u0075\u0062\u306E\u6D3B\u52D5\u30C7\u30FC\u30BF\u3092\u53D6\u5F97\u3057\u3066\u3044\u307E\u3059\u3002\u5C11\u3005\u304A\u5F85\u3061\u304F\u3060\u3055\u3044..."}
                  </p>
                </div>
                <style>{`
                  @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                  }
                `}</style>
              </div>
            )}

            {/* エラー状態 */}
            {showErrorState && (
              <div
                data-testid="sync-error"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: "60vh",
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
                    maxWidth: "460px",
                    width: "100%",
                  }}
                >
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "50%",
                      backgroundColor: "#fef2f2",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "0 auto 20px",
                      fontSize: "24px",
                    }}
                  >
                    !
                  </div>
                  <h2
                    style={{
                      fontSize: "18px",
                      fontWeight: 700,
                      color: "#2c3744",
                      margin: "0 0 8px 0",
                    }}
                  >
                    {"\u30A8\u30E9\u30FC\u304C\u767A\u751F\u3057\u307E\u3057\u305F"}
                  </h2>
                  <p
                    data-testid="sync-error-message"
                    style={{
                      fontSize: "13px",
                      color: "#e0556b",
                      margin: "0 0 20px 0",
                    }}
                  >
                    {errorMessage ||
                      "\u30C7\u30FC\u30BF\u53D6\u5F97\u4E2D\u306B\u4E88\u671F\u305B\u306C\u30A8\u30E9\u30FC\u304C\u767A\u751F\u3057\u307E\u3057\u305F\u3002"}
                  </p>
                  <button
                    onClick={retry}
                    data-testid="sync-retry-button"
                    style={{
                      backgroundColor: "#f7f1e3",
                      border: "1px solid #e3d3a8",
                      borderRadius: "9px",
                      padding: "10px 24px",
                      fontSize: "13px",
                      fontWeight: 700,
                      color: "#876f38",
                      cursor: "pointer",
                      fontFamily: "'Noto Sans JP', system-ui, sans-serif",
                    }}
                  >
                    {"\u30EA\u30C8\u30E9\u30A4"}
                  </button>
                </div>
              </div>
            )}

            {/* データ読み込み中の状態 */}
            {showDataLoading && !showSyncingState && !showErrorState && (
              <div
                data-testid="dashboard-loading"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: "60vh",
                }}
              >
                <div
                  style={{
                    width: "48px",
                    height: "48px",
                    border: "4px solid #e9ebee",
                    borderTop: "4px solid #b89a5e",
                    borderRadius: "50%",
                    margin: "0 auto 20px",
                    animation: "spin 1s linear infinite",
                  }}
                />
                <p style={{ color: "#4a5663", fontSize: "14px" }}>
                  {"\u30C0\u30C3\u30B7\u30E5\u30DC\u30FC\u30C9\u30C7\u30FC\u30BF\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D..."}
                </p>
                <style>{`
                  @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                  }
                `}</style>
              </div>
            )}

            {/* 完成 / ダッシュボード表示の状態 */}
            {isCompleted && !showSyncingState && !showDataLoading && (
              <>
                {/* ダッシュボードのヘッダー */}
                <div className="dash-head">
                  <h1
                    data-testid="dashboard-title"
                    style={{
                      fontSize: "23px",
                      fontWeight: 900,
                      letterSpacing: "0.3px",
                      display: "flex",
                      alignItems: "center",
                      gap: "9px",
                      margin: 0,
                      color: "#2c3744",
                    }}
                  >
                    <span style={{ color: "#3a9d52", fontSize: "19px" }}>
                      {"\uD83C\uDF43"}
                    </span>
                    {"\u30C0\u30C3\u30B7\u30E5\u30DC\u30FC\u30C9"}
                  </h1>
                  <div
                    style={{
                      color: "#919ba6",
                      fontSize: "13px",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    {"\u2600\uFE0F"} {"\u4ECA\u65E5\u3082\u7D20\u6674\u3089\u3057\u3044\u5192\u967A\u3060\u3063\u305F\uFF01"}
                  </div>
                  <div className="dash-head-right">
                    <div
                      style={{
                        color: "#919ba6",
                        fontSize: "12px",
                      }}
                    >
                      {"\u6700\u7D42\u66F4\u65B0:"}{" "}
                      <b
                        style={{
                          color: "#4a5663",
                          fontWeight: 500,
                          fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
                          fontFeatureSettings: '"tnum"',
                        }}
                      >
                        {lastUpdated}
                      </b>
                    </div>
                    <ShareButton
                      character={character ?? null}
                      village={village ?? null}
                    />
                    <button
                      onClick={handleRefresh}
                      data-testid="refresh-button"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "7px",
                        border: "1px solid #e3d3a8",
                        backgroundColor: "#f7f1e3",
                        color: "#876f38",
                        fontSize: "13px",
                        fontWeight: 700,
                        padding: "7px 14px",
                        borderRadius: "9px",
                        cursor: "pointer",
                        fontFamily: "'Noto Sans JP', system-ui, sans-serif",
                        transition: "background-color 0.15s ease",
                      }}
                      onMouseEnter={(e) => {
                        (e.target as HTMLButtonElement).style.backgroundColor =
                          "#f1e8d2";
                      }}
                      onMouseLeave={(e) => {
                        (e.target as HTMLButtonElement).style.backgroundColor =
                          "#f7f1e3";
                      }}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        width="14"
                        height="14"
                        style={{
                          transition: "transform 0.6s ease",
                          transform: isRefreshing
                            ? "rotate(360deg)"
                            : "none",
                        }}
                      >
                        <path d="M21 12a9 9 0 1 1-2.6-6.4M21 4v5h-5" />
                      </svg>
                      {"\u66F4\u65B0"}
                    </button>
                  </div>
                </div>

                {/* ダッシュボードのメイングリッド: キャラクターカード + 右カラム（レスポンシブ） */}
                <div className="dash-grid">
                  {/* キャラクターカード */}
                  {character && <CharacterCard character={character} />}

                  {/* キャラクターデータが無い場合はプレースホルダーを表示する */}
                  {!character && !charError && (
                    <div
                      style={{
                        backgroundColor: "#ffffff",
                        border: "1px solid #e9ebee",
                        borderRadius: "14px",
                        boxShadow:
                          "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
                        color: "#919ba6",
                        fontSize: "13px",
                        textAlign: "center",
                        padding: "40px 18px",
                      }}
                    >
                      {"\u30AD\u30E3\u30E9\u30AF\u30BF\u30FC\u30C7\u30FC\u30BF\u306A\u3057"}
                    </div>
                  )}

                  {/* キャラクター取得エラー */}
                  {charError && (
                    <div
                      data-testid="character-error"
                      style={{
                        backgroundColor: "#ffffff",
                        border: "1px solid #e9ebee",
                        borderRadius: "14px",
                        boxShadow:
                          "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
                        color: "#e0556b",
                        fontSize: "13px",
                        textAlign: "center",
                        padding: "40px 18px",
                      }}
                    >
                      {"\u30AD\u30E3\u30E9\u30AF\u30BF\u30FC\u30C7\u30FC\u30BF\u306E\u8AAD\u307F\u8FBC\u307F\u306B\u5931\u6557\u3057\u307E\u3057\u305F"}
                    </div>
                  )}

                  {/* 右カラム */}
                  <div className="dash-rcol">
                    {/* 活動サマリー */}
                    {summary && <ActivitySummary summary={summary} />}

                    {/* 村カード: 村名・村レベル・人口（協働メンバー数）・各建物レベルを表示 */}
                    {village && <VillageCard village={village} />}

                    {/* コントリビューショングラフ */}
                    {contributions && (
                      <ContributionGraph
                        calendar={contributions.calendar}
                        streak={contributions.streak}
                        years={contributions.years}
                      />
                    )}

                    {/* 下段グリッド: 最近の活動(1fr) + クイックアクション(270px) */}
                    <div className="bot-grid">
                      <RecentActivities
                        activities={recentData?.activities ?? []}
                      />
                      <QuickActions />
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
    </div>
  );
}

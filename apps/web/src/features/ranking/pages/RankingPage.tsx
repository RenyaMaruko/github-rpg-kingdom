import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { RankingMetric } from "@github-rpg/shared";
import { useAuth } from "../../../lib/useAuth";
import { removeToken } from "../../../lib/auth";
import { Sidebar, MobileHeader } from "../../../components";
import { useRanking } from "../hooks/useRanking";
import { MetricTabs } from "../components/MetricTabs";
import { RankingPodium } from "../components/RankingPodium";
import { RankingTable } from "../components/RankingTable";
import { YourRankBar } from "../components/YourRankBar";

/**
 * 「ランキング」画面。
 * 全ユーザーを対象に、選択中の指標（レベル / 村レベル / 連続記録）で
 * 降順ソートした順位を、上位3名の表彰台＋それ以下のテーブルで表示する。
 * 自分の行はハイライトし、上位3名に入らない場合は下部に自分の順位バーを出す。
 * サイドバー（デスクトップ）とドロワー（モバイル）も管理する。
 */
export function RankingPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();

  // 選択中の指標。初期値はレベル。queryKey に含まれるので切替で再取得される（UI状態）
  const [metric, setMetric] = useState<RankingMetric>("level");
  const { data, isLoading, error } = useRanking(metric);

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

  // ログアウト: トークンを破棄してログイン画面へ遷移する
  const handleLogout = useCallback(() => {
    removeToken();
    navigate({ to: "/login" });
  }, [navigate]);

  // 認証情報の読み込み中
  if (isAuthLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-bg font-sans">
        <p data-testid="ranking-loading" className="text-ink-soft text-md">
          Loading...
        </p>
      </div>
    );
  }

  // ランキングデータの分割: 上位3名（表彰台）と4位以下（テーブル）
  const entries = data?.entries ?? [];
  const top = entries.slice(0, 3);
  const rest = entries.slice(3);
  // 自分のエントリ。上位3名に入っていなければ下部バーを出す
  const self = entries.find((e) => e.isSelf);
  const selfInTop = top.some((e) => e.isSelf);

  return (
    <div className="app-shell font-sans antialiased leading-[1.45]">
      {/* サイドバー（デスクトップ 1025px以上） */}
      <Sidebar user={user} onLogout={handleLogout} activeKey="rank" />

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
          onLogout={handleLogout}
          onNavigate={closeDrawer}
          activeKey="rank"
          isDrawer
        />
      </div>

      {/* ランキング画面本体 */}
      <div className="dash-main" data-testid="ranking-screen">
        {/* ヘッダー: タイトル + サブテキスト */}
        <div className="flex flex-wrap items-center gap-space-4 mb-space-7">
          <div className="flex flex-col gap-[2px] min-w-0">
            <h1
              className="text-2xl font-black tracking-[0.3px] flex items-center gap-space-3 m-0 text-ink leading-[1.2]"
              data-testid="ranking-title"
            >
              <span className="text-cream text-[19px]">{"🏆"}</span>
              ランキング
            </h1>
            <span className="text-muted text-base font-medium pl-[28px]">
              他の冒険者と競い合おう！
            </span>
          </div>
        </div>

        {/* 指標切替タブ */}
        <div className="mb-space-7">
          <MetricTabs metric={metric} onChange={setMetric} />
        </div>

        {/* 読み込み中 */}
        {isLoading && (
          <div
            className="flex items-center justify-center py-space-10"
            data-testid="ranking-data-loading"
          >
            <p className="text-ink-soft text-md">ランキングを読み込み中…</p>
          </div>
        )}

        {/* エラー */}
        {error && !isLoading && (
          <div
            className="flex items-center justify-center py-space-10"
            data-testid="ranking-error"
          >
            <p className="text-stat-hp text-md">
              ランキングの読み込みに失敗しました。
            </p>
          </div>
        )}

        {/* データなし（ユーザーが0人 — 通常は起こらないが安全側に） */}
        {!isLoading && !error && entries.length === 0 && (
          <div
            className="flex items-center justify-center py-space-10"
            data-testid="ranking-empty"
          >
            <p className="text-muted text-md">まだ冒険者がいません。</p>
          </div>
        )}

        {/* 本体: 表彰台 + テーブル */}
        {!isLoading && !error && entries.length > 0 && (
          <>
            <RankingPodium top={top} metric={metric} />

            {/* 4位以下のテーブル。4位以下がいない場合（3人以下）は表示しない */}
            {rest.length > 0 && <RankingTable rows={rest} metric={metric} />}

            {/* 自分が上位3名に入っていなければ、下部に自分の順位バーを出す */}
            {self && !selfInTop && <YourRankBar self={self} metric={metric} />}
          </>
        )}
      </div>
    </div>
  );
}

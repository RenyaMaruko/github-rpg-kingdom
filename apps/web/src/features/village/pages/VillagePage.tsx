import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { BuildingType } from "@github-rpg/shared";
import { useAuth } from "../../../lib/useAuth";
import { removeToken } from "../../../lib/auth";
import { Sidebar, MobileHeader } from "../../../components";
import { useVillage } from "../hooks/useVillage";
import { useActivitySummary } from "../hooks/useActivitySummary";
import { VillageMap } from "../components/VillageMap";
import { BuildingDetail } from "../components/BuildingDetail";
import { BUILDING_BY_KEY } from "../utils/buildings";

/**
 * 「村の様子」画面。
 * 背景マップ上に5つの建物（鍛冶屋・城・農場・図書館・研究所）を実データのレベルで表示し、
 * 建物をクリックすると詳細パネルに切り替わる。
 * 詳細では建物の説明・元になっている活動数・次レベルまでの残り回数を実データのみで示す。
 * サイドバー（デスクトップ）とドロワー（モバイル）も管理する。
 */
export function VillagePage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();

  // 村データと活動サマリーを取得する（ログイン後の画面なので同期済み前提で有効化）
  const {
    data: village,
    isLoading: isVillageLoading,
    error: villageError,
  } = useVillage(true);
  const { data: summary } = useActivitySummary(true);

  // 選択中の建物。初期値は城（マップ中央の中枢）
  const [selectedKey, setSelectedKey] = useState<BuildingType>("castle");
  const handleSelect = useCallback((key: BuildingType) => {
    setSelectedKey(key);
  }, []);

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

  // 住人一覧画面へ遷移する（人口チップから）
  const handleViewMembers = useCallback(() => {
    navigate({ to: "/village/members" });
  }, [navigate]);

  // 認証情報の読み込み中
  if (isAuthLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-bg font-sans">
        <p data-testid="village-loading" className="text-ink-soft text-md">
          Loading...
        </p>
      </div>
    );
  }

  // 選択中の建物のメタ情報
  const selectedBuilding = BUILDING_BY_KEY[selectedKey];

  return (
    <div className="app-shell font-sans antialiased leading-[1.45]">
      {/* サイドバー（デスクトップ 1025px以上） */}
      <Sidebar
        user={user}
        onLogout={handleLogout}
        activeKey="village"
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
          onLogout={handleLogout}
          onNavigate={closeDrawer}
          activeKey="village"
          isDrawer
        />
      </div>

      {/* 村画面本体 */}
      <div className="dash-main" data-testid="village-screen">
        {/* ヘッダー: タイトル + 村名/レベル/人口 */}
        <div className="village-head">
          <h1 className="village-title" data-testid="village-title">
            <span className="text-green text-[19px]">{"🏘️"}</span>
            村の様子
          </h1>

          {village && (
            <span className="village-name" data-testid="village-name">
              {village.name}
            </span>
          )}

          {/* 村レベル・人口（右寄せ） */}
          {village && (
            <div className="village-stats">
              <div className="village-stat-chip">
                <span className="village-stat-key">村レベル</span>
                <span className="village-stat-val num">Lv.{village.level}</span>
              </div>
              {/* 人口チップはクリックで住人一覧へ遷移する */}
              <button
                type="button"
                onClick={handleViewMembers}
                data-testid="village-population-link"
                title="住人一覧を見る"
                className="village-stat-chip cursor-pointer text-left transition-colors duration-fast hover:bg-cream-line/60"
              >
                <span className="village-stat-key">人口（住人を見る）</span>
                <span className="village-stat-val num flex items-center gap-space-2">
                  {village.population.toLocaleString()}
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    width="13"
                    height="13"
                    className="flex-shrink-0"
                  >
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </span>
              </button>
            </div>
          )}
        </div>

        {/* 読み込み中 */}
        {isVillageLoading && (
          <div className="village-state" data-testid="village-data-loading">
            <div className="village-spinner" />
            <p className="text-ink-soft text-md">村のデータを読み込み中…</p>
          </div>
        )}

        {/* エラー */}
        {villageError && !isVillageLoading && (
          <div className="village-state" data-testid="village-error">
            <p className="text-stat-hp text-md">
              村のデータの読み込みに失敗しました。
            </p>
          </div>
        )}

        {/* 本体: マップ + 詳細パネル */}
        {village && !isVillageLoading && (
          <div className="village-grid">
            <VillageMap
              village={village}
              selectedKey={selectedKey}
              onSelect={handleSelect}
            />
            <BuildingDetail
              building={selectedBuilding}
              village={village}
              summary={summary ?? null}
            />
          </div>
        )}
      </div>
    </div>
  );
}

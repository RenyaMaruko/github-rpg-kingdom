import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { BuildingType } from "@github-rpg/shared";
import { useAuth } from "../../../lib/useAuth";
import { removeToken } from "../../../lib/auth";
import { Sidebar, MobileHeader } from "../../../components";
import { useVillage } from "../hooks/useVillage";
import { useVillageMembers } from "../hooks/useVillageMembers";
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
  // 人口チップのアバタースタック用に住人一覧を取得（村データと同じ有効化条件）
  const { data: members } = useVillageMembers(true);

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

  // 人口チップのアバタースタックに表示する住人（先頭3人）。ローディング中は空配列
  const stackedMembers = (members ?? []).slice(0, 3);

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
        {/* ヘッダー: 左にタイトル+村名（主従）、右に村レベル/人口チップ */}
        <div className="flex flex-wrap items-center gap-space-4 mb-space-7">
          {/* タイトルブロック: 「村の様子」を主、村名を従（サブ色・小さめ）として縦に重ねる */}
          <div className="flex flex-col gap-[2px] min-w-0">
            <h1
              className="text-2xl font-black tracking-[0.3px] flex items-center gap-space-3 m-0 text-ink leading-[1.2]"
              data-testid="village-title"
            >
              <span className="text-green text-[19px]">{"🏘️"}</span>
              村の様子
            </h1>
            {village && (
              <span
                className="text-muted text-base font-medium pl-[28px] truncate"
                data-testid="village-name"
              >
                {village.name}
              </span>
            )}
          </div>

          {/* 村レベル・人口チップ群（タイトルの隣に並べる） */}
          {village && (
            <div className="flex flex-wrap items-stretch gap-space-3">
              {/* 村レベル: ゴールド系で「成長の証」を表現する非クリック情報チップ */}
              <div className="flex items-center gap-space-3 bg-cream-soft border border-cream-line rounded-lg py-space-2 px-space-5">
                <span className="text-[#cf9a3f] text-[16px] leading-none">
                  {"👑"}
                </span>
                <span className="flex flex-col gap-[1px]">
                  <span className="text-sm font-bold text-[#8a7338] leading-[1.1]">
                    村レベル
                  </span>
                  <span className="font-num [font-feature-settings:'tnum'] text-[17px] font-black text-[#7a5f2a] leading-[1.1]">
                    Lv.{village.level}
                  </span>
                </span>
              </div>

              {/* 人口チップ: クリックで住人一覧へ遷移。
                  住人のアバターを少し重ねたスタックで見せ、人数と矢印を添える */}
              <button
                type="button"
                onClick={handleViewMembers}
                data-testid="village-population-link"
                title="住人一覧を見る"
                className="group flex items-center gap-space-3 bg-card border border-line rounded-lg py-space-2 px-space-5 cursor-pointer text-left transition-colors duration-fast hover:bg-cream-soft hover:border-cream-line"
              >
                {/* アバタースタック: 先頭3人を白枠付きの円で少し重ねて表示する */}
                <span className="flex items-center shrink-0">
                  {stackedMembers.length > 0 ? (
                    stackedMembers.map((member, index) =>
                      member.avatarUrl ? (
                        <img
                          key={member.login}
                          src={member.avatarUrl}
                          alt={member.login}
                          loading="lazy"
                          className={`w-[26px] h-[26px] rounded-full object-cover ring-2 ring-card group-hover:ring-cream-soft transition-[box-shadow] duration-fast ${
                            index > 0 ? "-ml-[8px]" : ""
                          }`}
                        />
                      ) : (
                        // アバターURLが無い住人は背景色のみのプレースホルダー円にフォールバック
                        <span
                          key={member.login}
                          aria-label={member.login}
                          className={`w-[26px] h-[26px] rounded-full bg-cream-soft ring-2 ring-card group-hover:ring-cream-soft transition-[box-shadow] duration-fast ${
                            index > 0 ? "-ml-[8px]" : ""
                          }`}
                        />
                      ),
                    )
                  ) : (
                    // 住人ロード中はアイコンのプレースホルダー円を1つ置いて高さを保つ
                    <span className="flex items-center justify-center w-[26px] h-[26px] rounded-full bg-cream-soft text-[#876f38] ring-2 ring-card">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        width="14"
                        height="14"
                      >
                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                      </svg>
                    </span>
                  )}
                </span>

                {/* 「住人」ラベル＋人数（人口は village.population を正とする） */}
                <span className="flex flex-col gap-[1px]">
                  <span className="text-sm font-bold text-muted leading-[1.1] group-hover:text-[#876f38] transition-colors duration-fast">
                    住人
                  </span>
                  <span className="font-num [font-feature-settings:'tnum'] text-[17px] font-black text-ink leading-[1.1]">
                    {village.population.toLocaleString()}
                  </span>
                </span>

                {/* 右端の矢印: ホバーで少し右に動かしリンク感を出す */}
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  width="14"
                  height="14"
                  className="shrink-0 text-muted transition-transform duration-fast group-hover:translate-x-[2px] group-hover:text-[#876f38]"
                >
                  <path d="M9 6l6 6-6 6" />
                </svg>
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

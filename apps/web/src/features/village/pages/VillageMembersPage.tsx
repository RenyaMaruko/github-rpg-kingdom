import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { VillageMember } from "@github-rpg/shared";
import { useAuth } from "../../../lib/useAuth";
import { removeToken } from "../../../lib/auth";
import { Sidebar, MobileHeader } from "../../../components";
import { useVillageMembers } from "../hooks/useVillageMembers";

/**
 * 「村の住人一覧」画面。
 * 住人 = 自分が関わったリポジトリの collaborator（協働メンバー）。
 * 各住人のアバターと GitHub ユーザー名をカードグリッドで表示し、
 * カードから GitHub プロフィールへ遷移できる。
 * サイドバー（デスクトップ）とドロワー（モバイル）は他画面と同じ共有コンポーネントを使う。
 */
export function VillageMembersPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();

  // 住人一覧を取得する（ログイン後の画面なので同期済み前提で有効化）
  const {
    data: members,
    isLoading: isMembersLoading,
    error: membersError,
  } = useVillageMembers(true);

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

  // 「村の様子」へ戻る
  const handleBack = useCallback(() => {
    navigate({ to: "/village" });
  }, [navigate]);

  // 認証情報の読み込み中
  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg font-sans">
        <p data-testid="village-members-loading" className="text-md text-ink-soft">
          Loading...
        </p>
      </div>
    );
  }

  return (
    <div className="app-shell font-sans antialiased leading-[1.45]">
      {/* サイドバー（デスクトップ 1025px以上） */}
      <Sidebar user={user} onLogout={handleLogout} activeKey="village" />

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

      {/* 住人一覧本体 */}
      <div className="dash-main" data-testid="village-members-screen">
        {/* ヘッダー: 戻る + タイトル + 人数 */}
        <div className="mb-[18px] flex flex-wrap items-center gap-space-4">
          <button
            type="button"
            onClick={handleBack}
            data-testid="village-members-back"
            className="flex items-center gap-space-2 rounded-md border border-cream-line bg-card px-space-4 py-space-2 text-base font-bold text-[#8a7338] transition-colors duration-fast hover:bg-cream-soft"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              width="16"
              height="16"
              className="flex-shrink-0"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
            村の様子へ戻る
          </button>

          <h1 className="m-0 flex items-center gap-space-3 text-2xl font-black tracking-[0.3px] text-ink">
            <span className="text-[19px] text-green">{"🧑‍🤝‍🧑"}</span>
            村の住人
          </h1>

          {/* 住人数チップ（読み込み完了後に表示） */}
          {members && (
            <span
              data-testid="village-members-count"
              className="rounded-[10px] border border-cream-line bg-cream-soft px-[13px] py-space-2 text-base font-black text-[#7a5f2a]"
            >
              <span className="font-num [font-feature-settings:'tnum']">
                {members.length.toLocaleString()}
              </span>
              <span className="ml-1 text-sm font-bold text-[#8a7338]">人</span>
            </span>
          )}
        </div>

        {/* 補足説明 */}
        <p className="mb-space-7 max-w-[640px] text-base leading-[1.45] text-ink-soft">
          住人は、あなたが関わったリポジトリの協働メンバー（collaborator）です。
        </p>

        {/* 読み込み中 */}
        {isMembersLoading && (
          <div
            className="flex flex-col items-center justify-center gap-space-4 py-[80px]"
            data-testid="village-members-data-loading"
          >
            <div className="village-spinner" />
            <p className="text-md text-ink-soft">住人を読み込み中…</p>
          </div>
        )}

        {/* エラー */}
        {membersError && !isMembersLoading && (
          <div
            className="flex flex-col items-center justify-center gap-space-4 py-[80px]"
            data-testid="village-members-error"
          >
            <p className="text-md text-stat-hp">
              住人の読み込みに失敗しました。
            </p>
          </div>
        )}

        {/* 住人ゼロ（同期前など） */}
        {members && members.length === 0 && !isMembersLoading && (
          <div
            className="flex flex-col items-center justify-center gap-space-4 rounded-card border border-line bg-card py-[64px] shadow-card"
            data-testid="village-members-empty"
          >
            <p className="text-md text-ink-soft">
              まだ住人がいません。データを同期すると協働メンバーが集まります。
            </p>
          </div>
        )}

        {/* 住人グリッド */}
        {members && members.length > 0 && !isMembersLoading && (
          <ul
            className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-space-4 p-0"
            data-testid="village-members-grid"
          >
            {members.map((member) => (
              <MemberCard key={member.login} member={member} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/**
 * 住人1人分のカード。
 * アバター・GitHub ユーザー名・「あなた」バッジを表示し、
 * カード全体を GitHub プロフィールへのリンクにする。
 */
function MemberCard({ member }: { member: VillageMember }) {
  return (
    <li className="list-none">
      <a
        href={`https://github.com/${member.login}`}
        target="_blank"
        rel="noopener noreferrer"
        data-testid={`village-member-${member.login}`}
        className="flex h-full flex-col items-center gap-space-3 rounded-card border border-line bg-card p-space-7 text-center shadow-card transition-shadow duration-fast hover:shadow-hover"
      >
        {/* アバター（丸）。画像が無い場合に備えて背景色を敷く */}
        <span className="h-[56px] w-[56px] flex-shrink-0 overflow-hidden rounded-full border border-line bg-line-soft">
          {member.avatarUrl ? (
            <img
              src={member.avatarUrl}
              alt={member.login}
              className="h-full w-full object-cover"
            />
          ) : null}
        </span>

        {/* GitHub ユーザー名 */}
        <span className="w-full truncate text-base font-bold text-ink">
          {member.login}
        </span>

        {/* 自分自身には「あなた」バッジを出す */}
        {member.isSelf ? (
          <span className="rounded-md border border-highlight-line bg-highlight-bg px-space-2 py-[2px] text-sm font-bold text-[#3f6fa0]">
            あなた
          </span>
        ) : (
          <span className="text-sm font-medium text-muted">collaborator</span>
        )}
      </a>
    </li>
  );
}

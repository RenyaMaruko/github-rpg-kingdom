import { useNavigate } from "@tanstack/react-router";

/**
 * 全画面で共有するサイドバーのナビゲーションコンポーネント。
 * 上部にロゴ、中央にナビリンク、下部にユーザー情報を表示する。
 * 特定のフィーチャーに依存しないよう components/ 配下に置き、
 * ダッシュボードと村の様子の両方から利用する。
 */

interface SidebarProps {
  user: {
    username: string;
    avatarUrl: string;
  } | null;
  characterLevel?: number;
  onLogout: () => void;
  /** 現在表示中の画面キー。一致するナビ項目をアクティブ表示にする。 */
  activeKey?: NavKey;
  /** ナビリンクをクリックしたときに呼ばれる（モバイルのドロワーを閉じる用途）。 */
  onNavigate?: () => void;
  /** モバイルのドロワー内で描画される場合は true（data-testid の重複を避けるため省く）。 */
  isDrawer?: boolean;
}

// ナビ項目のキー。アクティブ判定に使う
export type NavKey =
  | "home"
  | "char"
  | "village"
  | "quest"
  | "ach"
  | "rank"
  | "guild"
  | "settings";

// 遷移先を持つナビ項目の定義。実装済みの画面だけ to を設定し、
// 未実装の項目は soon（準備中）として非活性表示にする
interface NavItem {
  key: NavKey;
  label: string;
  path: string;
  /** 遷移先パス。未実装画面は undefined（準備中）。 */
  to?: "/dashboard" | "/village" | "/ranking";
  /** 未実装で準備中の項目（クリック不可・soon バッジ表示）。 */
  soon?: boolean;
}

// サイドバーのナビ項目定義（ラベル・アイコンの SVG パス・遷移先）
const NAV_ITEMS: NavItem[] = [
  {
    key: "home",
    label: "ダッシュボード",
    path: "M5 21V11l7-6 7 6v10h-5v-6H10v6H5z",
    to: "/dashboard",
  },
  {
    key: "char",
    label: "キャラクター",
    path: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
    soon: true,
  },
  {
    key: "village",
    label: "村の様子",
    path: "M4 21V9l8-5 8 5v12H4zM9 21v-6h6v6",
    to: "/village",
  },
  {
    key: "quest",
    label: "クエスト",
    path: "M6 3h9l3 3v15H6zM9 8h6M9 12h6M9 16h4",
    soon: true,
  },
  {
    key: "ach",
    label: "実績",
    path: "M12 2l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16l-5.3 2.6 1.1-6L3.4 8.4l6-.8z",
    soon: true,
  },
  {
    key: "rank",
    label: "ランキング",
    path: "M4 20V10M10 20V4M16 20v-8M22 20H2",
    to: "/ranking",
  },
  {
    key: "guild",
    label: "ギルド",
    path: "M12 3l8 3v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z",
    soon: true,
  },
  {
    key: "settings",
    label: "設定",
    path: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM19 12l2 1-2 4-2-1M5 12l-2 1 2 4 2-1M12 3v3M12 18v3",
    soon: true,
  },
];

// サイドバー本体。ユーザー情報やレベルを受け取り、デスクトップ・ドロワー両方で使い回す
export function Sidebar({
  user,
  characterLevel,
  onLogout,
  activeKey = "home",
  onNavigate,
  isDrawer,
}: SidebarProps) {
  const navigate = useNavigate();

  // ナビ項目クリック時の処理。遷移先があれば遷移し、ドロワーは閉じる
  const handleNavClick = (item: NavItem) => (e: React.MouseEvent) => {
    e.preventDefault();
    // 準備中の項目は何もしない（ドロワーも閉じない）
    if (item.soon) return;
    onNavigate?.();
    // 実装済みの画面だけ遷移する
    if (item.to) {
      navigate({ to: item.to });
    }
  };

  return (
    <aside className="sidebar">
      {/* ブランド（ロゴ + サービス名） */}
      <div className="sidebar-brand">
        <span className="w-[38px] h-[38px] rounded-[10px] bg-[linear-gradient(160deg,#3d4f60,#26323e)] grid place-items-center border border-[#4a5d6e] flex-shrink-0">
          <svg viewBox="0 0 24 24" fill="#e9d9a6" width="22" height="22">
            <path d="M5 21V9l7-5 7 5v12h-5v-6h-4v6H5z" />
            <path d="M12 2l1.2 2.2L12 5l-1.2-.8L12 2z" />
          </svg>
        </span>
        <b className="sidebar-brand-text text-white font-bold text-lg leading-[1.2] tracking-[0.2px]">
          GitHub
          <br />
          RPG Kingdom
        </b>
      </div>

      {/* ナビゲーション（NAV_ITEMS をリンクとして並べる） */}
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => {
          const isActive = item.key === activeKey;
          // 準備中の項目は非活性表示（半透明・クリック不可）にする
          const className = isActive
            ? "sidebar-link is-active"
            : item.soon
              ? "sidebar-link opacity-40 cursor-default"
              : "sidebar-link";
          return (
            <a
              key={item.key}
              href="#"
              onClick={handleNavClick(item)}
              className={className}
              title={item.soon ? `${item.label}（準備中）` : item.label}
              aria-disabled={item.soon ? true : undefined}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                width="18"
                height="18"
                className="flex-shrink-0"
              >
                <path d={item.path} />
              </svg>
              <span className="sidebar-label">{item.label}</span>
              {/* 準備中バッジ */}
              {item.soon && (
                <span className="sidebar-label ml-auto text-[10px] font-bold uppercase tracking-[0.4px] text-[#8b97a3] bg-[#3a4753] rounded-[5px] px-[6px] py-[1px] leading-[1.4]">
                  soon
                </span>
              )}
            </a>
          );
        })}
      </nav>

      {/* スペーサー（ユーザー情報を下端に押しやる） */}
      <div className="sidebar-spacer" />

      {/* ユーザー情報（クリックでログアウト） */}
      {user && (
        <div className="sidebar-user" onClick={onLogout} title="Logout">
          <span className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 border-2 border-[#54667a]">
            <img
              src={user.avatarUrl}
              alt={user.username}
              data-testid={isDrawer ? undefined : "user-avatar"}
              className="w-full h-full"
            />
          </span>
          <div className="sidebar-user-meta">
            <div
              data-testid={isDrawer ? undefined : "user-username"}
              className="text-base text-sidebar-text-active font-bold leading-[1.2]"
            >
              {user.username}
            </div>
            <div className="text-sm text-[#8b97a3] font-num [font-feature-settings:'tnum']">
              Lv. {characterLevel ?? "?"}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

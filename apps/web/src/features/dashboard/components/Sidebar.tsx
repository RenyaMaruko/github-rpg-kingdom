/**
 * デザインモックに合わせたサイドバーのナビゲーションコンポーネント。
 * 上部にロゴ、中央にナビリンク、下部にユーザー情報を表示する。
 */

interface SidebarProps {
  user: {
    username: string;
    avatarUrl: string;
  } | null;
  characterLevel?: number;
  onLogout: () => void;
  /** ナビリンクをクリックしたときに呼ばれる（モバイルのドロワーを閉じる用途）。 */
  onNavigate?: () => void;
  /** モバイルのドロワー内で描画される場合は true（data-testid の重複を避けるため省く）。 */
  isDrawer?: boolean;
}

// サイドバーのナビ項目定義（ラベル・アイコンの SVG パス・選択状態）
const NAV_ITEMS = [
  {
    key: "home",
    label: "\u30C0\u30C3\u30B7\u30E5\u30DC\u30FC\u30C9",
    path: "M5 21V11l7-6 7 6v10h-5v-6H10v6H5z",
    active: true,
  },
  {
    key: "char",
    label: "\u30AD\u30E3\u30E9\u30AF\u30BF\u30FC",
    path: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
    active: false,
  },
  {
    key: "village",
    label: "\u6751\u306E\u69D8\u5B50",
    path: "M4 21V9l8-5 8 5v12H4zM9 21v-6h6v6",
    active: false,
  },
  {
    key: "quest",
    label: "\u30AF\u30A8\u30B9\u30C8",
    path: "M6 3h9l3 3v15H6zM9 8h6M9 12h6M9 16h4",
    active: false,
  },
  {
    key: "ach",
    label: "\u5B9F\u7E3E",
    path: "M12 2l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16l-5.3 2.6 1.1-6L3.4 8.4l6-.8z",
    active: false,
  },
  {
    key: "rank",
    label: "\u30E9\u30F3\u30AD\u30F3\u30B0",
    path: "M4 20V10M10 20V4M16 20v-8M22 20H2",
    active: false,
  },
  {
    key: "guild",
    label: "\u30AE\u30EB\u30C9",
    path: "M12 3l8 3v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z",
    active: false,
  },
  {
    key: "settings",
    label: "\u8A2D\u5B9A",
    path: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM19 12l2 1-2 4-2-1M5 12l-2 1 2 4 2-1M12 3v3M12 18v3",
    active: false,
  },
];

// サイドバー本体。ユーザー情報やレベルを受け取り、デスクトップ・ドロワー両方で使い回す
export function Sidebar({ user, characterLevel, onLogout, onNavigate, isDrawer }: SidebarProps) {
  return (
    <aside className="sidebar">
      {/* ブランド（ロゴ + サービス名） */}
      <div className="sidebar-brand">
        <span
          style={{
            width: "38px",
            height: "38px",
            borderRadius: "10px",
            background: "linear-gradient(160deg, #3d4f60, #26323e)",
            display: "grid",
            placeItems: "center",
            border: "1px solid #4a5d6e",
            flexShrink: 0,
          }}
        >
          <svg viewBox="0 0 24 24" fill="#e9d9a6" width="22" height="22">
            <path d="M5 21V9l7-5 7 5v12h-5v-6h-4v6H5z" />
            <path d="M12 2l1.2 2.2L12 5l-1.2-.8L12 2z" />
          </svg>
        </span>
        <b
          className="sidebar-brand-text"
          style={{
            color: "#fff",
            fontWeight: 700,
            fontSize: "15px",
            lineHeight: 1.2,
            letterSpacing: "0.2px",
          }}
        >
          GitHub
          <br />
          RPG Kingdom
        </b>
      </div>

      {/* ナビゲーション（NAV_ITEMS をリンクとして並べる） */}
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <a
            key={item.key}
            href="#"
            onClick={(e) => {
              e.preventDefault();
              onNavigate?.();
            }}
            className={item.active ? "sidebar-link is-active" : "sidebar-link"}
            title={item.label}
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
              style={{ flexShrink: 0 }}
            >
              <path d={item.path} />
            </svg>
            <span className="sidebar-label">{item.label}</span>
          </a>
        ))}
      </nav>

      {/* スペーサー（ユーザー情報を下端に押しやる） */}
      <div className="sidebar-spacer" />

      {/* ユーザー情報（クリックでログアウト） */}
      {user && (
        <div className="sidebar-user" onClick={onLogout} title="Logout">
          <span
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              overflow: "hidden",
              flexShrink: 0,
              border: "2px solid #54667a",
            }}
          >
            <img
              src={user.avatarUrl}
              alt={user.username}
              data-testid={isDrawer ? undefined : "user-avatar"}
              style={{ width: "100%", height: "100%" }}
            />
          </span>
          <div className="sidebar-user-meta">
            <div
              data-testid={isDrawer ? undefined : "user-username"}
              style={{
                fontSize: "13px",
                color: "#e6edf3",
                fontWeight: 700,
                lineHeight: 1.2,
              }}
            >
              {user.username}
            </div>
            <div
              style={{
                fontSize: "11px",
                color: "#8b97a3",
                fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
                fontFeatureSettings: '"tnum"',
              }}
            >
              Lv. {characterLevel ?? "?"}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

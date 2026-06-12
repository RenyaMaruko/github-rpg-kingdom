/**
 * Mobile header bar shown at <=1024px.
 * Hamburger button (opens the drawer) + compact brand logo.
 * Colors follow Sidebar tokens (/docs/design-tokens.md: Sidebar Colors).
 */

interface MobileHeaderProps {
  onMenuClick: () => void;
}

export function MobileHeader({ onMenuClick }: MobileHeaderProps) {
  return (
    <header className="mobile-header">
      <button
        type="button"
        className="hamburger-button"
        data-testid="hamburger-button"
        aria-label={"メニューを開く"}
        onClick={onMenuClick}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          width="22"
          height="22"
          aria-hidden="true"
        >
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Compact brand: same logo motif as the sidebar */}
      <span className="mobile-header-logo" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="#e9d9a6" width="18" height="18">
          <path d="M5 21V9l7-5 7 5v12h-5v-6h-4v6H5z" />
          <path d="M12 2l1.2 2.2L12 5l-1.2-.8L12 2z" />
        </svg>
      </span>
      <b className="mobile-header-title">GitHub RPG Kingdom</b>
    </header>
  );
}

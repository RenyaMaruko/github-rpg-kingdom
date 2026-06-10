import type { Character, Village } from "@github-rpg/shared";
import { useShareText } from "../hooks/useShareText";

interface ShareButtonProps {
  character: Character | null;
  village: Village | null;
}

/**
 * Share button that opens X (Twitter) share dialog in a new tab.
 */
export function ShareButton({ character, village }: ShareButtonProps) {
  const { openShare } = useShareText({ character, village });

  return (
    <button
      onClick={openShare}
      data-testid="share-button"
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
        (e.target as HTMLButtonElement).style.backgroundColor = "#f1e8d2";
      }}
      onMouseLeave={(e) => {
        (e.target as HTMLButtonElement).style.backgroundColor = "#f7f1e3";
      }}
    >
      {/* X (Twitter) icon - simple representation */}
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
      Share
    </button>
  );
}

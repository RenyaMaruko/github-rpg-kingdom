/**
 * Quick action cards component.
 * Shows two action cards with placeholder banner images.
 * MVP: links only, no actual functionality behind them.
 */

export function QuickActions() {
  return (
    <div
      data-testid="quick-actions"
      style={{
        backgroundColor: "#ffffff",
        border: "1px solid #e9ebee",
        borderRadius: "14px",
        padding: "18px",
        boxShadow:
          "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
      }}
    >
      <div
        style={{
          fontSize: "13px",
          fontWeight: 700,
          color: "#4a5663",
          letterSpacing: "0.3px",
          marginBottom: "12px",
        }}
      >
        {"\u30AF\u30A4\u30C3\u30AF\u30A2\u30AF\u30B7\u30E7\u30F3"}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        {/* Quest card */}
        <div
          className="quick-banner"
          style={{
            position: "relative",
            borderRadius: "11px",
            overflow: "hidden",
            height: "100px",
            border: "1px solid #e9ebee",
            cursor: "pointer",
            display: "flex",
            alignItems: "flex-end",
          }}
          onClick={() => {}}
        >
          {/* Placeholder background */}
          <span
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: "#eef0f2",
              backgroundImage:
                "repeating-linear-gradient(45deg, #e6e9ec 0 7px, #eef1f4 7px 14px)",
              display: "grid",
              placeItems: "center",
              color: "#a7afb8",
              fontFamily: "'Outfit', monospace",
              fontSize: "9.5px",
              fontWeight: 600,
              letterSpacing: "0.4px",
            }}
          >
            quest banner art
          </span>
          {/* Gradient overlay */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(to top, rgba(20,30,25,.55), rgba(20,30,25,0) 60%)",
              zIndex: 1,
            }}
          />
          {/* Label */}
          <span
            style={{
              position: "relative",
              zIndex: 2,
              color: "#fff",
              fontWeight: 700,
              fontSize: "14px",
              padding: "11px 14px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              textShadow: "0 1px 3px rgba(0,0,0,.5)",
            }}
          >
            {"\uD83D\uDCDC"} {"\u30AF\u30A8\u30B9\u30C8\u4E00\u89A7"}
          </span>
        </div>

        {/* Village card */}
        <div
          className="quick-banner"
          style={{
            position: "relative",
            borderRadius: "11px",
            overflow: "hidden",
            height: "100px",
            border: "1px solid #e9ebee",
            cursor: "pointer",
            display: "flex",
            alignItems: "flex-end",
          }}
          onClick={() => {}}
        >
          {/* Placeholder background (tinted green) */}
          <span
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: "#e9efe9",
              backgroundImage:
                "repeating-linear-gradient(45deg, #dfe9df 0 7px, #e9efe9 7px 14px)",
              display: "grid",
              placeItems: "center",
              color: "#90a193",
              fontFamily: "'Outfit', monospace",
              fontSize: "9.5px",
              fontWeight: 600,
              letterSpacing: "0.4px",
            }}
          >
            village banner art
          </span>
          {/* Gradient overlay */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(to top, rgba(20,30,25,.55), rgba(20,30,25,0) 60%)",
              zIndex: 1,
            }}
          />
          {/* Label */}
          <span
            style={{
              position: "relative",
              zIndex: 2,
              color: "#fff",
              fontWeight: 700,
              fontSize: "14px",
              padding: "11px 14px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              textShadow: "0 1px 3px rgba(0,0,0,.5)",
            }}
          >
            {"\uD83C\uDFE8"} {"\u6751\u306E\u69D8\u5B50\u3092\u898B\u308B"}
          </span>
        </div>
      </div>
    </div>
  );
}

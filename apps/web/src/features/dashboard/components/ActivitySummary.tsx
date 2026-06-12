import type { ActivitySummary as ActivitySummaryType } from "@github-rpg/shared";

/**
 * Activity summary component with 4-column grid.
 * Each card shows an icon, count, and EXP earned.
 * Matches the design mock's sum-grid layout.
 */

interface ActivitySummaryProps {
  summary: ActivitySummaryType;
}

export function ActivitySummary({ summary }: ActivitySummaryProps) {
  return (
    <div
      data-testid="activity-summary"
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
        活動サマリー
      </div>
      <div className="summary-grid">
        {/* Commits */}
        <SummaryCard
          label="Commits"
          value={summary.totalCommits}
          exp={summary.totalCommits * 10}
          iconBg="#4a8fd6"
          testId="summary-commits"
          icon={
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="#fff"
              strokeWidth="2"
              width="15"
              height="15"
            >
              <circle cx="12" cy="12" r="3.5" />
              <path d="M2 12h6.5M15.5 12H22" />
            </svg>
          }
        />

        {/* PR Merged */}
        <SummaryCard
          label={`PR\u30DE\u30FC\u30B8`}
          value={summary.totalPRsMerged}
          exp={summary.totalPRsMerged * 100}
          iconBg="#e2883a"
          testId="summary-prs-created"
          icon={
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="#fff"
              strokeWidth="2"
              width="15"
              height="15"
            >
              <circle cx="6" cy="6" r="2.5" />
              <circle cx="6" cy="18" r="2.5" />
              <circle cx="18" cy="16" r="2.5" />
              <path d="M6 8.5v7M6 11a8 8 0 0 0 8 5" />
            </svg>
          }
        />

        {/* Issues Resolved */}
        <SummaryCard
          label={`Issues\u89E3\u6C7A`}
          value={summary.totalIssues}
          exp={summary.totalIssues * 30}
          iconBg="#c9a23f"
          testId="summary-issues"
          icon={
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="#fff"
              strokeWidth="2"
              width="15"
              height="15"
            >
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="3.5" />
            </svg>
          }
        />

        {/* Reviews */}
        <SummaryCard
          label="Reviews"
          value={summary.totalReviews}
          exp={summary.totalReviews * 20}
          iconBg="#7d8a97"
          testId="summary-reviews"
          icon={
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
              width="15"
              height="15"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          }
        />
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  exp,
  iconBg,
  testId,
  icon,
}: {
  label: string;
  value: number;
  exp: number;
  iconBg: string;
  testId: string;
  icon: React.ReactNode;
}) {
  return (
    <div
      data-testid={testId}
      style={{
        border: "1px solid #e9ebee",
        borderRadius: "11px",
        padding: "12px 13px",
      }}
    >
      {/* Header row: label + icon */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          color: "#919ba6",
          fontSize: "11.5px",
          fontWeight: 500,
        }}
      >
        <span>{label}</span>
        <span
          style={{
            width: "26px",
            height: "26px",
            borderRadius: "8px",
            backgroundColor: iconBg,
            display: "grid",
            placeItems: "center",
          }}
        >
          {icon}
        </span>
      </div>

      {/* Value */}
      <div
        style={{
          fontSize: "26px",
          fontWeight: 900,
          margin: "8px 0 6px",
          letterSpacing: "0.3px",
          fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
          fontFeatureSettings: '"tnum"',
          color: "#2c3744",
        }}
      >
        {value.toLocaleString()}
      </div>

      {/* EXP */}
      <div
        style={{
          fontSize: "12px",
          fontWeight: 700,
          color: "#3a9d52",
          fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
          fontFeatureSettings: '"tnum"',
        }}
      >
        +{exp.toLocaleString()} EXP
      </div>
    </div>
  );
}

import type { ActivitySummary as ActivitySummaryType } from "@github-rpg/shared";

/**
 * 活動サマリーを4カラムのグリッドで表示するコンポーネント。
 * Commits / PRマージ / Issues解決 / Reviews の4種類を、それぞれ
 * アイコン・累計件数・獲得EXPのカードとして並べる。
 * EXP はアクション種別ごとの重み（コミット10 / PRマージ100 / Issue30 / レビュー20）で算出する。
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
        {/* コミット数（1件あたり +10 EXP） */}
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

        {/* PR\u30DE\u30FC\u30B8\u6570\uFF081\u4EF6\u3042\u305F\u308A +100 EXP\uFF09 */}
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

        {/* Issue\u89E3\u6C7A\u6570\uFF081\u4EF6\u3042\u305F\u308A +30 EXP\uFF09 */}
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

        {/* レビュー数（1件あたり +20 EXP） */}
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

/**
 * 活動サマリーの1カラム分のカード。
 * 上部にラベルとアイコン、中央に件数、下部に獲得EXPを縦に並べて表示する。
 */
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
      {/* ヘッダー行: ラベルとアイコンを左右に配置 */}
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

      {/* 件数（Outfit フォントで等幅数字表示） */}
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

      {/* 獲得EXP（緑色で強調） */}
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

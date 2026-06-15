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
      className="bg-card border border-line rounded-card p-space-7 shadow-card"
    >
      <div className="text-base font-bold text-ink-soft tracking-[0.3px] mb-space-4">
        活動サマリー
      </div>
      <div className="summary-grid">
        {/* コミット数（1件あたり +10 EXP） */}
        <SummaryCard
          label="Commits"
          value={summary.totalCommits}
          exp={summary.totalCommits * 10}
          iconBgClass="bg-activity-commit"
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
          iconBgClass="bg-activity-pr"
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
          iconBgClass="bg-activity-issue"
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
          iconBgClass="bg-activity-review"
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
  iconBgClass,
  testId,
  icon,
}: {
  label: string;
  value: number;
  exp: number;
  iconBgClass: string;
  testId: string;
  icon: React.ReactNode;
}) {
  return (
    <div
      data-testid={testId}
      className="border border-line rounded-lg py-space-4 px-[13px]"
    >
      {/* ヘッダー行: ラベルとアイコンを左右に配置 */}
      <div className="flex items-center justify-between text-muted text-[11.5px] font-medium">
        <span>{label}</span>
        <span
          className={`w-[26px] h-[26px] rounded-[8px] grid place-items-center ${iconBgClass}`}
        >
          {icon}
        </span>
      </div>

      {/* 件数（Outfit フォントで等幅数字表示） */}
      <div className="text-3xl font-black mt-2 mx-0 mb-[6px] tracking-[0.3px] font-num [font-feature-settings:'tnum'] text-ink">
        {value.toLocaleString()}
      </div>

      {/* 獲得EXP（緑色で強調） */}
      <div className="text-[12px] font-bold text-green font-num [font-feature-settings:'tnum']">
        +{exp.toLocaleString()} EXP
      </div>
    </div>
  );
}

import type { RecentActivity } from "../api/activities.api";
import { EXP_TABLE } from "@github-rpg/shared";

/**
 * 最近の活動一覧コンポーネント。
 * 直近の活動を、内容の説明・獲得 EXP・経過時間とあわせて表示する。
 */

interface RecentActivitiesProps {
  activities: RecentActivity[];
}

/**
 * アクション種別を人間が読みやすい説明文に整形する。
 */
function formatActivity(activity: RecentActivity): string {
  const repo = activity.repository_name;
  switch (activity.action_type) {
    case "commit":
      return `${activity.count} commits in ${repo}`;
    case "pr_created":
      return `PR created in ${repo}`;
    case "pr_merged":
      return `PR merged in ${repo}`;
    case "review":
      return `Review in ${repo}`;
    case "issue":
      return `Issue in ${repo}`;
    default:
      return `${activity.action_type} in ${repo}`;
  }
}

/**
 * 1\u4EF6\u306E\u6D3B\u52D5\u3067\u7372\u5F97\u3057\u305F EXP \u3092\u8A08\u7B97\u3059\u308B\u3002
 * \u30A2\u30AF\u30B7\u30E7\u30F3\u7A2E\u5225\u3054\u3068\u306E\u5358\u4FA1\uFF08EXP_TABLE\uFF09\u306B\u4EF6\u6570\u3092\u639B\u3051\u308B\u3002\u672A\u5B9A\u7FA9\u306E\u7A2E\u5225\u306F10\u3067\u6271\u3046\u3002
 */
function calculateExp(activity: RecentActivity): number {
  const expPerUnit =
    EXP_TABLE[activity.action_type as keyof typeof EXP_TABLE] ?? 10;
  return expPerUnit * activity.count;
}

/**
 * \u65E5\u4ED8\u6587\u5B57\u5217\u3092\u300C2\u65E5\u524D\u300D\u306E\u3088\u3046\u306A\u76F8\u5BFE\u8868\u8A18\u306B\u6574\u5F62\u3059\u308B\u3002
 */
function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  // \u7D4C\u904E\u30DF\u30EA\u79D2\u304B\u3089\u7D4C\u904E\u65E5\u6570\u3092\u6C42\u3081\u308B
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  // \u7D4C\u904E\u65E5\u6570\u306B\u5FDC\u3058\u3066 today / N\u65E5\u524D / N\u9031\u524D / N\u30F6\u6708\u524D / N\u5E74\u524D \u306B\u632F\u308A\u5206\u3051\u308B
  if (diffDays === 0) return "\u4ECA\u65E5";
  if (diffDays === 1) return "1\u65E5\u524D";
  if (diffDays < 7) return `${diffDays}\u65E5\u524D`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}\u9031\u524D`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}\u30F6\u6708\u524D`;
  return `${Math.floor(diffDays / 365)}\u5E74\u524D`;
}

export function RecentActivities({ activities }: RecentActivitiesProps) {
  return (
    <div
      data-testid="recent-activities"
      style={{
        backgroundColor: "#ffffff",
        border: "1px solid #e9ebee",
        borderRadius: "14px",
        padding: "18px",
        boxShadow:
          "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
        minWidth: 0,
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
        {"\u6700\u8FD1\u306E\u6D3B\u52D5"}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
        }}
      >
        {activities.length === 0 && (
          <div
            style={{
              color: "#919ba6",
              fontSize: "13px",
              padding: "9px 0",
            }}
          >
            {"\u6D3B\u52D5\u30C7\u30FC\u30BF\u304C\u3042\u308A\u307E\u305B\u3093"}
          </div>
        )}
        {activities.map((activity, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "11px",
              padding: "9px 0",
              borderBottom:
                i < activities.length - 1
                  ? "1px dashed #e9ebee"
                  : "none",
              fontSize: "13px",
            }}
          >
            {/* 先頭のドット印 */}
            <span
              style={{
                width: "15px",
                height: "15px",
                flexShrink: 0,
                color: "#3a9d52",
                fontSize: "15px",
                lineHeight: 1,
                textAlign: "center",
              }}
            >
              {"\u25CF"}
            </span>

            {/* 活動内容のテキスト */}
            <span
              style={{
                color: "#4a5663",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                flex: 1,
                minWidth: 0,
              }}
            >
              {formatActivity(activity)}
            </span>

            {/* 獲得 EXP */}
            <span
              style={{
                marginLeft: "auto",
                color: "#3a9d52",
                fontWeight: 700,
                fontSize: "12px",
                whiteSpace: "nowrap",
                fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
                fontFeatureSettings: '"tnum"',
              }}
            >
              +{calculateExp(activity)} EXP
            </span>

            {/* 経過時間 */}
            <span
              style={{
                color: "#919ba6",
                fontSize: "11px",
                width: "52px",
                textAlign: "right",
                whiteSpace: "nowrap",
              }}
            >
              {formatRelativeTime(activity.activity_date)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

import type { RecentActivity } from "../api/activities.api";
import { EXP_TABLE } from "@github-rpg/shared";

/**
 * Recent activities list component.
 * Displays the latest activities with action description, EXP earned, and time.
 */

interface RecentActivitiesProps {
  activities: RecentActivity[];
}

/**
 * Format an action type into a human-readable description.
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
 * Calculate EXP earned for an activity.
 */
function calculateExp(activity: RecentActivity): number {
  const expPerUnit =
    EXP_TABLE[activity.action_type as keyof typeof EXP_TABLE] ?? 10;
  return expPerUnit * activity.count;
}

/**
 * Format a date string into a relative time (e.g., "2 days ago").
 */
function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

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
            {/* Dot */}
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

            {/* Text */}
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

            {/* EXP */}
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

            {/* Time ago */}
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

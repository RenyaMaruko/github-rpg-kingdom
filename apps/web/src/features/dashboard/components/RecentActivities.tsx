import { useState } from "react";
import type { RecentActivity } from "../api/activities.api";

/**
 * 最近の活動一覧コンポーネント。
 * GitHub Events API 由来の直近イベントを、ドット印 + 説明文 + 獲得EXP + 相対時間で表示する。
 * 表示文（title）と EXP はバックエンドで算出済みなので、ここでは整形・表示に専念する。
 *
 * 初期表示は5件。「もっと見る」で DB にある全件（最大30件）を展開し、
 * 「閉じる」で再び5件に戻す。追加の API 通信は行わない。
 */

interface RecentActivitiesProps {
  activities: RecentActivity[];
}

// 折りたたみ時に表示する件数
const COLLAPSED_COUNT = 5;

/**
 * ISO 日時文字列を「2日前」のような相対表記に整形する。
 */
function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  // 経過ミリ秒から経過日数を求める
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  // 経過日数に応じて today / N日前 / N週前 / Nヶ月前 / N年前 に振り分ける
  if (diffDays <= 0) return "今日";
  if (diffDays === 1) return "1日前";
  if (diffDays < 7) return `${diffDays}日前`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}週前`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}ヶ月前`;
  return `${Math.floor(diffDays / 365)}年前`;
}

export function RecentActivities({ activities }: RecentActivitiesProps) {
  // 展開状態（false=5件、true=全件）
  const [expanded, setExpanded] = useState(false);

  // 表示する活動。折りたたみ時は先頭5件のみ
  const visibleActivities = expanded
    ? activities
    : activities.slice(0, COLLAPSED_COUNT);

  // 5件を超える分があるときだけ「もっと見る」ボタンを出す
  const hasMore = activities.length > COLLAPSED_COUNT;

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
      {/* カードタイトル */}
      <div
        style={{
          fontSize: "13px",
          fontWeight: 700,
          color: "#4a5663",
          letterSpacing: "0.3px",
          marginBottom: "12px",
        }}
      >
        最近の活動
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        {/* 活動が無い場合の空表示 */}
        {activities.length === 0 && (
          <div
            style={{
              color: "#919ba6",
              fontSize: "13px",
              padding: "9px 0",
            }}
          >
            活動データがありません
          </div>
        )}

        {/* 各活動行 */}
        {visibleActivities.map((activity, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "11px",
              padding: "9px 0",
              borderBottom:
                i < visibleActivities.length - 1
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
              ●
            </span>

            {/* 活動内容のテキスト（バックエンドで整形済みの title） */}
            <span
              style={{
                color: "#4a5663",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                flex: 1,
                minWidth: 0,
              }}
              title={activity.title}
            >
              {activity.title}
            </span>

            {/* 獲得EXP（0 のイベントは表示しない） */}
            {activity.exp > 0 && (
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
                +{activity.exp} EXP
              </span>
            )}

            {/* 経過時間 */}
            <span
              style={{
                color: "#919ba6",
                fontSize: "11px",
                width: "52px",
                textAlign: "right",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {formatRelativeTime(activity.occurred_at)}
            </span>
          </div>
        ))}
      </div>

      {/* もっと見る / 閉じる（5件を超える場合のみ表示） */}
      {hasMore && (
        <button
          type="button"
          data-testid="recent-toggle"
          onClick={() => setExpanded((v) => !v)}
          style={{
            marginTop: "12px",
            width: "100%",
            border: "1px solid #e3d3a8",
            backgroundColor: "#ffffff",
            color: "#8a7338",
            fontSize: "12px",
            fontWeight: 700,
            padding: "9px",
            borderRadius: "9px",
            cursor: "pointer",
            fontFamily: "'Noto Sans JP', system-ui, sans-serif",
            transition: "background-color 0.15s ease",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.backgroundColor =
              "#f7f1e3";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.backgroundColor =
              "#ffffff";
          }}
        >
          {expanded ? "閉じる" : `もっと見る（${activities.length}件）`}
        </button>
      )}
    </div>
  );
}

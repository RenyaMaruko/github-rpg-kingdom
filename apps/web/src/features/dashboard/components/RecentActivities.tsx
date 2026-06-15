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
      className="bg-card border border-line rounded-card p-space-7 shadow-card min-w-0"
    >
      {/* カードタイトル */}
      <div className="text-base font-bold text-ink-soft tracking-[0.3px] mb-space-4">
        最近の活動
      </div>

      <div className="flex flex-col">
        {/* 活動が無い場合の空表示 */}
        {activities.length === 0 && (
          <div className="text-muted text-base py-space-3">
            活動データがありません
          </div>
        )}

        {/* 各活動行 */}
        {visibleActivities.map((activity, i) => (
          <div
            key={i}
            className={`flex items-center gap-[11px] py-space-3 text-base ${
              i < visibleActivities.length - 1
                ? "border-b border-dashed border-line"
                : ""
            }`}
          >
            {/* 先頭のドット印 */}
            <span className="w-[15px] h-[15px] flex-shrink-0 text-green text-[15px] leading-none text-center">
              ●
            </span>

            {/* 活動内容のテキスト（バックエンドで整形済みの title） */}
            <span
              className="text-ink-soft overflow-hidden text-ellipsis whitespace-nowrap flex-1 min-w-0"
              title={activity.title}
            >
              {activity.title}
            </span>

            {/* 獲得EXP（0 のイベントは表示しない） */}
            {activity.exp > 0 && (
              <span className="ml-auto text-green font-bold text-[12px] whitespace-nowrap font-num [font-feature-settings:'tnum']">
                +{activity.exp} EXP
              </span>
            )}

            {/* 経過時間 */}
            <span className="text-muted text-sm w-[52px] text-right whitespace-nowrap flex-shrink-0">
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
          className="mt-space-4 w-full border border-cream-line bg-card text-[#8a7338] text-[12px] font-bold p-space-3 rounded-md cursor-pointer font-sans transition-colors duration-fast hover:bg-cream-soft"
        >
          {expanded ? "閉じる" : `もっと見る（${activities.length}件）`}
        </button>
      )}
    </div>
  );
}

import type { ContributionDay } from "../api/activities.api";

/**
 * 貢献グラフ（GitHub の草）を「1年分フル表示＋年切替」で描画するための純粋関数群。
 * グリッド構築・月ラベル算出・件数→色レベル判定をここに集約し、単体テスト可能にしている。
 */

/**
 * 貢献件数から色のレベル（0〜4）を判定する。
 * レベル0は活動なし、レベル4が最大の活動量。
 */
export function getLevel(count: number): number {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  return 4;
}

// グリッドの1セル（1日分）。週内位置（曜日）はグリッド配置で決まる。
export interface GridCell {
  date: string; // YYYY-MM-DD
  count: number;
  inYear: boolean; // 対象年の日かどうか（前後の埋めセルは false）
  isFuture: boolean; // 今日より後の日かどうか
}

// グリッド上部に出す月ラベル（その月が始まる列に配置）。
export interface MonthLabel {
  label: string; // "1月" 〜 "12月"
  weekIndex: number; // 0始まりの列インデックス
}

// 月ラベルの表示名（1月〜12月）。
const MONTH_NAMES = [
  "1月", "2月", "3月", "4月", "5月", "6月",
  "7月", "8月", "9月", "10月", "11月", "12月",
];

/**
 * UTC ベースで日付を1日進めた新しい Date を返す。
 * グリッドは UTC の日付文字列（YYYY-MM-DD）で一貫させるため、タイムゾーンの影響を避ける。
 */
function addDaysUTC(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

/**
 * Date を UTC の YYYY-MM-DD 文字列に変換する。
 */
function toDateStr(date: Date): string {
  return date.toISOString().split("T")[0];
}

/**
 * 指定年（1月1日〜12月31日）を、GitHub と同じ「列=週・行=曜日（日〜土）」のグリッドに展開する。
 *
 * - グリッドの開始は「1月1日を含む週の日曜」、終了は「12月31日を含む週の土曜」
 *   （前後の年にはみ出すセルは inYear=false の埋めセルになる）
 * - 各日の件数は calendar（全年分の日次データ）から引く
 * - todayStr より後の日は isFuture=true（現在の年は今日以降が空セルになる）
 *
 * 純粋関数なので単体テスト可能。calendar は全年分でよく、対象年以外は無視される。
 */
export function buildYearGrid(
  year: number,
  calendar: ContributionDay[],
  todayStr: string
): GridCell[] {
  // 日付 -> 件数 のマップを作る（対象年以外も含むが、参照は対象年範囲のみ）
  const countMap = new Map<string, number>();
  for (const entry of calendar) {
    // 日付に時刻が付くケースも考慮して YYYY-MM-DD 部分だけをキーにする
    const dateKey = entry.date.split("T")[0];
    countMap.set(dateKey, entry.count);
  }

  // その年の1月1日と12月31日（UTC）
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const yearEnd = new Date(Date.UTC(year, 11, 31));

  // グリッド開始 = 1月1日を含む週の日曜（getUTCDay: 0=日）
  const gridStart = addDaysUTC(yearStart, -yearStart.getUTCDay());
  // グリッド終了 = 12月31日を含む週の土曜
  const gridEnd = addDaysUTC(yearEnd, 6 - yearEnd.getUTCDay());

  const cells: GridCell[] = [];
  let current = gridStart;

  // 開始日から終了日まで1日ずつ進めて全セルを埋める
  while (current <= gridEnd) {
    const dateStr = toDateStr(current);
    const inYear = current.getUTCFullYear() === year;
    const isFuture = dateStr > todayStr;
    cells.push({
      date: dateStr,
      // 対象年外・未来は活動0として扱う
      count: inYear && !isFuture ? countMap.get(dateStr) ?? 0 : 0,
      inYear,
      isFuture,
    });
    current = addDaysUTC(current, 1);
  }

  return cells;
}

/**
 * グリッドの列（週）ごとに、月が切り替わる列の上に出す月ラベルを求める。
 *
 * 各週の代表日として「その週内で対象年に属する最初の日」を見て月を判定する。
 * 月が前の週から変わったタイミングでラベルを追加する。週の先頭が前年/翌年の
 * 埋めセルでも、対象年の月が正しく取れるようにしている。
 */
export function getYearMonthLabels(cells: GridCell[]): MonthLabel[] {
  const labels: MonthLabel[] = [];
  let lastMonth = -1;

  // 7セル（1週）ごとに区切って走査する
  const weekCount = Math.ceil(cells.length / 7);
  for (let week = 0; week < weekCount; week++) {
    // その週で対象年に属する最初の日を代表日にする
    let repDate: string | null = null;
    for (let row = 0; row < 7; row++) {
      const cell = cells[week * 7 + row];
      if (cell && cell.inYear) {
        repDate = cell.date;
        break;
      }
    }
    if (!repDate) continue;

    // UTC 基準で月を取り出す
    const month = new Date(`${repDate}T00:00:00Z`).getUTCMonth();
    if (month !== lastMonth) {
      labels.push({ label: MONTH_NAMES[month], weekIndex: week });
      lastMonth = month;
    }
  }

  return labels;
}

/**
 * カレンダーの日付文字列から「今日」を UTC の YYYY-MM-DD で返すヘルパー。
 * グリッド構築の todayStr 引数に渡す用。
 */
export function todayDateStr(now: Date = new Date()): string {
  return now.toISOString().split("T")[0];
}

import { useMemo, useState } from "react";
import type { ContributionDay } from "../api/activities.api";
import {
  buildYearGrid,
  getLevel,
  getYearMonthLabels,
  todayDateStr,
} from "./contribution-graph.utils";

/**
 * 貢献グラフ（GitHub の草カレンダー風）コンポーネント。
 * GitHub と同様に「選んだ年の1月〜12月をフル表示」し、年セレクターで過去の年に切り替える。
 * 列=週・行=曜日のグリッドに、月ラベル・曜日ラベル・凡例・連続記録カウンターを添える。
 */

interface ContributionGraphProps {
  calendar: ContributionDay[]; // 全年分の日次データ
  streak: number;
  years: number[]; // 選択可能な年（新しい年が先頭）
}

/**
 * 貢献レベルごとの色（デザイントークンの Contribution Graph Colors に合わせている）。
 * レベル0は活動なし、レベル4が最大の活動量。
 */
const LEVEL_COLORS = [
  "#ebedf0", // レベル0
  "#c9e7cc", // レベル1
  "#9bd3a0", // レベル2
  "#62b76e", // レベル3
  "#2f9244", // レベル4
];

export function ContributionGraph({
  calendar = [],
  streak,
  years = [],
}: ContributionGraphProps) {
  // 選択可能な年。空・未取得なら現在の年だけにフォールバックする
  const availableYears = useMemo(
    () => (years.length > 0 ? years : [new Date().getUTCFullYear()]),
    [years]
  );

  // 選択中の年。デフォルトは先頭（最新＝現在の年）
  const [selectedYear, setSelectedYear] = useState<number>(availableYears[0]);

  // 選択年が利用可能年に含まれない場合は先頭年に補正する
  const activeYear = availableYears.includes(selectedYear)
    ? selectedYear
    : availableYears[0];

  // グリッドセルと月ラベルを選択年に応じて組み立てる
  const cells = useMemo(
    () => buildYearGrid(activeYear, calendar, todayDateStr()),
    [activeYear, calendar]
  );
  const monthLabels = useMemo(() => getYearMonthLabels(cells), [cells]);

  // 列（週）数。グリッドのテンプレートと月ラベルの flex 計算に使う
  const weekCount = Math.ceil(cells.length / 7);

  // 選択年の合計貢献数（カードに表示する）
  const yearTotal = useMemo(
    () => cells.reduce((sum, c) => sum + c.count, 0),
    [cells]
  );

  return (
    <div
      data-testid="contribution-graph"
      className="bg-card border border-line rounded-card p-space-7 shadow-card"
    >
      {/* ヘッダー: タイトル・年の合計・連続記録 */}
      <div className="flex justify-between items-center mb-space-4 gap-[10px] flex-wrap">
        <span className="text-base font-bold text-ink-soft tracking-[0.3px] whitespace-nowrap">
          {"貢献グラフ"}
        </span>
        <span className="text-flame font-bold text-base flex items-center gap-[5px] whitespace-nowrap">
          {"🔥"} {"連続記録"}{" "}
          <span className="font-num [font-feature-settings:'tnum']">
            {streak}
          </span>{" "}
          {"日！"}
        </span>

        {/* 年セレクター（ドロップダウン）。年数が多くても場所を取らない */}
        <select
          data-testid="contribution-year-selector"
          value={activeYear}
          onChange={(e) => setSelectedYear(Number(e.target.value))}
          className="ml-auto font-num [font-feature-settings:'tnum'] text-[12px] font-bold text-ink-soft py-[5px] px-[10px] rounded-md border border-cream-line bg-cream-soft cursor-pointer"
        >
          {availableYears.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </div>

      {/* グラフ本体（1年フルの貢献グリッド） */}
      <div className="flex gap-space-5 items-start">
        {/* スクロール領域: 1年フルは横長になるので狭い画面では横スクロールする */}
        <div className="contrib-scroll contrib-year flex-1 min-w-0">
          <div className="contrib-year-inner">
            {/* 月ラベル */}
            <div className="flex text-xs text-muted ml-[30px] gap-0">
              {monthLabels.map((m, i) => (
                <span
                  key={`m-${i}`}
                  style={{
                    // 次のラベルまでの週数分の幅を占める（最後は残り全幅）
                    flex:
                      i < monthLabels.length - 1
                        ? `${
                            (monthLabels[i + 1]?.weekIndex ?? weekCount) -
                            m.weekIndex
                          }`
                        : `${weekCount - m.weekIndex}`,
                  }}
                >
                  {m.label}
                </span>
              ))}
            </div>

            {/* 曜日ラベル + セルグリッド */}
            <div className="flex gap-space-3 mt-[5px]">
              {/* 曜日ラベル（Mon / Wed / Fri） */}
              <div className="flex flex-col justify-between text-[10px] text-muted py-[13px]">
                <span>Mon</span>
                <span>Wed</span>
                <span>Fri</span>
              </div>

              {/* セルのグリッド（列=週・行=曜日） */}
              <div
                className="grid grid-flow-col grid-rows-[repeat(7,1fr)] gap-space-1 flex-1 min-w-0"
                // 列数は週数に応じて動的に変わるため、テンプレートのみインラインで指定する
                style={{
                  gridTemplateColumns: `repeat(${weekCount}, 1fr)`,
                }}
              >
                {cells.map((cell, i) => (
                  <i
                    key={i}
                    title={
                      cell.inYear
                        ? `${cell.date}: ${cell.count} contributions`
                        : undefined
                    }
                    className="block w-full aspect-square rounded-xs"
                    // セルの色は活動量レベルに応じて動的に決まるため背景のみインライン指定する
                    style={{
                      // 対象年外の埋めセルは透明にして年の枠を視覚的に保つ
                      background: cell.inYear
                        ? LEVEL_COLORS[getLevel(cell.count)]
                        : "transparent",
                    }}
                  />
                ))}
              </div>
            </div>

            {/* フッター: 年の合計と凡例（Less □□□□□ More） */}
            <div className="flex justify-between items-center mt-[10px] ml-[30px] text-xs text-muted gap-[10px] flex-wrap">
              <span>
                {activeYear}
                {"年の貢献"}{" "}
                <span className="font-num [font-feature-settings:'tnum'] font-bold text-ink-soft">
                  {yearTotal}
                </span>
              </span>
              <span className="flex items-center gap-[4px]">
                Less
                {LEVEL_COLORS.map((color, i) => (
                  <i
                    key={`legend-${i}`}
                    className="inline-block w-[10px] h-[10px] rounded-xs"
                    // 凡例の色はレベル定義（LEVEL_COLORS）から動的に取るため背景のみインライン指定する
                    style={{ background: color }}
                  />
                ))}
                More
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

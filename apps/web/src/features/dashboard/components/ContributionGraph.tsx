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
      style={{
        backgroundColor: "#ffffff",
        border: "1px solid #e9ebee",
        borderRadius: "14px",
        padding: "18px",
        boxShadow:
          "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
      }}
    >
      {/* ヘッダー: タイトル・年の合計・連続記録 */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "12px",
          gap: "10px",
          flexWrap: "wrap",
        }}
      >
        <span
          style={{
            fontSize: "13px",
            fontWeight: 700,
            color: "#4a5663",
            letterSpacing: "0.3px",
            whiteSpace: "nowrap",
          }}
        >
          {"貢献グラフ"}
        </span>
        <span
          style={{
            color: "#e2883a",
            fontWeight: 700,
            fontSize: "13px",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            whiteSpace: "nowrap",
          }}
        >
          {"🔥"} {"連続記録"}{" "}
          <span
            style={{
              fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
              fontFeatureSettings: '"tnum"',
            }}
          >
            {streak}
          </span>{" "}
          {"日！"}
        </span>

        {/* 年セレクター（ドロップダウン）。年数が多くても場所を取らない */}
        <select
          data-testid="contribution-year-selector"
          value={activeYear}
          onChange={(e) => setSelectedYear(Number(e.target.value))}
          style={{
            marginLeft: "auto",
            fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
            fontFeatureSettings: '"tnum"',
            fontSize: "12px",
            fontWeight: 700,
            color: "#4a5663",
            padding: "5px 10px",
            borderRadius: "9px",
            border: "1px solid #e3d3a8",
            background: "#f7f1e3",
            cursor: "pointer",
          }}
        >
          {availableYears.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </div>

      {/* グラフ本体（1年フルの貢献グリッド） */}
      <div
        style={{
          display: "flex",
          gap: "14px",
          alignItems: "flex-start",
        }}
      >
        {/* スクロール領域: 1年フルは横長になるので狭い画面では横スクロールする */}
        <div className="contrib-scroll contrib-year" style={{ flex: 1, minWidth: 0 }}>
          <div className="contrib-year-inner">
            {/* 月ラベル */}
            <div
              style={{
                display: "flex",
                fontSize: "10.5px",
                color: "#919ba6",
                marginLeft: "30px",
                gap: "0",
              }}
            >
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
            <div
              style={{
                display: "flex",
                gap: "9px",
                marginTop: "5px",
              }}
            >
              {/* 曜日ラベル（Mon / Wed / Fri） */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  fontSize: "10px",
                  color: "#919ba6",
                  padding: "13px 0",
                }}
              >
                <span>Mon</span>
                <span>Wed</span>
                <span>Fri</span>
              </div>

              {/* セルのグリッド（列=週・行=曜日） */}
              <div
                style={{
                  display: "grid",
                  gridAutoFlow: "column",
                  gridTemplateRows: "repeat(7, 1fr)",
                  gridTemplateColumns: `repeat(${weekCount}, 1fr)`,
                  gap: "3px",
                  flex: 1,
                  minWidth: 0,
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
                    style={{
                      width: "100%",
                      aspectRatio: "1",
                      borderRadius: "2.5px",
                      // 対象年外の埋めセルは透明にして年の枠を視覚的に保つ
                      background: cell.inYear
                        ? LEVEL_COLORS[getLevel(cell.count)]
                        : "transparent",
                      display: "block",
                    }}
                  />
                ))}
              </div>
            </div>

            {/* フッター: 年の合計と凡例（Less □□□□□ More） */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: "10px",
                marginLeft: "30px",
                fontSize: "10.5px",
                color: "#919ba6",
                gap: "10px",
                flexWrap: "wrap",
              }}
            >
              <span>
                {activeYear}
                {"年の貢献"}{" "}
                <span
                  style={{
                    fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
                    fontFeatureSettings: '"tnum"',
                    fontWeight: 700,
                    color: "#4a5663",
                  }}
                >
                  {yearTotal}
                </span>
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                Less
                {LEVEL_COLORS.map((color, i) => (
                  <i
                    key={`legend-${i}`}
                    style={{
                      width: "10px",
                      height: "10px",
                      borderRadius: "2.5px",
                      background: color,
                      display: "inline-block",
                    }}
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

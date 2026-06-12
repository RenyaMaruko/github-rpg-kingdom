import type { ContributionDay } from "../api/activities.api";

/**
 * 貢献グラフ（GitHub の草カレンダー風）コンポーネント。
 * 日ごとの活動量を色付きセルのグリッドで表示し、
 * 月ラベル・曜日ラベル・連続記録カウンターを添える。
 */

interface ContributionGraphProps {
  calendar: ContributionDay[];
  streak: number;
}

/**
 * 貢献レベルごとの色（デザイントークンに合わせている）。
 * レベル0は活動なし、レベル4が最大の活動量。
 */
const LEVEL_COLORS = [
  "#ebedf0", // レベル0
  "#c9e7cc", // レベル1
  "#9bd3a0", // レベル2
  "#62b76e", // レベル3
  "#2f9244", // レベル4
];

/**
 * 貢献件数から色のレベル（0〜4）を判定する。
 */
function getLevel(count: number): number {
  if (count === 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  return 4;
}

/**
 * グリッドを埋めるため、26週分の日次データを組み立てる。
 * 各セルが1日に対応し、グリッドは列優先（1列7行）で並ぶ。
 */
function buildGridData(calendar: ContributionDay[]): Array<{ date: string; count: number }> {
  const WEEKS = 26;
  const TOTAL_DAYS = WEEKS * 7;

  // カレンダーデータから「日付 -> 件数」のマップを作る
  const countMap = new Map<string, number>();
  for (const entry of calendar) {
    countMap.set(entry.date, entry.count);
  }

  // 終了日（今日）と開始日（26週前）を計算する
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // グリッド末尾を今週の週末（土曜）にそろえる。
  // グリッドは 列=週、行=曜日（0=日, 6=土）で流れる
  const endDayOfWeek = today.getDay(); // 0=日曜
  const endDate = new Date(today);
  endDate.setDate(endDate.getDate() + (6 - endDayOfWeek)); // 土曜まで進める

  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - TOTAL_DAYS + 1);

  const cells: Array<{ date: string; count: number }> = [];
  const current = new Date(startDate);

  // 開始日から1日ずつ進めて全セルを埋める
  for (let i = 0; i < TOTAL_DAYS; i++) {
    const dateStr = current.toISOString().split("T")[0];
    const isFuture = current > today;
    cells.push({
      // 未来の日付は活動0として扱う
      date: dateStr,
      count: isFuture ? 0 : (countMap.get(dateStr) || 0),
    });
    current.setDate(current.getDate() + 1);
  }

  return cells;
}

/**
 * グリッド上部に表示する月ラベルを求める。
 * 月が切り替わる週ごとに { label, weekIndex } を返す。
 */
function getMonthLabels(cells: Array<{ date: string; count: number }>): Array<{ label: string; weekIndex: number }> {
  const MONTH_NAMES = [
    "1\u6708", "2\u6708", "3\u6708", "4\u6708", "5\u6708", "6\u6708",
    "7\u6708", "8\u6708", "9\u6708", "10\u6708", "11\u6708", "12\u6708",
  ];

  const labels: Array<{ label: string; weekIndex: number }> = [];
  let lastMonth = -1;

  // 週単位（7セルごと）に走査し、月が変わったところでラベルを追加する
  for (let i = 0; i < cells.length; i += 7) {
    // その週の先頭日
    const dateStr = cells[i].date;
    const month = new Date(dateStr).getMonth();

    if (month !== lastMonth) {
      labels.push({
        label: MONTH_NAMES[month],
        weekIndex: i / 7,
      });
      lastMonth = month;
    }
  }

  return labels;
}

export function ContributionGraph({ calendar, streak }: ContributionGraphProps) {
  // グリッド用の日次セルと月ラベルを事前に組み立てる
  const cells = buildGridData(calendar);
  const monthLabels = getMonthLabels(cells);
  const WEEKS = 26;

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
      {/* ヘッダー: タイトルと連続記録の表示 */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "12px",
          gap: "10px",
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
          {"\u8CA2\u732E\u30B0\u30E9\u30D5"}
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
          {"\uD83D\uDD25"} {"\u9023\u7D9A\u8A18\u9332"}{" "}
          <span
            style={{
              fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
              fontFeatureSettings: '"tnum"',
            }}
          >
            {streak}
          </span>{" "}
          {"\u65E5\uFF01"}
        </span>
      </div>

      {/* スクロール領域: 狭い画面でも26週グリッドを崩さず読めるようにする */}
      <div className="contrib-scroll">
        <div className="contrib-inner">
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
                  flex: i < monthLabels.length - 1
                    ? `${(monthLabels[i + 1]?.weekIndex ?? WEEKS) - m.weekIndex}`
                    : "1",
                }}
              >
                {m.label}
              </span>
            ))}
          </div>

          {/* グラフ本体（曜日ラベル + セルグリッド） */}
          <div
            style={{
              display: "flex",
              gap: "9px",
              marginTop: "5px",
            }}
          >
            {/* 曜日ラベル */}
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

            {/* セルのグリッド（1マス=1日） */}
            <div
              style={{
                display: "grid",
                gridAutoFlow: "column",
                gridTemplateRows: "repeat(7, 1fr)",
                gridAutoColumns: "1fr",
                gap: "3px",
                flex: 1,
                minWidth: 0,
              }}
            >
              {cells.map((cell, i) => (
                <i
                  key={i}
                  title={`${cell.date}: ${cell.count} contributions`}
                  style={{
                    width: "100%",
                    aspectRatio: "1",
                    borderRadius: "2.5px",
                    background: LEVEL_COLORS[getLevel(cell.count)],
                    display: "block",
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import type { ContributionDay } from "../api/activities.api";

/**
 * Contribution graph component (GitHub-style grass calendar).
 * Displays a grid of colored cells representing daily activity,
 * with month labels, day-of-week labels, and streak counter.
 */

interface ContributionGraphProps {
  calendar: ContributionDay[];
  streak: number;
}

/**
 * Contribution level colors matching design tokens.
 * Level 0: no activity, Level 4: maximum activity.
 */
const LEVEL_COLORS = [
  "#ebedf0", // Level 0
  "#c9e7cc", // Level 1
  "#9bd3a0", // Level 2
  "#62b76e", // Level 3
  "#2f9244", // Level 4
];

/**
 * Determine the color level for a contribution count.
 */
function getLevel(count: number): number {
  if (count === 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  return 4;
}

/**
 * Build 26 weeks of daily data, padded to fill the grid.
 * Each cell represents one day. The grid flows column-first (7 rows per column).
 */
function buildGridData(calendar: ContributionDay[]): Array<{ date: string; count: number }> {
  const WEEKS = 26;
  const TOTAL_DAYS = WEEKS * 7;

  // Build a map of date -> count from calendar data
  const countMap = new Map<string, number>();
  for (const entry of calendar) {
    countMap.set(entry.date, entry.count);
  }

  // Calculate the end date (today) and start date (26 weeks ago)
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // We need to align to the end of the current week (Saturday)
  // Grid flows: column = week, row = day of week (0=Sun, 6=Sat)
  const endDayOfWeek = today.getDay(); // 0=Sun
  const endDate = new Date(today);
  endDate.setDate(endDate.getDate() + (6 - endDayOfWeek)); // Go to Saturday

  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - TOTAL_DAYS + 1);

  const cells: Array<{ date: string; count: number }> = [];
  const current = new Date(startDate);

  for (let i = 0; i < TOTAL_DAYS; i++) {
    const dateStr = current.toISOString().split("T")[0];
    const isFuture = current > today;
    cells.push({
      date: dateStr,
      count: isFuture ? 0 : (countMap.get(dateStr) || 0),
    });
    current.setDate(current.getDate() + 1);
  }

  return cells;
}

/**
 * Get month labels for the grid.
 * Returns an array of { label, position } for each month boundary.
 */
function getMonthLabels(cells: Array<{ date: string; count: number }>): Array<{ label: string; weekIndex: number }> {
  const MONTH_NAMES = [
    "1\u6708", "2\u6708", "3\u6708", "4\u6708", "5\u6708", "6\u6708",
    "7\u6708", "8\u6708", "9\u6708", "10\u6708", "11\u6708", "12\u6708",
  ];

  const labels: Array<{ label: string; weekIndex: number }> = [];
  let lastMonth = -1;

  for (let i = 0; i < cells.length; i += 7) {
    // First day of this week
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
      {/* Header */}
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

      {/* Scrollable area: keeps the 26-week grid readable on narrow screens */}
      <div className="contrib-scroll">
        <div className="contrib-inner">
          {/* Month labels */}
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

          {/* Graph */}
          <div
            style={{
              display: "flex",
              gap: "9px",
              marginTop: "5px",
            }}
          >
            {/* Day labels */}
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

            {/* Cells grid */}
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

import { describe, it, expect } from "vitest";
import {
  getLevel,
  buildYearGrid,
  getYearMonthLabels,
} from "./contribution-graph.utils";
import type { ContributionDay } from "../api/activities.api";

describe("getLevel", () => {
  it("should return 0 for zero or negative counts", () => {
    expect(getLevel(0)).toBe(0);
    expect(getLevel(-5)).toBe(0);
  });

  it("should map counts to the expected levels", () => {
    expect(getLevel(1)).toBe(1);
    expect(getLevel(2)).toBe(1);
    expect(getLevel(3)).toBe(2);
    expect(getLevel(5)).toBe(2);
    expect(getLevel(6)).toBe(3);
    expect(getLevel(9)).toBe(3);
    expect(getLevel(10)).toBe(4);
    expect(getLevel(100)).toBe(4);
  });
});

describe("buildYearGrid", () => {
  // 過去の年は未来扱いにならないよう、十分に新しい todayStr を使う
  const FUTURE_TODAY = "2099-12-31";

  it("should start on a Sunday and end on a Saturday", () => {
    const cells = buildYearGrid(2023, [], FUTURE_TODAY);
    // 2023-01-01 は日曜なので先頭セルは 2023-01-01
    expect(cells[0].date).toBe("2023-01-01");
    // セル数は7の倍数（完全な週で構成される）
    expect(cells.length % 7).toBe(0);
    // 先頭は日曜・末尾は土曜（UTC 曜日）
    expect(new Date(`${cells[0].date}T00:00:00Z`).getUTCDay()).toBe(0);
    expect(
      new Date(`${cells[cells.length - 1].date}T00:00:00Z`).getUTCDay()
    ).toBe(6);
  });

  it("should cover the full year (Jan 1 to Dec 31)", () => {
    const cells = buildYearGrid(2023, [], FUTURE_TODAY);
    const inYear = cells.filter((c) => c.inYear);
    // 2023年は平年なので365日
    expect(inYear).toHaveLength(365);
    expect(inYear[0].date).toBe("2023-01-01");
    expect(inYear[inYear.length - 1].date).toBe("2023-12-31");
  });

  it("should cover 366 days in a leap year", () => {
    const cells = buildYearGrid(2024, [], FUTURE_TODAY);
    const inYear = cells.filter((c) => c.inYear);
    expect(inYear).toHaveLength(366);
  });

  it("should mark out-of-year fill cells as inYear=false with count 0", () => {
    // 2021-01-01 は金曜なので、グリッド先頭（日曜）は前年の埋めセルになる
    const cells = buildYearGrid(2021, [], FUTURE_TODAY);
    const fillCells = cells.filter((c) => !c.inYear);
    expect(fillCells.length).toBeGreaterThan(0);
    for (const cell of fillCells) {
      expect(cell.count).toBe(0);
    }
  });

  it("should fill counts from the calendar for the target year only", () => {
    const calendar: ContributionDay[] = [
      { date: "2023-03-15", count: 7 },
      { date: "2022-06-01", count: 99 }, // 別の年は無視される
    ];
    const cells = buildYearGrid(2023, calendar, FUTURE_TODAY);
    const target = cells.find((c) => c.date === "2023-03-15");
    expect(target?.count).toBe(7);
    // 2022 のデータは 2023 のグリッドには出ない
    const other = cells.find((c) => c.date === "2022-06-01");
    expect(other).toBeUndefined();
  });

  it("should treat dates after today as future with count 0", () => {
    const calendar: ContributionDay[] = [
      { date: "2026-01-05", count: 5 },
      { date: "2026-12-25", count: 8 },
    ];
    // 今日を 2026-06-14 とすると、12-25 は未来扱い
    const cells = buildYearGrid(2026, calendar, "2026-06-14");
    const past = cells.find((c) => c.date === "2026-01-05");
    const future = cells.find((c) => c.date === "2026-12-25");
    expect(past?.count).toBe(5);
    expect(past?.isFuture).toBe(false);
    expect(future?.isFuture).toBe(true);
    expect(future?.count).toBe(0);
  });

  it("should handle calendar dates that include a time component", () => {
    const calendar: ContributionDay[] = [
      { date: "2023-07-04T00:00:00Z", count: 4 },
    ];
    const cells = buildYearGrid(2023, calendar, FUTURE_TODAY);
    const target = cells.find((c) => c.date === "2023-07-04");
    expect(target?.count).toBe(4);
  });
});

describe("getYearMonthLabels", () => {
  it("should produce 12 month labels in order for a full year", () => {
    const cells = buildYearGrid(2023, [], "2099-12-31");
    const labels = getYearMonthLabels(cells);
    expect(labels).toHaveLength(12);
    expect(labels.map((l) => l.label)).toEqual([
      "1月", "2月", "3月", "4月", "5月", "6月",
      "7月", "8月", "9月", "10月", "11月", "12月",
    ]);
  });

  it("should have non-decreasing week indices", () => {
    const cells = buildYearGrid(2024, [], "2099-12-31");
    const labels = getYearMonthLabels(cells);
    for (let i = 1; i < labels.length; i++) {
      expect(labels[i].weekIndex).toBeGreaterThan(labels[i - 1].weekIndex);
    }
  });
});

import { describe, it, expect } from "vitest";
import { rankUsers, type RankingInput } from "./ranking.model";

// テスト用のユーザー素材を作るヘルパー
function makeUser(
  partial: Partial<RankingInput> & { userId: string; username: string }
): RankingInput {
  return {
    avatarUrl: "https://example.com/a.png",
    job: "adventurer",
    level: 1,
    villageLevel: 1,
    streak: 0,
    ...partial,
  };
}

describe("rankUsers", () => {
  it("level 指標で降順ソートして順位を付ける", () => {
    const inputs: RankingInput[] = [
      makeUser({ userId: "a", username: "alice", level: 10 }),
      makeUser({ userId: "b", username: "bob", level: 30 }),
      makeUser({ userId: "c", username: "carol", level: 20 }),
    ];

    const result = rankUsers(inputs, "level", "a");

    expect(result.map((r) => r.username)).toEqual(["bob", "carol", "alice"]);
    expect(result.map((r) => r.rank)).toEqual([1, 2, 3]);
  });

  it("village 指標で村レベルの降順にソートする", () => {
    const inputs: RankingInput[] = [
      makeUser({ userId: "a", username: "alice", villageLevel: 3 }),
      makeUser({ userId: "b", username: "bob", villageLevel: 9 }),
      makeUser({ userId: "c", username: "carol", villageLevel: 5 }),
    ];

    const result = rankUsers(inputs, "village", "z");

    expect(result.map((r) => r.username)).toEqual(["bob", "carol", "alice"]);
    expect(result.map((r) => r.rank)).toEqual([1, 2, 3]);
  });

  it("streak 指標で連続日数の降順にソートする", () => {
    const inputs: RankingInput[] = [
      makeUser({ userId: "a", username: "alice", streak: 100 }),
      makeUser({ userId: "b", username: "bob", streak: 5 }),
      makeUser({ userId: "c", username: "carol", streak: 60 }),
    ];

    const result = rankUsers(inputs, "streak", "z");

    expect(result.map((r) => r.username)).toEqual(["alice", "carol", "bob"]);
  });

  it("自分（selfUserId）の行に isSelf=true を立てる", () => {
    const inputs: RankingInput[] = [
      makeUser({ userId: "a", username: "alice", level: 10 }),
      makeUser({ userId: "b", username: "bob", level: 30 }),
    ];

    const result = rankUsers(inputs, "level", "a");

    expect(result.find((r) => r.username === "alice")?.isSelf).toBe(true);
    expect(result.find((r) => r.username === "bob")?.isSelf).toBe(false);
  });

  it("同点時は username 昇順で安定したソートになる（順位が決定的）", () => {
    const inputs: RankingInput[] = [
      makeUser({ userId: "c", username: "carol", level: 20 }),
      makeUser({ userId: "a", username: "alice", level: 20 }),
      makeUser({ userId: "b", username: "bob", level: 20 }),
    ];

    const result = rankUsers(inputs, "level", "z");

    // 同点なので username 昇順
    expect(result.map((r) => r.username)).toEqual(["alice", "bob", "carol"]);
    expect(result.map((r) => r.rank)).toEqual([1, 2, 3]);
  });

  it("ユーザーが1人だけでも順位1で破綻しない", () => {
    const inputs: RankingInput[] = [
      makeUser({ userId: "a", username: "alice", level: 5 }),
    ];

    const result = rankUsers(inputs, "level", "a");

    expect(result).toHaveLength(1);
    expect(result[0].rank).toBe(1);
    expect(result[0].isSelf).toBe(true);
  });

  it("空配列を渡しても空配列を返す", () => {
    expect(rankUsers([], "level", "a")).toEqual([]);
  });

  it("入力配列を破壊しない（純粋関数）", () => {
    const inputs: RankingInput[] = [
      makeUser({ userId: "a", username: "alice", level: 10 }),
      makeUser({ userId: "b", username: "bob", level: 30 }),
    ];
    const snapshot = inputs.map((i) => i.username);

    rankUsers(inputs, "level", "a");

    expect(inputs.map((i) => i.username)).toEqual(snapshot);
  });
});

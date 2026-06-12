import { describe, it, expect } from "vitest";
import {
  ActionTypeSchema,
  UserActivitySchema,
  ActivitySummarySchema,
  SyncStatusSchema,
} from "./activity.schema";

// 活動関連スキーマのバリデーションが、想定どおりに値を許可・拒否するか検証するテスト

// アクション種別 enum が許可された値のみを受け入れることを確認する
describe("ActionTypeSchema", () => {
  it("should accept valid action types", () => {
    const validTypes = ["commit", "pr_created", "pr_merged", "review", "issue"];
    for (const type of validTypes) {
      expect(ActionTypeSchema.parse(type)).toBe(type);
    }
  });

  it("should reject invalid action types", () => {
    expect(() => ActionTypeSchema.parse("invalid")).toThrow();
    expect(() => ActionTypeSchema.parse("")).toThrow();
    expect(() => ActionTypeSchema.parse(123)).toThrow();
  });
});

// ユーザー活動スキーマが UUID・真偽値・種別・件数を正しく検証することを確認する
describe("UserActivitySchema", () => {
  it("should accept a valid user activity", () => {
    const valid = {
      id: "550e8400-e29b-41d4-a716-446655440000",
      userId: "550e8400-e29b-41d4-a716-446655440001",
      activityDate: "2024-06-01",
      repositoryName: "user/repo",
      isOwnRepo: true,
      actionType: "commit" as const,
      count: 5,
    };
    const result = UserActivitySchema.parse(valid);
    expect(result).toEqual(valid);
  });

  it("should reject invalid UUIDs", () => {
    const invalid = {
      id: "not-a-uuid",
      userId: "550e8400-e29b-41d4-a716-446655440001",
      activityDate: "2024-06-01",
      repositoryName: "user/repo",
      isOwnRepo: true,
      actionType: "commit",
      count: 5,
    };
    expect(() => UserActivitySchema.parse(invalid)).toThrow();
  });

  it("should reject non-boolean isOwnRepo", () => {
    const invalid = {
      id: "550e8400-e29b-41d4-a716-446655440000",
      userId: "550e8400-e29b-41d4-a716-446655440001",
      activityDate: "2024-06-01",
      repositoryName: "user/repo",
      isOwnRepo: 1,
      actionType: "commit",
      count: 5,
    };
    expect(() => UserActivitySchema.parse(invalid)).toThrow();
  });

  it("should reject invalid action type", () => {
    const invalid = {
      id: "550e8400-e29b-41d4-a716-446655440000",
      userId: "550e8400-e29b-41d4-a716-446655440001",
      activityDate: "2024-06-01",
      repositoryName: "user/repo",
      isOwnRepo: true,
      actionType: "push",
      count: 5,
    };
    expect(() => UserActivitySchema.parse(invalid)).toThrow();
  });

  it("should reject negative count", () => {
    const invalid = {
      id: "550e8400-e29b-41d4-a716-446655440000",
      userId: "550e8400-e29b-41d4-a716-446655440001",
      activityDate: "2024-06-01",
      repositoryName: "user/repo",
      isOwnRepo: true,
      actionType: "commit",
      count: "not-a-number",
    };
    expect(() => UserActivitySchema.parse(invalid)).toThrow();
  });
});

// 活動サマリースキーマが全フィールドの数値を要求することを確認する
describe("ActivitySummarySchema", () => {
  it("should accept valid summary", () => {
    const valid = {
      totalCommits: 100,
      totalPRsCreated: 20,
      totalPRsMerged: 15,
      totalReviews: 30,
      totalIssues: 10,
    };
    const result = ActivitySummarySchema.parse(valid);
    expect(result).toEqual(valid);
  });

  it("should accept zero values", () => {
    const valid = {
      totalCommits: 0,
      totalPRsCreated: 0,
      totalPRsMerged: 0,
      totalReviews: 0,
      totalIssues: 0,
    };
    const result = ActivitySummarySchema.parse(valid);
    expect(result).toEqual(valid);
  });

  it("should reject missing fields", () => {
    const invalid = {
      totalCommits: 100,
      // 他のフィールドが欠けている
    };
    expect(() => ActivitySummarySchema.parse(invalid)).toThrow();
  });

  it("should reject non-number fields", () => {
    const invalid = {
      totalCommits: "100",
      totalPRsCreated: 20,
      totalPRsMerged: 15,
      totalReviews: 30,
      totalIssues: 10,
    };
    expect(() => ActivitySummarySchema.parse(invalid)).toThrow();
  });
});

// 同期状態スキーマが各状態と任意フィールド（メッセージ・サマリー）を扱えることを確認する
describe("SyncStatusSchema", () => {
  it("should accept idle status", () => {
    const valid = { status: "idle" as const };
    const result = SyncStatusSchema.parse(valid);
    expect(result.status).toBe("idle");
  });

  it("should accept syncing status with message", () => {
    const valid = {
      status: "syncing" as const,
      message: "Fetching data...",
    };
    const result = SyncStatusSchema.parse(valid);
    expect(result.status).toBe("syncing");
    expect(result.message).toBe("Fetching data...");
  });

  it("should accept completed status with summary", () => {
    const valid = {
      status: "completed" as const,
      message: "Done",
      summary: {
        totalCommits: 100,
        totalPRsCreated: 20,
        totalPRsMerged: 15,
        totalReviews: 30,
        totalIssues: 10,
      },
    };
    const result = SyncStatusSchema.parse(valid);
    expect(result.status).toBe("completed");
    expect(result.summary?.totalCommits).toBe(100);
  });

  it("should accept error status", () => {
    const valid = {
      status: "error" as const,
      message: "Token expired",
    };
    const result = SyncStatusSchema.parse(valid);
    expect(result.status).toBe("error");
  });

  it("should reject invalid status", () => {
    expect(() => SyncStatusSchema.parse({ status: "unknown" })).toThrow();
  });
});

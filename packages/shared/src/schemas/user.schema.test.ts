import { describe, it, expect } from "vitest";
import { UserSchema, UserProfileSchema } from "./user.schema";

// ユーザー関連スキーマのバリデーションが、想定どおりに値を許可・拒否するか検証するテスト

// ユーザースキーマが UUID・GitHub ID・URL 形式を正しく検証することを確認する
describe("UserSchema", () => {
  it("should accept a valid user", () => {
    const valid = {
      id: "550e8400-e29b-41d4-a716-446655440000",
      githubId: 12345,
      username: "testuser",
      avatarUrl: "https://avatars.githubusercontent.com/u/12345",
      createdAt: "2024-01-01T00:00:00.000Z",
      updatedAt: "2024-06-01T00:00:00.000Z",
    };
    const result = UserSchema.parse(valid);
    expect(result).toEqual(valid);
  });

  it("should reject invalid UUID for id", () => {
    const invalid = {
      id: "not-a-uuid",
      githubId: 12345,
      username: "testuser",
      avatarUrl: "https://avatars.githubusercontent.com/u/12345",
      createdAt: "2024-01-01T00:00:00.000Z",
      updatedAt: "2024-06-01T00:00:00.000Z",
    };
    expect(() => UserSchema.parse(invalid)).toThrow();
  });

  it("should reject non-number githubId", () => {
    const invalid = {
      id: "550e8400-e29b-41d4-a716-446655440000",
      githubId: "12345",
      username: "testuser",
      avatarUrl: "https://avatars.githubusercontent.com/u/12345",
      createdAt: "2024-01-01T00:00:00.000Z",
      updatedAt: "2024-06-01T00:00:00.000Z",
    };
    expect(() => UserSchema.parse(invalid)).toThrow();
  });

  it("should reject invalid avatarUrl", () => {
    const invalid = {
      id: "550e8400-e29b-41d4-a716-446655440000",
      githubId: 12345,
      username: "testuser",
      avatarUrl: "not-a-url",
      createdAt: "2024-01-01T00:00:00.000Z",
      updatedAt: "2024-06-01T00:00:00.000Z",
    };
    expect(() => UserSchema.parse(invalid)).toThrow();
  });
});

// プロフィールスキーマが必要なフィールドのみを受け入れ、余分なフィールドを除去することを確認する
describe("UserProfileSchema", () => {
  it("should accept a valid user profile", () => {
    const valid = {
      id: "550e8400-e29b-41d4-a716-446655440000",
      githubId: 12345,
      username: "testuser",
      avatarUrl: "https://avatars.githubusercontent.com/u/12345",
    };
    const result = UserProfileSchema.parse(valid);
    expect(result).toEqual(valid);
  });

  it("should not include extra fields", () => {
    const input = {
      id: "550e8400-e29b-41d4-a716-446655440000",
      githubId: 12345,
      username: "testuser",
      avatarUrl: "https://avatars.githubusercontent.com/u/12345",
      extraField: "should be stripped",
    };
    const result = UserProfileSchema.parse(input);
    expect(result).not.toHaveProperty("extraField");
  });
});

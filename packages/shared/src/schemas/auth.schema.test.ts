import { describe, it, expect } from "vitest";
import { LoginResponseSchema, AuthStatusSchema } from "./auth.schema";

describe("LoginResponseSchema", () => {
  it("should accept a valid login response", () => {
    const valid = {
      token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test",
      user: {
        id: "550e8400-e29b-41d4-a716-446655440000",
        githubId: 12345,
        username: "testuser",
        avatarUrl: "https://avatars.githubusercontent.com/u/12345",
      },
    };
    const result = LoginResponseSchema.parse(valid);
    expect(result.token).toBe(valid.token);
    expect(result.user.username).toBe("testuser");
  });

  it("should reject missing token", () => {
    const invalid = {
      user: {
        id: "550e8400-e29b-41d4-a716-446655440000",
        githubId: 12345,
        username: "testuser",
        avatarUrl: "https://avatars.githubusercontent.com/u/12345",
      },
    };
    expect(() => LoginResponseSchema.parse(invalid)).toThrow();
  });
});

describe("AuthStatusSchema", () => {
  it("should accept authenticated status", () => {
    const valid = {
      authenticated: true,
      user: {
        id: "550e8400-e29b-41d4-a716-446655440000",
        githubId: 12345,
        username: "testuser",
        avatarUrl: "https://avatars.githubusercontent.com/u/12345",
      },
    };
    const result = AuthStatusSchema.parse(valid);
    expect(result.authenticated).toBe(true);
    expect(result.user?.username).toBe("testuser");
  });

  it("should accept unauthenticated status with null user", () => {
    const valid = {
      authenticated: false,
      user: null,
    };
    const result = AuthStatusSchema.parse(valid);
    expect(result.authenticated).toBe(false);
    expect(result.user).toBeNull();
  });

  it("should reject non-boolean authenticated", () => {
    const invalid = {
      authenticated: "yes",
      user: null,
    };
    expect(() => AuthStatusSchema.parse(invalid)).toThrow();
  });
});

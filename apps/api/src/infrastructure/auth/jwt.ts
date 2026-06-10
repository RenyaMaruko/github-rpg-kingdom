import { SignJWT, jwtVerify } from "jose";
import dotenv from "dotenv";

dotenv.config({ path: "../../.env" });

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "dev-jwt-secret-change-in-production-1234567890abcdef"
);

export interface JWTPayload {
  sub: string;
  githubId: number;
  username: string;
  avatarUrl: string;
}

export async function createJWT(payload: JWTPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(JWT_SECRET);
}

export async function verifyJWT(token: string): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, JWT_SECRET);
  return {
    sub: payload.sub as string,
    githubId: payload.githubId as number,
    username: payload.username as string,
    avatarUrl: payload.avatarUrl as string,
  };
}

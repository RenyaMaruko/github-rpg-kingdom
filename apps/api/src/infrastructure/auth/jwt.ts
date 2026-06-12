import { SignJWT, jwtVerify } from "jose";
import dotenv from "dotenv";

dotenv.config({ path: "../../.env" });

// JWT の署名・検証に使う秘密鍵（jose は Uint8Array を要求するためエンコードしておく）
const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "dev-jwt-secret-change-in-production-1234567890abcdef"
);

// JWT に格納するユーザー情報のペイロード
export interface JWTPayload {
  sub: string;
  githubId: number;
  username: string;
  avatarUrl: string;
}

// ユーザー情報から HS256 署名の JWT を発行する。有効期限は 7 日。
export async function createJWT(payload: JWTPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(JWT_SECRET);
}

// JWT を検証し、ペイロードを型付きで取り出す。署名不正や期限切れの場合は例外を投げる。
export async function verifyJWT(token: string): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, JWT_SECRET);
  // jose の汎用ペイロードから必要なフィールドを取り出して返す
  return {
    sub: payload.sub as string,
    githubId: payload.githubId as number,
    username: payload.username as string,
    avatarUrl: payload.avatarUrl as string,
  };
}

import { createMiddleware } from "hono/factory";
import { verifyJWT, type JWTPayload } from "../infrastructure/auth/jwt";

type AuthEnv = {
  Variables: {
    user: JWTPayload;
  };
};

// Authorization ヘッダーの Bearer トークンを検証する認証ミドルウェア。
// 検証に成功したらユーザー情報を c.user にセットして後続ハンドラへ渡し、
// 失敗時は 401 を返す。
export const authMiddleware = createMiddleware<AuthEnv>(async (c, next) => {
  const authHeader = c.req.header("Authorization");

  // Bearer 形式のヘッダーが無ければ未認証として弾く
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return c.json({ error: "Unauthorized: No token provided" }, 401);
  }

  // "Bearer " の7文字を取り除いてトークン本体を取り出す
  const token = authHeader.slice(7);

  try {
    // JWT を検証し、ペイロードを後続で参照できるようコンテキストに保存
    const payload = await verifyJWT(token);
    c.set("user", payload);
    await next();
  } catch {
    // 署名不正・期限切れなどは一律 401
    return c.json({ error: "Unauthorized: Invalid or expired token" }, 401);
  }
});

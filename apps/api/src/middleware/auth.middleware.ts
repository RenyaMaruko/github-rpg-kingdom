import { createMiddleware } from "hono/factory";
import { verifyJWT, type JWTPayload } from "../infrastructure/auth/jwt";

type AuthEnv = {
  Variables: {
    user: JWTPayload;
  };
};

export const authMiddleware = createMiddleware<AuthEnv>(async (c, next) => {
  const authHeader = c.req.header("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return c.json({ error: "Unauthorized: No token provided" }, 401);
  }

  const token = authHeader.slice(7);

  try {
    const payload = await verifyJWT(token);
    c.set("user", payload);
    await next();
  } catch {
    return c.json({ error: "Unauthorized: Invalid or expired token" }, 401);
  }
});

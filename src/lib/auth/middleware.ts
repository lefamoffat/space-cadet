import { createMiddleware } from "@tanstack/react-start";

/**
 * Auth middleware for server functions. Resolves a verified `context.userId`
 * from the same-origin session cookie. Throws `UnauthorizedError` when signed
 * out (unless `VITE_AUTH_ENABLED=false`, which uses the shared local user).
 */
export const authMiddleware = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const { assertSameSiteRequest } = await import("./isolation.server");
  const { requireUserId } = await import("./verify.server");
  assertSameSiteRequest();
  const userId = await requireUserId();
  return next({ context: { userId } });
});

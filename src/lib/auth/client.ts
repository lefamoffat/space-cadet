import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

/** True when sign-in UI should be shown. Set `VITE_AUTH_ENABLED=false` to force it off. */
export const authEnabled = import.meta.env.VITE_AUTH_ENABLED !== "false";

export async function signOut(redirectTo = "/"): Promise<void> {
  try {
    await authClient.signOut();
  } finally {
    window.location.href = redirectTo;
  }
}

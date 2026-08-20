import type { ReactNode } from "react";
import { Navigate } from "@tanstack/react-router";
import { Avatar, AvatarSize } from "@/components/ui/avatar";
import { Button, ButtonSize, ButtonVariant } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import { authEnabled, signOut } from "./client";
import { useCurrentUser, useCurrentUserState } from "./use-current-user";

export const SIGN_IN_PATH = "/login";

export function SignedIn({ children }: { children: ReactNode }) {
  const { user } = useCurrentUserState();
  return user ? children : null;
}

export function SignedOut({ children }: { children: ReactNode }) {
  const { user, isPending } = useCurrentUserState();
  if (isPending || user) return null;
  return children;
}

export function RedirectToSignIn({ to = SIGN_IN_PATH }: { to?: string }) {
  return <Navigate to={to} />;
}

export function UserButton() {
  const user = useCurrentUser();
  if (!user) return null;
  const label = user.displayName ?? user.primaryEmail ?? "Account";
  const face = (
    <>
      <Avatar.Root size={AvatarSize.Sm}>
        {user.profileImageUrl ? <Avatar.Image src={user.profileImageUrl} alt="" /> : null}
        <Avatar.Fallback>{label.charAt(0).toUpperCase()}</Avatar.Fallback>
      </Avatar.Root>
      <span className="max-w-28 truncate text-sm font-medium">{label}</span>
    </>
  );
  if (!authEnabled) {
    return <div className="flex items-center gap-2">{face}</div>;
  }
  return (
    <Menu.Root>
      <Menu.Trigger
        render={
          <Button variant={ButtonVariant.Quiet} size={ButtonSize.Sm} className="gap-2 px-2" />
        }
      >
        {face}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={8}>
          <Menu.Popup>
            <Menu.Item onClick={() => void signOut()}>Sign out</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

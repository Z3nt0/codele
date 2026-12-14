"use client";

import { useState } from "react";
import Link from "next/link";
import { LogIn, LogOut, Moon, UserRound, type LucideIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { AuthDialog } from "./AuthModal";
import { PlayerAvatar } from "./PlayerAvatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth/client";

export type MobileNavLink = {
  href: string;
  label: string;
  icon: LucideIcon;
};

type MobileMenuProps = {
  links: readonly MobileNavLink[];
  pathname: string;
  githubEnabled: boolean;
};

const rowClassName =
  "gap-3 rounded-xl px-2 py-2 text-[15px] font-medium [&_svg]:size-5 [&_svg]:text-foreground aria-[current=page]:bg-accent";

function IconChip({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary">
      <Icon aria-hidden />
    </span>
  );
}

export function MobileMenu({ links, pathname, githubEnabled }: MobileMenuProps) {
  const [authOpen, setAuthOpen] = useState(false);
  const { data: session, isPending } = authClient.useSession();
  const { resolvedTheme, setTheme } = useTheme();

  if (isPending) {
    return <div aria-hidden className="size-9 rounded-full bg-muted" />;
  }

  const username = session?.user.username ?? "";
  const displayName = session?.user.displayUsername ?? username;
  const profileHref = `/u/${username}`;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Open menu" className="rounded-full p-0">
            {session ? (
              <PlayerAvatar name={displayName} image={session.user.image} size={32} />
            ) : (
              <span className="flex size-8 items-center justify-center rounded-full bg-secondary">
                <UserRound />
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className="w-[min(22rem,calc(100vw-1rem))] rounded-2xl p-2 shadow-xl"
        >
          <div className="mb-2 rounded-xl border bg-card p-1 shadow-sm">
            {session ? (
              <DropdownMenuItem asChild className={rowClassName}>
                <Link href={profileHref} aria-current={pathname === profileHref ? "page" : undefined}>
                  <PlayerAvatar name={displayName} image={session.user.image} size={40} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-semibold">{displayName}</span>
                    <span className="truncate text-sm font-normal text-muted-foreground">@{username}</span>
                  </span>
                </Link>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem className={rowClassName} onSelect={() => setAuthOpen(true)}>
                <IconChip icon={LogIn} />
                <span className="flex min-w-0 flex-col">
                  <span className="font-semibold">Sign in</span>
                  <span className="text-sm font-normal text-muted-foreground">Keep your streak across devices</span>
                </span>
              </DropdownMenuItem>
            )}
          </div>

          {links.map((link) => (
            <DropdownMenuItem key={link.href} asChild className={rowClassName}>
              <Link href={link.href} aria-current={pathname === link.href ? "page" : undefined}>
                <IconChip icon={link.icon} />
                {link.label}
              </Link>
            </DropdownMenuItem>
          ))}

          <DropdownMenuCheckboxItem
            checked={resolvedTheme === "dark"}
            onCheckedChange={(dark) => setTheme(dark ? "dark" : "light")}
            onSelect={(event) => event.preventDefault()}
            className={`group ${rowClassName}`}
          >
            <IconChip icon={Moon} />
            <span className="flex-1">Dark mode</span>
            <span
              aria-hidden
              className="flex h-6 w-10 shrink-0 items-center rounded-full bg-muted p-0.5 transition-colors group-data-[state=checked]:bg-primary"
            >
              <span className="size-5 rounded-full bg-background shadow-sm transition-transform group-data-[state=checked]:translate-x-4" />
            </span>
          </DropdownMenuCheckboxItem>

          {session ? (
            <>
              <DropdownMenuSeparator className="mx-2 my-2" />
              <DropdownMenuItem className={rowClassName} onSelect={() => void authClient.signOut()}>
                <IconChip icon={LogOut} />
                Sign out
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} githubEnabled={githubEnabled} />
    </>
  );
}

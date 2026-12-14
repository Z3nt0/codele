"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Play, Trophy } from "lucide-react";
import { AccountControl } from "./AuthModal";
import { Logo } from "./Logo";
import { MobileMenu, type MobileNavLink } from "./MobileMenu";
import { ThemeToggle } from "./ThemeToggle";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Play", icon: Play },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
] as const satisfies readonly MobileNavLink[];

type NavbarProps = {
  githubEnabled: boolean;
};

export function Navbar({ githubEnabled }: NavbarProps) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          aria-label="Codele home"
          className="rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                pathname === link.href && "text-foreground font-medium",
              )}
            >
              {link.label}
            </Link>
          ))}
          <ThemeToggle />
          <div className="ml-2">
            <AccountControl githubEnabled={githubEnabled} />
          </div>
        </nav>

        <div className="flex items-center md:hidden">
          <MobileMenu links={NAV_LINKS} pathname={pathname} githubEnabled={githubEnabled} />
        </div>
      </div>
    </header>
  );
}

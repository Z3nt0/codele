import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
};

export function LogoMark({ className }: LogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={cn("size-8 shrink-0", className)}
    >
      <rect width="64" height="64" rx="15" fill="#1c1c1e" />
      <g
        fill="none"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 15H14.5V49H20M44 15H49.5V49H44" stroke="#ffffff" />
        <path d="M38.1 25.9A8 8 0 1 0 38.1 38.1" stroke="#22c55e" />
      </g>
    </svg>
  );
}

export function Logo({ className }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="text-xl font-semibold tracking-tight text-foreground dark:text-white">
        Codele
      </span>
    </span>
  );
}

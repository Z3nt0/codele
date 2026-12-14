import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
};

type TileState = "correct" | "present" | "absent";

type WordmarkSize = "sm" | "lg";

const WORDMARK_TILES: readonly { id: string; letter: string; state: TileState }[] = [
  { id: "c", letter: "C", state: "correct" },
  { id: "o", letter: "O", state: "correct" },
  { id: "d", letter: "D", state: "correct" },
  { id: "e1", letter: "E", state: "correct" },
  { id: "l", letter: "L", state: "present" },
  { id: "e2", letter: "E", state: "absent" },
];

const TILE_STATE_CLASSES: Record<TileState, string> = {
  correct: "bg-correct text-correct-foreground",
  present: "bg-present text-present-foreground",
  absent: "bg-absent text-absent-foreground",
};

const WORDMARK_SIZE_CLASSES: Record<WordmarkSize, { row: string; tile: string }> = {
  sm: { row: "gap-[3px]", tile: "size-[1.375rem] rounded-[5px] text-[0.8125rem]" },
  lg: { row: "gap-1", tile: "size-8 rounded-md text-base" },
};

export function LogoMark({ className }: LogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={cn("size-8 shrink-0", className)}
    >
      <rect width="64" height="64" rx="15" fill="#1c1c1e" />
      <rect x="5" y="22" width="16" height="20" rx="3.5" fill="#787c82" />
      <rect x="24" y="22" width="16" height="20" rx="3.5" fill="#f5b800" />
      <rect x="43" y="22" width="16" height="20" rx="3.5" fill="#22a854" />
      <g
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="M15.5 27.5L10.5 32L15.5 36.5M48.5 27.5L53.5 32L48.5 36.5"
          stroke="#ffffff"
        />
        <path d="M34.5 27L29.5 37" stroke="#1c1c1e" />
      </g>
    </svg>
  );
}

type LogoWordmarkProps = LogoProps & {
  size?: WordmarkSize;
};

export function LogoWordmark({ className, size = "sm" }: LogoWordmarkProps) {
  const sizeClasses = WORDMARK_SIZE_CLASSES[size];

  return (
    <span className={cn("inline-flex", sizeClasses.row, className)}>
      <span className="sr-only">Codele</span>
      {WORDMARK_TILES.map((tile) => (
        <span
          key={tile.id}
          aria-hidden="true"
          className={cn(
            "grid place-items-center leading-none font-bold",
            sizeClasses.tile,
            TILE_STATE_CLASSES[tile.state],
          )}
        >
          {tile.letter}
        </span>
      ))}
    </span>
  );
}

export function Logo({ className }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <LogoWordmark />
    </span>
  );
}

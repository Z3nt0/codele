import Image from "next/image";
import { cn } from "@/lib/utils";

type PlayerAvatarProps = {
  name: string;
  image: string | null | undefined;
  size: number;
  className?: string;
};

export function PlayerAvatar({ name, image, size, className }: PlayerAvatarProps) {
  if (image) {
    return (
      <Image
        src={image}
        alt=""
        width={size}
        height={size}
        className={cn("shrink-0 rounded-full bg-muted object-cover", className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground uppercase",
        className,
      )}
    >
      {name.charAt(0)}
    </span>
  );
}

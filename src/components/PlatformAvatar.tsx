"use client";
import { getPlatformStyle } from "@/lib/platformIcons";
import { cn } from "@/lib/utils";

interface PlatformAvatarProps {
  name: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLS = {
  xs: "h-5 w-5 text-[9px]",
  sm: "h-6 w-6 text-[10px]",
  md: "h-8 w-8 text-xs",
  lg: "h-10 w-10 text-sm",
};

export function PlatformAvatar({ name, size = "sm", className }: PlatformAvatarProps) {
  const { bg, letter } = getPlatformStyle(name);
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-md font-bold text-white shrink-0 select-none",
        SIZE_CLS[size],
        className
      )}
      style={{ backgroundColor: bg }}
      title={name}
    >
      {letter}
    </span>
  );
}

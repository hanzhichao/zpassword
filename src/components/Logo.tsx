"use client";
import { cn } from "@/lib/utils";

interface ZIconProps {
  /** Tailwind size classes, e.g. "h-5 w-5" */
  className?: string;
}

/** The Z-mark icon — a small dark rounded square with a white geometric Z. */
export function ZIcon({ className }: ZIconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="zicon-bg" x1="16" y1="0" x2="16" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E1A30" />
          <stop offset="100%" stopColor="#0C0A18" />
        </linearGradient>
        <radialGradient id="zicon-hl" cx="16" cy="10" r="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Background */}
      <rect width="32" height="32" rx="7" fill="url(#zicon-bg)" />
      <rect width="32" height="32" rx="7" fill="url(#zicon-hl)" />
      {/* Z letterform */}
      <path
        d="M 6 9 L 26 9 L 6 23 L 26 23"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="miter"
        strokeMiterlimit="10"
      />
    </svg>
  );
}

interface LogoProps {
  /** Show only the icon, without the wordmark text */
  iconOnly?: boolean;
  className?: string;
}

/**
 * ZPassword horizontal wordmark.
 * Renders the Z-mark icon + "ZPassword" text.
 */
export function Logo({ iconOnly = false, className }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <ZIcon className="h-6 w-6" />
      {!iconOnly && (
        <span className="font-semibold text-sm tracking-tight select-none">
          <span className="text-primary">Z</span>
          <span>Password</span>
        </span>
      )}
    </div>
  );
}

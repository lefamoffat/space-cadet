import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Inset ring so overflow:hidden parents cannot crop keyboard focus. */
export const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fg";

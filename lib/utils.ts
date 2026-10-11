import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Module codes are stored and linked as SWE3030 and shown as the advising form writes them: SWE 3030. */
export function formatCode(code: string) {
  return code.replace(/^([A-Z]{3})(\d{4})$/, "$1 $2");
}

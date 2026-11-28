import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export function sanitizeInput(text: string): string {
    if (!text) return '';
    // Basic sanitization: remove HTML tags and trim
    return text.replace(/<[^>]*>/g, '').trim();
}

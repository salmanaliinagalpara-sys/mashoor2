import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Map custom username directly to a fake email for Firebase authentication
export function getFirebaseEmail(username: string) {
  return `${username.toLowerCase().trim()}@mashoor-handloom.local`;
}

// Add padding to passwords to satisfy Firebase Auth 6-character limit requirement
export function getFirebasePassword(password: string) {
  if (password.length >= 6) return password;
  return password + "______".slice(0, 6 - password.length);
}

// lib/onboarding.ts
const KEY = 'partsfinda_onboarding_seen_v1';

export function hasSeenOnboarding(): boolean {
  if (typeof window === 'undefined') return true; // SSR pe skip
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return true;
  }
}

export function markOnboardingSeen(): void {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    // localStorage disabled — ignore
  }
}

export function resetOnboarding(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
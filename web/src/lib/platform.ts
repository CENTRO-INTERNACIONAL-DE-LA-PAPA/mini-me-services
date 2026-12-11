export type Platform = "macos" | "windows" | "linux";

export const PLATFORMS: { id: Platform; label: string }[] = [
  { id: "macos", label: "macOS" },
  { id: "windows", label: "Windows" },
  { id: "linux", label: "Linux" },
];

export const platformLabel = (platform: Platform) =>
  PLATFORMS.find((p) => p.id === platform)!.label;

// Chromium exposes the OS through User-Agent Client Hints; Safari and Firefox do not yet.
interface NavigatorWithUAData extends Navigator {
  userAgentData?: { platform: string };
}

/** The desktop system the visitor is on, or null for a phone, a tablet or anything unknown. */
export function detectPlatform(): Platform | null {
  const nav = navigator as NavigatorWithUAData;
  const source =
    `${nav.userAgentData?.platform ?? ""} ${nav.userAgent}`.toLowerCase();
  // Android, ChromeOS and iOS also name Linux, X11 or Mac OS in their user agents, so they are
  // ruled out first.
  if (/android|cros|iphone|ipad|ipod/.test(source)) return null;
  // iPadOS reports itself as a Mac; only a real Mac has no touch points.
  if (/mac/.test(source)) return navigator.maxTouchPoints > 1 ? null : "macos";
  if (/win/.test(source)) return "windows";
  if (/linux|x11/.test(source)) return "linux";
  return null;
}

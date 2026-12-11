import { useEffect, useState } from "react";
import type { Platform } from "./platform";

const REPO = "CENTRO-INTERNACIONAL-DE-LA-PAPA/mini-me-v2";
const API = `https://api.github.com/repos/${REPO}`;
export const REPO_URL = `https://github.com/${REPO}`;
export const RELEASES_URL = `${REPO_URL}/releases`;

export interface Download {
  format: string;
  url: string;
  /** In bytes. */
  size: number;
}

export interface Release {
  version: string;
  notesUrl: string;
  publishedAt: Date;
  /** Each platform's files, the default first; empty when the release has none for it. */
  downloads: Record<Platform, Download[]>;
}

export type ReleaseState =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; stable: Release | null; canary: Release | null };

interface GitHubAsset {
  name: string;
  browser_download_url: string;
  size: number;
}

interface GitHubRelease {
  tag_name: string;
  html_url: string;
  published_at: string;
  prerelease: boolean;
  draft: boolean;
  assets: GitHubAsset[];
}

// A build's file name is `Mini-Me_<version>_<suffix>`, or `Mini-Me.Canary_…` for Canary, so the
// suffix alone identifies it. The updater's `.sig` and `.app.tar.gz` files never match.
const BUILDS: { platform: Platform; format: string; suffix: string }[] = [
  { platform: "macos", format: "Apple silicon", suffix: "_aarch64.dmg" },
  { platform: "windows", format: "Installer", suffix: "_x64-setup.exe" },
  { platform: "linux", format: "AppImage", suffix: "_amd64.AppImage" },
  { platform: "linux", format: ".deb", suffix: "_amd64.deb" },
];

function toRelease(release: GitHubRelease): Release {
  const downloads: Record<Platform, Download[]> = {
    macos: [],
    windows: [],
    linux: [],
  };
  for (const build of BUILDS) {
    const asset = release.assets.find((a) => a.name.endsWith(build.suffix));
    if (asset) {
      downloads[build.platform].push({
        format: build.format,
        url: asset.browser_download_url,
        size: asset.size,
      });
    }
  }
  return {
    version: release.tag_name.replace(/^v/, ""),
    notesUrl: release.html_url,
    publishedAt: new Date(release.published_at),
    downloads,
  };
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  return response.json() as Promise<T>;
}

interface Releases {
  stable: Release | null;
  canary: Release | null;
}

/** The latest stable release, and the newest Canary build when it is newer than that release.
 * One request finds both; a second is made only when every one of the newest 30 releases is a
 * Canary build, as `/releases/latest` skips pre-releases however many came after it. */
async function fetchReleases(): Promise<Releases> {
  const recent = (
    await getJson<GitHubRelease[]>("/releases?per_page=30")
  ).filter((r) => !r.draft);
  const latest =
    recent.find((r) => !r.prerelease) ??
    (await getJson<GitHubRelease>("/releases/latest").catch(() => null));
  const newestCanary = recent.find((r) => r.prerelease);
  const stable = latest ? toRelease(latest) : null;
  const canary = newestCanary ? toRelease(newestCanary) : null;
  const canaryIsNewer =
    canary && (!stable || canary.publishedAt > stable.publishedAt);
  return { stable, canary: canaryIsNewer ? canary : null };
}

// GitHub allows 60 unauthenticated requests an hour for each address, and an office shares one,
// so an answer is kept in the browser and reused for an hour.
const CACHE_KEY = "mini-me-releases-v1";
const CACHE_TTL_MS = 60 * 60 * 1000;

interface CachedReleases extends Releases {
  /** When GitHub gave this answer, in milliseconds since the epoch. */
  savedAt: number;
}

/** The last answer this browser saved, or null when there is none or it cannot be read. Storage
 * can be switched off, and an older page may have saved another shape. */
function readCache(): CachedReleases | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw) as CachedReleases;
    // JSON keeps dates as text, so they are turned back into dates here.
    for (const release of [cached.stable, cached.canary]) {
      if (release) release.publishedAt = new Date(release.publishedAt);
    }
    return cached;
  } catch {
    return null;
  }
}

function writeCache(releases: Releases) {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ ...releases, savedAt: Date.now() }),
    );
  } catch {
    // Storage is switched off or full: every visit then asks GitHub.
  }
}

const isFresh = (cached: CachedReleases) =>
  Date.now() - cached.savedAt < CACHE_TTL_MS;

// One request at a time: React runs effects twice in development, and both share this one.
let pending: Promise<Releases> | null = null;
const fetchOnce = () =>
  (pending ??= fetchReleases().finally(() => (pending = null)));

/** The latest releases: from this browser's saved answer when it is under an hour old, otherwise
 * from GitHub. When GitHub cannot be reached, an older saved answer stands in. */
export function useReleases(): ReleaseState {
  const [state, setState] = useState<ReleaseState>(() => {
    const cached = readCache();
    return cached && isFresh(cached)
      ? { status: "ready", ...cached }
      : { status: "loading" };
  });
  useEffect(() => {
    if (state.status === "ready") return;
    let cancelled = false;
    fetchOnce().then(
      (releases) => {
        writeCache(releases);
        if (!cancelled) setState({ status: "ready", ...releases });
      },
      () => {
        const stale = readCache();
        if (!cancelled)
          setState(
            stale ? { status: "ready", ...stale } : { status: "failed" },
          );
      },
    );
    return () => {
      cancelled = true;
    };
    // Runs once per page load, so it only ever reads the first state.
  }, []);
  return state;
}

export function formatSize(bytes: number): string {
  return `${Math.round(bytes / 1024 / 1024)} MB`;
}

/** The release's file for `platform` in `format`, or the platform's default file when `format`
 * is left out or the release has no file in it. */
export function findDownload(
  release: Release | null,
  platform: Platform,
  format?: string,
): Download | null {
  const files = release?.downloads[platform] ?? [];
  return files.find((f) => f.format === format) ?? files[0] ?? null;
}

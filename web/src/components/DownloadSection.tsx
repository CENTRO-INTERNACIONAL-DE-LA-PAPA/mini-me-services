import { useState, type ReactNode } from "react";
import { ChevronDown, Download, FlaskConical } from "lucide-react";
import { PLATFORMS, type Platform } from "../lib/platform";
import {
  RELEASES_URL,
  findDownload,
  formatSize,
  type Download as DownloadFile,
  type Release,
  type ReleaseState,
} from "../lib/releases";
import { Avatar } from "./Avatar";
import { ButtonLink } from "./Button";
import { PLATFORM_CREW } from "./crew";
import { ICON } from "./icon";
import { SystemIcon } from "./SystemIcon";

const DESCRIPTIONS: Record<Platform, string> = {
  macos: "For Macs with Apple silicon",
  windows: "64-bit installer for Windows",
  linux: "64-bit, as an AppImage or a .deb package",
};

interface Props {
  platform: Platform | null;
  releases: ReleaseState;
}

export function DownloadSection({ platform, releases }: Props) {
  const stable = releases.status === "ready" ? releases.stable : null;
  const canary = releases.status === "ready" ? releases.canary : null;

  return (
    <section id="download" className="scroll-mt-6 pt-16">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-section">Download Mini-Me</h2>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {PLATFORMS.map(({ id, label }) => (
          <PlatformCard
            key={id}
            platform={id}
            label={label}
            yours={id === platform}
            releases={releases}
            stable={stable}
            canary={canary}
          />
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <nav className="flex gap-5 text-meta">
          {stable && <TextLink href={stable.notesUrl}>Release notes</TextLink>}
          <TextLink href={RELEASES_URL}>All versions</TextLink>
        </nav>
        {canary && (
          <p className="text-meta text-ink-muted">
            Canary ({canary.version}) is an early build with the newest changes.
            It may be unstable.
          </p>
        )}
      </div>
    </section>
  );
}

interface PlatformCardProps {
  platform: Platform;
  label: string;
  yours: boolean;
  releases: ReleaseState;
  stable: Release | null;
  canary: Release | null;
}

function PlatformCard({
  platform,
  label,
  yours,
  releases,
  stable,
  canary,
}: PlatformCardProps) {
  // Only Linux has more than one format; the choice also picks the Canary file.
  const [format, setFormat] = useState<string | undefined>(undefined);
  const formats = stable?.downloads[platform] ?? [];
  const file = findDownload(stable, platform, format);
  const canaryFile = findDownload(canary, platform, file?.format);
  const sizeLine = file
    ? `${formatSize(file.size)} download`
    : releases.status === "ready"
      ? "Not in the latest release"
      : "";

  return (
    <div
      className={`flex flex-col rounded-2xl border border-line bg-white p-6 ${yours ? "max-md:order-first" : ""}`}
    >
      <div className="flex items-start justify-between gap-4">
        <Avatar
          {...PLATFORM_CREW[platform]}
          size={64}
          className="-mt-2 -ml-2"
        />
        {yours && <span className="text-meta text-ink-muted">Your system</span>}
      </div>

      <h3 className="mt-2 flex items-center gap-2 text-title">
        <span className="text-ink-2">
          <SystemIcon platform={platform} />
        </span>
        {label}
      </h3>
      <p className="mt-1 text-ui text-ink-2">{DESCRIPTIONS[platform]}</p>
      <p className="mt-0.5 h-5 text-meta text-ink-muted">{sizeLine}</p>

      <div className="mt-auto flex flex-col gap-2 pt-6">
        {formats.length > 1 && (
          <FormatSelect
            formats={formats}
            value={file?.format}
            onChange={setFormat}
          />
        )}
        <div className="flex gap-2 [&>*]:flex-1">
          <ButtonLink href={file?.url ?? RELEASES_URL}>
            <Download {...ICON} />
            {file ? "Download" : "Open releases"}
          </ButtonLink>
          {canaryFile && (
            <ButtonLink href={canaryFile.url} variant="secondary">
              <FlaskConical {...ICON} />
              Try Canary
            </ButtonLink>
          )}
        </div>
      </div>
    </div>
  );
}

interface FormatSelectProps {
  formats: DownloadFile[];
  value: string | undefined;
  onChange: (format: string) => void;
}

function FormatSelect({ formats, value, onChange }: FormatSelectProps) {
  return (
    <span className="relative flex">
      <select
        aria-label="Package format"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full appearance-none rounded-lg border border-line bg-white pr-9 pl-3.5 text-ui font-medium text-ink outline-none transition-colors duration-150 hover:bg-fill focus-visible:border-ink"
      >
        {formats.map((f) => (
          <option key={f.format} value={f.format}>
            {f.format}
          </option>
        ))}
      </select>
      <ChevronDown
        {...ICON}
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-2"
      />
    </span>
  );
}

function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className="text-ink-2 transition-colors duration-150 hover:text-ink"
    >
      {children}
    </a>
  );
}

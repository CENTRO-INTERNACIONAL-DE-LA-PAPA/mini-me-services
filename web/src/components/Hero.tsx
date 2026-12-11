import type { CSSProperties, ReactNode } from "react";
import { Download } from "lucide-react";
import { platformLabel, type Platform } from "../lib/platform";
import { RELEASES_URL, findDownload, type ReleaseState } from "../lib/releases";
import { Avatar } from "./Avatar";
import { ButtonLink } from "./Button";
import { ICON } from "./icon";
import { keepName } from "./keepName";
import { FLOATING_CREW, HERO_CREW } from "./crew";

// Where each floating Mini-Me's centre sits, as a share of the hero, its size, and its tilt in
// degrees.
const FLOATING_SPOTS = [
  { left: "9.5%", top: "12.5%", size: 64, tilt: -12 },
  { left: "89.5%", top: "16%", size: 60, tilt: 10 },
  { left: "17.5%", top: "41%", size: 44, tilt: 14 },
  { left: "81.5%", top: "38%", size: 40, tilt: -9 },
];

// The bottom row stands in an arch: by distance from the middle, each Mini-Me's size, how far
// below the sheet's edge it sinks, as a share of that size, and how far it leans outward, in
// degrees. Sinking past about 0.26 hides the mouth; less than 0.15 lifts the body off the edge.
const ARCH = [
  { size: 164, sink: 0.16, lean: 0 },
  { size: 122, sink: 0.2, lean: 4 },
  { size: 102, sink: 0.23, lean: 8 },
  { size: 88, sink: 0.25, lean: 12 },
];

/** Holds its Mini-Me at `tilt` degrees, swaying around it; each `index` starts at a different
 * point of the sway and moves at its own pace, so no two move together. */
function Sway({
  tilt,
  index,
  children,
}: {
  tilt: number;
  index: number;
  children: ReactNode;
}) {
  const style = {
    "--tilt": `${tilt}deg`,
    "--sway-delay": `${-index * 1.3}s`,
    "--sway-duration": `${4.5 + (index % 3) * 0.8}s`,
  } as CSSProperties;
  return (
    <span className="sway flex" style={style}>
      {children}
    </span>
  );
}

interface Props {
  platform: Platform | null;
  releases: ReleaseState;
}

/** Where the hero's button goes: the visitor's file once it is known, the download section
 * while it is unknown, and the releases page when GitHub could not be reached. */
function heroTarget(platform: Platform | null, releases: ReleaseState) {
  if (!platform)
    return {
      href: "#download",
      label: "Download",
      note: "For macOS, Windows and Linux",
    };
  const label = `Download for ${platformLabel(platform)}`;
  if (releases.status === "loading")
    return { href: "#download", label, note: "" };
  const file =
    releases.status === "ready"
      ? findDownload(releases.stable, platform)
      : null;
  if (releases.status === "failed" || !file || !releases.stable) {
    return { href: RELEASES_URL, label, note: "Every version is on GitHub" };
  }
  return {
    href: file.url,
    label,
    note: `Version ${releases.stable.version} (${file.format})`,
  };
}

export function Hero({ platform, releases }: Props) {
  const target = heroTarget(platform, releases);
  return (
    <section className="relative overflow-hidden rounded-4xl bg-sun px-6 pt-20 pb-48 sm:pb-50">
      {FLOATING_CREW.map((member, i) => (
        <span
          key={i}
          className="absolute hidden -translate-1/2 md:block"
          style={{ left: FLOATING_SPOTS[i].left, top: FLOATING_SPOTS[i].top }}
        >
          <Sway tilt={FLOATING_SPOTS[i].tilt} index={i + HERO_CREW.length}>
            <Avatar {...member} size={FLOATING_SPOTS[i].size} />
          </Sway>
        </span>
      ))}

      <div className="relative mx-auto flex max-w-[640px] flex-col items-center text-center">
        <h1 className="text-display-sm sm:text-display">
          Thinks like you, works like you.
        </h1>
        <p className="mt-6 max-w-[600px] text-lead text-ink-2">
          {keepName(
            "Mini-Me is a local-first desktop app that helps you think, research, analyse data, " +
              "write, and more.",
          )}
        </p>
        <ButtonLink href={target.href} size="lg" className="mt-8">
          <Download size={20} strokeWidth={ICON.strokeWidth} />
          {target.label}
        </ButtonLink>
        <p className="mt-3 h-5 text-meta text-ink-2">{target.note}</p>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex origin-bottom scale-70 items-end justify-center gap-4 sm:scale-80 md:scale-100 lg:justify-between lg:px-10">
        {HERO_CREW.map((member, i) => {
          const middle = Math.floor(HERO_CREW.length / 2);
          const distance = Math.abs(i - middle);
          const { size, sink, lean } = ARCH[distance];
          return (
            <span
              key={i}
              className={
                distance === 3
                  ? "hidden lg:flex"
                  : distance === 2
                    ? "hidden sm:flex"
                    : "flex"
              }
              style={{ transform: `translateY(${sink * 100}%)` }}
            >
              <Sway tilt={lean * Math.sign(i - middle)} index={i}>
                <Avatar {...member} size={size} />
              </Sway>
            </span>
          );
        })}
      </div>
    </section>
  );
}

import type { CSSProperties } from "react";

// The part files are copied from mini-me-v2's src/assets/avatar, which holds the full set.
// Every part is exported from the same 280 × 280 frame, so parts of different layers line up.
// Vite needs each glob as literals, so every layer spells out its own.
const PART_FILES = {
  base: import.meta.glob<string>("../assets/avatar/bases/*.svg", {
    eager: true,
    query: "?raw",
    import: "default",
  }),
  eyes: import.meta.glob<string>("../assets/avatar/eyes/*.svg", {
    eager: true,
    query: "?raw",
    import: "default",
  }),
  mouth: import.meta.glob<string>("../assets/avatar/mouths/*.svg", {
    eager: true,
    query: "?raw",
    import: "default",
  }),
  accessory: import.meta.glob<string>("../assets/avatar/accessories/*.svg", {
    eager: true,
    query: "?raw",
    import: "default",
  }),
};

type Layer = keyof typeof PART_FILES;
const LAYERS: Layer[] = ["base", "eyes", "mouth", "accessory"];

/** Part file names (without `.svg`) for each layer. */
export type AvatarLook = Record<Exclude<Layer, "accessory">, string> & {
  accessory?: string;
};

// The colours the drawings use for the body and the freckles, which take the Mini-Me's own.
const PLACEHOLDERS: [string, string][] = [
  ["#F5B800", "--avatar-solid"],
  ["#7A5A00", "--avatar-ink"],
];

/** A part made drawable: its placeholder colours read the avatar's colour variables. */
function adapt(markup: string): string {
  let adapted = markup.replace(
    "<svg ",
    '<svg class="absolute inset-0 size-full" ',
  );
  for (const [colour, variable] of PLACEHOLDERS) {
    adapted = adapted.replace(
      new RegExp(`(fill|stroke)="${colour}"`, "gi"),
      `style="$1: var(${variable}, ${colour})"`,
    );
  }
  return adapted;
}

// "../assets/avatar/bases/classic.svg" -> "classic"
const fileStem = (path: string) =>
  path.slice(path.lastIndexOf("/") + 1, -".svg".length);

const PARTS = Object.fromEntries(
  LAYERS.map((layer) => [
    layer,
    Object.fromEntries(
      Object.entries(PART_FILES[layer]).map(([path, markup]) => [
        fileStem(path),
        adapt(markup),
      ]),
    ),
  ]),
) as Record<Layer, Record<string, string>>;

/** A Mini-Me's body and freckle colours, from DESIGN.md's colour families. */
export interface AvatarColor {
  solid: string;
  ink: string;
}

/** A family's colours for a hue at the families' fixed lightness and chroma, as the app does. */
const fromHue = (hue: number): AvatarColor => ({
  solid: `oklch(0.66 0.15 ${hue})`,
  ink: `oklch(0.46 0.11 ${hue})`,
});

export const COLORS = {
  red: { solid: "#FF5A36", ink: "#B3300F" },
  brown: fromHue(55),
  yellow: { solid: "#F5B800", ink: "#7A5A00" },
  green: { solid: "#2FA36B", ink: "#1E7A4A" },
  teal: fromHue(205),
  blue: fromHue(250),
  purple: { solid: "#6E5BFF", ink: "#4A3AE0" },
  pink: fromHue(350),
} satisfies Record<string, AvatarColor>;

interface Props {
  look: AvatarLook;
  color: AvatarColor;
  size: number;
  className?: string;
}

/** A static Mini-Me avatar: its parts stacked in drawing order. Decorative, so hidden from
 * screen readers. */
export function Avatar({ look, color, size, className }: Props) {
  const markup = LAYERS.map(
    (layer) => PARTS[layer][look[layer] ?? ""] ?? "",
  ).join("");
  const style = {
    width: size,
    height: size,
    "--avatar-solid": color.solid,
    "--avatar-ink": color.ink,
  } as CSSProperties;
  return (
    <span
      aria-hidden
      className={`relative inline-block shrink-0 ${className ?? ""}`}
      style={style}
      // The markup comes from the bundled part files, never user input.
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

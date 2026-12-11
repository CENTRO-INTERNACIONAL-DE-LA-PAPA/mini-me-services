import type { Platform } from "../lib/platform";
import { COLORS, type AvatarColor, type AvatarLook } from "./Avatar";

export interface CrewMember {
  look: AvatarLook;
  color: AvatarColor;
}

const member = (
  color: AvatarColor,
  base: string,
  eyes: string,
  mouth: string,
  accessory?: string,
): CrewMember => ({ color, look: { base, eyes, mouth, accessory } });

/** The Mini-Mes peeking up from the bottom of the hero, left to right. */
export const HERO_CREW: CrewMember[] = [
  member(COLORS.green, "classic", "content", "smile", "bucket-hat"),
  member(COLORS.pink, "long", "normal", "smile", "beanie"),
  member(COLORS.red, "pebble", "normal", "mouthless", "goggles"),
  member(COLORS.yellow, "amarilla", "normal", "smile", "sprout"),
  member(COLORS.purple, "long", "normal", "neutral", "beret"),
  member(COLORS.brown, "russet", "content", "smile", "chullo"),
  member(COLORS.teal, "mochi", "normal", "smile", "cap"),
];

export const FLOATING_CREW: CrewMember[] = [
  member(COLORS.red, "pebble", "normal", "mouthless", "goggles"),
  member(COLORS.green, "classic", "content", "smile", "bucket-hat"),
  member(COLORS.teal, "long", "normal", "smile", "beanie"),
  member(COLORS.blue, "mochi", "normal", "smile", "beret"),
];

export const PLATFORM_CREW: Record<Platform, CrewMember> = {
  macos: member(COLORS.yellow, "amarilla", "normal", "smile", "sprout"),
  windows: member(COLORS.pink, "classic", "normal", "smile", "crown"),
  linux: member(COLORS.purple, "long", "normal", "neutral", "top-hat"),
};

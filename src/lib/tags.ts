// Tags (#salud, @casa) and their colors. A tag is identified by its
// lowercased text, sigil included, so "#Salud" and "#salud" are one tag
// and "#casa" and "@casa" are two.
//
// Colors come from a fixed palette, so every pill stays legible in light
// and dark mode (see .tag-pill in index.css). A tag starts on a palette
// color picked from its name; the Tag colors modal can pin another.

import type { CSSProperties } from "react";
import { linkify } from "./linkify";

export interface TagColor {
  id: string;
  label: string;
  // oklch hue, in degrees
  hue: number;
  // Gray has no hue: its pill is drawn without chroma
  neutral?: boolean;
}

export const TAG_COLORS: TagColor[] = [
  { id: "red", label: "Red", hue: 25 },
  { id: "orange", label: "Orange", hue: 55 },
  { id: "yellow", label: "Yellow", hue: 90 },
  { id: "lime", label: "Lime", hue: 125 },
  { id: "green", label: "Green", hue: 150 },
  { id: "teal", label: "Teal", hue: 185 },
  { id: "cyan", label: "Cyan", hue: 220 },
  { id: "blue", label: "Blue", hue: 255 },
  { id: "indigo", label: "Indigo", hue: 280 },
  { id: "purple", label: "Purple", hue: 305 },
  { id: "pink", label: "Pink", hue: 345 },
  { id: "gray", label: "Gray", hue: 0, neutral: true },
];

const BY_ID = new Map(TAG_COLORS.map((c) => [c.id, c]));

// Gray is only ever chosen, never handed out
const AUTO_COLORS = TAG_COLORS.filter((c) => !c.neutral);

// Chosen colors by tag id; tags not listed keep their automatic color
export type TagColorChoices = Record<string, string>;

export const TAG_COLORS_KEY = "doroTagColors";

export const tagId = (tagText: string): string => tagText.toLowerCase();

/**
 * The color a tag gets before anyone picks one: its name hashed (FNV-1a,
 * which spreads short similar words apart) onto the palette, so it's the
 * same on every task, page and device.
 */
export const defaultTagColor = (id: string): TagColor => {
  let hash = 0x811c9dc5;
  for (const char of id) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return AUTO_COLORS[hash % AUTO_COLORS.length];
};

export const tagColor = (id: string, choices: TagColorChoices): TagColor =>
  BY_ID.get(choices[id] ?? "") ?? defaultTagColor(id);

// The custom properties .tag-pill and .tag-swatch draw a color from
export const tagColorStyle = (color: TagColor): CSSProperties =>
  ({
    "--tag-hue": color.hue,
    "--tag-chroma": color.neutral ? 0 : 1,
  }) as CSSProperties;

/** Stored choices, dropping anything that isn't a tag id → palette id. */
export const parseTagColors = (raw: string | null): TagColorChoices => {
  let parsed: unknown = null;
  try {
    parsed = raw ? JSON.parse(raw) : null;
  } catch {
    parsed = null;
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {};
  }
  const choices: TagColorChoices = {};
  for (const [id, color] of Object.entries(parsed)) {
    if (typeof color === "string" && BY_ID.has(color)) choices[id] = color;
  }
  return choices;
};

/** Pin a tag to a palette color, or (null) hand it back to automatic. */
export const setTagColorChoice = (
  choices: TagColorChoices,
  id: string,
  colorId: string | null
): TagColorChoices => {
  const next = { ...choices };
  if (colorId === null || !BY_ID.has(colorId)) delete next[id];
  else next[id] = colorId;
  return next;
};

export interface TagUsage {
  id: string;
  // The tag as first written, e.g. "#Salud"
  text: string;
  // How many of the texts carry it
  count: number;
}

/**
 * Every tag used in the given texts (task names, subtasks, ...), most
 * used first, then alphabetically by name (# before @). A text counts
 * once per tag however many times it repeats it.
 */
export const collectTags = (texts: Iterable<string>): TagUsage[] => {
  const usage = new Map<string, TagUsage>();
  for (const text of texts) {
    if (!text.includes("#") && !text.includes("@")) continue;
    const seen = new Set<string>();
    for (const segment of linkify(text)) {
      if (segment.type !== "tag" || seen.has(segment.id)) continue;
      seen.add(segment.id);
      const entry = usage.get(segment.id);
      if (entry) entry.count++;
      else usage.set(segment.id, { id: segment.id, text: segment.text, count: 1 });
    }
  }
  return [...usage.values()].sort(
    (a, b) =>
      b.count - a.count ||
      a.id.slice(1).localeCompare(b.id.slice(1)) ||
      (a.id < b.id ? -1 : 1)
  );
};

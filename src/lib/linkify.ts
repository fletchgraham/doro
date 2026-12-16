// Find the links and tags in a task or subtask's text so they can be
// rendered as anchors and pills. Two link forms are recognised: bare URLs
// (http://, https:// or www.) and markdown-style [label](url). Tags are
// Workflowy-style #words and @words. Everything else is plain text.

export type TextSegment =
  | { type: "text"; text: string }
  | { type: "link"; text: string; href: string }
  // `text` is the tag as typed ("#Salud"), `name` what identifies it
  // ("salud"): the same tag in any case gets the same color
  | { type: "tag"; text: string; name: string };

// A markdown link, or a bare URL running to the next whitespace/angle
// bracket. Trailing punctuation is trimmed off bare URLs afterwards.
const LINK_PATTERN =
  /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(?<![\w.@/])(?:https?:\/\/|www\.)[^\s<>]+/gi;

const TRAILING_PUNCTUATION = /[.,;:!?'"]+$/;

const toHref = (url: string): string =>
  /^www\./i.test(url) ? `https://${url}` : url;

/**
 * Trim characters a sentence would hang off the end of a URL: "see
 * https://x.test/a." shouldn't link the full stop, and a closing paren
 * only belongs to the URL if it has a matching opening one inside.
 */
const trimBareUrl = (url: string): string => {
  let trimmed = url;
  for (;;) {
    const before = trimmed;
    trimmed = trimmed.replace(TRAILING_PUNCTUATION, "");
    while (trimmed.endsWith(")")) {
      const opens = (trimmed.match(/\(/g) ?? []).length;
      const closes = (trimmed.match(/\)/g) ?? []).length;
      if (closes <= opens) break;
      trimmed = trimmed.slice(0, -1);
    }
    if (trimmed === before) return trimmed;
  }
};

// A # or @ at the start of a word, then letters/digits (any alphabet),
// with single hyphens or underscores allowed inside: #salud, @casa,
// #año-2026. It needs a letter somewhere, so "#12" and "#1" stay text,
// and it can't sit mid-word or mid-address ("a#b", "me@x.test").
const TAG_PATTERN =
  /(?<![\p{L}\p{N}_&#@/.])[#@](?=[\p{N}_-]*\p{L})[\p{L}\p{N}_]+(?:-[\p{L}\p{N}_]+)*/gu;

const splitTags = (text: string): TextSegment[] => {
  const segments: TextSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(TAG_PATTERN)) {
    const start = match.index;
    if (start > last) segments.push({ type: "text", text: text.slice(last, start) });
    segments.push({
      type: "tag",
      text: match[0],
      name: match[0].slice(1).toLowerCase(),
    });
    last = start + match[0].length;
  }
  if (last < text.length) segments.push({ type: "text", text: text.slice(last) });
  return segments;
};

/**
 * Split text into plain runs, links and tags, in order. Tags are only
 * looked for outside links, so a URL's #fragment is never one.
 */
export const linkify = (text: string): TextSegment[] =>
  splitLinks(text).flatMap((segment) =>
    segment.type === "text" ? splitTags(segment.text) : [segment]
  );

/**
 * A stable hue (degrees, 0-359) for a tag, so an area of life keeps one
 * color everywhere it appears. The name is hashed (FNV-1a, which spreads
 * short similar words far apart) straight onto the color wheel.
 */
export const tagHue = (name: string): number => {
  let hash = 0x811c9dc5;
  for (const char of name) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash % 360;
};

const splitLinks = (text: string): TextSegment[] => {
  const segments: TextSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK_PATTERN)) {
    const [raw, label, mdUrl] = match;
    const start = match.index;
    let linkText: string;
    let href: string;
    let end: number;
    if (mdUrl !== undefined) {
      linkText = label;
      href = mdUrl;
      end = start + raw.length;
    } else {
      const url = trimBareUrl(raw);
      // A bare "www." or "http://" with nothing after it isn't a link
      if (!/^(https?:\/\/|www\.).+/i.test(url)) continue;
      linkText = url;
      href = toHref(url);
      end = start + url.length;
    }
    if (start > last) segments.push({ type: "text", text: text.slice(last, start) });
    segments.push({ type: "link", text: linkText, href });
    last = end;
  }
  if (last < text.length) segments.push({ type: "text", text: text.slice(last) });
  return segments;
};

export const hasLinks = (text: string): boolean =>
  linkify(text).some((s) => s.type === "link");

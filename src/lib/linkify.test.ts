import { expect, test } from "vitest";
import { hasLinks, linkify, tagHue } from "./linkify";

test("plain text is one segment", () => {
  expect(linkify("just a task")).toEqual([{ type: "text", text: "just a task" }]);
  expect(linkify("")).toEqual([]);
  expect(hasLinks("just a task")).toBe(false);
});

test("bare http(s) URLs become links", () => {
  expect(linkify("review https://example.test/pr/1 today")).toEqual([
    { type: "text", text: "review " },
    { type: "link", text: "https://example.test/pr/1", href: "https://example.test/pr/1" },
    { type: "text", text: " today" },
  ]);
  expect(linkify("http://a.test")).toEqual([
    { type: "link", text: "http://a.test", href: "http://a.test" },
  ]);
  expect(hasLinks("see http://a.test")).toBe(true);
});

test("www. URLs link with https", () => {
  expect(linkify("check www.example.test/docs")).toEqual([
    { type: "text", text: "check " },
    { type: "link", text: "www.example.test/docs", href: "https://www.example.test/docs" },
  ]);
});

test("trailing punctuation stays outside the link", () => {
  expect(linkify("read https://a.test/x.")).toEqual([
    { type: "text", text: "read " },
    { type: "link", text: "https://a.test/x", href: "https://a.test/x" },
    { type: "text", text: "." },
  ]);
  expect(linkify("(see https://a.test/x)")).toEqual([
    { type: "text", text: "(see " },
    { type: "link", text: "https://a.test/x", href: "https://a.test/x" },
    { type: "text", text: ")" },
  ]);
  // A balanced paren is part of the URL (wikipedia-style)
  expect(linkify("https://a.test/Foo_(bar)")).toEqual([
    { type: "link", text: "https://a.test/Foo_(bar)", href: "https://a.test/Foo_(bar)" },
  ]);
  expect(linkify("is it https://a.test/x?")).toEqual([
    { type: "text", text: "is it " },
    { type: "link", text: "https://a.test/x", href: "https://a.test/x" },
    { type: "text", text: "?" },
  ]);
});

test("markdown links use their label", () => {
  expect(linkify("fix [the bug](https://a.test/issues/7) first")).toEqual([
    { type: "text", text: "fix " },
    { type: "link", text: "the bug", href: "https://a.test/issues/7" },
    { type: "text", text: " first" },
  ]);
});

test("several links in one text", () => {
  const segments = linkify("https://a.test and [b](https://b.test) and www.c.test");
  expect(segments.filter((s) => s.type === "link").map((s) => s.href)).toEqual([
    "https://a.test",
    "https://b.test",
    "https://www.c.test",
  ]);
});

test("a bare scheme or www. alone is not a link", () => {
  expect(hasLinks("https://")).toBe(false);
  expect(hasLinks("www.")).toBe(false);
  expect(hasLinks("javascript:alert(1)")).toBe(false);
  expect(hasLinks("[x](javascript:alert(1))")).toBe(false);
});

test("#tags and @tags become tag segments", () => {
  expect(linkify("#salud correr 5k")).toEqual([
    { type: "tag", text: "#salud", name: "salud" },
    { type: "text", text: " correr 5k" },
  ]);
  expect(linkify("llamar a mamá #Familia @casa")).toEqual([
    { type: "text", text: "llamar a mamá " },
    { type: "tag", text: "#Familia", name: "familia" },
    { type: "text", text: " " },
    { type: "tag", text: "@casa", name: "casa" },
  ]);
});

test("tags take accents, digits, underscores and inner hyphens", () => {
  expect(linkify("#año-2026, #diseño_web.")).toEqual([
    { type: "tag", text: "#año-2026", name: "año-2026" },
    { type: "text", text: ", " },
    { type: "tag", text: "#diseño_web", name: "diseño_web" },
    { type: "text", text: "." },
  ]);
  expect(linkify("(#trabajo)")).toEqual([
    { type: "text", text: "(" },
    { type: "tag", text: "#trabajo", name: "trabajo" },
    { type: "text", text: ")" },
  ]);
});

test("things that only look like tags stay text", () => {
  for (const text of [
    "issue #12",
    "# heading",
    "a#b",
    "me@example.test",
    "meet @ 3pm",
    "C# and F#",
    "##doble",
  ]) {
    expect(linkify(text)).toEqual([{ type: "text", text }]);
  }
});

test("a URL's fragment is not a tag", () => {
  expect(linkify("https://workflowy.com/#/abc123 #work")).toEqual([
    {
      type: "link",
      text: "https://workflowy.com/#/abc123",
      href: "https://workflowy.com/#/abc123",
    },
    { type: "text", text: " " },
    { type: "tag", text: "#work", name: "work" },
  ]);
  expect(linkify("[docs](https://a.test/x#intro)")).toEqual([
    { type: "link", text: "docs", href: "https://a.test/x#intro" },
  ]);
  expect(hasLinks("#work only")).toBe(false);
});

test("a tag keeps its hue whatever its case, and tags differ", () => {
  expect(linkify("#Salud")[0]).toMatchObject({ name: "salud" });
  const names = ["salud", "trabajo", "familia", "casa", "finanzas", "aprender"];
  const hues = names.map(tagHue);
  expect(hues).toEqual(names.map(tagHue));
  for (const hue of hues) {
    expect(Number.isInteger(hue)).toBe(true);
    expect(hue).toBeGreaterThanOrEqual(0);
    expect(hue).toBeLessThan(360);
  }
  expect(new Set(hues).size).toBe(names.length);
});

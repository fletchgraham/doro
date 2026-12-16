import { describe, expect, it } from "vitest";
import {
  TAG_COLORS,
  collectTags,
  defaultTagColor,
  parseTagColors,
  setTagColorChoice,
  tagColor,
} from "./tags";

describe("tag colors", () => {
  it("gives a tag the same palette color every time, never gray", () => {
    for (const id of ["#salud", "#trabajo", "#familia", "@casa", "#año-2026"]) {
      const color = defaultTagColor(id);
      expect(defaultTagColor(id)).toBe(color);
      expect(TAG_COLORS).toContain(color);
      expect(color.neutral).toBeUndefined();
    }
  });

  it("uses a chosen color over the automatic one", () => {
    expect(tagColor("#salud", { "#salud": "green" }).id).toBe("green");
    expect(tagColor("#salud", { "#salud": "gray" }).neutral).toBe(true);
    expect(tagColor("#salud", { "#otro": "green" })).toBe(
      defaultTagColor("#salud")
    );
  });

  it("falls back to automatic for a color that's no longer in the palette", () => {
    expect(tagColor("#salud", { "#salud": "chartreuse" })).toBe(
      defaultTagColor("#salud")
    );
  });

  it("pins and unpins a tag without touching the others", () => {
    const pinned = setTagColorChoice({ "#a": "red" }, "#b", "blue");
    expect(pinned).toEqual({ "#a": "red", "#b": "blue" });
    expect(setTagColorChoice(pinned, "#a", null)).toEqual({ "#b": "blue" });
    expect(setTagColorChoice(pinned, "#b", "nope")).toEqual({ "#a": "red" });
  });
});

describe("parseTagColors", () => {
  it("reads stored choices", () => {
    expect(parseTagColors(JSON.stringify({ "#salud": "green" }))).toEqual({
      "#salud": "green",
    });
  });

  it("drops unknown colors and survives junk", () => {
    expect(
      parseTagColors(JSON.stringify({ "#a": "green", "#b": "mauve", "#c": 3 }))
    ).toEqual({ "#a": "green" });
    expect(parseTagColors(null)).toEqual({});
    expect(parseTagColors("{nope")).toEqual({});
    expect(parseTagColors(JSON.stringify(["green"]))).toEqual({});
  });
});

describe("collectTags", () => {
  it("counts the texts each tag appears in, most used first", () => {
    expect(
      collectTags([
        "Correr 5k #salud",
        "Estirar #Salud #salud",
        "Llamar a mamá #familia @casa",
        "sin etiquetas",
        "Pagar #finanzas https://a.test/#frag",
      ])
    ).toEqual([
      { id: "#salud", text: "#salud", count: 2 },
      { id: "@casa", text: "@casa", count: 1 },
      { id: "#familia", text: "#familia", count: 1 },
      { id: "#finanzas", text: "#finanzas", count: 1 },
    ]);
  });

  it("keeps #tag and @tag apart", () => {
    expect(collectTags(["#casa", "@casa"]).map((t) => t.id)).toEqual([
      "#casa",
      "@casa",
    ]);
  });

  it("finds nothing in plain text", () => {
    expect(collectTags(["issue #12", "me@example.test", ""])).toEqual([]);
  });
});

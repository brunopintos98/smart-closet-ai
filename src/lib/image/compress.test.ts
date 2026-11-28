import { describe, expect, it } from "vitest";
import { fitWithin } from "./compress";

describe("fitWithin", () => {
  it("scales the longest side down to the limit and keeps the ratio", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1024, height: 768 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 768, height: 1024 });
  });

  it("never upscales small images", () => {
    expect(fitWithin(600, 400)).toEqual({ width: 600, height: 400 });
  });
});

import { expandBox } from "./crop";

describe("expandBox", () => {
  it("adds a margin on every side", () => {
    expect(expandBox({ x: 100, y: 100, width: 200, height: 100 }, { width: 1000, height: 1000 }, 0.1)).toEqual({
      x: 80,
      y: 90,
      width: 240,
      height: 120,
    });
  });

  it("never leaves the image", () => {
    expect(expandBox({ x: 0, y: 950, width: 500, height: 50 }, { width: 500, height: 1000 })).toEqual({
      x: 0,
      y: 946,
      width: 500,
      height: 54,
    });
  });
});

import { describe, expect, it } from "vitest";
import { attachPhotos } from "./photos.ts";
import { seedListings } from "./seed-data.ts";

describe("attachPhotos", () => {
  const homes = attachPhotos(seedListings);

  it("gives every home an exterior and two interiors with credits", () => {
    for (const home of homes) {
      expect(home.photos).toHaveLength(3);
      for (const photo of home.photos) {
        expect(photo.src).toMatch(/^https:\/\/upload\.wikimedia\.org\/.+\{w\}px-/);
        expect(photo.credit).not.toBe("");
        expect(photo.license).not.toBe("");
        expect(photo.alt).toContain(home.title);
      }
    }
  });

  it("does not reuse an exterior between homes of the same type", () => {
    const exteriors = homes.map((home) => home.photos[0]!.src);
    expect(new Set(exteriors).size).toBe(exteriors.length);
  });
});

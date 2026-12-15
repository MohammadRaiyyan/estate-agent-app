import type { Listing, Photo } from "@estate/shared/schemas";
import catalog from "./seed-photos.json" with { type: "json" };
import type { SeedListing } from "./seed-data.ts";

type CatalogPhoto = Omit<Photo, "alt">;
const exteriors: Record<Listing["propertyType"], CatalogPhoto[]> = catalog.exterior;
const interiors: CatalogPhoto[] = catalog.interior;

/** Gives each listing an exterior for its type and two interiors, spread evenly over the catalog. */
export function attachPhotos(listings: SeedListing[]): Listing[] {
  const usedByType = new Map<string, number>();
  return listings.map((listing, index) => {
    const pool = exteriors[listing.propertyType];
    const nth = usedByType.get(listing.propertyType) ?? 0;
    usedByType.set(listing.propertyType, nth + 1);
    const exterior = pool[nth % pool.length]!;
    const [first, second] = [
      interiors[(index * 2) % interiors.length]!,
      interiors[(index * 2 + 1) % interiors.length]!,
    ];
    return {
      ...listing,
      photos: [
        { ...exterior, alt: `Outside ${listing.title}` },
        { ...first, alt: `Inside ${listing.title}` },
        { ...second, alt: `Another room in ${listing.title}` },
      ],
    };
  });
}

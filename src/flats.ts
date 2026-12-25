import rawData from "./data.json";
import rawNeighborhoods from "./neighborhoods.json";
import type { Neighborhoods, Output } from "./types.ts";

const data: Output = rawData;
const neighborhoods: Neighborhoods = rawNeighborhoods.neighborhoods;

interface Bucket {
  plz: string;
  price: number;
  size: number;
  count: number;
}

// Flatten plz -> price -> size -> count.
const buckets: Bucket[] = Object.entries(data["postal-codes"]).flatMap(([plz, byPrice]) =>
  Object.entries(byPrice).flatMap(([price, bySize]) =>
    Object.entries(bySize).map(([size, count]) => ({ plz, price: Number(price), size: Number(size), count })),
  ),
);

export const days = data.days;

export const priceRange = {
  min: Math.min(...buckets.map((bucket) => bucket.price)),
  max: Math.max(...buckets.map((bucket) => bucket.price)),
};

export const sizeRange = {
  min: Math.min(...buckets.map((bucket) => bucket.size)),
  max: Math.max(...buckets.map((bucket) => bucket.size)),
};

export const neighborhoodCount = Object.keys(neighborhoods).length;

function neighborhoodPostalCodes(name: string): string[] {
  return neighborhoods[name]?.postalCodes ?? [];
}

export function postalCodesOf(names: Iterable<string>): Set<string> {
  return new Set([...names].flatMap(neighborhoodPostalCodes));
}

// A flat matches when its plz is one of postalCodes. Postal codes can overlap several
// neighborhoods, so a flat may be counted for a neighborhood it isn't actually in.
export function countMatching(maxPrice: number, minSize: number, postalCodes: Set<string>): number {
  return buckets
    .filter((bucket) => bucket.price <= maxPrice && bucket.size >= minSize && postalCodes.has(bucket.plz))
    .reduce((sum, bucket) => sum + bucket.count, 0);
}

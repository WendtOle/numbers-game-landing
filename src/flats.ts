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

export interface Neighborhood {
  name: string;
  postalCodes: string[];
}

export interface District {
  name: string;
  neighborhoods: Neighborhood[];
}

// Flatten plz -> price -> size -> count.
const buckets: Bucket[] = Object.entries(data["postal-codes"]).flatMap(([plz, byPrice]) =>
  Object.entries(byPrice).flatMap(([price, bySize]) =>
    Object.entries(bySize).map(([size, count]) => ({ plz, price: Number(price), size: Number(size), count })),
  ),
);

export const days = data.days;
export const totalFlats = buckets.reduce((sum, bucket) => sum + bucket.count, 0);

export const priceRange = {
  min: Math.min(...buckets.map((bucket) => bucket.price)),
  max: Math.max(...buckets.map((bucket) => bucket.price)),
};

export const sizeRange = {
  min: Math.min(...buckets.map((bucket) => bucket.size)),
  max: Math.max(...buckets.map((bucket) => bucket.size)),
};

// Districts and their neighborhoods, both sorted by name.
export const districts: District[] = Object.entries(
  Object.entries(neighborhoods).reduce<Record<string, Neighborhood[]>>(
    (byDistrict, [name, { district, postalCodes }]) => {
      (byDistrict[district] ??= []).push({ name, postalCodes });
      return byDistrict;
    },
    {},
  ),
)
  .map(([name, neighborhoods]) => ({
    name,
    neighborhoods: neighborhoods.sort((a, b) => a.name.localeCompare(b.name, "de")),
  }))
  .sort((a, b) => a.name.localeCompare(b.name, "de"));

export const neighborhoodNames = districts.flatMap((district) => district.neighborhoods.map(({ name }) => name));

export function postalCodesOf(names: Iterable<string>): Set<string> {
  return new Set([...names].flatMap((name) => neighborhoods[name]?.postalCodes ?? []));
}

// A flat matches when its plz is one of postalCodes. Postal codes can overlap several
// neighborhoods, so a flat may be counted for a neighborhood it isn't actually in.
export function countMatching(maxPrice: number, minSize: number, postalCodes: Set<string>): number {
  return buckets
    .filter((bucket) => bucket.price <= maxPrice && bucket.size >= minSize && postalCodes.has(bucket.plz))
    .reduce((sum, bucket) => sum + bucket.count, 0);
}

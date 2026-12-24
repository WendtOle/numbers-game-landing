import rawData from "./data.json";
import type { Output } from "./types.ts";

const data: Output = rawData;

interface Bucket {
  price: number;
  size: number;
  count: number;
}

// Flatten plz -> price -> size -> count; the app doesn't filter by plz.
const buckets: Bucket[] = Object.values(data["postal-codes"]).flatMap((byPrice) =>
  Object.entries(byPrice).flatMap(([price, bySize]) =>
    Object.entries(bySize).map(([size, count]) => ({ price: Number(price), size: Number(size), count })),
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

export function countMatching(maxPrice: number, minSize: number): number {
  return buckets
    .filter((bucket) => bucket.price <= maxPrice && bucket.size >= minSize)
    .reduce((sum, bucket) => sum + bucket.count, 0);
}

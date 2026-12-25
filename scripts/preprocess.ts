import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Counts, Output } from "../src/types.ts";
import { type Flat, parseDecimal, plzOf, validateInput } from "./validateInput.ts";

const rootDir = path.resolve(import.meta.dirname, "..");
const inputPath = path.join(rootDir, "data", "data.json");
const outputPath = path.join(rootDir, "src", "data.json");

const PRICE_STEP = 50;
const SIZE_STEP = 5;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function quantize(value: number, step: number): number {
  return Math.round(value / step) * step;
}

// Flats that need a WBS (Wohnberechtigungsschein) are left out of the counts.
function countFlats(flats: Flat[]): { counts: Counts; counted: number; wbs: number; skipped: number } {
  const counts: Counts = {};
  let counted = 0;
  let wbs = 0;
  let skipped = 0;

  for (const flat of flats) {
    if (flat.isWbs === true) {
      wbs++;
      continue;
    }
    const priceValue = parseDecimal(flat.price);
    const sizeValue = parseDecimal(flat.size);
    if (priceValue === undefined || sizeValue === undefined) {
      skipped++;
      continue;
    }
    const price = String(quantize(priceValue, PRICE_STEP));
    const size = String(quantize(sizeValue, SIZE_STEP));

    const byPrice = (counts[plzOf(flat)] ??= {});
    const bySize = (byPrice[price] ??= {});
    bySize[size] = (bySize[size] ?? 0) + 1;
    counted++;
  }

  return { counts, counted, wbs, skipped };
}

function daysSeen(flats: Flat[]): number {
  const timeStamps = flats.flatMap((flat) => (flat.timeStamp === undefined ? [] : [flat.timeStamp]));
  if (timeStamps.length === 0) throw new Error("No flat has a timeStamp value");
  return Math.round((Math.max(...timeStamps) - Math.min(...timeStamps)) / MS_PER_DAY);
}

async function main(): Promise<void> {
  const flats = validateInput(JSON.parse(await readFile(inputPath, "utf8")));
  const { counts, counted, wbs, skipped } = countFlats(flats);
  const output: Output = { days: daysSeen(flats), "postal-codes": counts };

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, JSON.stringify(output, null, 2) + "\n");

  console.log(
    `Wrote ${path.relative(rootDir, outputPath)}: ${counted} flats in ${Object.keys(counts).length} plz over ${output.days} days`,
  );
  if (wbs > 0) console.log(`Left out ${wbs} flats that need a WBS`);
  if (skipped > 0) console.warn(`Skipped ${skipped} flats without price or size`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});

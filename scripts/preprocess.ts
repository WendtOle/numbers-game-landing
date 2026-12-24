import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const rootDir = path.resolve(import.meta.dirname, "..");
const inputPath = path.join(rootDir, "data", "data.json");
const outputPath = path.join(rootDir, "src", "data.json");

async function main(): Promise<void> {
  // TODO: read and transform inputPath; for now just write an empty JSON object.
  const output = {};

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, JSON.stringify(output, null, 2) + "\n");
  console.log(`Wrote ${path.relative(rootDir, outputPath)} (source: ${path.relative(rootDir, inputPath)})`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});

// Shape of src/data.json, written by scripts/preprocess.ts.

// plz -> price -> size -> number of flats
export type Counts = Record<string, Record<string, Record<string, number>>>;

export interface Output {
  // Number of days between the earliest and latest timeStamp.
  days: number;
  "postal-codes": Counts;
}

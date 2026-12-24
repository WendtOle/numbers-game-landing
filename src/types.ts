// Shape of src/data.json, written by scripts/preprocess.ts.

// plz -> price -> size -> number of flats
export type Counts = Record<string, Record<string, Record<string, number>>>;

export interface Output {
  // Number of days between the earliest and latest timeStamp.
  days: number;
  "postal-codes": Counts;
}

// Shape of the "neighborhoods" object in src/neighborhoods.json:
// neighborhood name -> district and the postal codes overlapping it
// (at least 5% of a postal code's area lies inside the neighborhood).
export type Neighborhoods = Record<string, { district: string; postalCodes: string[] }>;

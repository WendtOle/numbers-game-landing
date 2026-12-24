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

// Shape of src/map.json: SVG paths in a width x height coordinate space.
export interface MapData {
  width: number;
  height: number;
  districts: {
    name: string;
    // [x0, y0, x1, y1]
    bounds: number[];
    // [x, y] of the point to put the name at
    label: number[];
    path: string;
    // label: [x, y] of the point to put the name at
    neighborhoods: { name: string; label: number[]; path: string }[];
  }[];
}

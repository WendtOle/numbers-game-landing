// Validation of the fixed input format of data/data.json.

// Input: { [id]: Flat }, where every flat's `id` equals its key.
export interface Flat {
  address: string;
  area: string;
  id: string;
  price: string;
  rooms: string;
  size: string;
  url: string;
  postalCode?: string;
  isWbs?: boolean;
  forStudents?: boolean;
  timeStamp?: number;
  firstSeen?: number;
  lastSeen?: number;
  message_id?: number;
}

type FieldType = "string" | "number" | "boolean";

const REQUIRED_FIELDS: Record<string, FieldType> = {
  address: "string",
  area: "string",
  id: "string",
  price: "string",
  rooms: "string",
  size: "string",
  url: "string",
};

const OPTIONAL_FIELDS: Record<string, FieldType> = {
  postalCode: "string",
  isWbs: "boolean",
  forStudents: "boolean",
  timeStamp: "number",
  firstSeen: "number",
  lastSeen: "number",
  message_id: "number",
};

// Decimal numbers use either "," or "." as separator, e.g. "1497,53" or "918.48".
const DECIMAL = /^\d+(?:[.,]\d+)?$/;
// Placeholders the scrapers write when price or size is unknown.
const MISSING_VALUES = new Set(["\n", "NaN"]);
const PLZ = /^\d{5}$/;
const PLZ_IN_ADDRESS = /\b\d{5}\b/g;

export class FormatError extends Error {
  constructor(location: string, message: string) {
    super(`${location}: ${message}`);
    this.name = "FormatError";
  }
}

function typeOf(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeOf(value) === "object";
}

function validateFlat(key: string, value: unknown): Flat {
  const location = `entry "${key}"`;
  if (!isPlainObject(value)) {
    throw new FormatError(location, `expected an object, got ${typeOf(value)}`);
  }

  for (const [field, type] of Object.entries(REQUIRED_FIELDS)) {
    if (!(field in value)) throw new FormatError(location, `missing field "${field}"`);
    if (typeOf(value[field]) !== type) {
      throw new FormatError(location, `field "${field}" must be a ${type}, got ${typeOf(value[field])}`);
    }
  }
  for (const [field, fieldValue] of Object.entries(value)) {
    if (field in REQUIRED_FIELDS) continue;
    const type = OPTIONAL_FIELDS[field];
    if (type === undefined) throw new FormatError(location, `unknown field "${field}"`);
    if (typeOf(fieldValue) !== type) {
      throw new FormatError(location, `field "${field}" must be a ${type}, got ${typeOf(fieldValue)}`);
    }
  }

  const flat = value as unknown as Flat;
  if (flat.id !== key) {
    throw new FormatError(location, `field "id" must equal the entry key, got "${flat.id}"`);
  }
  for (const field of ["price", "size"] as const) {
    const fieldValue = flat[field];
    if (!DECIMAL.test(fieldValue) && !MISSING_VALUES.has(fieldValue)) {
      throw new FormatError(location, `field "${field}" is not a decimal number: ${JSON.stringify(fieldValue)}`);
    }
  }
  const plzInAddress = flat.address.match(PLZ_IN_ADDRESS) ?? [];
  if (plzInAddress.length !== 1) {
    throw new FormatError(location, `field "address" must contain exactly one plz: "${flat.address}"`);
  }
  if (flat.postalCode !== undefined) {
    if (!PLZ.test(flat.postalCode)) {
      throw new FormatError(location, `field "postalCode" is not a plz: "${flat.postalCode}"`);
    }
    if (flat.postalCode !== plzInAddress[0]) {
      throw new FormatError(location, `field "postalCode" does not match plz in address "${flat.address}"`);
    }
  }

  return flat;
}

export function validateInput(input: unknown): Flat[] {
  if (!isPlainObject(input)) {
    throw new FormatError("root", `expected an object of flats keyed by id, got ${typeOf(input)}`);
  }
  return Object.entries(input).map(([key, value]) => validateFlat(key, value));
}

export function parseDecimal(value: string): number | undefined {
  return MISSING_VALUES.has(value) ? undefined : Number(value.replace(",", "."));
}

export function plzOf(flat: Flat): string {
  // validateFlat guarantees exactly one plz in the address.
  return flat.postalCode ?? flat.address.match(PLZ_IN_ADDRESS)![0];
}

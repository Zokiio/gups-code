const COMPACT_UUID = /^[0-9a-f]{32}$/i;
const HYPHENATED_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function canonicalUuid(value: string): string {
  if (typeof value !== "string") return value;
  if (HYPHENATED_UUID.test(value)) return value.toLowerCase();
  if (COMPACT_UUID.test(value)) {
    const lower = value.toLowerCase();
    return `${lower.slice(0, 8)}-${lower.slice(8, 12)}-${lower.slice(12, 16)}-${lower.slice(16, 20)}-${lower.slice(20)}`;
  }
  return value;
}

/** Web Crypto exposes getRandomValues, but not randomUUID, on a private HTTP origin. */
export function randomUuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  return canonicalUuid(Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(""));
}

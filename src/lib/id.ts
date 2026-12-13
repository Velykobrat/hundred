export function createId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();

  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** UUIDs carry the token in their first 32 bits; older IDs use FNV-1a. */
export function getVisualToken(id: string): number {
  if (UUID_PATTERN.test(id)) return parseInt(id.slice(0, 8), 16);
  let hash = 2166136261;
  for (let index = 0; index < id.length; index++) hash = Math.imul(hash ^ id.charCodeAt(index), 16777619);
  return hash >>> 0;
}

/** Preserve only the visual token; the remaining 90 random bits identify the clone. */
export function createCloneId(sourceId: string, nextId: () => string = createId): string {
  const fresh = nextId();
  if (!UUID_V4_PATTERN.test(fresh)) throw new Error("Некоректний ідентифікатор копії.");
  return getVisualToken(sourceId).toString(16).padStart(8, "0") + fresh.slice(8).toLowerCase();
}

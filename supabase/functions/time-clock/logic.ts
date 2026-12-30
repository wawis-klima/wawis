// WAWIS 15.62 — rejestrator godzin: sprawdzenie żądania z iPada (czyste funkcje, testowane w Node).

export const MAX_BODY_LENGTH = 2000;
// 15.75: zdjęcie przy odbiciu — mały JPEG z iPada zapisany jako base64.
export const MAX_PHOTO_BODY_LENGTH = 400_000;
export const MAX_PHOTO_BYTES = 280_000;
export const PHOTO_BUCKET = "work-time-photos";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type TimeClockRequest =
  | { ok: true; rpc: "work_time_kiosk_state_v1562"; args: { p_key: string } }
  | { ok: true; rpc: "work_time_punch_v1562"; args: { p_key: string; p_card: string; p_client_id: string; p_at: string | null; p_offline: boolean } }
  | { ok: true; rpc: "work_time_photo_claim_v1575"; args: { p_key: string; p_client_id: string }; image: Uint8Array }
  | { ok: true; rpc: "work_time_photos_due_v1575"; args: Record<string, never> }
  | { ok: false; status: number; error: string };

const fail = (status: number, error: string): TimeClockRequest => ({ ok: false, status, error });

// Tylko prawdziwy JPEG o rozsądnym rozmiarze; wszystko inne odrzucamy przed bazą i miejscem na pliki.
export function decodeJpeg(value: unknown): Uint8Array | null {
  if (typeof value !== "string" || !/^[A-Za-z0-9+/]{100,}={0,2}$/.test(value)) return null;
  let binary = "";
  try { binary = atob(value); } catch { return null; }
  if (binary.length > MAX_PHOTO_BYTES) return null;
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff ? bytes : null;
}

export function parseRequest(raw: string): TimeClockRequest {
  if (raw.length > (raw.includes('"action":"photo"') ? MAX_PHOTO_BODY_LENGTH : MAX_BODY_LENGTH)) return fail(413, "Żądanie jest za długie.");
  let body: Record<string, unknown> | null = null;
  try { body = JSON.parse(raw); } catch { body = null; }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail(400, "Nieprawidłowe żądanie.");
  if (body.action !== "photo" && raw.length > MAX_BODY_LENGTH) return fail(413, "Żądanie jest za długie.");
  // Kasowanie wywołuje nocne zadanie bazy. Bez klucza, bo potrafi tylko jedno: usunąć zdjęcia, którym minęło 30 dni.
  if (body.action === "purge") return { ok: true, rpc: "work_time_photos_due_v1575", args: {} };
  const key = typeof body.key === "string" ? body.key : "";
  if (!/^[0-9a-f]{64}$/.test(key)) return fail(401, "To urządzenie nie jest rejestratorem.");
  if (body.action === "state") return { ok: true, rpc: "work_time_kiosk_state_v1562", args: { p_key: key } };
  if (body.action === "photo") {
    if (typeof body.clientId !== "string" || !UUID.test(body.clientId)) return fail(422, "Brak numeru próby.");
    const image = decodeJpeg(body.image);
    if (!image) return fail(422, "Nieprawidłowe zdjęcie.");
    return { ok: true, rpc: "work_time_photo_claim_v1575", args: { p_key: key, p_client_id: body.clientId }, image };
  }
  if (body.action !== "punch") return fail(400, "Nieobsługiwane żądanie.");
  const card = typeof body.card === "string" ? body.card.replace(/[^0-9A-Za-z]/g, "").toUpperCase() : "";
  if (!/^[0-9A-Z]{4,40}$/.test(card)) return fail(422, "Nieprawidłowy odczyt breloka.");
  const clientId = typeof body.clientId === "string" ? body.clientId : "";
  if (!UUID.test(clientId)) return fail(422, "Brak numeru próby.");
  const at = typeof body.at === "string" && !Number.isNaN(Date.parse(body.at)) ? new Date(body.at).toISOString() : null;
  return { ok: true, rpc: "work_time_punch_v1562", args: { p_key: key, p_card: card, p_client_id: clientId, p_at: at, p_offline: body.offline === true } };
}

// Błąd bazy → odpowiedź dla iPada. „retry” = odbicie zostaje w kolejce i zostanie ponowione.
export function describeDatabaseError(error: { code?: string; message?: string }): { status: number; error: string; retry: boolean } {
  if (error?.code === "28000") return { status: 401, error: "To urządzenie nie jest rejestratorem.", retry: false };
  if (error?.code === "22023") return { status: 422, error: String(error.message || "Nieprawidłowe odbicie."), retry: false };
  return { status: 503, error: "Usługa chwilowo niedostępna.", retry: true };
}

// 15.75: co zrobić z odpowiedzią bazy o zdjęciu albo o kasowaniu. Miejsce na pliki podstawiane w testach.
type Failure = { message?: string } | null;
export type PhotoStore = {
  upload: (path: string, image: Uint8Array) => Promise<{ error: Failure }>;
  remove: (paths: string[]) => Promise<{ error: Failure }>;
  due: () => Promise<string[]>;
  purged: (paths: string[]) => Promise<{ error: Failure }>;
};

export async function savePhoto(claim: { path?: string; drop?: boolean } | null, image: Uint8Array, store: PhotoStore) {
  if (!claim?.path) return { status: 200, body: { ok: true, saved: false } };
  const { error } = await store.upload(claim.path, image);
  // iPad ponowi z tym samym numerem, a baza odda to samo miejsce — plik się nie zdubluje.
  return error ? { status: 503, body: { error: "Usługa chwilowo niedostępna.", retry: true } } : { status: 200, body: { ok: true, saved: true } };
}

export async function purgePhotos(first: string[], store: PhotoStore, maxBatches = 20) {
  let removed = 0;
  let paths = first;
  for (let batch = 0; paths.length && batch < maxBatches; batch += 1) {
    if ((await store.remove(paths)).error || (await store.purged(paths)).error) return { status: 503, body: { error: "Usługa chwilowo niedostępna.", retry: true } };
    removed += paths.length;
    paths = await store.due();
  }
  return { status: 200, body: { ok: true, removed } };
}

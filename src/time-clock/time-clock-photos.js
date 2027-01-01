// WAWIS 15.75 — zdjęcia czekające na wysłanie z iPada. Osobna mała baza: lista odbić w localStorage zostaje lekka i pewna.
// Otwierana bez numeru wersji (zasada WAWIS). Gdy baza iPada zawiedzie, zdjęcia czekają tylko w pamięci — odbicia i tak są bezpieczne.
const DB_NAME = 'wawis-time-clock-photos-v1575';
const STORE = 'photos';
export const PHOTO_KEEP_MS = 7 * 86_400_000; // tak długo serwer przyjmuje spóźnione zdjęcia (same odbicia: 31 dni)
const MAX_PHOTOS = 200;

const request = (pending) => new Promise((resolve, reject) => { pending.onsuccess = () => resolve(pending.result); pending.onerror = () => reject(pending.error); });

export function createPhotoQueue({ factory = globalThis.indexedDB } = {}) {
  const memory = new Map();
  let opening = null;
  const open = () => {
    opening ||= new Promise((resolve, reject) => {
      if (!factory) { reject(new Error('no-indexeddb')); return; }
      const pending = factory.open(DB_NAME);
      pending.onupgradeneeded = () => pending.result.createObjectStore(STORE, { keyPath: 'clientId' });
      pending.onsuccess = () => resolve(pending.result);
      pending.onerror = () => reject(pending.error);
    });
    return opening.catch((error) => { opening = null; throw error; });
  };
  const store = async (mode, action) => {
    const transaction = (await open()).transaction(STORE, mode);
    const done = new Promise((resolve, reject) => { transaction.oncomplete = resolve; transaction.onerror = () => reject(transaction.error); transaction.onabort = () => reject(transaction.error); });
    const result = await request(action(transaction.objectStore(STORE)));
    await done;
    return result;
  };
  return {
    async put(photo) { try { await store('readwrite', (photos) => photos.put(photo)); } catch { memory.set(photo.clientId, photo); } },
    async remove(clientId) { memory.delete(clientId); try { await store('readwrite', (photos) => photos.delete(clientId)); } catch { /* spróbujemy przy następnym odczycie */ } },
    /** Od najstarszego. Stare i nadmiarowe kasujemy od razu, żeby twarze nie zostawały na iPadzie. */
    async list(now = Date.now()) {
      let saved = [];
      try { saved = await store('readonly', (photos) => photos.getAll()); } catch { saved = []; }
      const all = [...saved, ...memory.values()].sort((left, right) => String(left.at).localeCompare(String(right.at)));
      const fresh = all.filter((photo) => now - new Date(photo.at).getTime() < PHOTO_KEEP_MS).slice(-MAX_PHOTOS);
      for (const photo of all) if (!fresh.includes(photo)) await this.remove(photo.clientId);
      return fresh;
    },
  };
}

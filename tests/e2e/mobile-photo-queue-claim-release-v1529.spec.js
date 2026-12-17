import { devices, expect, test } from '@playwright/test';
import { WORKER, loginWithoutReset, resetMockSupabase } from './mock-helpers.js';

// WAWIS 15.29: przebieg kolejki zdjęć przerwany tuż po przejęciu zdjęcia (restart efektu w App.jsx, np. po zmianie
// licznika kolejki) zostawiał zdjęcie jako „Wysyłanie” z blokadą 3 min. Stara tabliczka z błędem nie była wtedy
// uzgadniana z kopią na serwerze (niestabilny `mobile-resilience` w CI 15.26, odtworzone lokalnie 2/10).

const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
const MOCK_STORE_KEY = 'klima-mock-supabase-store-v3';
const QUEUE_DB = 'wawis-mobile-photo-queue';
const QUEUE_STORE = 'queued-photos';

test.use(iphone14);

async function readQueue(page) {
  return page.evaluate(({ dbName, storeName }) => new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(storeName)) { db.close(); resolve([]); return; }
      const all = db.transaction(storeName, 'readonly').objectStore(storeName).getAll();
      all.onsuccess = () => { db.close(); resolve(all.result.map((item) => ({ id: item.id, status: item.upload_status, lease: item.lease_until || '' }))); };
      all.onerror = () => { db.close(); reject(all.error); };
    };
  }), { dbName: QUEUE_DB, storeName: QUEUE_STORE });
}

async function putQueueRecord(page, record) {
  await page.evaluate(({ dbName, storeName, item }) => new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction(storeName, 'readwrite');
      transaction.objectStore(storeName).put({ ...item, local_file: new Blob([item.id], { type: 'image/jpeg' }) });
      transaction.oncomplete = () => { db.close(); resolve(); };
      transaction.onerror = () => { db.close(); reject(transaction.error); };
    };
  }), { dbName: QUEUE_DB, storeName: QUEUE_STORE, item: record });
}

test.describe('@mobile 15.29 kolejka zdjęć — przerwany przebieg', () => {
  test('przerwany przebieg oddaje przejęte zdjęcie od razu (bez 3 min „Wysyłanie”)', async ({ page }) => {
    await page.goto('/');
    const result = await page.evaluate(async ({ dbName, storeName }) => {
      const queue = await import('/src/mobile791/modules/photo-offline-queue.js');
      const photos = await import('/src/mobile791/modules/photos.js');
      await queue.listPhotoQueueItems(); // otwiera bazę kolejki tak jak aplikacja (bez numeru wersji)
      const base = {
        job_id: 'probe-job-1529',
        uploaded_by: 'probe-user-1529',
        user_id: 'probe-user-1529',
        uploader_name: 'Próba',
        created_at: '2026-12-17T10:00:00.000Z',
        local_file_name: 'probe.jpg',
        local_file_type: 'image/jpeg',
        local_file_last_modified: Date.now(),
        upload_key: 'probe-key',
        unit_key: 'probe-unit',
        file_fingerprint: 'probe-fingerprint',
        retry_count: 0,
      };
      const records = [
        { ...base, id: 'probe-local-1529', upload_status: 'local', upload_status_label: 'Zapisano na telefonie', planned_storage_path: 'probe-job-1529/a.jpg', storage_path: 'probe-job-1529/a.jpg' },
        { ...base, id: 'probe-error-1529', upload_key: 'probe-key-2', upload_status: 'error', upload_status_label: 'Błąd wysyłania', upload_error: 'Stary błąd', planned_storage_path: 'probe-job-1529/b.jpg', storage_path: 'probe-job-1529/b.jpg' },
      ];
      await new Promise((resolve, reject) => {
        const request = indexedDB.open(dbName);
        request.onsuccess = () => {
          const db = request.result;
          const transaction = db.transaction(storeName, 'readwrite');
          for (const record of records) transaction.objectStore(storeName).put({ ...record, local_file: new Blob([record.id], { type: 'image/jpeg' }) });
          transaction.oncomplete = () => { db.close(); resolve(); };
          transaction.onerror = () => reject(transaction.error);
        };
        request.onerror = () => reject(request.error);
      });

      // Sesja kolejki „kończy się” w trakcie sprawdzania serwera — jak restart efektu po zmianie licznika kolejki.
      const runOnce = async () => {
        let cancelled = false;
        const chain = {
          select() { return chain; },
          eq() { return chain; },
          maybeSingle() { cancelled = true; return Promise.resolve({ data: null, error: null }); },
          then(resolve, reject) { cancelled = true; return Promise.resolve({ data: [], error: null }).then(resolve, reject); },
        };
        const supabase = { from: () => chain, storage: { from: () => ({}) } };
        const outcome = await photos.resumePersistedPhotoUploads({
          supabase,
          profile: { id: 'probe-user-1529', full_name: 'Próba' },
          isSessionCurrent: () => !cancelled,
          setJobs: () => {},
          setSelectedJob: () => {},
          supabaseUrl: 'https://example.invalid',
        });
        return { outcome, cancelled };
      };
      const first = await runOnce();
      const second = await runOnce();
      const after = await queue.listPhotoQueueItems();
      return {
        first: first.cancelled,
        second: second.cancelled,
        items: after
          .filter((item) => String(item.id).startsWith('probe-'))
          .map((item) => ({ id: item.id, status: item.upload_status, label: item.upload_status_label, lease: item.lease_until || '', error: item.upload_error || '' }))
          .sort((a, b) => a.id.localeCompare(b.id)),
      };
    }, { dbName: QUEUE_DB, storeName: QUEUE_STORE });

    expect(result.first, 'pierwszy przebieg został przerwany po przejęciu zdjęcia').toBe(true);
    expect(result.second, 'drugi przebieg mógł przejąć zdjęcie (nie czekał na koniec blokady)').toBe(true);
    // Oba zdjęcia zostają w kolejce (nic nie jest usuwane) i wracają do poprzedniego stanu bez blokady.
    expect(result.items).toEqual([
      { id: 'probe-error-1529', status: 'error', label: 'Błąd wysyłania', lease: '', error: 'Stary błąd' },
      { id: 'probe-local-1529', status: 'local', label: 'Zapisano na telefonie', lease: '', error: '' },
    ]);
  });

  test('zwolnienie dotyczy tylko własnego przejęcia', async ({ page }) => {
    await page.goto('/');
    const result = await page.evaluate(async ({ dbName, storeName }) => {
      const queue = await import('/src/mobile791/modules/photo-offline-queue.js');
      await queue.listPhotoQueueItems();
      await new Promise((resolve, reject) => {
        const request = indexedDB.open(dbName);
        request.onsuccess = () => {
          const db = request.result;
          const transaction = db.transaction(storeName, 'readwrite');
          transaction.objectStore(storeName).put({ id: 'probe-own-1529', job_id: 'probe-job-1529', uploaded_by: 'probe-user-1529', upload_status: 'local', local_file: new Blob(['x']) });
          transaction.oncomplete = () => { db.close(); resolve(); };
          transaction.onerror = () => reject(transaction.error);
        };
        request.onerror = () => reject(request.error);
      });
      const claimA = await queue.claimPhotoQueueItem('probe-own-1529', { leaseMs: 60000 });
      const foreign = { ...claimA, lease_until: '2000-01-01T00:00:00.000Z' };
      const releasedForeign = await queue.releasePhotoQueueItemClaim(foreign, { previousStatus: 'local' });
      const stillClaimed = (await queue.listPhotoQueueItems()).find((item) => item.id === 'probe-own-1529');
      const releasedOwn = await queue.releasePhotoQueueItemClaim(claimA, { previousStatus: 'local' });
      const releasedTwice = await queue.releasePhotoQueueItemClaim(claimA, { previousStatus: 'local' });
      const after = (await queue.listPhotoQueueItems()).find((item) => item.id === 'probe-own-1529');
      return { releasedForeign, stillStatus: stillClaimed.upload_status, releasedOwn, releasedTwice, after: { status: after.upload_status, lease: after.lease_until || '' } };
    }, { dbName: QUEUE_DB, storeName: QUEUE_STORE });
    expect(result.releasedForeign).toBe(false);
    expect(result.stillStatus).toBe('uploading');
    expect(result.releasedOwn).toBe(true);
    expect(result.releasedTwice).toBe(false);
    expect(result.after).toEqual({ status: 'local', lease: '' });
  });

  test('stara tabliczka pozostawiona jako „Wysyłanie” jest uzgadniana z serwerem od razu po starcie', async ({ page }) => {
    await resetMockSupabase(page);
    await loginWithoutReset(page, WORKER);
    await page.evaluate(({ storeKey }) => {
      const store = JSON.parse(window.localStorage.getItem(storeKey) || '{}');
      store.photos = Array.isArray(store.photos) ? store.photos : [];
      store.photos.push({
        id: 'mock-server-nameplate-jz-1529',
        job_id: 'mock-job-002',
        image_url: '',
        storage_path: 'mock-job-002/nameplates/device-1_jz_MOCK-MIT-002_server.jpg',
        uploaded_by: 'mock-worker-1',
        created_at: '2026-07-30T05:01:00.000Z',
      });
      const serialized = JSON.stringify(store);
      window.localStorage.setItem(storeKey, serialized);
      window.dispatchEvent(new StorageEvent('storage', { key: storeKey, newValue: serialized }));
    }, { storeKey: MOCK_STORE_KEY });
    // Stan po przerwanym przebiegu: stara tabliczka przejęta („uploading”) z blokadą ważną jeszcze 3 min.
    await putQueueRecord(page, {
      id: 'local-photo-upload-legacy-jz-claimed',
      job_id: 'mock-job-002',
      created_at: '2026-07-30T05:00:00.000Z',
      uploaded_by: 'mock-worker-1',
      uploader_name: 'Pracownik Testowy',
      upload_status: 'uploading',
      upload_status_label: 'Wysyłanie',
      upload_error: 'Testowy stary błąd po udanym wysłaniu.',
      lease_until: new Date(Date.now() + 3 * 60 * 1000).toISOString(),
      local_file_name: 'legacy-jz.jpg',
      local_file_type: 'image/jpeg',
      local_file_last_modified: Date.now(),
      photo_kind: 'nameplate',
      device_index: 1,
      unit_ref: 'jz',
      device_ref: 'device-1-jz',
      serial_number: 'MOCK-MIT-002',
      documentation_label: 'Tabliczka JZ',
      retry_count: 1,
      legacy_queue_item: true,
    });
    expect(await readQueue(page)).toHaveLength(1);

    await page.reload();
    await page.locator('.statusActionButton[title="W trakcie"]').click();
    await page.getByText('Klient Testowy B', { exact: true }).click();
    // Bez poprawki: zdjęcie czeka do końca blokady (3 min). Z poprawką: uzgodnione przy starcie kolejki.
    await expect.poll(() => readQueue(page), { timeout: 20_000 }).toEqual([]);
    await page.getByRole('button', { name: 'Rozwiń Urządzenie 1' }).click();
    const outdoorRow = page.locator('.deviceUnitDocumentationRow').filter({ hasText: 'JZ' }).first();
    await expect(outdoorRow).toContainText('Zapisano w systemie');
    await expect(outdoorRow).not.toContainText('Błąd wysyłania');
  });
});

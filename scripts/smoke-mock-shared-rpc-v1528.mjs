// WAWIS 15.28 — zasady 12 funkcji wspólnych atrap (src/lib/mockSharedRpc.js) sprawdzane na działających atrapach
// (komputer i iPhone) w Node — te same reguły co funkcje produkcji (definicje odczytane 17.12.2026).
import assert from 'node:assert/strict';

const memory = new Map();
globalThis.localStorage = { getItem: (k) => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => memory.set(k, String(v)), removeItem: (k) => memory.delete(k), clear: () => memory.clear(), key: () => null, length: 0 };
globalThis.sessionStorage = globalThis.localStorage;
const events = new EventTarget();
globalThis.window = globalThis;
globalThis.addEventListener = events.addEventListener.bind(events);
globalThis.removeEventListener = events.removeEventListener.bind(events);
globalThis.dispatchEvent = events.dispatchEvent.bind(events);
globalThis.CustomEvent = class extends Event { constructor(type, options) { super(type); this.detail = options?.detail; } };
globalThis.StorageEvent = class extends Event { constructor(type, options) { super(type); Object.assign(this, options); } };

const { removeIndoorSegment } = await import('../src/lib/mockSharedRpc.js');
let checks = 0;
const ok = (cond, message) => { assert.ok(cond, message); checks += 1; };

async function clientFor(path, email) {
  memory.clear();
  const { createMockSupabaseClient } = await import(`${path}?${Math.random()}`);
  const client = createMockSupabaseClient();
  const { error } = await client.auth.signInWithPassword({ email, password: 'test1234' });
  assert.ifError(error);
  return client;
}
const store = (client) => client.__mock?.store;
const ADMIN = 'admin@wawis.test';
const WORKER = 'pracownik@wawis.test';

for (const [label, path] of [['komputer', '../src/lib/mockSupabaseClient.js'], ['iPhone', '../src/mobile791/lib/mockSupabaseClient.js']]) {
  // ---------- Faktura VAT ----------
  let client = await clientFor(path, ADMIN);
  const jobs = store(client)?.jobs || (await client.from('jobs').select('*')).data;
  const jobId = jobs[0].id;
  let r = await client.rpc('admin_set_job_vat_invoice_issued', { p_job_id: jobId, p_issued: true });
  ok(!r.error && r.data.vat_invoice_issued === true, `${label}: FV oznaczona`);
  r = await client.rpc('admin_confirm_job_vat_invoice_fakturownia', { p_job_id: jobId, p_invoice_id: 'inv-1', p_invoice_number: '7/12/2026' });
  ok(!r.error && r.data.vat_invoice_fakturownia_confirmed && r.data.vat_invoice_fakturownia_invoice_number === '7/12/2026', `${label}: FV potwierdzona z Fakturowni`);
  r = await client.rpc('admin_set_job_vat_invoice_issued', { p_job_id: jobId, p_issued: false });
  ok(/potwierdzona w Fakturowni/.test(r.error?.message || ''), `${label}: potwierdzonej FV nie da się odznaczyć`);
  r = await client.rpc('admin_confirm_job_vat_invoice_fakturownia', { p_job_id: jobId, p_invoice_id: 'inv-2' });
  ok(/inną fakturę/.test(r.error?.message || ''), `${label}: druga, inna faktura odrzucona`);
  r = await client.rpc('admin_confirm_job_vat_invoice_fakturownia', { p_job_id: jobs[1].id, p_invoice_id: 'inv-1' });
  ok(r.error?.code === '23505', `${label}: ta sama faktura przy innym montażu odrzucona`);

  // ---------- Usunięcie urządzenia z montażu (przenumerowanie tabliczek) ----------
  const target = (store(client)?.jobs || []).find((job) => job.id === jobId) || null;
  if (target) {
    Object.assign(target, { device_model: 'Model A\nModel B\nModel C', device_serial_number: 'SN-A\nSN-B\nSN-C' });
    store(client).photos = [
      { id: 'p1', job_id: jobId, storage_path: `${jobId}/nameplates/device-1_jz_a.jpg`, photo_kind: 'nameplate', device_index: 1, unit_ref: 'jz' },
      { id: 'p2', job_id: jobId, storage_path: `${jobId}/nameplates/device-2_jz_b.jpg`, photo_kind: 'nameplate', device_index: null, unit_ref: '' },
      { id: 'p3', job_id: jobId, storage_path: `${jobId}/nameplates/device-3_jz_c.jpg`, photo_kind: 'nameplate', device_index: 3, unit_ref: 'jz' },
    ];
    store(client).nameplate_manual_verifications = [{ id: 'v3', job_id: jobId, device_index: 3, unit_ref: 'jz' }];
    r = await client.rpc('admin_delete_job_device', { p_job_id: jobId, p_device_index: 2 });
    ok(!r.error && r.data.device_model === 'Model A\nModel C' && r.data.device_serial_number === 'SN-A\nSN-C', `${label}: urządzenie 2 usunięte z modeli i numerów`);
    ok(store(client).photos.map((p) => `${p.id}:${p.device_index}`).join() === 'p1:1,p3:2', `${label}: tabliczka urządzenia 2 usunięta, 3 → 2`);
    ok(r.data.cleanup_storage_paths.join() === `${jobId}/nameplates/device-2_jz_b.jpg`, `${label}: plik usuniętej tabliczki do sprzątnięcia`);
    ok(store(client).nameplate_manual_verifications[0].device_index === 2, `${label}: ręczne potwierdzenie przenumerowane`);
    r = await client.rpc('admin_delete_job_device', { p_job_id: jobId, p_device_index: 9 });
    ok(r.error?.code === 'P0002', `${label}: nieistniejące urządzenie odrzucone`);

    // ---------- Usunięcie jednostki JW (multi-split) ----------
    Object.assign(target, { device_model: 'JZ: Ext | JW1: In-1 | JW2: In-2 | JW3: In-3', device_serial_number: 'JZ: S0 | JW1: S1 | JW2: S2 | JW3: S3' });
    store(client).photos = [
      { id: 'w2', job_id: jobId, storage_path: `${jobId}/nameplates/device-1_jw-2_x.jpg`, photo_kind: 'nameplate', device_index: 1, unit_ref: 'jw-2' },
      { id: 'w3', job_id: jobId, storage_path: `${jobId}/nameplates/device-1_jw-3_y.jpg`, photo_kind: 'nameplate', device_index: 1, unit_ref: 'jw-3' },
    ];
    const base = { p_job_id: jobId, p_device_index: 1, p_unit_number: 2, p_expected_model: target.device_model, p_expected_serial: target.device_serial_number };
    r = await client.rpc('admin_delete_job_indoor_unit', { ...base, p_expected_photo_ids: [] });
    ok(/Tabliczka wybranej JW/.test(r.error?.message || ''), `${label}: JW z nieaktualną listą tabliczek odrzucona`);
    r = await client.rpc('admin_delete_job_indoor_unit', { ...base, p_expected_model: 'stare', p_expected_photo_ids: ['w2'] });
    ok(r.error?.code === '40001', `${label}: JW przy zmienionych danych odrzucona`);
    r = await client.rpc('admin_delete_job_indoor_unit', { ...base, p_expected_photo_ids: ['w2'] });
    ok(!r.error && r.data.device_model === 'JZ: Ext | JW1: In-1 | JW2: In-3' && r.data.deleted_unit === 'jw-2', `${label}: JW2 usunięta, JW3 → JW2`);
    ok(store(client).photos.map((p) => `${p.id}:${p.unit_ref}`).join() === 'w3:jw-2', `${label}: tabliczka JW3 przeniesiona na JW2`);
    r = await client.rpc('admin_delete_job_indoor_unit', { ...base, p_expected_model: target.device_model, p_expected_serial: target.device_serial_number, p_expected_photo_ids: ['w3'] });
    ok(/co najmniej dwie jednostki JW/.test(r.error?.message || ''), `${label}: multi-split zachowuje dwie JW`);
  }

  // ---------- Katalog EAN tabliczek ----------
  r = await client.rpc('admin_upsert_nameplate_product', { p_ean: '5901234567890', p_manufacturer: 'Rotenso', p_model_name: 'Imoto 3,5', p_unit_type: 'indoor', p_source_type: 'confirmed_scan', p_verified: true });
  ok(!r.error && r.data.ean === '5901234567890' && r.data.unit_type === 'indoor', `${label}: produkt zapisany`);
  r = await client.rpc('admin_upsert_nameplate_product', { p_ean: '5901234567890', p_manufacturer: 'Rotenso', p_model_name: 'Imoto 3,5 kW', p_unit_type: 'unknown', p_verified: false });
  ok(!r.error && r.data.unit_type === 'indoor' && r.data.verified === true && r.data.model_name === 'Imoto 3,5 kW', `${label}: aktualizacja nie kasuje typu ani potwierdzenia`);
  r = await client.rpc('admin_import_nameplate_products', { p_rows: [{ ean: '5901234567891', manufacturer: 'Gree', model_name: 'Pular', capacity_kw: '2,5' }, { ean: '123', manufacturer: 'X', model_name: 'Y' }] });
  ok(!r.error && r.data.imported === 1 && r.data.invalid === 1 && /13 cyfr/.test(r.data.errors[0].error), `${label}: import — dobra pozycja zapisana, zła opisana`);

  // ---------- Historia SMS stronami ----------
  store(client).sms_log = Array.from({ length: 7 }, (_, i) => ({ id: `s${i}`, device_id: i < 3 ? 'dev-x' : null, job_id: i === 5 ? 'job-x' : null, created_at: `2026-12-0${i + 1}T10:00:00Z`, status: 'sent' }));
  store(client).devices = [...(store(client).devices || []), { id: 'dev-x', source_job_id: 'job-x::1', contractor_id: null }];
  r = await client.rpc('admin_get_sms_history_page', { p_limit: 3, p_offset: 0 });
  ok(!r.error && r.data.rows.length === 3 && r.data.total === 7 && r.data.has_more && r.data.rows[0].id === 's6', `${label}: historia SMS — strona 1 (najnowsze)`);
  r = await client.rpc('admin_get_sms_history_page', { p_limit: 3, p_offset: 6 });
  ok(r.data.rows.length === 1 && r.data.has_more === false, `${label}: historia SMS — ostatnia strona`);
  r = await client.rpc('admin_get_device_sms_history_page', { p_device_id: 'dev-x', p_source_job_id: null, p_limit: 50, p_offset: 0 });
  ok(!r.error && r.data.total === 4 && r.data.rows.map((row) => row.id).join() === 's5,s2,s1,s0', `${label}: historia urządzenia — urządzenie i jego montaż`);

  // ---------- PUSH ----------
  const sub = { p_endpoint: 'https://push.example/abc', p_p256dh: 'k1', p_auth: 'a1', p_lifecycle_token: 'tok-1', p_user_agent: 'test', p_device_label: 'iPhone' };
  r = await client.rpc('push_subscription_sync_self', sub);
  ok(!r.error && r.data[0].reason === 'created' && r.data[0].is_active, `${label}: PUSH zapisany`);
  r = await client.rpc('push_subscription_sync_self', sub);
  ok(r.data[0].reason === 'refreshed', `${label}: PUSH odświeżony`);
  r = await client.rpc('push_subscription_disable_self', { p_endpoint: sub.p_endpoint, p_p256dh: 'k1', p_auth: 'a1', p_lifecycle_token: 'inny' });
  ok(r.data[0].reason === 'stale-lifecycle' && r.data[0].disabled === false, `${label}: wyłączenie ze starym znacznikiem bez skutku`);
  r = await client.rpc('push_subscription_disable_self', { p_endpoint: sub.p_endpoint, p_p256dh: 'k1', p_auth: 'a1', p_lifecycle_token: 'tok-1' });
  ok(r.data[0].reason === 'disabled' && r.data[0].disabled, `${label}: PUSH wyłączony`);
  r = await client.rpc('push_subscription_sync_self', sub);
  ok(r.error?.message === 'push_lifecycle_disabled', `${label}: wyłączonego znacznika nie da się włączyć ponownie`);

  // ---------- Synchronizacja przyrostowa ----------
  r = await client.rpc('get_mobile_change_head');
  ok(/schema cache/.test(r.error?.message || ''), `${label}: bez zgody testu — jak brak funkcji (pełne odświeżanie)`);
  store(client).mockIncrementalSync = true;
  r = await client.rpc('get_mobile_change_head');
  ok(!r.error && Number.isInteger(r.data), `${label}: numer ostatniej zmiany`);

  // ---------- Pracownik ----------
  client = await clientFor(path, WORKER);
  r = await client.rpc('admin_set_job_vat_invoice_issued', { p_job_id: jobId, p_issued: true });
  ok(r.error?.code === '42501', `${label}: pracownik nie zmienia FV`);
  r = await client.rpc('admin_delete_job_device', { p_job_id: jobId, p_device_index: 1 });
  ok(r.error?.code === '42501', `${label}: pracownik nie usuwa urządzeń`);
  r = await client.rpc('admin_get_sms_history_page', {});
  ok(r.error?.code === '42501', `${label}: pracownik nie czyta historii SMS`);
}

// Rejestr zmian iPhone'a: zmiana montażu przez atrapę = wpis jak wyzwalacz produkcji.
{
  const client = await clientFor('../src/mobile791/lib/mockSupabaseClient.js', ADMIN);
  const s = store(client);
  s.mockIncrementalSync = true;
  const head = (await client.rpc('get_mobile_change_head')).data;
  const job = s.jobs[0];
  await client.from('jobs').update({ admin_note: 'zmiana' }).eq('id', job.id);
  const batch = await client.rpc('get_mobile_change_batch', { p_after_seq: head, p_limit: 100 });
  ok(!batch.error && batch.data.length === 1 && batch.data[0].job_id === job.id && batch.data[0].change_kind === 'update', 'iPhone: zmiana montażu w rejestrze zmian');
  ok((await client.rpc('get_mobile_change_head')).data === head + 1, 'iPhone: numer ostatniej zmiany rośnie');
}
ok(removeIndoorSegment('JW1: a | JW2: b | JW3: c', 1) === 'JW1: b | JW2: c', 'przenumerowanie JW po usunięciu pierwszej');

console.log(`PASS: WAWIS 15.28 funkcje wspólne atrap zgodne z zasadami produkcji (${checks} sprawdzeń)`);

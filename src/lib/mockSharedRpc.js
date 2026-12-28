// WAWIS 15.28 — funkcje bazy wspólne dla obu atrap (komputer i iPhone), wzorowane na definicjach produkcji
// odczytanych 17.12.2026 (tylko SELECT). Zamyka ostatnie 12 luk z 15.25: usuwanie urządzenia i jednostki JW
// z montażu, faktura VAT, katalog EAN tabliczek, historia SMS stronami, rejestracja PUSH, synchronizacja
// przyrostowa iPhone'a. Plik używany tylko przez atrapy (nie trafia do paczki aplikacji).

import { mockSmsFollowupRpc } from './mockSmsFollowups.js';
import { mockSetDeviceSmsPlan } from './mockDeviceSmsPlan.js';
import { WORK_TIME_MOCK_RPC, mockWorkTimeRpc } from './mockWorkTime.js';

export const SHARED_MOCK_RPC_NAMES = Object.freeze([
  'admin_delete_job_device', 'admin_delete_job_indoor_unit',
  'admin_set_job_vat_invoice_issued', 'admin_confirm_job_vat_invoice_fakturownia',
  'admin_upsert_nameplate_product', 'admin_import_nameplate_products',
  'admin_get_sms_history_page', 'admin_get_device_sms_history_page',
  'push_subscription_sync_self', 'push_subscription_disable_self',
  'get_mobile_change_head', 'get_mobile_change_batch',
  // 15.51: „Przeglądy po SMS” (./mockSmsFollowups.js).
  'admin_sms_followups_v1551', 'admin_set_sms_followup_v1551',
  // 15.52: wyszukiwarka „Serwisy → Szukaj” (wcześniej tylko w atrapie komputera).
  'service_visit_admin_search',
  // 15.62: godziny pracy (./mockWorkTime.js).
  ...WORK_TIME_MOCK_RPC,
  // 15.56: SMS-y dla urządzeń spoza montaży (./mockDeviceSmsPlan.js).
  'admin_set_device_sms_plan_v1556',
]);

const fail = (message, code) => ({ data: null, error: { message, ...(code ? { code } : {}) } });
const ok = (data) => ({ data, error: null });
const text = (value) => String(value ?? '');
const uuid = () => (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `mock-${Date.now()}-${Math.random().toString(36).slice(2)}`);

function splitLines(value) {
  return text(value).replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
}

// Numer urządzenia zdjęcia: device_index albo ścieżka „/nameplates/device-N_…”.
function photoDeviceIndex(photo) {
  const explicit = Number(photo?.device_index) || 0;
  if (explicit) return explicit;
  const match = text(photo?.storage_path || photo?.image_url).match(/\/nameplates\/device-([0-9]+)_/);
  return match ? Number(match[1]) : null;
}

function photoUnitRef(photo) {
  const explicit = text(photo?.unit_ref).toLowerCase();
  if (explicit) return explicit;
  const match = text(photo?.storage_path || photo?.image_url).match(/\/nameplates\/device-[0-9]+_(jz|jw-[0-9]+)_/i);
  return match ? match[1].toLowerCase() : '';
}

function isNameplatePhoto(photo) {
  return photo?.photo_kind === 'nameplate' || /\/nameplates\/device-[0-9]+_/.test(text(photo?.storage_path));
}

// private.remove_indoor_segment_v1284: usuwa „JWn: …” z linii i przenumerowuje wyższe JW.
export function removeIndoorSegment(line, unit) {
  const parts = [];
  for (const raw of text(line).split('|')) {
    let part = raw.trim();
    const match = part.match(/^JW([1-5])\s*:/i);
    if (match) {
      const number = Number(match[1]);
      if (number === unit) continue;
      if (number > unit) part = part.replace(/^JW[1-5]/i, `JW${number - 1}`);
    }
    if (part !== '') parts.push(part);
  }
  return parts.join(' | ');
}

function deleteJobDevice({ store, isAdmin, meId, payload }) {
  if (!meId || !isAdmin) return fail('Tylko administrator może usuwać urządzenia z montażu.', '42501');
  const deviceIndex = Number(payload.p_device_index) || 0;
  if (deviceIndex < 1) return fail('Nieprawidłowy numer urządzenia.', '22023');
  const job = (store.jobs || []).find((item) => text(item.id) === text(payload.p_job_id));
  if (!job) return fail('Nie znaleziono montażu.', 'P0002');
  const models = splitLines(job.device_model);
  const serials = splitLines(job.device_serial_number);
  const photos = (store.photos || []).filter((photo) => text(photo.job_id) === text(job.id));
  const photoMax = Math.max(0, ...photos.map((photo) => photoDeviceIndex(photo) || 0));
  const rowCount = Math.max(text(job.device_model) === '' ? 0 : models.length, text(job.device_serial_number) === '' ? 0 : serials.length, photoMax);
  if (deviceIndex > rowCount) return fail(`Nie znaleziono urządzenia ${deviceIndex} w tym montażu.`, 'P0002');
  const keep = (list) => Array.from({ length: rowCount }, (_, i) => i + 1).filter((n) => n !== deviceIndex).map((n) => list[n - 1] ?? '').join('\n');
  const nextModel = keep(models);
  const nextSerial = keep(serials);
  const targetPaths = [...new Set(photos.filter((photo) => photoDeviceIndex(photo) === deviceIndex).map((photo) => photo.storage_path).filter(Boolean))];

  store.nameplate_manual_verifications = (store.nameplate_manual_verifications || [])
    .filter((row) => !(text(row.job_id) === text(job.id) && Number(row.device_index) === deviceIndex))
    .map((row) => (text(row.job_id) === text(job.id) && Number(row.device_index) > deviceIndex ? { ...row, device_index: Number(row.device_index) - 1 } : row));
  store.photos = (store.photos || []).filter((photo) => !(text(photo.job_id) === text(job.id) && photoDeviceIndex(photo) === deviceIndex));
  for (const photo of store.photos) {
    if (text(photo.job_id) !== text(job.id)) continue;
    const index = photoDeviceIndex(photo);
    if (index === null) continue;
    const unitRef = photoUnitRef(photo);
    if (index > 0) { photo.photo_kind = 'nameplate'; photo.unit_ref = unitRef; }
    photo.device_index = index > deviceIndex ? index - 1 : index;
  }
  const cleanup = targetPaths.filter((path) => !(store.photos || []).some((photo) => photo.storage_path === path));
  job.device_model = nextModel || null;
  job.device_serial_number = nextSerial || null;
  return ok({ job_id: job.id, deleted_device_index: deviceIndex, device_model: nextModel || null, device_serial_number: nextSerial || null, cleanup_storage_paths: cleanup });
}

function deleteJobIndoorUnit({ store, isAdmin, meId, payload }) {
  if (!meId || !isAdmin) return fail('Tylko administrator może usuwać jednostki JW.', '42501');
  const deviceIndex = Number(payload.p_device_index) || 0;
  const unit = Number(payload.p_unit_number) || 0;
  if (!payload.p_job_id || deviceIndex < 1 || unit < 1 || unit > 5) return fail('Nieprawidłowy montaż albo numer jednostki.', '22023');
  const job = (store.jobs || []).find((item) => text(item.id) === text(payload.p_job_id));
  if (!job) return fail('Nie znaleziono montażu.', 'P0002');
  if (text(job.device_model) !== text(payload.p_expected_model) || text(job.device_serial_number) !== text(payload.p_expected_serial)) {
    return fail('Dane urządzenia zmieniły się. Odśwież montaż przed usunięciem JW.', '40001');
  }
  const models = text(job.device_model).replace(/\r/g, '').split('\n');
  const serials = text(job.device_serial_number).replace(/\r/g, '').split('\n');
  const rowCount = Math.max(text(job.device_model) === '' ? 0 : models.length, text(job.device_serial_number) === '' ? 0 : serials.length);
  if (deviceIndex > rowCount) return fail('Nie znaleziono wskazanego urządzenia.', 'P0002');
  const modelLine = models[deviceIndex - 1] ?? '';
  const serialLine = serials[deviceIndex - 1] ?? '';
  let indoorCount = 0;
  for (const match of `${modelLine} | ${serialLine}`.matchAll(/JW\s*([1-5])\s*:/gi)) indoorCount = Math.max(indoorCount, Number(match[1]));
  const devicePhotos = (store.photos || []).filter((photo) => text(photo.job_id) === text(job.id) && photoDeviceIndex(photo) === deviceIndex && isNameplatePhoto(photo));
  const unitOf = (photo) => { const m = photoUnitRef(photo).match(/^jw-([1-5])$/); return m ? Number(m[1]) : 0; };
  indoorCount = Math.max(indoorCount, ...devicePhotos.map(unitOf), ...(store.nameplate_manual_verifications || [])
    .filter((row) => text(row.job_id) === text(job.id) && Number(row.device_index) === deviceIndex)
    .map((row) => { const m = text(row.unit_ref).toLowerCase().match(/^jw-([1-5])$/); return m ? Number(m[1]) : 0; }));
  if (indoorCount < 3 || unit > indoorCount) return fail('Multi-split musi zachować co najmniej dwie jednostki JW; wskazana jednostka musi istnieć.', '22023');
  const targets = devicePhotos.filter((photo) => photoUnitRef(photo) === `jw-${unit}`);
  const targetIds = targets.map((photo) => text(photo.id)).sort();
  const expectedIds = (payload.p_expected_photo_ids || []).map(text).sort();
  if (JSON.stringify(targetIds) !== JSON.stringify(expectedIds)) return fail('Tabliczka wybranej JW została zmieniona. Odśwież montaż przed usunięciem.', '40001');
  const nextModelLine = removeIndoorSegment(modelLine, unit);
  const nextSerialLine = removeIndoorSegment(serialLine, unit);
  if (!targets.length && nextModelLine === modelLine && nextSerialLine === serialLine) return fail('Nie można usunąć JW bez zapisanych danych ani tabliczki.', '23514');
  models[deviceIndex - 1] = nextModelLine;
  serials[deviceIndex - 1] = nextSerialLine;
  job.device_model = models.join('\n') || null;
  job.device_serial_number = serials.join('\n') || null;
  store.nameplate_manual_verifications = (store.nameplate_manual_verifications || [])
    .filter((row) => !(text(row.job_id) === text(job.id) && Number(row.device_index) === deviceIndex && text(row.unit_ref).toLowerCase() === `jw-${unit}`))
    .map((row) => {
      const m = text(row.unit_ref).toLowerCase().match(/^jw-([1-5])$/);
      return text(row.job_id) === text(job.id) && Number(row.device_index) === deviceIndex && m && Number(m[1]) > unit ? { ...row, unit_ref: `jw-${Number(m[1]) - 1}` } : row;
    });
  for (const photo of devicePhotos) {
    const number = unitOf(photo);
    if (number > unit && !targetIds.includes(text(photo.id))) Object.assign(photo, { photo_kind: 'nameplate', device_index: deviceIndex, unit_ref: `jw-${number - 1}` });
  }
  const paths = [...new Set(targets.map((photo) => photo.storage_path).filter(Boolean))];
  store.photos = (store.photos || []).filter((photo) => !targetIds.includes(text(photo.id)));
  const cleanup = paths.filter((path) => !store.photos.some((photo) => photo.storage_path === path));
  return ok({ job_id: job.id, device_index: deviceIndex, deleted_unit: `jw-${unit}`, device_model: job.device_model, device_serial_number: job.device_serial_number, cleanup_storage_paths: cleanup });
}

function upsertNameplateProduct({ store, isAdmin, meId, payload, now }) {
  if (!isAdmin) return fail('Tylko administrator może zapisywać katalog EAN.');
  const ean = text(payload.p_ean).replace(/[^0-9]/g, '');
  const unitType = text(payload.p_unit_type || 'unknown').trim().toLowerCase();
  let sourceType = text(payload.p_source_type || 'manual').trim().toLowerCase();
  if (!/^[0-9]{13}$/.test(ean)) return fail('EAN/GTIN musi zawierać dokładnie 13 cyfr.');
  if (!text(payload.p_manufacturer).trim()) return fail('Marka jest wymagana.');
  if (!text(payload.p_model_name).trim()) return fail('Nazwa modelu jest wymagana.');
  if (!['indoor', 'outdoor', 'unknown'].includes(unitType)) return fail(`Nieprawidłowy typ jednostki: ${payload.p_unit_type}`);
  if (!['manual', 'confirmed_scan', 'import', 'manufacturer', 'gs1', 'local_dictionary'].includes(sourceType)) sourceType = 'manual';
  if (!Array.isArray(store.nameplate_product_catalog)) store.nameplate_product_catalog = [];
  const blank = (value, upper = false) => { const v = text(value).trim(); return v ? (upper ? v.toUpperCase() : v) : null; };
  const incoming = {
    ean, manufacturer: text(payload.p_manufacturer).trim(), family: blank(payload.p_family), model_code: blank(payload.p_model_code, true),
    model_name: text(payload.p_model_name).trim(), capacity_kw: payload.p_capacity_kw ?? null, unit_type: unitType,
    revision: blank(payload.p_revision, true), source_type: sourceType, source_reference: blank(payload.p_source_reference),
    verified: payload.p_verified ?? true,
  };
  const existing = store.nameplate_product_catalog.find((row) => row.ean === ean);
  if (!existing) {
    const row = { id: uuid(), ...incoming, created_by: meId || null, created_at: now, updated_at: now };
    store.nameplate_product_catalog.push(row);
    return ok({ ...row });
  }
  Object.assign(existing, {
    manufacturer: incoming.manufacturer, family: incoming.family ?? existing.family, model_code: incoming.model_code ?? existing.model_code,
    model_name: incoming.model_name, capacity_kw: incoming.capacity_kw ?? existing.capacity_kw,
    unit_type: incoming.unit_type === 'unknown' ? existing.unit_type : incoming.unit_type, revision: incoming.revision ?? existing.revision,
    source_type: incoming.source_type, source_reference: incoming.source_reference ?? existing.source_reference,
    verified: Boolean(existing.verified) || Boolean(incoming.verified), updated_at: now,
  });
  return ok({ ...existing });
}

function smsHistoryPage({ rows, payload }) {
  const limit = Math.min(Math.max(Number(payload.p_limit) || 50, 1), 100);
  const offset = Math.max(Number(payload.p_offset) || 0, 0);
  const sorted = [...rows].sort((a, b) => text(b.created_at).localeCompare(text(a.created_at)) || text(b.id).localeCompare(text(a.id)));
  const page = sorted.slice(offset, offset + limit).map((row) => ({ ...row }));
  return ok({ rows: page, total: sorted.length, limit, offset, has_more: offset + page.length < sorted.length });
}

function pushSyncSelf({ store, meId, payload, now }) {
  if (!meId) return fail('push_auth_required', '42501');
  const endpoint = text(payload.p_endpoint).trim();
  const p256dh = text(payload.p_p256dh).trim();
  const auth = text(payload.p_auth).trim();
  const token = text(payload.p_lifecycle_token).trim();
  if (!endpoint || !p256dh || !auth || !token) return fail('push_invalid_subscription', '22023');
  if (token.length > 200) return fail('push_invalid_lifecycle_token', '22023');
  if (!Array.isArray(store.push_subscriptions)) store.push_subscriptions = [];
  if (!Array.isArray(store.push_lifecycle_tombstones)) store.push_lifecycle_tombstones = [];
  if (store.push_lifecycle_tombstones.some((t) => t.endpoint === endpoint && t.p256dh === p256dh && t.auth === auth && t.user_id === meId && t.lifecycle_token === token)) {
    return fail('push_lifecycle_disabled', 'P0001');
  }
  const meta = { user_agent: text(payload.p_user_agent).slice(0, 1200), device_label: text(payload.p_device_label || 'Urządzenie').slice(0, 240) };
  const answer = (row, reassigned, reason) => ok([{ subscription_id: row.id, owner_user_id: row.user_id, is_active: row.is_active, last_seen_at: row.last_seen_at, ownership_generation: row.ownership_generation, reassigned, reason }]);
  const row = store.push_subscriptions.find((item) => item.endpoint === endpoint);
  if (!row) {
    const created = { id: uuid(), user_id: meId, endpoint, p256dh, auth, ...meta, is_active: true, lifecycle_token: token, ownership_generation: 1, created_at: now, updated_at: now, last_seen_at: now };
    store.push_subscriptions.push(created);
    return answer(created, false, 'created');
  }
  if (row.p256dh !== p256dh || row.auth !== auth) {
    if (row.is_active && row.user_id !== meId) return fail('push_credentials_mismatch', 'P0001');
    const reassigned = row.user_id !== meId;
    Object.assign(row, { user_id: meId, p256dh, auth, lifecycle_token: token, ownership_generation: row.ownership_generation + 1, ...meta, is_active: true, last_seen_at: now, updated_at: now });
    return answer(row, reassigned, 'rekeyed');
  }
  if (row.is_active) {
    if (row.user_id === meId && row.lifecycle_token === token) { Object.assign(row, { ...meta, last_seen_at: now, updated_at: now }); return answer(row, false, 'refreshed'); }
    if (row.user_id === meId && text(row.lifecycle_token).startsWith('legacy:') && !token.startsWith('legacy:')) {
      Object.assign(row, { lifecycle_token: token, ownership_generation: row.ownership_generation + 1, ...meta, last_seen_at: now, updated_at: now });
      return answer(row, false, 'upgraded-legacy');
    }
    return fail('push_owner_active', 'P0001');
  }
  if (row.user_id === meId && row.lifecycle_token === token) return fail('push_lifecycle_disabled', 'P0001');
  const reassigned = row.user_id !== meId;
  Object.assign(row, { user_id: meId, lifecycle_token: token, ownership_generation: row.ownership_generation + 1, ...meta, is_active: true, last_seen_at: now, updated_at: now });
  return answer(row, reassigned, 'claimed-inactive');
}

function pushDisableSelf({ store, meId, payload, now }) {
  if (!meId) return fail('push_auth_required', '42501');
  const endpoint = text(payload.p_endpoint).trim();
  const p256dh = text(payload.p_p256dh).trim();
  const auth = text(payload.p_auth).trim();
  const token = text(payload.p_lifecycle_token).trim();
  if (!endpoint || !p256dh || !auth) return fail('push_invalid_subscription', '22023');
  if (!Array.isArray(store.push_subscriptions)) store.push_subscriptions = [];
  if (!Array.isArray(store.push_lifecycle_tombstones)) store.push_lifecycle_tombstones = [];
  const tombstone = (userId) => { if (token) store.push_lifecycle_tombstones.push({ endpoint, p256dh, auth, user_id: userId, lifecycle_token: token, invalidated_at: now }); };
  const answer = (row, disabled, reason) => ok([{ subscription_id: row?.id ?? null, disabled, ownership_generation: row?.ownership_generation ?? 0, reason }]);
  const row = store.push_subscriptions.find((item) => item.endpoint === endpoint);
  if (!row) {
    if (!token) return answer(null, false, 'not-found');
    tombstone(meId);
    const created = { id: uuid(), user_id: meId, endpoint, p256dh, auth, is_active: false, lifecycle_token: token, ownership_generation: 1, created_at: now, updated_at: now, last_seen_at: now };
    store.push_subscriptions.push(created);
    return answer(created, true, 'tombstone-created');
  }
  if (row.p256dh !== p256dh || row.auth !== auth) {
    if (row.user_id !== meId) return fail('push_credentials_mismatch', 'P0001');
    tombstone(row.user_id);
    if (!row.is_active) return answer(row, false, 'already-disabled');
    Object.assign(row, { is_active: false, ownership_generation: row.ownership_generation + 1, updated_at: now });
    return answer(row, true, 'disabled-rekeyed');
  }
  if (!token || row.lifecycle_token !== token) return answer(row, false, 'stale-lifecycle');
  if (row.user_id !== meId) return answer(row, false, 'owner-mismatch');
  tombstone(row.user_id);
  if (!row.is_active) return answer(row, false, 'already-disabled');
  Object.assign(row, { is_active: false, ownership_generation: row.ownership_generation + 1, updated_at: now });
  return answer(row, true, 'disabled');
}

/** Rejestr zmian montaży jak wyzwalacze produkcji (jobs → insert/update/delete, job_access → access_*). */
export function recordMobileChange(store, change, now = new Date().toISOString()) {
  if (!change || !['jobs', 'job_access'].includes(change.table)) return;
  if (!Array.isArray(store.mobile_change_feed)) store.mobile_change_feed = [];
  const kind = String(change.event || 'UPDATE').toLowerCase();
  const rows = kind === 'delete' ? (change.oldRows || []) : (change.newRows || []);
  for (const row of rows) {
    const jobId = change.table === 'jobs' ? row?.id : row?.job_id;
    if (!jobId) continue;
    const seq = (store.mobile_change_feed.at(-1)?.change_seq || 0) + 1;
    store.mobile_change_feed.push({ change_seq: seq, audience_user_id: null, job_id: jobId, change_kind: change.table === 'jobs' ? kind : `access_${kind}`, changed_at: now });
  }
}

/**
 * Obsługa funkcji wspólnych. Zwraca odpowiedź Supabase albo `undefined`, gdy funkcja nie jest stąd.
 * `mobileChangeFeed` — synchronizacja przyrostowa tylko na życzenie testu (store.mockIncrementalSync = true);
 * bez tego jak dotąd błąd „funkcja nie istnieje” → aplikacja odświeża całość.
 */
function searchServiceDevices({ store, isAdmin, payload }) {
  if (!isAdmin) return fail('Brak uprawnień administratora', '42501');
  const q = String(payload.p_query || '').trim().toLowerCase();
  if (q.length < 2) return { data: [], error: null };
  const rows = (store.devices || []).flatMap((device) => {
    const c = (store.contractors || []).find((item) => String(item.id) === String(device.contractor_id));
    if (!c) return [];
    const haystack = [c.company_name, c.contact_person, c.city, c.street, c.phone, c.email, device.model, device.serial_number, device.notes].filter(Boolean).join(' ').toLowerCase();
    if (!haystack.includes(q)) return [];
    return [{ device_id: device.id, contractor_id: c.id, contractor_name: c.company_name, contractor_contact: c.contact_person || null, contractor_city: c.city || null, contractor_street: c.street || null, contractor_phone: c.phone || null, contractor_email: c.email || null, model: device.model, serial_number: device.serial_number, installation_date: device.installation_date || null }];
  });
  const limit = Math.min(Math.max(Number(payload.p_limit) || 60, 1), 100);
  return { data: rows.sort((a, b) => String(a.contractor_name).localeCompare(String(b.contractor_name)) || String(a.model).localeCompare(String(b.model))).slice(0, limit), error: null };
}

export function handleSharedMockRpc({ name, payload = {}, store, meId = '', meRole = '', now = new Date().toISOString() }) {
  if (!SHARED_MOCK_RPC_NAMES.includes(name)) return undefined;
  const isAdmin = /^(admin|administrator)$/i.test(text(meRole).trim());
  const isStaff = isAdmin || /^(pracownik|employee)$/i.test(text(meRole).trim());
  if (WORK_TIME_MOCK_RPC.includes(name)) return mockWorkTimeRpc({ store, name, payload, isAdmin, userId: meId, now });
  switch (name) {
    case 'admin_set_device_sms_plan_v1556': return mockSetDeviceSmsPlan({ store, payload, isAdmin, now });
    case 'admin_sms_followups_v1551':
    case 'admin_set_sms_followup_v1551': return mockSmsFollowupRpc({ store, name, payload, isAdmin, userId: meId, now });
    case 'service_visit_admin_search': return searchServiceDevices({ store, isAdmin, payload });
    case 'admin_delete_job_device': return deleteJobDevice({ store, isAdmin, meId, payload });
    case 'admin_delete_job_indoor_unit': return deleteJobIndoorUnit({ store, isAdmin, meId, payload });
    case 'admin_set_job_vat_invoice_issued': {
      if (!isAdmin) return fail('Tylko administrator może zmienić status faktury VAT.', '42501');
      const job = (store.jobs || []).find((item) => text(item.id) === text(payload.p_job_id));
      if (!job) return fail('Nie znaleziono montażu.', 'P0002');
      const confirmed = Boolean(job.vat_invoice_fakturownia_confirmed);
      if (confirmed && !payload.p_issued) return fail('Faktura VAT została potwierdzona w Fakturowni i nie można oznaczyć jej jako niewystawionej.', 'P0001');
      job.vat_invoice_issued = Boolean(payload.p_issued);
      return ok({ id: job.id, vat_invoice_issued: job.vat_invoice_issued, vat_invoice_fakturownia_confirmed: confirmed });
    }
    case 'admin_confirm_job_vat_invoice_fakturownia': {
      if (!isAdmin) return fail('Tylko administrator może potwierdzić fakturę VAT.', '42501');
      const invoiceId = text(payload.p_invoice_id).trim();
      const invoiceNumber = text(payload.p_invoice_number).trim() || null;
      if (!invoiceId) return fail('Brak identyfikatora faktury z Fakturowni.', '22023');
      const job = (store.jobs || []).find((item) => text(item.id) === text(payload.p_job_id));
      if (!job) return fail('Nie znaleziono montażu.', 'P0002');
      const existingId = text(job.vat_invoice_fakturownia_invoice_id).trim() || null;
      if (job.vat_invoice_fakturownia_confirmed && existingId !== invoiceId) return fail('Montaż ma już potwierdzoną inną fakturę w Fakturowni.', 'P0001');
      if ((store.jobs || []).some((item) => item !== job && text(item.vat_invoice_fakturownia_invoice_id).trim() === invoiceId)) return fail('Ta faktura Fakturowni jest już powiązana z innym montażem.', '23505');
      Object.assign(job, {
        vat_invoice_issued: true, vat_invoice_fakturownia_confirmed: true, vat_invoice_fakturownia_invoice_id: invoiceId,
        vat_invoice_fakturownia_invoice_number: invoiceNumber ?? job.vat_invoice_fakturownia_invoice_number ?? null,
        vat_invoice_fakturownia_confirmed_at: job.vat_invoice_fakturownia_confirmed_at || now,
      });
      return ok({ id: job.id, vat_invoice_issued: true, vat_invoice_fakturownia_confirmed: true, vat_invoice_fakturownia_invoice_id: invoiceId, vat_invoice_fakturownia_invoice_number: job.vat_invoice_fakturownia_invoice_number, vat_invoice_fakturownia_confirmed_at: job.vat_invoice_fakturownia_confirmed_at });
    }
    case 'admin_upsert_nameplate_product': return upsertNameplateProduct({ store, isAdmin, meId, payload, now });
    case 'admin_import_nameplate_products': {
      if (!isAdmin) return fail('Tylko administrator może importować katalog EAN.');
      if (!Array.isArray(payload.p_rows)) return fail('Import katalogu wymaga tablicy JSON.');
      let imported = 0;
      const errors = [];
      for (const item of payload.p_rows) {
        const capacity = text(item?.capacity_kw).replace(/[^0-9,.]/g, '').replace(',', '.');
        const result = upsertNameplateProduct({ store, isAdmin, meId, now, payload: {
          p_ean: item?.ean, p_manufacturer: item?.manufacturer, p_family: item?.family, p_model_code: item?.model_code, p_model_name: item?.model_name,
          p_capacity_kw: capacity ? Number(capacity) : null, p_unit_type: item?.unit_type || 'unknown', p_revision: item?.revision,
          p_source_type: item?.source_type || 'import', p_source_reference: item?.source_reference, p_verified: item?.verified ?? true,
        } });
        if (result.error) errors.push({ ean: text(item?.ean).replace(/[^0-9]/g, '') || text(item?.ean), error: result.error.message });
        else imported += 1;
      }
      return ok({ imported, invalid: errors.length, errors });
    }
    case 'admin_get_sms_history_page': {
      if (!isAdmin) return fail('Tylko administrator może odczytywać pełną historię SMS.', '42501');
      return smsHistoryPage({ rows: store.sms_log || [], payload });
    }
    case 'admin_get_device_sms_history_page': {
      if (!isAdmin) return fail('Tylko administrator może odczytywać historię SMS urządzenia.', '42501');
      const device = (store.devices || []).find((item) => text(item.id) === text(payload.p_device_id));
      const sourceJob = text(payload.p_source_job_id || '').trim() || text(device?.source_job_id).split('::')[0] || null;
      const rows = (store.sms_log || []).filter((log) => text(log.device_id) === text(payload.p_device_id) || (sourceJob && text(log.job_id) === sourceJob));
      return smsHistoryPage({ rows, payload });
    }
    case 'push_subscription_sync_self': return pushSyncSelf({ store, meId, payload, now });
    case 'push_subscription_disable_self': return pushDisableSelf({ store, meId, payload, now });
    case 'get_mobile_change_head':
    case 'get_mobile_change_batch': {
      if (store.mockIncrementalSync !== true) return fail(`Could not find the function public.${name} in the schema cache`, 'PGRST202');
      const feed = (store.mobile_change_feed || []).filter((row) => row.audience_user_id == null);
      if (name === 'get_mobile_change_head') return ok(isStaff ? Math.max(0, ...feed.map((row) => row.change_seq)) : 0);
      if (!isStaff) return ok([]);
      // Licznik dla testów — dowód, że aplikacja poszła drogą przyrostową, a nie pełnym odświeżeniem.
      store.mockIncrementalBatchCalls = (Number(store.mockIncrementalBatchCalls) || 0) + 1;
      const after = Math.max(Number(payload.p_after_seq) || 0, 0);
      const limit = Math.min(Math.max(Number(payload.p_limit) || 100, 1), 250);
      return ok(feed.filter((row) => row.change_seq > after).sort((a, b) => a.change_seq - b.change_seq).slice(0, limit)
        .map((row) => ({ change_seq: row.change_seq, job_id: row.job_id, change_kind: row.change_kind, changed_at: row.changed_at })));
    }
    default: return undefined;
  }
}

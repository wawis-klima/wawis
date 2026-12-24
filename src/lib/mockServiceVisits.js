// WAWIS 15.27 / 15.53 — wizyty serwisowe w atrapach bazy (komputer i telefon): te same zasady co funkcje produkcji
// (definicje odczytane 17.12.2026): tylko administrator, urządzenia klienta, statusy, kosz, migawka protokołu.
// Do 15.52 znała je tylko atrapa komputera, więc protokołu na telefonie nie sprawdzał żaden test ekranów.
import { PRODUCTION_TABLE_ACCESS, productionTableAccessError } from './supabaseProductionAccess.js';

const clone = (value) => JSON.parse(JSON.stringify(value));
const VISIT_TABLES = ['service_visits', 'service_visit_devices', 'service_visit_photos', 'service_visit_protocols'];

export function isServiceVisitRpc(name) {
  return (/^service_visit_admin_/.test(name) && name !== 'service_visit_admin_search')
    || name === 'qr_stickers_for_service_visit_v1423' || name === 'qr_sticker_assign_service_device_v1423';
}

export function mockServiceVisitRpc({ name, payload = {}, store, meId = '', meRole = '', nowIso, storedFile }) {
  for (const table of VISIT_TABLES) if (!Array.isArray(store[table])) store[table] = [];
  const isAdmin = /^(admin|administrator)$/i.test(meRole);
  const isStaff = isAdmin || /^pracownik$/i.test(meRole);
  const fail = (message, code) => ({ data: null, error: { message, ...(code ? { code } : {}) } });
  const visitOf = (id) => store.service_visits.find((item) => String(item.id) === String(id)) || null;
  const itemsOf = (visitId) => store.service_visit_devices.filter((item) => String(item.service_visit_id) === String(visitId));
  if (name === 'qr_stickers_for_service_visit_v1423') {
    if (!isStaff) return { data: [], error: null };
    const stickers = Array.isArray(store.qr_stickers) ? store.qr_stickers : [];
    const rows = itemsOf(payload.p_visit_id).flatMap((item) => stickers.filter((s) => s.device_id && String(s.device_id) === String(item.device_id)).map((s) => ({ item_id: item.id, code: s.code })));
    return { data: rows, error: null };
  }
  if (name === 'qr_sticker_assign_service_device_v1423') {
    if (!isStaff) return fail('Brak uprawnień.', '42501');
    const visit = visitOf(payload.p_visit_id);
    if (!visit || visit.deleted_at) return { data: { ok: false, reason: 'visit_not_found' }, error: null };
    if (visit.status === 'odwolany') return { data: { ok: false, reason: 'visit_cancelled' }, error: null };
    const item = itemsOf(visit.id).find((row) => String(row.id) === String(payload.p_item_id));
    if (!item) return { data: { ok: false, reason: 'visit_item_not_found' }, error: null };
    if (!item.device_id) return { data: { ok: false, reason: 'device_not_found' }, error: null };
    if (!Array.isArray(store.qr_stickers)) store.qr_stickers = [];
    const code = String(payload.p_code || '').replace(/[\s-]/g, '').toUpperCase();
    const sticker = store.qr_stickers.find((s) => s.code === code);
    if (!sticker) return { data: { ok: false, reason: 'sticker_not_found' }, error: null };
    if (sticker.device_id && String(sticker.device_id) !== String(item.device_id)) return { data: { ok: false, reason: 'sticker_taken' }, error: null };
    if (store.qr_stickers.some((s) => s.code !== code && String(s.device_id) === String(item.device_id))) return { data: { ok: false, reason: 'device_has_sticker' }, error: null };
    sticker.device_id = item.device_id;
    return { data: { ok: true, code, device_id: item.device_id }, error: null };
  }
  if (!isAdmin) return fail('Brak uprawnień', '42501');
  if (name === 'service_visit_admin_create') {
    if (!payload.p_operation_id) return fail('Brak identyfikatora bezpiecznego zapisu');
    if (!payload.p_contractor_id || !(store.contractors || []).some((c) => String(c.id) === String(payload.p_contractor_id))) return fail('Nie znaleziono klienta');
    if (!payload.p_scheduled_date) return fail('Podaj datę wizyty');
    const ids = Array.isArray(payload.p_device_ids) ? payload.p_device_ids : [];
    if (!ids.length) return fail('Wybierz przynajmniej jedno urządzenie');
    const owned = (store.devices || []).filter((d) => ids.includes(d.id) && String(d.contractor_id) === String(payload.p_contractor_id));
    if (new Set(ids).size !== ids.length || owned.length !== ids.length) return fail('Nieprawidłowy wybór urządzeń klienta');
    if (payload.p_primary_technician_id && !(store.profiles || []).some((p) => p.id === payload.p_primary_technician_id && p.role === 'Pracownik')) return fail('Nieprawidłowy pracownik');
    const fingerprint = JSON.stringify([payload.p_contractor_id, [...ids].sort(), payload.p_scheduled_date, payload.p_scheduled_time || null, String(payload.p_notes || '').slice(0, 4000), payload.p_primary_technician_id || null]);
    const existing = store.service_visits.find((v) => v.create_operation_id === payload.p_operation_id);
    if (existing) {
      if (existing.create_payload_fingerprint !== fingerprint) return fail('Identyfikator zapisu jest już wykorzystany dla innych danych. Odśwież formularz.');
      return { data: existing.id, error: null };
    }
    const id = `mock-visit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = nowIso();
    store.service_visits.push({ id, create_operation_id: payload.p_operation_id, create_payload_fingerprint: fingerprint, contractor_id: payload.p_contractor_id, scheduled_date: payload.p_scheduled_date, scheduled_time: payload.p_scheduled_time || null, notes: String(payload.p_notes || '').slice(0, 4000), status: 'zaplanowany', primary_technician_id: payload.p_primary_technician_id || null, additional_technician_ids: [], deleted_at: null, deleted_by: null, purge_started_at: null, performed_at: null, completed_at: null, created_by: meId, created_at: now, updated_at: now });
    owned.forEach((d, index) => store.service_visit_devices.push({ id: `${id}-item-${index + 1}`, service_visit_id: id, device_id: d.id, device_ref_id: d.id, model_snapshot: d.model, serial_snapshot: d.serial_number, installation_date_snapshot: d.installation_date || null, result: null, checklist: {}, notes: '', performed_at: null, performed_by: null }));
    return { data: id, error: null };
  }
  const visit = visitOf(payload.p_visit_id);
  if (name === 'service_visit_admin_delete_photo') {
    const photo = store.service_visit_photos.find((p) => String(p.id) === String(payload.p_photo_id));
    if (!photo) return fail('Nie znaleziono zdjęcia');
    const item = store.service_visit_devices.find((row) => String(row.id) === String(photo.service_visit_device_id));
    const owner = visitOf(item?.service_visit_id);
    if (owner?.deleted_at) return fail('Serwis jest w koszu. Przywróć go, aby wprowadzić zmiany.', '55000');
    if (owner?.status === 'wykonany' && item?.result === 'usterka' && !store.service_visit_photos.some((p) => p.service_visit_device_id === item.id && p.id !== photo.id)) {
      return fail('To jedyne zdjęcie usterki w podpisanym protokole — nie można go usunąć.');
    }
    store.service_visit_photos = store.service_visit_photos.filter((p) => p.id !== photo.id);
    return { data: photo.storage_path, error: null };
  }
  if (!visit) return fail(name === 'service_visit_admin_trash' || name === 'service_visit_admin_restore' ? 'Nie znaleziono przeglądu' : 'Nie znaleziono wizyty');
  if (name === 'service_visit_admin_cancel') {
    if (!['zaplanowany', 'w_trakcie', 'oczekuje_na_podpis'].includes(visit.status)) return fail('Nie można odwołać tej wizyty');
    Object.assign(visit, { status: 'odwolany', updated_at: nowIso() });
    return { data: true, error: null };
  }
  if (name === 'service_visit_admin_trash') {
    if (!visit.deleted_at) Object.assign(visit, { deleted_at: nowIso(), deleted_by: meId, updated_at: nowIso() });
    return { data: true, error: null };
  }
  if (name === 'service_visit_admin_restore') {
    if (visit.purge_started_at) return fail('Trwa trwałe usuwanie. Nie można przywrócić tej wizyty.');
    if (visit.deleted_at) Object.assign(visit, { deleted_at: null, deleted_by: null, updated_at: nowIso() });
    return { data: true, error: null };
  }
  if (name === 'service_visit_admin_save_item') {
    if (['wykonany', 'odwolany'].includes(visit.status)) return fail('Nie można edytować zakończonej/odwołanej wizyty');
    const result = payload.p_result ?? null;
    if (result !== null && !['sprawne', 'usterka'].includes(result)) return fail('Nieprawidłowy wynik przeglądu');
    const checklist = payload.p_checklist;
    const allowed = ['filtry', 'jednostka_wewnetrzna', 'skropliny', 'jednostka_zewnetrzna', 'dzialanie', 'instalacja'];
    if (!checklist || typeof checklist !== 'object' || Array.isArray(checklist) || Object.entries(checklist).some(([key, value]) => typeof value !== 'boolean' || !allowed.includes(key))) return fail('Nieprawidłowa lista czynności');
    if (result !== null && (Object.keys(checklist).length !== 6 || !Object.values(checklist).some(Boolean))) return fail('Przed zapisaniem wyniku zaznacz co najmniej jedną wykonaną czynność');
    if (String(payload.p_notes || '').length > 4000) return fail('Uwagi są zbyt długie');
    const item = itemsOf(visit.id).find((row) => String(row.id) === String(payload.p_item_id));
    if (!item) return fail('Urządzenie nie należy do tej wizyty');
    Object.assign(item, { checklist, result, notes: String(payload.p_notes || ''), performed_at: result !== null ? (item.performed_at || nowIso()) : null, performed_by: result !== null ? meId : null });
    if (result !== null && visit.status === 'zaplanowany') visit.status = 'w_trakcie';
    return { data: true, error: null };
  }
  if (name === 'service_visit_admin_wait_for_signature') {
    if (!['zaplanowany', 'w_trakcie', 'oczekuje_na_podpis'].includes(visit.status)) return fail('Wizyta już zakończona lub odwołana');
    if (!itemsOf(visit.id).some((item) => item.result)) return fail('Najpierw zapisz wyniki wykonanych urządzeń');
    Object.assign(visit, { status: 'oczekuje_na_podpis', updated_at: nowIso() });
    return { data: true, error: null };
  }
  if (name === 'service_visit_admin_complete') {
    const pdf = String(payload.p_pdf_path || '');
    const signature = String(payload.p_signature_path || '');
    if (visit.status === 'wykonany') {
      const same = store.service_visit_protocols.find((p) => p.service_visit_id === visit.id && p.storage_path === pdf && p.signature_path === signature);
      return same ? { data: same.id, error: null } : fail('Wizyta już zakończona innym protokołem');
    }
    if (visit.status === 'odwolany') return fail('Wizyta została odwołana');
    const size = Number(payload.p_pdf_size) || 0;
    if (!pdf.startsWith(`${visit.id}/pdf/`) || !signature.startsWith(`${visit.id}/signatures/`) || size <= 0 || size > 10485760) return fail('Nieprawidłowe ścieżki lub rozmiar dokumentu');
    const snapshotItems = payload.p_snapshot?.items;
    if (!Array.isArray(snapshotItems)) return fail('Brak migawki podpisanego protokołu');
    const items = itemsOf(visit.id);
    const done = items.filter((item) => item.result);
    if (!items.length || !done.length) return fail('Nie wykonano żadnego przeglądu urządzenia');
    if (done.some((item) => Object.keys(item.checklist || {}).length !== 6 || !Object.values(item.checklist || {}).some(Boolean))) return fail('Urządzenie z wynikiem nie ma żadnej wykonanej czynności');
    if (snapshotItems.length !== items.length) return fail('PDF nie obejmuje wszystkich urządzeń z wizyty');
    const mismatch = items.some((item) => {
      const snap = snapshotItems.find((row) => String(row?.id) === String(item.id));
      return !snap || (snap.result ?? null) !== (item.result ?? null) || JSON.stringify(snap.checklist ?? null) !== JSON.stringify(item.checklist ?? null)
        || (snap.notes ?? null) !== (item.notes ?? null) || String(snap.performed_by ?? '') !== String(item.performed_by ?? '');
    });
    if (mismatch) return fail('PDF nie jest zgodny z zapisanymi wynikami. Odśwież i wygeneruj ponownie.');
    const stored = (path) => (storedFile(path)?.size || 0) > 0;
    if (done.some((item) => item.result === 'usterka' && !store.service_visit_photos.some((p) => p.service_visit_device_id === item.id && Number(p.file_size_bytes) > 0 && stored(p.storage_path)))) return fail('Do każdej wykrytej usterki wymagane jest zapisane zdjęcie');
    if (!stored(pdf) || !stored(signature)) return fail('PDF lub podpis nie został potwierdzony w Storage');
    const protocolId = `mock-svp-${Date.now()}`;
    store.service_visit_protocols.push({ id: protocolId, service_visit_id: visit.id, storage_path: pdf, signature_path: signature, file_name: String(payload.p_file_name || 'protokol-serwisowy.pdf').slice(0, 240), file_size_bytes: size, signed_at: nowIso(), created_by: meId, signed_snapshot: payload.p_snapshot });
    const performedAt = done.map((item) => item.performed_at).filter(Boolean).sort()[0] || nowIso();
    Object.assign(visit, { status: 'wykonany', performed_at: performedAt, completed_at: nowIso(), updated_at: nowIso() });
    return { data: protocolId, error: null };
  }
  return fail(`MOCK RPC NIE OBSŁUGUJE FUNKCJI ${name}`);
}

// Atrapa funkcji send-service-visit-protocol-email: administrator, zakończona wizyta, odbiorca = adres zapisany u klienta.
export function mockServiceProtocolEmail({ body = {}, store, meId = '', meRole = '', nowIso }) {
  const refuse = (error, status) => ({ data: null, error: { message: error, context: { status, json: async () => ({ error }) } } });
  if (!/^(admin|administrator)$/i.test(meRole)) return refuse('Tylko administrator może wysłać protokół.', 403);
  const visit = (store.service_visits || []).find((item) => item.id === body.visitId);
  if (visit?.status !== 'wykonany') return refuse('Wizyta nie jest zakończona.', 400);
  const recipient = String(body.recipientEmail || '').trim().toLowerCase();
  const saved = String((store.contractors || []).find((item) => item.id === visit.contractor_id)?.email || '').trim().toLowerCase();
  if (!recipient || recipient !== saved) return refuse('Wyślij tylko na prawidłowy adres klienta zapisany w WAWIS.', 403);
  const protocol = (store.service_visit_protocols || []).find((item) => item.id === body.protocolId && item.service_visit_id === visit.id);
  if (!protocol) return refuse('Nie znaleziono podpisanego PDF.', 404);
  if (!Array.isArray(store.service_visit_protocol_email_log)) store.service_visit_protocol_email_log = [];
  store.service_visit_protocol_email_log.push({
    id: `mock-svpe-${store.service_visit_protocol_email_log.length + 1}`, request_key: body.requestKey, service_visit_id: visit.id, protocol_id: protocol.id,
    recipient_email: recipient, sender_email: 'biuro@wawis.pl', status: 'sent', sent_by: meId, sent_at: nowIso(), created_at: nowIso(),
  });
  return { data: { status: 'sent', recipientEmail: recipient, requestKey: body.requestKey }, error: null };
}

function embeddedRelations(spec) {
  // `alias:tabela(kolumny)`, `tabela(kolumny)` i `alias:tabela!klucz_fkey(kolumny)` — jak PostgREST.
  return [...String(spec || '').matchAll(/(?:([a-z_]+):)?([a-z_]+)(?:!([a-z_]+))?\(([^()]*)\)/g)]
    .map((match) => ({ alias: match[1] || match[2], table: match[2], hint: match[3] || '' }))
    .filter((relation) => relation.table !== 'count');
}

// Kolumna klucza obcego w wierszu (relacja „do jednego”) albo null.
function foreignKeyColumn(row, relation, tableName) {
  if (relation.hint) {
    const column = relation.hint.replace(new RegExp(`^${tableName}_`), '').replace(/_fkey$/, '');
    return column in row ? column : null;
  }
  const singular = relation.table.replace(/s$/, '');
  const last = singular.split('_').pop();
  for (const column of [`${singular}_id`, `${last}_id`]) if (column in row) return column;
  return null;
}

export function attachEmbeddedTables({ rows, spec, tableName, store }) {
  // 15.27: dołączanie powiązanych tabel tylko tam, gdzie relację da się pewnie rozpoznać (inaczej jak dotąd —
  // bez pola). Odmowa jak na produkcji, gdy konto aplikacji nie może czytać dołączanej tabeli.
  const relations = embeddedRelations(spec).filter((relation) => Array.isArray(store[relation.table]) || relation.table in PRODUCTION_TABLE_ACCESS);
  if (!relations.length) return null;
  for (const relation of relations) {
    const denied = productionTableAccessError(relation.table, 'select');
    if (denied) return denied;
  }
  const list = Array.isArray(rows) ? rows : (rows ? [rows] : []);
  const ownSingular = tableName.replace(/s$/, '');
  const ownKey = `${ownSingular}_id`;
  for (const row of list) {
    for (const relation of relations) {
      const target = Array.isArray(store[relation.table]) ? store[relation.table] : [];
      const column = foreignKeyColumn(row, relation, tableName);
      if (column) {
        row[relation.alias] = clone(target.find((item) => String(item.id) === String(row[column])) || null);
      } else if (relation.table.startsWith(`${ownSingular}_`) || target.some((item) => ownKey in item)) {
        row[relation.alias] = clone(target.filter((item) => String(item[ownKey]) === String(row.id)));
      }
    }
  }
  return null;
}

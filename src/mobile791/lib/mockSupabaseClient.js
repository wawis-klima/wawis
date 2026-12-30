import { createMockMfa } from '../../lib/mockMfa.js';
// 15.25: uprawnienia jak na produkcji (zapis uprawnień konta aplikacji — ../../lib/supabaseProductionAccess.js).
import { productionTableAccessError } from '../../lib/supabaseProductionAccess.js';
// 15.28: funkcje bazy wspólne dla obu atrap (wzorowane na definicjach produkcji).
import { handleSharedMockRpc, recordMobileChange } from '../../lib/mockSharedRpc.js';
import { mockContractorDuplicateError, mockDeviceUniqueError } from '../../lib/mockClientDeviceRules.js';
import { attachEmbeddedTables, isServiceVisitRpc, mockServiceProtocolEmail, mockServiceVisitRpc } from '../../lib/mockServiceVisits.js';
import { mockCreateUserAccount } from '../../lib/mockUserAccounts.js';
const MOCK_SESSION_KEY = 'klima-mock-supabase-session';
const MOCK_STORE_KEY = 'klima-mock-supabase-store-v3';
const MOCK_RESET_EVENT = 'klima:mock-reset';
const MOCK_SIGNED_PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAF/gL+3MxZ5wAAAABJRU5ErkJggg==';


function nowIso() {
  return new Date().toISOString();
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function createMockUser({ id, email, full_name, role }) {
  return {
    id,
    email,
    user_metadata: { full_name, role },
    app_metadata: {},
    aud: 'authenticated',
    role: 'authenticated',
    created_at: '2026-01-01T08:00:00.000Z',
  };
}

function createSeedData() {
  const admin = createMockUser({
    id: 'mock-admin-1',
    email: 'admin@wawis.test',
    full_name: 'Administrator Testowy',
    role: 'Administrator',
  });
  const worker = createMockUser({
    id: 'mock-worker-1',
    email: 'pracownik@wawis.test',
    full_name: 'Pracownik Testowy',
    role: 'Pracownik',
  });

  const profiles = [admin, worker].map((user) => ({
    id: user.id,
    full_name: user.user_metadata.full_name,
    email: user.email,
    role: user.user_metadata.role,
  }));

  const jobs = [
    {
      id: 'mock-job-001',
      title: 'Montaż testowy — Nowe',
      client: 'Klient Testowy A',
      email: 'klient.a@example.test',
      phone: '500100200',
      city: 'Warszawa',
      street: 'Klimatyczna 12',
      location: 'Warszawa, Klimatyczna 12',
      status: 'Nowe',
      installation_date: '2026-05-04',
      device_model: 'Daikin Mock 3.5 kW',
      device_serial_number: 'MOCK-DAI-001',
      admin_note: 'Mock do testów E2E desktop.',
      created_at: '2026-04-20T08:30:00.000Z',
      created_by: admin.id,
      main_technician_id: worker.id,
      installer_ids: [worker.id],
      contractor_id: 'mock-contractor-001',
      sms_consent: true,
      sms_reminder_enabled: true,
      service_due_date: '2027-05-04',
      last_sms_sent_at: null,
      last_sms_status: null,
      last_sms_error: null,
      sms_recipient_phone: '500100200',
    },
    {
      id: 'mock-job-002',
      title: 'Montaż testowy — W trakcie',
      client: 'Klient Testowy B',
      email: 'klient.b@example.test',
      phone: '500300400',
      city: 'Kraków',
      street: 'Chłodna 5',
      location: 'Kraków, Chłodna 5',
      status: 'W trakcie',
      installation_date: '2026-05-05',
      device_model: 'JW: Mitsubishi Mock JW 2,5 kW | JZ: Mitsubishi Mock JZ 2,5 kW',
      device_serial_number: 'JW: MOCK-MIT-JW-002 | JZ: MOCK-MIT-JZ-002',
      admin_note: '',
      created_at: '2026-04-21T09:45:00.000Z',
      created_by: admin.id,
      main_technician_id: worker.id,
      installer_ids: [worker.id],
      contractor_id: 'mock-contractor-002',
      sms_consent: true,
      sms_reminder_enabled: true,
      service_due_date: '2027-05-05',
      last_sms_sent_at: null,
      last_sms_status: null,
      last_sms_error: null,
      sms_recipient_phone: '500300400',
    },
    {
      id: 'mock-job-003',
      title: 'Montaż testowy — Zakończone',
      client: 'Klient Testowy C Zakończony',
      email: 'klient.c@example.test',
      phone: '500500600',
      city: 'Gdańsk',
      street: 'Serwisowa 9',
      location: 'Gdańsk, Serwisowa 9',
      status: 'Zakończone',
      installation_date: '2026-05-06',
      device_model: 'LG Mock 3.5 kW',
      device_serial_number: 'MOCK-LG-003',
      admin_note: 'Zakończona karta do testów blokad pracownika.',
      created_at: '2026-04-22T10:15:00.000Z',
      created_by: admin.id,
      completed_at: '2026-04-22T11:05:00.000Z',
      completed_by: worker.id,
      main_technician_id: worker.id,
      installer_ids: [worker.id],
      contractor_id: 'mock-contractor-003',
      sms_consent: true,
      sms_reminder_enabled: true,
      service_due_date: '2027-05-06',
      last_sms_sent_at: null,
      last_sms_status: null,
      last_sms_error: null,
      sms_recipient_phone: '500500600',
    },
    {
      id: 'mock-job-004',
      title: 'Montaż testowy — Cudzy',
      client: 'Klient Testowy D Cudzy',
      email: 'klient.d@example.test',
      phone: '500700800',
      city: 'Łódź',
      street: 'Obca 4',
      location: 'Łódź, Obca 4',
      status: 'W trakcie',
      installation_date: '2026-05-07',
      device_model: 'Toshiba Mock 2.5 kW',
      device_serial_number: 'MOCK-TOS-004',
      admin_note: 'Cudza karta do testów blokad pracownika.',
      created_at: '2026-04-23T11:00:00.000Z',
      created_by: admin.id,
      main_technician_id: admin.id,
      installer_ids: [admin.id],
      contractor_id: 'mock-contractor-004',
      sms_consent: true,
      sms_reminder_enabled: true,
      service_due_date: '2027-05-07',
      last_sms_sent_at: null,
      last_sms_status: null,
      last_sms_error: null,
      sms_recipient_phone: '500700800',
    },
    {
      id: 'mock-job-005',
      title: 'Montaż testowy — Multi-Split 3×JW',
      client: 'Klient Testowy Multi-Split',
      email: 'multi.test@example.test',
      phone: '500800900',
      city: 'Zawiercie',
      street: 'Multi-Splitowa 3',
      location: 'Zawiercie, Multi-Splitowa 3',
      status: 'W trakcie',
      installation_date: '2026-07-24',
      device_model: 'JW1: Rotenso Model JW 1 (TEST) | JW2: Rotenso Model JW 2 (TEST) | JW3: Rotenso Model JW 3 (TEST) | JZ: Rotenso Multi-Split JZ (TEST)',
      device_serial_number: 'JW1: TEST-MULTI-JW-1 | JW2: TEST-MULTI-JW-2 | JW3: TEST-MULTI-JW-3 | JZ: TEST-MULTI-JZ-1',
      admin_note: 'Karta testowa multi-split: jeden agregat i trzy jednostki wewnętrzne.',
      created_at: '2026-07-24T06:00:00.000Z',
      created_by: admin.id,
      main_technician_id: worker.id,
      installer_ids: [worker.id],
      contractor_id: 'mock-contractor-005',
      sms_consent: true,
      sms_reminder_enabled: true,
      service_due_date: '2027-07-24',
      last_sms_sent_at: null,
      last_sms_status: null,
      last_sms_error: null,
      sms_recipient_phone: '500800900',
    },
  ];

  return {
    users: [admin, worker],
    profiles,
    jobs,
    job_access: [
      { id: 'mock-access-001', job_id: 'mock-job-001', user_id: worker.id },
      { id: 'mock-access-002', job_id: 'mock-job-002', user_id: worker.id },
      { id: 'mock-access-003', job_id: 'mock-job-003', user_id: worker.id },
      { id: 'mock-access-004', job_id: 'mock-job-005', user_id: worker.id },
    ],
    comments: [
      { id: 'mock-comment-001', job_id: 'mock-job-001', author_id: admin.id, type: 'note', text: 'Komentarz testowy administratora.', created_at: '2026-04-22T10:00:00.000Z' },
    ],
    photos: [],
    notifications: [
      { id: 'mock-notification-001', user_id: admin.id, title: 'Mock E2E', body: 'Powiadomienie testowe', is_read: false, created_at: '2026-04-22T11:00:00.000Z', link_job_id: 'mock-job-001' },
    ],
    contractors: [
      { id: 'mock-contractor-001', company_name: 'Klient Testowy A', email: 'klient.a@example.test', phone: '500100200', city: 'Warszawa', street: 'Klimatyczna 12', is_active: true, created_at: '2026-04-10T08:00:00.000Z' },
      { id: 'mock-contractor-002', company_name: 'Klient Testowy B', email: 'klient.b@example.test', phone: '500300400', city: 'Kraków', street: 'Chłodna 5', is_active: true, created_at: '2026-04-11T08:00:00.000Z' },
      { id: 'mock-contractor-003', company_name: 'Klient Testowy C Zakończony', email: 'klient.c@example.test', phone: '500500600', city: 'Gdańsk', street: 'Serwisowa 9', is_active: true, created_at: '2026-04-12T08:00:00.000Z' },
      { id: 'mock-contractor-004', company_name: 'Klient Testowy D Cudzy', email: 'klient.d@example.test', phone: '500700800', city: 'Łódź', street: 'Obca 4', is_active: true, created_at: '2026-04-13T08:00:00.000Z' },
      { id: 'mock-contractor-005', company_name: 'Klient Testowy Multi-Split', email: 'multi.test@example.test', phone: '500800900', city: 'Zawiercie', street: 'Multi-Splitowa 3', is_active: true, created_at: '2026-07-24T06:00:00.000Z' },
    ],
    devices: [
      { id: 'mock-device-001', contractor_id: 'mock-contractor-001', contractor_name: 'Klient Testowy A', contractor_city: 'Warszawa', contractor_phone: '500100200', contractor_email: 'klient.a@example.test', contractor_street: 'Klimatyczna 12', model: 'Daikin Mock 3.5 kW', serial_number: 'MOCK-DAI-001', installation_date: '2026-05-04', status: 'aktywne', notes: '', source_job_id: 'mock-job-001', source_kind: 'job', service_reminder_years: 1, created_at: '2026-04-20T08:30:00.000Z', updated_at: '2026-04-20T08:30:00.000Z' },
      { id: 'mock-device-002', contractor_id: 'mock-contractor-002', contractor_name: 'Klient Testowy B', contractor_city: 'Kraków', contractor_phone: '500300400', contractor_email: 'klient.b@example.test', contractor_street: 'Chłodna 5', model: 'JW: Mitsubishi Mock JW 2,5 kW | JZ: Mitsubishi Mock JZ 2,5 kW', serial_number: 'JW: MOCK-MIT-JW-002 | JZ: MOCK-MIT-JZ-002', installation_date: '2026-05-05', status: 'aktywne', notes: '', source_job_id: 'mock-job-002', source_kind: 'job', service_reminder_years: 1, created_at: '2026-04-21T09:45:00.000Z', updated_at: '2026-04-21T09:45:00.000Z' },
      { id: 'mock-device-003', contractor_id: 'mock-contractor-003', contractor_name: 'Klient Testowy C Zakończony', contractor_city: 'Gdańsk', contractor_phone: '500500600', contractor_email: 'klient.c@example.test', contractor_street: 'Serwisowa 9', model: 'LG Mock 3.5 kW', serial_number: 'MOCK-LG-003', installation_date: '2026-05-06', status: 'aktywne', notes: '', source_job_id: 'mock-job-003', source_kind: 'job', service_reminder_years: 1, created_at: '2026-04-22T10:15:00.000Z', updated_at: '2026-04-22T10:15:00.000Z' },
      { id: 'mock-device-004', contractor_id: 'mock-contractor-004', contractor_name: 'Klient Testowy D Cudzy', contractor_city: 'Łódź', contractor_phone: '500700800', contractor_email: 'klient.d@example.test', contractor_street: 'Obca 4', model: 'Toshiba Mock 2.5 kW', serial_number: 'MOCK-TOS-004', installation_date: '2026-05-07', status: 'aktywne', notes: '', source_job_id: 'mock-job-004', source_kind: 'job', service_reminder_years: 1, created_at: '2026-04-23T11:00:00.000Z', updated_at: '2026-04-23T11:00:00.000Z' },
      { id: 'mock-device-005', contractor_id: 'mock-contractor-005', contractor_name: 'Klient Testowy Multi-Split', contractor_city: 'Zawiercie', contractor_phone: '500800900', contractor_email: 'multi.test@example.test', contractor_street: 'Multi-Splitowa 3', model: 'JW1: Rotenso Model JW 1 (TEST) | JW2: Rotenso Model JW 2 (TEST) | JW3: Rotenso Model JW 3 (TEST) | JZ: Rotenso Multi-Split JZ (TEST)', serial_number: 'JW1: TEST-MULTI-JW-1 | JW2: TEST-MULTI-JW-2 | JW3: TEST-MULTI-JW-3 | JZ: TEST-MULTI-JZ-1', installation_date: '2026-07-24', status: 'aktywne', notes: 'Karta testowa zdjęć multi-split.', source_job_id: 'mock-job-005', source_kind: 'job', service_reminder_years: 1, created_at: '2026-07-24T06:00:00.000Z', updated_at: '2026-07-24T06:00:00.000Z' },
    ],
    sms_settings: {
      is_enabled: true,
      sender_name: 'WAWIS',
      service_phone: '600700800',
      company_name: 'Wawis Klimatyzacja',
      template_service_reminder: 'Dzień dobry, przypominamy o serwisie klimatyzacji {{device_model}}.',
    },
    sms_log: [
      { id: 'mock-sms-001', job_id: 'mock-job-001', device_id: null, recipient_phone: '500100200', message: 'SMS testowy', status: 'sent', sent_at: '2026-04-23T12:00:00.000Z', created_at: '2026-04-23T12:00:00.000Z' },
    ],
    job_protocols: [],
    job_protocol_email_log: [],
    push_subscriptions: [],
  };
}

function getSharedStorage() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function getSessionStorage() {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function persistSession(session) {
  const storage = getSessionStorage();
  if (!storage) return;
  if (session) storage.setItem(MOCK_SESSION_KEY, JSON.stringify(session));
  else storage.removeItem(MOCK_SESSION_KEY);
}

function restoreSession(users) {
  const storage = getSessionStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(MOCK_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const user = users.find((item) => item.id === parsed?.user?.id) || null;
    return user ? { access_token: `mock-token-${user.id}`, user } : null;
  } catch {
    return null;
  }
}

function restoreSharedStore() {
  const storage = getSharedStorage();
  if (!storage) return createSeedData();
  try {
    const raw = storage.getItem(MOCK_STORE_KEY);
    return raw ? JSON.parse(raw) : createSeedData();
  } catch {
    return createSeedData();
  }
}

class MockQueryBuilder {
  constructor(store, tableName, onMutation) {
    this.store = store;
    this.tableName = tableName;
    this.filters = [];
    this.sorters = [];
    this.rangeValue = null;
    this.limitValue = null;
    this.maybeSingleMode = false;
    this.pendingMutation = null;
    this.onMutation = onMutation;
  }

  select(columns) {
    if (typeof columns === 'string') this.selectSpec = columns; // 15.53: dołączane tabele wizyt serwisowych
    return this;
  }

  not(field, operator, value) {
    if (operator === 'is') this.filters.push((item) => (item?.[field] ?? null) !== value);
    return this;
  }

  order(field, options = {}) {
    this.sorters.push({ field, ascending: options.ascending !== false });
    return this;
  }

  eq(field, value) {
    this.filters.push((item) => String(item?.[field] ?? '') === String(value ?? ''));
    return this;
  }

  is(field, value) {
    this.filters.push((item) => item?.[field] === value);
    return this;
  }

  // 14.14: ILIKE jak w PostgREST — % i * dowolny ciąg, _ jeden znak, bez rozróżniania wielkości liter.
  ilike(field, pattern) {
    const source = String(pattern ?? '')
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      .replace(/[%*]/g, '.*')
      .replace(/_/g, '.');
    const matcher = new RegExp(`^${source}$`, 'is');
    this.filters.push((item) => matcher.test(String(item?.[field] ?? '')));
    return this;
  }

  in(field, values = []) {
    const normalized = new Set(values.map((value) => String(value)));
    this.filters.push((item) => normalized.has(String(item?.[field] ?? '')));
    return this;
  }

  range(from, to) {
    this.rangeValue = [from, to];
    return this;
  }

  limit(value) {
    this.limitValue = value;
    return this;
  }

  maybeSingle() {
    this.maybeSingleMode = true;
    return this;
  }

  single() {
    this.maybeSingleMode = true;
    return this;
  }

  denyLikeProduction(operation, columns = null) {
    const error = productionTableAccessError(this.tableName, operation, columns);
    if (error && !this.accessError) this.accessError = error;
    return Boolean(error);
  }

  insert(payload) {
    if (this.denyLikeProduction('insert')) return this;
    const rows = Array.isArray(payload) ? payload : [payload];
    const uniqueError = this.tableName === 'devices' ? mockDeviceUniqueError(this.store, rows) : null; // 15.55
    if (uniqueError) { this.accessError = uniqueError; return this; }
    const table = this.getTable();
    const inserted = rows.map((row) => ({
      id: row.id || `mock-${this.tableName}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      created_at: row.created_at || nowIso(),
      // Jak w desktopowej bazie testowej: czas tankowania nadaje serwer.
      ...(this.tableName === 'fuel_entries' ? { fueled_at: row.fueled_at || nowIso() } : {}),
      ...row,
    }));
    table.push(...inserted);
    this.pendingMutation = inserted;
    return this;
  }

  upsert(payload, options = {}) {
    // upsert z ignoreDuplicates = INSERT … ON CONFLICT DO NOTHING (wymaga tylko INSERT), inaczej INSERT i UPDATE.
    if (this.denyLikeProduction('insert') || (!options?.ignoreDuplicates && this.denyLikeProduction('update'))) return this;
    const rows = Array.isArray(payload) ? payload : [payload];
    const table = this.getTable();
    const changed = [];
    for (const row of rows) {
      const id = row.id || row.user_id || row.endpoint || `mock-${this.tableName}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const index = table.findIndex((item) => String(item.id || item.user_id || item.endpoint) === String(id));
      if (index >= 0) {
        table[index] = { ...table[index], ...row, id: table[index].id || row.id || id, updated_at: nowIso() };
        changed.push(table[index]);
      } else {
        const next = { id: row.id || id, created_at: row.created_at || nowIso(), ...row };
        table.push(next);
        changed.push(next);
      }
    }
    this.pendingMutation = changed;
    return this;
  }

  update(payload) {
    this.denyLikeProduction('update', Object.keys(payload || {}));
    this.pendingMutation = { type: 'update', payload };
    return this;
  }

  delete() {
    this.denyLikeProduction('delete');
    this.pendingMutation = { type: 'delete' };
    return this;
  }

  getTable() {
    if (!Array.isArray(this.store[this.tableName])) this.store[this.tableName] = [];
    return this.store[this.tableName];
  }

  applyFilters(rows) {
    return this.filters.reduce((items, filter) => items.filter(filter), rows);
  }

  applySort(rows) {
    const result = [...rows];
    for (const sorter of [...this.sorters].reverse()) {
      result.sort((a, b) => {
        const left = String(a?.[sorter.field] ?? '');
        const right = String(b?.[sorter.field] ?? '');
        return sorter.ascending ? left.localeCompare(right) : right.localeCompare(left);
      });
    }
    return result;
  }

  applyWindow(rows) {
    let result = rows;
    if (this.rangeValue) result = result.slice(this.rangeValue[0], this.rangeValue[1] + 1);
    if (Number.isFinite(this.limitValue)) result = result.slice(0, this.limitValue);
    return result;
  }

  then(resolve, reject) {
    Promise.resolve(this.execute()).then(resolve, reject);
  }

  async execute() {
    // 15.25: odmowa jak na produkcji — przed jakąkolwiek zmianą danych atrapy.
    if (this.accessError) return { data: null, error: { ...this.accessError } };
    if (!this.pendingMutation && this.denyLikeProduction('select')) return { data: null, error: { ...this.accessError } };
    const table = this.getTable();

    if (this.pendingMutation?.type === 'update') {
      const filtered = this.applyFilters(table);
      for (const item of filtered) Object.assign(item, this.pendingMutation.payload, { updated_at: nowIso() });
      this.onMutation?.({ table: this.tableName, event: 'UPDATE', newRows: filtered, oldRows: [] });
      if (this.maybeSingleMode) return { data: clone(filtered[0] || null), error: null }; // jak Supabase i atrapa komputera (14.39)
      return { data: clone(filtered), error: null };
    }

    if (this.pendingMutation?.type === 'delete') {
      const filtered = this.applyFilters(table);
      const deletedIds = new Set(filtered.map((item) => item.id));
      this.store[this.tableName] = table.filter((item) => !deletedIds.has(item.id));
      this.onMutation?.({ table: this.tableName, event: 'DELETE', newRows: [], oldRows: filtered });
      return { data: clone(filtered), error: null };
    }

    if (this.pendingMutation) {
      this.onMutation?.({ table: this.tableName, event: 'INSERT', newRows: this.pendingMutation, oldRows: [] });
      if (this.maybeSingleMode) return { data: clone(this.pendingMutation[0] || null), error: null }; // 15.55: jak Supabase
      return { data: clone(this.pendingMutation), error: null };
    }

    let rows = this.applyWindow(this.applySort(this.applyFilters(table)));
    if (this.maybeSingleMode) rows = rows[0] || null;
    const result = clone(rows);
    if (/^(service_visit|contractors$|devices$)/.test(this.tableName)) { // 15.55: + klienci z urządzeniami
      const embedError = attachEmbeddedTables({ rows: result, spec: this.selectSpec, tableName: this.tableName, store: this.store });
      if (embedError) return { data: null, error: { ...embedError } };
    }
    return { data: result, error: null };
  }
}

// 14.70: aplikacja wczytuje obie atrapy (komputer i telefon — moduły współdzielone), a późniejsza nadpisywała
// window.__KLIMA_MOCK_SUPABASE__ zależnie od kolejności ładowania (wyścig w testach E2E). Teraz łączymy:
// reset/getStore — jak dotąd ostatnia atrapa; mutate — trafia do obu baz; putFile/getFile — z atrapy, która je ma.
function registerMockSupabaseApi(own) {
  const prev = window.__KLIMA_MOCK_SUPABASE__;
  const combined = { ...(prev || {}), ...own };
  combined.mutate = (updater) => {
    const errors = [];
    let result;
    let ok = 0;
    for (const target of [own, prev]) {
      if (!target || typeof target.mutate !== 'function') continue;
      try { const value = target.mutate(updater); if (target === own) result = value; ok += 1; } catch (error) { errors.push(error); }
    }
    if (!ok && errors.length) throw errors[0];
    return result ?? combined.getStore?.();
  };
  if (!own.putFile && prev?.putFile) { combined.putFile = prev.putFile; combined.getFile = prev.getFile; }
  window.__KLIMA_MOCK_SUPABASE__ = combined;
}

export function createMockSupabaseClient() {
  let store = restoreSharedStore();
  const storageObjects = new Map();
  const listeners = new Set();
  const realtimeHandlers = new Set();

  function emitRealtime(change) {
    const rows = change.event === 'DELETE' ? change.oldRows : change.newRows;
    const payloads = (rows?.length ? rows : [{}]).map((row) => ({
      eventType: change.event,
      table: change.table,
      schema: 'public',
      new: change.event === 'DELETE' ? {} : clone(row),
      old: change.event === 'DELETE' ? clone(row) : {},
    }));
    for (const handler of realtimeHandlers) {
      if (handler.filter?.table && handler.filter.table !== change.table) continue;
      if (handler.filter?.event && handler.filter.event !== '*' && handler.filter.event !== change.event) continue;
      for (const payload of payloads) queueMicrotask(() => handler.callback(payload));
    }
  }

  function persistSharedStore(change) {
    // 15.28: rejestr zmian montaży jak wyzwalacze produkcji (synchronizacja przyrostowa iPhone'a).
    recordMobileChange(store, change, nowIso());
    const storage = getSharedStorage();
    storage?.setItem(MOCK_STORE_KEY, JSON.stringify(store));
    if (change) emitRealtime(change);
  }

  // 14.08: naklejki QR — zachowanie zgodne z funkcjami SQL (tylko dane fikcyjne E2E).
  function mockQrStickerRpc(name, payload = {}) {
    if (!Array.isArray(store.qr_stickers)) {
      store.qr_stickers = ['UYE8EYCQ', 'BNKJXZDY', 'CXFBEHEP'].map((code) => ({ code, device_id: null }));
      // 14.24: naklejka QR jest wymagana do zakończenia montażu przez pracownika — urządzenia montaży A–D
      // mają już naklejki (fikcyjne kody), żeby istniejące scenariusze zakończenia działały jak w terenie.
      // Montaż Multi-Split (testy naklejek) i trzy kody powyżej pozostają wolne.
      [['MKAAAA2A', 'mock-device-001'], ['MKAAAA2B', 'mock-device-002'], ['MKAAAA2C', 'mock-device-003'], ['MKAAAA2D', 'mock-device-004']]
        .filter(([, deviceId]) => store.devices.some((item) => item.id === deviceId))
        .forEach(([code, device_id]) => store.qr_stickers.push({ code, device_id }));
    }
    const userId = restoreSession(store.users)?.user?.id || null;
    const role = String(store.profiles.find((item) => item.id === userId)?.role || '').toLowerCase();
    const isAdmin = role === 'administrator' || role === 'admin';
    const isStaff = isAdmin || role === 'pracownik' || role === 'employee';
    const denied = { data: null, error: { message: 'Brak uprawnień.', code: '42501' } };
    if (!isStaff) return denied;
    const normalize = (value) => {
      const code = String(value || '').replace(/[\s-]/g, '').toUpperCase();
      return /^[2-9A-HJKMNP-Z]{8}$/.test(code) ? code : null;
    };
    const deviceIndexOf = (device) => {
      const match = String(device?.source_job_id || '').match(/::device-(\d+)$/);
      return match ? Number(match[1]) : (device?.source_job_id ? 1 : null);
    };
    const info = (deviceId) => {
      const device = store.devices.find((item) => item.id === deviceId) || {};
      const jobId = String(device.source_job_id || '').split('::')[0] || null;
      const job = store.jobs.find((item) => String(item.id) === jobId) || {};
      return {
        device_id: device.id, model: device.model, serial_number: device.serial_number,
        installation_date: device.installation_date, job_id: job.id || null, device_index: deviceIndexOf(device),
        contractor_id: device.contractor_id || null, contractor_name: device.contractor_name || null,
        contractor_phone: device.contractor_phone || null,
        client: job.client || device.contractor_name || null, city: job.city || device.contractor_city || null,
        street: job.street || device.contractor_street || null,
      };
    };
    const save = () => persistSharedStore({ table: 'qr_stickers', event: 'UPDATE', newRows: [], oldRows: [] });
    const assign = (rawCode, deviceId, replace) => {
      const code = normalize(rawCode);
      if (!code) return { ok: false, reason: 'invalid_code' };
      if (!store.devices.some((item) => item.id === deviceId)) return { ok: false, reason: 'device_not_found' };
      const sticker = store.qr_stickers.find((item) => item.code === code);
      if (!sticker) return { ok: false, reason: 'unknown_code', code };
      if (sticker.device_id === deviceId) return { ok: true, code, device_id: deviceId, already: true };
      const canReplace = isAdmin && Boolean(replace);
      if (sticker.device_id && !canReplace) {
        return { ok: false, reason: 'sticker_taken', code, target_device_id: deviceId, device: info(sticker.device_id), can_replace: isAdmin };
      }
      const existing = store.qr_stickers.find((item) => item.device_id === deviceId);
      if (existing && !canReplace) {
        return { ok: false, reason: 'device_has_sticker', code, existing_code: existing.code, target_device_id: deviceId, can_replace: isAdmin };
      }
      if (existing) existing.device_id = null;
      const previous = sticker.device_id;
      sticker.device_id = deviceId;
      save();
      return { ok: true, code, device_id: deviceId, replaced_code: existing?.code || null, previous_device_id: previous };
    };
    if (name === 'qr_sticker_lookup') {
      const code = normalize(payload.p_code);
      if (!code) return { data: { ok: true, status: 'invalid' }, error: null };
      const sticker = store.qr_stickers.find((item) => item.code === code);
      if (!sticker) return { data: { ok: true, status: 'unknown', code }, error: null };
      if (!sticker.device_id) return { data: { ok: true, status: 'free', code }, error: null };
      return { data: { ok: true, status: 'assigned', code, device: info(sticker.device_id) }, error: null };
    }
    if (name === 'qr_sticker_assign_job_device') {
      const job = store.jobs.find((item) => String(item.id) === String(payload.p_job_id || ''));
      if (!job || (!isAdmin && String(job.status || '').toLowerCase() === 'zakończone')) return denied;
      const index = Number(payload.p_device_index);
      const sourceId = index === 1 ? String(job.id) : `${job.id}::device-${index}`;
      const device = store.devices.find((item) => String(item.source_job_id || '') === sourceId);
      if (!device) return { data: { ok: false, reason: 'device_not_saved' }, error: null };
      return { data: assign(payload.p_code, device.id, false), error: null };
    }
    if (name === 'qr_sticker_assign_device') {
      if (!isAdmin) return denied;
      return { data: assign(payload.p_code, payload.p_device_id, payload.p_replace), error: null };
    }
    if (name === 'qr_sticker_unassign') {
      if (!isAdmin) return denied;
      const sticker = store.qr_stickers.find((item) => item.code === normalize(payload.p_code));
      if (!sticker) return { data: { ok: false, reason: 'unknown_code' }, error: null };
      const previous = sticker.device_id;
      sticker.device_id = null;
      save();
      return { data: { ok: true, code: sticker.code, previous_device_id: previous }, error: null };
    }
    if (name === 'qr_stickers_for_job') {
      const jobId = String(payload.p_job_id || '');
      const rows = store.qr_stickers.filter((item) => item.device_id).map((item) => {
        const device = store.devices.find((row) => row.id === item.device_id);
        const source = String(device?.source_job_id || '');
        if (source !== jobId && !source.startsWith(`${jobId}::device-`)) return null;
        return { device_index: deviceIndexOf(device), code: item.code };
      }).filter(Boolean);
      return { data: rows, error: null };
    }
    if (name === 'qr_stickers_for_devices') {
      if (!isAdmin) return { data: [], error: null };
      const ids = new Set(payload.p_device_ids || []);
      return { data: store.qr_stickers.filter((item) => ids.has(item.device_id)).map((item) => ({ device_id: item.device_id, code: item.code })), error: null };
    }
    return { data: null, error: { message: `Mock RPC nie obsługuje funkcji: ${name}` } };
  }

  function resetMockData({ keepSession = false } = {}) {
    store = createSeedData();
    storageObjects.clear();
    persistSharedStore({ table: '*', event: 'UPDATE', newRows: [], oldRows: [] });
    if (!keepSession) persistSession(null);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(MOCK_RESET_EVENT));
    }
    return clone(store);
  }


  function notifyAuth(session) {
    for (const listener of listeners) {
      queueMicrotask(() => listener('SIGNED_IN', session));
    }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.key !== MOCK_STORE_KEY || !event.newValue) return;
      try {
        store = JSON.parse(event.newValue);
        for (const table of ['jobs', 'job_access', 'comments', 'photos', 'notifications']) {
          emitRealtime({ table, event: 'UPDATE', newRows: [], oldRows: [] });
        }
      } catch {
        // Nieprawidłowe dane testowe nie powinny zatrzymać strony E2E.
      }
    });
    registerMockSupabaseApi({
      reset: resetMockData,
      getStore: () => clone(store),
      // 14.70: dopisanie danych testowych także do bazy telefonu (patrz registerMockSupabaseApi).
      mutate: (updater) => { if (typeof updater === 'function') updater(store); return clone(store); },
      credentials: MOCK_SUPABASE_CREDENTIALS,
    });
  }

  // 14.72: atrapa kodu z telefonu (MFA).
  const mockMfa = createMockMfa({
    getUserId: () => restoreSession(store.users)?.user?.id || '',
    emit: (event) => {
      const session = restoreSession(store.users);
      for (const listener of listeners) queueMicrotask(() => listener(event, session));
    },
  });

  const client = {
    auth: {
      mfa: mockMfa.api,
      async getSession() {
        return { data: { session: restoreSession(store.users) }, error: null };
      },
      async signInWithPassword({ email, password }) {
        const normalizedEmail = normalizeEmail(email);
        const user = store.users.find((item) => normalizeEmail(item.email) === normalizedEmail);
        if (!user || !String(password || '').trim()) {
          return { data: { user: null, session: null }, error: { message: 'Nieprawidłowe dane logowania mock.' } };
        }
        const session = { access_token: `mock-token-${user.id}`, user };
        persistSession(session);
        mockMfa.onSignIn(user.id);
        notifyAuth(session);
        return { data: { user, session }, error: null };
      },
      async signOut() {
        persistSession(null);
        for (const listener of listeners) queueMicrotask(() => listener('SIGNED_OUT', null));
        return { error: null };
      },
      async signUp({ email, password, options }) {
        const id = `mock-user-${Date.now()}`;
        const user = createMockUser({
          id,
          email,
          full_name: options?.data?.full_name || email,
          role: options?.data?.role || 'Pracownik',
        });
        store.users.push(user);
        store.profiles.push({ id, full_name: user.user_metadata.full_name, email: user.email, role: user.user_metadata.role });
        persistSharedStore({ table: 'profiles', event: 'INSERT', newRows: [store.profiles.at(-1)], oldRows: [] });
        return { data: { user }, error: password ? null : { message: 'Hasło jest wymagane.' } };
      },
      onAuthStateChange(callback) {
        listeners.add(callback);
        return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } };
      },
    },
    from(tableName) {
      return new MockQueryBuilder(store, tableName, persistSharedStore);
    },
    async rpc(name, payload = {}) {
      {
        const sharedMeId = restoreSession(store.users)?.user?.id || '';
        const sharedRole = (store.profiles || []).find((item) => String(item.id) === String(sharedMeId))?.role || '';
        const mutated = handleSharedMockRpc({ name, payload, store, meId: sharedMeId, meRole: sharedRole, now: nowIso() });
        if (mutated !== undefined) {
      if (!mutated.error && ['admin_delete_job_device', 'admin_delete_job_indoor_unit', 'admin_set_job_vat_invoice_issued', 'admin_confirm_job_vat_invoice_fakturownia'].includes(name)) {
          const job = (store.jobs || []).find((item) => String(item.id) === String(payload.p_job_id));
          if (job) persistSharedStore({ table: 'jobs', event: 'UPDATE', newRows: [job], oldRows: [] });
        } else if (!mutated.error) {
          persistSharedStore(null);
        }
          return mutated;
        }
      }
      // 15.53: wizyty serwisowe i protokół — wspólne z atrapą komputera.
      if (isServiceVisitRpc(name)) {
        const meId = restoreSession(store.users)?.user?.id || '';
        const meRole = String((store.profiles || []).find((item) => String(item.id) === String(meId))?.role || '');
        const result = mockServiceVisitRpc({ name, payload, store, meId, meRole, nowIso, storedFile: (path) => {
          const file = storageObjects.get(`service-visit-files/${path}`);
          return file ? { size: file.size ?? file.byteLength ?? 0 } : null;
        } });
        if (!result.error) persistSharedStore(null);
        return result;
      }
      // 14.76: Diagnostyka — logowania kont i blokada (jak admin_list_user_logins_v1476 / admin_set_user_blocked_v1476).
      if (name === 'admin_list_user_logins_v1476' || name === 'admin_set_user_blocked_v1476') {
        const me = restoreSession(store.users)?.user?.id || "";
        const profiles = Array.isArray(store.profiles) ? store.profiles : [];
        const meProfile = profiles.find((item) => String(item.id) === String(me));
        if (!/^(admin|administrator)$/i.test(String(meProfile?.role || '').trim())) {
          return { data: null, error: { message: 'Tylko administrator może przeglądać logowania.', code: '42501' } };
        }
        if (!store.__userBlocks || typeof store.__userBlocks !== 'object') store.__userBlocks = {};
        if (name === 'admin_set_user_blocked_v1476') {
          const target = String(payload.p_user_id || '');
          if (target === String(me)) return { data: null, error: { message: 'Nie można zablokować własnego konta.' } };
          if (!profiles.some((item) => String(item.id) === target)) return { data: null, error: { message: 'Nie znaleziono konta.' } };
          store.__userBlocks[target] = payload.p_blocked === true;
          return { data: { userId: target, blocked: payload.p_blocked === true, sessionsEnded: payload.p_blocked === true ? 1 : 0 }, error: null };
        }
        return { data: profiles.map((item) => {
          const blocked = store.__userBlocks[String(item.id)] === true;
          return { userId: item.id, fullName: item.full_name || item.email, email: item.email || null, role: item.role, isSelf: String(item.id) === String(me), blocked,
            sessions: blocked ? [] : [{ createdAt: '2026-11-20T06:45:00Z', lastActiveAt: '2026-11-22T06:30:00Z',
              userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', current: String(item.id) === String(me) }] };
        }), error: null };
      }
      if (name === 'change_job_status_guarded') {
        const job = store.jobs.find((item) => String(item.id || '') === String(payload.p_job_id || ''));
        if (!job) return { data: { outcome: 'not_found', id: payload.p_job_id }, error: null };
        const expectedStatus = payload.p_expected_status ?? null;
        const currentStatus = job.status ?? null;
        if (String(currentStatus ?? '') === String(payload.p_new_status ?? '')) {
          return { data: { outcome: 'already_applied', id: job.id, status: job.status }, error: null };
        }
        if (String(currentStatus ?? '') !== String(expectedStatus ?? '')) {
          return {
            data: {
              outcome: 'conflict',
              id: job.id,
              current_status: currentStatus,
              expected_status: expectedStatus,
              requested_status: payload.p_new_status,
            },
            error: null,
          };
        }
        const previous = clone(job);
        job.status = payload.p_new_status;
        job.updated_at = nowIso();
        persistSharedStore({ table: 'jobs', event: 'UPDATE', newRows: [job], oldRows: [previous] });

        return { data: { outcome: 'changed', id: job.id, status: job.status }, error: null };
      }
      if (name === 'admin_delete_job_idempotent') {
        const jobId = String(payload.p_job_id || '');
        const deleted = store.jobs.find((job) => String(job.id || '') === jobId);
        if (!deleted) {
          return {
            data: {
              outcome: 'not_found',
              id: payload.p_job_id,
              operation_id: payload.p_operation_id,
            },
            error: null,
          };
        }
        store.jobs = store.jobs.filter((job) => String(job.id || '') !== jobId);
        for (const tableName of ['job_access', 'comments', 'photos', 'nameplate_manual_verifications', 'job_protocols', 'job_protocol_email_log']) {
          if (Array.isArray(store[tableName])) {
            store[tableName] = store[tableName].filter((row) => String(row.job_id || '') !== jobId);
          }
        }
        persistSharedStore({ table: 'jobs', event: 'DELETE', newRows: [], oldRows: [deleted] });

        return {
          data: {
            outcome: 'deleted',
            id: deleted.id,
            operation_id: payload.p_operation_id,
          },
          error: null,
        };
      }
      if (name === 'get_fuel_tank_status') {
        if (!Array.isArray(store.fuel_tank_movements) || !store.fuel_tank_movements.length) {
          store.fuel_tank_movements = [{
            id: 'mock-fuel-tank-opening',
            movement_type: 'opening',
            delta_liters: 5000,
            fuel_entry_id: null,
            note: 'Stan początkowy zbiornika — dostawa 5000 l',
            happened_at: '2026-10-07T07:57:00.000Z',
            created_by: null,
            created_at: '2026-10-07T07:57:00.000Z',
          }];
        }
        const balance = store.fuel_tank_movements.reduce((sum, movement) => sum + (Number(movement.delta_liters) || 0), 0);
        const supplied = store.fuel_tank_movements.reduce((sum, movement) => Number(movement.delta_liters) > 0 ? sum + Number(movement.delta_liters) : sum, 0);
        const used = store.fuel_tank_movements.reduce((sum, movement) => movement.movement_type === 'refuel' ? sum + Math.abs(Number(movement.delta_liters) || 0) : sum, 0);
        const opening = store.fuel_tank_movements.find((movement) => movement.movement_type === 'opening');
        const latest = [...store.fuel_tank_movements].sort((left, right) => String(right.happened_at || '').localeCompare(String(left.happened_at || '')))[0];
        return {
          data: {
            balance_liters: balance,
            supplied_liters: supplied,
            used_liters: used,
            tracking_started_at: opening?.happened_at || null,
            last_movement_at: latest?.happened_at || null,
          },
          error: null,
        };
      }
      if (name === 'admin_add_fuel_tank_movement') {
        if (!Array.isArray(store.fuel_tank_movements) || !store.fuel_tank_movements.length) {
          store.fuel_tank_movements = [{
            id: 'mock-fuel-tank-opening',
            movement_type: 'opening',
            delta_liters: 5000,
            fuel_entry_id: null,
            note: 'Stan początkowy zbiornika — dostawa 5000 l',
            happened_at: '2026-10-07T07:57:00.000Z',
            created_by: null,
            created_at: '2026-10-07T07:57:00.000Z',
          }];
        }
        const movement = {
          id: `mock-fuel-tank-${Date.now()}`,
          movement_type: payload.p_movement_type || 'delivery',
          delta_liters: Number(payload.p_liters) || 0,
          fuel_entry_id: null,
          note: payload.p_note || null,
          happened_at: nowIso(),
          created_by: restoreSession(store.users)?.user?.id || null,
          created_at: nowIso(),
        };
        store.fuel_tank_movements.push(movement);
        persistSharedStore({ table: 'fuel_tank_movements', event: 'INSERT', newRows: [movement], oldRows: [] });

        return { data: clone(movement), error: null };
      }
      if (name === 'admin_delete_jobs_recoverable') {
        const requestedIds = new Set((Array.isArray(payload.p_ids) ? payload.p_ids : []).map((id) => String(id || '')));
        const onlyUnlinked = Boolean(payload.p_only_unlinked);
        const deleted = store.jobs.filter((job) => (
          requestedIds.has(String(job.id || ''))
          && (!onlyUnlinked || !job.contractor_id)
        ));
        const deletedIds = new Set(deleted.map((job) => String(job.id || '')));
        store.jobs = store.jobs.filter((job) => !deletedIds.has(String(job.id || '')));
        for (const tableName of ['job_access', 'comments', 'photos', 'nameplate_manual_verifications', 'job_protocols', 'job_protocol_email_log']) {
          if (Array.isArray(store[tableName])) {
            store[tableName] = store[tableName].filter((row) => !deletedIds.has(String(row.job_id || '')));
          }
        }
        if (deleted.length) persistSharedStore({ table: 'jobs', event: 'DELETE', newRows: [], oldRows: deleted });
        return { data: clone(deleted.map((job) => ({ id: job.id }))), error: null };
      }
      if (name === 'admin_cleanup_sms_duplicate_logs') return { data: { ok: true, mock: true }, error: null };
      if (name === 'admin_get_sms_module_snapshot') return { data: { settings: store.sms_settings, logs: store.sms_log }, error: null };
      if (name === 'admin_get_sms_settings') return { data: clone(store.sms_settings), error: null };
      if (name === 'admin_upsert_sms_settings') {
        store.sms_settings = {
          ...store.sms_settings,
          is_enabled: !!payload.p_is_enabled,
          sender_name: payload.p_sender_name || store.sms_settings.sender_name,
          service_phone: payload.p_service_phone || store.sms_settings.service_phone,
          company_name: payload.p_company_name || store.sms_settings.company_name,
          template_service_reminder: payload.p_template_service_reminder || store.sms_settings.template_service_reminder,
        };
        return { data: store.sms_settings, error: null };
      }
      if (name === 'admin_get_contractors_catalog') {
        const items = [...store.contractors].sort((left, right) => {
          const byName = String(left.company_name || '').localeCompare(String(right.company_name || ''), 'pl', { sensitivity: 'base' });
          if (byName !== 0) return byName;
          const byCreated = String(right.created_at || '').localeCompare(String(left.created_at || ''));
          if (byCreated !== 0) return byCreated;
          return String(left.id || '').localeCompare(String(right.id || ''));
        });
        return {
          data: {
            generated_at: nowIso(),
            total: items.length,
            items: clone(items),
          },
          error: null,
        };
      }
      if (name === 'admin_list_contractors') return { data: clone(store.contractors), error: null };
      if (name === 'admin_list_devices_with_contractor') return { data: clone(store.devices), error: null };
      if (name === 'admin_get_contractor_devices') return { data: clone(store.devices.filter((device) => device.contractor_id === payload.p_contractor_id)), error: null };
      if (name === 'save_job_contractor_nip') {
        const contractor = store.contractors.find((item) => String(item.id || '') === String(payload.p_contractor_id || ''));
        if (!contractor) return { data: null, error: { message: 'Nie znaleziono klienta.' } };
        contractor.nip = String(payload.p_nip || '').replace(/\D+/g, '');
        contractor.updated_at = nowIso();
        return { data: contractor.nip || null, error: null };
      }
      if (name === 'admin_sync_device_from_job') return { data: { synced: true }, error: null };
      if (name === 'admin_sync_devices_from_jobs') return { data: clone(store.devices), error: null };
      if (name === 'admin_get_device_sms_history') return { data: clone(store.sms_log), error: null };
      if (name === 'admin_update_device_status') {
        const device = store.devices.find((item) => item.id === payload.p_id);
        if (device) device.status = payload.p_status;
        return { data: clone(device || { id: payload.p_id, status: payload.p_status }), error: null };
      }
      if (name === 'admin_upsert_device') {
        const device = {
          id: payload.p_id || `mock-device-${Date.now()}`,
          contractor_id: payload.p_contractor_id || '',
          model: payload.p_model || '',
          serial_number: payload.p_serial_number || '',
          installation_date: payload.p_installation_date || '',
          status: payload.p_status || 'aktywne',
          notes: payload.p_notes || '',
          source_job_id: payload.p_source_job_id || '',
          source_kind: payload.p_source_kind || 'manual',
          updated_at: nowIso(),
        };
        const index = store.devices.findIndex((item) => item.id === device.id);
        if (index >= 0) store.devices[index] = { ...store.devices[index], ...device };
        else store.devices.push(device);
        return { data: clone(index >= 0 ? store.devices[index] : device), error: null };
      }
      if (name === 'worker_create_or_get_contractor_for_job') {
        const companyName = String(payload.p_company_name || '').trim();
        const phone = String(payload.p_phone || '').trim();
        const email = String(payload.p_email || '').trim().toLowerCase();
        const existing = store.contractors.find((item) => (
          String(item.company_name || '').trim().toLowerCase() === companyName.toLowerCase()
          || (phone && String(item.phone || '').replace(/\D+/g, '') === phone.replace(/\D+/g, ''))
          || (email && String(item.email || '').trim().toLowerCase() === email)
        ));
        if (existing) return { data: clone(existing), error: null };
        const contractor = {
          id: `mock-contractor-${Date.now()}`,
          company_name: companyName || 'Kontrahent mock',
          contact_person: '',
          email,
          phone,
          city: payload.p_city || '',
          street: payload.p_street || '',
          addresses: [],
          notes: 'Utworzono przez pracownika z mobilnego formularza nowego klienta.',
          nip: '',
          is_active: true,
          updated_at: nowIso(),
        };
        store.contractors.push(contractor);
        return { data: clone(contractor), error: null };
      }
      if (name === 'admin_upsert_contractor') {
        const duplicate = mockContractorDuplicateError(store, payload); // 15.55: jak wyzwalacz na produkcji
        if (duplicate) return { data: null, error: duplicate };
        const addresses = Array.isArray(payload.p_addresses)
          ? payload.p_addresses.map((address, index) => ({
            id: address?.id || `mock-address-${index + 1}`,
            label: address?.label || `Adres ${index + 1}`,
            city: address?.city || '',
            street: address?.street || '',
            notes: address?.notes || '',
            is_primary: Boolean(address?.is_primary),
          }))
          : [];
        const primaryAddress = addresses.find((address) => address.is_primary) || addresses[0] || null;
        const contractor = {
          id: payload.p_id || `mock-contractor-${Date.now()}`,
          company_name: payload.p_company_name || 'Kontrahent mock',
          contact_person: payload.p_contact_person || '',
          email: payload.p_email || '',
          phone: payload.p_phone || '',
          city: primaryAddress?.city || payload.p_city || '',
          street: primaryAddress?.street || payload.p_street || '',
          addresses,
          notes: payload.p_notes || '',
          nip: payload.p_nip || '',
          is_active: payload.p_is_active !== false,
          updated_at: nowIso(),
        };
        const index = store.contractors.findIndex((item) => item.id === contractor.id);
        if (index >= 0) store.contractors[index] = { ...store.contractors[index], ...contractor };
        else store.contractors.push(contractor);
        return { data: clone(index >= 0 ? store.contractors[index] : contractor), error: null };
      }
      if (name === 'admin_delete_contractor') {
        store.contractors = store.contractors.filter((item) => item.id !== payload.p_id);
        return { data: true, error: null };
      }
      if (name === 'admin_delete_device') {
        store.devices = store.devices.filter((item) => item.id !== payload.p_id);
        return { data: true, error: null };
      }
      if (name === 'admin_delete_comment') {
        store.comments = store.comments.filter((item) => item.id !== payload.p_comment_id);
        return { data: true, error: null };
      }
      if (name === 'save_job_concurrent_v1168') {
        const job = store.jobs.find((item) => String(item.id) === String(payload.p_id));
        if (!job) return { data: null, error: { message: 'Nie zapisano karty. Brak uprawnień albo karta nie istnieje.', code: '42501' } };

        const fields = payload.p_fields && typeof payload.p_fields === 'object' && !Array.isArray(payload.p_fields)
          ? payload.p_fields
          : {};
        const expected = payload.p_expected && typeof payload.p_expected === 'object' && !Array.isArray(payload.p_expected)
          ? payload.p_expected
          : {};
        const normalizeComparable = (value) => value === undefined ? null : value;
        const normalizeIds = (value) => Array.isArray(value)
          ? [...new Set(value.map((item) => String(item || '').trim()).filter(Boolean))].sort()
          : null;

        // Jak produkcja (hotfix v1181): konflikt tylko, gdy wartość w bazie różni się i od bazowej,
        // i od docelowej — ponowne wysłanie tej samej wartości nie jest konfliktem.
        for (const key of Object.keys(fields)) {
          const current = JSON.stringify(normalizeComparable(job[key]));
          if (current !== JSON.stringify(normalizeComparable(expected[key]))
            && current !== JSON.stringify(normalizeComparable(fields[key]))) {
            return { data: null, error: { message: `JOB_EDIT_CONFLICT:${key}`, code: 'P0001' } };
          }
        }

        if (payload.p_update_installers) {
          const currentIds = normalizeIds(job.installer_ids);
          const expectedIds = normalizeIds(payload.p_expected_installer_ids);
          if (JSON.stringify(currentIds) !== JSON.stringify(expectedIds)) {
            return { data: null, error: { message: 'JOB_EDIT_CONFLICT:installer_ids', code: 'P0001' } };
          }
        }

        const previousJob = clone(job);
        Object.assign(job, fields);

        if (payload.p_update_installers) {
          const installerIds = normalizeIds(payload.p_installer_ids) || [];
          job.installer_ids = installerIds;
          store.job_access = Array.isArray(store.job_access) ? store.job_access : [];
          for (const userId of installerIds) {
            const exists = store.job_access.some((item) => String(item.job_id) === String(job.id) && String(item.user_id) === String(userId));
            if (!exists) {
              store.job_access.push({
                id: `mock-access-${job.id}-${userId}`,
                job_id: job.id,
                user_id: userId,
              });
            }
          }
        }

        persistSharedStore({ table: 'jobs', event: 'UPDATE', newRows: [job], oldRows: [previousJob] });
        return {
          data: clone({ id: job.id, status: job.status, installer_ids: job.installer_ids ?? null }),
          error: null,
        };
      }
      if (String(name).startsWith('qr_sticker')) return mockQrStickerRpc(name, payload);
      // 14.28/14.29: dane prób szczelności i podpisy instalatorów (dane fikcyjne).
      if (name === 'leak_test_get_v1428' || name === 'leak_test_pending_own_v1429' || name === 'leak_test_sign_own_v1429'
        || name === 'staff_signature_get_own_v1433' || name === 'staff_signature_save_own_v1433' || name === 'staff_signatures_admin_list_v1434') {
        const records = Array.isArray(store.leak_test_records) ? store.leak_test_records : [];
        store.leak_test_signatures = Array.isArray(store.leak_test_signatures) ? store.leak_test_signatures : [];
        const uid = String(restoreSession(store.users)?.user?.id || '');
        // 14.32: instalator z aplikacji albo przypisany przez administratora (leak_test_records.installer_id).
        const installerOf = (job) => String(job.completed_by || records.find((row) => String(row.job_id) === String(job.id))?.installer_id || '');
        const ownJob = (jobId) => store.jobs.find((job) => String(job.id) === String(jobId) && job.status === 'Zakończone' && installerOf(job) === uid);
        // 14.33: wzór podpisu pracownika i automatyczny podpis jego protokołów (data podpisu = data badania).
        // 14.34: administrator — najnowszy wzór każdego pracownika.
        if (name === 'staff_signatures_admin_list_v1434') {
          const me = (store.profiles || []).find((item) => String(item.id) === uid);
          if (me?.role !== 'Administrator') return { data: null, error: { message: 'admin_only (42501)' } };
          const staff = (store.profiles || []).filter((item) => /^(employee|pracownik|admin|administrator)$/i.test(String(item.role || '').trim()));
          const latest = (id) => [...store.leak_test_signatures].reverse().find((item) => String(item.profile_id) === String(id));
          return { data: staff.map((item) => ({ profile_id: item.id, full_name: item.full_name, role: item.role,
            image_png: latest(item.id)?.image_png || null, created_at: latest(item.id)?.created_at || null })), error: null };
        }
        if (name === 'staff_signature_get_own_v1433') {
          const own = [...store.leak_test_signatures].reverse().find((item) => item.profile_id === uid);
          return { data: own ? [{ image_png: own.image_png, created_at: own.created_at || null }] : [], error: null };
        }
        if (name === 'staff_signature_save_own_v1433') {
          if (!/^data:image\/png;base64,/.test(String(payload?.p_image_png || ''))) return { data: null, error: { message: 'check constraint image_png (23514)' } };
          const signature = { id: `mock-sig-${Date.now()}`, profile_id: uid, confirmed_name: 'Pracownik', image_png: payload.p_image_png, created_at: new Date().toISOString() };
          store.leak_test_signatures.push(signature);
          const toSign = records.filter((row) => !row.signature_id && row.test_date && ownJob(row.job_id));
          toSign.forEach((row) => { row.signature_id = signature.id; row.signed_at = `${row.test_date}T11:00:00.000Z`; });
          persistSharedStore({ table: 'leak_test_records', event: 'UPDATE', newRows: [], oldRows: [] });
          return { data: toSign.length, error: null };
        }
        if (name === 'leak_test_get_v1428') {
          const row = records.find((item) => String(item.job_id) === String(payload?.p_job_id));
          const sig = row ? store.leak_test_signatures.find((item) => item.id === row.signature_id) : null;
          const job = store.jobs.find((item) => String(item.id) === String(payload?.p_job_id));
          const installerId = job ? installerOf(job) : '';
          const installerName = (store.profiles || []).find((item) => String(item.id) === installerId)?.full_name || null;
          return { data: row ? [{ ...row, signature_png: sig?.image_png || null, signed_name: sig?.confirmed_name || null, installer_id: installerId || null, installer_name: installerName }] : [], error: null };
        }
        const pending = records.filter((row) => !row.signature_id && ownJob(row.job_id));
        if (name === 'leak_test_pending_own_v1429') {
          const hasSaved = store.leak_test_signatures.some((item) => item.profile_id === uid);
          return { data: pending.map((row) => {
            const job = ownJob(row.job_id);
            return { job_id: row.job_id, client: job.client, city: job.city, street: job.street, test_date: row.test_date, temperature_c: row.temperature_c, result: row.result, has_saved_signature: hasSaved };
          }), error: null };
        }
        const ids = new Set((payload?.p_job_ids || []).map(String));
        const targets = pending.filter((row) => ids.has(String(row.job_id)));
        if (!targets.length) return { data: 0, error: null };
        let signature = null;
        if (payload?.p_image_png) {
          signature = { id: `mock-sig-${Date.now()}`, profile_id: uid, confirmed_name: 'Instalator', image_png: payload.p_image_png };
          store.leak_test_signatures.push(signature);
        } else {
          signature = [...store.leak_test_signatures].reverse().find((item) => item.profile_id === uid);
          if (!signature) return { data: null, error: { message: 'leak_sign_no_saved_signature' } };
        }
        targets.forEach((row) => { row.signature_id = signature.id; row.signed_at = new Date().toISOString(); });
        persistSharedStore({ table: 'leak_test_records', event: 'UPDATE', newRows: [], oldRows: [] });
        return { data: targets.length, error: null };
      }
      return { data: null, error: { message: `Mock RPC nie obsługuje funkcji: ${name}` } };
    },
    channel() {
      const handlers = [];
      const channel = {
        on(_type, filter, callback) {
          handlers.push({ filter, callback });
          return channel;
        },
        subscribe(callback) {
          handlers.forEach((handler) => realtimeHandlers.add(handler));
          if (typeof callback === 'function') queueMicrotask(() => callback('SUBSCRIBED'));
          return channel;
        },
        unsubscribe() {
          handlers.forEach((handler) => realtimeHandlers.delete(handler));
        },
      };
      return channel;
    },
    removeChannel(channel) {
      channel?.unsubscribe?.();
      return 'ok';
    },
    functions: {
      async invoke(name, options = {}) {
        if (name === 'send-service-visit-protocol-email') {
          const meId = restoreSession(store.users)?.user?.id || '';
          return mockServiceProtocolEmail({ body: options?.body, store, meId, meRole: (store.profiles || []).find((item) => String(item.id) === String(meId))?.role || '', nowIso });
        }
        // 15.71: atrapa create-user-account (administrator zakłada konto pracownika).
        if (name === 'create-user-account') return mockCreateUserAccount({ store, body: options?.body || {}, me: restoreSession(store.users)?.user?.id || '', now: nowIso(), createMockUser });
        // 14.46: wcześniej „body.nip” przed deklaracją body (błąd TDZ w atrapie 14.40).
        if (name === 'gus-bir-lookup') return { data: { found: true, nip: options?.body?.nip, name: 'FIRMA Z GUS SP. Z O.O.', street: 'Siedzibowa 1', city: 'Warszawa', postalCode: '00-001', source: 'GUS REGON BIR' }, error: null };
        if (name === 'fakturownia-client' && options?.body?.action === 'invoice_pdf') {
          const invoiceJob = store.jobs.find((item) => String(item.id) === String(options.body.jobId));
          if (!invoiceJob?.vat_invoice_fakturownia_confirmed) return { data: { error: 'Ten montaż nie ma potwierdzonej faktury z Fakturowni.' }, error: null };
          return { data: { ok: true, invoiceNumber: invoiceJob.vat_invoice_fakturownia_invoice_number || '', fileName: 'faktura-mock.pdf', pdfBase64: 'JVBERi0xLjQKMSAwIG9iago8PC9UeXBlL0NhdGFsb2cvUGFnZXMgMiAwIFI+PgplbmRvYmoKMiAwIG9iago8PC9UeXBlL1BhZ2VzL0tpZHNbMyAwIFJdL0NvdW50IDE+PgplbmRvYmoKMyAwIG9iago8PC9UeXBlL1BhZ2UvUGFyZW50IDIgMCBSL01lZGlhQm94WzAgMCAyMDAgMjAwXS9SZXNvdXJjZXM8PD4+Pj4KZW5kb2JqCnhyZWYKMCA0CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAwOSAwMDAwMCBuIAowMDAwMDAwMDU0IDAwMDAwIG4gCjAwMDAwMDAxMDUgMDAwMDAgbiAKdHJhaWxlcgo8PC9TaXplIDQvUm9vdCAxIDAgUj4+CnN0YXJ0eHJlZgoxODQKJSVFT0YK' }, error: null };
        }
        // 15.02: kontrola faktury (atrapa jak Edge Function: potwierdzona → ALREADY_CONFIRMED).
        if (name === 'fakturownia-client' && options?.body?.action === 'pending') {
          return { data: { ok: true, pending: false }, error: null };
        }
        if (name === 'fakturownia-client' && options?.body?.action === 'verify') {
          const invoiceJob = store.jobs.find((item) => String(item.id) === String(options.body.jobId));
          if (invoiceJob?.vat_invoice_fakturownia_confirmed) {
            return { data: { ok: true, found: false, reasonCode: 'ALREADY_CONFIRMED', reason: 'Faktura została już potwierdzona.', candidates: [] }, error: null };
          }
          return { data: { ok: true, found: false, reasonCode: 'NO_MATCHING_BUYER', reason: 'Nie znaleziono faktury dla tego klienta.', candidates: [] }, error: null };
        }
        if (name !== 'send-job-protocol-email') {
          return { data: null, error: { message: `Mock Edge Function nie obsługuje funkcji: ${name}` } };
        }
        const body = options?.body || {};
        const session = restoreSession(store.users);
        const job = store.jobs.find((item) => String(item.id) === String(body.jobId));
        const protocol = store.job_protocols.find((item) => String(item.id) === String(body.protocolId) && String(item.job_id) === String(body.jobId));
        if (!session?.user) return { data: null, error: { message: 'Sesja wygasła. Zaloguj się ponownie.' } };
        if (!job || !protocol || job.status !== 'Zakończone') return { data: null, error: { message: 'Nie znaleziono zakończonego zlecenia z protokołem.' } };
        if (normalizeEmail(body.recipientEmail) !== normalizeEmail(job.email)) {
          return { data: null, error: { message: 'Protokół można wysłać wyłącznie na adres klienta zapisany w zleceniu.' } };
        }
        if (typeof window !== 'undefined' && window.__KLIMA_MOCK_PROTOCOL_EMAIL_OFFLINE__) {
          return { data: null, error: { name: 'FunctionsFetchError', message: 'Failed to send a request to the Edge Function' } };
        }
        // 15.60: jak na serwerze — ten sam klucz próby nigdy nie wysyła drugi raz (wysłana: potwierdzenie, odrzucona: ten sam błąd).
        const rejected = (message) => {
          const payload = { error: message, definitive: true, requestKey: body.requestKey };
          return { data: null, error: { message: 'Edge Function returned a non-2xx status code', context: { clone: () => ({ json: async () => payload }) } } };
        };
        const previous = store.job_protocol_email_log.find((item) => item.request_key && item.request_key === body.requestKey);
        if (previous?.status === 'sent') {
          return { data: { ok: true, reconciled: true, recipientEmail: normalizeEmail(job.email), senderEmail: 'biuro@wawis.pl', sentAt: previous.sent_at }, error: null };
        }
        if (previous?.status === 'failed') return rejected(previous.error_message);
        const sentAt = nowIso();
        const rejectMessage = typeof window !== 'undefined' ? window.__KLIMA_MOCK_PROTOCOL_EMAIL_REJECT__ : '';
        if (rejectMessage) {
          store.job_protocol_email_log.push({
            id: `mock-protocol-email-${Date.now()}`, request_key: body.requestKey, job_id: job.id, protocol_id: protocol.id,
            protocol_storage_path: protocol.storage_path, protocol_signed_at: protocol.signed_at || null,
            recipient_email: normalizeEmail(job.email), status: 'failed', error_message: rejectMessage, sent_by: session.user.id, created_at: sentAt,
          });
          return rejected(rejectMessage);
        }
        store.job_protocol_email_log.push({
          id: `mock-protocol-email-${Date.now()}`,
          request_key: body.requestKey,
          job_id: job.id,
          protocol_id: protocol.id,
          protocol_storage_path: protocol.storage_path,
          protocol_signed_at: protocol.signed_at || null,
          recipient_email: normalizeEmail(job.email),
          sender_email: 'biuro@wawis.pl',
          provider: 'mock-resend',
          provider_message_id: `mock-email-${Date.now()}`,
          status: 'sent',
          sent_by: session.user.id,
          sent_at: sentAt,
          created_at: sentAt,
        });
        persistSharedStore({ table: 'job_protocol_email_log', event: 'INSERT', newRows: [store.job_protocol_email_log.at(-1)], oldRows: [] });
        return {
          data: {
            ok: true,
            recipientEmail: normalizeEmail(job.email),
            senderEmail: 'biuro@wawis.pl',
            sentAt,
          },
          error: null,
        };
      },
    },
    storage: {
      from(bucket) {
        return {
          getPublicUrl(path) { return { data: { publicUrl: `mock://${bucket}/${path}` } }; },
          async createSignedUrl() { return { data: { signedUrl: MOCK_SIGNED_PIXEL }, error: null }; },
          // 15.75: zbiorcze linki (zdjęcia przy odbiciu), jak w Supabase.
          async createSignedUrls(paths = []) { return { data: paths.map((path) => ({ path, signedUrl: MOCK_SIGNED_PIXEL, error: null })), error: null }; },
          async upload(path, body) {
            storageObjects.set(`${bucket}/${path}`, body);
            return { data: { path }, error: null };
          },
          async download(path) {
            const stored = storageObjects.get(`${bucket}/${path}`);
            if (stored instanceof Blob) return { data: stored, error: null };
            // 15.57: zdjęcia montażu wysyłane są jako bajty — zwracamy plik jak Supabase, a brakujące zdjęcie to błąd, nie PDF.
            if (bucket === 'job-photos') return stored ? { data: new Blob([stored], { type: 'image/jpeg' }), error: null } : { data: null, error: { message: 'Object not found' } };
            return { data: new Blob(['%PDF-1.4 mock protocol'], { type: 'application/pdf' }), error: null };
          },
          async remove(paths = []) {
            for (const path of paths) storageObjects.delete(`${bucket}/${path}`);
            return { data: {}, error: null };
          },
        };
      },
    },
    __mock: { get store() { return store; }, reset: resetMockData },
  };

  return client;
}

export const MOCK_SUPABASE_CREDENTIALS = {
  admin: { email: 'admin@wawis.test', password: 'test1234' },
  worker: { email: 'pracownik@wawis.test', password: 'test1234' },
};

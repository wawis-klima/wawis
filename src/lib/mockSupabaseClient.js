import { createMockMfa } from './mockMfa.js';
// 15.25: uprawnienia jak na produkcji (zapis uprawnień konta aplikacji — ./supabaseProductionAccess.js).
import { PRODUCTION_TABLE_ACCESS, productionTableAccessError } from './supabaseProductionAccess.js';
// 15.28: funkcje bazy wspólne dla obu atrap (wzorowane na definicjach produkcji).
import { handleSharedMockRpc } from './mockSharedRpc.js';
const MOCK_SESSION_KEY = 'klima-mock-supabase-session';
const MOCK_RESET_EVENT = 'klima:mock-reset';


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
      device_model: 'Mitsubishi Mock 2.5 kW',
      device_serial_number: 'MOCK-MIT-002',
      admin_note: '',
      created_at: '2026-04-21T09:45:00.000Z',
      created_by: admin.id,
      main_technician_id: worker.id,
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
      contractor_id: 'mock-contractor-004',
      sms_consent: true,
      sms_reminder_enabled: true,
      service_due_date: '2027-05-07',
      last_sms_sent_at: null,
      last_sms_status: null,
      last_sms_error: null,
      sms_recipient_phone: '500700800',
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
    ],
    comments: [
      { id: 'mock-comment-001', job_id: 'mock-job-001', author_id: admin.id, type: 'note', text: 'Komentarz testowy administratora.', created_at: '2026-04-22T10:00:00.000Z' },
    ],
    photos: [],
    nameplate_manual_verifications: [],
    // 15.41: kosz zleceń (private.job_recycle_bin) i pliki bez karty (atrapa Storage: rozmiary plików).
    job_recycle_bin: [],
    mock_orphan_files: [],
    notifications: [
      { id: 'mock-notification-001', user_id: admin.id, title: 'Mock E2E', body: 'Powiadomienie testowe', is_read: false, created_at: '2026-04-22T11:00:00.000Z', link_job_id: 'mock-job-001' },
    ],
    // 15.05: cennik wycen (fragment cennika właściciela, dane do testów).
    quote_price_list: [
      { id: 'mock-price-1', kind: 'urzadzenie', series: 'Rotenso Ukura H', name: 'Rotenso Ukura H 2,6 kW', power_kw: 2.6, area: '65–80 m3', unit: 'szt.', price_net: 2150, sort: 10, active: true },
      { id: 'mock-price-2', kind: 'urzadzenie', series: 'Rotenso Ukura H', name: 'Rotenso Ukura H 3,5 kW', power_kw: 3.5, area: '80–100 m3', unit: 'szt.', price_net: 2300, sort: 20, active: true },
      { id: 'mock-price-3', kind: 'urzadzenie', series: 'Rotenso Hiro (agregat multi)', name: 'Agregat Rotenso Hiro H50 (do 2 jednostek)', power_kw: null, area: '2 jedn.', unit: 'szt.', price_net: 3200, sort: 270, active: true },
      { id: 'mock-price-4', kind: 'usluga', series: 'Usługi', name: 'Montaż standardowy (do 3 mb instalacji)', power_kw: null, area: null, unit: 'kpl.', price_net: 1500, sort: 370, active: true },
      { id: 'mock-price-5', kind: 'usluga', series: 'Usługi', name: 'Wykonanie instalacji klimatyzacyjnej', power_kw: null, area: null, unit: 'mb', price_net: 150, sort: 380, active: true },
    ],
    quotes: [],
    quote_items: [],
    quote_events: [],
    contractors: [
      { id: 'mock-contractor-001', company_name: 'Klient Testowy A', email: 'klient.a@example.test', phone: '500100200', city: 'Warszawa', street: 'Klimatyczna 12', is_active: true, created_at: '2026-04-10T08:00:00.000Z' },
      { id: 'mock-contractor-002', company_name: 'Klient Testowy B', email: 'klient.b@example.test', phone: '500300400', city: 'Kraków', street: 'Chłodna 5', is_active: true, created_at: '2026-04-11T08:00:00.000Z' },
      { id: 'mock-contractor-003', company_name: 'Klient Testowy C Zakończony', email: 'klient.c@example.test', phone: '500500600', city: 'Gdańsk', street: 'Serwisowa 9', is_active: true, created_at: '2026-04-12T08:00:00.000Z' },
      { id: 'mock-contractor-004', company_name: 'Klient Testowy D Cudzy', email: 'klient.d@example.test', phone: '500700800', city: 'Łódź', street: 'Obca 4', is_active: true, created_at: '2026-04-13T08:00:00.000Z' },
    ],
    devices: [
      { id: 'mock-device-001', contractor_id: 'mock-contractor-001', contractor_name: 'Klient Testowy A', contractor_city: 'Warszawa', contractor_phone: '500100200', contractor_email: 'klient.a@example.test', contractor_street: 'Klimatyczna 12', model: 'Daikin Mock 3.5 kW', serial_number: 'MOCK-DAI-001', installation_date: '2026-05-04', status: 'aktywne', notes: '', source_job_id: 'mock-job-001', source_kind: 'job', service_reminder_years: 1, created_at: '2026-04-20T08:30:00.000Z', updated_at: '2026-04-20T08:30:00.000Z' },
      { id: 'mock-device-002', contractor_id: 'mock-contractor-002', contractor_name: 'Klient Testowy B', contractor_city: 'Kraków', contractor_phone: '500300400', contractor_email: 'klient.b@example.test', contractor_street: 'Chłodna 5', model: 'Mitsubishi Mock 2.5 kW', serial_number: 'MOCK-MIT-002', installation_date: '2026-05-05', status: 'aktywne', notes: '', source_job_id: 'mock-job-002', source_kind: 'job', service_reminder_years: 1, created_at: '2026-04-21T09:45:00.000Z', updated_at: '2026-04-21T09:45:00.000Z' },
      { id: 'mock-device-003', contractor_id: 'mock-contractor-003', contractor_name: 'Klient Testowy C Zakończony', contractor_city: 'Gdańsk', contractor_phone: '500500600', contractor_email: 'klient.c@example.test', contractor_street: 'Serwisowa 9', model: 'LG Mock 3.5 kW', serial_number: 'MOCK-LG-003', installation_date: '2026-05-06', status: 'aktywne', notes: '', source_job_id: 'mock-job-003', source_kind: 'job', service_reminder_years: 1, created_at: '2026-04-22T10:15:00.000Z', updated_at: '2026-04-22T10:15:00.000Z' },
      { id: 'mock-device-004', contractor_id: 'mock-contractor-004', contractor_name: 'Klient Testowy D Cudzy', contractor_city: 'Łódź', contractor_phone: '500700800', contractor_email: 'klient.d@example.test', contractor_street: 'Obca 4', model: 'Toshiba Mock 2.5 kW', serial_number: 'MOCK-TOS-004', installation_date: '2026-05-07', status: 'aktywne', notes: '', source_job_id: 'mock-job-004', source_kind: 'job', service_reminder_years: 1, created_at: '2026-04-23T11:00:00.000Z', updated_at: '2026-04-23T11:00:00.000Z' },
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
    push_subscriptions: [],
    job_protocols: [
      {
        id: 'mock-protocol-003',
        job_id: 'mock-job-003',
        storage_path: 'mock-job-003/protocol-testowy.pdf',
        file_name: 'wawis-protokol-klient-testowy-c.pdf',
        file_size_bytes: 128,
        signed_at: '2026-05-06T10:45:00.000Z',
        created_at: '2026-05-06T10:45:00.000Z',
        created_by: admin.id,
      },
    ],
    job_protocol_email_log: [],
    // 14.20: zgłoszenia klientów z naklejki QR (w produkcji tylko przez funkcje bazy).
    service_requests: [
      { id: 'mock-service-request-001', created_at: '2026-11-03T08:15:00.000Z', qr_code: 'UYE8EYCQ', kind: 'awaria', description: 'Nie chłodzi, z jednostki kapie woda.', phone: '48600111222', status: 'nowe', handled_at: null, device_id: 'mock-device-001', contractor_id: 'mock-contractor-001' },
      { id: 'mock-service-request-002', created_at: '2026-11-02T12:40:00.000Z', qr_code: 'BNKJXZDY', kind: 'przeglad', description: '', phone: '48600333444', status: 'zalatwione', handled_at: '2026-11-02T15:00:00.000Z', device_id: 'mock-device-002', contractor_id: 'mock-contractor-002' },
    ],
    fuel_vehicles: [
      { id: 'mock-fuel-vehicle-001', vehicle_name: 'Doblo', registration_number: 'SZA 6149G', is_active: true, tank_capacity_liters: null, last_odometer_km: null, last_fueled_at: null, created_by: admin.id, created_at: '2026-09-08T10:00:00.000Z', updated_at: '2026-09-08T10:00:00.000Z' },
      { id: 'mock-fuel-vehicle-002', vehicle_name: 'Doblo', registration_number: 'SZA 0673A', is_active: true, tank_capacity_liters: null, last_odometer_km: null, last_fueled_at: null, created_by: admin.id, created_at: '2026-09-08T10:00:00.000Z', updated_at: '2026-09-08T10:00:00.000Z' },
      { id: 'mock-fuel-vehicle-003', vehicle_name: 'Vivaro', registration_number: 'SZA 60398', is_active: true, tank_capacity_liters: null, last_odometer_km: null, last_fueled_at: null, created_by: admin.id, created_at: '2026-09-08T10:00:00.000Z', updated_at: '2026-09-08T10:00:00.000Z' },
      { id: 'mock-fuel-vehicle-004', vehicle_name: 'Podnośnik', registration_number: 'EL 8GP61', is_active: true, tank_capacity_liters: null, last_odometer_km: null, last_fueled_at: null, created_by: admin.id, created_at: '2026-09-08T10:00:00.000Z', updated_at: '2026-09-08T10:00:00.000Z' },
      { id: 'mock-fuel-vehicle-005', vehicle_name: 'Master', registration_number: 'KR 9UH22', is_active: true, tank_capacity_liters: null, last_odometer_km: null, last_fueled_at: null, created_by: admin.id, created_at: '2026-09-08T10:00:00.000Z', updated_at: '2026-09-08T10:00:00.000Z' },
    ],
    fuel_entries: [],
    // 13.97: maksymalne ceny oleju napędowego z obwieszczeń (wartości z MP 2026, poz. 974–1036).
    fuel_reference_prices: [
      { eli: 'MP/2026/974', act_year: 2026, act_pos: 974, promulgated_on: '2026-10-06', valid_from: '2026-10-07', diesel_net: 7.22, diesel_gross: 7.8, vat_rate: 8, source_url: 'https://api.sejm.gov.pl/eli/acts/MP/2026/974/text/O/M20260974.pdf' },
      { eli: 'MP/2026/983', act_year: 2026, act_pos: 983, promulgated_on: '2026-10-08', valid_from: '2026-10-09', diesel_net: 7.24, diesel_gross: 7.82, vat_rate: 8, source_url: 'https://api.sejm.gov.pl/eli/acts/MP/2026/983/text/O/M20260983.pdf' },
      { eli: 'MP/2026/985', act_year: 2026, act_pos: 985, promulgated_on: '2026-10-09', valid_from: '2026-10-10', diesel_net: 7.46, diesel_gross: 8.06, vat_rate: 8, source_url: 'https://api.sejm.gov.pl/eli/acts/MP/2026/985/text/O/M20260985.pdf' },
      { eli: 'MP/2026/1022', act_year: 2026, act_pos: 1022, promulgated_on: '2026-10-20', valid_from: '2026-10-21', diesel_net: 7.39, diesel_gross: 7.98, vat_rate: 8, source_url: 'https://api.sejm.gov.pl/eli/acts/MP/2026/1022/text/O/M20261022.pdf' },
    ],
    // Średnie ceny ON dla Śląska (AutoCentrum, tygodniowe — wartości ze strony z 30.10.2026).
    fuel_market_prices: [
      { source: 'autocentrum', region: 'slaskie', period_start: '2026-10-05', period_end: '2026-10-11', diesel_gross: 7.86, label: '5.10 - 11.10', source_url: 'https://www.autocentrum.pl/paliwa/ceny-paliw/slaskie/on/', fetched_at: '2026-10-30T06:00:00.000Z' },
      { source: 'autocentrum', region: 'slaskie', period_start: '2026-10-12', period_end: '2026-10-18', diesel_gross: 7.8, label: '12.10 - 18.10', source_url: 'https://www.autocentrum.pl/paliwa/ceny-paliw/slaskie/on/', fetched_at: '2026-10-30T06:00:00.000Z' },
      { source: 'autocentrum', region: 'slaskie', period_start: '2026-10-19', period_end: '2026-10-25', diesel_gross: 7.92, label: '19.10 - 25.10', source_url: 'https://www.autocentrum.pl/paliwa/ceny-paliw/slaskie/on/', fetched_at: '2026-10-30T06:00:00.000Z' },
    ],
  };
}

function createMockFuelTankOpening() {
  return {
    id: 'mock-fuel-tank-opening',
    movement_type: 'opening',
    delta_liters: 5000,
    fuel_entry_id: null,
    note: 'Stan początkowy zbiornika — dostawa 5000 l',
    happened_at: '2026-10-07T07:57:00.000Z',
    created_by: null,
    created_at: '2026-10-07T07:57:00.000Z',
    purchase_gross_per_liter: 7.25,
    purchase_vat_rate: 8,
    purchase_net_per_liter: 6.713,
  };
}

function getStorage() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function persistSession(session) {
  const storage = getStorage();
  if (!storage) return;
  if (session) storage.setItem(MOCK_SESSION_KEY, JSON.stringify(session));
  else storage.removeItem(MOCK_SESSION_KEY);
}

function restoreSession(users) {
  const storage = getStorage();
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

class MockQueryBuilder {
  constructor(store, tableName) {
    this.store = store;
    this.tableName = tableName;
    this.filters = [];
    this.sorters = [];
    this.rangeValue = null;
    this.limitValue = null;
    this.maybeSingleMode = false;
    this.pendingMutation = null;
  }

  select(columns) {
    // 15.27: zapamiętujemy listę kolumn, żeby dołączyć powiązane tabele (np. `client:contractors(...)`).
    if (typeof columns === 'string') this.selectSpec = columns;
    return this;
  }

  not(field, operator, value) {
    // 15.27: `.not('deleted_at', 'is', null)` itp. — jak PostgREST.
    if (operator === 'is') this.filters.push((item) => (item?.[field] ?? null) !== value);
    else if (operator === 'eq') this.filters.push((item) => String(item?.[field] ?? '') !== String(value ?? ''));
    else if (operator === 'in') {
      const values = String(value || '').replace(/^\(|\)$/g, '').split(',').map((part) => part.trim().replace(/^"|"$/g, ''));
      this.filters.push((item) => !values.includes(String(item?.[field] ?? '')));
    }
    return this;
  }

  embeddedRelations() {
    // `alias:tabela(kolumny)`, `tabela(kolumny)` i `alias:tabela!klucz_fkey(kolumny)` — jak PostgREST.
    const spec = String(this.selectSpec || '');
    return [...spec.matchAll(/(?:([a-z_]+):)?([a-z_]+)(?:!([a-z_]+))?\(([^()]*)\)/g)]
      .map((match) => ({ alias: match[1] || match[2], table: match[2], hint: match[3] || '' }))
      .filter((relation) => relation.table !== 'count');
  }

  // Kolumna klucza obcego w wierszu (relacja „do jednego”) albo null.
  foreignKeyColumn(row, relation) {
    if (relation.hint) {
      const column = relation.hint.replace(new RegExp(`^${this.tableName}_`), '').replace(/_fkey$/, '');
      return column in row ? column : null;
    }
    const singular = relation.table.replace(/s$/, '');
    const last = singular.split('_').pop();
    for (const column of [`${singular}_id`, `${last}_id`]) if (column in row) return column;
    return null;
  }

  attachEmbedded(rows) {
    // 15.27: dołączanie powiązanych tabel tylko tam, gdzie relację da się pewnie rozpoznać (inaczej jak dotąd —
    // bez pola). Odmowa jak na produkcji, gdy konto aplikacji nie może czytać dołączanej tabeli.
    const relations = this.embeddedRelations().filter((relation) => Array.isArray(this.store[relation.table]) || relation.table in PRODUCTION_TABLE_ACCESS);
    if (!relations.length) return null;
    for (const relation of relations) {
      const denied = productionTableAccessError(relation.table, 'select');
      if (denied) return denied;
    }
    const list = Array.isArray(rows) ? rows : (rows ? [rows] : []);
    const ownSingular = this.tableName.replace(/s$/, '');
    const ownKey = `${ownSingular}_id`;
    for (const row of list) {
      for (const relation of relations) {
        const target = Array.isArray(this.store[relation.table]) ? this.store[relation.table] : [];
        const column = this.foreignKeyColumn(row, relation);
        if (column) {
          row[relation.alias] = clone(target.find((item) => String(item.id) === String(row[column])) || null);
        } else if (relation.table.startsWith(`${ownSingular}_`) || target.some((item) => ownKey in item)) {
          row[relation.alias] = clone(target.filter((item) => String(item[ownKey]) === String(row.id)));
        }
      }
    }
    return null;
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
    const table = this.getTable();
    const inserted = rows.map((row) => ({
      id: row.id || `mock-${this.tableName}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      created_at: row.created_at || nowIso(),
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
    const conflictFields = String(options?.onConflict || '').split(',').map((item) => item.trim()).filter(Boolean);
    for (const row of rows) {
      const id = row.id || row.user_id || row.endpoint || `mock-${this.tableName}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const index = conflictFields.length
        ? table.findIndex((item) => conflictFields.every((field) => String(item?.[field] ?? '') === String(row?.[field] ?? '')))
        : table.findIndex((item) => String(item.id || item.user_id || item.endpoint) === String(id));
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
    // 15.20 (odczyt service_requests, zmiany service_visits) — teraz ogólnie przez productionTableAccessError.
    const table = this.getTable();

    if (this.pendingMutation?.type === 'update') {
      const filtered = this.applyFilters(table);
      for (const item of filtered) Object.assign(item, this.pendingMutation.payload, { updated_at: nowIso() });
      // 14.39: .single()/.maybeSingle() po update zwraca jeden rekord (jak Supabase), nie listę.
      if (this.maybeSingleMode) return { data: clone(filtered[0] || null), error: null };
      return { data: clone(filtered), error: null };
    }


    if (this.pendingMutation?.type === 'delete') {
      const filtered = this.applyFilters(table);
      const deletedIds = new Set(filtered.map((item) => item.id));
      this.store[this.tableName] = table.filter((item) => !deletedIds.has(item.id));
      return { data: clone(filtered), error: null };
    }

    if (this.pendingMutation) {
      return { data: clone(this.pendingMutation), error: null };
    }

    let rows = this.applyWindow(this.applySort(this.applyFilters(table)));
    if (this.maybeSingleMode) rows = rows[0] || null;
    const result = clone(rows);
    const embedError = this.attachEmbedded(result);
    if (embedError) return { data: null, error: { ...embedError } };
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
  let store = createSeedData();
  const listeners = new Set();

  function resetMockData({ keepSession = false } = {}) {
    store = createSeedData();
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

  const mockFiles = new Map();
  if (typeof window !== 'undefined') {
    registerMockSupabaseApi({
      reset: resetMockData,
      // 14.39: pliki Storage w pamięci (testy E2E: prawdziwy PDF protokołu, odczyt nowych wersji).
      putFile: (bucket, path, blob) => { mockFiles.set(`${bucket}/${path}`, blob); return true; },
      getFile: (bucket, path) => mockFiles.get(`${bucket}/${path}`) || null,
      getStore: () => clone(store),
      // 13.97: testy E2E mogą dopisać dane do bieżącej (nieutrwalanej) bazy bez przeładowania strony.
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
        return { data: { user }, error: password ? null : { message: 'Hasło jest wymagane.' } };
      },
      onAuthStateChange(callback) {
        listeners.add(callback);
        return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } };
      },
    },
    from(tableName) {
      return new MockQueryBuilder(store, tableName);
    },
    async rpc(name, payload = {}) {
      {
        const sharedMeId = restoreSession(store.users)?.user?.id || '';
        const sharedRole = (store.profiles || []).find((item) => String(item.id) === String(sharedMeId))?.role || '';
        const mutated = handleSharedMockRpc({ name, payload, store, meId: sharedMeId, meRole: sharedRole, now: nowIso() });
        if (mutated !== undefined) {
          return mutated;
        }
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
      // 15.35: karta „Zespół” (jak admin_team_status_v1535 — tylko administrator, tylko odczyt). Test może podać
      // własne wiersze (store.mockTeamStatusRows) albo wymusić błąd (store.mockTeamStatusError).
      if (name === 'admin_team_status_v1535') {
        const me = restoreSession(store.users)?.user?.id || '';
        const meProfile = (store.profiles || []).find((item) => String(item.id) === String(me));
        if (!/^(admin|administrator)$/i.test(String(meProfile?.role || '').trim())) {
          return { data: null, error: { message: 'Tylko administrator może odczytać stan zespołu.', code: '42501' } };
        }
        if (store.mockTeamStatusError) return { data: null, error: { message: String(store.mockTeamStatusError), code: 'XX000' } };
        const rows = Array.isArray(store.mockTeamStatusRows) ? clone(store.mockTeamStatusRows) : (store.profiles || [])
          .filter((item) => /^(employee|pracownik|admin|administrator)$/i.test(String(item.role || '').trim()))
          .map((item) => ({
            user_id: item.id, full_name: item.full_name, role: item.role,
            phone_version: null, phone_seen_at: null, queue_pending: null, queue_errors: null,
            last_activity_at: nowIso(), push_active_subscriptions: 1, push_sent_30d: 0, push_displayed_30d: 0,
            push_last_displayed_at: null, nameplate_issues_7d: 0, photos_7d: 0,
          }));
        return { data: { generated_at: nowIso(), rows }, error: null };
      }
      // 15.05: wyceny (jak quote_save_v1505 — numer W/MM/RRRR/NN, pozycje zastępowane w całości; tylko administrator).
      if (name === 'quote_save_v1505') {
        const me = restoreSession(store.users)?.user?.id || '';
        const meProfile = (store.profiles || []).find((item) => String(item.id) === String(me));
        if (!/^(admin|administrator)$/i.test(String(meProfile?.role || '').trim())) {
          return { data: null, error: { message: 'admin_only', code: '42501' } };
        }
        if (!Array.isArray(store.quotes)) store.quotes = [];
        if (!Array.isArray(store.quote_items)) store.quote_items = [];
        const quote = payload.p_quote || {};
        const items = Array.isArray(payload.p_items) ? payload.p_items : [];
        const round = (value) => Math.round((Number(value) || 0) * 100) / 100;
        const total = round(items.reduce((sum, item) => sum + round(round(item.quantity) * round(item.price_net)), 0));
        const issue = String(quote.issue_date || nowIso().slice(0, 10));
        const year = Number(issue.slice(0, 4));
        let row = quote.id ? store.quotes.find((item) => String(item.id) === String(quote.id)) : null;
        if (quote.id && !row) return { data: null, error: { message: 'quote_not_found' } };
        if (!row) {
          const seq = store.quotes.filter((item) => Number(item.number_year) === year).reduce((max, item) => Math.max(max, Number(item.number_seq) || 0), 0) + 1;
          row = { id: `mock-quote-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, number: `W/${issue.slice(5, 7)}/${year}/${String(seq).padStart(2, '0')}`,
            number_year: year, number_seq: seq, status: 'szkic', created_at: nowIso() };
          store.quotes.push(row);
        }
        Object.assign(row, {
          contractor_id: quote.contractor_id || null, client_name: quote.client_name || '', client_street: quote.client_street || '',
          client_city: quote.client_city || '', client_phone: quote.client_phone || '', client_email: quote.client_email || '',
          client_nip: quote.client_nip || '', issue_date: issue, valid_until: quote.valid_until || null, vat_mode: quote.vat_mode || 'oba',
          layout: quote.layout || row.layout || 'standard',
          intro: quote.intro || '', scope: quote.scope || '', discount_note: quote.discount_note || '', client_notes: quote.client_notes || '',
          internal_note: quote.internal_note || '', total_net: total, updated_at: nowIso(),
        });
        store.quote_items = store.quote_items.filter((item) => String(item.quote_id) !== String(row.id));
        items.forEach((item, index) => store.quote_items.push({
          id: `mock-quote-item-${row.id}-${index + 1}`, quote_id: row.id, position: index + 1,
          section_index: Number(item.section_index) || 0, section_title: item.section_title || '', name: item.name || '',
          quantity: round(item.quantity), unit: item.unit || 'szt.', price_net: round(item.price_net), price_list_id: item.price_list_id || null,
        }));
        return { data: [{ id: row.id, number: row.number }], error: null };
      }
      // 14.28: próby szczelności (tylko dane fikcyjne).
      // 14.36: Diagnostyka (komputer) — wzory podpisów pracowników (jak staff_signatures_admin_list_v1434).
      if (name === 'staff_signatures_admin_list_v1434') {
        const signatures = Array.isArray(store.leak_test_signatures) ? store.leak_test_signatures : [];
        const staff = (store.profiles || []).filter((item) => /^(employee|pracownik|admin|administrator)$/i.test(String(item.role || '').trim()));
        const latest = (id) => [...signatures].reverse().find((item) => String(item.profile_id) === String(id));
        return { data: staff.map((item) => ({ profile_id: item.id, full_name: item.full_name, role: item.role,
          image_png: latest(item.id)?.image_png || null, created_at: latest(item.id)?.created_at || null })), error: null };
      }
      // 14.32: instalator przypisany do montaży bez instalatora z aplikacji (jak migracja 20261107100000).
      if (['leak_tests_list_v1428', 'leak_test_get_v1428', 'leak_test_save_v1428', 'leak_test_save_v1432', 'leak_test_installers_v1432', 'leak_test_set_temperature_v1434'].includes(name)) {
        if (!Array.isArray(store.leak_test_records)) store.leak_test_records = [];
        // 14.34: temperatura dociągana w tle — tylko gdy jej brak (jak migracja 20261107140000).
        if (name === 'leak_test_set_temperature_v1434') {
          const temp = Number(payload.p_temperature_c);
          if (!Number.isFinite(temp) || temp < -30 || temp > 50) return { data: null, error: { message: 'leak_temperature_invalid' } };
          const record = store.leak_test_records.find((item) => String(item.job_id) === String(payload.p_job_id));
          if (!record || record.temperature_c != null) return { data: false, error: null };
          record.temperature_c = Math.round(temp * 10) / 10;
          return { data: true, error: null };
        }
        const staff = (store.profiles || []).filter((item) => /^(employee|pracownik|admin|administrator)$/i.test(String(item.role || '').trim()) && item.full_name);
        const nameOf = (id) => (store.profiles || []).find((item) => item.id === id)?.full_name || null;
        if (name === 'leak_test_installers_v1432') {
          return { data: staff.map((item) => ({ id: item.id, full_name: item.full_name })).sort((a, b) => a.full_name.localeCompare(b.full_name, 'pl')), error: null };
        }
        if (name === 'leak_test_save_v1428' || name === 'leak_test_save_v1432') {
          const job = (store.jobs || []).find((item) => String(item.id) === String(payload.p_job_id));
          if (!job || job.status !== 'Zakończone') return { data: false, error: null };
          const previous = store.leak_test_records.find((item) => item.job_id === job.id) || {};
          let installer = previous.installer_id || null;
          if (name === 'leak_test_save_v1432') {
            installer = null;
            if (!job.completed_by) {
              if (!payload.p_installer_id) return { data: null, error: { message: 'leak_installer_required' } };
              if (!staff.some((item) => item.id === payload.p_installer_id)) return { data: null, error: { message: 'leak_installer_invalid' } };
              installer = payload.p_installer_id;
            }
          }
          const same = previous.test_date === payload.p_test_date && Number(previous.temperature_c) === Number(payload.p_temperature_c)
            && previous.result === payload.p_result && (previous.installer_id || null) === installer;
          const row = { ...previous, job_id: job.id, test_date: payload.p_test_date, temperature_c: payload.p_temperature_c, result: payload.p_result, updated_at: nowIso(),
            installer_id: installer,
            signature_id: same ? previous.signature_id || null : null,
            signed_at: same ? previous.signed_at || null : null, signature_png: same ? previous.signature_png || null : null, signed_name: same ? previous.signed_name || null : null };
          store.leak_test_records = [...store.leak_test_records.filter((item) => item.job_id !== job.id), row];
          return { data: true, error: null };
        }
        if (name === 'leak_test_get_v1428') {
          const row = store.leak_test_records.find((item) => String(item.job_id) === String(payload.p_job_id));
          const job = (store.jobs || []).find((item) => String(item.id) === String(payload.p_job_id)) || {};
          const installerId = job.completed_by || row?.installer_id || null;
          return { data: row ? [{ test_date: row.test_date, temperature_c: row.temperature_c, result: row.result, signed_at: row.signed_at || null, signature_png: row.signature_png || null, signed_name: row.signed_name || null,
            installer_id: installerId, installer_name: nameOf(installerId) }] : [], error: null };
        }
        const rows = (store.jobs || [])
          .filter((job) => job.status === 'Zakończone')
          .map((job) => {
            const record = store.leak_test_records.find((item) => item.job_id === job.id) || {};
            const installerId = job.completed_by || record.installer_id || null;
            return {
              job_id: job.id, client: job.client, city: job.city, street: job.street, device_model: job.device_model,
              completed_at: job.completed_at || null, completed_by: job.completed_by || null, completed_by_name: nameOf(job.completed_by),
              test_date: record.test_date || null, temperature_c: record.temperature_c ?? null, result: record.result || null, updated_at: record.updated_at || null, signed_at: record.signed_at || null,
              installation_date: job.installation_date || null, installer_id: installerId, installer_name: nameOf(installerId), installer_from_app: Boolean(job.completed_by),
            };
          });
        return { data: rows, error: null };
      }
      if (name === 'service_requests_list_v1420') {
        const rows = (store.service_requests || []).map((request) => {
          const device = (store.devices || []).find((item) => item.id === request.device_id) || null;
          const contractor = (store.contractors || []).find((item) => item.id === (request.contractor_id || device?.contractor_id)) || null;
          return {
            ...clone(request),
            device_model: device?.model || null, device_serial: device?.serial_number || null, installation_date: device?.installation_date || null,
            contractor_id: contractor?.id || null, contractor_name: contractor?.company_name || null, contractor_city: contractor?.city || null,
            contractor_street: contractor?.street || null, contractor_phone: contractor?.phone || null,
          };
        });
        rows.sort((a, b) => (Number(b.status === 'nowe') - Number(a.status === 'nowe')) || String(b.created_at).localeCompare(String(a.created_at)));
        return { data: rows, error: null };
      }
      if (name === 'service_request_set_status_v1420') {
        const request = (store.service_requests || []).find((item) => item.id === payload.p_id);
        if (!request) return { data: false, error: null };
        request.status = payload.p_status;
        request.handled_at = payload.p_status === 'zalatwione' ? nowIso() : null;
        return { data: true, error: null };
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
        // 15.41: jak archive_job_before_delete — karta z powiązanymi wierszami trafia do kosza.
        const snapshot = { jobs: { ...deleted } };
        for (const tableName of ['job_access', 'comments', 'photos', 'nameplate_manual_verifications', 'job_protocols', 'job_protocol_email_log']) {
          snapshot[tableName] = (Array.isArray(store[tableName]) ? store[tableName] : []).filter((row) => String(row.job_id || '') === jobId).map((row) => ({ ...row }));
        }
        if (!Array.isArray(store.job_recycle_bin)) store.job_recycle_bin = [];
        store.job_recycle_bin.push({
          archive_id: `mock-archive-${jobId}-${store.job_recycle_bin.length + 1}`,
          job_id: jobId, deleted_at: nowIso(), deleted_by: restoreSession(store.users)?.user?.id || null, snapshot, restored_at: null, purge_started_at: null,
        });
        store.jobs = store.jobs.filter((job) => String(job.id || '') !== jobId);
        for (const tableName of ['job_access', 'comments', 'photos', 'nameplate_manual_verifications', 'job_protocols', 'job_protocol_email_log']) {
          if (Array.isArray(store[tableName])) {
            store[tableName] = store[tableName].filter((row) => String(row.job_id || '') !== jobId);
          }
        }

        return {
          data: {
            outcome: 'deleted',
            id: deleted.id,
            operation_id: payload.p_operation_id,
          },
          error: null,
        };
      }
      // 15.41: Kosz zleceń (Diagnostyka). Pliki karty w atrapie = zdjęcia i protokoły z kopii (po 250 KB).
      const recycleMeId = restoreSession(store.users)?.user?.id || '';
      const isAdminUser = () => /^(admin|administrator)$/i.test(String((store.profiles || []).find((item) => String(item.id) === String(recycleMeId))?.role || '').trim());
      const fail = (message) => ({ data: null, error: { message, code: '42501' } });
      if (name === 'admin_list_job_recycle_bin_v1541') {
        if (!isAdminUser()) return fail('Tylko administrator ma dostęp do kosza.');
        const profiles = Array.isArray(store.profiles) ? store.profiles : [];
        const rows = (store.job_recycle_bin || []).filter((entry) => !entry.restored_at).map((entry) => {
          const photos = Array.isArray(entry.snapshot?.photos) ? entry.snapshot.photos.length : 0;
          const protocols = Array.isArray(entry.snapshot?.job_protocols) ? entry.snapshot.job_protocols.length : 0;
          return {
            archive_id: entry.archive_id, job_id: entry.job_id,
            title: entry.snapshot?.jobs?.title || null, client: entry.snapshot?.jobs?.client || null, city: entry.snapshot?.jobs?.city || null,
            deleted_at: entry.deleted_at, deleted_by_name: profiles.find((item) => item.id === entry.deleted_by)?.full_name || null,
            photos, protocols, files: photos + protocols, bytes: (photos + protocols) * 256000, purge_started_at: entry.purge_started_at || null,
          };
        }).sort((a, b) => String(b.deleted_at).localeCompare(String(a.deleted_at)));
        return { data: rows, error: null };
      }
      if (name === 'admin_get_job_recycle_bin_entry_v1542') {
        if (!isAdminUser()) return fail('Tylko administrator ma dostęp do kosza.');
        const entry = (store.job_recycle_bin || []).find((item) => item.archive_id === payload.p_archive_id && !item.restored_at);
        if (!entry) return fail('Nie znaleziono karty w koszu.');
        const job = entry.snapshot?.jobs || {};
        const nameOf = (id) => (store.profiles || []).find((item) => String(item.id) === String(id))?.full_name || null;
        return { data: {
          archive_id: entry.archive_id, job_id: entry.job_id, deleted_at: entry.deleted_at, deleted_by_name: nameOf(entry.deleted_by),
          purge_started_at: entry.purge_started_at || null,
          job: {
            title: job.title || null, client: job.client || null, phone: job.phone || null, email: job.email || null,
            street: job.street || null, city: job.city || null, location: job.location || null, status: job.status || null,
            installation_date: job.installation_date || null, created_at: job.created_at || null, completed_at: job.completed_at || null,
            service_due_date: job.service_due_date || null, device_model: job.device_model || null,
            device_serial_number: job.device_serial_number || null, admin_note: job.admin_note || null,
          },
          created_by_name: nameOf(job.created_by),
          technicians: (Array.isArray(job.installer_ids) ? job.installer_ids : []).map(nameOf).filter(Boolean),
          devices: [],
          comments: (entry.snapshot?.comments || []).map((comment) => ({ text: comment.text, created_at: comment.created_at, author: nameOf(comment.author_id) })),
          photos: (entry.snapshot?.photos || []).map((photo) => ({ id: photo.id, photo_kind: photo.photo_kind || '', created_at: photo.created_at, storage_path: photo.storage_path })),
          protocols: (entry.snapshot?.job_protocols || []).map((protocol) => ({ id: protocol.id, created_at: protocol.created_at, signed_at: protocol.signed_at || null, storage_path: protocol.storage_path })),
          sms_count: 0,
        }, error: null };
      }
      if (name === 'admin_job_orphan_files_summary_v1541') {
        if (!isAdminUser()) return fail('Tylko administrator ma dostęp do kosza.');
        const files = Array.isArray(store.mock_orphan_files) ? store.mock_orphan_files : [];
        return { data: [{
          files: files.length, bytes: files.reduce((sum, file) => sum + (Number(file.size) || 0), 0),
          deleted_job_files: files.filter((file) => file.reason === 'deleted_job').length,
          deleted_photo_files: files.filter((file) => file.reason === 'deleted_photo').length,
        }], error: null };
      }
      if (name === 'admin_restore_deleted_job') {
        if (!isAdminUser()) return fail('Tylko administrator może przywracać karty.');
        const entry = (store.job_recycle_bin || []).find((item) => item.archive_id === payload.p_archive_id && !item.restored_at);
        if (!entry) return fail('Karta została już przywrócona albo wpis nie istnieje.');
        if (entry.purge_started_at) return fail('Trwa trwałe usuwanie tej karty — nie można jej przywrócić. Dokończ usuwanie w Diagnostyce → Kosz zleceń.');
        store.jobs.push({ ...entry.snapshot.jobs });
        for (const tableName of ['job_access', 'comments', 'photos', 'nameplate_manual_verifications', 'job_protocols', 'job_protocol_email_log']) {
          if (!Array.isArray(store[tableName])) store[tableName] = [];
          store[tableName].push(...(entry.snapshot[tableName] || []).map((row) => ({ ...row })));
        }
        entry.restored_at = nowIso();
        return { data: entry.job_id, error: null };
      }
      if (name === 'get_fuel_tank_status') {
        if (!Array.isArray(store.fuel_tank_movements) || !store.fuel_tank_movements.length) {
          store.fuel_tank_movements = [createMockFuelTankOpening()];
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
      if (name === 'admin_add_fuel_tank_movement_v1266' || name === 'admin_add_fuel_tank_movement_v1389') {
        if (!Array.isArray(store.fuel_tank_movements) || !store.fuel_tank_movements.length) {
          store.fuel_tank_movements = [createMockFuelTankOpening()];
        }
        const existing = store.fuel_tank_movements.find((movement) => movement.operation_id && movement.operation_id === payload.p_operation_id);
        if (existing) return { data: clone(existing), error: null };
        const gross = payload.p_gross_per_liter == null ? null : Number(payload.p_gross_per_liter);
        const vat = gross == null ? null : Number(payload.p_vat_rate ?? 8);
        const movement = {
          id: `mock-fuel-tank-${Date.now()}`,
          movement_type: payload.p_movement_type || 'delivery',
          delta_liters: Number(payload.p_liters) || 0,
          fuel_entry_id: null,
          note: payload.p_note || null,
          happened_at: nowIso(),
          created_by: restoreSession(store.users)?.user?.id || null,
          created_at: nowIso(),
          operation_id: payload.p_operation_id || null,
          purchase_gross_per_liter: gross,
          purchase_vat_rate: vat,
          purchase_net_per_liter: gross == null ? null : Math.round((gross / (1 + vat / 100)) * 10000) / 10000,
        };
        store.fuel_tank_movements.push(movement);
        return { data: clone(movement), error: null };
      }
      if (name === 'admin_set_fuel_purchase_price_v1389') {
        const movement = (store.fuel_tank_movements || []).find((item) => item.id === payload.p_movement_id && ['opening', 'delivery'].includes(item.movement_type));
        if (!movement) return { data: null, error: { message: 'Nie znaleziono dostawy paliwa.' } };
        const gross = Number(payload.p_gross_per_liter);
        const vat = Number(payload.p_vat_rate ?? 8);
        Object.assign(movement, {
          purchase_gross_per_liter: gross,
          purchase_vat_rate: vat,
          purchase_net_per_liter: Math.round((gross / (1 + vat / 100)) * 10000) / 10000,
        });
        return { data: clone(movement), error: null };
      }
      if (name === 'admin_add_fuel_tank_movement') {
        if (!Array.isArray(store.fuel_tank_movements) || !store.fuel_tank_movements.length) {
          store.fuel_tank_movements = [createMockFuelTankOpening()];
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
        return { data: clone(deleted.map((job) => ({ id: job.id }))), error: null };
      }
      if (name === 'admin_cleanup_sms_duplicate_logs') return { data: { ok: true, mock: true }, error: null };
      if (name === 'admin_get_sms_module_snapshot') return { data: { settings: store.sms_settings, logs: store.sms_log }, error: null };
      if (name === 'admin_get_sms_settings') return { data: clone(store.sms_settings), error: null };
      if (name === 'admin_get_dashboard_metrics') {
        const now = new Date();
        const today = now.toISOString().slice(0, 10);
        const weekStart = new Date(now);
        weekStart.setHours(0, 0, 0, 0);
        const isoDay = weekStart.getDay() || 7;
        weekStart.setDate(weekStart.getDate() - isoDay + 1);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 7);
        const jobsToday = store.jobs.filter((job) => String(job.installation_date || '').slice(0, 10) === today).length;
        const jobsCurrentWeek = store.jobs.filter((job) => {
          if (!job.installation_date) return false;
          const date = new Date(job.installation_date);
          return date >= weekStart && date < weekEnd;
        }).length;
        const withoutInstaller = store.jobs.filter((job) => ['Nowe', 'W trakcie'].includes(job.status) && !job.main_technician_id && !store.job_access.some((access) => access.job_id === job.id)).length;
        return {
          data: {
            jobs_today: jobsToday,
            jobs_current_week: jobsCurrentWeek,
            jobs_next_7_days: jobsCurrentWeek,
            sms_due_today: 0,
            devices_without_date: store.devices.filter((device) => !device.installation_date).length,
            contractors_count: store.contractors.filter((contractor) => contractor.is_active !== false).length,
            clients_without_phone: store.contractors.filter((contractor) => contractor.is_active !== false && !contractor.phone).length,
            jobs_without_installer: withoutInstaller,
            sms_errors: store.sms_log.filter((log) => String(log.status || '').toLowerCase() === 'error').length,
          },
          error: null,
        };
      }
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
      // 15.14: „Usuń” z listy „Po okresie przypomnień”.
      if (name === 'admin_list_ended_reminder_dismissals_v1514') return { data: clone(store.sms_reminder_dismissals || []), error: null };
      if (name === 'admin_dismiss_ended_reminder_v1514') {
        if (!Array.isArray(store.sms_reminder_dismissals)) store.sms_reminder_dismissals = [];
        store.sms_reminder_dismissals.push({ device_id: payload.p_device_id || null, job_id: payload.p_job_id || null });
        return { data: true, error: null };
      }
      if (name === 'admin_extend_service_reminders_v1512' || name === 'admin_extend_service_reminders_v1513') {
        // 15.12: przedłużenie przypomnień SMS o 5 lat (atrapa: bez liczenia okresu — liczy baza).
        const job = store.jobs.find((item) => item.id === payload.p_job_id) || null;
        const device = store.devices.find((item) => item.id === payload.p_device_id) || null;
        if (!job && !device) return { data: null, error: { message: 'Nie znaleziono urządzenia.' } };
        if (job) job.service_reminder_years = 10;
        if (device) device.service_reminder_years = 10;
        store.devices.filter((item) => job && item.source_job_id === job.id).forEach((item) => { item.service_reminder_years = 10; });
        if (payload.p_send_now) {
          // 15.13: wpis „niewysłany” do wysyłki od razu (wysyła atrapa send-service-sms, retry_not_sent).
          const log = { id: `mock-sms-extend-${Date.now()}`, job_id: job?.id || null, device_id: device?.id || null, client: job?.client || device?.contractor_name || 'Klient',
            phone: job?.phone || device?.contractor_phone || '', message: 'Przypomnienie wysyłane od razu po przedłużeniu przypomnień.', sms_type: 'service_reminder',
            status: 'not_sent', reminder_cycle: 6, reminder_due_date: nowIso().slice(0, 10), created_at: nowIso() };
          store.sms_log.push(log);
          return { data: { years: 10, nextDueDate: '2027-02-10', nextDueNow: false, sendLogId: log.id, sendLogStatus: 'not_sent', sendCycle: 6 }, error: null };
        }
        return { data: { years: 10, nextDueDate: '2027-02-10', nextDueNow: false }, error: null };
      }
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
      if (name === 'admin_upsert_contractor') {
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
      // 15.37: lista urządzeń v2 domyślnie, jak na produkcji (wcześniej tylko na życzenie testu od 15.22).
      // Test może ją wyłączyć (store.mockDevicesRpcV2 = false), żeby sprawdzić tryb awaryjny „z montaży”.
      if (name === 'admin_list_devices_with_contractor_v2' && store.mockDevicesRpcV2 !== false) {
        const rows = (store.devices || []).map((device) => {
          const contractor = (store.contractors || []).find((item) => item.id === device.contractor_id) || null;
          return {
            ...clone(device),
            contractor_name: contractor?.company_name || device.contractor_name || '',
            contractor_city: contractor?.city || device.contractor_city || '',
            contractor_phone: contractor?.phone || device.contractor_phone || '',
            contractor_email: contractor?.email || device.contractor_email || '',
            contractor_street: contractor?.street || device.contractor_street || '',
          };
        });
        return { data: rows, error: null };
      }
      // 15.27: wizyty serwisowe (panel „Przeglądy serwisowe”) — te same zasady co funkcje produkcji
      // (definicje odczytane 17.12.2026): tylko administrator, urządzenia klienta, statusy, kosz, migawka protokołu.
      if (/^service_visit_admin_/.test(name) || name === 'qr_stickers_for_service_visit_v1423' || name === 'qr_sticker_assign_service_device_v1423') {
        for (const table of ['service_visits', 'service_visit_devices', 'service_visit_photos', 'service_visit_protocols']) {
          if (!Array.isArray(store[table])) store[table] = [];
        }
        const meId = restoreSession(store.users)?.user?.id || '';
        const meRole = String((store.profiles || []).find((item) => String(item.id) === String(meId))?.role || '');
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
        if (name === 'service_visit_admin_search') {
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
          const stored = (path) => (mockFiles.get(`service-visit-files/${path}`)?.size || 0) > 0;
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
      return { data: null, error: { message: `Mock RPC nie obsługuje funkcji: ${name}` } };
    },
    functions: {
      async invoke(name, { body = {} } = {}) {
        // 13.97: ceny urzędowe są już w danych testowych (fuel_reference_prices) — nic nie dociągamy.
        if (name === 'fuel-reference-prices') return { data: { ok: true, added: 0, pending: 0, failures: [] }, error: null };
        // 15.41: atrapa job-recycle-bin-purge (trwałe usunięcie karty z kosza / pliki bez karty).
        if (name === 'job-recycle-bin-purge') {
          const failInvoke = (message) => ({ data: null, error: { message, context: { json: async () => ({ error: message }) } } });
          const invokeMeId = restoreSession(store.users)?.user?.id || '';
          const isAdminUser = () => /^(admin|administrator)$/i.test(String((store.profiles || []).find((item) => String(item.id) === String(invokeMeId))?.role || '').trim());
          if (!isAdminUser()) return failInvoke('Tylko administrator może nieodwracalnie usuwać karty i pliki.');
          if (body.action === 'preview') {
            const entry = (store.job_recycle_bin || []).find((item) => item.archive_id === body.archiveId && !item.restored_at);
            if (!entry) return failInvoke('Nie znaleziono karty w koszu.');
            const image = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="120"><rect width="160" height="120" fill="#9ab"/></svg>');
            const urls = {};
            for (const photo of entry.snapshot?.photos || []) urls[`job-photos/${photo.storage_path}`] = image;
            for (const protocol of entry.snapshot?.job_protocols || []) urls[`job-protocols/${protocol.storage_path}`] = 'data:application/pdf;base64,JVBERi0=';
            return { data: { ok: true, urls, expiresInSeconds: 600 }, error: null };
          }
          if (body.confirmation !== 'PERMANENT_DELETE') return failInvoke('Nieprawidłowe lub niepotwierdzone usunięcie.');
          if (body.action === 'purge') {
            const entry = (store.job_recycle_bin || []).find((item) => item.archive_id === body.archiveId && !item.restored_at);
            if (!entry) return failInvoke('Nie znaleziono karty w koszu.');
            const files = (entry.snapshot?.photos || []).length + (entry.snapshot?.job_protocols || []).length;
            store.job_recycle_bin = store.job_recycle_bin.filter((item) => item !== entry);
            return { data: { ok: true, deleted: true, files }, error: null };
          }
          if (body.action === 'orphans') {
            const files = Array.isArray(store.mock_orphan_files) ? store.mock_orphan_files.length : 0;
            store.mock_orphan_files = [];
            return { data: { ok: true, files }, error: null };
          }
          return failInvoke('Nieznana operacja.');
        }
        if (name === 'gus-bir-lookup') return { data: { found: true, nip: body.nip, name: 'FIRMA Z GUS SP. Z O.O.', street: 'Siedzibowa 1', city: 'Warszawa', postalCode: '00-001', source: 'GUS REGON BIR' }, error: null };
        if (name === 'fakturownia-client' && body.action === 'invoice_pdf') {
          const job = store.jobs.find((item) => String(item.id) === String(body.jobId));
          if (!job?.vat_invoice_fakturownia_confirmed) return { data: { error: 'Ten montaż nie ma potwierdzonej faktury z Fakturowni.' }, error: null };
          return { data: { ok: true, invoiceNumber: job.vat_invoice_fakturownia_invoice_number || '', fileName: 'faktura-mock.pdf', pdfBase64: 'JVBERi0xLjQKMSAwIG9iago8PC9UeXBlL0NhdGFsb2cvUGFnZXMgMiAwIFI+PgplbmRvYmoKMiAwIG9iago8PC9UeXBlL1BhZ2VzL0tpZHNbMyAwIFJdL0NvdW50IDE+PgplbmRvYmoKMyAwIG9iago8PC9UeXBlL1BhZ2UvUGFyZW50IDIgMCBSL01lZGlhQm94WzAgMCAyMDAgMjAwXS9SZXNvdXJjZXM8PD4+Pj4KZW5kb2JqCnhyZWYKMCA0CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAwOSAwMDAwMCBuIAowMDAwMDAwMDU0IDAwMDAwIG4gCjAwMDAwMDAxMDUgMDAwMDAgbiAKdHJhaWxlcgo8PC9TaXplIDQvUm9vdCAxIDAgUj4+CnN0YXJ0eHJlZgoxODQKJSVFT0YK' }, error: null };
        }
        // 15.13: ponowna wysyłka niewysłanego SMS (atrapa send-service-sms, tryb retry_not_sent) — bez SMSAPI.
        if (name === 'send-service-sms' && body.mode === 'retry_not_sent') {
          const ids = Array.isArray(body.logIds) ? body.logIds : [];
          let sentCount = 0;
          for (const id of ids) {
            const log = store.sms_log.find((item) => item.id === id && item.status === 'not_sent');
            if (!log) continue;
            store.sms_log.push({ ...log, id: `${log.id}-sent`, status: 'provider_sent', sent_at: nowIso(), provider_message_id: `mock-${log.id}`, retry_of_log_id: log.id, created_at: nowIso() });
            sentCount += 1;
          }
          return { data: { ok: sentCount > 0, sentCount }, error: null };
        }
        // 15.07: wysyłka wyceny (atrapa quote-send — bez SMSAPI i poczty; kod linku stały do testów).
        if (name === 'quote-send') {
          const quote = (store.quotes || []).find((item) => String(item.id) === String(body.quoteId));
          if (!quote) return { data: null, error: { message: 'Nie znaleziono wyceny.', context: { json: async () => ({ error: 'Nie znaleziono wyceny.' }) } } };
          const kind = body.kind === 'reminder' ? 'reminder' : 'send';
          if (kind === 'reminder' ? quote.status !== 'wyslana' : !['szkic', 'wyslana'].includes(quote.status)) {
            const message = 'Ta wycena jest już zaakceptowana albo odrzucona.';
            return { data: null, error: { message, context: { json: async () => ({ error: message }) } } };
          }
          if (body.channels?.email && !String(body.pdfBase64 || '').startsWith('JVBER')) {
            const message = 'Nie udało się dołączyć PDF wyceny.';
            return { data: null, error: { message, context: { json: async () => ({ error: message }) } } };
          }
          if (!Array.isArray(store.quote_events)) store.quote_events = [];
          quote.public_token = quote.public_token || 'mockQuoteToken_abcdefghijklmnopqrstuv';
          const results = {};
          if (body.channels?.sms) results.sms = String(quote.client_phone || '').replace(/\D/g, '').length >= 9 ? { ok: true } : { ok: false, error: 'Brak poprawnego numeru telefonu klienta (9 cyfr).' };
          if (body.channels?.email) results.email = /@/.test(String(quote.client_email || '')) ? { ok: true } : { ok: false, error: 'Brak poprawnego adresu e-mail klienta.' };
          const at = nowIso();
          for (const [channel, result] of Object.entries(results)) {
            store.quote_events.push({ id: `mock-quote-event-${Date.now()}-${channel}-${Math.random().toString(36).slice(2, 6)}`, quote_id: quote.id,
              kind: kind === 'reminder' ? 'reminder' : 'sent', channel, ok: result.ok, note: result.ok ? '' : result.error, created_at: at });
          }
          if (Object.values(results).some((result) => result.ok)) {
            if (kind === 'reminder') quote.last_reminder_at = at;
            else Object.assign(quote, { sent_at: at, status: quote.status === 'szkic' ? 'wyslana' : quote.status });
          }
          return { data: { ok: true, link: `https://serwis.wawis.pl/?w=${quote.public_token}`, results }, error: null };
        }
        // 15.02: kontrola faktury (atrapa jak Edge Function: potwierdzona → ALREADY_CONFIRMED).
        if (name === 'fakturownia-client' && body.action === 'prepare') {
          return { data: { ok: true, clientId: 'mock-client', invoiceOid: `mock-${body.jobId}`, invoiceUrl: `https://fakturownia.example.com/invoices/new?job=${encodeURIComponent(body.jobId)}` }, error: null };
        }
        if (name === 'fakturownia-client' && body.action === 'pending') return { data: { ok: true, pending: false }, error: null };
        if (name === 'fakturownia-client' && body.action === 'verify') {
          const invoiceJob = store.jobs.find((item) => String(item.id) === String(body.jobId));
          if (invoiceJob?.vat_invoice_fakturownia_confirmed) {
            return { data: { ok: true, found: false, reasonCode: 'ALREADY_CONFIRMED', reason: 'Faktura została już potwierdzona.', candidates: [] }, error: null };
          }
          return { data: { ok: true, found: false, reasonCode: 'NO_MATCHING_BUYER', reason: 'Nie znaleziono faktury dla tego klienta.', candidates: [] }, error: null };
        }
        if (name !== 'send-job-protocol-email') return { data: null, error: { message: `Mock Functions nie obsługuje funkcji: ${name}` } };
        const job = store.jobs.find((item) => String(item.id) === String(body.jobId));
        const protocol = store.job_protocols.find((item) => String(item.id) === String(body.protocolId) && String(item.job_id) === String(body.jobId));
        if (!job || !protocol || job.status !== 'Zakończone') return { data: null, error: { message: 'Nie znaleziono zakończonego zlecenia z protokołem.' } };
        if (String(job.email || '').trim().toLowerCase() !== String(body.recipientEmail || '').trim().toLowerCase()) {
          return { data: null, error: { message: 'Adres odbiorcy nie odpowiada adresowi klienta.' } };
        }
        store.job_protocol_email_log.push({
          id: `mock-protocol-email-${Date.now()}`,
          job_id: job.id,
          protocol_id: protocol.id,
          recipient_email: job.email,
          sender_email: 'biuro@wawis.pl',
          status: 'sent',
          created_at: nowIso(),
        });
        return { data: { ok: true, senderEmail: 'biuro@wawis.pl', recipientEmail: job.email }, error: null };
      },
    },
    channel() {
      const channel = {
        on() { return channel; },
        subscribe(callback) {
          if (typeof callback === 'function') queueMicrotask(() => callback('SUBSCRIBED'));
          return channel;
        },
      };
      return channel;
    },
    removeChannel() {
      return 'ok';
    },
    storage: {
      from(bucket) {
        return {
          getPublicUrl(path) { return { data: { publicUrl: `mock://${bucket}/${path}` } }; },
          async createSignedUrl(path) { return { data: { signedUrl: `mock-signed://${bucket}/${path}` }, error: null }; },
          // 15.27: zbiorcze linki (zdjęcia wizyt serwisowych), jak w Supabase.
          async createSignedUrls(paths = []) {
            return { data: (paths || []).map((path) => ({ path, signedUrl: `mock-signed://${bucket}/${path}`, error: null })), error: null };
          },
          async upload(path, body) {
            // 15.27: także bajty (podpis wizyty serwisowej to Uint8Array), nie tylko Blob.
            if (body instanceof Blob) mockFiles.set(`${bucket}/${path}`, body);
            else if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) mockFiles.set(`${bucket}/${path}`, new Blob([body]));
            return { data: { path }, error: null };
          },
          async remove() { return { data: {}, error: null }; },
          async download(path) {
            const stored = mockFiles.get(`${bucket}/${path}`);
            if (stored) return { data: stored, error: null };
            const protocol = store.job_protocols.find((item) => item.storage_path === path);
            if (bucket !== 'job-protocols' || !protocol) return { data: null, error: { message: 'Nie znaleziono pliku protokołu mock.' } };
            return { data: new Blob(['%PDF-1.4 mock desktop protocol'], { type: 'application/pdf' }), error: null };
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

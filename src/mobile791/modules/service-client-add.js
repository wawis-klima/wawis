// WAWIS 15.55 — klimatyzacje, których firma nie montowała (właściciel 25.12.2026: „serwisuję także czasem zewnętrzne
// urządzenia, nie montowane przeze mnie”). Klient i urządzenie dodawane prosto z „Serwisów” (telefon i komputer,
// tylko administrator). Bez zmian w bazie: klient przez admin_upsert_contractor, urządzenie zwykłym zapisem do `devices`.
//
// Urządzenie jest zapisywane z WYŁĄCZONYMI SMS-ami. Domyślna wartość w bazie to „zgoda jest”, a obcy klient zgody nie
// dał, SMS mówi o gwarancji (nie naszej) i liczy się od daty montażu. Dlatego jeden zapis z jawnym `false`, a nie
// admin_upsert_device, który zgody nie przyjmuje i zostawiłby włączoną.

import { saveContractor } from './contractors-fetch.js';
import { cleanPhoneText, hasClientPhone } from './phone-text.js';
import { normalizeServiceProtocolEmail, validServiceProtocolEmail } from './service-visit-email.js';
import { buildNameLookupPattern, normalizeClientName } from './worker-same-name-client.js';

const CLIENT_FIELDS = 'id,company_name,contact_person,phone,email,city,street';
const DEVICE_FIELDS = 'id,contractor_id,model,serial_number,installation_date,status';
const SEARCH_LIMIT = 200;

const clean = (value) => String(value ?? '').trim().replace(/\s+/g, ' ');
const digitsOf = (value) => String(value ?? '').replace(/\D/g, '');
/** Znaki specjalne ILIKE wpisane przez użytkownika znaczą „dowolny jeden znak”; dokładnie sprawdzamy już w aplikacji. */
const likeTerm = (value) => String(value).replace(/[%*\\_]/g, '_');
const phonePattern = (digits) => `%${digits.split('').join('%')}%`;
const isDuplicate = (error) => String(error?.code || '') === '23505' || /już istnieje|duplicate key/i.test(String(error?.message || ''));
const isPhoneQuery = (text) => /^[+\d][\d\s-]*$/.test(text);
function localDigits(value) {
  const digits = digitsOf(value);
  return digits.length > 9 ? digits.replace(/^(00)?48(?=\d{9}$)/, '') : digits;
}
const toClient = (row) => ({
  id: row.id, name: row.company_name || row.contact_person || 'Klient', contact: row.contact_person || '',
  phone: row.phone || '', email: row.email || '', city: row.city || '', street: row.street || '',
});

/**
 * Klienci bez żadnego urządzenia w katalogu (wyszukiwarka service_visit_admin_search zna tylko tych z urządzeniem).
 * Słowa w dowolnej kolejności; telefon ze spacjami i bez. Zwraca grupy jak searchServiceClients, z pustą listą urządzeń.
 */
export async function searchClientsWithoutDevice({ supabase, query, minLength = 2 }) {
  const text = clean(query);
  if (text.length < minLength) return [];
  const digits = isPhoneQuery(text) ? localDigits(text) : '';
  const longest = text.split(' ').sort((a, b) => b.length - a.length)[0];
  const word = `%${likeTerm(digits ? text : longest)}%`;
  const lookups = digits.length >= minLength
    ? [['phone', phonePattern(digits)], ['street', word], ['company_name', word]]
    : ['company_name', 'contact_person', 'city', 'street', 'email'].map((field) => [field, word]);
  const pages = await Promise.all(lookups.map(async ([field, pattern]) => {
    const { data, error } = await supabase.from('contractors').select(`${CLIENT_FIELDS},devices(id)`)
      .ilike(field, pattern).order('company_name').limit(SEARCH_LIMIT);
    if (error) throw error;
    return data || [];
  }));
  const words = text.toLocaleLowerCase('pl').split(' ');
  const found = new Map();
  pages.flat().forEach((row) => {
    if (found.has(row.id) || (row.devices || []).length) return;
    const all = [row.company_name, row.contact_person, row.phone, row.email, row.city, row.street].filter(Boolean).join(' ').toLocaleLowerCase('pl');
    const matches = digits ? digitsOf(row.phone).includes(digits) || all.includes(text) : words.every((item) => all.includes(item));
    if (matches) found.set(row.id, { ...toClient(row), devices: [] });
  });
  return [...found.values()];
}

/** Baza odmówiła zapisu, bo klient już jest — szukamy tego wpisu po telefonie, e-mailu i nazwie. */
export async function findExistingClient({ supabase, name = '', phone = '', email = '' }) {
  const digits = localDigits(phone);
  const mail = normalizeServiceProtocolEmail(email);
  const checks = [
    digits.length >= 9 ? ['phone', phonePattern(digits), (row) => localDigits(row.phone) === digits] : null,
    mail ? ['email', `%${likeTerm(mail)}%`, (row) => normalizeServiceProtocolEmail(row.email) === mail] : null,
    clean(name) ? ['company_name', `%${buildNameLookupPattern(name)}%`, (row) => normalizeClientName(row.company_name) === normalizeClientName(name)] : null,
  ].filter(Boolean);
  for (const [field, pattern, same] of checks) {
    const { data, error } = await supabase.from('contractors').select(CLIENT_FIELDS).ilike(field, pattern).order('company_name').limit(SEARCH_LIMIT);
    if (error) throw error;
    const match = (data || []).find(same);
    if (match) return toClient(match);
  }
  return null;
}

// Karty z montażu trzymają kilka numerów w jednym polu: „JW: ABC | JZ: DEF” — porównujemy też każdy z osobna.
const serialParts = (value) => [String(value || ''), ...String(value || '').split(/[|\n]/).map((part) => part.replace(/^\s*J[WZ]\d*\s*:/i, ''))]
  .map((part) => part.trim().toLowerCase()).filter(Boolean);

async function findDeviceBySerial({ supabase, serial }) {
  const wanted = serial.toLowerCase();
  const { data, error } = await supabase.from('devices').select(`${DEVICE_FIELDS},contractor:contractors(id,company_name,phone,city,street)`)
    .ilike('serial_number', `%${likeTerm(serial)}%`).limit(20);
  if (error) throw error;
  return (data || []).find((row) => serialParts(row.serial_number).includes(wanted)) || null;
}

/** Klient albo numer seryjny już jest w bazie. `client` = istniejący wpis, żeby ekran mógł go od razu otworzyć. */
export class AlreadyInDatabaseError extends Error {
  constructor(message, { client = null, kind }) {
    super(message);
    this.name = 'AlreadyInDatabaseError';
    this.client = client;
    this.kind = kind; // 'client' | 'serial'
  }
}
function serialTaken(device) {
  const client = device?.contractor ? toClient(device.contractor) : null;
  return new AlreadyInDatabaseError(`Urządzenie z tym numerem seryjnym jest już w katalogu${client ? `, u klienta: ${client.name}` : ''}. Nic nie zapisano.`,
    { client, kind: 'serial' });
}

export function validateServiceClient({ name, phone, email }) {
  if (!clean(name)) return 'Wpisz imię i nazwisko albo nazwę firmy.';
  if (!hasClientPhone(phone)) return 'Podaj numer telefonu klienta (np. 600 100 200).';
  if (clean(email) && !validServiceProtocolEmail(email)) return 'Ten adres e-mail jest niepełny. Popraw go albo zostaw puste pole.';
  return '';
}
export function hasDeviceData({ model = '', serial = '', installationDate = '' } = {}) {
  return Boolean(clean(model) || clean(serial) || installationDate);
}
export function validateServiceDevice({ model, installationDate }, today) {
  if (!clean(model)) return 'Wpisz markę i model urządzenia (np. Gree 3,5 kW).';
  if (installationDate && today && installationDate > today) return 'Data montażu nie może być z przyszłości.';
  return '';
}

/** Nowy klient. Gdy już jest w bazie, rzuca AlreadyInDatabaseError z istniejącym wpisem — nie tworzy drugiego. */
export async function addServiceClient({ supabase, client }) {
  const problem = validateServiceClient(client);
  if (problem) throw new Error(problem);
  const values = {
    company_name: clean(client.name), phone: cleanPhoneText(client.phone), email: normalizeServiceProtocolEmail(client.email),
    city: clean(client.city), street: clean(client.street),
  };
  try {
    const saved = await saveContractor({ supabase, isAdmin: true, contractor: values });
    return toClient({ ...values, ...saved });
  } catch (error) {
    if (!isDuplicate(error)) throw error;
    const existing = await findExistingClient({ supabase, name: values.company_name, phone: values.phone, email: values.email });
    throw new AlreadyInDatabaseError(existing ? `Ten klient jest już w bazie: ${existing.name}. Nic nie zapisano.`
      : 'Klient z taką nazwą, telefonem albo e-mailem jest już w bazie. Nic nie zapisano.', { client: existing, kind: 'client' });
  }
}

/** Sprawdzenie numeru seryjnego przed zapisaniem klienta, żeby nie zostawić klienta bez urządzenia. */
export async function assertSerialIsFree({ supabase, serial }) {
  const value = clean(serial);
  if (!value) return;
  const taken = await findDeviceBySerial({ supabase, serial: value });
  if (taken) throw serialTaken(taken);
}

/**
 * Urządzenie niemontowane przez firmę. `deviceId` nadaje ekran i nie zmienia go przy ponownej próbie: gdy zapis się udał,
 * a odpowiedź zginęła w słabym zasięgu, druga próba zwraca to samo urządzenie zamiast tworzyć drugie.
 */
export async function addServiceDevice({ supabase, contractorId, deviceId, device, today = '' }) {
  if (!contractorId || !deviceId) throw new Error('Nie wskazano klienta.');
  const problem = validateServiceDevice(device, today);
  if (problem) throw new Error(problem);
  const serial = clean(device.serial);
  const { data, error } = await supabase.from('devices').insert({
    id: deviceId, contractor_id: contractorId, model: clean(device.model), serial_number: serial,
    installation_date: device.installationDate || null, status: 'aktywne', source_kind: 'manual',
    sms_consent: false, sms_reminder_enabled: false,
  }).select(DEVICE_FIELDS).single();
  if (!error) return data;
  if (!isDuplicate(error)) throw error;
  const { data: mine } = await supabase.from('devices').select(DEVICE_FIELDS).eq('id', deviceId).maybeSingle();
  if (mine && String(mine.contractor_id) === String(contractorId)) return mine;
  throw serialTaken(serial ? await findDeviceBySerial({ supabase, serial }) : null);
}

// WAWIS 15.62 — godziny pracy w atrapach bazy (komputer i telefon): te same zasady co funkcje admin_work_time_*_v1562.
// Prawdziwe zasady sprawdza scripts/smoke-work-time-db-v1562.mjs na odtworzonej bazie. Plik nie trafia do aplikacji.
import { warsawParts, isOpenNow } from '../modules/work-time.js';

const fail = (message, code) => ({ data: null, error: { message, code } });
const ok = (data) => ({ data: JSON.parse(JSON.stringify(data)), error: null });
let sequence = 0;
const newId = () => `00000000-0000-4000-9000-${String((sequence += 1) + Date.now()).padStart(12, '0').slice(-12)}`;

export const WORK_TIME_MOCK_RPC = Object.freeze([
  'admin_work_time_status_v1562', 'admin_work_time_overview_v1562', 'admin_work_time_save_entry_v1562', 'admin_work_time_cancel_entry_v1562',
  'admin_work_time_assign_card_v1562', 'admin_work_time_revoke_card_v1562', 'admin_work_time_create_device_v1562', 'admin_work_time_revoke_device_v1562',
  'admin_work_time_save_absence_v1569', 'admin_work_time_cancel_absence_v1569', 'admin_work_time_leave_v1569', 'admin_work_time_save_leave_v1569',
  'admin_work_time_save_person_v1570', 'admin_work_time_archive_person_v1570', 'admin_work_time_link_person_v1570', 'admin_work_time_set_photos_v1575',
]);

export function mockWorkTimeRpc({ store, name, payload, isAdmin, userId, now }) {
  if (!isAdmin) return fail('Godziny pracy widzi tylko administrator.', '42501');
  for (const table of ['work_time_entries', 'work_time_cards', 'work_time_devices', 'work_time_unknown_cards', 'work_time_absences', 'work_time_leave_limits', 'work_time_people']) if (!Array.isArray(store[table])) store[table] = [];
  const nowMs = new Date(now).getTime();
  const people = [
    ...(store.profiles || []).filter((person) => ['Administrator', 'Pracownik'].includes(person.role)).map((person) => ({ ...person, account: true })),
    ...store.work_time_people.filter((person) => !person.archived_at).map((person) => ({ id: person.id, full_name: person.name, role: 'Pracownik', account: false })),
  ];
  const active = store.work_time_entries.filter((entry) => !entry.cancelled_at);
  const adminName = (store.profiles || []).find((person) => person.id === userId)?.full_name || 'Administrator';
  const view = ({ id, profile_id, person_name, work_date, started_at, ended_at, start_source, end_source }) => ({ id, profile_id, person_name, work_date, started_at, ended_at, start_source, end_source });
  const reason = String(payload.p_reason || '').trim();
  const absences = store.work_time_absences.filter((row) => !row.cancelled_at);
  const absenceView = ({ id, profile_id, person_name, kind, date_from, date_to, note }) => ({ id, profile_id, person_name, kind, date_from, date_to, note: note || '' });
  switch (name) {
    case 'admin_work_time_status_v1562':
      return ok({ at_work: new Set(active.filter((entry) => isOpenNow(entry, nowMs)).map((entry) => entry.profile_id)).size });
    case 'admin_work_time_overview_v1562':
      return ok({
        server_time: now,
        people: people.map((person) => ({ id: person.id, name: person.full_name || person.email, role: person.role, account: person.account,
          since: [...active.filter((row) => row.profile_id === person.id).map((row) => row.work_date), ...absences.filter((row) => row.profile_id === person.id).map((row) => row.date_from)].sort()[0] || null,
          cards: store.work_time_cards.filter((card) => card.profile_id === person.id && !card.revoked_at).map((card) => ({ id: card.id, tail: card.card_uid.slice(-4), created_at: card.created_at })) })),
        entries: active.filter((entry) => (entry.work_date >= payload.p_from && entry.work_date <= payload.p_to) || !entry.ended_at)
          .sort((left, right) => left.started_at.localeCompare(right.started_at)).map((entry) => ({ ...view(entry), changes: entry.changes || [], photos: entry.photos || [], again: entry.again || null, pins: entry.pins || [] })),
        absences: absences.filter((row) => row.date_from <= payload.p_to && row.date_to >= payload.p_from).sort((left, right) => left.date_from.localeCompare(right.date_from)).map(absenceView),
        unknown_cards: store.work_time_unknown_cards.filter((row) => !store.work_time_cards.some((card) => card.card_uid === row.uid && !card.revoked_at)).map((row) => ({ uid: row.uid, tail: row.uid.slice(-4), at: row.at })),
        lost_pins: (store.work_time_lost_pins || []).filter((punch) => !active.some((entry) => entry.profile_id === punch.profile_id && new Date(punch.at) >= new Date(entry.started_at) - 900_000 && new Date(punch.at) <= new Date(entry.ended_at || entry.started_at).getTime() + 900_000)),
        devices: store.work_time_devices.filter((device) => !device.revoked_at).map(({ id, name: label, created_at, last_seen_at, photos = false }) => ({ id, name: label, created_at, last_seen_at, photos })),
      });
    case 'admin_work_time_save_entry_v1562': {
      if (reason.length < 3) return fail('Wpisz powód poprawki.', '22023');
      const entry = payload.p_entry_id ? active.find((row) => row.id === payload.p_entry_id) : null;
      if (payload.p_entry_id && !entry) return fail('Nie znaleziono tego wpisu.', 'P0002');
      const profileId = entry?.profile_id || payload.p_profile_id;
      const person = people.find((row) => row.id === profileId);
      if (!person) return fail('Nie znaleziono pracownika.', 'P0002');
      const start = new Date(payload.p_started_at).getTime();
      const end = payload.p_ended_at ? new Date(payload.p_ended_at).getTime() : null;
      if (start > nowMs + 60_000 || (end && end > nowMs + 60_000)) return fail('Godzina nie może być z przyszłości.', '22023');
      const workDate = warsawParts(payload.p_started_at).date;
      if (!end && !isOpenNow({ work_date: workDate }, nowMs)) return fail('Podaj godzinę zakończenia.', '22023');
      if (active.some((row) => row.id !== entry?.id && row.profile_id === profileId && new Date(row.started_at).getTime() < (end ?? Infinity)
        && (row.ended_at ? new Date(row.ended_at).getTime() : isOpenNow(row, nowMs) ? Infinity : new Date(row.started_at).getTime() + 60_000) > start)) {
        return fail('Te godziny nachodzą na inny wpis tej osoby.', '22023');
      }
      const before = entry ? view(entry) : null;
      const target = entry || { id: newId(), profile_id: profileId, person_name: person.full_name, start_source: 'admin', changes: [] };
      if (entry && entry.started_at !== payload.p_started_at) target.start_source = 'admin';
      if (!end) target.end_source = null; else if (!entry || entry.ended_at !== payload.p_ended_at) target.end_source = 'admin';
      Object.assign(target, { work_date: workDate, started_at: payload.p_started_at, ended_at: payload.p_ended_at || null });
      target.changes = [...(target.changes || []), { at: now, by: adminName, action: entry ? 'edit' : 'add', before, after: view(target), reason }];
      if (!entry) store.work_time_entries.push(target);
      return ok(view(target));
    }
    case 'admin_work_time_cancel_entry_v1562': {
      if (reason.length < 3) return fail('Wpisz powód poprawki.', '22023');
      const entry = active.find((row) => row.id === payload.p_entry_id);
      if (!entry) return fail('Nie znaleziono tego wpisu.', 'P0002');
      entry.cancelled_at = now;
      return ok({ id: entry.id, cancelled: true });
    }
    case 'admin_work_time_save_absence_v1569': {
      const note = String(payload.p_note || '').trim();
      if (!payload.p_from || !payload.p_to) return fail('Podaj pierwszy i ostatni dzień.', '22023');
      if (payload.p_to < payload.p_from) return fail('Ostatni dzień nie może być przed pierwszym.', '22023');
      if (payload.p_kind === 'other' && note.length < 3) return fail('Wpisz, co to za nieobecność.', '22023');
      const before = payload.p_absence_id ? absences.find((row) => row.id === payload.p_absence_id) : null;
      if (payload.p_absence_id && !before) return fail('Nie znaleziono tego wolnego.', 'P0002');
      const person = people.find((row) => row.id === (before?.profile_id || payload.p_profile_id));
      if (!person) return fail('Wybierz pracownika.', '22023');
      const other = absences.find((row) => row.id !== before?.id && row.profile_id === person.id && row.date_from <= payload.p_to && row.date_to >= payload.p_from);
      const show = (date) => date.split('-').reverse().join('.');
      if (other) return fail(`Ta osoba ma już wolne w tych dniach: ${show(other.date_from)}–${show(other.date_to)}.`, '22023');
      if (before) before.cancelled_at = now;
      const absence = { id: newId(), profile_id: person.id, person_name: person.full_name, kind: payload.p_kind, date_from: payload.p_from, date_to: payload.p_to, note, created_at: now };
      store.work_time_absences.push(absence);
      return ok(absenceView(absence));
    }
    case 'admin_work_time_save_person_v1570': {
      const label = String(payload.p_name || '').trim().replace(/\s+/g, ' ');
      if (label.length < 3) return fail('Wpisz imię i nazwisko.', '22023');
      if (people.some((person) => person.id !== payload.p_person_id && (person.full_name || '').trim().toLowerCase() === label.toLowerCase())) return fail('Osoba o tym imieniu i nazwisku już jest na liście.', '23505');
      const guest = payload.p_person_id ? store.work_time_people.find((person) => person.id === payload.p_person_id && !person.archived_at) : { id: newId(), created_at: now };
      if (!guest) return fail('Nie znaleziono tej osoby.', 'P0002');
      guest.name = label;
      if (!payload.p_person_id) store.work_time_people.push(guest);
      return ok({ id: guest.id, name: label });
    }
    case 'admin_work_time_archive_person_v1570': {
      const guest = store.work_time_people.find((person) => person.id === payload.p_person_id && !person.archived_at);
      if (!guest) return fail('Nie znaleziono tej osoby.', 'P0002');
      guest.archived_at = now;
      for (const card of store.work_time_cards) if (card.profile_id === guest.id) card.revoked_at ||= now;
      return ok({ id: guest.id, archived: true });
    }
    case 'admin_work_time_link_person_v1570': {
      const guest = store.work_time_people.find((person) => person.id === payload.p_person_id && !person.archived_at);
      if (!guest) return fail('Nie znaleziono tej osoby.', 'P0002');
      const account = people.find((person) => person.account && person.id === payload.p_profile_id);
      if (!account) return fail('Wybierz konto pracownika.', '22023');
      const end = (entry) => (entry.ended_at ? new Date(entry.ended_at).getTime() : Infinity);
      const start = (entry) => new Date(entry.started_at).getTime();
      const clash = active.find((entry) => entry.profile_id === guest.id && active.some((other) => other.profile_id === account.id && start(entry) < end(other) && start(other) < end(entry)));
      if (clash) return fail(`${account.full_name} ma na koncie własne godziny z tego samego czasu (${clash.work_date.split('-').reverse().join('.')}). Sprawdź, czy to właściwe konto.`, '22023');
      store.work_time_leave_limits = store.work_time_leave_limits.filter((row) => row.profile_id !== account.id || !store.work_time_leave_limits.some((other) => other.profile_id === guest.id && other.year === row.year));
      for (const table of ['work_time_cards', 'work_time_entries', 'work_time_absences', 'work_time_leave_limits']) for (const row of store[table]) if (row.profile_id === guest.id) Object.assign(row, { profile_id: account.id, person_name: account.full_name });
      guest.archived_at = now;
      return ok({ id: account.id, name: account.full_name });
    }
    case 'admin_work_time_leave_v1569':
      return ok({
        year: payload.p_year,
        limits: store.work_time_leave_limits.filter((row) => [payload.p_year - 1, payload.p_year].includes(row.year)).map((row) => ({ profile_id: row.profile_id, year: row.year, carried: row.carried_days, days: row.year_days })),
        absences: absences.filter((row) => row.date_from <= `${payload.p_year}-12-31` && row.date_to >= `${payload.p_year - 1}-01-01`).sort((left, right) => left.date_from.localeCompare(right.date_from)).map(absenceView),
      });
    case 'admin_work_time_save_leave_v1569': {
      const { p_profile_id: profileId, p_year: year, p_carried: carried, p_days: days } = payload;
      if (!Number.isInteger(carried) || carried < 0 || carried > 99) return fail('Zaległy urlop: wpisz liczbę dni od 0 do 99.', '22023');
      if (!Number.isInteger(days) || days < 0 || days > 60) return fail('Urlop na ten rok: wpisz liczbę dni od 0 do 60.', '22023');
      const person = people.find((row) => row.id === profileId);
      if (!person) return fail('Nie znaleziono pracownika.', 'P0002');
      store.work_time_leave_limits = store.work_time_leave_limits.filter((row) => row.profile_id !== profileId || row.year !== year);
      store.work_time_leave_limits.push({ profile_id: profileId, person_name: person.full_name, year, carried_days: carried, year_days: days });
      return ok({ profile_id: profileId, year, carried, days });
    }
    case 'admin_work_time_cancel_absence_v1569': {
      const absence = absences.find((row) => row.id === payload.p_absence_id);
      if (!absence) return fail('Nie znaleziono tego wolnego.', 'P0002');
      absence.cancelled_at = now;
      return ok({ id: absence.id, cancelled: true });
    }
    case 'admin_work_time_assign_card_v1562': {
      const uid = String(payload.p_card || '').replace(/[^0-9A-Za-z]/g, '').toUpperCase();
      const taken = store.work_time_cards.find((card) => card.card_uid === uid && !card.revoked_at);
      if (taken) return fail(`Ten brelok ma już: ${taken.person_name}.`, '23505');
      const person = people.find((row) => row.id === payload.p_profile_id);
      if (!person) return fail('Nie znaleziono pracownika.', 'P0002');
      const card = { id: newId(), profile_id: person.id, person_name: person.full_name, card_uid: uid, created_at: now };
      store.work_time_cards.push(card);
      return ok({ id: card.id, tail: uid.slice(-4) });
    }
    case 'admin_work_time_revoke_card_v1562': {
      const card = store.work_time_cards.find((row) => row.id === payload.p_card_id && !row.revoked_at);
      if (!card) return fail('Nie znaleziono tego breloka.', 'P0002');
      card.revoked_at = now;
      return ok({ id: card.id, revoked: true });
    }
    case 'admin_work_time_create_device_v1562': {
      const device = { id: newId(), name: payload.p_name || 'iPad przy wejściu', created_at: now, last_seen_at: null };
      store.work_time_devices.push(device);
      return ok({ id: device.id, name: device.name, key: 'a1b2c3d4'.repeat(8) });
    }
    case 'admin_work_time_set_photos_v1575': {
      const device = store.work_time_devices.find((row) => row.id === payload.p_device_id && !row.revoked_at);
      if (!device) return fail('Nie znaleziono tego iPada.', 'P0002');
      device.photos = payload.p_enabled === true;
      return ok({ id: device.id, photos: device.photos });
    }
    case 'admin_work_time_revoke_device_v1562': {
      const device = store.work_time_devices.find((row) => row.id === payload.p_device_id && !row.revoked_at);
      if (!device) return fail('Nie znaleziono tego rejestratora.', 'P0002');
      device.revoked_at = now;
      return ok({ id: device.id, revoked: true });
    }
    default: return undefined;
  }
}

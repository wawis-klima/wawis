// WAWIS 15.56 — SMS z przypomnieniem dla urządzeń, których firma nie montowała (właściciel 26.12.2026: „nie automatycznie,
// ale powinienem móc decydować odnośnie czy chcą te smsy i na ile czasu”). Domyślnie bez SMS-ów. Wybór zapisuje
// admin_set_device_sms_plan_v1556; terminy liczy baza (private.device_sms_plan_due_date_v1556) i kolejka SMS — tutaj
// ten sam rachunek tylko do pokazania dat: 11 miesięcy po ostatnim serwisie, potem co rok.

export const SMS_PLAN_YEARS = Object.freeze([1, 2, 3, 4, 5]);
const KEY = /^(\d{4})-(\d{2})-(\d{2})/;

export const isExternalDevice = (device) => device?.source_kind === 'manual' && !String(device?.source_job_id || '').trim();
export const yearsLabel = (years) => (years === 1 ? '1 rok' : years < 5 ? `${years} lata` : `${years} lat`);

/** Miesiące do przodu z przycięciem do końca miesiąca (31.03 + 11 mies. = 28.02), jak w bazie. */
function addMonths(key, months) {
  const match = String(key || '').match(KEY);
  if (!match) return '';
  const index = Number(match[1]) * 12 + Number(match[2]) - 1 + months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  const day = Math.min(Number(match[3]), new Date(Date.UTC(year, month, 0)).getUTCDate());
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function smsPlanDates(baseDate, years) {
  if (!KEY.test(String(baseDate || ''))) return [];
  return Array.from({ length: Math.max(0, Number(years) || 0) }, (_, index) => addMonths(baseDate, 11 + index * 12));
}

/** Data ostatniego serwisu może być najwyżej sprzed roku — inaczej pierwszy SMS byłby już w przeszłości. */
export const oldestLastService = (today) => addMonths(today, -12);

/** Stan do pokazania na karcie: off (bez SMS-ów), active (jest następny), ended (ostatni już był). */
export function describeSmsPlan(device, today) {
  const years = Number(device?.sms_plan_years) || 0;
  const dates = smsPlanDates(device?.sms_plan_base_date, years);
  if (!dates.length || device?.sms_consent === false || device?.sms_reminder_enabled === false) return { state: 'off', years: 0, next: '', last: '' };
  const next = dates.find((date) => date >= today) || '';
  return { state: next ? 'active' : 'ended', years, next, last: dates[dates.length - 1] };
}

export async function saveDeviceSmsPlan({ supabase, deviceId, years = 0, lastService = '' }) {
  if (!deviceId) throw new Error('Nie wskazano urządzenia.');
  if (years && !lastService) throw new Error('Podaj datę ostatniego serwisu.');
  const { data, error } = await supabase.rpc('admin_set_device_sms_plan_v1556', {
    p_device_id: deviceId, p_years: years || null, p_last_service: years ? lastService : null,
  });
  if (error) throw error;
  if (Boolean(data?.enabled) !== Boolean(years)) throw new Error('Nie udało się potwierdzić zapisu SMS-ów. Odśwież kartę klienta i sprawdź.');
  return years
    ? { sms_consent: true, sms_reminder_enabled: true, sms_plan_base_date: data.base_date, sms_plan_first_cycle: data.first_cycle, sms_plan_years: data.years }
    : { sms_consent: false, sms_reminder_enabled: false, sms_plan_base_date: null, sms_plan_first_cycle: null, sms_plan_years: null };
}

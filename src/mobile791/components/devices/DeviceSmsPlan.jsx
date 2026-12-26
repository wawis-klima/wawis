import React, { useState } from 'react';
import { formatServiceDate } from '../../modules/service-visits.js';
import { openNativePickerOnDesktop } from '../../modules/native-picker.js';
import { todayKey } from '../../modules/sms-followups.js';
import { SMS_PLAN_YEARS, describeSmsPlan, oldestLastService, saveDeviceSmsPlan, smsPlanDates, yearsLabel } from '../../modules/device-sms-plan.js';
import './DeviceSmsPlan.css';

// WAWIS 15.56 — przy urządzeniu spoza montaży administrator decyduje, czy klient dostaje SMS-y z przypomnieniem i ile lat.
// Bez wyboru SMS-ów nie ma. Każdy SMS i tak czeka na zatwierdzenie w module SMS (na komputerze).

export function SmsYearsChoice({ years, disabled, onChange }) {
  return <div className="deviceSmsChoice" role="group" aria-label="SMS z przypomnieniem o przeglądzie">
    {[0, ...SMS_PLAN_YEARS].map((value) => <button key={value} type="button" className={`btn${years === value ? ' active' : ''}`} aria-pressed={years === value}
      disabled={disabled} onClick={() => onChange(value)}>{value ? yearsLabel(value) : 'Bez SMS'}</button>)}
  </div>;
}

export function smsPlanText(baseDate, years) {
  const dates = smsPlanDates(baseDate, years).map((date) => formatServiceDate(date));
  if (!dates.length) return '';
  return dates.length === 1 ? `Jeden SMS: ${dates[0]}.` : `Pierwszy SMS: ${dates[0]}, potem co rok do ${dates[dates.length - 1]}.`;
}

export default function DeviceSmsPlan({ supabase, device, disabled = false, onSaved }) {
  const today = todayKey();
  const plan = describeSmsPlan(device, today);
  const [open, setOpen] = useState(false);
  const [years, setYears] = useState(0);
  const [lastService, setLastService] = useState(today);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const oldest = oldestLastService(today);

  function start() {
    // Trwający plan pokazujemy z jego datą; po zakończonym proponujemy dzisiejszy serwis.
    const base = plan.state === 'active' && device.sms_plan_base_date >= oldest ? device.sms_plan_base_date : today;
    setYears(plan.state === 'active' ? plan.years : 0); setLastService(base); setError(''); setOpen(true);
  }
  async function save() {
    if (saving) return;
    if (years && (!lastService || lastService > today || lastService < oldest)) { setError('Data ostatniego serwisu musi być z ostatnich 12 miesięcy.'); return; }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { setError('Brak internetu. Zapisz po odzyskaniu połączenia.'); return; }
    setSaving(true); setError('');
    try {
      onSaved(await saveDeviceSmsPlan({ supabase, deviceId: device.id, years, lastService }));
      setOpen(false);
    } catch (err) {
      const message = String(err?.message || err || '');
      setError(/failed to fetch|networkerror|load failed/i.test(message) ? 'Brak połączenia z serwerem. Sprawdź internet i zapisz ponownie.' : message || 'Nie udało się zapisać.');
    } finally { setSaving(false); }
  }

  return <div className="deviceSmsPlan" data-testid="device-sms-plan">
    <div className="deviceSmsPlanRow">
      <span><strong>SMS z przypomnieniem: {plan.state === 'active' ? `do ${formatServiceDate(plan.last)}` : plan.state === 'ended' ? 'zakończone' : 'nie'}</strong>
        {plan.state === 'active' ? <small>Następny: {formatServiceDate(plan.next)}</small> : plan.state === 'ended' ? <small>Ostatni: {formatServiceDate(plan.last)}</small> : null}</span>
      {open ? null : <button type="button" className="btn" disabled={disabled} onClick={start}>{plan.state === 'off' ? 'Włącz' : 'Zmień'}</button>}
    </div>
    {open ? <div className="deviceSmsPlanForm">
      <strong>Czy klient chce SMS-y i na ile lat?</strong>
      <SmsYearsChoice years={years} disabled={saving} onChange={(value) => { setYears(value); setError(''); }}/>
      {years ? <>
        <label>Ostatni serwis
          <span className="serviceAdminPickerSurface">
            <span className="serviceAdminPickerValue" aria-hidden="true">{lastService ? formatServiceDate(lastService) : 'Wybierz datę'}</span>
            <input type="date" className="serviceAdminNativePicker" aria-label="Ostatni serwis" value={lastService} min={oldest} max={today} disabled={saving}
              onClick={openNativePickerOnDesktop} onChange={(event) => setLastService(event.target.value)}/>
          </span>
        </label>
        <p className="serviceAdminMuted">{smsPlanText(lastService, years)} Każdy zatwierdzasz w module SMS, zanim wyjdzie.</p>
      </> : <p className="serviceAdminMuted">Klient nie dostanie żadnych przypomnień o tym urządzeniu.</p>}
      {error ? <div className="errorBox" role="alert">{error}</div> : null}
      <div className="deviceSmsPlanActions">
        <button type="button" className="btn" disabled={saving} onClick={() => setOpen(false)}>Anuluj</button>
        <button type="button" className="btn primary" disabled={saving} onClick={save}>{saving ? 'Zapisuję…' : 'Zapisz'}</button>
      </div>
    </div> : null}
  </div>;
}

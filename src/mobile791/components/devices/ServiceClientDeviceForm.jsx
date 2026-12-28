import React, { useState } from 'react';
import { formatServiceDate } from '../../modules/service-visits.js';
import { openNativePickerOnDesktop } from '../../modules/native-picker.js';
import {
  AlreadyInDatabaseError, addServiceClient, addServiceDevice, assertSerialIsFree, hasDeviceData, validateServiceClient, validateServiceDevice,
} from '../../modules/service-client-add.js';
import { todayKey } from '../../modules/sms-followups.js';
import { saveDeviceSmsPlan } from '../../modules/device-sms-plan.js';
import { cleanPhoneInput } from '../../modules/phone-text.js';
import { SmsYearsChoice, smsPlanText } from './DeviceSmsPlan.jsx';
import './ServiceClientDeviceForm.css';

// WAWIS 15.55 — klient i urządzenie niemontowane przez firmę (telefon i komputer, tylko administrator).
// Nowego klienta można zapisać bez urządzenia: dzwoni, umawiasz go, a model spisujesz dopiero na miejscu.
const isNumber = (value) => /^[+\d][\d\s-]*$/.test(value);
const isPhone = (value) => isNumber(value) && value.replace(/\D/g, '').length >= 7;

function friendlyError(error) {
  const message = String(error?.message || error || '');
  if (/failed to fetch|networkerror|load failed/i.test(message)) return 'Brak połączenia z serwerem. Dane zostają w formularzu — sprawdź internet i zapisz ponownie.';
  if (/permission denied|row-level security/i.test(message)) return 'Baza nie pozwoliła na zapis. Zaloguj się ponownie i spróbuj jeszcze raz.';
  return message || 'Nie udało się zapisać.';
}

export default function ServiceClientDeviceForm({ supabase, client = null, query = '', forProtocol = false, backLabel, onBack, onOpenClient, onSaved }) {
  const typed = String(query || '').trim();
  const [target, setTarget] = useState(client); // klient zapisany albo wybrany z bazy; null = nowy
  const [form, setForm] = useState({ name: isNumber(typed) ? '' : typed, phone: isPhone(typed) ? typed : '', street: '', city: '', email: '' });
  const [device, setDevice] = useState({ model: '', serial: '', installationDate: '' });
  const [smsYears, setSmsYears] = useState(0); // 15.56: domyślnie bez SMS-ów — decyduje administrator
  const [deviceId] = useState(() => crypto.randomUUID());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [existing, setExisting] = useState(null); // { client, kind } — wpis, który już jest w bazie
  const [info, setInfo] = useState('');
  const setField = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const setDeviceField = (field) => (event) => setDevice((current) => ({ ...current, [field]: event.target.value }));
  const withDevice = Boolean(target) || hasDeviceData(device);

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    setExisting(null); setInfo('');
    const problem = (target ? '' : validateServiceClient(form)) || (withDevice ? validateServiceDevice(device, todayKey()) : '');
    if (problem) { setError(problem); return; }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { setError('Brak internetu. Dane zostają w formularzu — zapisz je po odzyskaniu połączenia.'); return; }
    setSaving(true); setError('');
    let saved = target;
    try {
      if (withDevice) await assertSerialIsFree({ supabase, serial: device.serial });
      if (!saved) { saved = await addServiceClient({ supabase, client: form }); setTarget(saved); }
      const savedDevice = withDevice ? await addServiceDevice({ supabase, contractorId: saved.id, deviceId, device, today: todayKey() }) : null;
      // Urządzenie jest już zapisane: nieudane włączenie SMS-ów nie cofa go, tylko mówimy, gdzie to poprawić.
      const smsNote = savedDevice && smsYears ? await saveDeviceSmsPlan({ supabase, deviceId, years: smsYears, lastService: todayKey() })
        .then(() => '', (err) => `SMS-y nie zostały włączone (${friendlyError(err)}) Włącz je przy urządzeniu na karcie klienta.`) : '';
      await onSaved({ client: saved, device: savedDevice, isNew: !target, smsNote });
    } catch (err) {
      setError(friendlyError(err));
      if (err instanceof AlreadyInDatabaseError && err.client) setExisting({ client: err.client, kind: err.kind });
      else if (saved && !target) setInfo(`Klient ${saved.name} jest już zapisany. Brakuje tylko urządzenia.`);
    } finally { setSaving(false); }
  }
  function useExisting() {
    const { client: found, kind } = existing;
    if (kind === 'serial' || !hasDeviceData(device)) { onOpenClient(found); return; }
    setTarget(found); setExisting(null); setError('');
    setInfo('Wybrano klienta z bazy. Sprawdź urządzenie i zapisz.');
  }

  return <>
    <button type="button" className="btn" disabled={saving} onClick={onBack}>{backLabel}</button>
    <form className="card serviceAdminCard serviceAddForm" onSubmit={save} noValidate data-testid="service-add-form">
      <h3>{target ? 'Dodaj urządzenie' : 'Nowy klient'}</h3>
      {target ? <div><strong>{target.name}</strong>
        <span className="serviceAdminMuted">{[target.street, target.city].filter(Boolean).join(', ') || 'Brak adresu'}{target.phone ? ` · tel. ${target.phone}` : ''}</span></div> : <>
        <label>Imię i nazwisko albo firma <input className="input" value={form.name} disabled={saving} autoComplete="off" onChange={setField('name')}/></label>
        <label>Telefon <input className="input" type="tel" inputMode="tel" value={form.phone} disabled={saving} autoComplete="off" onChange={(event) => setForm((current) => ({ ...current, phone: cleanPhoneInput(event.target.value) }))}/></label>
        <label>Ulica i numer <input className="input" value={form.street} disabled={saving} autoComplete="off" onChange={setField('street')}/></label>
        <label>Miejscowość <input className="input" value={form.city} disabled={saving} autoComplete="off" onChange={setField('city')}/></label>
        <label>E-mail (jeśli chce protokół e-mailem) <input className="input" type="email" inputMode="email" autoCapitalize="none" value={form.email} disabled={saving} autoComplete="off" onChange={setField('email')}/></label>
        <div className="serviceAdminSectionTitle">Urządzenie</div>
        <p className="serviceAdminMuted">Nie znasz modelu? Zostaw puste i dopisz urządzenie na miejscu, z tabliczki.</p>
      </>}
      {forProtocol && target ? <p className="serviceAdminMuted">Protokół dotyczy konkretnego urządzenia. Wpisz je, a zaraz potem wypełnisz protokół.</p> : null}
      <label>Marka i model <input className="input" value={device.model} disabled={saving} autoComplete="off" onChange={setDeviceField('model')}/></label>
      <label>Numer seryjny (jeśli jest) <input className="input" value={device.serial} disabled={saving} autoComplete="off" autoCapitalize="characters" onChange={setDeviceField('serial')}/></label>
      <label>Data montażu (jeśli znasz)
        <span className="serviceAdminPickerSurface">
          <span className="serviceAdminPickerValue" aria-hidden="true">{device.installationDate ? formatServiceDate(device.installationDate) : 'Nie podano'}</span>
          <input type="date" className="serviceAdminNativePicker" aria-label="Data montażu" value={device.installationDate} max={todayKey()} disabled={saving}
            onClick={openNativePickerOnDesktop} onChange={setDeviceField('installationDate')}/>
        </span>
      </label>
      {withDevice ? <div className="serviceAddSms">
        <strong>Czy klient chce SMS-y z przypomnieniem?</strong>
        <SmsYearsChoice years={smsYears} disabled={saving} onChange={setSmsYears}/>
        <p className="serviceAdminMuted">{smsYears ? `${smsPlanText(todayKey(), smsYears)} Datę zmienisz na karcie klienta.` : 'Bez wyboru klient nie dostanie żadnych SMS-ów.'}</p>
      </div> : null}
      {info ? <div className="serviceAdminNotice" role="status">{info}</div> : null}
      {error ? <div className="errorBox" role="alert">{error}</div> : null}
      {existing ? <button type="button" className="btn serviceAdminWide serviceAddExisting" disabled={saving} onClick={useExisting}>
        {existing.kind === 'client' && hasDeviceData(device) ? 'Dodaj urządzenie temu klientowi' : `Otwórz klienta: ${existing.client.name}`}
      </button> : null}
      <button type="submit" className="btn primary serviceAdminWide" disabled={saving}>
        {saving ? 'Zapisuję…' : target ? (forProtocol ? 'Zapisz i wypełnij protokół' : 'Zapisz urządzenie') : withDevice ? 'Zapisz klienta i urządzenie' : 'Zapisz klienta'}
      </button>
    </form>
  </>;
}

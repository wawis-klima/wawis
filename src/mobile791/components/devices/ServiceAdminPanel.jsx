import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  loadServiceCustomerDevices,
  loadServiceStaff, loadAdminServiceVisits, createAdminServiceVisit,
  updateAdminServiceAssignment, resolveServiceAssignment, formatServiceDate,
  trashAdminServiceVisit, restoreAdminServiceVisit, purgeAdminServiceVisit,
  serviceVisitStatusLabel, buildServiceDeviceHistory, loadServiceVisitHistory,
  updateAdminServiceVisitDetails, completedServiceVisits, completedServiceVisitSummary,
} from '../../modules/service-visits.js';
import { openNativePickerOnDesktop } from '../../modules/native-picker.js';
import './ServiceAdminPanel.css';
import SmsFollowupsPanel, { CustomerFollowup } from './SmsFollowupsPanel.jsx';
import './SmsFollowupsPanel.css';
import { loadSmsFollowups, saveSmsFollowup } from '../../modules/sms-followups.js';
import ServiceExecutionPanel from './ServiceExecutionPanel.jsx';
import ServiceClientDeviceForm from './ServiceClientDeviceForm.jsx';
import DeviceSmsPlan from './DeviceSmsPlan.jsx';
import { isExternalDevice } from '../../modules/device-sms-plan.js';
import { refreshServicePushContext } from '../../modules/service-visit-push-health.js';
import QrStickerScanner from '../qr/QrStickerScanner.jsx';
import '../qr/QrStickerScanner.css';
import {
  assignQrStickerToDevice, describeQrAssignFailure, describeQrDevice, formatQrStickerCode,
  loadDeviceQrStickers, lookupQrSticker, unassignQrSticker,
} from '../../../modules/qr-stickers.js';

const TODAY = () => {
  const now = new Date();
  // Data według lokalnego zegara telefonu, bez przesunięcia przez UTC.
  const y = now.getFullYear(), m = String(now.getMonth()+1).padStart(2,'0'), d = String(now.getDate()).padStart(2,'0');
  return `${y}-${m}-${d}`;
};
function friendlyError(error) {
  const message = String(error?.message || error || 'Nie udało się pobrać danych.');
  return /service_visit_admin_search|service_visits|service_visit_admin_create|schema cache|PGRST205/i.test(message)
    ? 'Nowy moduł serwisowy nie jest jeszcze dostępny w bazie. Nie dokonano żadnego zapisu.'
    : message;
}
function CustomerAddress({ client }) {
  const address = [client?.street, client?.city].filter(Boolean).join(', ');
  // 14.22 (uwaga właściciela): telefon klienta przy nazwie — przegląd umawia się telefonicznie.
  const phone = String(client?.phone || '').trim();
  const digits = phone.replace(/[^0-9+]/g, '');
  return <span className="serviceAdminMuted">{address || 'Brak adresu'}
    {phone ? <> · tel. <a className="serviceAdminPhone" href={`tel:${digits}`}>{phone}</a></> : null}
  </span>;
}
function DeviceItem({ device, history = null, children }) {
  return <div className="serviceAdminDevice">
    <div className="serviceAdminDeviceInfo"><strong>{device.model || device.model_snapshot || 'Klimatyzator'}</strong>
      <small>Nr seryjny: {device.serial_number || device.serial_snapshot || 'Brak numeru'}</small>
      {device.installation_date || device.installation_date_snapshot
        ? <small>Montaż: {formatServiceDate(device.installation_date || device.installation_date_snapshot)}</small>
        : null}
      {history}
    </div>{children}
  </div>;
}

function DeviceHistory({ entries }) {
  if (!entries.length) return <small className="serviceAdminMuted">Historia przeglądów: brak wizyt dla tego urządzenia.</small>;
  return <>
    <small className="serviceAdminMuted" aria-label="Historia przeglądów urządzenia"><strong>Historia przeglądów ({entries.length})</strong></small>
    {entries.map(e => <small className="serviceAdminMuted" key={e.visitId}>
      {e.dateLabel}{' · '}{e.resultLabel || e.statusLabel}{e.performedBy ? ' · '+e.performedBy : ''}
    </small>)}
  </>;
}

function ServiceDateTimeFields({ date, time, onDateChange, onTimeChange, disabled = false }) {
  // Native Safari controls stay tappable; only their clipped internal rendering is invisible.
  // The visible text is sized and centered independently from iOS system date/time widgets.
  return <div className="serviceAdminTwoFields serviceAdminDateTimeFields">
    <label>Data
      <span className="serviceAdminPickerSurface">
        <span className="serviceAdminPickerValue" aria-hidden="true">{formatServiceDate(date)}</span>
        <input type="date" className="serviceAdminNativePicker" aria-label="Data"
          value={date} required disabled={disabled} onClick={openNativePickerOnDesktop} onChange={e=>onDateChange(e.target.value)}/>
      </span>
    </label>
    <label>Godzina
      <span className="serviceAdminPickerSurface">
        <span className="serviceAdminPickerValue" aria-hidden="true">{time || '—:—'}</span>
        <input type="time" className="serviceAdminNativePicker" aria-label="Godzina"
          value={time} disabled={disabled} onClick={openNativePickerOnDesktop} onChange={e=>onTimeChange(e.target.value)}/>
      </span>
    </label>
  </div>;
}

// 15.51: żądanie otwarcia klienta (skan naklejki, zgłoszenie) wykonujemy raz. Aplikacja pamięta ostatnie żądanie, więc
// bez tego ponowne wejście w „Serwisy” otwierałoby znów tamtego klienta zamiast listy.
let handledCustomerRequest = null;

export default function ServiceAdminPanel({ supabase, isAdmin, userId, openCustomerRequest = null, onOpenJob = null, onRequestPlanned = null, allowQrOverride = false }) {
  // 15.51: „Serwisy” zaczynają się od list (kto czeka na telefon); wybrana lista i wpisana fraza zostają po powrocie z klienta.
  const [screen,setScreen] = useState('followups');
  const [followupList,setFollowupList] = useState('nieumowione');
  const [followupsKey,setFollowupsKey] = useState(0);
  // 15.53: skąd otwarto protokół („Wystaw protokół” z listy albo z karty klienta) — tam wraca „Wróć”.
  const [protocolFrom,setProtocolFrom] = useState('');
  // 15.55: dodawanie klienta i urządzenia, którego firma nie montowała. from: 'list' | 'customer' | 'protocol'.
  const [addForm,setAddForm] = useState({client:null,query:'',from:'list'});
  const [search,setSearch] = useState('');
  const [customer,setCustomer] = useState(null);
  const [customerDevices,setCustomerDevices] = useState([]);
  const [visits,setVisits] = useState([]);
  const [staff,setStaff] = useState([]);
  const [currentVisit,setCurrentVisit] = useState(null);
  const [selectedIds,setSelectedIds] = useState([]);
  const [createOperationId,setCreateOperationId] = useState(()=>crypto.randomUUID());
  const [date,setDate] = useState(TODAY);
  const [time,setTime] = useState('');
  const [notes,setNotes] = useState('');
  const [selectedTechnicians,setSelectedTechnicians] = useState([]);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const [error,setError] = useState('');
  const [visitHistory,setVisitHistory] = useState(null);
  const [returnScreen,setReturnScreen] = useState('visits');
  // 14.08: naklejki QR urządzeń klienta.
  const [deviceStickers,setDeviceStickers] = useState({});
  const [qrScan,setQrScan] = useState(null); // { mode: 'find' } | { mode: 'assign', device }
  // 14.21: przegląd planowany ze zgłoszenia klienta (naklejka QR) — po zapisie zgłoszenie jest oznaczane jako załatwione.
  const planRequestIdRef = useRef('');

  const staffName = useCallback(id => staff.find(p => p.id === id)?.full_name || (id ? 'Pracownik' : 'Bez przydziału'),[staff]);
  useEffect(() => {
    if (!isAdmin || !supabase) return;
    let active = true;
    loadServiceStaff({supabase}).then(rows => { if(active) setStaff(rows); })
      .catch(() => { if(active) setStaff([]); });
    return () => { active = false; };
  },[isAdmin,supabase,userId]);

  const loadVisits = useCallback(async contractorId => {
    const rows=await loadAdminServiceVisits({supabase,contractorId});
    setVisits(rows);
    return rows;
  },[supabase]);

  async function openCustomer(group) {
    setBusy(true);setError('');setMessage('');
    try {
      const [devices,history] = await Promise.all([
        loadServiceCustomerDevices({supabase,contractorId:group.id}),
        loadAdminServiceVisits({supabase,contractorId:group.id}),
      ]);
      setCustomer(group);setCustomerDevices(devices);setVisits(history);setScreen('customer');
      refreshDeviceStickers(devices);
      return devices;
    } catch(err) { setError(friendlyError(err)); return null; }
    finally {setBusy(false);}
  }
  async function refreshDeviceStickers(devices = customerDevices) {
    setDeviceStickers({});
    try { setDeviceStickers(await loadDeviceQrStickers({ supabase, deviceIds: devices.map(d => d.id) })); }
    catch (_err) { /* przed migracją naklejek: sekcja bez kodów, reszta działa */ }
  }
  useEffect(() => {
    if (!openCustomerRequest?.id || !isAdmin || handledCustomerRequest === openCustomerRequest.nonce) return;
    handledCustomerRequest = openCustomerRequest.nonce;
    setScreen('followups');
    const plan = openCustomerRequest.plan || null;
    openCustomer(openCustomerRequest).then((devices) => {
      if (!plan || !Array.isArray(devices)) return;
      const known = new Set(devices.map(d => d.id));
      startPlan({ deviceIds: (plan.deviceIds || []).filter(id => known.has(id)), notes: plan.notes || '', requestId: plan.requestId || '' });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openCustomerRequest?.nonce]);
  async function handleScannedSticker(code) {
    if (qrScan?.mode === 'assign') {
      const device = qrScan.device;
      let result = await assignQrStickerToDevice({ supabase, code, deviceId: device.id });
      if (!result?.ok && result?.can_replace) {
        const question = result.reason === 'device_has_sticker'
          ? `To urządzenie ma naklejkę ${formatQrStickerCode(result.existing_code)}.\n\nZastąpić ją naklejką ${formatQrStickerCode(code)}? Stara naklejka zostanie zwolniona.`
          : `Naklejka ${formatQrStickerCode(code)} jest przypisana do: ${describeQrDevice(result.device || {})}.\n\nPrzepisać ją do tego urządzenia?`;
        if (!window.confirm(question)) throw new Error('Anulowano — nic nie zmieniono.');
        result = await assignQrStickerToDevice({ supabase, code, deviceId: device.id, replace: true });
      }
      if (!result?.ok) throw new Error(describeQrAssignFailure(result));
      setQrScan(null);
      if (screen === 'followups') setFollowupsKey(key => key + 1);
      else await refreshDeviceStickers();
      setMessage(result.already ? `Naklejka ${formatQrStickerCode(code)} była już przypisana do tego urządzenia.` : `Przypisano naklejkę ${formatQrStickerCode(code)} do urządzenia ${device.model || ''}.`.replace(' .','.'));
      return;
    }
    const result = await lookupQrSticker({ supabase, code });
    if (result?.status === 'assigned') {
      const device = result.device || {};
      if (device.contractor_id) {
        setQrScan(null);
        await openCustomer({ id: device.contractor_id, name: device.contractor_name || device.client || 'Klient',
          phone: device.contractor_phone || '', city: device.city || '', street: device.street || '' });
        setMessage(`Naklejka ${formatQrStickerCode(code)}: ${describeQrDevice(device)}.`);
        return;
      }
      if (device.job_id && onOpenJob?.(device.job_id) !== false) { setQrScan(null); return; }
      throw new Error(`Naklejka ${formatQrStickerCode(code)} należy do: ${describeQrDevice(device)}, ale urządzenie nie ma przypisanego klienta.`);
    }
    if (result?.status === 'free') throw new Error(`Naklejka ${formatQrStickerCode(code)} jest wolna. Wyszukaj klienta, a potem przy urządzeniu wybierz „Przypisz naklejkę QR”.`);
    throw new Error('To nie jest naklejka WAWIS.');
  }
  async function releaseSticker(code) {
    if (!code || busy || !window.confirm(`Zwolnić naklejkę ${formatQrStickerCode(code)}? Będzie można przypisać ją do innego urządzenia.`)) return;
    setBusy(true);setError('');setMessage('');
    try {
      const result = await unassignQrSticker({ supabase, code });
      if (!result?.ok) throw new Error(describeQrAssignFailure(result));
      await refreshDeviceStickers();
      setMessage(`Naklejka ${formatQrStickerCode(code)} zwolniona.`);
    } catch (err) { setError(friendlyError(err)); }
    finally { setBusy(false); }
  }
  // 15.51: karta z listy „Po SMS”, gdy klient ma już umówiony przegląd z protokołem.
  async function openFollowupVisit(row) {
    setBusy(true);setError('');setMessage('');
    try {
      const rows=await loadVisits(row.contractor_id);
      const visit=rows.find(v=>v.id===row.visit_id);
      if(!visit) throw new Error('Nie znaleziono tego przeglądu. Odśwież listę.');
      openVisit(visit);
    } catch(err) {setError(friendlyError(err));}
    finally {setBusy(false);}
  }
  // 15.53: przegląd z protokołem trafia na te same listy co oznaczenia ręczne („Umówione”, „Zakończone”), także gdy
  // klient nie dostał SMS-a. Wizyta i protokół są już zapisane — nieudane oznaczenie ich nie cofa ani nie blokuje.
  async function syncFollowup(contractorId, next) {
    try { await saveSmsFollowup({supabase,contractorId,...next}); } catch (_err) { /* lista pokaże stan po odświeżeniu */ }
  }
  // Protokół klienta bez oznaczenia = „Umówiony” na dziś: klient jest na liście od razu, a po podpisaniu przechodzi do
  // „Zakończone” z protokołem (baza porównuje dzień przeglądu z dniem oznaczenia).
  async function ensureBooked(contractorId) {
    try {
      const row=(await loadSmsFollowups({supabase})).find(r=>r.contractor_id===contractorId);
      if (!row?.followup_status) await syncFollowup(contractorId,{status:'umowiony',date:TODAY()});
    } catch (_err) { /* jw. */ }
  }
  async function releaseBooking(contractorId) {
    try {
      const row=(await loadSmsFollowups({supabase})).find(r=>r.contractor_id===contractorId);
      if (row?.followup_status==='umowiony' && !row.visit_id) await syncFollowup(contractorId,{status:'otwarty'});
    } catch (_err) { /* jw. */ }
  }
  // 15.53: „Wystaw protokół” bez planowania wizyty. Zaczęty lub umówiony protokół otwieramy dalej, nie tworzymy drugiego.
  async function startProtocol(client, from) {
    if (busy) return;
    setBusy(true);setError('');setMessage('');
    try {
      const [devices,history]=await Promise.all([
        loadServiceCustomerDevices({supabase,contractorId:client.id}),
        loadAdminServiceVisits({supabase,contractorId:client.id}),
      ]);
      setCustomer(client);setCustomerDevices(devices);setVisits(history);setProtocolFrom(from);
      const open=history.filter(v=>v.status!=='wykonany'&&v.status!=='odwolany')
        .sort((a,b)=>String(a.scheduled_date).localeCompare(String(b.scheduled_date)))[0];
      if (open) { setCurrentVisit(open);setScreen('execution');return; }
      // 15.55: klient bez urządzenia — najpierw krótki formularz urządzenia, potem od razu protokół.
      if (!devices.length) { openAddForm({client,from:'protocol'});return; }
      refreshDeviceStickers(devices);
      setSelectedIds(devices.map(d=>d.id));setCreateOperationId(crypto.randomUUID());setScreen('protocol');
    } catch(err) {setError(friendlyError(err));}
    finally {setBusy(false);}
  }
  function openAddForm({client=null,query='',from}) {
    setError('');setMessage('');setAddForm({client,query,from});setScreen('add');
  }
  function closeAddForm() {
    setError('');setMessage('');
    setScreen(addForm.from==='customer'||(addForm.from==='protocol'&&protocolFrom==='customer')?'customer':'followups');
    if (addForm.from==='protocol') setProtocolFrom('');
  }
  async function finishAddForm({client,device,isNew,smsNote=''}) {
    if (addForm.from==='protocol' && device) { await startProtocol(client,protocolFrom||'followups');if(smsNote)setMessage(smsNote);return; }
    await openCustomer(client);
    const added=device?[`Dodano urządzenie: ${device.model}.`,smsNote].filter(Boolean).join(' '):'';
    setMessage(isNew?`Klient zapisany. ${added||'Urządzenie dopiszesz przyciskiem „Dodaj urządzenie”.'}`:added);
  }
  async function createProtocol() {
    if (busy) return;
    if (!selectedIds.length) {setError('Zaznacz urządzenie, które było serwisowane.');return;}
    if (typeof navigator !== 'undefined' && navigator.onLine===false) {setError('Brak internetu. Protokół wystawisz po odzyskaniu połączenia.');return;}
    setBusy(true);setError('');
    try {
      const visitId=await createAdminServiceVisit({supabase,contractorId:customer.id,deviceIds:selectedIds,date:TODAY(),time:null,notes:'',technicianId:null,operationId:createOperationId});
      await ensureBooked(customer.id);
      const visit=(await loadVisits(customer.id)).find(v=>v.id===visitId);
      if (!visit) throw new Error('Protokół utworzony, ale nie udało się go otworzyć. Naciśnij „Wypełnij protokół” jeszcze raz — otworzy się ten sam.');
      setCurrentVisit(visit);setScreen('execution');
    } catch(err) {setError(friendlyError(err));}
    finally {setBusy(false);}
  }
  async function openDoneProtocol(client) {
    setBusy(true);setError('');setMessage('');
    try {
      const visit=completedServiceVisits(await loadVisits(client.id))[0];
      if (!visit) throw new Error('Nie znaleziono protokołu. Odśwież listę.');
      setCustomer(client);setProtocolFrom('followups');setCurrentVisit(visit);setScreen('execution');
    } catch(err) {setError(friendlyError(err));}
    finally {setBusy(false);}
  }
  async function showVisits() {
    setBusy(true);setError('');setMessage('');
    try { await loadVisits(null);setScreen('visits'); }
    catch(err) {setError(friendlyError(err));}
    finally {setBusy(false);}
  }
  async function showDone() {
    setBusy(true);setError('');setMessage('');
    try { await loadVisits(null);setScreen('done'); }
    catch(err) {setError(friendlyError(err));}
    finally {setBusy(false);}
  }
  async function showTrash() {
    setBusy(true);setError('');setMessage('');
    try {
      const rows=await loadAdminServiceVisits({supabase,trashed:true});
      setVisits(rows);
      setScreen('trash');
    }catch(err){setError(friendlyError(err));}
    finally{setBusy(false);}
  }
  async function trashVisit() {
    if(!currentVisit || busy || currentVisit.deleted_at)return;
    const label=currentVisit.client?.company_name||customer?.name||'klienta';
    if(!window.confirm('Przenieść przegląd klienta '+label+' do kosza?\n\nWizyta zniknie z list. Podpisany PDF i zdjęcia zostaną zachowane i można będzie przywrócić wizytę.'))return;
    setBusy(true);setError('');setMessage('');
    try {
      await trashAdminServiceVisit({supabase,visitId:currentVisit.id});
      await releaseBooking(currentVisit.contractor_id);
      setCurrentVisit(null);
      await loadVisits(null);
      setScreen('visits');
      setMessage('Przegląd przeniesiony do kosza. Możesz go przywrócić.');
    }catch(err){setError(friendlyError(err));}
    finally{setBusy(false);}
  }
  async function restoreVisit() {
    if(!currentVisit?.deleted_at || busy)return;
    setBusy(true);setError('');setMessage('');
    try {
      await restoreAdminServiceVisit({supabase,visitId:currentVisit.id});
      setCurrentVisit(null);
      await loadVisits(null);
      setScreen('visits');
      setMessage('Przegląd przywrócony z kosza.');
    }catch(err){setError(friendlyError(err));}
    finally{setBusy(false);}
  }
  async function purgeVisit() {
    if(!currentVisit?.deleted_at || busy)return;
    const client=currentVisit.client?.company_name||currentVisit.client?.contact_person||'Klient';
    const dateLabel=formatServiceDate(currentVisit.scheduled_date);
    if(!window.confirm('Czy na pewno chcesz trwale usunąć ten serwis?\n\n'+client+' — '+dateLabel+'\n\nZostaną usunięte dane wizyty, zdjęcia, podpis i PDF. Tej operacji nie można cofnąć.'))return;
    setBusy(true);setError('');setMessage('');
    try{
      await purgeAdminServiceVisit({supabase,visitId:currentVisit.id});
      setCurrentVisit(null);
      const rows=await loadAdminServiceVisits({supabase,trashed:true});
      setVisits(rows);setScreen('trash');
      setMessage('Serwis wraz ze zdjęciami, podpisem i PDF został trwale usunięty.');
    }catch(err){setError(friendlyError(err));}
    finally{setBusy(false);}
  }
  function startPlan(prefill = null) {
    // Wywołanie z przycisku przekazuje zdarzenie kliknięcia — prefill tylko z obiektu planu zgłoszenia.
    const fromRequest = prefill && Array.isArray(prefill.deviceIds) ? prefill : null;
    planRequestIdRef.current = fromRequest?.requestId || '';
    setSelectedIds(fromRequest ? fromRequest.deviceIds : []);setCreateOperationId(crypto.randomUUID());setDate(TODAY());setTime('');setNotes(fromRequest ? fromRequest.notes : '');
    setSelectedTechnicians([]);setError('');setMessage(fromRequest ? 'Zgłoszenie klienta: urządzenie i uwagi wpisane. Ustal termin i zapisz przegląd.' : '');setScreen('plan');
  }
  function toggleId(id) {
    setSelectedIds(current => current.includes(id)?current.filter(x=>x!==id):[...current,id]);
  }
  async function savePlan(event) {
    event.preventDefault();
    if (selectedIds.length<1) {setError('Wybierz urządzenia objęte umówionym przeglądem.');return;}
    if (!date) {setError('Podaj termin umówiony z klientem.');return;}
    if (typeof navigator !== 'undefined' && navigator.onLine===false) {setError('Brak internetu. Zaplanuj przegląd po przywróceniu połączenia.');return;}
    setBusy(true);setError('');
    try {
      const localPushReady=!selectedTechnicians.includes(userId) || await refreshServicePushContext({supabase,userId});
      const assignment=resolveServiceAssignment({staff,selectedIds:selectedTechnicians});
      const visitId=await createAdminServiceVisit({supabase,contractorId:customer.id,deviceIds:selectedIds,date,time,notes,technicianId:assignment.createTechnicianId,operationId:createOperationId});
      // RPC przy tworzeniu przyjmuje tylko Pracowników. Administrator (Piotr Wasik) jest
      // przypisywany po utworzeniu przez dozwolony zapis administratora (RLS), bez migracji.
      if (assignment.needsAssignmentUpdate) {
        try { await updateAdminServiceAssignment({supabase,visitId,technicianId:assignment.primaryId,additionalTechnicianIds:assignment.additionalIds}); }
        catch(err) { setMessage('Zlecenie zapisane, ale nie udało się zapisać przydziału pracowników: '+friendlyError(err)); }
      }
      const requestId=planRequestIdRef.current;
      planRequestIdRef.current='';
      if (requestId && typeof onRequestPlanned === 'function') {
        try { await onRequestPlanned(requestId, visitId); }
        catch(err) { setMessage('Przegląd zapisany, ale nie udało się oznaczyć zgłoszenia jako załatwionego: '+friendlyError(err)); }
      }
      await syncFollowup(customer.id,{status:'umowiony',date});
      const rows=await loadVisits(customer.id);
      const newVisit=rows.find(v=>v.id===visitId);
      if(newVisit) {setCurrentVisit(newVisit);setScreen('detail');}
      else setScreen('customer');
      setMessage(current => current || (localPushReady ? 'Przegląd został umówiony i zapisany w systemie.' : 'Przegląd zapisany. Uwaga: ten iPhone nie potwierdził gotowości PUSH — sprawdź powiadomienia.'));
    } catch(err) {setError(friendlyError(err));}
    finally {setBusy(false);}
  }
  function openVisit(visit) {
    // 14.04: „Wróć” prowadzi do listy, z której otwarto wizytę.
    if (['followups','visits','done','customer','trash'].includes(screen)) setReturnScreen(screen);
    setCurrentVisit(visit);
    setSelectedTechnicians([...new Set([visit.primary_technician_id,...(visit.additional_technician_ids || [])].filter(Boolean))]);
    setDate(visit.scheduled_date || TODAY());setTime(visit.scheduled_time?.slice(0,5) || '');
    setNotes(visit.notes || '');setError('');setMessage('');setScreen('detail');
    refreshVisitHistory(visit.id);
  }
  async function refreshVisitHistory(visitId) {
    setVisitHistory(null);
    try { setVisitHistory({ visitId, ...(await loadServiceVisitHistory({ supabase, visitId, nameOf: id => staff.find(p => p.id === id)?.full_name })) }); }
    catch (_err) { setVisitHistory({ visitId, entries: [], failed: ['historia'] }); }
  }
  async function saveAssignment(event) {
    event.preventDefault();
    if(!currentVisit || currentVisit.deleted_at)return;
    setBusy(true);setError('');setMessage('');
    try {
      // Przydział, nowy termin i notatki są niezależne od harmonogramu SMS.
      // 13.99: jeden zapis — termin i obsada zmieniają się razem albo wcale.
      if (selectedTechnicians.includes(userId)) await refreshServicePushContext({supabase,userId});
      await updateAdminServiceVisitDetails({supabase,visitId:currentVisit.id,date,time,notes,technicianIds:selectedTechnicians});
      const rows=await loadVisits(currentVisit.contractor_id);
      setCurrentVisit(rows.find(v=>v.id===currentVisit.id) || currentVisit);
      setMessage('Zmiany terminu i przydziału zapisano.');
      refreshVisitHistory(currentVisit.id);
    } catch(err){setError(friendlyError(err));}
    finally{setBusy(false);}
  }
  async function cancelVisit() {
    if (!currentVisit || currentVisit.deleted_at || !window.confirm('Odwołać tę umówioną wizytę? Historia zlecenia pozostanie zapisana.')) return;
    setBusy(true);setError('');
    try {
      const {data,error:writeError}=await supabase.rpc('service_visit_admin_cancel',{p_visit_id:currentVisit.id});
      if(writeError || data!==true) throw writeError || new Error('Nie potwierdzono odwołania.');
      const rows=await loadVisits(currentVisit.contractor_id);
      setCurrentVisit(rows.find(v=>v.id===currentVisit.id) || {...currentVisit,status:'odwolany'});
      await releaseBooking(currentVisit.contractor_id);
      setMessage('Wizyta została odwołana.');
      refreshVisitHistory(currentVisit.id);
    } catch(err){setError(friendlyError(err));}
    finally {setBusy(false);}
  }
  const countSelected=selectedIds.length;
  const planned=useMemo(()=>visits.filter(v=>v.status!=='wykonany'&&v.status!=='odwolany').sort((a,b)=>String(a.scheduled_date).localeCompare(String(b.scheduled_date))),[visits]);
  const completed=useMemo(()=>completedServiceVisits(visits),[visits]);

  if (!isAdmin) return null;
  if (screen==='execution' && currentVisit) return <ServiceExecutionPanel
    supabase={supabase} userId={userId} visitId={currentVisit.id} isAdmin={isAdmin} allowQrOverride={allowQrOverride}
    staffNames={[staffName(currentVisit.primary_technician_id),...(currentVisit.additional_technician_ids||[]).map(staffName)].filter(s=>s && s!=='Bez przydziału')}
    backLabel={protocolFrom==='followups'?'← Wróć do listy':protocolFrom==='customer'?'← Wróć do klienta':'← Wróć do wizyty'}
    onBack={()=>{
      setMessage('');
      if (protocolFrom==='customer' && customer) openCustomer(customer);
      else setScreen(protocolFrom || 'detail');
      setProtocolFrom('');
    }}
    onFinalized={async (finished)=>{
      const rows=await loadVisits(currentVisit.contractor_id);
      setCurrentVisit(rows.find(v=>v.id===finished.id)||currentVisit);
    }}/>
  ;
  return <section className="serviceAdminPage" aria-label="Serwisy — administrator">
    <header className="serviceAdminHeader">
      <h2>Serwisy</h2>
      <p>Umawianie przeglądów, protokoły i naklejki QR.</p>
    </header>
    <nav className="serviceAdminNav" aria-label="Widoki serwisu">
      <button type="button" className={screen==='followups'?'btn primary':'btn'} onClick={()=>{setScreen('followups');setSearch('');setError('');setMessage('');}}>Klienci</button>
      <button type="button" className={screen==='visits'?'btn primary':'btn'} disabled={busy} onClick={showVisits}>Zaplanowane</button>
      <button type="button" className={screen==='done'?'btn primary':'btn'} disabled={busy} onClick={showDone}>Wykonane</button>
      <button type="button" className={screen==='trash'?'btn primary':'btn'} disabled={busy} onClick={showTrash}>Kosz</button>
    </nav>
    {error ? <div className="errorBox" role="alert">{error}</div> : null}
    {message ? <div className="serviceAdminNotice" role="status">{message}</div> : null}
    {screen==='followups' ? <SmsFollowupsPanel supabase={supabase} list={followupList} onListChange={setFollowupList} refreshKey={followupsKey} disabled={busy}
      query={search} onQueryChange={setSearch} onScan={()=>{setError('');setMessage('');setQrScan({mode:'find'});}}
      onOpenCustomer={openCustomer} onOpenVisit={openFollowupVisit}
      onStartProtocol={client=>startProtocol(client,'followups')} onOpenProtocol={openDoneProtocol}
      onAddDevice={client=>openAddForm({client,from:'list'})} onAddClient={query=>openAddForm({query,from:'list'})}
      onAssignSticker={device=>{setError('');setMessage('');setQrScan({mode:'assign',device:{...device,currentCode:''}});}}/> : null}
    {screen==='add' ? <ServiceClientDeviceForm key={addForm.client?.id||'nowy'} supabase={supabase} client={addForm.client} query={addForm.query}
      forProtocol={addForm.from==='protocol'} backLabel={addForm.from==='list'&&search.trim()?'← Wróć do wyników':addForm.from==='list'||protocolFrom==='followups'?'← Wróć do listy':'← Wróć do klienta'}
      onBack={closeAddForm} onOpenClient={openCustomer} onSaved={finishAddForm}/> : null}
    {screen==='customer' && customer ? <>
      <button type="button" className="btn" onClick={()=>{setScreen('followups');setError('');setMessage('');}}>{search.trim()?'← Wróć do wyników':'← Wróć do listy'}</button>
      <div className="card serviceAdminCard">
        <h3>{customer.name}</h3><CustomerAddress client={customer}/>
        {customer.phone ? <a href={`tel:${customer.phone.replace(/[^\d+]/g,'')}`}>{customer.phone}</a> : null}
        <CustomerFollowup key={customer.id} supabase={supabase} client={customer} disabled={busy}
          onStartProtocol={()=>startProtocol(customer,'customer')}
          onShowList={list=>{setFollowupList(list);setSearch('');setScreen('followups');setError('');setMessage('');}}/>
        <div className="serviceAdminSectionTitle">Urządzenia klienta ({customerDevices.length})</div>
        <div className="serviceAdminStack">{customerDevices.map(d=><DeviceItem key={d.id} device={d}
          history={<>
            <DeviceHistory entries={buildServiceDeviceHistory({visits,deviceId:d.id,nameOf:id=>staff.find(p=>p.id===id)?.full_name})}/>
            <div className={`qrStickerRow${deviceStickers[d.id]?' assigned':''}`} data-testid="service-device-qr-sticker">
              <div className="qrStickerLabel">
                <strong>Naklejka QR: {deviceStickers[d.id] ? formatQrStickerCode(deviceStickers[d.id]) : 'brak'}</strong>
              </div>
              <span>
                <button type="button" className={deviceStickers[d.id]?'btn':'btn primary'} disabled={busy}
                  onClick={()=>{setError('');setMessage('');setQrScan({mode:'assign',device:{...d,currentCode:deviceStickers[d.id]||''}});}}>
                  {deviceStickers[d.id] ? 'Wymień' : 'Przypisz naklejkę QR'}
                </button>
                {deviceStickers[d.id] ? <>{' '}<button type="button" className="btn" disabled={busy} onClick={()=>releaseSticker(deviceStickers[d.id])}>Zwolnij</button></> : null}
              </span>
            </div>
            {isExternalDevice(d) ? <DeviceSmsPlan supabase={supabase} device={d} disabled={busy}
              onSaved={plan=>setCustomerDevices(items=>items.map(item=>item.id===d.id?{...item,...plan}:item))}/> : null}
          </>}/>)}</div>
        {customerDevices.length ? null : <p className="serviceAdminMuted">Ten klient nie ma jeszcze urządzenia w katalogu. Protokół i naklejka QR dotyczą konkretnego urządzenia.</p>}
        <button className="btn serviceAdminWide" type="button" disabled={busy} onClick={()=>openAddForm({client:customer,from:'customer'})}>Dodaj urządzenie</button>
        <button className="btn primary serviceAdminWide" type="button" onClick={startPlan} disabled={busy||customerDevices.length===0}>Zaplanuj przegląd dla pracownika</button>
        <div className="serviceAdminSectionTitle">Historia i umówione wizyty</div>
        {visits.length ? visits.map(v=><button className="serviceAdminVisitRow" type="button" key={v.id} onClick={()=>openVisit(v)}>
          <strong>{formatServiceDate(v.scheduled_date)} {v.scheduled_time?.slice(0,5)||''}</strong>
          <span>{v.items?.length||0} urządzeń · {serviceVisitStatusLabel(v)}</span>
        </button>) : <p className="serviceAdminMuted">Nie ma jeszcze umówionych ani wykonanych przeglądów z protokołem.</p>}
      </div>
    </> : null}
    {screen==='protocol' && customer ? <>
      <button type="button" className="btn" disabled={busy} onClick={()=>{setProtocolFrom('');setError('');setMessage('');setScreen(protocolFrom||'followups');}}>{protocolFrom==='customer'?'← Wróć do klienta':'← Wróć do listy'}</button>
      <div className="card serviceAdminCard" data-testid="service-protocol-start">
        <h3>Protokół przeglądu</h3><strong>{customer.name}</strong><CustomerAddress client={customer}/>
        <div className="serviceAdminSectionTitle">Co było serwisowane?</div>
        <div className="serviceAdminStack">{customerDevices.map(d=><label className="serviceAdminCheck" key={d.id}>
          <input type="checkbox" checked={selectedIds.includes(d.id)} disabled={busy} onChange={()=>toggleId(d.id)}/>
          <DeviceItem device={d}><small>Naklejka QR: {deviceStickers[d.id]?formatQrStickerCode(deviceStickers[d.id]):'brak'}</small></DeviceItem>
        </label>)}</div>
        <button type="button" className="btn primary serviceAdminWide" disabled={busy||!selectedIds.length} onClick={createProtocol}>{busy?'Otwieram…':'Wypełnij protokół'}</button>
        <p className="serviceAdminMuted">Zaznaczysz wykonane czynności, klient podpisze się na ekranie i powstanie PDF. Potem możesz go wysłać e-mailem albo wydrukować.{!allowQrOverride&&selectedIds.some(id=>!deviceStickers[id])?' Na telefonie urządzenie w protokole musi mieć naklejkę QR — przypiszesz ją w następnym kroku.':''}</p>
      </div>
    </> : null}
    {screen==='plan' && customer ? <>
      <button type="button" className="btn" onClick={()=>setScreen('customer')}>← Wróć do klienta</button>
      <form className="card serviceAdminCard" onSubmit={savePlan}>
        <h3>Umówiony przegląd</h3><strong>{customer.name}</strong><CustomerAddress client={customer}/>
        <div className="serviceAdminSectionTitle">Urządzenia objęte wizytą</div>
        <div className="serviceAdminStack">{customerDevices.map(d=><label className="serviceAdminCheck" key={d.id}>
          <input type="checkbox" checked={selectedIds.includes(d.id)} onChange={()=>toggleId(d.id)}/>
          <DeviceItem device={d}/>
        </label>)}</div><small className="serviceAdminMuted">Wybrano: {countSelected}</small>
        <ServiceDateTimeFields date={date} time={time} onDateChange={setDate} onTimeChange={setTime}/>
        <fieldset className="serviceAdminExtras"><legend>Pracownicy (opcjonalnie)</legend>
          {staff.map(p=><label key={p.id} className="serviceAdminCheck">
            <input type="checkbox" checked={selectedTechnicians.includes(p.id)}
              onChange={e=>setSelectedTechnicians(ids=>e.target.checked?[...ids,p.id]:ids.filter(id=>id!==p.id))}/>
            <span>{p.full_name||'Pracownik'}</span>
          </label>)}
        </fieldset>
        <label>Uwagi <textarea className="input" rows={3} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Ustalenia z rozmowy telefonicznej…"/></label>
        <button className="btn primary serviceAdminWide" type="submit" disabled={busy||countSelected===0||!date}>{busy?'Zapisuję…':'Zapisz umówiony przegląd'}</button>
        <p className="serviceAdminMuted">SMS sam w sobie nie tworzy zlecenia. Termin kolejnego przypomnienia nadal wynika z daty montażu.</p>
      </form>
    </> : null}
    {screen==='visits' ? <div className="card serviceAdminCard">
      <h3>Zaplanowane przeglądy ({planned.length})</h3>
      {planned.length ? planned.map(v=><button className="serviceAdminVisitRow" type="button" key={v.id} onClick={()=>openVisit(v)}>
        <strong>{formatServiceDate(v.scheduled_date)} · {v.scheduled_time?.slice(0,5)||'Godzina nieustalona'}</strong>
        <span>{v.client?.company_name||'Klient'} · {v.client?.city||''}</span>
        <small>{(v.items||[]).length} urządzeń · {staffName(v.primary_technician_id)} · {serviceVisitStatusLabel(v)}</small>
      </button>) : <p className="serviceAdminMuted">Brak umówionych przeglądów.</p>}
    </div> : null}
    {screen==='done' ? <div className="card serviceAdminCard">
      <h3>Wykonane przeglądy ({completed.length})</h3>
      {completed.length ? completed.map(v=>{
        const summary=completedServiceVisitSummary(v);
        return <button className="serviceAdminVisitRow" type="button" key={v.id} onClick={()=>openVisit(v)}>
          <strong>{summary.dateLabel}</strong>
          <span>{v.client?.company_name||v.client?.contact_person||'Klient'} · {v.client?.city||''}</span>
          <small className={summary.hasDefects?'serviceAdminDefectText':undefined}>{summary.detailLabel} · Podpisany protokół</small>
        </button>;
      }) : <p className="serviceAdminMuted">Nie ma jeszcze wykonanych przeglądów.</p>}
    </div> : null}
    {screen==='trash' ? <div className="card serviceAdminCard">
      <h3>Kosz przeglądów ({visits.length})</h3>
      <p className="serviceAdminMuted">Tylko administrator może przywrócić serwis lub usunąć go na stałe. Trwałe usunięcie obejmuje podpisany PDF i zdjęcia.</p>
      {visits.length ? visits.map(v=><button className="serviceAdminVisitRow" type="button" key={v.id} onClick={()=>openVisit(v)}>
        <strong>{formatServiceDate(v.scheduled_date)} · {v.client?.company_name||'Klient'}</strong>
        <span>Status sprzed usunięcia: {serviceVisitStatusLabel(v)} · Przywróć lub usuń na stałe w szczegółach</span>
      </button>) : <p className="serviceAdminMuted">Kosz jest pusty.</p>}
    </div> : null}
    {screen==='detail' && currentVisit ? <>
      <button className="btn" type="button" onClick={()=>currentVisit.deleted_at?showTrash()
          :returnScreen==='done'?showDone()
          :returnScreen==='followups'?setScreen('followups')
          :returnScreen==='customer'&&customer?.id===currentVisit.contractor_id?setScreen('customer'):showVisits()}>← Wróć</button>
      <form className="card serviceAdminCard" onSubmit={saveAssignment}>
        <h3>Przegląd — {formatServiceDate(currentVisit.scheduled_date)}</h3>
        <strong>{currentVisit.client?.company_name||customer?.name||'Klient'}</strong>
        <CustomerAddress client={currentVisit.client||customer}/>
        <span className="serviceAdminMuted">Status: {serviceVisitStatusLabel(currentVisit)}{currentVisit.deleted_at?' · w koszu':''}</span>
        <div className="serviceAdminSectionTitle">Urządzenia ({currentVisit.items?.length||0})</div>
        {currentVisit.items?.map(d=><DeviceItem device={d} key={d.id}/>)}
        {!currentVisit.deleted_at&&currentVisit.status!=='odwolany'?<button className="btn primary serviceAdminWide" type="button" onClick={()=>{setProtocolFrom('');setScreen('execution');setError('');setMessage('');}}>
          {currentVisit.status==='wykonany'?'Zobacz podpisany protokół':'Wykonaj przegląd'}
        </button>:null}
        <div className="serviceAdminSectionTitle">Termin i przydział</div>
        <ServiceDateTimeFields date={date} time={time} onDateChange={setDate} onTimeChange={setTime}
          disabled={Boolean(currentVisit.deleted_at)||currentVisit.status==='odwolany'||currentVisit.status==='wykonany'}/>
        <fieldset className="serviceAdminExtras" disabled={Boolean(currentVisit.deleted_at)||currentVisit.status==='odwolany'||currentVisit.status==='wykonany'}>
          <legend>Pracownicy</legend>
          {staff.map(p=><label key={p.id} className="serviceAdminCheck">
            <input type="checkbox" checked={selectedTechnicians.includes(p.id)}
              onChange={e=>setSelectedTechnicians(ids=>e.target.checked?[...ids,p.id]:ids.filter(id=>id!==p.id))}/>
            <span>{p.full_name||'Pracownik'}</span>
          </label>)}
        </fieldset>
        <label>Uwagi <textarea className="input" value={notes} rows={3} onChange={e=>setNotes(e.target.value)} disabled={Boolean(currentVisit.deleted_at)||currentVisit.status==='odwolany'||currentVisit.status==='wykonany'}/></label>
        {!currentVisit.deleted_at&&currentVisit.status!=='odwolany'&&currentVisit.status!=='wykonany' ? <>
          <button className="btn primary serviceAdminWide" type="submit" disabled={busy}>{busy?'Zapisuję…':'Zapisz zmiany'}</button>
          <button className="btn serviceAdminWide" type="button" onClick={cancelVisit} disabled={busy}>Odwołaj wizytę</button>
        </> : null}
        {currentVisit.deleted_at ? <div className="serviceAdminStack">
          <button type="button" className="btn primary serviceAdminWide" onClick={restoreVisit} disabled={busy}>Przywróć serwis z kosza</button>
          <button type="button" className="btn serviceAdminWide serviceAdminDanger" onClick={purgeVisit} disabled={busy}>Usuń na stałe</button>
          <p className="serviceAdminMuted" data-testid="service-purge-hint">Usunięcie na stałe wymaga jednego potwierdzenia. Usuwa dane tej wizyty, zdjęcia, podpis i PDF — nie można tego cofnąć. Klient, urządzenia, montaże i SMS pozostają bez zmian.</p>
        </div> : <>
          <button type="button" className="btn serviceAdminWide serviceAdminDanger" onClick={trashVisit} disabled={busy}>Usuń serwis</button>
          <p className="serviceAdminMuted">Usunięcie przenosi serwis do kosza; podpisane PDF i zdjęcia pozostają bezpieczne. Montaże i SMS bez zmian.</p>
        </>}
        <div className="serviceAdminSectionTitle">Historia wizyty</div>
        {!visitHistory || visitHistory.visitId!==currentVisit.id ? <p className="serviceAdminMuted">Wczytuję historię…</p> : <>
          {visitHistory.failed.length ? <p className="serviceAdminMuted">Nie udało się pobrać części historii: {visitHistory.failed.join(', ')}.</p> : null}
          {visitHistory.entries.length ? visitHistory.entries.map(e=><p className="serviceAdminMuted" key={e.id}>{e.atLabel} — {e.text}{e.by?' ('+e.by+')':''}</p>)
            : <p className="serviceAdminMuted">Brak zmian terminu, przydziału ani wysyłek.</p>}
        </>}
      </form>
    </> : null}
    <QrStickerScanner
      open={Boolean(qrScan)}
      title={qrScan?.mode==='assign' ? (qrScan.device.currentCode ? 'Wymiana naklejki QR' : 'Przypisz naklejkę QR') : 'Skanuj naklejkę QR'}
      description={qrScan?.mode==='assign'
        ? `${qrScan.device.model || 'Urządzenie'}${qrScan.device.serial_number ? ' · SN '+qrScan.device.serial_number : ''}. ${qrScan.device.currentCode ? 'Obecna naklejka: '+formatQrStickerCode(qrScan.device.currentCode)+'.' : 'Przyklej naklejkę na urządzeniu i zeskanuj kod.'}`
        : 'Zeskanuj naklejkę na urządzeniu, aby otworzyć klienta i historię przeglądów.'}
      onCode={handleScannedSticker}
      onClose={()=>setQrScan(null)}/>
  </section>;
}

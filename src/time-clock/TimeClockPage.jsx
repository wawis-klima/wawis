// WAWIS 15.62 — ekran rejestratora godzin na iPadzie przy wejściu do firmy. Tylko zegar i odbijanie breloków:
// bez logowania, klientów, montaży, zapisanych godzin i listy pracowników. Spóźnień tu nie pokazujemy.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { blockUpdateReload } from '../modules/update-reload-guard.js';
import { formatDayLabel, showTime, warsawParts } from './time-clock-format.js';
import {
  callTimeClock, cardHash, createCardReader, describePunch, readKioskState, readQueue, writeKioskState, writeQueue,
} from './time-clock-api.js';
import { createPunchCamera } from './time-clock-camera.js';
import { forgetTimeClockDevice } from './time-clock-device.js';
import { createPhotoQueue } from './time-clock-photos.js';
import { pinToCard } from './time-clock-pin.js';
import TimeClockPinPad from './time-clock-pin-pad.jsx';
import { TIME_CLOCK_VERSION } from './time-clock-version.js';
import './time-clock.css';

const RESULT_MS = 4500;
const SLOW_MS = 3500; // dłuższe czekanie na serwer = pokazujemy „Zapisane”, wysyłka trwa dalej w tle
const RETRY_MS = 15_000;
const STATE_MS = 5 * 60_000;
// 5 błędnych PIN-ów w 5 minut = minuta przerwy; breloki działają cały czas. 15.83: dobry PIN nie zeruje licznika (audyt: zgadujący
// wpisywał pomiędzy swój własny), a po przerwie kolejny błąd w tych 5 minutach od razu daje następną.
const PIN_TRIES = 5;
const PIN_WINDOW_MS = 5 * 60_000;
const PIN_LOCK_MS = 60_000;

function newClientId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

export default function TimeClockPage({ device, storage = window.localStorage }) {
  const [now, setNow] = useState(() => Date.now());
  const [screen, setScreen] = useState(null);
  const [online, setOnline] = useState(() => navigator.onLine !== false);
  const [waiting, setWaiting] = useState(() => readQueue(storage).length);
  const [revoked, setRevoked] = useState(false);
  // 15.73 (próba z prawdziwym czytnikiem 30.12.2026): iPadOS 15 oddaje klawisze czytnika dopiero po dotknięciu ekranu —
  // zaznaczenie pola przez samą stronę nie wystarcza. Dopóki nie było dotknięcia ani odczytu, ekran o nie prosi.
  const [linked, setLinked] = useState(false);
  const stateRef = useRef(readKioskState(storage) || { device_id: '', cards: [], offsetMs: 0 });
  const sendingRef = useRef(false);
  const revokedRef = useRef(false);
  const currentRef = useRef('');
  const screenTimerRef = useRef(null);
  const inputRef = useRef(null);
  // 15.75: zdjęcie przy odbiciu (właściciel 30.12.2026) — tylko gdy administrator je włączy. Odbicie nigdy na nie nie czeka.
  const [photos, setPhotos] = useState(() => stateRef.current.photos === true);
  const [cameraBlocked, setCameraBlocked] = useState(false);
  const cameraRef = useRef(null);
  const photoQueueRef = useRef(null);
  const photoSendingRef = useRef(false);
  const photosLeftRef = useRef(true); // po otwarciu sprawdzamy, czy nie zostało coś z poprzedniego razu
  const noPhotoRef = useRef(new Set()); // odbicia, przy których zdjęcie jest zbędne: nieznany brelok, „już odbite”
  photoQueueRef.current ||= createPhotoQueue();
  // 15.81: awaryjny PIN — czytnik może się zawiesić, a odbijanie ma działać dalej.
  const [pinOpen, setPinOpen] = useState(false);
  const [pinLockedUntil, setPinLockedUntil] = useState(0);
  const pinMissesRef = useRef([]);
  const closePin = useCallback(() => setPinOpen(false), []);

  const correctedNow = useCallback(() => Date.now() + Number(stateRef.current.offsetMs || 0), []);

  const show = useCallback((clientId, view) => {
    currentRef.current = clientId;
    setScreen(view);
    setPinOpen(false);
    clearTimeout(screenTimerRef.current);
    if (view.tone !== 'wait') screenTimerRef.current = setTimeout(() => { currentRef.current = ''; setScreen(null); }, RESULT_MS);
  }, []);

  const handleFailure = useCallback((error) => {
    if (error.status === 401 && !error.retry) { revokedRef.current = true; setRevoked(true); return; }
    if (!error.status) setOnline(false);
  }, []);

  // Zdjęcia idą osobno, dopiero po zapisaniu ich odbicia. Serwer sam odrzuca zbędne; odmowa kończy próbę, przerwa w sieci — nie.
  const sendPhotos = useCallback(async () => {
    photosLeftRef.current = true;
    if (photoSendingRef.current || revokedRef.current) return;
    photoSendingRef.current = true;
    try {
      photosLeftRef.current = false;
      for (const photo of await photoQueueRef.current.list()) {
        if (readQueue(storage).some((row) => row.clientId === photo.clientId)) { photosLeftRef.current = true; continue; }
        try {
          if (!noPhotoRef.current.has(photo.clientId)) await callTimeClock({ action: 'photo', key: device.key, clientId: photo.clientId, image: photo.image }, { timeoutMs: 20_000 });
        } catch (error) { if (error.retry) { photosLeftRef.current = true; return; } }
        await photoQueueRef.current.remove(photo.clientId);
      }
    } finally {
      photoSendingRef.current = false;
    }
  }, [device.key, storage]);

  // Wysyłka po kolei: najstarsze odbicie pierwsze. Odbicie znika z kolejki dopiero po odpowiedzi serwera.
  const flush = useCallback(async () => {
    if (sendingRef.current || revokedRef.current) return;
    sendingRef.current = true;
    try {
      for (let item = readQueue(storage)[0]; item; item = readQueue(storage)[0]) {
        let view = null;
        try {
          const result = await callTimeClock({ action: 'punch', key: device.key, card: item.card, clientId: item.clientId, at: item.at, offline: item.offline === true });
          setOnline(true);
          view = describePunch(result);
          if (!['start', 'end'].includes(result.outcome)) noPhotoRef.current.add(item.clientId);
        } catch (error) {
          handleFailure(error);
          if (error.retry || revokedRef.current) {
            // Ta sama próba pójdzie ponownie z tym samym numerem i godziną przyłożenia — serwer nie zapisze jej dwa razy.
            writeQueue(storage, readQueue(storage).map((row) => (row.clientId === item.clientId ? { ...row, offline: true } : row)));
            return;
          }
          view = { tone: 'unknown', title: 'Nie zapisano', big: 'Spróbuj ponownie', note: error.message };
        }
        writeQueue(storage, readQueue(storage).filter((row) => row.clientId !== item.clientId));
        setWaiting(readQueue(storage).length);
        if (currentRef.current === item.clientId) show(item.clientId, view);
      }
    } finally {
      sendingRef.current = false;
      void sendPhotos();
    }
  }, [device.key, handleFailure, sendPhotos, show, storage]);

  const refreshState = useCallback(async () => {
    if (revokedRef.current) return;
    const askedAt = Date.now();
    try {
      const state = await callTimeClock({ action: 'state', key: device.key });
      const middle = askedAt + (Date.now() - askedAt) / 2;
      stateRef.current = { device_id: state.device_id, cards: Array.isArray(state.cards) ? state.cards : [], offsetMs: Math.round(new Date(state.server_time).getTime() - middle) || 0, photos: state.photos === true };
      setPhotos(state.photos === true);
      try { writeKioskState(storage, stateRef.current); } catch { /* imiona są tylko wygodą — odbicia działają bez nich */ }
      setOnline(true);
      void flush();
    } catch (error) { handleFailure(error); }
  }, [device.key, flush, handleFailure, storage]);

  const ownerOf = useCallback(async (card) => {
    try {
      const hash = await cardHash(stateRef.current.device_id, card);
      return stateRef.current.cards.find((entry) => entry.hash === hash)?.name || '';
    } catch { return ''; }
  }, []);

  const handleCard = useCallback(async (card) => {
    if (revokedRef.current) return;
    const at = new Date(correctedNow()).toISOString();
    const clientId = newClientId();
    const waitingBefore = readQueue(storage).length > 0;
    try {
      // Najpierw zapis w iPadzie, potem wysyłka — zgaszenie ekranu ani brak internetu nie gubi odbicia.
      writeQueue(storage, [...readQueue(storage), { clientId, card, at, offline: waitingBefore || navigator.onLine === false }]);
    } catch {
      show(clientId, { tone: 'unknown', title: 'Nie zapisano', big: 'Spróbuj ponownie', note: 'Brak miejsca w pamięci iPada.' });
      return;
    }
    setWaiting(readQueue(storage).length);
    if (stateRef.current.photos === true) {
      void cameraRef.current?.take().then(async (image) => {
        if (!image || noPhotoRef.current.has(clientId)) return;
        await photoQueueRef.current.put({ clientId, image, at });
        void sendPhotos();
      });
    }
    show(clientId, { tone: 'wait', title: 'Chwila…', big: showTime(warsawParts(at).time), note: '' });
    const name = await ownerOf(card);
    const saved = () => { if (currentRef.current === clientId && readQueue(storage).some((row) => row.clientId === clientId)) show(clientId, describePunch({ outcome: 'saved', name, at })); };
    const slow = setTimeout(saved, SLOW_MS);
    await flush();
    // Gdy wysyłka już trwała (kilka osób naraz), wynik tej próby pokaże tamta pętla albo „Zapisane” po chwili.
    if (!sendingRef.current) { clearTimeout(slow); saved(); }
  }, [correctedNow, flush, ownerOf, sendPhotos, show, storage]);

  // Błędny PIN nie wychodzi z iPada: sprawdzamy go na liście, którą iPad i tak ma (także bez internetu). Świeżo nadany PIN
  // może jeszcze nie być na liście, więc przed odmową pytamy serwer.
  const handlePin = useCallback(async (pin) => {
    const card = pinToCard(pin);
    let known = await ownerOf(card);
    if (!known) { await refreshState(); known = await ownerOf(card); }
    if (!known) {
      const at = Date.now();
      pinMissesRef.current = [...pinMissesRef.current.filter((miss) => at - miss < PIN_WINDOW_MS), at];
      if (pinMissesRef.current.length >= PIN_TRIES) setPinLockedUntil(at + PIN_LOCK_MS);
      return false;
    }
    void handleCard(card);
    return true;
  }, [handleCard, ownerOf, refreshState]);

  useEffect(() => {
    document.title = 'WAWIS — rejestrator godzin';
    const clock = setInterval(() => setNow(Date.now()), 1000);
    const retry = setInterval(() => { if (readQueue(storage).length) void flush(); else if (photosLeftRef.current) void sendPhotos(); }, RETRY_MS);
    const state = setInterval(() => { void refreshState(); }, STATE_MS);
    const wake = () => { if (document.visibilityState === 'visible') void refreshState(); };
    const lost = () => setOnline(false);
    window.addEventListener('online', wake);
    window.addEventListener('offline', lost);
    document.addEventListener('visibilitychange', wake);
    void refreshState();
    return () => {
      for (const timer of [clock, retry, state]) clearInterval(timer);
      window.removeEventListener('online', wake);
      window.removeEventListener('offline', lost);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [flush, refreshState, sendPhotos, storage]);
  useEffect(() => () => clearTimeout(screenTimerRef.current), []);
  // Po włączeniu zdjęć (i po każdym otwarciu ekranu) jedno próbne uruchomienie kamery: o braku zgody dowiadujemy się od razu,
  // a nie przy pierwszym pracowniku. Samo zdjęcie próbne przepada.
  useEffect(() => {
    if (!photos) return undefined;
    const camera = createPunchCamera({ onBlocked: setCameraBlocked });
    cameraRef.current = camera;
    void camera.take();
    return () => { cameraRef.current = null; camera.dispose(); setCameraBlocked(false); };
  }, [photos]);
  // Dopóki ktoś się odbija, iPad się nie przeładuje.
  const busy = Boolean(screen) || pinOpen;
  useEffect(() => (busy ? blockUpdateReload('time-clock-punch') : undefined), [busy]);

  // Czytnik przedstawia się jako klawiatura. Ukryte pole trzyma fokus (bez klawiatury ekranowej), a klawisze łapie całe okno.
  useEffect(() => {
    const reader = createCardReader({ onCard: handleCard });
    const keydown = (event) => { if (reader.key(event)) { event.preventDefault(); setLinked(true); } };
    const field = inputRef.current;
    const typed = () => { for (const key of field?.value || '') if (reader.key({ key })) setLinked(true); if (field) field.value = ''; };
    const focus = () => { if (document.activeElement !== field) field?.focus({ preventScroll: true }); };
    const touched = () => {
      focus(); setLinked(true);
      if (cameraRef.current?.blocked) void cameraRef.current.take({ retry: true }); // zgoda na kamerę tylko po dotknięciu człowieka
    };
    // Po powrocie na ekran i po utracie zaznaczenia nie wiadomo, czy czytnik jest połączony — prosimy o dotknięcie.
    // Pola nie odznaczamy sami (tak było w 15.67): strona nie umie go potem połączyć bez dotknięcia.
    const again = () => { if (document.visibilityState === 'visible') { focus(); setLinked(false); } };
    let lost = null;
    const blurred = () => { setLinked(false); clearTimeout(lost); lost = setTimeout(focus, 0); };
    window.addEventListener('keydown', keydown);
    window.addEventListener('pointerup', touched);
    document.addEventListener('visibilitychange', again);
    field?.addEventListener('input', typed);
    field?.addEventListener('blur', blurred);
    focus();
    const keep = setInterval(focus, 3000);
    return () => {
      reader.dispose(); clearInterval(keep); clearTimeout(lost);
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('pointerup', touched);
      document.removeEventListener('visibilitychange', again);
      field?.removeEventListener('input', typed);
      field?.removeEventListener('blur', blurred);
    };
  }, [handleCard]);

  // Ekran nie gaśnie, jeśli iPad to obsługuje (iPadOS 16.4+); w starszych decyduje „Automatyczna blokada: Nigdy”.
  useEffect(() => {
    let lock = null;
    let active = true;
    const request = async () => {
      if (!active || document.visibilityState !== 'visible' || !navigator.wakeLock?.request) return;
      try { lock = await navigator.wakeLock.request('screen'); } catch { lock = null; }
    };
    void request();
    document.addEventListener('visibilitychange', request);
    window.addEventListener('pointerup', request, { once: true });
    return () => { active = false; document.removeEventListener('visibilitychange', request); window.removeEventListener('pointerup', request); lock?.release?.().catch?.(() => {}); };
  }, []);

  // 15.63: pasek stanu iPada w kolorze ekranu (z ikony iPad koloruje go z theme-color — zostawał niebieski).
  const tone = revoked ? 'unknown' : screen?.tone || 'idle';
  useEffect(() => {
    const page = document.querySelector('.tcPage');
    if (page) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(page).backgroundColor);
  }, [tone]);

  const parts = warsawParts(new Date(now + Number(stateRef.current.offsetMs || 0)));
  const field = <input ref={inputRef} className="tcReaderField" inputMode="none" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} aria-label="Czytnik breloków" data-testid="time-clock-reader" />;
  if (revoked) {
    return (
      <main className="tcPage tcPage--unknown" data-testid="time-clock" data-tone="revoked">
        {field}
        <div className="tcResult" role="alert">
          <p className="tcResultTitle">Ten iPad został odłączony</p>
          <p className="tcResultNote">Rejestrator nie zapisuje już odbić. Uruchom go ponownie w aplikacji: Godziny → Breloki i iPad.</p>
          {waiting ? <p className="tcResultNote">Niewysłane odbicia: {waiting}</p> : null}
          <button type="button" className="tcButton" onClick={() => { forgetTimeClockDevice(storage); window.location.reload(); }}>Przejdź do logowania</button>
        </div>
      </main>
    );
  }
  return (
    <main className={`tcPage tcPage--${screen?.tone || 'idle'}`} data-testid="time-clock" data-tone={screen?.tone || 'idle'}>
      {field}
      {screen ? (
        <div className="tcResult" role="status" aria-live="assertive">
          <p className="tcResultTitle" data-testid="time-clock-title">{screen.title}</p>
          <p className="tcResultBig" data-testid="time-clock-big">{screen.big}</p>
          {screen.note ? <p className="tcResultNote" data-testid="time-clock-note">{screen.note}</p> : null}
        </div>
      ) : pinOpen ? (
        <TimeClockPinPad locked={now < pinLockedUntil} onPin={handlePin} onClose={closePin} />
      ) : (
        <div className="tcIdle">
          <p className="tcClock" data-testid="time-clock-clock">{showTime(parts.time)}</p>
          <p className="tcDate">{formatDayLabel(parts.date)}</p>
          <p className="tcHint" data-testid="time-clock-hint">Przyłóż brelok do czytnika</p>
          {/* 15.79: po wczytaniu od nowa czytnik zwykle działa bez dotykania (31.12.2026), ale nie zawsze (30.12.2026). */}
          <p className="tcTouch" data-testid="time-clock-touch">{linked ? '' : 'Nic się nie dzieje? Dotknij raz ekranu'}</p>
          <button type="button" className="tcButton tcPinOpen" onMouseDown={(event) => event.preventDefault()} onClick={() => setPinOpen(true)}>Nie piknęło? Wpisz PIN</button>
        </div>
      )}
      <footer className="tcFooter">
        <span className={online ? 'tcOnline' : 'tcOffline'} data-testid="time-clock-connection">{online ? 'Połączono' : 'Brak internetu — odbicia zapisują się na iPadzie'}</span>
        {cameraBlocked ? <span className="tcOffline" data-testid="time-clock-camera">Kamera nie działa — odbicia zapisują się bez zdjęć</span> : null}
        {waiting ? <span data-testid="time-clock-waiting">Czeka na wysłanie: {waiting}</span> : null}
        <span data-testid="time-clock-version">Rejestrator {TIME_CLOCK_VERSION}</span>
      </footer>
    </main>
  );
}

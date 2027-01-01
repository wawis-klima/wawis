// WAWIS 15.62 — rejestrator godzin na iPadzie (iPad mini, Safari na produkcji): uruchomienie przez administratora,
// odbicia czytnikiem działającym jak klawiatura, praca bez internetu, odłączenie. Serwer udaje Playwright; dane fikcyjne.
import { createHash } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { ADMIN, WORKER, login, loginWithoutReset, resetMockSupabase } from './mock-helpers.js';
import { NOW } from './work-time-helpers.js';

// Service worker wyłączony: w silniku Safari żądania strony pod jego kontrolą omijają udawany serwer (page.route) i idą
// do prawdziwego internetu. Sam service worker nie dotyka tych żądań — obsługuje tylko GET.
// 15.63: prawdziwy podpis iPada mini 4 właściciela (iPadOS 15.8) — podaje się za telefon. Test 15.62 sprawdzał tylko rozmiar
// ekranu i nie wykrył, że iPad dostaje układ telefonu bez „Godzin”.
const IPAD_MINI = 'Mozilla/5.0 (iPad; CPU OS 15_8_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
test.use({ viewport: { width: 768, height: 1024 }, hasTouch: true, serviceWorkers: 'block', userAgent: IPAD_MINI });
const KEY = 'a1b2c3d4'.repeat(8);
const DEVICE = '00000000-0000-4000-8000-0000000000aa';
const CARDS = { '0011112222': 'Jan', AB12CD34: 'Ewa', PINHJLN: 'Jan' }; // PINHJLN = PIN 1357 (15.81)
const tone = (page) => page.getByTestId('time-clock');
const ENDPOINT = 'https://mock-supabase.invalid/functions/v1/time-clock';

// Serwer testowy: te same odpowiedzi co funkcja time-clock (zasady sprawdza smoke-work-time-db-v1562 na prawdziwej bazie).
async function fakeServer(page) {
  const server = { punches: [], results: new Map(), open: new Map(), closed: new Map(), mode: 'ok', states: 0 };
  await page.route(ENDPOINT, async (route) => {
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS' };
    if (server.mode === 'offline') { await route.abort('internetdisconnected'); return; }
    // Silnik Safari pyta serwer o zgodę (OPTIONS) osobnym żądaniem — prawdziwa funkcja odpowiada na nie zawsze tak samo.
    if (route.request().method() === 'OPTIONS') { await route.fulfill({ status: 200, headers, body: 'ok' }); return; }
    const body = route.request().postDataJSON();
    if (server.mode === 'broken') { await route.fulfill({ status: 503, headers, json: { error: 'Usługa chwilowo niedostępna.', retry: true } }); return; }
    if (server.mode === 'gateway') { await route.fulfill({ status: 401, headers, json: { code: 401, message: 'Missing authorization header' } }); return; }
    if (server.mode === 'revoked' || body.key !== KEY) { await route.fulfill({ status: 401, headers, json: { error: 'To urządzenie nie jest rejestratorem.', retry: false } }); return; }
    if (server.mode === 'slow') await new Promise((resolve) => setTimeout(resolve, 5000));
    if (body.action === 'state') {
      server.states += 1;
      await route.fulfill({ headers, json: { device: 'iPad', device_id: DEVICE, server_time: new Date(NOW).toISOString(),
        cards: Object.entries(CARDS).map(([uid, name]) => ({ name, hash: createHash('sha256').update(`${DEVICE}:${uid}`).digest('hex') })) } });
      return;
    }
    if (!server.results.has(body.clientId)) {
      server.punches.push(body);
      const name = CARDS[body.card];
      const at = body.offline ? body.at : new Date(NOW).toISOString();
      const started = server.open.get(body.card);
      let result;
      if (!name) result = { outcome: 'unknown', at, card_tail: body.card.slice(-4) };
      else if (server.closed.has(body.card)) result = { outcome: 'repeat', name, at: server.closed.get(body.card), previous: 'end' };
      else if (started === undefined) { server.open.set(body.card, at); result = { outcome: 'start', name, at, ...(server.missingEnd ? { missing_end: server.missingEnd } : {}) }; }
      else if (server.early) result = { outcome: 'repeat', name, at: started, previous: 'start', early: true };
      else if (server.repeat) result = { outcome: 'repeat', name, at: started, previous: 'start' };
      else { server.open.delete(body.card); server.closed.set(body.card, at); result = { outcome: 'end', name, at, day_minutes: 512 }; }
      if (server.noMorning && ['start', 'repeat'].includes(result.outcome)) result.no_morning = true;
      server.results.set(body.clientId, result);
    }
    if (server.mode === 'lost-answer') { server.mode = 'ok'; await route.abort('connectionreset'); return; }
    await route.fulfill({ headers, json: server.results.get(body.clientId) });
  });
  return server;
}

async function openTimeClock(page) {
  await page.clock.setFixedTime(new Date(NOW));
  await resetMockSupabase(page);
  await page.evaluate((key) => window.localStorage.setItem('wawis-time-clock-device-v1562', JSON.stringify({ key, name: 'iPad' })), KEY);
  await page.goto('/');
  await expect(page.getByTestId('time-clock-clock')).toHaveText('12:30');
}
const tap = async (page, card, end = 'Enter') => { await page.keyboard.type(card, { delay: 4 }); if (end) await page.keyboard.press(end); };
const queue = (page) => page.evaluate(() => JSON.parse(window.localStorage.getItem('wawis-time-clock-queue-v1562') || '[]'));

test('iPad mini po zalogowaniu pokazuje tylko jeden przycisk; po nim zostaje sam ekran odbijania bez konta', async ({ page }) => {
  await page.clock.setFixedTime(new Date(NOW));
  const server = await fakeServer(page);
  await login(page, ADMIN);
  const setup = page.getByTestId('time-clock-setup');
  await expect(setup.getByRole('heading', { name: 'Rejestrator godzin' })).toBeVisible();
  await expect(page.locator('.adminDesktopSidebar, .moduleSwitcherMobile')).toHaveCount(0);
  await expect(page.getByText(/Montaże|Kontrahenci|Klient Testowy/)).toHaveCount(0);
  await setup.getByRole('button', { name: 'Uruchom rejestrator' }).click();
  await expect(page.getByTestId('time-clock-clock')).toBeVisible();
  await expect.poll(() => server.states).toBeGreaterThan(0);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', 'rgb(15, 23, 42)');
  await tap(page, '0011112222');
  await expect(page.getByTestId('time-clock-title')).toHaveText('Dzień dobry, Jan');
  await page.reload();
  await expect(page.getByTestId('time-clock-clock')).toBeVisible();
  const stored = await page.evaluate(() => Object.entries(window.localStorage).filter(([key]) => /session|auth-token/i.test(key)).map(([, value]) => value).filter((value) => value && value !== 'null'));
  expect(stored).toEqual([]);
});

test('15.64: na iPadzie mini nie ma wejścia do całej aplikacji — ani dla administratora, ani dla pracownika', async ({ page }) => {
  await login(page, ADMIN);
  const setup = page.getByTestId('time-clock-setup');
  await expect(setup.getByRole('button')).toHaveText(['Uruchom rejestrator', 'Wyloguj']);
  await expect(setup.getByRole('link')).toHaveCount(0);
  // Po odświeżeniu (zalogowany administrator) i w poziomie nadal tylko ten ekran.
  await page.reload();
  await expect(setup).toBeVisible();
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(page.locator('.adminDesktopSidebar, .moduleSwitcherMobile')).toHaveCount(0);
  // 15.66: po wylogowaniu aplikacja sama wczytuje stronę od nowa — bez czekania na to test bywał przerywany (ERR_ABORTED).
  const reloaded = page.waitForEvent('load');
  await setup.getByRole('button', { name: 'Wyloguj' }).click();
  await reloaded;
  await expect(page.locator('input[name="email"]')).toBeVisible();
  await loginWithoutReset(page, WORKER);
  await expect(page.getByText('Aplikacja dla pracownika jest dostępna tylko na telefonie')).toBeVisible();
  await expect(page.getByText(/Klient Testowy/)).toHaveCount(0);
});

test.describe('większy iPad (podaje się za komputer Mac)', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15' });
  test('administrator uruchamia rejestrator w „Godzinach”: wylogowanie, tylko ekran odbijania, także po ponownym otwarciu', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 });
    Object.defineProperty(navigator, 'standalone', { get: () => false, configurable: true });
  });
  await page.clock.setFixedTime(new Date(NOW));
  const server = await fakeServer(page);
  await login(page, ADMIN);
  await page.locator('.adminDesktopNavItem', { hasText: 'Godziny' }).click();
  await page.getByRole('tab', { name: 'Breloki i iPad' }).click();
  await expect(page.getByText(/dodaj WAWIS do ekranu początkowego iPada/)).toBeVisible();
  await page.getByRole('button', { name: 'Uruchom rejestrator na tym urządzeniu' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Uruchom', exact: true }).click();
  await expect(page.getByTestId('time-clock-clock')).toBeVisible();
  await expect.poll(() => server.states).toBeGreaterThan(0);
  const stored = await page.evaluate(() => Object.entries(window.localStorage).filter(([key]) => /session|auth-token/i.test(key)).map(([, value]) => value).filter((value) => value && value !== 'null'));
  expect(stored).toEqual([]);
  await page.reload();
  await expect(page.getByTestId('time-clock-clock')).toBeVisible();
  await expect(page.locator('input[name="email"]')).toHaveCount(0);
  await expect(page.locator('.adminDesktopSidebar')).toHaveCount(0);
});
});

test('start, powtórka, koniec, nieznany brelok; czytnik bez Enter i z zerami na początku', async ({ page }) => {
  const server = await fakeServer(page);
  await openTimeClock(page);
  await expect(page.getByText('poniedziałek, 28 grudnia')).toBeVisible();
  await expect(page.getByTestId('time-clock-connection')).toHaveText('Połączono');
  await tap(page, '0011112222');
  await expect(tone(page)).toHaveAttribute('data-tone', 'start');
  await expect(page.getByTestId('time-clock-title')).toHaveText('Dzień dobry, Jan');
  await expect(page.getByTestId('time-clock-big')).toHaveText('Start 12:30');
  expect(server.punches[0].card).toBe('0011112222');
  server.repeat = true;
  await tap(page, '0011112222');
  await expect(page.getByTestId('time-clock-big')).toHaveText('Już odbite: start 12:30');
  server.repeat = false;
  await tap(page, '0011112222', null);
  await expect(tone(page)).toHaveAttribute('data-tone', 'end');
  await expect(page.getByTestId('time-clock-note')).toHaveText('Dziś przepracowane: 8 h 32 min');
  // 15.76: po wyjściu tego dnia nie ma drugiego „Dzień dobry”.
  await tap(page, '0011112222');
  await expect(tone(page)).toHaveAttribute('data-tone', 'repeat');
  await expect(page.getByTestId('time-clock-big')).toHaveText('Już odbite: koniec 12:30');
  await tap(page, '0099998888');
  await expect(tone(page)).toHaveAttribute('data-tone', 'unknown');
  await expect(page.getByTestId('time-clock-big')).toHaveText('Numer …8888');
  await expect(tone(page)).toHaveAttribute('data-tone', 'idle', { timeout: 8000 });
  expect(server.punches).toHaveLength(5);
  expect(await queue(page)).toEqual([]);
  await expect(page.getByText(/Spóźnienie/)).toHaveCount(0);
});

test('bez internetu odbicie zostaje na iPadzie z godziną przyłożenia i wysyła się samo, po kolei', async ({ page }) => {
  test.setTimeout(90_000);
  const server = await fakeServer(page);
  await openTimeClock(page);
  await expect(page.getByTestId('time-clock-connection')).toHaveText('Połączono');
  server.mode = 'offline';
  await tap(page, '0011112222');
  await expect(tone(page)).toHaveAttribute('data-tone', 'saved');
  await expect(page.getByTestId('time-clock-title')).toHaveText('Jan');
  await expect(page.getByTestId('time-clock-note')).toHaveText('Brak internetu. Odbicie wyśle się samo.');
  await tap(page, 'ab12cd34');
  await expect(page.getByTestId('time-clock-title')).toHaveText('Ewa');
  await expect(page.getByTestId('time-clock-waiting')).toHaveText('Czeka na wysłanie: 2');
  // Zamknięcie i ponowne otwarcie ekranu nie gubi odbić.
  await page.clock.setFixedTime(new Date('2026-12-28T13:00:00+01:00'));
  await page.reload();
  await expect(page.getByTestId('time-clock-waiting')).toHaveText('Czeka na wysłanie: 2');
  server.mode = 'ok';
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByTestId('time-clock-waiting')).toHaveCount(0);
  expect(server.punches.map((item) => [item.card, item.offline, item.at])).toEqual([
    ['0011112222', true, '2026-12-28T11:30:00.000Z'], ['AB12CD34', true, '2026-12-28T11:30:00.000Z'],
  ]);
});

test('zgubiona odpowiedź, awaria serwera i wolna sieć nie zapisują odbicia dwa razy ani go nie gubią', async ({ page }) => {
  test.setTimeout(120_000);
  const server = await fakeServer(page);
  await openTimeClock(page);
  await expect(page.getByTestId('time-clock-connection')).toHaveText('Połączono');
  server.mode = 'lost-answer';
  await tap(page, '0011112222');
  await expect(tone(page)).toHaveAttribute('data-tone', 'saved');
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByTestId('time-clock-waiting')).toHaveCount(0);
  expect(server.punches).toHaveLength(1);
  for (const mode of ['broken', 'gateway']) {
    server.mode = mode;
    await tap(page, 'AB12CD34');
    await expect(tone(page)).toHaveAttribute('data-tone', 'saved');
    expect(await queue(page)).toHaveLength(1);
    server.mode = 'ok';
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(page.getByTestId('time-clock-waiting')).toHaveCount(0);
  }
  expect(server.punches).toHaveLength(3);
  server.mode = 'slow';
  await tap(page, '0011112222');
  await expect(tone(page)).toHaveAttribute('data-tone', 'wait');
  await expect(tone(page)).toHaveAttribute('data-tone', 'saved', { timeout: 6000 });
  await expect(tone(page)).toHaveAttribute('data-tone', 'end', { timeout: 6000 });
});

test('15.67: dotknięcie ekranu nie odłącza czytnika; pomyłkowe drugie przyłożenie mówi, że start już jest', async ({ page }) => {
  const server = await fakeServer(page);
  await openTimeClock(page);
  const field = page.getByTestId('time-clock-reader');
  await page.evaluate(() => { window.__blurs = 0; document.querySelector('[data-testid="time-clock-reader"]').addEventListener('blur', () => { window.__blurs += 1; }); });
  for (const [x, y] of [[380, 400], [20, 20], [740, 1000]]) {
    await page.touchscreen.tap(x, y);
    expect(await page.evaluate(() => [document.activeElement?.dataset?.testid, window.__blurs])).toEqual(['time-clock-reader', 0]);
  }
  // Utracone zaznaczenie wraca od razu, a po powrocie na ekran łączy się od nowa.
  await field.evaluate((node) => node.blur());
  await expect(field).toBeFocused({ timeout: 1000 });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(field).toBeFocused({ timeout: 1000 });
  await tap(page, '0011112222');
  await expect(page.getByTestId('time-clock-title')).toHaveText('Dzień dobry, Jan');
  server.early = true;
  await tap(page, '0011112222');
  await expect(page.getByTestId('time-clock-big')).toHaveText('Już odbite: start 12:30');
  await expect(page.getByTestId('time-clock-note')).toHaveText('Wychodzisz wcześniej? Zgłoś to szefowi.');
  // 15.80: pierwsze odbicie dopiero po południu — zamiast „Dzień dobry” ekran mówi, że brakuje odbicia rano.
  server.noMorning = true;
  await tap(page, 'AB12CD34');
  await expect(page.getByTestId('time-clock-title')).toHaveText('Ewa, nie było odbicia rano');
  await expect(page.getByTestId('time-clock-big')).toHaveText('Zapisane 12:30');
  await expect(page.getByTestId('time-clock-note')).toHaveText('Zgłoś to szefowi.');
  expect(await page.evaluate(() => [document.documentElement.scrollWidth <= window.innerWidth, document.documentElement.scrollHeight <= window.innerHeight])).toEqual([true, true]);
});

test('15.73, 15.79: brelok można przyłożyć zawsze; po otwarciu mała podpowiedź o dotknięciu, gdyby iPad nie słuchał czytnika', async ({ page }) => {
  await fakeServer(page);
  await openTimeClock(page);
  const hint = page.getByTestId('time-clock-touch');
  const ASK = 'Nic się nie dzieje? Dotknij raz ekranu';
  const READY = '';
  await expect(page.getByTestId('time-clock-hint')).toHaveText('Przyłóż brelok do czytnika');
  const clockTop = () => page.getByTestId('time-clock-clock').evaluate((item) => item.getBoundingClientRect().top);
  const top = await clockTop();
  await expect(hint).toHaveText(ASK);
  expect(await page.evaluate(() => [document.documentElement.scrollWidth <= window.innerWidth, document.documentElement.scrollHeight <= window.innerHeight])).toEqual([true, true]);
  await page.touchscreen.tap(380, 400);
  await expect(hint).toHaveText(READY);
  await expect(page.getByTestId('time-clock-hint')).toHaveText('Przyłóż brelok do czytnika');
  expect(await clockTop()).toBe(top); // zegar nie skacze, gdy podpowiedź znika
  // Kolejne dotknięcia i zwykły upływ czasu niczego nie zmieniają (co 3 s strona pilnuje zaznaczenia pola).
  await page.touchscreen.tap(30, 900);
  await page.waitForTimeout(3500);
  await expect(hint).toHaveText(READY);
  // Zgaszony i zapalony ekran: nie wiadomo, czy czytnik słucha — znowu prosimy, a pola sami nie odznaczamy.
  await page.evaluate(() => { window.__blurs = 0; document.querySelector('[data-testid="time-clock-reader"]').addEventListener('blur', () => { window.__blurs += 1; }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(hint).toHaveText(ASK);
  expect(await page.evaluate(() => [document.activeElement?.dataset?.testid, window.__blurs])).toEqual(['time-clock-reader', 0]);
  // Odczyt bez dotknięcia jest dowodem, że czytnik działa — prośba znika.
  await tap(page, '0011112222');
  await expect(page.getByTestId('time-clock-title')).toHaveText('Dzień dobry, Jan');
  await expect(hint).toHaveText(READY, { timeout: 7000 });
});

test('15.66: nowa wersja WAWIS nie przeładowuje iPada; nowy numer rejestratora tak, ale nie w trakcie odbicia', async ({ page }) => {
  test.setTimeout(60_000);
  await fakeServer(page);
  let timeClock = null;
  await page.route('**/app-version.json*', (route) => route.fulfill({ json: { version: '99.99' } }));
  await page.route('**/time-clock-version.json*', (route) => (timeClock ? route.fulfill({ json: { version: timeClock } }) : route.continue()));
  await openTimeClock(page);
  await expect(page.getByTestId('time-clock-version')).toHaveText(/^Rejestrator \d+$/);
  await page.evaluate(() => { window.__sameLoad = true; });
  const poke = () => page.evaluate(() => { for (const type of ['focus', 'pageshow', 'online']) window.dispatchEvent(new Event(type)); document.dispatchEvent(new Event('visibilitychange')); });
  const sameLoad = () => page.evaluate(() => window.__sameLoad === true).catch(() => null);
  await poke();
  await page.waitForTimeout(2500);
  expect(await sameLoad()).toBe(true);

  timeClock = '999';
  await tap(page, '0011112222');
  await expect(page.getByTestId('time-clock-title')).toHaveText('Dzień dobry, Jan');
  await poke();
  await page.waitForTimeout(1200);
  expect(await sameLoad()).toBe(true); // komunikat jeszcze widać — przeładowanie czeka
  await expect.poll(sameLoad, { timeout: 12_000 }).toBe(false);
  await expect(page.getByTestId('time-clock-clock')).toBeVisible();
  await page.evaluate(() => { window.__sameLoad = true; });
  await poke();
  await page.waitForTimeout(2500);
  expect(await sameLoad()).toBe(true); // bez pętli
});

test('15.81: czytnik nie działa — odbicie PIN-em, także bez internetu; błędny PIN nie wychodzi z iPada, pięć w 5 minut to minuta przerwy', async ({ page }) => {
  const server = await fakeServer(page);
  await openTimeClock(page);
  await expect(page.getByTestId('time-clock-connection')).toHaveText('Połączono');
  await page.evaluate(() => { window.__blurs = 0; document.querySelector('[data-testid="time-clock-reader"]').addEventListener('blur', () => { window.__blurs += 1; }); });
  const pad = page.getByTestId('time-clock-pin');
  const message = page.getByTestId('time-clock-pin-message');
  const press = async (digits) => { for (const digit of digits) await pad.getByRole('button', { name: digit, exact: true }).tap(); };
  const open = () => page.getByRole('button', { name: 'Nie piknęło? Wpisz PIN' }).tap();
  const fits = () => page.evaluate(() => [...document.querySelectorAll('.tcPin, .tcPinOpen')].every((item) => { const box = item.getBoundingClientRect(); return box.top >= 0 && box.bottom <= document.querySelector('.tcFooter').getBoundingClientRect().top; }));
  expect(await fits()).toBe(true);
  await open();
  expect(await fits()).toBe(true);
  await press('19');
  await pad.getByRole('button', { name: 'Cofnij' }).tap();
  await press('357');
  await expect(page.getByTestId('time-clock-title')).toHaveText('Dzień dobry, Jan');
  await expect(page.getByTestId('time-clock-big')).toHaveText('Start 12:30');
  expect(server.punches.map((item) => item.card)).toEqual(['PINHJLN']);
  // Pisanie po ekranie nie odłącza czytnika breloków.
  expect(await page.evaluate(() => [document.activeElement?.dataset?.testid, window.__blurs])).toEqual(['time-clock-reader', 0]);
  await expect(tone(page)).toHaveAttribute('data-tone', 'idle', { timeout: 8000 });
  await expect(pad).toHaveCount(0);

  // Brelok przyłożony w trakcie wpisywania działa normalnie i zamyka klawiaturę.
  server.missingEnd = '2026-12-23'; // 15.84: iPad mówi o zapomnianym wyjściu z poprzedniego dnia pracy
  await open();
  await press('13');
  await tap(page, 'AB12CD34');
  await expect(page.getByTestId('time-clock-title')).toHaveText('Dzień dobry, Ewa');
  await expect(page.getByTestId('time-clock-note')).toHaveText('Brak wyjścia 23.12. Zgłoś to szefowi.');
  await expect(tone(page)).toHaveAttribute('data-tone', 'idle', { timeout: 8000 });

  await open();
  for (const pin of ['1111', '2222']) { await press(pin); await expect(message).toHaveText('Zły PIN. Wpisz jeszcze raz.'); }
  // 15.83: własny PIN pomiędzy próbami nie zeruje licznika (audyt: tak dało się zgadywać cudzy PIN bez końca).
  await press('1357');
  await expect(page.getByTestId('time-clock-title')).toHaveText('Do widzenia, Jan');
  await expect(tone(page)).toHaveAttribute('data-tone', 'idle', { timeout: 8000 });
  await open();
  for (const pin of ['3333', '4444']) { await press(pin); await expect(message).toHaveText('Zły PIN. Wpisz jeszcze raz.'); }
  await press('5555');
  await expect(message).toHaveText('Za dużo prób. Poczekaj minutę.');
  await expect(pad.getByRole('button', { name: '5', exact: true })).toBeDisabled();
  await pad.getByRole('button', { name: 'Anuluj' }).tap();
  await open();
  await expect(message).toHaveText('Za dużo prób. Poczekaj minutę.'); // wyjście i powrót nie zdejmują blokady
  expect(server.punches).toHaveLength(3);
  await page.clock.setFixedTime(new Date('2026-12-28T12:31:05+01:00'));
  await expect(message).toHaveText('');
  await press('6666'); // po przerwie jedna próba, nie kolejne pięć
  await expect(message).toHaveText('Za dużo prób. Poczekaj minutę.');
  await page.clock.setFixedTime(new Date('2026-12-28T12:37:00+01:00'));
  await expect(message).not.toHaveText('Za dużo prób. Poczekaj minutę.');
  await press('7777');
  await expect(message).toHaveText('Zły PIN. Wpisz jeszcze raz.'); // po 5 minutach liczenie zaczyna się od nowa

  server.mode = 'offline';
  await press('1357');
  await expect(page.getByTestId('time-clock-title')).toHaveText('Jan');
  await expect(page.getByTestId('time-clock-note')).toHaveText('Brak internetu. Odbicie wyśle się samo.');
  expect(await queue(page)).toMatchObject([{ card: 'PINHJLN', offline: true }]);
  server.mode = 'ok';
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByTestId('time-clock-waiting')).toHaveCount(0);
  expect(server.punches).toHaveLength(4);
});

test('odłączony iPad przestaje zapisywać i wraca do logowania dopiero po dotknięciu przycisku', async ({ page }) => {
  const server = await fakeServer(page);
  await openTimeClock(page);
  await expect(page.getByTestId('time-clock-connection')).toHaveText('Połączono');
  server.mode = 'revoked';
  await tap(page, '0011112222');
  await expect(tone(page)).toHaveAttribute('data-tone', 'revoked');
  await expect(page.getByText('Ten iPad został odłączony')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Ten iPad został odłączony')).toBeVisible();
  await page.getByRole('button', { name: 'Przejdź do logowania' }).click();
  await expect(page.locator('input[name="email"]')).toBeVisible();
  expect(server.punches).toHaveLength(0);
});

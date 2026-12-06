import { expect, test } from '@playwright/test';

// WAWIS 15.07 — strona wyceny dla klienta (link ?w=<kod>): treść jak w PDF, „Akceptuję”, „Mam pytanie”, po terminie.
const ENDPOINT = 'https://mock-supabase.invalid/functions/v1/quote-public';
const TOKEN = 'mockQuoteToken_abcdefghijklmnopqrstuv';
const INFO = {
  ok: true,
  state: 'open',
  company: { name: 'WaWis Chłodnictwo i Klimatyzacja Piotr Wasik', street: 'ul. Rolnicza 40', city: '42-400 Zawiercie', email: 'biuro@wawis.pl', www: 'www.wawis.pl', phone: '606 553 984', phoneHref: '+48606553984' },
  quote: {
    number: 'W/12/2026/07', issue_date: '2026-12-06', valid_until: '2026-12-20', client_name: 'Jan Kowalski', client_street: 'Leśna 1', client_city: 'Zawiercie',
    vat_mode: 'oba', intro: 'Proponowane urządzenia to klimatyzatory marki Rotenso.', scope: 'Dostawę i montaż jednostki wewnętrznej\nUruchomienie',
    discount_note: 'Rabat na urządzenia – 25%', client_notes: '', accepted_at: null, accept_note: '',
  },
  items: [
    { section_index: 0, section_title: 'ETAP I', name: 'Wykonanie instalacji klimatyzacyjnej', quantity: 10, unit: 'mb', price_net: 150 },
    { section_index: 1, section_title: 'ETAP II', name: 'Rotenso Mirai 3,5 kW', quantity: 1, unit: 'szt.', price_net: 3900 },
  ],
};

async function routeEndpoint(page, { info = INFO, acceptStatus = 200 } = {}) {
  const calls = [];
  await page.route(ENDPOINT, async (route) => {
    const request = route.request();
    const headers = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type' } });
    const body = JSON.parse(request.postData() || '{}');
    calls.push(body);
    if (body.action === 'info') return route.fulfill({ status: 200, headers, body: JSON.stringify(info) });
    if (body.action === 'accept') return route.fulfill({ status: acceptStatus, headers, body: JSON.stringify(acceptStatus === 200 ? { ok: true, acceptedAt: '2026-12-06T10:00:00Z' } : { error: 'Ta wycena jest już nieaktualna.' }) });
    if (body.action === 'question') return route.fulfill({ status: 200, headers, body: JSON.stringify({ ok: true }) });
    return route.fulfill({ status: 400, headers, body: '{}' });
  });
  return calls;
}

test.describe('@mobile 15.07: strona wyceny dla klienta', () => {
  test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' });

  test('klient widzi wycenę, akceptuje z uwagą; bez service workera i logowania', async ({ page }) => {
    const calls = await routeEndpoint(page);
    await page.goto(`/?w=${TOKEN}`);
    const root = page.getByTestId('public-quote-page');
    await expect(root).toContainText('Wycena W/12/2026/07');
    await expect(root).toContainText('Jan Kowalski');
    await expect(root).toContainText('Ważna do');
    await expect(root).toContainText('20.12.2026');
    await expect(root).toContainText('Rabat na urządzenia – 25%');
    await expect(page.getByTestId('public-quote-item')).toHaveCount(2);
    await expect(root).toContainText('Razem ETAP I:');
    await expect(page.getByTestId('public-quote-net')).toHaveText('5 400,00 zł');
    await expect(page.getByTestId('public-quote-totals')).toContainText('5 832,00 zł');
    await expect(page.getByTestId('public-quote-totals')).toContainText('6 642,00 zł');
    await expect(page.locator('input[name="email"]')).toHaveCount(0);
    expect(calls[0]).toEqual({ action: 'info', token: TOKEN, preview: false });

    await page.getByRole('button', { name: 'Akceptuję' }).click();
    const form = page.getByTestId('public-quote-accept-form');
    await form.getByLabel('Uwagi (opcjonalnie), np. dogodny termin').fill('Najlepiej po 15 grudnia');
    await form.getByRole('button', { name: /Potwierdzam akceptację/ }).click();
    await expect(page.getByTestId('public-quote-accepted')).toContainText('Wycena zaakceptowana');
    expect(calls.find((c) => c.action === 'accept')).toEqual({ action: 'accept', token: TOKEN, note: 'Najlepiej po 15 grudnia', website: '' });
    await expect(page.getByRole('button', { name: 'Akceptuję' })).toHaveCount(0);

    const registrations = await page.evaluate(async () => (await navigator.serviceWorker?.getRegistrations?.() || []).length);
    expect(registrations).toBe(0);
  });

  test('pytanie do wyceny i telefon firmy', async ({ page }) => {
    const calls = await routeEndpoint(page);
    await page.goto(`/?w=${TOKEN}`);
    await page.getByRole('button', { name: 'Mam pytanie' }).click();
    const form = page.getByTestId('public-quote-question-form');
    await expect(form.getByTestId('public-quote-call')).toHaveAttribute('href', 'tel:+48606553984');
    await form.getByRole('button', { name: 'Wyślij pytanie' }).click();
    await expect(form.getByRole('alert')).toHaveText('Wpisz pytanie.');
    await form.getByLabel('Twoje pytanie').fill('Czy można zamontować jednostkę na balkonie?');
    await form.getByLabel('Telefon do kontaktu (opcjonalnie)').fill('600 100 200');
    await form.getByRole('button', { name: 'Wyślij pytanie' }).click();
    await expect(page.getByTestId('public-quote-question-sent')).toContainText('Pytanie dotarło');
    expect(calls.find((c) => c.action === 'question')).toEqual({ action: 'question', token: TOKEN, text: 'Czy można zamontować jednostkę na balkonie?', phone: '600 100 200', website: '' });
  });

  test('15.08: oferta uproszczona — pozycje bez cen, jedna kwota', async ({ page }) => {
    await routeEndpoint(page, { info: { ...INFO, quote: { ...INFO.quote, layout: 'uproszczona', vat_mode: 'firma' },
      items: [{ section_index: 0, section_title: '', name: 'Rotenso Ukura H 7,0 kW', quantity: 1, unit: 'szt.', price_net: 5235 }] } });
    await page.goto(`/?w=${TOKEN}`);
    const item = page.getByTestId('public-quote-item');
    await expect(item).toHaveCount(1);
    await expect(item).toContainText('Rotenso Ukura H 7,0 kW');
    await expect(item).not.toContainText('zł');
    await expect(page.getByTestId('public-quote-totals')).toContainText('Koszt urządzeń wraz z montażem');
    await expect(page.getByTestId('public-quote-net')).toHaveText('5\u00a0235,00\u00a0zł');
    await expect(page.getByTestId('public-quote-totals')).toContainText('6\u00a0439,05\u00a0zł');
  });

  test('wycena po terminie — bez przycisku akceptacji; nieznany link', async ({ page }) => {
    await routeEndpoint(page, { info: { ...INFO, state: 'expired' } });
    await page.goto(`/?w=${TOKEN}`);
    await expect(page.getByTestId('public-quote-expired')).toContainText('po terminie ważności');
    await expect(page.getByRole('button', { name: 'Akceptuję' })).toHaveCount(0);

    await page.unroute(ENDPOINT);
    await page.route(ENDPOINT, (route) => route.fulfill({ status: 404, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'Nie znaleziono wyceny.' }) }));
    await page.goto(`/?w=${TOKEN.replace('mock', 'nope')}`);
    await expect(page.getByRole('alert')).toContainText('Nie znaleziono wyceny');
  });
});

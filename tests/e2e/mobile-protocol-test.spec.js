import { devices, expect, test } from '@playwright/test';
import { ADMIN, WORKER, login, resetMockSupabase } from './mock-helpers.js';

const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
const MOCK_STORE_KEY = 'klima-mock-supabase-store-v3';

test.use(iphone14);

async function openJob(page, credentials, status, client) {
  await login(page, credentials);
  await page.locator(`.statusActionButton[title="${status}"]`).click();
  await page.getByText(client, { exact: true }).click();
}

async function drawSignature(page) {
  await page.getByRole('button', { name: 'Podpis klienta', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Podpis klienta', exact: true })).toBeVisible();
  const canvas = page.locator('#protocol-test-signature');
  await expect(canvas).toBeVisible();
  const screenState = await page.locator('.protocolSignatureModal').evaluate((element) => ({
    overflow: getComputedStyle(element).overflow,
    height: Math.round(element.getBoundingClientRect().height),
    viewport: window.innerHeight,
  }));
  expect(screenState.overflow).toBe('hidden');
  expect(Math.abs(screenState.height - screenState.viewport)).toBeLessThanOrEqual(2);
  const rasterState = await canvas.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return {
      cssWidth: rect.width,
      cssHeight: rect.height,
      pixelWidth: element.width,
      pixelHeight: element.height,
      devicePixelRatio: window.devicePixelRatio,
    };
  });
  expect(rasterState.pixelWidth / rasterState.cssWidth).toBeGreaterThanOrEqual(1.9);
  expect(rasterState.pixelHeight / rasterState.cssHeight).toBeGreaterThanOrEqual(1.9);

  const box = await canvas.boundingBox();
  if (!box) throw new Error('Brak pola podpisu.');
  await page.mouse.move(box.x + 35, box.y + 95);
  await page.mouse.down();
  await page.mouse.move(box.x + 80, box.y + 50, { steps: 6 });
  await page.mouse.move(box.x + 125, box.y + 105, { steps: 6 });
  await page.mouse.move(box.x + 180, box.y + 62, { steps: 6 });
  await page.mouse.move(box.x + 245, box.y + 92, { steps: 6 });
  await page.mouse.up();
  await page.getByRole('button', { name: 'Zatwierdź podpis', exact: true }).click();
  await expect(page.getByText('Podpis klienta zapisany', { exact: true })).toBeVisible();
}

async function seedProtocolRecordForPostSaveFlow(page) {
  await page.evaluate(({ storeKey }) => {
    const store = JSON.parse(window.localStorage.getItem(storeKey) || '{}');
    store.job_protocols = [{
      id: 'mock-protocol-e2e-003',
      job_id: 'mock-job-003',
      storage_path: 'mock-job-003/protocol-e2e.pdf',
      file_name: 'wawis-protokol-test-klient-testowy-c-zakonczony-e2e.pdf',
      file_size_bytes: 65578,
      signed_at: '2026-09-14T10:00:00.000Z',
      created_at: '2026-09-14T10:00:00.000Z',
      created_by: 'mock-worker-1',
      note: 'Utrudniony dostęp do jednostki zewnętrznej. Klient poinformowany.',
    }];
    const serialized = JSON.stringify(store);
    window.localStorage.setItem(storeKey, serialized);
    window.dispatchEvent(new StorageEvent('storage', { key: storeKey, newValue: serialized }));
  }, { storeKey: MOCK_STORE_KEY });
}

test.describe('@mobile protokół i zakończenie zlecenia', () => {
  test('w poziomie przyciski podpisu są kompaktowe, a prawdziwy ekran w pionie pozostaje bez zmian', async ({ page }) => {
    await openJob(page, WORKER, 'Zakończone', 'Klient Testowy C Zakończony');
    await page.locator('.protocolTestButton').click();
    await page.getByRole('button', { name: 'Podpis klienta', exact: true }).click();
    await expect(page.locator('#protocol-test-signature')).toBeVisible();

    const portrait = await page.locator('.protocolSignatureActions').evaluate((actions) => ({
      heights: [...actions.querySelectorAll('.btn')].map((button) => button.getBoundingClientRect().height),
      orientation: matchMedia('(orientation: portrait)').matches,
    }));
    expect(portrait.orientation).toBe(true);
    expect(portrait.heights).toHaveLength(2);
    expect(portrait.heights.every((h) => h >= 51)).toBe(true);

    // W Playwright na iPhone samo przestawienie viewportu, a także CDP rotate
    // potrafią zawiesić tę aktywną sesję. Osobny iframe odtwarza *natywne*
    // media queries w przeglądarce Chromium bez naruszania trwającego podpisu.
    // Pobieramy rzeczywisty plik CSS aplikacji z Vite; nie kopiujemy reguł testowanych.
    const response = await page.request.get('/src/mobile791/components/devices/mobile-device-wizard.css?direct');
    expect(response.ok()).toBe(true);
    const css = await response.text();
    expect(css).toContain('@media (orientation: landscape) and (max-height: 600px)');

    for (const [width, height] of [[844, 390], [667, 375]]) {
      const result = await page.evaluate(async ({ stylesheet, width, height }) => {
        const frame = document.createElement('iframe');
        frame.setAttribute('title', 'WAWIS portrait/landscape responsive signature test');
        frame.style.cssText = `position:absolute;left:-9999px;top:0;width:${width}px;height:${height}px;border:0;`;
        frame.srcdoc = `<!doctype html><html lang="pl"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}${stylesheet}</style></head><body>
          <div class="protocolSignatureOverlay"><div class="protocolSignatureModal">
          <div class="protocolSignatureScreen">
          <div class="protocolSignatureHeader"><button class="protocolSignatureBack">←</button><div><h2>Podpis klienta</h2><p>Klient testowy</p></div></div>
          <p class="protocolSignatureInstruction">Proszę podpisać się palcem w białym polu. Ten ekran nie przewija się podczas podpisywania.</p>
          <div class="protocolSignatureCanvasWrap"><canvas class="protocolSignatureCanvas"></canvas></div>
          <div class="protocolSignatureActions"><button class="btn">Wyczyść podpis</button><button class="btn primary">Zatwierdź podpis</button></div>
          </div></div></div></body></html>`;
        document.body.appendChild(frame);
        try {
          await new Promise((resolve) => frame.addEventListener('load', resolve, { once: true }));
          const win = frame.contentWindow;
          const doc = frame.contentDocument;
          const buttons = [...doc.querySelectorAll('.protocolSignatureActions .btn')];
          const canvas = doc.querySelector('.protocolSignatureCanvas').getBoundingClientRect();
          const actions = doc.querySelector('.protocolSignatureActions').getBoundingClientRect();
          return {
            viewport: `${win.innerWidth}x${win.innerHeight}`,
            landscape: win.matchMedia('(orientation: landscape) and (max-height: 600px)').matches,
            buttonHeights: buttons.map((button) => button.getBoundingClientRect().height),
            buttonWidths: buttons.map((button) => button.getBoundingClientRect().width),
            canvasHeight: canvas.height,
            canvasAboveButtons: canvas.bottom <= actions.top + 2,
            controlsInViewport: buttons.every((button) => {
              const rect = button.getBoundingClientRect();
              return rect.top >= -2 && rect.bottom <= win.innerHeight + 2;
            }),
          };
        } finally {
          frame.remove();
        }
      }, { stylesheet: css, width, height });

      console.log('[PROTOCOL-1351 landscape]', JSON.stringify(result));
      expect(result.viewport).toBe(`${width}x${height}`);
      expect(result.landscape).toBe(true);
      expect(result.buttonHeights).toHaveLength(2);
      expect(result.buttonHeights.every((h) => h >= 43 && h <= 45)).toBe(true);
      expect(result.buttonWidths.every((w) => w <= 222)).toBe(true);
      expect(result.canvasHeight).toBeGreaterThanOrEqual(125);
      expect(result.canvasAboveButtons).toBe(true);
      expect(result.controlsInViewport).toBe(true);
    }

    // Sprawdzony żywy modal pozostał w pionie — nie ingerujemy w jego stan.
    await expect(page.locator('#protocol-test-signature')).toBeVisible();
    expect(await page.locator('.protocolSignatureActions .btn').count()).toBe(2);
  });

  test('pierwsza kreska po resize canvas trafia w lewą krawędź bez Wyczyść podpis', async ({ page }) => {
    await openJob(page, WORKER, 'Zakończone', 'Klient Testowy C Zakończony');
    await page.locator('.protocolTestButton').click();
    await page.getByRole('button', { name: 'Podpis klienta', exact: true }).click();
    const canvas = page.locator('#protocol-test-signature');
    await expect(canvas).toBeVisible();

    const metrics = () => canvas.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const ratio = Math.min(4, Math.max(2, devicePixelRatio || 1));
      return { cssWidth: rect.width, pixelWidth: el.width, cssHeight: rect.height,
        pixelHeight: el.height, expectedWidth: Math.round(rect.width * ratio),
        expectedHeight: Math.round(rect.height * ratio) };
    });
    // Odtwórz zmianę wymiarów (jak przy obrocie telefonu) po inicjalizacji.
    await canvas.evaluate((el) => { el.style.width = '210px'; });
    await expect.poll(async () => {
      const m = await metrics();
      return m.pixelWidth === m.expectedWidth && m.pixelHeight === m.expectedHeight;
    }).toBe(true);
    await canvas.evaluate((el) => { el.style.width = ''; });
    await expect.poll(async () => {
      const m = await metrics();
      return m.pixelWidth === m.expectedWidth && m.pixelHeight === m.expectedHeight;
    }).toBe(true);

    // Rysujemy bez użycia Wyczyść podpis i odczytujemy rzeczywiste piksele tuszu.
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box.x + 13, box.y + 45);
    await page.mouse.down();
    await page.mouse.move(box.x + 48, box.y + 65, { steps: 9 });
    await page.mouse.up();

    const firstInk = () => canvas.evaluate((el) => {
      const ctx = el.getContext('2d', { willReadFrequently: true });
      const pixels = ctx.getImageData(0, 0, el.width, el.height).data;
      let min = el.width;
      for (let y = 0; y < el.height; y += 3) for (let x = 0; x < el.width; x += 3) {
        const i = (y * el.width + x) * 4;
        if (pixels[i] < 150 && pixels[i + 1] < 150 && pixels[i + 2] < 150) min = Math.min(min, x);
      }
      return min === el.width ? null : min / (el.width / el.getBoundingClientRect().width);
    });
    await expect.poll(firstInk).toBeLessThan(35);

    // Zmiana rozmiaru po rozpoczęciu podpisu zachowuje narysowaną linię.
    await canvas.evaluate((el) => { el.style.width = '230px'; });
    await expect.poll(async () => {
      const m = await metrics();
      return m.pixelWidth === m.expectedWidth;
    }).toBe(true);
    await expect.poll(firstInk).toBeLessThan(35);
    await expect(canvas).toBeVisible();
  });

  test('14.44: podpis złożony na obróconym telefonie dostaje automatyczny obrót', async ({ page }) => {
    await openJob(page, WORKER, 'Zakończone', 'Klient Testowy C Zakończony');
    await page.locator('.protocolTestButton').click();
    await page.getByRole('button', { name: 'Podpis klienta', exact: true }).click();
    const canvas = page.locator('#protocol-test-signature');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    if (!box) throw new Error('Brak pola podpisu.');
    // Telefon obrócony w prawo: klient pisze z góry na dół, a na końcu dodaje zawijas w poprzek.
    const x = box.x + box.width / 2;
    await page.mouse.move(x - 20, box.y + 40);
    await page.mouse.down();
    for (const [dx, y] of [[25, 90], [-20, 140], [25, 190], [-20, 240], [20, 290]]) {
      await page.mouse.move(x + dx, box.y + y, { steps: 6 });
    }
    await page.mouse.up();
    await page.mouse.move(x + 40, box.y + 50);
    await page.mouse.down();
    await page.mouse.move(x + 55, box.y + 160, { steps: 6 });
    await page.mouse.move(x + 35, box.y + 280, { steps: 6 });
    await page.mouse.up();
    await page.getByRole('button', { name: 'Zatwierdź podpis', exact: true }).click();
    await expect(page.locator('#protocolSignatureRotationMode')).toHaveValue('270');
    await expect(page.getByAltText('Podgląd ułożenia podpisu na PDF')).toBeVisible();
  });

  test('pracownik nie może zakończyć bez zapisanego protokołu', async ({ page }) => {
    await openJob(page, WORKER, 'W trakcie', 'Klient Testowy B');
    await expect(page.locator('.protocolTestButton')).toBeVisible();
    const finishButton = page.getByRole('button', { name: 'Zakończ', exact: true });
    await expect(finishButton).toBeVisible();
    await expect(finishButton).toBeDisabled();
    await expect(page.locator('.protocolTestButton')).toBeDisabled();
    await expect(page.getByText(/Krok 1\/3: uzupełnij i zsynchronizuj tabliczki/)).toBeVisible();
  });

  test('pracownik tworzy protokół, wysyła go z biuro@wawis.pl i pobiera PDF', async ({ page }) => {
    await openJob(page, WORKER, 'Zakończone', 'Klient Testowy C Zakończony');
    await expect(page.locator('.workerReadOnlyNote')).toHaveText('Zakończone');
    await expect(page.locator('.protocolTestButton')).toBeVisible();

    await page.locator('.protocolTestButton').click();
    const protocolModal = page.locator('.mobileProtocolWizard');
    await expect(page.getByRole('heading', { name: 'Protokół klienta' })).toBeVisible();
    await expect(page.getByText(/Protokół można uzupełnić lub podpisać ponownie/)).toBeVisible();

    const protocolScrollState = await page.locator('.mobileProtocolWizardBody').evaluate((body) => {
      const paymentSection = body.querySelector('.protocolPaymentSection');
      const bodyRect = body.getBoundingClientRect();
      const paymentRect = paymentSection?.getBoundingClientRect();
      return {
        scrollTop: body.scrollTop,
        paymentVisible: Boolean(paymentRect && paymentRect.top < bodyRect.bottom && paymentRect.bottom > bodyRect.top),
      };
    });
    expect(protocolScrollState.scrollTop).toBeGreaterThan(0);
    expect(protocolScrollState.paymentVisible).toBe(true);

    await expect(page.locator('.protocolPaymentToggle')).toHaveCount(0);
    const paymentForm = page.locator('.protocolPaymentForm');
    await expect(paymentForm).toBeVisible();

    const paymentMethod = paymentForm.locator('select').nth(0);
    const paymentDate = paymentForm.locator('input[type="date"]');
    const paymentDateShell = paymentForm.locator('.protocolPaymentDateShell');
    const compactPaymentLayout = await paymentForm.evaluate((form) => {
      const selects = [...form.querySelectorAll('select.input')];
      const paymentMethod = selects[0];
      const methodField = form.querySelector('.protocolPaymentMethodField');
      const amountField = form.querySelector('.protocolPaymentAmountField');
      const amountInput = form.querySelector('input[inputmode="decimal"]');
      const date = form.querySelector('input[type="date"]');
      const dateShell = form.querySelector('.protocolPaymentDateShell');
      const formRect = form.getBoundingClientRect();
      const methodRect = paymentMethod?.getBoundingClientRect();
      const methodFieldRect = methodField?.getBoundingClientRect();
      const amountFieldRect = amountField?.getBoundingClientRect();
      const amountInputRect = amountInput?.getBoundingClientRect();
      const dateRect = date?.getBoundingClientRect();
      const dateShellRect = dateShell?.getBoundingClientRect();
      return {
        selectHeights: selects.map((element) => element.getBoundingClientRect().height),
        selectFontSizes: selects.map((element) => parseFloat(getComputedStyle(element).fontSize)),
        paymentMethodHeight: methodRect?.height ?? 0,
        methodFieldWidth: methodFieldRect?.width ?? 0,
        amountFieldWidth: amountFieldRect?.width ?? 0,
        amountInputWidth: amountInputRect?.width ?? 0,
        methodFieldBottom: methodFieldRect?.bottom ?? 0,
        amountFieldTop: amountFieldRect?.top ?? 0,
        dateShellWidth: dateShellRect?.width ?? 0,
        dateShellHeight: dateShellRect?.height ?? 0,
        dateHeight: dateRect?.height ?? 0,
        dateFontSize: date ? parseFloat(getComputedStyle(date).fontSize) : 0,
        methodFitsHorizontally: Boolean(methodFieldRect && methodFieldRect.left >= formRect.left - 1 && methodFieldRect.right <= formRect.right + 1),
        amountFitsHorizontally: Boolean(amountFieldRect && amountFieldRect.left >= formRect.left - 1 && amountFieldRect.right <= formRect.right + 1),
        dateFitsHorizontally: Boolean(dateShellRect && dateShellRect.left >= formRect.left - 1 && dateShellRect.right <= formRect.right + 1),
        nativeDateFitsShell: Boolean(dateRect && dateShellRect && dateRect.left >= dateShellRect.left - 1 && dateRect.right <= dateShellRect.right + 1 && dateRect.top >= dateShellRect.top - 1 && dateRect.bottom <= dateShellRect.bottom + 1),
      };
    });
    expect(compactPaymentLayout.selectHeights.every((height) => height <= 39)).toBe(true);
    expect(compactPaymentLayout.selectFontSizes.every((size) => size <= 16)).toBe(true);
    expect(Math.abs(compactPaymentLayout.methodFieldWidth - compactPaymentLayout.amountFieldWidth)).toBeLessThanOrEqual(1);
    expect(compactPaymentLayout.amountFieldTop).toBeGreaterThanOrEqual(compactPaymentLayout.methodFieldBottom);
    expect(compactPaymentLayout.amountInputWidth).toBeGreaterThan(0);
    expect(Math.abs(compactPaymentLayout.dateShellWidth - compactPaymentLayout.methodFieldWidth)).toBeLessThanOrEqual(1);
    expect(Math.abs(compactPaymentLayout.dateShellHeight - compactPaymentLayout.paymentMethodHeight)).toBeLessThanOrEqual(1);
    expect(compactPaymentLayout.dateShellHeight).toBeLessThanOrEqual(39);
    expect(compactPaymentLayout.dateHeight).toBeLessThanOrEqual(39);
    expect(compactPaymentLayout.dateFontSize).toBeLessThanOrEqual(16);
    expect(compactPaymentLayout.methodFitsHorizontally).toBe(true);
    expect(compactPaymentLayout.amountFitsHorizontally).toBe(true);
    expect(compactPaymentLayout.dateFitsHorizontally).toBe(true);
    expect(compactPaymentLayout.nativeDateFitsShell).toBe(true);
    await expect(paymentMethod).toBeVisible();
    await expect(paymentForm.locator('select')).toHaveCount(1);
    await expect(paymentForm.getByText('Rodzaj', { exact: true })).toHaveCount(0);
    await expect(paymentDateShell).toBeVisible();
    await expect(paymentDate).toBeVisible();
    await expect(paymentMethod).toHaveValue('');
    await paymentMethod.selectOption('cash');
    await paymentForm.locator('input[inputmode="decimal"]').fill('1000');

    const protocolNote = 'Utrudniony dostęp do jednostki zewnętrznej. Klient poinformowany.';
    const addNoteButton = page.getByRole('button', { name: /Dodaj uwagę/ });
    await expect(addNoteButton).toBeVisible();
    await addNoteButton.click();
    const noteInput = page.locator('.protocolNoteInput');
    await expect(noteInput).toBeVisible();
    await noteInput.fill(protocolNote);
    await expect(page.locator('.protocolNoteCounter')).toHaveText(`${protocolNote.length}/300`);

    // Nowy wygląd: model bez mocy, nazwa jednostki z numerem nawet dla pojedynczego urządzenia.
    await expect(protocolModal.getByText('LG Mock', { exact: true }).first()).toBeVisible();
    await expect(protocolModal.getByText('LG Mock 3.5 kW', { exact: true })).toHaveCount(0);
    await expect(protocolModal.locator('.protocolTestDeviceType').first()).toHaveText('Jednostka Z · urządzenie 1');
    const deviceVisual = await protocolModal.locator('.protocolTestDeviceRow').first().evaluate((row) => {
      const badge = row.querySelector('strong');
      const serial = row.querySelector('.protocolTestDeviceSerial');
      const badgeRect = badge?.getBoundingClientRect();
      return {
        badgeWidth: badgeRect?.width || 0,
        serialWhiteSpace: serial ? getComputedStyle(serial).whiteSpace : '',
        serialWidth: serial?.clientWidth || 0,
        serialScrollWidth: serial?.scrollWidth || 0,
      };
    });
    expect(deviceVisual.badgeWidth).toBeGreaterThan(0);
    expect(deviceVisual.badgeWidth).toBeLessThanOrEqual(36);
    expect(deviceVisual.serialWhiteSpace).toBe('nowrap');
    expect(deviceVisual.serialScrollWidth).toBeLessThanOrEqual(deviceVisual.serialWidth + 1);
    await expect(protocolModal.getByText('Zapisana w systemie', { exact: true })).toHaveCount(0);
    await expect(protocolModal.getByText('STATUS', { exact: true })).toHaveCount(0);
    await expect(protocolModal.getByText(/S\/N: Brak numeru seryjnego/).first()).toBeVisible();
    await expect(page.getByText('MOCK-LG-003', { exact: true })).toHaveCount(0);
    await drawSignature(page);

    // Backendowy zapis insert/select/single jest osobno sprawdzany przez smoke-mobile-protocol-save.
    // W pełnym E2E stabilizujemy istniejący rekord, aby sprawdzić ekran po zapisie,
    // wysyłkę e-mail i pobieranie bez ograniczenia uproszczonego klienta mock.
    await seedProtocolRecordForPostSaveFlow(page);
    await page.getByRole('button', { name: 'Zapisz protokół' }).click();

    await expect(page.getByRole('button', { name: 'Drukuj lub wyślij', exact: true })).toBeVisible();
    await expect(page.getByText(/Protokół podpisany i zapisany/).first()).toBeVisible();

    // Odtwarzamy realny scenariusz z iPhone'a: zapisany protokół jest zamykany i otwierany ponownie.
    // Przy ponownym otwarciu istniejący mechanizm ustawia widok na dolnej części protokołu.
    await page.locator('.mobileDeviceWizardClose').click();
    await expect(page.getByRole('heading', { name: 'Protokół klienta' })).toHaveCount(0);
    // 15.60: świeży podpis na zakończonym montażu → pytanie o wysłanie; „Nie teraz” oddaje stronę bez blokady.
    const emailPrompt = page.locator('.wawisProtocolEmailPrompt1560');
    await expect(emailPrompt.getByRole('heading', { name: 'Wysłać protokół do klienta?' })).toBeVisible();
    await emailPrompt.getByRole('button', { name: 'Nie teraz' }).click();
    await expect(emailPrompt).toHaveCount(0);
    const pageLockAfterProtocolClose = await page.evaluate(() => ({
      bodyPosition: document.body.style.position,
      bodyOverflow: document.body.style.overflow,
      bodyTop: document.body.style.top,
      rootOverflow: document.documentElement.style.overflow,
      rootOverscroll: document.documentElement.style.overscrollBehavior,
    }));
    expect(pageLockAfterProtocolClose.bodyPosition).not.toBe('fixed');
    expect(pageLockAfterProtocolClose.bodyOverflow).not.toBe('hidden');
    expect(pageLockAfterProtocolClose.bodyTop).not.toMatch(/^-\d+px$/);
    expect(pageLockAfterProtocolClose.rootOverflow).not.toBe('hidden');
    expect(pageLockAfterProtocolClose.rootOverscroll).not.toBe('none');
    await page.locator('.protocolTestButton').click();
    await expect(page.getByRole('button', { name: 'Drukuj lub wyślij', exact: true })).toBeVisible();
    await expect(page.locator('.protocolNoteReadOnly')).toHaveText(protocolNote);

    const editProtocolButton = page.getByRole('button', { name: 'Uzupełnij protokół', exact: true });
    const scrollSetup = await page.locator('.mobileProtocolWizardBody').evaluate((body) => {
      // Fixture E2E ma krótsze dane niż zgłoszony protokół z iPhone'a.
      // Zmniejszamy wyłącznie wysokość właściwego wewnętrznego scroll-containera,
      // żeby odtworzyć realny zapas przewijania bez przewijania strony pod modalem.
      body.style.setProperty('flex', '0 0 420px', 'important');
      body.style.setProperty('height', '420px', 'important');
      body.style.setProperty('min-height', '0', 'important');
      body.style.setProperty('max-height', '420px', 'important');
      body.style.setProperty('overflow-y', 'auto', 'important');
      body.scrollTop = 0;
      return { maxScroll: Math.max(0, body.scrollHeight - body.clientHeight) };
    });
    expect(scrollSetup.maxScroll).toBeGreaterThan(44);
    // Kliknięcie przez DOM nie uruchamia pomocniczego auto-scroll Playwrighta,
    // więc test mierzy wyłącznie przewinięcie wykonywane przez samą aplikację.
    await editProtocolButton.evaluate((button) => button.click());
    await expect(page.getByRole('button', { name: 'Podpis klienta', exact: true })).toBeVisible();
    await expect(page.locator('.protocolNoteInput')).toHaveValue(protocolNote);
    await expect.poll(async () => page.locator('.protocolWizardModal').evaluate((modal) => {
      const confirmation = [...modal.querySelectorAll('.protocolTestSection')]
        .find((section) => section.querySelector('h3')?.textContent?.includes('Potwierdzenie klienta'));
      const footer = modal.querySelector('.mobileDeviceWizardFooter');
      if (!confirmation || !footer) return -999;
      const confirmationRect = confirmation.getBoundingClientRect();
      const footerRect = footer.getBoundingClientRect();
      return Math.round(footerRect.top - confirmationRect.bottom);
    })).toBeGreaterThanOrEqual(10);
    await expect.poll(async () => page.locator('.protocolWizardModal').evaluate((modal) => {
      const confirmation = [...modal.querySelectorAll('.protocolTestSection')]
        .find((section) => section.querySelector('h3')?.textContent?.includes('Potwierdzenie klienta'));
      const footer = modal.querySelector('.mobileDeviceWizardFooter');
      if (!confirmation || !footer) return 999;
      const confirmationRect = confirmation.getBoundingClientRect();
      const footerRect = footer.getBoundingClientRect();
      return Math.round(footerRect.top - confirmationRect.bottom);
    })).toBeLessThanOrEqual(24);
    await page.locator('.mobileProtocolWizardBody').evaluate((body) => {
      body.style.removeProperty('flex');
      body.style.removeProperty('height');
      body.style.removeProperty('min-height');
      body.style.removeProperty('max-height');
      body.style.removeProperty('overflow-y');
      body.scrollTop = 0;
    });

    await page.locator('.mobileDeviceWizardClose').evaluate((button) => button.click());
    await expect(page.getByRole('heading', { name: 'Protokół klienta' })).toHaveCount(0);
    await page.locator('.protocolTestButton').click();
    await expect(page.getByRole('button', { name: 'Drukuj lub wyślij', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Drukuj lub wyślij', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Drukuj protokół', exact: true })).toBeVisible();
    await expect.poll(async () => page.locator('.protocolOutputActions').evaluate((section) => {
      const sectionRect = section.getBoundingClientRect();
      const footerRect = document.querySelector('.mobileProtocolWizard .mobileDeviceWizardFooter')?.getBoundingClientRect();
      return sectionRect.bottom <= (footerRect?.top ?? window.innerHeight) + 2;
    })).toBe(true);
    await expect(page.getByRole('button', { name: 'Wyślij z biuro@wawis.pl', exact: true })).toBeVisible();
    await expect(page.getByText('Do: klient.c@example.test', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Wyślij z biuro@wawis.pl', exact: true }).click();
    await expect(page.getByText('Protokół został wysłany z biuro@wawis.pl do klient.c@example.test.', { exact: true })).toBeVisible();

    const store = await page.evaluate(() => window.__KLIMA_MOCK_SUPABASE__?.getStore?.());
    expect(store.jobs.find((job) => job.id === 'mock-job-003')?.status).toBe('Zakończone');
    expect(store.job_protocols).toHaveLength(1);
    expect(store.job_protocols[0].job_id).toBe('mock-job-003');
    expect(store.job_protocols[0].note).toBe(protocolNote);
    expect(store.job_protocol_email_log).toHaveLength(1);
    expect(store.job_protocol_email_log[0].sender_email).toBe('biuro@wawis.pl');
    expect(store.job_protocol_email_log[0].recipient_email).toBe('klient.c@example.test');
    expect(store.job_protocol_email_log[0].sent_by).toBe('mock-worker-1');

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Zapisz PDF w telefonie', exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^wawis-protokol-test-klient-testowy-c-zakonczony-.*\.pdf$/);
    await download.saveAs('test-results/wawis-protokol-v979-worker.pdf');
  });

  test('administrator na telefonie widzi zablokowany protokół do czasu dodania tabliczek', async ({ page }) => {
    await resetMockSupabase(page);
    await openJob(page, ADMIN, 'W trakcie', 'Klient Testowy B');
    await expect(page.locator('.protocolTestButton')).toBeVisible();
    await expect(page.locator('.protocolTestButton')).toBeDisabled();

    await page.getByRole('button', { name: 'Zamknij', exact: true }).click();
    await page.locator('.statusActionButton[title="Zakończone"]').click();
    await page.getByText('Klient Testowy C Zakończony', { exact: true }).click();
    await expect(page.locator('.protocolTestButton')).toBeVisible();
  });
});

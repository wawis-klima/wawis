// WAWIS 15.32 (audyt 17.12.2026) — pasek „Nie dostajesz powiadomień o nowych montażach” na telefonie.
// Powód: u Krystiana od 8.10 serwer wysłał 34 powiadomienia na stary telefon i żadne się nie wyświetliło,
// a na telefonie, którego używa, przełącznik „PUSH” był wyłączony — mały i łatwy do przeoczenia.
// Środowisko testowe nie ma klucza PUSH (VITE_WEB_PUSH_PUBLIC_KEY), więc tylko ten test podstawia klucz testowy
// w module push-subscriptions.js serwowanym przez serwer deweloperski i udaje aplikację z ekranu początkowego.
// Bez tego (jak we wszystkich pozostałych testach) pasek się nie pokazuje — sprawdza to ostatni test.
// Stan zgody na powiadomienia ustawia każdy test sam: Chromium bez okna (CI, headless shell) zawsze zgłasza „denied”,
// także po context.grantPermissions — wynik nie może zależeć od przeglądarki testowej.
import { devices, expect, test } from '@playwright/test';
import { WORKER, login } from './mock-helpers.js';

const { defaultBrowserType: _defaultBrowserType, ...iphone14 } = devices['iPhone 14'];
test.use(iphone14);

const TEST_VAPID_KEY = 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';

async function preparePush(page, { vapid = true, standalone = true, permission = 'default' } = {}) {
  if (vapid) {
    await page.route('**/src/mobile791/modules/push-subscriptions.js*', async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      const patched = body.replace(
        'export const WEB_PUSH_PUBLIC_KEY = String(env.VITE_WEB_PUSH_PUBLIC_KEY || "").trim();',
        `export const WEB_PUSH_PUBLIC_KEY = ${JSON.stringify(TEST_VAPID_KEY)};`,
      );
      if (patched === body) throw new Error('Nie znaleziono deklaracji WEB_PUSH_PUBLIC_KEY w module PUSH');
      await route.fulfill({ response, body: patched });
    });
  }
  await page.addInitScript(({ standaloneMode, forcedPermission }) => {
    window.__pushPermissionRequests = 0;
    if (standaloneMode) {
      const original = window.matchMedia.bind(window);
      window.matchMedia = (query) => {
        if (String(query).includes('display-mode: standalone')) {
          return { matches: true, media: query, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } };
        }
        return original(query);
      };
    }
    if (forcedPermission && typeof Notification !== 'undefined') {
      Object.defineProperty(Notification, 'permission', { configurable: true, get: () => forcedPermission });
    }
    if (typeof Notification !== 'undefined') {
      const originalRequest = Notification.requestPermission?.bind(Notification);
      Notification.requestPermission = async (...args) => {
        window.__pushPermissionRequests += 1;
        return originalRequest ? originalRequest(...args).catch(() => 'default') : 'default';
      };
    }
  }, { standaloneMode: standalone, forcedPermission: permission });
}

async function bannerGeometry(page) {
  return page.evaluate(() => {
    const banner = document.querySelector('[data-testid="push-off-banner"]');
    const toolbar = document.querySelector('.wawisOneLineToolbar');
    const firstCard = document.querySelector('.mobileJobCard, .jobCard, [data-job-id]');
    const button = banner.querySelector('[data-testid="push-off-banner-enable"]');
    const b = banner.getBoundingClientRect();
    const t = toolbar.getBoundingClientRect();
    const overlaps = (r1, r2) => !(r1.right <= r2.left || r2.right <= r1.left || r1.bottom <= r2.top || r2.bottom <= r1.top);
    let buttonHit = null;
    if (button) {
      const r = button.getBoundingClientRect();
      const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      buttonHit = Boolean(el && button.contains(el));
    }
    return {
      inViewport: b.left >= 0 && b.right <= window.innerWidth + 0.5 && b.top >= 0,
      belowToolbar: b.top >= t.bottom - 0.5,
      overlapsToolbar: overlaps(b, t),
      overlapsFirstCard: firstCard ? overlaps(b, firstCard.getBoundingClientRect()) : false,
      horizontalScroll: document.documentElement.scrollWidth > window.innerWidth + 1,
      buttonHit,
      buttonHeight: button ? Math.round(button.getBoundingClientRect().height) : null,
    };
  });
}

for (const dark of [false, true]) {
  test(`@mobile 15.32 PUSH wyłączony: pasek z przyciskiem „Włącz” pod paskiem narzędzi${dark ? ' (ciemny)' : ''}`, async ({ page }) => {
    await preparePush(page);
    await login(page, WORKER);
    if (dark) await page.getByTestId('theme-toggle').click();
    const banner = page.getByTestId('push-off-banner');
    await expect(banner).toBeVisible();
    await expect(banner).toHaveAttribute('data-kind', 'off');
    await expect(banner).toContainText('Nie dostajesz powiadomień o nowych montażach');
    // Pasek mówi to samo co przełącznik: PUSH wyłączony.
    await expect(page.locator('.wawisPushMini')).toHaveAttribute('aria-pressed', 'false');
    const g = await bannerGeometry(page);
    expect(g.inViewport, 'pasek na ekranie').toBe(true);
    expect(g.belowToolbar, 'pasek pod paskiem narzędzi').toBe(true);
    expect(g.overlapsToolbar).toBe(false);
    expect(g.overlapsFirstCard, 'pasek nie zasłania listy').toBe(false);
    expect(g.horizontalScroll, 'bez przewijania w bok').toBe(false);
    expect(g.buttonHit, '„Włącz” na wierzchu i klikalny').toBe(true);
    expect(g.buttonHeight, 'przycisk co najmniej 44 px (Apple)').toBeGreaterThanOrEqual(44);
    // „Włącz” uruchamia tę samą drogę co przełącznik: prośba o zgodę systemową z gestu użytkownika.
    await page.getByTestId('push-off-banner-enable').click();
    await expect.poll(() => page.evaluate(() => window.__pushPermissionRequests)).toBeGreaterThan(0);
  });
}

test('@mobile 15.32 PUSH zablokowany w ustawieniach: pasek z instrukcją, bez przycisku', async ({ page }) => {
  await preparePush(page, { permission: 'denied' });
  await login(page, WORKER);
  const banner = page.getByTestId('push-off-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toHaveAttribute('data-kind', 'denied');
  await expect(banner).toContainText('Ustawieniach telefonu');
  await expect(page.getByTestId('push-off-banner-enable')).toHaveCount(0);
});

for (const permission of ['default', 'denied']) {
  test(`@mobile 15.32 aplikacja otwarta w przeglądarce, nie z ekranu początkowego: pasek z instrukcją (zgoda ${permission})`, async ({ page }) => {
    await preparePush(page, { standalone: false, permission });
    await login(page, WORKER);
    const banner = page.getByTestId('push-off-banner');
    await expect(banner).toBeVisible();
    await expect(banner).toHaveAttribute('data-kind', 'install');
    await expect(banner).toContainText('ekranie początkowym');
    await expect(page.getByTestId('push-off-banner-enable')).toHaveCount(0);
  });
}

test('@mobile 15.32 PUSH włączony (zgoda systemowa): bez paska', async ({ page }) => {
  await preparePush(page, { permission: 'granted' });
  await login(page, WORKER);
  await expect(page.locator('.wawisPushMini')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('push-off-banner')).toHaveCount(0);
});

test('@mobile 15.32 bez klucza PUSH w konfiguracji (jak w pozostałych testach): bez paska', async ({ page }) => {
  await preparePush(page, { vapid: false });
  await login(page, WORKER);
  await expect(page.locator('.wawisPushMini')).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.getByTestId('push-off-banner')).toHaveCount(0);
});

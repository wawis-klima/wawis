import { devices, expect, test } from '@playwright/test';
import { ADMIN, WORKER, loginWithoutReset, resetMockSupabase } from './mock-helpers.js';

const { defaultBrowserType: _ignored, ...iphone14 } = devices['iPhone 14'];
test.use(iphone14);

async function openList(page, role = WORKER, status = 'W trakcie', name = 'Klient Testowy B') {
  await resetMockSupabase(page);
  await loginWithoutReset(page, role);
  await page.locator('.statusActionButton[title="' + status + '"]').click();
  const card = page.locator('.mobileJobCard').filter({ hasText: name }).first();
  await expect(card).toBeVisible();
  return card;
}

test.describe('@mobile WAWIS 13.09 — płynne szczegóły całej karty', () => {
  test('pracownik: naprawdę animuje wysokość otwierania i zamykania całych szczegółów', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const card = await openList(page);
    // 15.58: wysokość mierzona w każdej klatce w samej przeglądarce. Wcześniej test czekał 150 ms i pytał o wysokość z zewnątrz —
    // na obciążonym serwerze CI odpowiedź przychodziła pod koniec animacji (837,5 z 838,2 px) i test losowo nie przechodził.
    await page.evaluate(() => {
      window.__cardMotion = [];
      const sample = () => {
        const panel = document.querySelector('.wawisInlineJobMotion');
        window.__cardMotion.push(panel ? { height: panel.getBoundingClientRect().height, open: panel.classList.contains('isOpen'), details: Boolean(panel.querySelector('.mobileInlineJobDetails')) } : null);
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    // Klatki w trakcie ruchu: widać część wysokości, a szczegóły są w tym czasie zamontowane.
    const framesInMotion = (open, full) => page.evaluate(([isOpen, height]) => new Set(window.__cardMotion
      .filter((item) => item && item.open === isOpen && item.details && item.height > 1 && item.height < height - 2)
      .map((item) => Math.round(item.height))).size, [open, full]);
    await card.locator('.mobileJobCardButton').click();
    const wrapper = page.locator('.wawisInlineJobMotion').first();
    await expect(wrapper).toBeVisible();
    await expect(wrapper).toHaveClass(/isOpen/);
    const duration = await wrapper.evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(duration).toContain('0.52s');
    await expect(wrapper.locator('.mobileInlineJobDetails')).toBeVisible();
    await wrapper.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished.catch(() => null))));
    const fullyOpen = await wrapper.evaluate((el) => el.getBoundingClientRect().height);
    expect(fullyOpen).toBeGreaterThan(100);
    expect(await framesInMotion(true, fullyOpen), 'otwieranie: kilka pośrednich wysokości').toBeGreaterThanOrEqual(3);

    await card.locator('.mobileJobCardButton').click();
    await expect(card.locator('.mobileJobCardButton')).toHaveAttribute('aria-expanded', 'false');
    // Panel znika dopiero po animacji: w trakcie zamykania szczegóły są nadal zamontowane i mają malejącą wysokość.
    await expect(page.locator('.mobileInlineJobDetails')).toHaveCount(0);
    expect(await framesInMotion(false, fullyOpen), 'zamykanie: kilka pośrednich wysokości').toBeGreaterThanOrEqual(3);
    await card.locator('.mobileJobCardButton').click();
    await expect(page.locator('.mobileInlineJobDetails')).toBeVisible();
  });

  test('administrator: Zakończone rozwija się i chowa zarówno z karty jak z przycisku Zamknij', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const card = await openList(page, ADMIN, 'Zakończone', 'Klient Testowy C Zakończony');
    await card.locator('.mobileJobCardButton').click();
    const details = page.locator('.mobileInlineJobDetails');
    await expect(details).toBeVisible();
    await page.getByRole('button', { name: 'Zamknij', exact: true }).click();
    const wrapper = page.locator('.wawisInlineJobMotion');
    await expect(wrapper).toHaveAttribute('aria-hidden', 'true');
    await expect(wrapper.locator('.mobileInlineJobDetails')).toHaveCount(1);
    await expect(details).toHaveCount(0);
    await card.locator('.mobileJobCardButton').click();
    await expect(details).toBeVisible();
  });

  test('iOS Ogranicz ruch: animacja wyłączona, otwieranie i zamykanie nadal działa', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const card = await openList(page);
    await card.locator('.mobileJobCardButton').click();
    const wrapper = page.locator('.wawisInlineJobMotion');
    await expect(wrapper).toBeVisible();
    const durations = await wrapper.evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(durations.split(',').every((duration) => duration.trim() === '0s')).toBe(true);
    await card.locator('.mobileJobCardButton').click();
    await expect(page.locator('.mobileInlineJobDetails')).toHaveCount(0);
  });
});

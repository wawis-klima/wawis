// WAWIS 15.33 (audyt 17.12.2026, laptop 1366×768) — szczegóły montażu w widoku obok listy (panel do ok. 540 px):
//  1) nagłówek: siatka z tytułem brała szerokość od rzędu „Faktura VAT · Płatność · Wystaw fakturę” (ok. 580 px),
//     więc tytuł klienta wchodził pod „Edytuj / Zamknij”, a „Wystaw fakturę” wypadał poza panel (ucięty) —
//     przy KAŻDEJ szerokości ekranu, bo panel obok listy nie jest szerszy niż ok. 540 px;
//  2) protokół: „Wyślij klientowi” nie mieścił się w jednej z trzech równych kolumn;
//  3) karta urządzenia: kolumna „Tabliczka” miała ok. 50 px — etykieta „TABLICZKA” wchodziła na „STATUS”,
//     a „URZĄDZENIE 1” i „SINGLE-SPLIT” łamały się w pół.
// Rozmiar liter bez zmian (decyzja właściciela 20.11.2026).
import { expect, test } from '@playwright/test';
import { ADMIN, login } from './mock-helpers.js';

async function openJob(page, { width, height, dark = false, status, row }) {
  await page.setViewportSize({ width, height });
  await login(page, ADMIN);
  if (dark) {
    await page.getByRole('button', { name: /Tryb ciemny/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  }
  await page.getByRole('button', { name: /^Montaże$/ }).click();
  await page.getByRole('button', { name: status }).first().click();
  await page.getByRole('table').getByText(row, { exact: true }).click();
  await expect(page.locator('.desktopJobsDetailsPane')).toBeVisible();
}

// Prostokąty tekstu (Range), nie pudełka elementów — wykrywa tekst, który wychodzi poza swój element.
const GEOMETRY_HELPERS = `
  const rectsOf = (el) => { const r = document.createRange(); r.selectNodeContents(el); return [...r.getClientRects()].filter((x) => x.width > 1 && x.height > 1); };
  const intersects = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
  const hit = (el) => { const b = el.getBoundingClientRect(); const found = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return Boolean(found && el.contains(found)); };
  const lines = (el) => new Set(rectsOf(el).map((r) => Math.round(r.top))).size;
`;

for (const view of [
  { width: 1366, height: 768, dark: false },
  { width: 1366, height: 768, dark: true },
  { width: 1280, height: 800, dark: false },
  { width: 1920, height: 1000, dark: false },
]) {
  test(`15.33 szczegóły zakończonego montażu ${view.width}×${view.height}${view.dark ? ' (ciemny)' : ''}: „Wystaw fakturę” w panelu, tytuł nie pod przyciskami, protokół bez uciętych przycisków`, async ({ page }) => {
    await openJob(page, { ...view, status: /Zakończone/, row: 'Klient Testowy C Zakończony' });
    const invoiceButton = page.getByRole('button', { name: 'Wystaw fakturę' });
    await expect(invoiceButton).toBeVisible();
    await expect(page.getByRole('button', { name: 'Wyślij klientowi' })).toBeVisible();

    const geometry = await page.evaluate(`(() => {
      ${GEOMETRY_HELPERS}
      const pane = document.querySelector('.desktopJobsDetailsPane').getBoundingClientRect();
      const card = document.querySelector('.jobDetailsPanelCard').getBoundingClientRect();
      const invoice = document.querySelector('.desktopFakturowniaButtonV1210');
      const inv = invoice.getBoundingClientRect();
      const title = document.querySelector('.jobDetailsStickyTitle');
      const quick = [...document.querySelectorAll('.jobDetailsQuickActions .btn')];
      const titleUnderButtons = quick.some((btn) => rectsOf(title).some((r) => intersects(r, btn.getBoundingClientRect())));
      const outsidePane = [...document.querySelectorAll('.jobDetailsStickyBar button, .jobDetailsStickyBar .desktopPaymentMethodChip, .desktopJobProtocolActions .btn')]
        .filter((el) => { const b = el.getBoundingClientRect(); return b.right > Math.min(pane.right, card.right) + 1 || b.left < card.left - 1; })
        .map((el) => el.innerText.trim());
      const clippedText = [...document.querySelectorAll('.jobDetailsStickyBar button, .desktopJobProtocolActions .btn')]
        .filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.innerText.trim());
      return {
        invoiceInside: inv.left >= card.left - 1 && inv.right <= Math.min(pane.right, card.right) + 1,
        invoiceHit: hit(invoice),
        titleUnderButtons,
        outsidePane,
        clippedText,
        docHScroll: document.documentElement.scrollWidth > window.innerWidth,
      };
    })()`);
    expect(geometry.invoiceInside, '„Wystaw fakturę” w całości w panelu').toBe(true);
    expect(geometry.invoiceHit, '„Wystaw fakturę” widoczny i klikalny (hit-test)').toBe(true);
    expect(geometry.titleUnderButtons, 'tytuł klienta nie wchodzi pod „Edytuj / Zamknij”').toBe(false);
    expect(geometry.outsidePane, 'przyciski nagłówka i protokołu w panelu').toEqual([]);
    expect(geometry.clippedText, 'tekst przycisków nie wychodzi poza przycisk').toEqual([]);
    expect(geometry.docHScroll, 'brak poziomego przewijania strony').toBe(false);
  });
}

for (const view of [
  { width: 1366, height: 768, dark: false },
  { width: 1366, height: 768, dark: true },
  { width: 1920, height: 1000, dark: false },
]) {
  test(`15.33 karta urządzenia ${view.width}×${view.height}${view.dark ? ' (ciemny)' : ''}: „Tabliczka” nie wchodzi na „Status”, nagłówek karty bez łamania`, async ({ page }) => {
    await openJob(page, { ...view, status: /W trakcie/, row: 'Klient Testowy B' });
    const card = page.locator('.desktopJobDeviceCard').first();
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator('.desktopDeviceUnitMetaLabel', { hasText: 'Tabliczka' }).first()).toBeVisible();

    const geometry = await page.evaluate(`(() => {
      ${GEOMETRY_HELPERS}
      const cardEl = document.querySelector('.desktopJobDeviceCard');
      const overlaps = [];
      for (const row of cardEl.querySelectorAll('.desktopDeviceUnitRow')) {
        const texts = [...row.querySelectorAll('.desktopDeviceUnitMetaLabel, .desktopDeviceNameplateMissing, .desktopDeviceNameplateOpen, .desktopDeviceOcrMeta > :not(.desktopDeviceUnitMetaLabel)')];
        for (let i = 0; i < texts.length; i += 1) for (let j = i + 1; j < texts.length; j += 1) {
          if (texts[i].contains(texts[j]) || texts[j].contains(texts[i])) continue;
          if (rectsOf(texts[i]).some((a) => rectsOf(texts[j]).some((b) => intersects(a, b)))) overlaps.push(texts[i].innerText.trim() + ' × ' + texts[j].innerText.trim());
        }
      }
      const header = cardEl.querySelector('.desktopJobDeviceCardHeader > div');
      const cardBox = cardEl.getBoundingClientRect();
      const outside = [...cardEl.querySelectorAll('button, .desktopJobDeviceTypeBadge')]
        .filter((el) => { const b = el.getBoundingClientRect(); return b.width > 0 && (b.right > cardBox.right + 1 || b.left < cardBox.left - 1); })
        .map((el) => el.innerText.trim());
      return {
        overlaps,
        unitLabelLines: lines(header.querySelector('span')),
        typeLines: lines(header.querySelector('strong')),
        outside,
      };
    })()`);
    expect(geometry.overlaps, 'etykiety i wartości w wierszu urządzenia nie nachodzą na siebie').toEqual([]);
    expect(geometry.unitLabelLines, '„Urządzenie 1” w jednej linii').toBe(1);
    expect(geometry.typeLines, '„Single-split” w jednej linii').toBe(1);
    expect(geometry.outside, 'przyciski karty w karcie').toEqual([]);
  });
}

// Wspólne kroki testów rysowania po zdjęciu (15.57). „Zdjęcie” to narysowana, wymyślona ściana z zegarem.
import { expect } from '@playwright/test';

export async function openJobB(page) {
  await page.locator('.statusActionButton[title="W trakcie"]').click();
  await page.getByText('Klient Testowy B', { exact: true }).click();
  await expect(page.getByText('Galeria', { exact: true })).toBeVisible();
}

export async function wallPhoto(page, { width = 1200, height = 1600 } = {}) {
  const base64 = await page.evaluate(([w, h]) => {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#d9d2c3'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i += 1) { ctx.fillStyle = i % 2 ? '#d3ccbd' : '#dfd8c9'; ctx.fillRect((i * 7919) % w, (i * 104729) % h, 9, 9); }
    ctx.fillStyle = '#8a7a63'; ctx.fillRect(0, h * 0.94, w, h * 0.06);
    ctx.fillStyle = '#a58f70'; ctx.fillRect(w * 0.04, h * 0.45, w * 0.17, h * 0.49);
    ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.arc(w * 0.62, h * 0.17, Math.min(w, h) * 0.07, 0, 7); ctx.fill();
    ctx.strokeStyle = '#4b4438'; ctx.lineWidth = 8; ctx.stroke();
    return canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
  }, [width, height]);
  return { name: 'sciana.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(base64, 'base64') };
}

export async function addWallPhoto(page, size) {
  await page.locator('.photoUploadBtnGallery input[type="file"]').setInputFiles(await wallPhoto(page, size));
  await expect(page.locator('.thumbCard')).toHaveCount(1);
  await expect(page.locator('.photoUploadStatus')).toHaveCount(0, { timeout: 15_000 });
}

export async function canvasPoint(canvas, x, y) {
  const box = await canvas.boundingBox();
  return { x: box.x + box.width * x, y: box.y + box.height * y };
}

/** Prawdziwy dotyk przez protokół przeglądarki (Chromium); `secondFinger` dokłada drugi palec w połowie linii. */
export async function drawWithFinger(page, canvas, path, { secondFinger = false } = {}) {
  const points = [];
  for (const [x, y] of path) points.push(await canvasPoint(canvas, x, y));
  if (page.context().browser()?.browserType().name() !== 'chromium') {
    // WebKit nie ma CDP — ta sama droga zdarzeń wskaźnika, tylko z myszy.
    await page.mouse.move(points[0].x, points[0].y);
    await page.mouse.down();
    for (const point of points.slice(1)) await page.mouse.move(point.x, point.y, { steps: 5 });
    await page.mouse.up();
    return;
  }
  const session = await page.context().newCDPSession(page);
  const other = { ...(await canvasPoint(canvas, 0.5, 0.9)), id: 2 };
  const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  await send('touchStart', [{ ...points[0], id: 1 }]);
  for (let i = 1; i < points.length; i += 1) {
    if (secondFinger && i === 1) await send('touchStart', [{ ...points[0], id: 1 }, other]);
    for (let step = 1; step <= 5; step += 1) {
      const at = { x: points[i - 1].x + ((points[i].x - points[i - 1].x) * step) / 5, y: points[i - 1].y + ((points[i].y - points[i - 1].y) * step) / 5, id: 1 };
      await send('touchMove', secondFinger ? [at, other] : [at]);
    }
  }
  await send('touchEnd', []);
  await session.detach();
}

/** Czy warstwa rysowania pokazuje coś w danym miejscu (po dwóch klatkach — tyle trwa zaplanowane przerysowanie). */
export async function isDrawnAt(canvas, x, y) {
  return canvas.evaluate(async (element, [px, py]) => {
    await new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); });
    return element.getContext('2d').getImageData(Math.round(px * element.width), Math.round(py * element.height), 1, 1).data[3] > 0;
  }, [x, y]);
}

/** Ile niebieskich punktów jest w pliku — zaznaczenie i uchwyt mają zostać tylko na ekranie. */
export async function bluePixels(page) {
  await expect.poll(() => page.locator('.photoDrawPhoto img').evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  return page.locator('.photoDrawPhoto img').evaluate((image) => {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let count = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i + 2] > 170 && data[i] < 90) count += 1;
    return count;
  });
}

/** Kolory w pliku zdjęcia otwartego w edytorze (sam obraz z serwera, bez warstwy rysowania). */
export async function photoPixels(page, points) {
  await expect.poll(() => page.locator('.photoDrawPhoto img').evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  return page.locator('.photoDrawPhoto img').evaluate((image, list) => {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    return list.map(([x, y]) => {
      const [r, g, b] = ctx.getImageData(Math.round(x * canvas.width), Math.round(y * canvas.height), 1, 1).data;
      const kind = r > 180 && g < 90 && b < 90 ? 'czerwony' : b > 170 && r < 90 ? 'niebieski' : 'inny';
      return { r, g, b, kind };
    });
  }, points);
}

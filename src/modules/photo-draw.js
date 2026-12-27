// WAWIS 15.57 — rysowanie po zdjęciu montażu (właściciel 27.12.2026): zamiast opisywać „tam gdzie zegar, do boku
// i 2 metry w dół”, rysuje się palcem na zdjęciu, gdzie wisi jednostka i którędy idą rury.
// Kształty mają współrzędne 0–1 względem zdjęcia, a jedna funkcja (paintDrawing) rysuje je i na ekranie, i w pliku —
// zapisane zdjęcie wygląda dokładnie tak, jak podgląd. Oryginał zostaje; rysunek jest nowym zdjęciem montażu.

export const LINE_TOOLS = Object.freeze([
  { key: 'rura', label: 'Rura', legend: 'rura', color: '#e5322d', casing: '#ffffff' },
  { key: 'skropliny', label: 'Skropliny', legend: 'skropliny', color: '#1677e0', casing: '#ffffff' },
  { key: 'prad', label: 'Prąd', legend: 'prąd', color: '#ffc400', casing: '#1f2937' },
]);
export const MARK_TOOLS = Object.freeze([
  { key: 'otwor', label: 'Otwór' },
  { key: 'jednostka', label: 'Jednostka' },
  { key: 'agregat', label: 'Agregat' },
  { key: 'napis', label: 'Napis' },
]);
export const DRAW_TEXT_MAX = 40;
export const DRAW_MAX_SIDE_PX = 1800;
export const DRAW_JPEG_QUALITY = 0.9;

const LINES = new Map(LINE_TOOLS.map((tool) => [tool.key, tool]));
const BOXES = { jednostka: { label: 'Jednostka', w: 0.3, h: 0.1 }, agregat: { label: 'Agregat', w: 0.2, h: 0.16 } };
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const INK = '#1f2937';

export const isLineTool = (tool) => LINES.has(tool);
const clamp01 = (value) => Math.min(1, Math.max(0, Number(value) || 0));
const longSide = (width, height) => Math.max(1, width, height);

/** Czy na tym zdjęciu można rysować: zwykłe zdjęcie, już na serwerze, i wolno dodawać zdjęcia do montażu. */
export function canDrawOnPhoto({ photo, storagePath, canModify, localPhoto = false }) {
  if (!canModify || localPhoto || !photo?.id || !storagePath) return false;
  return String(photo.photo_kind || '').trim().toLowerCase() !== 'nameplate' && !/\/nameplates\//i.test(storagePath);
}

/** Punkt palca → miejsce na zdjęciu (0–1). Palec poza zdjęciem trzyma się krawędzi. */
export function pointFromClient(clientX, clientY, rect) {
  return { x: clamp01((clientX - rect.left) / rect.width), y: clamp01((clientY - rect.top) / rect.height) };
}

const gap = (a, b, width, height) => Math.hypot((a.x - b.x) * width, (a.y - b.y) * height);

/** Wygładzenie drżącej linii (Ramer–Douglas–Peucker): zostają załamania trasy, znika drżenie palca. */
export function simplifyPath(points, width, height, tolerance = 0.011) {
  if (points.length < 3) return points.slice();
  const limit = tolerance * longSide(width, height);
  const keep = new Uint8Array(points.length);
  keep[0] = 1; keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [from, to] = stack.pop();
    const ax = points[from].x * width, ay = points[from].y * height;
    const dx = points[to].x * width - ax, dy = points[to].y * height - ay;
    const length2 = dx * dx + dy * dy;
    let farthest = 0, index = -1;
    for (let i = from + 1; i < to; i += 1) {
      const px = points[i].x * width - ax, py = points[i].y * height - ay;
      const t = length2 ? Math.min(1, Math.max(0, (px * dx + py * dy) / length2)) : 0;
      const distance = Math.hypot(px - t * dx, py - t * dy);
      if (distance > farthest) { farthest = distance; index = i; }
    }
    if (farthest > limit && index > 0) { keep[index] = 1; stack.push([from, index], [index, to]); }
  }
  return points.filter((_, index) => keep[index]);
}

export function normalizeDrawText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, DRAW_TEXT_MAX);
}

/** Kształt w trakcie rysowania. `points` — kolejne miejsca palca. */
export function draftShape({ tool, points, text = '', width, height }) {
  if (!points?.length) return null;
  const first = points[0], last = points[points.length - 1];
  if (isLineTool(tool)) return { type: 'line', tool, points };
  if (tool === 'otwor') return { type: 'hole', x: last.x, y: last.y };
  if (tool === 'napis') {
    const label = normalizeDrawText(text);
    return label ? { type: 'text', text: label, x: last.x, y: last.y } : null;
  }
  const box = BOXES[tool];
  if (!box) return null;
  // Dotknięcie stawia ramkę w zwykłym rozmiarze, przeciągnięcie — w rozmiarze zaznaczonym palcem.
  if (gap(first, last, width, height) < 0.05 * longSide(width, height)) {
    const w = Math.min(0.9, (box.w * longSide(width, height)) / width), h = Math.min(0.9, (box.h * longSide(width, height)) / height);
    return { type: 'box', tool, w, h, x: Math.min(1 - w, Math.max(0, last.x - w / 2)), y: Math.min(1 - h, Math.max(0, last.y - h / 2)) };
  }
  const min = 0.03 * longSide(width, height);
  return {
    type: 'box', tool,
    x: Math.min(first.x, last.x), y: Math.min(first.y, last.y),
    w: Math.max(Math.abs(first.x - last.x), min / width), h: Math.max(Math.abs(first.y - last.y), min / height),
  };
}

/** Gotowy kształt po podniesieniu palca albo null (dotknięcie narzędziem do linii, pusty napis). */
export function finishShape(input) {
  const shape = draftShape(input);
  if (shape?.type !== 'line') return shape;
  const { width, height } = input;
  let length = 0;
  for (let i = 1; i < shape.points.length; i += 1) length += gap(shape.points[i - 1], shape.points[i], width, height);
  if (length < 0.03 * longSide(width, height)) return null;
  return { ...shape, points: simplifyPath(shape.points, width, height) };
}

function strokeLine(ctx, shape, width, height, unit) {
  const tool = LINES.get(shape.tool);
  if (!tool || shape.points.length < 2) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [color, size] of [[tool.casing, 0.0165], [tool.color, 0.0105]]) {
    ctx.beginPath();
    shape.points.forEach((point, index) => (index ? ctx.lineTo(point.x * width, point.y * height) : ctx.moveTo(point.x * width, point.y * height)));
    ctx.strokeStyle = color;
    ctx.lineWidth = size * unit;
    ctx.stroke();
  }
}

function fitFont(ctx, text, size, maxWidth, minSize) {
  let current = size;
  ctx.font = `700 ${current}px ${FONT}`;
  const wide = ctx.measureText(text).width;
  if (wide > maxWidth) { current = Math.max(minSize, (current * maxWidth) / wide); ctx.font = `700 ${current}px ${FONT}`; }
  return current;
}

function paintBox(ctx, shape, width, height, unit) {
  const x = shape.x * width, y = shape.y * height, w = shape.w * width, h = shape.h * height;
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.0065 * unit;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitFont(ctx, BOXES[shape.tool].label, 0.034 * unit, w * 0.9, 0.018 * unit);
  ctx.fillText(BOXES[shape.tool].label, x + w / 2, y + h / 2);
}

function paintHole(ctx, shape, width, height, unit) {
  const x = shape.x * width, y = shape.y * height, radius = 0.024 * unit;
  for (const [color, size] of [['#ffffff', 0.014], [INK, 0.0075]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = size * unit;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.moveTo(x - radius * 0.5, y - radius * 0.5); ctx.lineTo(x + radius * 0.5, y + radius * 0.5);
    ctx.moveTo(x + radius * 0.5, y - radius * 0.5); ctx.lineTo(x - radius * 0.5, y + radius * 0.5);
    ctx.stroke();
  }
}

function paintTag(ctx, text, x, y, width, height, unit) {
  const pad = 0.014 * unit;
  const size = fitFont(ctx, text, 0.036 * unit, width * 0.92 - pad * 2, 0.02 * unit);
  const w = Math.min(width, ctx.measureText(text).width + pad * 2), h = size * 1.25 + pad;
  const left = Math.min(width - w, Math.max(0, x - w / 2)), top = Math.min(height - h, Math.max(0, y - h / 2));
  ctx.fillStyle = INK;
  ctx.fillRect(left, top, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, left + w / 2, top + h / 2);
}

/** Objaśnienie kolorów w rogu — tylko dla linii, które są na rysunku. */
export function legendFor(shapes) {
  const used = new Set(shapes.filter((shape) => shape.type === 'line').map((shape) => shape.tool));
  return LINE_TOOLS.filter((tool) => used.has(tool.key));
}

function paintLegend(ctx, shapes, width, height, unit) {
  const items = legendFor(shapes);
  if (!items.length) return;
  const size = 0.028 * unit, pad = 0.012 * unit, line = 0.05 * unit, space = 0.022 * unit;
  ctx.font = `700 ${size}px ${FONT}`;
  const widths = items.map((item) => line + pad * 0.6 + ctx.measureText(item.legend).width);
  const total = widths.reduce((sum, value) => sum + value, 0) + space * (items.length - 1) + pad * 2;
  const ratio = Math.min(1, (width * 0.98) / total);
  const h = (size * 1.3 + pad) * ratio;
  ctx.fillStyle = 'rgba(17,24,39,0.82)';
  ctx.fillRect(0, height - h, total * ratio, h);
  ctx.font = `700 ${size * ratio}px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let x = pad * ratio;
  items.forEach((item, index) => {
    ctx.strokeStyle = item.color;
    ctx.lineWidth = 0.0105 * unit * ratio;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 0.006 * unit * ratio, height - h / 2); ctx.lineTo(x + (line - 0.006 * unit) * ratio, height - h / 2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(item.legend, x + (line + pad * 0.6) * ratio, height - h / 2);
    x += (widths[index] + space) * ratio;
  });
}

/** Rysunek na płótnie o wymiarach zdjęcia. Ramki pod liniami, napisy na wierzchu — nic się nie zasłania. */
export function paintDrawing(ctx, shapes, width, height) {
  const unit = longSide(width, height);
  for (const shape of shapes) if (shape.type === 'box') paintBox(ctx, shape, width, height, unit);
  for (const shape of shapes) if (shape.type === 'line') strokeLine(ctx, shape, width, height, unit);
  for (const shape of shapes) if (shape.type === 'hole') paintHole(ctx, shape, width, height, unit);
  for (const shape of shapes) if (shape.type === 'text') paintTag(ctx, shape.text, shape.x * width, shape.y * height, width, height, unit);
  paintLegend(ctx, shapes, width, height, unit);
}

export function outputSize(width, height) {
  const scale = Math.min(1, DRAW_MAX_SIDE_PX / longSide(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Zdjęcie z rysunkiem jako plik JPG — dalej idzie tą samą drogą, co zdjęcie z galerii. */
export async function createDrawingFile({ image, shapes, now = new Date() }) {
  const size = outputSize(image.naturalWidth, image.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Nie udało się przygotować zdjęcia z rysunkiem.');
  ctx.drawImage(image, 0, 0, size.width, size.height);
  paintDrawing(ctx, shapes, size.width, size.height);
  const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', DRAW_JPEG_QUALITY); });
  canvas.width = 0; canvas.height = 0; // Safari: od razu zwalnia pamięć płótna.
  if (!blob?.size) throw new Error('Nie udało się przygotować zdjęcia z rysunkiem.');
  return new File([blob], `rysunek-${now.toISOString().replace(/[:.]/g, '-')}.jpg`, { type: 'image/jpeg', lastModified: now.getTime() });
}

/** Pełne zdjęcie z serwera jako obraz gotowy do rysowania. Zwraca też funkcję sprzątającą. */
export async function loadPhotoForDrawing({ supabase, storagePath, timeoutMs = 30000 }) {
  let timer = null;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Zdjęcie wczytuje się zbyt długo. Sprawdź internet i spróbuj ponownie.')), timeoutMs); });
  try {
    const { data, error } = await Promise.race([supabase.storage.from('job-photos').download(storagePath), timeout]);
    if (error || !data?.size) throw new Error('Nie udało się wczytać zdjęcia. Sprawdź internet i spróbuj ponownie.');
    const url = URL.createObjectURL(data);
    const image = await Promise.race([new Promise((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Nie udało się otworzyć tego zdjęcia.'));
      element.src = url;
    }), timeout]).catch((loadError) => { URL.revokeObjectURL(url); throw loadError; });
    return { image, url, release: () => URL.revokeObjectURL(url) };
  } finally {
    clearTimeout(timer);
  }
}

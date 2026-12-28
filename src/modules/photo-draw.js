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
// 15.58: tryb „Przesuń” — chwyta element, który już jest na zdjęciu, zamiast dokładać następny.
export const MOVE_TOOL = 'przesun';
export const DRAW_TEXT_MAX = 40;
export const DRAW_MAX_SIDE_PX = 1800;
export const DRAW_JPEG_QUALITY = 0.9;

const LINES = new Map(LINE_TOOLS.map((tool) => [tool.key, tool]));
const BOXES = { jednostka: { label: 'Jednostka', w: 0.3, h: 0.1 }, agregat: { label: 'Agregat', w: 0.2, h: 0.16 } };
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const INK = '#1f2937';
const SELECT = '#1677e0';
const BOX_MIN = { w: 0.12, h: 0.05 }; // najmniejsza ramka, w której napis jest jeszcze czytelny (część dłuższego boku)
const HOLE_RADIUS = 0.024;

export const isLineTool = (tool) => LINES.has(tool);
const clampTo = (value, min, max) => Math.min(max, Math.max(min, value));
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

/** Odległość punktu (względem początku odcinka) od odcinka o wektorze dx, dy. */
function toSegment(px, py, dx, dy) {
  const length2 = dx * dx + dy * dy;
  const t = length2 ? clampTo((px * dx + py * dy) / length2, 0, 1) : 0;
  return Math.hypot(px - t * dx, py - t * dy);
}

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
    let farthest = 0, index = -1;
    for (let i = from + 1; i < to; i += 1) {
      const distance = toSegment(points[i].x * width - ax, points[i].y * height - ay, dx, dy);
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
  const last = points[points.length - 1];
  if (isLineTool(tool)) return { type: 'line', tool, points };
  if (tool === 'otwor') return { type: 'hole', x: last.x, y: last.y };
  if (tool === 'napis') {
    const label = normalizeDrawText(text);
    return label ? { type: 'text', text: label, x: last.x, y: last.y } : null;
  }
  const box = BOXES[tool];
  if (!box) return null;
  // 15.58: ramka ma zwykły rozmiar i jedzie za palcem; rozmiar zmienia się potem rogiem (resizeShape).
  const w = Math.min(0.9, (box.w * longSide(width, height)) / width), h = Math.min(0.9, (box.h * longSide(width, height)) / height);
  return { type: 'box', tool, w, h, x: clampTo(last.x - w / 2, 0, 1 - w), y: clampTo(last.y - h / 2, 0, 1 - h) };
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
  // 15.58: napis nigdy nie wychodzi poza ramkę — ani na szerokość, ani na wysokość.
  fitFont(ctx, BOXES[shape.tool].label, Math.min(0.034 * unit, h * 0.7), w * 0.88, 0.012 * unit);
  ctx.fillText(BOXES[shape.tool].label, x + w / 2, y + h / 2);
}

function paintHole(ctx, shape, width, height, unit) {
  const x = shape.x * width, y = shape.y * height, radius = HOLE_RADIUS * unit;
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

/** Miejsce napisu na zdjęciu (zawsze w całości widoczne). Ustawia też czcionkę. */
function tagRect(ctx, text, x, y, width, height, unit) {
  const pad = 0.014 * unit;
  const size = fitFont(ctx, text, 0.036 * unit, width * 0.92 - pad * 2, 0.02 * unit);
  const w = Math.min(width, ctx.measureText(text).width + pad * 2), h = size * 1.25 + pad;
  return { left: clampTo(x - w / 2, 0, width - w), top: clampTo(y - h / 2, 0, height - h), w, h };
}

function paintTag(ctx, text, x, y, width, height, unit) {
  const { left, top, w, h } = tagRect(ctx, text, x, y, width, height, unit);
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

// --- 15.58: chwytanie tego, co już narysowane (właściciel 28.12.2026: „chcę ją przesunąć, to się powielają”) ---

/** Obrys elementu w pikselach płótna: left, top, w, h. */
export function shapeBounds(ctx, shape, width, height) {
  const unit = longSide(width, height);
  if (shape.type === 'box') return { left: shape.x * width, top: shape.y * height, w: shape.w * width, h: shape.h * height };
  if (shape.type === 'text') return tagRect(ctx, shape.text, shape.x * width, shape.y * height, width, height, unit);
  if (shape.type === 'hole') { const r = HOLE_RADIUS * unit; return { left: shape.x * width - r, top: shape.y * height - r, w: r * 2, h: r * 2 }; }
  const xs = shape.points.map((point) => point.x * width), ys = shape.points.map((point) => point.y * height);
  const left = Math.min(...xs), top = Math.min(...ys);
  return { left, top, w: Math.max(...xs) - left, h: Math.max(...ys) - top };
}

const matchesTool = (shape, tool) => tool === MOVE_TOOL
  || (tool === 'otwor' && shape.type === 'hole') || (tool === 'napis' && shape.type === 'text') || (shape.type === 'box' && shape.tool === tool);

/**
 * Który element jest pod palcem (indeks albo -1). W trybie „Przesuń” każdy, przy innym narzędziu tylko tego samego rodzaju:
 * otwór można postawić na jednostce, ale druga jednostka na jednostce to zawsze próba przesunięcia tej pierwszej.
 */
export function hitShape(ctx, shapes, point, { tool, selected = -1, width, height }) {
  const px = point.x * width, py = point.y * height;
  const inside = (shape, pad) => { const b = shapeBounds(ctx, shape, width, height); return px >= b.left - pad && px <= b.left + b.w + pad && py >= b.top - pad && py <= b.top + b.h + pad; };
  const onLine = (shape, pad) => shape.points.some((to, i) => i > 0 && toSegment(
    px - shape.points[i - 1].x * width, py - shape.points[i - 1].y * height,
    (to.x - shape.points[i - 1].x) * width, (to.y - shape.points[i - 1].y) * height,
  ) <= pad);
  const hit = (shape, pad) => matchesTool(shape, tool) && (shape.type === 'line' ? onLine(shape, pad) : inside(shape, pad));
  if (shapes[selected] && hit(shapes[selected], 10)) return selected;
  // Od wierzchu rysunku: napisy, otwory, ramki, linie; na końcu ramki trafione tuż obok krawędzi.
  for (const [type, pad] of [['text', 8], ['hole', 14], ['box', 2], ['line', 16], ['box', 12]]) {
    for (let i = shapes.length - 1; i >= 0; i -= 1) if (shapes[i].type === type && hit(shapes[i], pad)) return i;
  }
  return -1;
}

/** Element przesunięty o tyle, o ile przesunął się palec; zawsze w całości na zdjęciu. */
export function moveShape(ctx, shape, from, to, width, height) {
  const dx = to.x - from.x, dy = to.y - from.y;
  if (shape.type === 'line') {
    const xs = shape.points.map((point) => point.x), ys = shape.points.map((point) => point.y);
    const mx = clampTo(dx, -Math.min(...xs), 1 - Math.max(...xs)), my = clampTo(dy, -Math.min(...ys), 1 - Math.max(...ys));
    return { ...shape, points: shape.points.map((point) => ({ x: point.x + mx, y: point.y + my })) };
  }
  if (shape.type === 'box') return { ...shape, x: clampTo(shape.x + dx, 0, 1 - shape.w), y: clampTo(shape.y + dy, 0, 1 - shape.h) };
  // Napis i otwór: liczymy od miejsca, w którym element widać (napis przy krawędzi jest dosunięty do środka).
  const b = shapeBounds(ctx, shape, width, height);
  const halfW = b.w / 2 / width, halfH = b.h / 2 / height;
  return { ...shape, x: clampTo(b.left / width + halfW + dx, halfW, 1 - halfW), y: clampTo(b.top / height + halfH + dy, halfH, 1 - halfH) };
}

/** Uchwyt zmiany rozmiaru przy prawym dolnym rogu ramki, w pikselach płótna. */
export function resizeHandle(shape, width, height, scale = 1) {
  if (shape?.type !== 'box') return null;
  const edge = 13 * scale;
  return { x: clampTo((shape.x + shape.w) * width + 7 * scale, edge, width - edge), y: clampTo((shape.y + shape.h) * height + 7 * scale, edge, height - edge) };
}

export function isOnResizeHandle(shape, point, width, height) {
  const handle = resizeHandle(shape, width, height);
  return Boolean(handle) && Math.hypot(point.x * width - handle.x, point.y * height - handle.y) <= 20;
}

export function resizeShape(shape, from, to, width, height) {
  const unit = longSide(width, height);
  const minW = Math.min(1 - shape.x, (BOX_MIN.w * unit) / width), minH = Math.min(1 - shape.y, (BOX_MIN.h * unit) / height);
  return { ...shape, w: clampTo(shape.w + to.x - from.x, minW, 1 - shape.x), h: clampTo(shape.h + to.y - from.y, minH, 1 - shape.y) };
}

/** Zaznaczenie widać tylko na ekranie — nigdy nie trafia do pliku (createDrawingFile go nie woła). */
export function paintSelection(ctx, shape, width, height, scale = 1) {
  const b = shapeBounds(ctx, shape, width, height), pad = 6 * scale;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  for (const [color, size, dash] of [['#ffffff', 4, []], [SELECT, 2, [6 * scale, 4 * scale]]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = size * scale;
    ctx.setLineDash(dash);
    ctx.strokeRect(b.left - pad, b.top - pad, b.w + pad * 2, b.h + pad * 2);
  }
  ctx.setLineDash([]);
  const handle = resizeHandle(shape, width, height, scale);
  if (!handle) return;
  ctx.beginPath();
  ctx.arc(handle.x, handle.y, 10 * scale, 0, Math.PI * 2);
  ctx.fillStyle = SELECT;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5 * scale;
  ctx.stroke();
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

// WAWIS 15.58 — właściciel 28.12.2026: „biorę jednostkę i chcę ją przesunąć, to się powielają”.
// Chwytanie, przesuwanie, zmiana rozmiaru i napis w ramce. Prawdziwy dotyk: E2E mobile-photo-draw-move-v1558.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { finishShape, hitShape, isOnResizeHandle, MOVE_TOOL, moveShape, paintDrawing, resizeHandle, resizeShape, shapeBounds } from '../src/modules/photo-draw.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const W = 330, H = 440; // zdjęcie w pionie, tak jak widać je na telefonie
const texts = [];
let font = '10px';
const width = (text) => text.length * Number(/([\d.]+)px/.exec(font)[1]) * 0.6;
const ctx = new Proxy({}, {
  set(_, key, value) { if (key === 'font') font = value; return true; },
  get(_, key) {
    if (key === 'measureText') return (text) => ({ width: width(text) });
    if (key === 'fillText') return (text, x, y) => texts.push({ text, x, y, w: width(text), size: Number(/([\d.]+)px/.exec(font)[1]) });
    return () => {};
  },
});
const at = (x, y) => ({ x, y });
const put = (tool, x, y, text) => finishShape({ tool, text, points: [at(x, y)], width: W, height: H });
const hit = (shapes, point, tool, selected) => hitShape(ctx, shapes, point, { tool, selected, width: W, height: H });

// --- Kto jest pod palcem ---
const unit = put('jednostka', 0.5, 0.3), outdoor = put('agregat', 0.5, 0.8), hole = put('otwor', 0.6, 0.3), note = put('napis', 0.2, 0.5, 'strych');
const pipe = { type: 'line', tool: 'rura', points: [at(0.5, 0.3), at(0.5, 0.6), at(0.9, 0.6)] };
const all = [unit, outdoor, hole, note, pipe];
assert.equal(hit(all, at(0.4, 0.3), MOVE_TOOL), 0);
assert.equal(hit(all, at(0.5, 0.31), MOVE_TOOL), 0, 'na jednostce wygrywa jednostka, nie rura, która się na niej zaczyna');
assert.equal(hit(all, at(0.5, 0.8), MOVE_TOOL), 1);
assert.equal(hit(all, at(0.6, 0.3), MOVE_TOOL), 2, 'otwór leży na wierzchu');
assert.equal(hit(all, at(0.2, 0.5), MOVE_TOOL), 3);
assert.equal(hit(all, at(0.7, 0.62), MOVE_TOOL), 4, 'w cienką linię nie trzeba celować co do piksela');
assert.equal(hit(all, at(0.05, 0.05), MOVE_TOOL), -1);
// Narzędzie chwyta tylko swój rodzaj: druga jednostka na jednostce to próba przesunięcia, ale otwór na jednostce wolno postawić.
assert.equal(hit(all, at(0.4, 0.3), 'jednostka'), 0);
assert.equal(hit(all, at(0.4, 0.3), 'agregat'), -1);
assert.equal(hit(all, at(0.4, 0.3), 'otwor'), -1);
assert.equal(hit(all, at(0.5, 0.8), 'agregat'), 1);
assert.equal(hit([unit, { ...unit }], at(0.5, 0.3), MOVE_TOOL), 1, 'z dwóch nałożonych — ta na wierzchu');
assert.equal(hit([unit, { ...unit }], at(0.5, 0.3), MOVE_TOOL, 0), 0, 'zaznaczona nie traci chwytu na rzecz innej');

// --- Przesuwanie: o tyle, co palec, i nigdy poza zdjęcie ---
const moved = moveShape(ctx, unit, at(0.4, 0.3), at(0.45, 0.5), W, H);
assert.ok(Math.abs(moved.x - unit.x - 0.05) < 1e-9 && Math.abs(moved.y - unit.y - 0.2) < 1e-9);
assert.deepEqual([moved.w, moved.h, moved.tool], [unit.w, unit.h, 'jednostka']);
const line = moveShape(ctx, pipe, at(0.5, 0.5), at(0.4, 0.6), W, H);
line.points.forEach((point, i) => assert.ok(Math.abs(point.x - pipe.points[i].x + 0.1) < 1e-9 && Math.abs(point.y - pipe.points[i].y - 0.1) < 1e-9));
for (const shape of all) {
  for (const target of [at(0, 0), at(1, 1), at(0, 1), at(1, 0)]) {
    const b = shapeBounds(ctx, moveShape(ctx, shape, at(0.5, 0.5), target, W, H), W, H);
    assert.ok(b.left >= -1e-6 && b.top >= -1e-6 && b.left + b.w <= W + 1e-6 && b.top + b.h <= H + 1e-6, `${shape.type} zostaje w całości na zdjęciu`);
  }
}
// Napis postawiony przy krawędzi jest widoczny w środku — przesuwanie zaczyna się od miejsca, w którym go widać.
const edge = put('napis', 1, 0.5, 'za szafą po lewej');
const before = shapeBounds(ctx, edge, W, H), after = shapeBounds(ctx, moveShape(ctx, edge, at(0.8, 0.5), at(0.75, 0.5), W, H), W, H);
assert.ok(Math.abs(before.left - after.left - 0.05 * W) < 1e-6, 'bez martwego przesuwu przy krawędzi');

// --- Rozmiar ---
assert.equal(resizeHandle(note, W, H), null);
const handle = resizeHandle(unit, W, H);
assert.equal(isOnResizeHandle(unit, at(handle.x / W, handle.y / H), W, H), true);
assert.equal(isOnResizeHandle(unit, at(0.5, 0.3), W, H), false, 'środek ramki przesuwa');
assert.equal(isOnResizeHandle(undefined, at(0.5, 0.3), W, H), false);
const corner = resizeHandle(moveShape(ctx, unit, at(0, 0), at(1, 1), W, H), W, H);
assert.ok(corner.x <= W - 10 && corner.y <= H - 10, 'uchwyt przy krawędzi zdjęcia daje się złapać');
const bigger = resizeShape(unit, at(0.7, 0.35), at(0.75, 0.5), W, H);
assert.ok(bigger.w > unit.w && bigger.h > unit.h && bigger.x === unit.x && bigger.y === unit.y);

// --- Napis mieści się w ramce przy każdym rozmiarze (na zrzutach właściciela wychodził poza wąską ramkę) ---
for (const base of [unit, outdoor]) {
  for (const target of [at(-1, -1), at(-1, 1), at(1, -1), at(0, -0.02), at(1, 1)]) {
    const box = resizeShape(base, at(0, 0), target, W, H);
    assert.ok(box.x + box.w <= 1 + 1e-9 && box.y + box.h <= 1 + 1e-9);
    texts.length = 0;
    paintDrawing(ctx, [box], W, H);
    assert.equal(texts.length, 1);
    assert.ok(texts[0].w <= box.w * W && texts[0].size <= box.h * H, `${base.tool}: napis w ramce ${Math.round(box.w * W)}×${Math.round(box.h * H)}`);
    assert.ok(texts[0].size >= 5, 'napis nadal czytelny');
  }
}

// --- Zaznaczenie tylko na ekranie ---
const logic = read('src/modules/photo-draw.js');
const file = logic.slice(logic.indexOf('export async function createDrawingFile'), logic.indexOf('/** Pełne zdjęcie z serwera'));
assert.match(file, /paintDrawing\(ctx, shapes/);
assert.doesNotMatch(file, /paintSelection\(/);
assert.doesNotMatch(logic.slice(logic.indexOf('export function paintDrawing'), logic.indexOf('// --- 15.58')), /paintSelection/);

console.log('OK: 15.58 przesuwanie elementów rysunku — chwytanie, granice zdjęcia, rozmiar i napis w ramce.');

// WAWIS 15.57 — rysowanie po zdjęciu montażu (właściciel 27.12.2026: „Tylko rysowanie”).
// Reguły kształtów, kolejność malowania, uprawnienia i droga zapisu. Prawdziwy dotyk i zapisany plik: testy E2E.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  canDrawOnPhoto, DRAW_MAX_SIDE_PX, DRAW_TEXT_MAX, draftShape, finishShape, legendFor, LINE_TOOLS, loadPhotoForDrawing, MARK_TOOLS,
  normalizeDrawText, outputSize, paintDrawing, pointFromClient, simplifyPath,
} from '../src/modules/photo-draw.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const W = 1200, H = 1600;
const near = (a, b, tolerance = 0.02) => Math.abs(a - b) <= tolerance;

// --- Palec → zdjęcie, także poza krawędzią ---
const rect = { left: 100, top: 50, width: 300, height: 400 };
assert.deepEqual(pointFromClient(250, 250, rect), { x: 0.5, y: 0.5 });
assert.deepEqual(pointFromClient(0, 900, rect), { x: 0, y: 1 });

// --- Drżący palec: trasa „w dół i w bok” zostaje jednym załamaniem; prawdziwe zakręty nie znikają ---
const shaky = [];
for (let i = 0; i <= 40; i += 1) shaky.push({ x: 0.3 + Math.sin(i * 12.9) * 0.005, y: 0.2 + i * 0.0125 });
for (let i = 1; i <= 40; i += 1) shaky.push({ x: 0.3 + i * 0.01, y: 0.7 + Math.sin(i * 7.7) * 0.004 });
const clean = finishShape({ tool: 'rura', points: shaky, width: W, height: H });
assert.equal(clean.type, 'line');
assert.ok(clean.points.length <= 4, `zostało ${clean.points.length} punktów`);
assert.ok(clean.points.some((point) => near(point.x, 0.3) && near(point.y, 0.7)), 'zakręt zostaje');
assert.deepEqual([clean.points[0], clean.points.at(-1)], [shaky[0], shaky.at(-1)], 'początek i koniec bez zmian');
const steps = [[0.1, 0.1], [0.1, 0.4], [0.4, 0.4], [0.4, 0.7], [0.8, 0.7]].map(([x, y]) => ({ x, y }));
assert.deepEqual(simplifyPath(steps, W, H), steps, 'schodki: każdy zakręt zostaje');
const circle = Array.from({ length: 60 }, (_, i) => ({ x: 0.5 + Math.cos(i / 9.4) * 0.2, y: 0.5 + Math.sin(i / 9.4) * 0.15 }));
assert.ok(simplifyPath(circle, W, H).length >= 8, 'łuk zostaje łukiem');
assert.equal(simplifyPath([{ x: 0, y: 0 }, { x: 1, y: 1 }], W, H).length, 2);
assert.equal(finishShape({ tool: 'rura', points: [{ x: 0.5, y: 0.5 }], width: W, height: H }), null, 'dotknięcie nie zostawia kropki');
assert.equal(finishShape({ tool: 'rura', points: [{ x: 0.5, y: 0.5 }, { x: 0.505, y: 0.503 }], width: W, height: H }), null);

// --- Znaki ---
assert.deepEqual(finishShape({ tool: 'otwor', points: [{ x: 0.2, y: 0.2 }, { x: 0.4, y: 0.6 }], width: W, height: H }), { type: 'hole', x: 0.4, y: 0.6 }, 'otwór ląduje tam, gdzie palec się podniósł');
for (const tool of ['jednostka', 'agregat']) {
  for (const corner of [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 0.5, y: 0.5 }]) {
    const box = finishShape({ tool, points: [corner], width: W, height: H });
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.w <= 1 + 1e-9 && box.y + box.h <= 1 + 1e-9, 'ramka po dotknięciu mieści się na zdjęciu');
    assert.ok(box.w * W > 40 && box.h * H > 40);
  }
}
const dragged = finishShape({ tool: 'agregat', points: [{ x: 0.8, y: 0.9 }, { x: 0.5, y: 0.6 }], width: W, height: H });
assert.ok(near(dragged.x, 0.5, 1e-9) && near(dragged.y, 0.6, 1e-9) && near(dragged.w, 0.3, 1e-9) && near(dragged.h, 0.3, 1e-9), 'przeciągnięcie w dowolną stronę zaznacza rozmiar');
assert.ok(finishShape({ tool: 'jednostka', points: [{ x: 0.1, y: 0.5 }, { x: 0.5, y: 0.5 }], width: W, height: H }).h > 0, 'płaskie przeciągnięcie nie daje ramki o wysokości 0');
assert.equal(normalizeDrawText('  2 m \n w  dół '), '2 m w dół');
assert.equal(normalizeDrawText('x'.repeat(90)).length, DRAW_TEXT_MAX);
assert.equal(finishShape({ tool: 'napis', text: '   ', points: [{ x: 0.5, y: 0.5 }], width: W, height: H }), null);
assert.deepEqual(finishShape({ tool: 'napis', text: 'szafa', points: [{ x: 0.5, y: 0.4 }], width: W, height: H }), { type: 'text', text: 'szafa', x: 0.5, y: 0.4 });
assert.equal(draftShape({ tool: 'rura', points: [], width: W, height: H }), null);
assert.equal(draftShape({ tool: 'nieznane', points: [{ x: 0, y: 0 }], width: W, height: H }), null);

// --- Malowanie: ten sam rysunek w każdym rozmiarze, ramki pod liniami, napisy na wierzchu, objaśnienie tylko użytych linii ---
function recorder() {
  const calls = [];
  const state = {};
  const ctx = new Proxy({}, {
    set(_, key, value) { state[key] = value; return true; },
    get(_, key) {
      if (key === 'measureText') return (text) => ({ width: text.length * Number(/(\d+(?:\.\d+)?)px/.exec(state.font)?.[1] || 10) * 0.55 });
      if (key in state) return state[key];
      return (...args) => { calls.push({ op: key, args, stroke: state.strokeStyle, fill: state.fillStyle, line: state.lineWidth, font: state.font }); };
    },
  });
  return { ctx, calls };
}
const shapes = [
  { type: 'text', text: 'za szafą', x: 0.98, y: 0.01 }, clean,
  { type: 'line', tool: 'prad', points: [{ x: 0.9, y: 0.2 }, { x: 0.9, y: 0.8 }] },
  finishShape({ tool: 'jednostka', points: [{ x: 0.3, y: 0.2 }], width: W, height: H }), { type: 'hole', x: 0.7, y: 0.7 },
];
const big = recorder(), small = recorder();
paintDrawing(big.ctx, shapes, W, H);
paintDrawing(small.ctx, shapes, W / 4, H / 4);
assert.equal(big.calls.length, small.calls.length);
big.calls.forEach((call, index) => {
  const other = small.calls[index];
  assert.equal(call.op, other.op);
  call.args.forEach((value, i) => { if (typeof value === 'number' && !['arc'].includes(call.op)) assert.ok(Math.abs(value - other.args[i] * 4) < 1.5, `${call.op}: podgląd = plik`); });
});
const order = (test) => big.calls.findIndex(test);
const box = order((call) => call.op === 'strokeRect'), line = order((call) => call.op === 'stroke' && call.stroke === LINE_TOOLS[0].color);
const hole = order((call) => call.op === 'arc'), tag = order((call) => call.op === 'fillText' && call.args[0] === 'za szafą');
assert.ok(box >= 0 && box < line && line < hole && hole < tag, 'kolejność: ramki, linie, otwory, napisy');
const tagBack = big.calls.slice(0, tag).findLast((call) => call.op === 'fillRect');
assert.ok(tagBack.args[0] >= 0 && tagBack.args[1] >= 0 && tagBack.args[0] + tagBack.args[2] <= W + 1e-6, 'napis przy krawędzi mieści się na zdjęciu');
assert.deepEqual(legendFor(shapes).map((item) => item.key), ['rura', 'prad']);
assert.deepEqual(big.calls.filter((call) => call.op === 'fillText').map((call) => call.args[0]).slice(-2), ['rura', 'prąd']);
const none = recorder(); paintDrawing(none.ctx, [], W, H); assert.equal(none.calls.length, 0, 'bez rysunku zdjęcie zostaje czyste');
assert.equal(new Set(LINE_TOOLS.map((item) => item.color)).size, 3);
assert.deepEqual([...LINE_TOOLS, ...MARK_TOOLS].map((item) => item.label), ['Rura', 'Skropliny', 'Prąd', 'Otwór', 'Jednostka', 'Agregat', 'Napis']);

// --- Rozmiar pliku jak przy zwykłym zdjęciu ---
assert.deepEqual(outputSize(1350, 1800), { width: 1350, height: 1800 });
assert.deepEqual(outputSize(4032, 3024), { width: DRAW_MAX_SIDE_PX, height: 1350 });

// --- Kiedy wolno rysować ---
const photo = { id: 'p1', photo_kind: '' };
const allowed = { photo, storagePath: 'job/1.jpg', canModify: true };
assert.equal(canDrawOnPhoto(allowed), true);
assert.equal(canDrawOnPhoto({ ...allowed, canModify: false }), false, 'pracownik w zakończonym montażu');
assert.equal(canDrawOnPhoto({ ...allowed, localPhoto: true }), false, 'zdjęcie jeszcze niewysłane');
assert.equal(canDrawOnPhoto({ ...allowed, storagePath: '' }), false);
assert.equal(canDrawOnPhoto({ ...allowed, photo: null }), false);
assert.equal(canDrawOnPhoto({ ...allowed, photo: { ...photo, photo_kind: 'nameplate' } }), false, 'tabliczka znamionowa');
assert.equal(canDrawOnPhoto({ ...allowed, storagePath: 'job/nameplates/device-1.jpg' }), false, 'tabliczka ze starszego zapisu');

// --- Wczytywanie: błąd serwera, pusty plik i zawieszone połączenie kończą się komunikatem ---
const source = (download) => ({ supabase: { storage: { from: (bucket) => { assert.equal(bucket, 'job-photos'); return { download }; } } }, storagePath: 'a.jpg' });
await assert.rejects(loadPhotoForDrawing(source(async () => ({ data: null, error: { message: 'x' } }))), /Nie udało się wczytać zdjęcia/);
await assert.rejects(loadPhotoForDrawing(source(async () => ({ data: new Blob([]), error: null }))), /Nie udało się wczytać zdjęcia/);
await assert.rejects(loadPhotoForDrawing({ ...source(() => new Promise(() => {})), timeoutMs: 20 }), /zbyt długo/);

// --- Zapis: zwykła droga dodawania zdjęć, bez własnych zapisów do bazy i bez usuwania oryginału ---
const editor = read('src/mobile791/components/photo-draw/PhotoDrawEditor.jsx'), logic = read('src/modules/photo-draw.js');
for (const text of [editor, logic]) assert.doesNotMatch(text, /\.upload\(|\.insert\(|\.update\(|\.delete\(|\.remove\(|\.rpc\(|indexedDB|localStorage/);
for (const file of ['src/App.jsx', 'src/mobile791/App.jsx']) {
  const app = read(file);
  assert.match(app, /onSave=\{\(file\) => handlePhotoUpload\(drawTarget\.jobId, \{ target: \{ files: \[file\], value: "" \} \}\)\}/, file);
  assert.match(app, /canModify: canModifyJobPhotos\(selectedJob, isAdmin\)/, file);
}
assert.match(read('src/mobile791/App.jsx'), /localPhoto: isLocalQueuedPhoto\(previewPhoto\)/);
assert.doesNotMatch(read('src/mobile791/components/devices/ServiceExecutionPanel.jsx'), /onDraw/, 'podgląd zdjęć z wizyt serwisowych bez zmian');

console.log('OK: 15.57 rysowanie po zdjęciu — kształty, kolejność, uprawnienia i zapis zwykłą drogą.');

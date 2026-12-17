// WAWIS 15.32 — lżejsza aktualizacja telefonu: niezmienione pliki /assets/ (skrót treści w nazwie) kopiowane z poprzedniej
// wersji zapisanej w telefonie zamiast pobierania z serwera. Uruchamia prawdziwy public/push-sw.js w atrapie środowiska
// service workera (jak smoke-sw-precache-v1376). RED na 15.31: scenariusz 1 pobiera z serwera wszystkie pliki.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'public/push-sw.js'), 'utf8');
const version = JSON.parse(fs.readFileSync(path.join(root, 'public/app-version.json'), 'utf8')).version;
const CURRENT = `wawis-app-shell-v${version}`;
const PREVIOUS = 'wawis-app-shell-v15.31';
const OLDER = 'wawis-app-shell-v15.30';

const okResponse = (body) => ({ ok: true, status: 200, type: 'basic', redirected: false, body, clone() { return this; } });

function createEnvironment({ files, manifest, failing = new Set(), existingCaches = {}, brokenCacheKeys = false }) {
  const stores = new Map(Object.entries(existingCaches).map(([name, entries]) => [name, new Map(Object.entries(entries))]));
  const listeners = {};
  const fetchLog = [];
  let skipWaitingCalled = false;
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return {
        async put(key, response) { store.set(typeof key === 'string' ? key : key.url, response); },
        async match(key) { return store.get(typeof key === 'string' ? key : key.url) || undefined; },
      };
    },
    async keys() { if (brokenCacheKeys) throw new Error('cache keys broken'); return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); },
    async match(key) { for (const store of stores.values()) { const hit = store.get(key); if (hit) return hit; } return undefined; },
  };
  const context = {
    console,
    URL,
    setTimeout: (fn) => setTimeout(fn, 0),
    caches,
    importScripts() {},
    indexedDB: {},
    Request: class { constructor(url, init = {}) { this.url = url; this.init = init; } },
    async fetch(request) {
      const url = typeof request === 'string' ? request : request.url;
      const pathname = url.split('?')[0];
      fetchLog.push(pathname);
      if (pathname === '/precache-manifest.json') return { ok: true, status: 200, type: 'basic', json: async () => manifest };
      if (failing.has(pathname)) throw new Error('network down');
      if (!files.has(pathname)) return { ok: false, status: 404, type: 'basic' };
      return okResponse(`server ${pathname}`);
    },
    clients: { async claim() {}, async matchAll() { return []; } },
  };
  context.self = {
    location: { origin: 'https://wawis.test' },
    addEventListener(type, handler) { listeners[type] = handler; },
    async skipWaiting() { skipWaitingCalled = true; },
    registration: { showNotification() {} },
    clients: { async claim() {}, async matchAll() { return []; } },
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  async function dispatch(type) {
    let pending = Promise.resolve();
    listeners[type]({ waitUntil(promise) { pending = promise; } });
    return pending;
  }
  const fetchedAssets = () => fetchLog.filter((url) => url.startsWith('/assets/'));
  return { stores, fetchLog, fetchedAssets, dispatch, skipWaiting: () => skipWaitingCalled };
}

(async () => {
  assert.notEqual(CURRENT, PREVIOUS, 'test zakłada nowszą wersję niż 15.31');
  // Nazwy jak w prawdziwym buildzie Vite (skrót 8 znaków).
  const unchanged = ['/assets/DejaVuSans-CHjR2eXl.ttf', '/assets/pdf.worker.min-DjJoeDqY.mjs', '/assets/vendor-react-nuROuL6N.js', '/assets/index.es-D0lWct4y.js'];
  const changed = ['/assets/App-NEWHASH1.js', '/assets/styles-NEWHASH2.css'];
  const manifest = { version, critical: ['/', ...unchanged, ...changed, '/push-safety.js'], optional: ['/logo.png', '/assets/icon-OPTHASH3.png'] };
  const files = new Set([...manifest.critical, ...manifest.optional, '/manifest.webmanifest', '/push-context-guard.js']);
  const previousEntries = Object.fromEntries([
    ...unchanged.map((url) => [url, okResponse(`cached ${url}`)]),
    ['/', okResponse('old start page')],
    ['/push-safety.js', okResponse('old push-safety')],
    ['/logo.png', okResponse('old logo')],
  ]);

  // 1. Niezmienione pliki /assets/ z poprzedniej wersji w telefonie; z serwera tylko nowe (RED na 15.31: wszystkie).
  {
    const env = createEnvironment({ files, manifest, existingCaches: { [PREVIOUS]: previousEntries } });
    await env.dispatch('install');
    assert.equal(env.skipWaiting(), true, 'aktualizacja kończy się');
    assert.deepEqual(env.fetchedAssets().sort(), [...changed, '/assets/icon-OPTHASH3.png'].sort(), 'z serwera tylko zmienione pliki /assets/');
    const store = env.stores.get(CURRENT);
    for (const url of unchanged) assert.equal(store.get(url)?.body, `cached ${url}`, `skopiowany z telefonu: ${url}`);
    for (const url of changed) assert.equal(store.get(url)?.body, `server ${url}`, `nowy z serwera: ${url}`);
    // Strona startowa, skrypty bez skrótu w nazwie i ikony — zawsze z serwera (mogą mieć tę samą nazwę, inną treść).
    for (const url of ['/', '/push-safety.js', '/logo.png']) {
      assert.ok(env.fetchLog.includes(url), `z serwera: ${url}`);
      assert.equal(store.get(url)?.body, `server ${url}`);
    }
  }

  // 2. Starsza wersja w telefonie też się liczy (np. telefon przeskakuje kilka wersji, w pamięci zostały dwie).
  {
    const env = createEnvironment({ files, manifest, existingCaches: { [OLDER]: previousEntries, [PREVIOUS]: { '/': okResponse('x') } } });
    await env.dispatch('install');
    assert.deepEqual(env.fetchedAssets().sort(), [...changed, '/assets/icon-OPTHASH3.png'].sort());
  }

  // 3. Inne cache (czytniki tabliczek) i uszkodzony wpis (błąd HTTP) nie są źródłem — wtedy serwer.
  {
    const env = createEnvironment({
      files,
      manifest,
      existingCaches: {
        'wawis-nameplate-readers-v1': { [unchanged[0]]: okResponse('reader cache') },
        [PREVIOUS]: { [unchanged[1]]: { ok: false, status: 404, type: 'basic', body: 'not found' } },
      },
    });
    await env.dispatch('install');
    const store = env.stores.get(CURRENT);
    assert.equal(store.get(unchanged[0]).body, `server ${unchanged[0]}`, 'cache czytników nie jest źródłem plików aplikacji');
    assert.equal(store.get(unchanged[1]).body, `server ${unchanged[1]}`, 'wpis z błędem HTTP pobrany ponownie');
  }

  // 4. Bieżąca (właśnie instalowana) wersja nie jest źródłem — liczy się tylko poprzednia.
  {
    const env = createEnvironment({ files, manifest, existingCaches: { [CURRENT]: { [unchanged[2]]: okResponse('partial install') } } });
    await env.dispatch('install');
    assert.ok(env.fetchedAssets().includes(unchanged[2]), 'częściowa instalacja tej samej wersji nie jest źródłem');
  }

  // 5. Zasada „wszystko albo stara wersja” bez zmian: brak nowego pliku krytycznego → instalacja nie kończy się.
  {
    const env = createEnvironment({ files, manifest, failing: new Set([changed[0]]), existingCaches: { [PREVIOUS]: previousEntries } });
    await assert.rejects(env.dispatch('install'), /Nie pobrano 1 plików aplikacji/);
    assert.equal(env.skipWaiting(), false);
  }

  // 6. Błąd odczytu pamięci poprzedniej wersji → zwykłe pobranie z serwera, aktualizacja się kończy.
  {
    const env = createEnvironment({ files, manifest, existingCaches: { [PREVIOUS]: previousEntries }, brokenCacheKeys: true });
    await env.dispatch('install');
    assert.equal(env.skipWaiting(), true);
    assert.equal(env.fetchedAssets().length, unchanged.length + changed.length + 1, 'wszystko z serwera');
  }

  // 7. Wzorzec nazwy: pliki Vite z 8-znakowym skrótem — tak; bez skrótu lub poza /assets/ — nie.
  {
    const match = source.match(/const IMMUTABLE_ASSET_PATTERN = (\/.+\/);/);
    assert.ok(match, 'brak wzorca nazw plików');
    const pattern = vm.runInNewContext(match[1]);
    for (const url of ['/assets/App-BxnYCN0b.js', '/assets/index.es-D0lWct4y.js', '/assets/pdf.worker.min-DjJoeDqY.mjs', '/assets/DejaVuSans-CHjR2eXl.ttf', '/assets/styles-AWR0nc4R.css', '/assets/a_b-Ab_-9xYz.png']) {
      assert.ok(pattern.test(url), `powinien pasować: ${url}`);
    }
    for (const url of ['/', '/push-sw.js', '/logo.png', '/assets/plain.js', '/assets/App-short.js', '/assets/sub/App-BxnYCN0b.js', '/status-buttons/status-blue.png']) {
      assert.ok(!pattern.test(url), `nie powinien pasować: ${url}`);
    }
  }

  console.log('smoke-sw-precache-reuse-v1532: OK');
})().catch((error) => { console.error(error); process.exit(1); });

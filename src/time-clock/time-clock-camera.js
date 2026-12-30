// WAWIS 15.75 — zdjęcie przy odbiciu: przednia kamera włącza się na chwilę i zaraz gaśnie. Zwykłe zdjęcie, bez rozpoznawania.
// Kamera jest dodatkiem: żaden jej błąd nie może wstrzymać odbicia, więc take() nigdy nie rzuca — oddaje zdjęcie albo null.
export const PHOTO_WIDTH = 480;
export const PHOTO_HEIGHT = 640;
const HOLD_MS = 8000; // kilka osób jedna za drugą: kamera zostaje włączona, kolejne zdjęcia są od razu
const START_MS = 6000; // tak długo rusza tylko kamera, która czeka na „Pozwól” (próba 30.12.2026: 1 s)
const FRAME_MS = 5000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const limit = (promise, ms, message) => {
  let timer = null;
  return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); })]).finally(() => clearTimeout(timer));
};

export function createPunchCamera({ media = globalThis.navigator?.mediaDevices, doc = globalThis.document, onBlocked = () => {}, holdMs = HOLD_MS, startMs = START_MS } = {}) {
  let stream = null;
  let opening = null;
  let stopTimer = null;
  let video = null;
  let blocked = false;
  let busy = 0;
  let closed = false;

  const setBlocked = (value) => { if (blocked !== value) { blocked = value; onBlocked(value); } };
  const stop = () => {
    clearTimeout(stopTimer); stopTimer = null;
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    if (video) video.srcObject = null;
  };
  const live = () => Boolean(stream?.getVideoTracks().some((track) => track.readyState === 'live'));

  async function open() {
    if (live()) return;
    if (!opening) {
      opening = media.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } }).then((next) => {
        stream = next;
        setBlocked(false); // spóźniona zgoda człowieka też odblokowuje
        if (closed || !busy) stop();
      }).finally(() => { opening = null; });
      opening.catch(() => {});
    }
    await limit(opening, startMs, 'camera-waiting');
    if (!stream) throw new Error('camera-closed');
    if (!video) {
      video = doc.createElement('video');
      video.muted = true; video.playsInline = true; video.setAttribute('playsinline', ''); video.setAttribute('aria-hidden', 'true');
      video.className = 'tcCamera';
      doc.body.appendChild(video);
    }
    video.srcObject = stream;
    await video.play().catch(() => {}); // obraz sprawdzamy sami po wymiarach
    await wait(300); // chwila na ustawienie jasności
  }

  async function frame() {
    for (let left = FRAME_MS; !video.videoWidth; left -= 100) {
      if (left <= 0) throw new Error('camera-empty');
      await wait(100);
    }
    const canvas = doc.createElement('canvas');
    canvas.width = PHOTO_WIDTH; canvas.height = PHOTO_HEIGHT;
    const scale = Math.max(PHOTO_WIDTH / video.videoWidth, PHOTO_HEIGHT / video.videoHeight);
    const width = video.videoWidth * scale;
    const height = video.videoHeight * scale;
    canvas.getContext('2d').drawImage(video, (PHOTO_WIDTH - width) / 2, (PHOTO_HEIGHT - height) / 2, width, height);
    const [head, body] = canvas.toDataURL('image/jpeg', 0.7).split(',');
    return head.startsWith('data:image/jpeg') && body ? body : null;
  }

  return {
    get blocked() { return blocked; },
    /** Zdjęcie jako base64 (JPEG) albo null. retry: spróbuj mimo wcześniejszej blokady (po dotknięciu ekranu). */
    async take({ retry = false } = {}) {
      if (closed || !media?.getUserMedia || (blocked && !retry)) return null;
      busy += 1;
      clearTimeout(stopTimer); stopTimer = null;
      try {
        await open();
        return await frame();
      } catch (error) {
        // Brak zgody albo okienko „Pozwól”: nie pytamy przy każdym odbiciu, bo okienko odcina czytnik.
        if (error?.name === 'NotAllowedError' || error?.message === 'camera-waiting') setBlocked(true);
        return null;
      } finally {
        busy -= 1;
        if (!busy) stopTimer = setTimeout(stop, holdMs);
      }
    },
    dispose() { closed = true; stop(); video?.remove(); video = null; },
  };
}

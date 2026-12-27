import React, { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import AppModal from '../modals/AppModal.jsx';
import {
  createDrawingFile, DRAW_TEXT_MAX, draftShape, finishShape, isLineTool, LINE_TOOLS, loadPhotoForDrawing, MARK_TOOLS,
  normalizeDrawText, paintDrawing, pointFromClient,
} from '../../../modules/photo-draw.js';
import './PhotoDrawEditor.css';

// WAWIS 15.57 — rysowanie po zdjęciu montażu, wspólne dla telefonu i komputera. Zapis idzie zwykłą drogą dodawania zdjęć
// (onSave → handlePhotoUpload), więc oryginał zostaje, a przy błędzie działają te same komunikaty i ponowienia.

const HINTS = {
  line: 'Przeciągnij po zdjęciu.',
  otwor: 'Dotknij miejsca na zdjęciu.',
  box: 'Dotknij miejsca albo zaznacz rozmiar.',
};
const EMPTY_FIT = { width: 0, height: 0 };

function MarkIcon({ tool }) {
  const common = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (tool === 'otwor') return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="m9 9 6 6M15 9l-6 6" /></svg>;
  if (tool === 'jednostka') return <svg {...common}><rect x="2" y="8" width="20" height="8" rx="1.5" /></svg>;
  if (tool === 'agregat') return <svg {...common}><rect x="4" y="5" width="16" height="14" rx="1.5" /></svg>;
  if (tool === 'napis') return <svg {...common}><path d="M5 6h14M12 6v13" /></svg>;
  return <svg {...common}><path d="m9 14-4-4 4-4M5 10h11a4 4 0 1 1 0 8h-1" /></svg>;
}

export default function PhotoDrawEditor({ supabase, storagePath, onSave, onClose }) {
  const [photo, setPhoto] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [shapes, setShapes] = useState([]);
  const [tool, setTool] = useState('rura');
  const [text, setText] = useState('');
  const [textMissing, setTextMissing] = useState(false);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [fit, setFit] = useState(EMPTY_FIT);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const textRef = useRef(null);
  const stroke = useRef({ pointerId: null, points: [] });
  const frame = useRef(0);
  const redrawRef = useRef(() => {});
  const savingRef = useRef(false);

  useEffect(() => {
    let active = true, loaded = null;
    setPhoto(null); setLoadError('');
    loadPhotoForDrawing({ supabase, storagePath })
      .then((result) => { if (!active) { result.release(); return; } loaded = result; setPhoto(result); })
      .catch((error) => { if (active) setLoadError(error?.message || 'Nie udało się wczytać zdjęcia.'); });
    return () => { active = false; loaded?.release(); };
  }, [supabase, storagePath, attempt]);

  // Zdjęcie wypełnia wolne miejsce; po obrocie telefonu i przy klawiaturze liczymy od nowa (kształty są względne).
  useEffect(() => {
    const stage = stageRef.current;
    if (!photo || !stage) return undefined;
    const measure = () => {
      const { naturalWidth, naturalHeight } = photo.image;
      const scale = Math.min(stage.clientWidth / naturalWidth, stage.clientHeight / naturalHeight);
      if (!Number.isFinite(scale) || scale <= 0) return;
      setFit({ width: Math.max(1, Math.floor(naturalWidth * scale)), height: Math.max(1, Math.floor(naturalHeight * scale)) });
    };
    measure();
    if (typeof ResizeObserver !== 'function') { window.addEventListener('resize', measure); return () => window.removeEventListener('resize', measure); }
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [photo]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !fit.width) return;
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    const width = Math.round(fit.width * ratio), height = Math.round(fit.height * ratio);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    ctx.clearRect(0, 0, width, height);
    const draft = stroke.current.pointerId === null ? null : draftShape({ tool, text, points: stroke.current.points, width: fit.width, height: fit.height });
    paintDrawing(ctx, draft ? [...shapes, draft] : shapes, width, height);
  }, [fit, shapes, tool, text]);

  // Zaplanowana klatka rysuje zawsze aktualny stan — po szybkim dotknięciu nie może przywrócić rysunku sprzed niego.
  useEffect(() => { redrawRef.current = redraw; redraw(); }, [redraw]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function scheduleRedraw() {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => redrawRef.current());
  }

  // Klawiatura na iPhonie otwiera się tylko wtedy, gdy pole dostaje fokus w trakcie dotknięcia — stąd flushSync.
  function chooseTool(key, missing = false) {
    flushSync(() => { setTool(key); setMessage(''); setTextMissing(missing); });
    if (key === 'napis') textRef.current?.focus();
  }

  function pointerDown(event) {
    if (saving || stroke.current.pointerId !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault();
    if (tool === 'napis' && !normalizeDrawText(text)) { chooseTool('napis', true); return; }
    textRef.current?.blur();
    setMessage('');
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Safari potrafi odrzucić przechwycenie szybkiego dotknięcia. */ }
    stroke.current = { pointerId: event.pointerId, points: [pointFromClient(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect())] };
    scheduleRedraw();
  }

  function pointerMove(event) {
    if (event.pointerId !== stroke.current.pointerId) return;
    const point = pointFromClient(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect());
    const last = stroke.current.points[stroke.current.points.length - 1];
    if (Math.hypot((point.x - last.x) * fit.width, (point.y - last.y) * fit.height) < 2) return;
    stroke.current.points.push(point);
    scheduleRedraw();
  }

  function pointerUp(event) {
    if (event.pointerId !== stroke.current.pointerId) return;
    const { points } = stroke.current;
    stroke.current = { pointerId: null, points: [] };
    const shape = finishShape({ tool, text, points, width: fit.width, height: fit.height });
    if (!shape) { setMessage(isLineTool(tool) ? 'Przytrzymaj i przeciągnij, żeby narysować linię.' : ''); scheduleRedraw(); return; }
    setShapes((current) => [...current, shape]);
    if (shape.type === 'text') setText('');
  }

  function pointerCancel(event) {
    if (event.pointerId !== stroke.current.pointerId) return;
    stroke.current = { pointerId: null, points: [] };
    scheduleRedraw();
  }

  async function save() {
    if (savingRef.current || !photo) return;
    if (!shapes.length) { setMessage('Najpierw coś narysuj.'); return; }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { setMessage('Brak internetu. Nie zamykaj rysunku i zapisz, gdy wróci zasięg.'); return; }
    savingRef.current = true; setSaving(true); setMessage('');
    try {
      const result = await onSave(await createDrawingFile({ image: photo.image, shapes }));
      if (result?.failedCount) { setMessage('Rysunek nie został zapisany. Spróbuj ponownie.'); return; }
      onClose();
    } catch (error) {
      setMessage(error?.message || 'Rysunek nie został zapisany. Spróbuj ponownie.');
    } finally { savingRef.current = false; setSaving(false); }
  }

  function requestClose() {
    if (saving) return;
    if (shapes.length) setLeaving(true); else onClose();
  }

  const hint = message || (isLineTool(tool) ? HINTS.line : HINTS[tool] || HINTS.box);
  return (
    <AppModal open onClose={requestClose} overlayClassName="photoDrawOverlay" contentClassName="photoDrawEditor" closeOnOverlay={false} warnBeforeUnload={shapes.length > 0}>
      <div className="photoDrawHeader">
        <button type="button" className="btn" disabled={saving} onClick={requestClose}>Anuluj</button>
        <strong>Rysunek</strong>
        <button type="button" className="btn primary" disabled={saving || !photo} onClick={save}>{saving ? 'Zapisuję…' : 'Zapisz'}</button>
      </div>
      <div className="photoDrawHint">
        {tool === 'napis' && !message ? (
          <input ref={textRef} className="input" type="text" maxLength={DRAW_TEXT_MAX} value={text} disabled={saving} aria-label="Treść napisu"
            placeholder={textMissing ? 'Najpierw wpisz napis' : 'Wpisz, potem dotknij zdjęcia'} enterKeyHint="done" onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
        ) : <span role="status" className={message ? 'isWarning' : ''}>{hint}</span>}
      </div>
      <div className="photoDrawStage" ref={stageRef}>
        {photo ? (
          <div className="photoDrawPhoto" style={{ width: fit.width, height: fit.height }}>
            <img src={photo.url} alt="Zdjęcie montażu" draggable="false" />
            <canvas ref={canvasRef} data-testid="photo-draw-canvas" data-shapes={shapes.length} aria-label={`Rysunek na zdjęciu, elementów: ${shapes.length}`} role="img"
              onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerCancel} />
          </div>
        ) : loadError ? (
          <div className="photoDrawNotice" role="alert"><p>{loadError}</p><button type="button" className="btn" onClick={() => setAttempt((value) => value + 1)}>Spróbuj ponownie</button></div>
        ) : <p className="photoDrawNotice" role="status">Wczytuję zdjęcie…</p>}
      </div>
      {leaving ? (
        <div className="photoDrawLeave" role="alertdialog" aria-label="Porzucić rysunek?">
          <strong>Porzucić rysunek?</strong>
          <button type="button" className="btn" onClick={() => setLeaving(false)}>Rysuj dalej</button>
          <button type="button" className="btn premiumActionBtn premiumDangerBtn" onClick={onClose}>Porzuć</button>
        </div>
      ) : (
        <div className="photoDrawTools" role="group" aria-label="Co rysujesz">
          {LINE_TOOLS.map((item) => (
            <button key={item.key} type="button" className={`btn${tool === item.key ? ' active' : ''}`} aria-pressed={tool === item.key} disabled={saving} onClick={() => chooseTool(item.key)}>
              <span className="photoDrawSwatch" style={{ background: item.color }} aria-hidden="true" /><span>{item.label}</span>
            </button>
          ))}
          {MARK_TOOLS.map((item) => (
            <button key={item.key} type="button" className={`btn${tool === item.key ? ' active' : ''}`} aria-pressed={tool === item.key} disabled={saving} onClick={() => chooseTool(item.key)}>
              <MarkIcon tool={item.key} /><span>{item.label}</span>
            </button>
          ))}
          <button type="button" className="btn" disabled={saving || !shapes.length} onClick={() => { setShapes((current) => current.slice(0, -1)); setMessage(''); }}>
            <MarkIcon tool="cofnij" /><span>Cofnij</span>
          </button>
        </div>
      )}
    </AppModal>
  );
}

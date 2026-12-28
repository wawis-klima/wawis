import React, { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import AppModal from '../modals/AppModal.jsx';
import {
  createDrawingFile, DRAW_TEXT_MAX, draftShape, finishShape, hitShape, isLineTool, isOnResizeHandle, LINE_TOOLS, loadPhotoForDrawing,
  MARK_TOOLS, MOVE_TOOL, moveShape, normalizeDrawText, paintDrawing, paintSelection, pointFromClient, resizeShape,
} from '../../../modules/photo-draw.js';
import './PhotoDrawEditor.css';

// WAWIS 15.57 — rysowanie po zdjęciu montażu, wspólne dla telefonu i komputera. Zapis idzie zwykłą drogą dodawania zdjęć
// (onSave → handlePhotoUpload), więc oryginał zostaje, a przy błędzie działają te same komunikaty i ponowienia.

// 15.58: po postawieniu jednostki, agregatu, otworu albo napisu ekran sam przechodzi w „Przesuń”, więc następny ruch palca
// przesuwa ten element, a nie dokłada drugi. Kolejny element: jeszcze raz przycisk narzędzia.

const UNDO_LIMIT = 80;
const IDLE = Object.freeze({ pointerId: null, mode: 'draw', points: [] });
const EMPTY_FIT = { width: 0, height: 0 };

function MarkIcon({ tool }) {
  const common = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (tool === 'otwor') return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="m9 9 6 6M15 9l-6 6" /></svg>;
  if (tool === 'jednostka') return <svg {...common}><rect x="2" y="8" width="20" height="8" rx="1.5" /></svg>;
  if (tool === 'agregat') return <svg {...common}><rect x="4" y="5" width="16" height="14" rx="1.5" /></svg>;
  if (tool === 'napis') return <svg {...common}><path d="M5 6h14M12 6v13" /></svg>;
  return <svg {...common}><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" /></svg>;
}

/** Element w trakcie przesuwania albo zmiany rozmiaru; null, gdy zniknął spod palca. */
function changedShape(ctx, gesture, shapes, { width, height }) {
  const shape = shapes[gesture.index];
  if (!shape) return null;
  const from = gesture.points[0], to = gesture.points[gesture.points.length - 1];
  return gesture.mode === 'resize' ? resizeShape(shape, from, to, width, height) : moveShape(ctx, shape, from, to, width, height);
}

function hintFor(tool, picked, count) {
  if (isLineTool(tool)) return 'Przeciągnij po zdjęciu.';
  if (tool !== MOVE_TOOL) return 'Dotknij miejsca na zdjęciu.';
  if (picked) return picked.type === 'box' ? 'Przeciągnij, żeby przesunąć. Róg zmienia rozmiar.' : 'Przeciągnij, żeby przesunąć.';
  return count ? 'Dotknij elementu, żeby go przesunąć.' : 'Najpierw coś narysuj.';
}

export default function PhotoDrawEditor({ supabase, storagePath, onSave, onClose }) {
  const [photo, setPhoto] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [{ shapes, past }, setDrawing] = useState({ shapes: [], past: [] });
  const [selected, setSelected] = useState(-1);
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
  const stroke = useRef(IDLE);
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
    const gesture = stroke.current;
    let visible = shapes;
    if (gesture.pointerId !== null) {
      const changed = gesture.mode === 'draw' ? draftShape({ tool, text, points: gesture.points, width: fit.width, height: fit.height }) : changedShape(ctx, gesture, shapes, fit);
      if (changed) visible = gesture.mode === 'draw' ? [...shapes, changed] : shapes.map((shape, index) => (index === gesture.index ? changed : shape));
    }
    paintDrawing(ctx, visible, width, height);
    if (visible[selected]) paintSelection(ctx, visible[selected], width, height, ratio);
  }, [fit, shapes, selected, tool, text]);

  // Zaplanowana klatka rysuje zawsze aktualny stan — po szybkim dotknięciu nie może przywrócić rysunku sprzed niego.
  useEffect(() => { redrawRef.current = redraw; redraw(); }, [redraw]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function scheduleRedraw() {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => redrawRef.current());
  }

  function commit(next) {
    setDrawing((current) => ({ shapes: next, past: [...current.past, current.shapes].slice(-UNDO_LIMIT) }));
  }

  function undo() {
    stroke.current = IDLE;
    setDrawing((current) => (current.past.length ? { shapes: current.past[current.past.length - 1], past: current.past.slice(0, -1) } : current));
    setSelected(-1); setMessage('');
  }

  function removeSelected() {
    stroke.current = IDLE;
    commit(shapes.filter((_, index) => index !== selected));
    setSelected(-1); setMessage('');
  }

  // Klawiatura na iPhonie otwiera się tylko wtedy, gdy pole dostaje fokus w trakcie dotknięcia — stąd flushSync.
  function chooseTool(key, missing = false) {
    stroke.current = IDLE;
    flushSync(() => { setTool(key); setMessage(''); setTextMissing(missing); setSelected(-1); });
    if (key === 'napis') textRef.current?.focus();
  }

  function pointerDown(event) {
    // Drugi palec nic nie robi; nowe pierwsze dotknięcie zastępuje poprzednie, którego koniec nie dotarł.
    if (saving || (stroke.current.pointerId !== null && !event.isPrimary) || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault();
    const point = pointFromClient(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect());
    const { width, height } = fit;
    let mode = 'draw', index = -1;
    if (isOnResizeHandle(shapes[selected], point, width, height)) { mode = 'resize'; index = selected; } else if (!isLineTool(tool)) {
      index = hitShape(event.currentTarget.getContext('2d'), shapes, point, { tool, selected, width, height });
      if (index >= 0) mode = 'move'; else if (tool === MOVE_TOOL) { stroke.current = IDLE; setSelected(-1); setMessage(''); return; }
    }
    if (mode === 'draw' && tool === 'napis' && !normalizeDrawText(text)) { chooseTool('napis', true); return; }
    textRef.current?.blur();
    setMessage('');
    setSelected(index);
    if (index >= 0) setTool(MOVE_TOOL);
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Safari potrafi odrzucić przechwycenie szybkiego dotknięcia. */ }
    stroke.current = { pointerId: event.pointerId, mode, index, points: [point] };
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
    const gesture = stroke.current;
    const { points } = gesture;
    stroke.current = IDLE;
    if (gesture.mode !== 'draw') {
      // Samo dotknięcie tylko zaznacza — nie zostawia pustego kroku dla „Cofnij”.
      const changed = points.length > 1 ? changedShape(event.currentTarget.getContext('2d'), gesture, shapes, fit) : null;
      if (changed) commit(shapes.map((shape, index) => (index === gesture.index ? changed : shape))); else scheduleRedraw();
      return;
    }
    const shape = finishShape({ tool, text, points, width: fit.width, height: fit.height });
    if (!shape) { setMessage(isLineTool(tool) ? 'Przytrzymaj i przeciągnij, żeby narysować linię.' : ''); scheduleRedraw(); return; }
    commit([...shapes, shape]);
    if (shape.type === 'line') return;
    setTool(MOVE_TOOL); setSelected(shapes.length);
    if (shape.type === 'text') setText('');
  }

  function pointerCancel(event) {
    if (event.pointerId !== stroke.current.pointerId) return;
    stroke.current = IDLE;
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

  const picked = shapes[selected] || null;
  const hint = message || hintFor(tool, picked, shapes.length);
  return (
    <AppModal open onClose={requestClose} overlayClassName="photoDrawOverlay" contentClassName="photoDrawEditor" closeOnOverlay={false} warnBeforeUnload={shapes.length > 0}>
      <div className="photoDrawHeader">
        <button type="button" className="btn" disabled={saving} onClick={requestClose}>Anuluj</button>
        <button type="button" className="btn" disabled={saving || !past.length} onClick={undo}>Cofnij</button>
        <button type="button" className="btn primary" disabled={saving || !photo} onClick={save}>{saving ? 'Zapisuję…' : 'Zapisz'}</button>
      </div>
      <div className="photoDrawHint">
        {tool === 'napis' && !message ? (
          <input ref={textRef} className="input" type="text" maxLength={DRAW_TEXT_MAX} value={text} disabled={saving} aria-label="Treść napisu"
            placeholder={textMissing ? 'Najpierw wpisz napis' : 'Wpisz, potem dotknij zdjęcia'} enterKeyHint="done" onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
        ) : <span role="status" className={message ? 'isWarning' : ''}>{hint}</span>}
        {picked && !leaving ? <button type="button" className="btn premiumActionBtn premiumDangerBtn" disabled={saving} onClick={removeSelected}>Usuń</button> : null}
      </div>
      <div className="photoDrawStage" ref={stageRef}>
        {photo ? (
          <div className="photoDrawPhoto" style={{ width: fit.width, height: fit.height }}>
            <img src={photo.url} alt="Zdjęcie montażu" draggable="false" />
            <canvas ref={canvasRef} data-testid="photo-draw-canvas" data-shapes={shapes.length} data-selected={picked?.tool || picked?.type || ''} aria-label={`Rysunek na zdjęciu, elementów: ${shapes.length}`} role="img"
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
          <button type="button" className={`btn${tool === MOVE_TOOL ? ' active' : ''}`} aria-pressed={tool === MOVE_TOOL} disabled={saving} onClick={() => chooseTool(MOVE_TOOL)}>
            <MarkIcon tool={MOVE_TOOL} /><span>Przesuń</span>
          </button>
        </div>
      )}
    </AppModal>
  );
}

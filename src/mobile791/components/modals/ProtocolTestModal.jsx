import React, { useEffect, useMemo, useRef, useState } from "react";
import AppModal from "./AppModal.jsx";
import { buildJobProtocolData, createJobProtocolPdfFile } from "../../modules/job-protocol-pdf.js";
import { detectSignatureWritingAngle, orientSignatureForPdf } from "../../modules/protocol-signature-orientation.js";
import { getLegacyInstallerSuggestionIds } from "../../modules/jobs-assignment.js";
import { canReuseProtocolSignature, createProtocolSigningSnapshot, hasProtocolAddressCorrection } from "../../modules/protocol-signature-reuse.js";
import {
  downloadStoredJobProtocol,
  formatStoredProtocolDate,
  loadJobProtocolRecord,
  loadStoredProtocolSignature,
  openStoredJobProtocolPdfPreview,
  storeJobProtocol,
} from "../../modules/job-protocol-storage.js";
import {
  describeProtocolEmailResult,
  getJobProtocolRecipientEmail,
  isValidProtocolEmail,
  JOB_PROTOCOL_EMAIL_SENDER,
  sendJobProtocolEmail,
} from "../../modules/job-protocol-email.js";
import { describeProtocolResendQuestion, isProtocolResend } from "../../modules/protocol-email-status.js";
import {
  formatPaymentAmount,
  getPaymentDraftFromJob,
  getPaymentMethodLabel,
  hasJobPaymentSnapshot,
  loadJobPaymentSnapshot,
  normalizePaymentConfirmation,
  PAYMENT_METHODS,
  saveJobPaymentConfirmation,
} from "../../modules/job-payment-confirmation.js";
import { logDiagnostic } from "../../modules/diagnostics.js";
import { checkProtocolClientData, createProtocolClientDraft, normalizeClientEmail, normalizeClientName } from "../../modules/protocol-client-data.js";
import { saveJobClientContact } from "../../modules/jobs-form.js";
import {
  canRestoreProtocolSignatureDraft,
  clearProtocolSignatureDraft,
  getProtocolSignatureDraft,
  saveProtocolSignatureDraft,
} from "../../modules/protocol-signature-drafts.js";
import {
  isProtocolSaveTimeoutError,
  PROTOCOL_SAVE_STEP_TIMEOUT_MS,
  PROTOCOL_SAVE_TIMEOUT_MESSAGE,
  PROTOCOL_SAVE_TOTAL_TIMEOUT_MS,
  withProtocolSaveTimeout,
} from "../../modules/protocol-save-timeout.js";
import "../devices/mobile-device-wizard.css";
import { resolveInstallerSignature } from "../../../modules/leak-tests.js";

const SIGNATURE_HEIGHT = 280;
const SIGNATURE_MIN_WIDTH = 1.65;
const SIGNATURE_MAX_WIDTH = 3.25;
const SIGNATURE_BASE_WIDTH = 2.45;
const SIGNATURE_WIDTH_SMOOTHING = 0.72;
const PROTOCOL_NOTE_MAX_LENGTH = 300;
// WAWIS 13.77 — ochrona podpisu klienta, poziom 1.
const PROTOCOL_OFFLINE_NOTICE = "Brak internetu — protokół zapisze się dopiero po powrocie zasięgu. Podpis klienta zostanie zachowany w aplikacji. Nie zamykaj aplikacji.";
const PROTOCOL_OFFLINE_WAITING_MESSAGE = "Brak internetu. Podpis jest zachowany — protokół zapisze się automatycznie, gdy wróci zasięg (okno protokołu musi być otwarte). Możesz też zamknąć okno i zapisać później z internetem.";
const PROTOCOL_OFFLINE_CLOSED_MESSAGE = "Brak internetu — protokół nie został jeszcze zapisany. Podpis klienta jest zachowany w aplikacji (nie zamykaj aplikacji). Gdy wróci zasięg, na liście montaży pojawi się „Zapisz teraz”.";
const PROTOCOL_CLOSE_UNSAVED_CONFIRM = "Protokół nie jest zapisany. Podpis klienta zostanie zachowany w aplikacji do ponownego otwarcia protokołu w tym montażu (do zamknięcia aplikacji). Zamknąć okno?";

function isProtocolOffline() {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

function formatProtocolDevicePreviewModel(model) {
  return String(model || "")
    .replace(/\s+\d+(?:[.,]\d+)?\s*kW\b/gi, "")
    .replace(/\s*\(([^()]+)\)\s*$/, " $1")
    .replace(/\s+/g, " ")
    .trim();
}

function getProtocolPaymentDraft(job = {}) {
  return { ...getPaymentDraftFromJob(job), enabled: true };
}

function waitForProtocolUiPaint() {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || typeof window.requestAnimationFrame !== "function") {
      setTimeout(resolve, 0);
      return;
    }
    window.requestAnimationFrame(() => window.requestAnimationFrame(resolve));
  });
}

function ProtocolBackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

// Rozmiar bufora pikseli musi zawsze odpowiadać rzeczywistej wielkości pola
// po obrocie iPhone'a. Bez tego podpis jest przesunięty lub ucięty aż do
// kliknięcia „Wyczyść podpis” (które wcześniej jako jedyne resetowało canvas).
function setupSignatureCanvas(canvas, { preserveDrawing = false, forceClear = false } = {}) {
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return null;
  const ratio = Math.min(4, Math.max(2, window.devicePixelRatio || 1));
  const width = Math.max(1, Math.round(rect.width * ratio));
  const height = Math.max(1, Math.round(rect.height * ratio));

  // Bez zmian rozmiaru NIE resetuj podpisu ani stanu ctx.
  if (!forceClear && canvas.width === width && canvas.height === height) {
    return canvas.getContext("2d");
  }

  // Obrót podczas już rozpoczętego podpisu nie może wymazać tuszu.
  // Kopiujemy bitmapę i zachowujemy jej proporcje (bez rozciągania podpisu).
  let previousBitmap = null;
  if (!forceClear && preserveDrawing && canvas.width > 0 && canvas.height > 0) {
    previousBitmap = document.createElement("canvas");
    previousBitmap.width = canvas.width;
    previousBitmap.height = canvas.height;
    previousBitmap.getContext("2d")?.drawImage(canvas, 0, 0);
  }

  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, rect.width, rect.height);
  if (previousBitmap) {
    const scale = Math.min(1, width / previousBitmap.width, height / previousBitmap.height);
    context.save();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.drawImage(previousBitmap, 0, 0, previousBitmap.width * scale, previousBitmap.height * scale);
    context.restore();
  }
  context.strokeStyle = "#142a3a";
  context.lineWidth = SIGNATURE_BASE_WIDTH;
  context.lineCap = "round";
  context.lineJoin = "round";
  return context;
}

function getCanvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const timestamp = Number(event?.timeStamp || (typeof performance !== "undefined" ? performance.now() : Date.now()));
  const pressure = Number(event?.pressure);
  return {
    x: Math.max(0, Math.min(rect.width, Number(event?.clientX || 0) - rect.left)),
    y: Math.max(0, Math.min(rect.height, Number(event?.clientY || 0) - rect.top)),
    time: Number.isFinite(timestamp) ? timestamp : Date.now(),
    pressure: Number.isFinite(pressure) && pressure > 0 ? Math.min(1, pressure) : 0.5,
  };
}

function getCoalescedSignaturePoints(canvas, event) {
  const nativeEvent = event?.nativeEvent || event;
  const samples = typeof nativeEvent?.getCoalescedEvents === "function"
    ? nativeEvent.getCoalescedEvents()
    : [];
  const source = samples.length ? samples : [nativeEvent];
  return source.map((sample) => getCanvasPoint(canvas, sample));
}

function getSignatureMidpoint(left, right) {
  return {
    x: (left.x + right.x) / 2,
    y: (left.y + right.y) / 2,
  };
}

function getSignatureStrokeWidth(previousPoint, point, previousWidth) {
  const distance = Math.hypot(point.x - previousPoint.x, point.y - previousPoint.y);
  const elapsed = Math.max(1, point.time - previousPoint.time);
  const velocity = distance / elapsed;
  const velocityFactor = Math.min(1, velocity / 1.35);
  const pressureFactor = 0.9 + (point.pressure * 0.2);
  const targetWidth = Math.max(
    SIGNATURE_MIN_WIDTH,
    Math.min(SIGNATURE_MAX_WIDTH, (SIGNATURE_MAX_WIDTH - ((SIGNATURE_MAX_WIDTH - SIGNATURE_MIN_WIDTH) * velocityFactor)) * pressureFactor),
  );
  return (previousWidth * SIGNATURE_WIDTH_SMOOTHING) + (targetWidth * (1 - SIGNATURE_WIDTH_SMOOTHING));
}

function drawSignaturePreview(context, image, width, height) {
  const sourceWidth = Number(image?.naturalWidth || image?.width || 0);
  const sourceHeight = Number(image?.naturalHeight || image?.height || 0);
  if (!context || !sourceWidth || !sourceHeight || !width || !height) return;
  const inset = 12;
  const scale = Math.min((width - inset * 2) / sourceWidth, (height - inset * 2) / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  context.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
}

function getTrimmedSignatureDataUrl(canvas) {
  if (!canvas) return "";
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return canvas.toDataURL("image/png");
  const width = canvas.width;
  const height = canvas.height;
  const pixels = context.getImageData(0, 0, width, height).data;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      if (pixels[offset] >= 252 && pixels[offset + 1] >= 252 && pixels[offset + 2] >= 252) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }

  if (maxX < minX || maxY < minY) return canvas.toDataURL("image/png");
  const padding = Math.max(12, Math.round(Math.min(width, height) * 0.04));
  const sourceX = Math.max(0, minX - padding);
  const sourceY = Math.max(0, minY - padding);
  const sourceRight = Math.min(width, maxX + padding + 1);
  const sourceBottom = Math.min(height, maxY + padding + 1);
  const trimmed = document.createElement("canvas");
  trimmed.width = sourceRight - sourceX;
  trimmed.height = sourceBottom - sourceY;
  const trimmedContext = trimmed.getContext("2d");
  trimmedContext.imageSmoothingEnabled = true;
  trimmedContext.imageSmoothingQuality = "high";
  trimmedContext.fillStyle = "#ffffff";
  trimmedContext.fillRect(0, 0, trimmed.width, trimmed.height);
  trimmedContext.drawImage(canvas, sourceX, sourceY, trimmed.width, trimmed.height, 0, 0, trimmed.width, trimmed.height);
  return trimmed.toDataURL("image/png");
}

export default function ProtocolTestModal({ open, job, profiles, supabase, protocolRecord = null, protocolRecordUnknown = false, autoSaveRestoredDraft = false, canWriteProtocol = true, protocolEmailState = null, onEmailSent, onClose, onSaved, onPaymentLoaded }) {
  const canvasRef = useRef(null);
  // 14.44: punkty pociągnięć do rozpoznania kierunku pisania (obrócony telefon).
  const signatureStrokesRef = useRef([]);
  const protocolModalRef = useRef(null);
  const protocolBottomStartRef = useRef(null);
  const protocolConfirmationRef = useRef(null);
  const protocolFooterRef = useRef(null);
  const outputActionsRef = useRef(null);
  const editScrollBaselineRef = useRef(null);
  const drawingRef = useRef(false);
  const signatureCanvasInkRef = useRef(false);
  const lastPointRef = useRef(null);
  const previousSignatureRef = useRef("");
  const openedAtRef = useRef(new Date());
  const paymentDraftBaselineRef = useRef(JSON.stringify(getProtocolPaymentDraft(job)));
  const noteBaselineRef = useRef(String(protocolRecord?.note || "").slice(0, PROTOCOL_NOTE_MAX_LENGTH));
  const [savedRecord, setSavedRecord] = useState(protocolRecord);
  const [editing, setEditing] = useState(!protocolRecord);
  const [resolvedJob, setResolvedJob] = useState(job);
  const [paymentReady, setPaymentReady] = useState(() => hasJobPaymentSnapshot(job));
  const [paymentLoadError, setPaymentLoadError] = useState("");
  const [paymentDraft, setPaymentDraft] = useState(() => getProtocolPaymentDraft(job));
  const [protocolNote, setProtocolNote] = useState(() => String(protocolRecord?.note || "").slice(0, PROTOCOL_NOTE_MAX_LENGTH));
  const [noteOpen, setNoteOpen] = useState(() => Boolean(String(protocolRecord?.note || "").trim()));
  const [hasSignature, setHasSignature] = useState(false);
  const [signatureOpen, setSignatureOpen] = useState(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState("");
  const [signatureRotation, setSignatureRotation] = useState("auto");
  const [signaturePdfPreview, setSignaturePdfPreview] = useState("");
  const [reusedSignature, setReusedSignature] = useState(false);
  const [draftHasSignature, setDraftHasSignature] = useState(false);
  const [signatureCanvasReady, setSignatureCanvasReady] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [saveProgressLabel, setSaveProgressLabel] = useState("");
  const [actionMenuOpen, setActionMenuOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState("");
  const [message, setMessage] = useState("");
  const [online, setOnline] = useState(() => !isProtocolOffline());
  const autoSaveWhenOnlineRef = useRef(false);
  const createPdfRef = useRef(null);
  const pendingSignatureDraftRef = useRef(null);
  // Przywrócenie podpisu dopiero PO wczytaniu płatności dla tego otwarcia — inaczej dane płatności z serwera
  // (ładowane asynchronicznie) nadpisałyby płatność z podpisanego szkicu.
  const paymentInitializedForOpenRef = useRef(false);
  const [paymentInitVersion, setPaymentInitVersion] = useState(0);
  // 13.79: „Zapisz teraz” z paska na liście montaży — zapis zaraz po przywróceniu podpisu.
  const [autoSaveAfterRestore, setAutoSaveAfterRestore] = useState(false);
  // 13.85: dane klienta (imię i nazwisko obowiązkowe, e-mail zalecany) — sprawdzane przed podpisem.
  const [clientDraft, setClientDraft] = useState(() => createProtocolClientDraft(job));
  const clientDraftTouchedRef = useRef(false);
  const protocolJob = resolvedJob || job;
  const protocolIsCompleted = String(protocolJob?.status || "").trim() === "Zakończone";
  const installersConfirmed = Array.isArray(protocolJob?.installer_ids);
  const clientDataEditable = editing && !protocolIsCompleted;
  const protocolJobBaseForDocument = useMemo(() => {
    if (installersConfirmed) return protocolJob;
    // Historyczne montaże sprzed 11.68 nie mają jawnego installer_ids.
    // Zarówno dla pierwszego protokołu, jak i ponownego podpisu odtwarzamy
    // pole „Monterzy” według dawnej reguły: główny monter + przypisania/viewers.
    // Fallback służy wyłącznie do dokumentu i nie zapisuje installer_ids do jobs.
    return {
      ...(protocolJob || {}),
      installer_ids: getLegacyInstallerSuggestionIds(protocolJob),
    };
  }, [protocolJob, installersConfirmed]);
  const applyClientDraftToJob = (baseJob, draft) => (clientDataEditable && draft ? {
    ...(baseJob || {}),
    client: normalizeClientName(draft.client),
    title: normalizeClientName(draft.client) || baseJob?.title,
    email: draft.emailDeclined && !normalizeClientEmail(draft.email) ? "" : normalizeClientEmail(draft.email),
  } : baseJob);
  const protocolJobForDocument = useMemo(
    () => applyClientDraftToJob(protocolJobBaseForDocument, clientDraft),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [protocolJobBaseForDocument, clientDraft, clientDataEditable],
  );
  const clientCheck = useMemo(
    () => checkProtocolClientData(clientDraft, { street: protocolJob?.street, city: protocolJob?.city }),
    [clientDraft, protocolJob?.street, protocolJob?.city],
  );
  const clientGateBlocked = clientDataEditable && !clientCheck.ok;
  const protocolData = useMemo(
    () => buildJobProtocolData({ job: protocolJobForDocument, profiles, signedAt: openedAtRef.current, payment: { enabled: false } }),
    [protocolJobForDocument, profiles],
  );

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;

    openedAtRef.current = new Date();
    setSavedRecord(protocolRecord || null);
    setEditing(!protocolRecord);
    setResolvedJob(job);
    setPaymentLoadError("");
    setHasSignature(false);
    setSignatureOpen(false);
    setSignatureDataUrl("");
    setSignatureRotation("auto");
    setSignaturePdfPreview("");
    setReusedSignature(false);
    previousSignatureRef.current = "";
    setDraftHasSignature(false);
    setSignatureCanvasReady(false);
    setIsGenerating(false);
    setSaveProgressLabel("");
    editScrollBaselineRef.current = null;
    setActionMenuOpen(false);
    setActionBusy("");
    setMessage("");
    autoSaveWhenOnlineRef.current = false;
    setAutoSaveAfterRestore(false);
    setClientDraft(createProtocolClientDraft(job));
    clientDraftTouchedRef.current = false;
    // 13.77: niezapisany podpis z wcześniejszego otwarcia (np. bez zasięgu) — przywracany po pobraniu danych płatności.
    pendingSignatureDraftRef.current = getProtocolSignatureDraft(job?.id);
    paymentInitializedForOpenRef.current = false;
    const initialProtocolNote = String(protocolRecord?.note || "").slice(0, PROTOCOL_NOTE_MAX_LENGTH);
    noteBaselineRef.current = initialProtocolNote;
    setProtocolNote(initialProtocolNote);
    setNoteOpen(Boolean(initialProtocolNote.trim()));

    const initializePayment = (sourceJob) => {
      const nextPaymentDraft = getProtocolPaymentDraft(sourceJob);
      paymentDraftBaselineRef.current = JSON.stringify(nextPaymentDraft);
      setPaymentDraft(nextPaymentDraft);
      paymentInitializedForOpenRef.current = true;
      setPaymentInitVersion((value) => value + 1);
    };

    if (hasJobPaymentSnapshot(job)) {
      initializePayment(job);
      setPaymentReady(true);
      return () => { cancelled = true; };
    }

    // Snapshoty zapisane przez starsze wersje aplikacji mogły nie zawierać
    // payment_*. Nie wolno wtedy interpretować braku pól jako "brak płatności".
    setPaymentReady(false);
    paymentDraftBaselineRef.current = "";
    setPaymentDraft(getProtocolPaymentDraft({}));

    void loadJobPaymentSnapshot({ supabase, jobId: job?.id })
      .then((paymentSnapshot) => {
        if (cancelled) return;
        const hydratedJob = { ...job, ...paymentSnapshot };
        setResolvedJob(hydratedJob);
        initializePayment(hydratedJob);
        setPaymentReady(true);
        onPaymentLoaded?.(paymentSnapshot);
      })
      .catch((error) => {
        if (cancelled) return;
        const errorMessage = error?.message || "Nie udało się pobrać aktualnych danych płatności.";
        setPaymentLoadError(errorMessage);
        setMessage(`Nie można bezpiecznie uzupełnić protokołu: ${errorMessage}`);
      });

    return () => { cancelled = true; };
  }, [open, job?.id, protocolRecord?.id]);

  // 13.85: świeże dane montażu z serwera (np. po pobraniu płatności) — jeśli pracownik nic jeszcze nie zmienił.
  useEffect(() => {
    if (!open || clientDraftTouchedRef.current) return;
    setClientDraft(createProtocolClientDraft(resolvedJob || job));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, resolvedJob]);

  useEffect(() => {
    if (!open) return undefined;
    let secondFrameId = 0;
    const firstFrameId = window.requestAnimationFrame(() => {
      secondFrameId = window.requestAnimationFrame(() => {
        protocolBottomStartRef.current?.scrollIntoView({ behavior: "auto", block: "start" });
      });
    });
    return () => {
      window.cancelAnimationFrame(firstFrameId);
      if (secondFrameId) window.cancelAnimationFrame(secondFrameId);
    };
  }, [open, job?.id, protocolRecord?.id]);

  useEffect(() => {
    if (!open || !editing || !editScrollBaselineRef.current) return undefined;
    let secondFrameId = 0;
    let settleTimerId = 0;
    let reapplyTimerId = 0;

    const revealProtocolBottom = () => {
      const target = protocolConfirmationRef.current;
      const footer = protocolFooterRef.current;
      if (!target || !footer) return;

      const footerHeight = Math.max(64, Math.round(footer.getBoundingClientRect().height || 0));
      target.style.scrollMarginBottom = `${footerHeight + 16}px`;
      target.scrollIntoView({ behavior: "auto", block: "end", inline: "nearest" });
    };

    const firstFrameId = window.requestAnimationFrame(() => {
      secondFrameId = window.requestAnimationFrame(() => {
        settleTimerId = window.setTimeout(() => {
          revealProtocolBottom();
          reapplyTimerId = window.setTimeout(revealProtocolBottom, 140);
        }, 80);
      });
    });

    return () => {
      window.cancelAnimationFrame(firstFrameId);
      if (secondFrameId) window.cancelAnimationFrame(secondFrameId);
      if (settleTimerId) window.clearTimeout(settleTimerId);
      if (reapplyTimerId) window.clearTimeout(reapplyTimerId);
    };
  }, [open, editing]);

  useEffect(() => {
    if (!signatureOpen) return undefined;
    const frameId = window.requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      const context = setupSignatureCanvas(canvas, { forceClear: true });
      signatureCanvasInkRef.current = false;
      signatureStrokesRef.current = [];
      if (!canvas || !context) return;
      if (!signatureDataUrl) {
        setSignatureCanvasReady(true);
        return;
      }
      const image = new Image();
      image.onload = () => {
        const rect = canvas.getBoundingClientRect();
        drawSignaturePreview(context, image, rect.width, rect.height);
        signatureCanvasInkRef.current = true;
        setSignatureCanvasReady(true);
      };
      image.src = signatureDataUrl;
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [signatureOpen, signatureDataUrl]);

  // ResizeObserver reaguje na zmianę samego pola, nie tylko na window.resize.
  // W iOS PWA obrót i aktualizacja 100dvh mogą nastąpić w różnych klatkach.
  useEffect(() => {
    if (!signatureOpen) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let frameId = 0;
    const syncSize = () => {
      frameId = 0;
      if (drawingRef.current) return;
      setupSignatureCanvas(canvas, { preserveDrawing: signatureCanvasInkRef.current });
    };
    const scheduleSync = () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      frameId = window.requestAnimationFrame(syncSize);
    };
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleSync) : null;
    observer?.observe(canvas);
    window.addEventListener("resize", scheduleSync);
    window.addEventListener("orientationchange", scheduleSync);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", scheduleSync);
      window.removeEventListener("orientationchange", scheduleSync);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [signatureOpen]);

  useEffect(() => {
    if (!actionMenuOpen || !savedRecord || editing) return undefined;
    const frameId = window.requestAnimationFrame(() => {
      outputActionsRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [actionMenuOpen, savedRecord?.id, editing]);

  // Render a preview of the same bitmap that will be embedded in the PDF.
  // Do not overwrite the original signed PNG in Storage.
  useEffect(() => {
    if (!editing || !hasSignature || !signatureDataUrl) {
      setSignaturePdfPreview("");
      return undefined;
    }
    let cancelled = false;
    orientSignatureForPdf(signatureDataUrl, signatureRotation)
      .then((url) => { if (!cancelled) setSignaturePdfPreview(url); })
      .catch(() => { if (!cancelled) setSignaturePdfPreview(""); });
    return () => { cancelled = true; };
  }, [editing, hasSignature, signatureDataUrl, signatureRotation]);

  function invalidateSignature() {
    if (!hasSignature && !signatureDataUrl) return;
    clearProtocolSignatureDraft(job?.id);
    setHasSignature(false);
    setSignatureDataUrl("");
    setReusedSignature(false);
    previousSignatureRef.current = "";
    setDraftHasSignature(false);
    setMessage("");
  }

  // 13.85: zmiana danych klienta po podpisie = klient podpisał inne dane → potrzebny nowy podpis.
  function updateClientDraft(patch) {
    if (hasSignature || signatureDataUrl) {
      invalidateSignature();
      setMessage("Zmieniono dane klienta — poproś klienta o ponowny podpis.");
    }
    clientDraftTouchedRef.current = true;
    setClientDraft((current) => ({ ...current, ...patch }));
  }

  function showClientDataProblem() {
    const problem = clientCheck.name.error || clientCheck.email.error;
    setMessage(problem ? `Uzupełnij dane klienta: ${problem}` : "Uzupełnij dane klienta.");
    if (typeof document !== "undefined") {
      document.querySelector('[data-testid="protocol-client-section"]')?.scrollIntoView?.({ behavior: "smooth", block: "center" });
    }
  }

  function updatePaymentDraft(patch) {
    invalidateSignature();
    setPaymentDraft((current) => ({ ...current, ...patch }));
  }

  function updateProtocolNote(value) {
    invalidateSignature();
    setProtocolNote(String(value || "").slice(0, PROTOCOL_NOTE_MAX_LENGTH));
  }

  function removeProtocolNote() {
    invalidateSignature();
    setProtocolNote("");
    setNoteOpen(false);
  }

  function getCurrentSigningSnapshot() {
    const payment = normalizePaymentConfirmation(paymentDraft);
    return createProtocolSigningSnapshot(buildJobProtocolData({
      job: protocolJobForDocument, profiles, signedAt: openedAtRef.current,
      payment, note: protocolNote,
    }));
  }

  async function beginEditingStoredProtocol() {
    // Wcześniejsze protokoły bez oddzielnego podpisu nadal wymagają nowego podpisu.
    editScrollBaselineRef.current = { pending: true };
    setEditing(true);
    setActionMenuOpen(false);
    setHasSignature(false);
    setSignatureDataUrl("");
    setReusedSignature(false);
    previousSignatureRef.current = "";
    setDraftHasSignature(false);
    setMessage("");
    // Starsze protokoły nie mają osobno zapisanego podpisu i zachowują dotychczasowy przebieg edycji.
    if (!savedRecord?.signature_path || !savedRecord?.signed_snapshot) return;
    try {
      const snapshot = getCurrentSigningSnapshot();
      if (!canReuseProtocolSignature(savedRecord, snapshot)) {
        setMessage("Ten protokół wymaga nowego podpisu. Automatyczne zachowanie podpisu dotyczy wyłącznie nowych protokołów i korekt adresu.");
        return;
      }
      const image = await loadStoredProtocolSignature({ supabase, record: savedRecord });
      setSignatureDataUrl(image);
      setHasSignature(true);
      setReusedSignature(true);
      setMessage(hasProtocolAddressCorrection(savedRecord, snapshot)
        ? "Poprzedni podpis zachowany. Nowy PDF zostanie oznaczony jako korekta adresu; oryginał pozostanie w historii."
        : "Podpis klienta zachowany. Możesz go zastąpić przyciskiem Podpisz ponownie.");
    } catch (error) {
      setMessage(error?.message || "Nie udało się załadować podpisu. Poproś klienta o nowy podpis.");
    }
  }

  function openSignature() {
    if (clientGateBlocked) {
      showClientDataProblem();
      return;
    }
    signatureCanvasInkRef.current = false;
    if (reusedSignature) {
      previousSignatureRef.current = signatureDataUrl;
      setSignatureDataUrl("");
      setHasSignature(false);
      setReusedSignature(false);
      setDraftHasSignature(false);
    } else {
      setDraftHasSignature(Boolean(signatureDataUrl));
    }
    setSignatureCanvasReady(false);
    setMessage("");
    setSignatureOpen(true);
  }

  function closeSignature() {
    drawingRef.current = false;
    lastPointRef.current = null;
    if (previousSignatureRef.current) {
      setSignatureDataUrl(previousSignatureRef.current);
      setHasSignature(true);
      setReusedSignature(true);
      setDraftHasSignature(true);
      previousSignatureRef.current = "";
    }
    setSignatureOpen(false);
  }

  function clearSignature() {
    setupSignatureCanvas(canvasRef.current, { forceClear: true });
    signatureCanvasInkRef.current = false;
    signatureStrokesRef.current = [];
    drawingRef.current = false;
    lastPointRef.current = null;
    setDraftHasSignature(false);
    setMessage("");
  }

  function startDrawing(event) {
    const canvas = canvasRef.current;
    if (!canvas || !signatureCanvasReady || isGenerating) return;
    event.preventDefault();
    // Przed PIERWSZYM dotykiem synchronizujemy bitmapę z bieżącym CSS,
    // nawet jeśli powiadomienie ResizeObserver dopiero nadejdzie.
    setupSignatureCanvas(canvas, { preserveDrawing: signatureCanvasInkRef.current });
    canvas.setPointerCapture?.(event.pointerId);
    const point = getCanvasPoint(canvas, event.nativeEvent || event);
    signatureStrokesRef.current.push([{ x: point.x, y: point.y }]);
    drawingRef.current = true;
    lastPointRef.current = {
      point,
      midpoint: point,
      width: SIGNATURE_BASE_WIDTH,
      moved: false,
    };
  }

  function continueDrawing(event) {
    const canvas = canvasRef.current;
    if (!canvas || !drawingRef.current || !lastPointRef.current) return;
    event.preventDefault();
    const context = canvas.getContext("2d");
    const points = getCoalescedSignaturePoints(canvas, event);
    const currentStroke = signatureStrokesRef.current[signatureStrokesRef.current.length - 1];
    if (currentStroke) points.forEach((point) => currentStroke.push({ x: point.x, y: point.y }));

    points.forEach((point) => {
      const state = lastPointRef.current;
      if (!state?.point) return;
      const midpoint = getSignatureMidpoint(state.point, point);
      const width = getSignatureStrokeWidth(state.point, point, state.width);

      context.beginPath();
      context.moveTo(state.midpoint.x, state.midpoint.y);
      context.quadraticCurveTo(state.point.x, state.point.y, midpoint.x, midpoint.y);
      context.lineWidth = width;
      context.stroke();
      signatureCanvasInkRef.current = true;

      lastPointRef.current = {
        point,
        midpoint,
        width,
        moved: true,
      };
    });

    if (points.length) setDraftHasSignature(true);
  }

  function stopDrawing(event) {
    if (!drawingRef.current) return;
    event?.preventDefault?.();
    const canvas = canvasRef.current;
    const state = lastPointRef.current;

    if (canvas && state?.point) {
      const context = canvas.getContext("2d");
      context.lineWidth = state.width || SIGNATURE_BASE_WIDTH;
      if (state.moved) {
        context.beginPath();
        context.moveTo(state.midpoint.x, state.midpoint.y);
        context.lineTo(state.point.x, state.point.y);
        context.stroke();
      } else {
        context.beginPath();
        context.arc(state.point.x, state.point.y, (state.width || SIGNATURE_BASE_WIDTH) / 2, 0, Math.PI * 2);
        context.fillStyle = "#142a3a";
        context.fill();
        signatureCanvasInkRef.current = true;
        setDraftHasSignature(true);
      }
    }

    drawingRef.current = false;
    lastPointRef.current = null;
  }

  function confirmSignature() {
    if (!draftHasSignature || !signatureCanvasReady || !canvasRef.current) return;
    setSignatureDataUrl(getTrimmedSignatureDataUrl(canvasRef.current));
    // 14.44: ułożenie wybrane z kierunku pisania; pracownik widzi podgląd i może je zmienić.
    const detectedAngle = detectSignatureWritingAngle(signatureStrokesRef.current);
    setSignatureRotation(detectedAngle === null ? "auto" : String(detectedAngle));
    setReusedSignature(false);
    previousSignatureRef.current = "";
    setHasSignature(true);
    setSignatureOpen(false);
    setMessage("");
  }

  async function createPdf() {
    if (!canWriteProtocol) {
      setMessage('Najpierw zapisz komplet tabliczek znamionowych JW/JZ. Dopiero wtedy można wystawić protokół.');
      return;
    }
    if (!paymentReady || paymentLoadError) {
      setMessage(paymentLoadError
        ? `Nie można zapisać protokołu bez aktualnych danych płatności: ${paymentLoadError}`
        : "Poczekaj na pobranie aktualnych danych płatności.");
      return;
    }
    if (!hasSignature || !signatureDataUrl || isGenerating) return;
    if (clientGateBlocked) {
      showClientDataProblem();
      return;
    }
    if (isProtocolOffline()) {
      // 13.77: bez internetu nie zaczynamy zapisu, który i tak skończyłby się limitem czasu.
      // 13.79 (prośba właściciela po teście iPhone): okno zamyka się od razu — podpis zostaje w aplikacji,
      // a po powrocie zasięgu na liście montaży pojawia się „Zapisz teraz”.
      logDiagnostic("protocol.save.offline-waiting", { jobId: String(job?.id || "") });
      saveProtocolSignatureDraft(job?.id, {
        signatureDataUrl,
        signatureRotation,
        paymentDraft,
        protocolNote,
        clientDraft: clientDataEditable ? clientDraft : null,
        baseStoragePath: savedRecord?.storage_path || "",
        snapshotKey: (() => { try { return JSON.stringify(getCurrentSigningSnapshot()); } catch { return ""; } })(),
      });
      if (getProtocolSignatureDraft(job?.id)) {
        if (typeof window !== "undefined") window.alert(PROTOCOL_OFFLINE_CLOSED_MESSAGE);
        onClose?.();
        return;
      }
      autoSaveWhenOnlineRef.current = true;
      setMessage(PROTOCOL_OFFLINE_WAITING_MESSAGE);
      return;
    }
    autoSaveWhenOnlineRef.current = false;
    setIsGenerating(true);
    setSaveProgressLabel("Rozpoczynam zapis…");
    setMessage("");
    await waitForProtocolUiPaint();
    try {
      const progress = { phase: "payment" };
      const saveOperation = (async () => {
        if (protocolRecordUnknown && !savedRecord) {
          // 13.78: protokół otwarty bez internetu — nie wiedzieliśmy, czy montaż ma już protokół.
          // Zapis nowego protokołu przy istniejącym zwróciłby stary (nowy podpis by przepadł po cichu).
          setSaveProgressLabel("Sprawdzam, czy montaż ma już protokół…");
          await waitForProtocolUiPaint();
          const latest = await withProtocolSaveTimeout(
            loadJobProtocolRecord({ supabase, jobId: job?.id }),
            { phase: "load-record", timeoutMs: PROTOCOL_SAVE_STEP_TIMEOUT_MS },
          );
          if (latest?.record) {
            const existingError = new Error(`Ten montaż ma już zapisany protokół${formatStoredProtocolDate(latest.record.signed_at || latest.record.created_at) ? ` (${formatStoredProtocolDate(latest.record.signed_at || latest.record.created_at)})` : ""}. Nowy podpis nie został zapisany — zamknij okno, otwórz protokół ponownie i użyj „Uzupełnij protokół”.`);
            existingError.code = "PROTOCOL_ALREADY_EXISTS";
            throw existingError;
          }
        }
        let clientPatch = {};
        if (clientDataEditable) {
          setSaveProgressLabel("Zapisuję dane klienta…");
          await waitForProtocolUiPaint();
          const clientSave = await withProtocolSaveTimeout(
            saveJobClientContact({ supabase, job: protocolJob, client: clientDraft.client, email: clientDraft.emailDeclined && !normalizeClientEmail(clientDraft.email) ? "" : clientDraft.email }),
            { phase: "client", timeoutMs: PROTOCOL_SAVE_STEP_TIMEOUT_MS },
          );
          clientPatch = clientSave?.patch || {};
        }
        setSaveProgressLabel("Zapisuję płatność…");
        await waitForProtocolUiPaint();
        const payment = normalizePaymentConfirmation(paymentDraft);
        const protocolNoteValue = String(protocolNote || "").trim().slice(0, PROTOCOL_NOTE_MAX_LENGTH);
        const paymentPatch = await withProtocolSaveTimeout(
          saveJobPaymentConfirmation({ supabase, job: protocolJob, payment }),
          { phase: "payment", timeoutMs: PROTOCOL_SAVE_STEP_TIMEOUT_MS },
        );
        const updatedJob = { ...protocolJobForDocument, ...paymentPatch };
        const signedSnapshot = getCurrentSigningSnapshot();
        const reuseStoredSignature = reusedSignature && Boolean(savedRecord);
        if (reuseStoredSignature && !canReuseProtocolSignature(savedRecord, signedSnapshot)) {
          throw new Error("Zmieniono dane inne niż adres. Poproś klienta o ponowny podpis.");
        }
        const addressCorrection = reuseStoredSignature && hasProtocolAddressCorrection(savedRecord, signedSnapshot);
        const signedAt = reuseStoredSignature ? new Date(savedRecord.signed_at) : new Date();
        progress.phase = "pdf";
        setSaveProgressLabel("Tworzę PDF…");
        await waitForProtocolUiPaint();
        const orientedSignatureDataUrl = await orientSignatureForPdf(signatureDataUrl, signatureRotation);
        // 14.38: podpis instalatora ze wzoru (brak/błąd → puste pole, zapis protokołu bez zmian).
        const installerSignatureDataUrl = await resolveInstallerSignature({ supabase, job: updatedJob });
        const result = await withProtocolSaveTimeout(
          createJobProtocolPdfFile({ job: updatedJob, profiles, signatureDataUrl: orientedSignatureDataUrl, signedAt, payment, note: protocolNoteValue, addressCorrection, installerSignatureDataUrl }),
          { phase: "pdf", timeoutMs: PROTOCOL_SAVE_STEP_TIMEOUT_MS },
        );
        progress.phase = "storage";
        setSaveProgressLabel("Zapisuję PDF…");
        await waitForProtocolUiPaint();
        const record = await storeJobProtocol({
          supabase,
          job: updatedJob,
          pdfBlob: result.pdfBlob,
          fileName: result.fileName,
          signedAt,
          note: protocolNoteValue,
          replaceExisting: Boolean(savedRecord),
          expectedStoragePath: savedRecord?.storage_path || "",
          signatureDataUrl: reuseStoredSignature ? "" : signatureDataUrl,
          reuseStoredSignature,
          signedSnapshot,
        });
        return { paymentPatch, clientPatch, record, protocolNoteValue, reused: reuseStoredSignature };
      })();
      const { paymentPatch, clientPatch, record, protocolNoteValue, reused } = await withProtocolSaveTimeout(saveOperation, {
        phase: () => progress.phase,
        timeoutMs: PROTOCOL_SAVE_TOTAL_TIMEOUT_MS,
      });
      const wasReplacement = Boolean(savedRecord);
      clearProtocolSignatureDraft(job?.id);
      setSavedRecord(record);
      setEditing(false);
      setResolvedJob((current) => ({ ...(current || job), ...(clientPatch || {}), ...paymentPatch }));
      paymentDraftBaselineRef.current = JSON.stringify(paymentDraft);
      noteBaselineRef.current = String(record?.note ?? protocolNoteValue ?? "").slice(0, PROTOCOL_NOTE_MAX_LENGTH);
      setProtocolNote(noteBaselineRef.current);
      setNoteOpen(Boolean(noteBaselineRef.current.trim()));
      setHasSignature(false);
      setSignatureDataUrl("");
      setReusedSignature(false);
      previousSignatureRef.current = "";
      setDraftHasSignature(false);
      setActionMenuOpen(false);
      setMessage(
        wasReplacement
          ? reused ? "Zapisano korektę protokołu z zachowanym podpisem. Poprzedni PDF jest dostępny w historii." : "Protokół został zaktualizowany i podpisany ponownie."
          : protocolIsCompleted
            ? "Protokół został zapisany przy zakończonym zleceniu."
            : "Protokół został zapisany. Możesz teraz zakończyć zlecenie po spełnieniu pozostałych warunków."
      );
      onSaved?.(record, { ...(clientPatch || {}), ...paymentPatch });
    } catch (error) {
      const rawErrorText = String(error?.message || error || "");
      const isSupabaseRequestTimeout = error?.code === "SUPABASE_REQUEST_TIMEOUT"
        || /supabase request timeout|aborterror/i.test(rawErrorText);
      if (isProtocolOffline() && error?.code !== "PROTOCOL_WRITE_CONFLICT") {
        // 13.77: zasięg zniknął w trakcie zapisu — podpis zostaje, ponowimy po powrocie internetu.
        autoSaveWhenOnlineRef.current = true;
        setMessage(PROTOCOL_OFFLINE_WAITING_MESSAGE);
      } else if (isProtocolSaveTimeoutError(error) || isSupabaseRequestTimeout) {
        logDiagnostic("protocol.save.timeout", {
          jobId: String(job?.id || ""),
          phase: String(error?.phase || (isSupabaseRequestTimeout ? "supabase" : "save")),
          timeoutMs: Number(error?.timeoutMs || error?.timeout_ms || 0),
        });
        setMessage(PROTOCOL_SAVE_TIMEOUT_MESSAGE);
      } else if (error?.code === "PROTOCOL_WRITE_CONFLICT") {
        setMessage(error?.message || "Aktywny protokół zmienił się w trakcie zapisu. Twój podpis pozostał w formularzu — odśwież i zdecyduj o ponownym zastąpieniu.");
      } else if (error?.name !== "AbortError") {
        setMessage(error?.message || "Nie udało się utworzyć i zapisać protokołu PDF.");
      }
    } finally {
      // Każda ścieżka — sukces, błąd i timeout — musi ponownie odblokować ekran.
      setIsGenerating(false);
      setSaveProgressLabel("");
    }
  }

  createPdfRef.current = createPdf;

  // 13.77: stan połączenia + automatyczny zapis po powrocie internetu (gdy zapis czekał na zasięg).
  useEffect(() => {
    if (!open || typeof window === "undefined") return undefined;
    const update = () => {
      const nowOnline = !isProtocolOffline();
      setOnline(nowOnline);
      if (nowOnline && autoSaveWhenOnlineRef.current) {
        autoSaveWhenOnlineRef.current = false;
        void createPdfRef.current?.();
      }
    };
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [open]);

  // 13.77: nowy, niezapisany podpis jest trzymany w pamięci aplikacji (z kluczem podpisanych danych).
  useEffect(() => {
    if (!open || !editing || !hasSignature || reusedSignature || !signatureDataUrl) return;
    let snapshotKey = "";
    try {
      // Płatność w trakcie wpisywania może być jeszcze niepełna (normalizePaymentConfirmation rzuca błąd) —
      // wtedy nie aktualizujemy szkicu; błąd nie może przerwać działania okna.
      snapshotKey = JSON.stringify(getCurrentSigningSnapshot());
    } catch {
      return;
    }
    saveProtocolSignatureDraft(job?.id, {
      signatureDataUrl,
      signatureRotation,
      paymentDraft,
      protocolNote,
      clientDraft: clientDataEditable ? clientDraft : null,
      baseStoragePath: savedRecord?.storage_path || "",
      snapshotKey,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing, hasSignature, reusedSignature, signatureDataUrl, signatureRotation, paymentDraft, protocolNote, protocolJobForDocument, profiles, clientDraft]);

  // 13.77: przywrócenie podpisu po ponownym otwarciu — tylko do identycznych podpisanych danych.
  useEffect(() => {
    const draft = pendingSignatureDraftRef.current;
    if (!open || !draft || !paymentReady || paymentLoadError || !paymentInitializedForOpenRef.current) return;
    pendingSignatureDraftRef.current = null;
    const draftPayment = draft.paymentDraft || paymentDraft;
    let snapshotKey = "";
    try {
      snapshotKey = JSON.stringify(createProtocolSigningSnapshot(buildJobProtocolData({
        job: draft.clientDraft ? applyClientDraftToJob(protocolJobBaseForDocument, draft.clientDraft) : protocolJobForDocument,
        profiles, signedAt: openedAtRef.current,
        payment: normalizePaymentConfirmation(draftPayment), note: draft.protocolNote,
      })));
    } catch {
      snapshotKey = "";
    }
    if (!canRestoreProtocolSignatureDraft(draft, snapshotKey, savedRecord?.storage_path || protocolRecord?.storage_path || "")) {
      clearProtocolSignatureDraft(job?.id);
      setMessage("Dane montażu albo protokół na serwerze zmieniły się od podpisu klienta — poproś klienta o nowy podpis.");
      return;
    }
    const savedAt = new Date(draft.savedAt);
    const time = Number.isNaN(savedAt.getTime()) ? "" : savedAt.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
    setEditing(true);
    if (draft.clientDraft) {
      clientDraftTouchedRef.current = true;
      setClientDraft(draft.clientDraft);
    }
    setPaymentDraft(draftPayment);
    setProtocolNote(draft.protocolNote);
    setNoteOpen(Boolean(draft.protocolNote.trim()));
    setSignatureDataUrl(draft.signatureDataUrl);
    setSignatureRotation(draft.signatureRotation || "auto");
    setReusedSignature(false);
    previousSignatureRef.current = "";
    setHasSignature(true);
    setDraftHasSignature(true);
    setMessage(`Przywrócono niezapisany podpis klienta${time ? ` z ${time}` : ""}. Sprawdź dane i naciśnij „Zapisz protokół”.`);
    if (autoSaveRestoredDraft) setAutoSaveAfterRestore(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, paymentReady, paymentLoadError, paymentInitVersion, protocolJobForDocument, profiles]);

  // 13.79: „Zapisz teraz” z paska — zapis zaraz po przywróceniu podpisu (z aktualnym stanem okna).
  useEffect(() => {
    if (!open || !autoSaveAfterRestore || !hasSignature || !signatureDataUrl || !paymentReady || isGenerating) return;
    setAutoSaveAfterRestore(false);
    void createPdfRef.current?.();
  }, [open, autoSaveAfterRestore, hasSignature, signatureDataUrl, paymentReady, isGenerating]);

  // 13.77: zamknięcie z nowym, niezapisanym podpisem wymaga potwierdzenia (podpis zostaje w pamięci aplikacji).
  function handleClose() {
    if (editing && hasSignature && !reusedSignature && signatureDataUrl && typeof window !== "undefined"
      && !window.confirm(PROTOCOL_CLOSE_UNSAVED_CONFIRM)) return;
    onClose?.();
  }

  async function runSavedAction(action, targetRecord = savedRecord) {
    if (!savedRecord || actionBusy) return;
    if (action === "email" && emailResend && !window.confirm(describeProtocolResendQuestion({ state: protocolEmailState, job: protocolJob }))) return;
    setActionBusy(action);
    setMessage("");
    try {
      if (action === "download") {
        await downloadStoredJobProtocol({ supabase, record: targetRecord });
        setMessage("Pobieranie protokołu zostało uruchomione.");
      } else if (action === "email") {
        const result = await sendJobProtocolEmail({ supabase, record: savedRecord, job: protocolJob, forceNewAttempt: emailResend });
        setMessage(describeProtocolEmailResult(result));
        onEmailSent?.();
      } else {
        await openStoredJobProtocolPdfPreview({ supabase, record: targetRecord });
        setMessage("PDF został otwarty w podglądzie iOS. Użyj Udostępnij i wybierz Phomemo.");
      }
    } catch (error) {
      if (error?.name !== "AbortError") setMessage(error?.message || "Nie udało się wykonać operacji na protokole.");
    } finally {
      setActionBusy("");
    }
  }

  const paymentDraftDirty = paymentReady && JSON.stringify(paymentDraft) !== paymentDraftBaselineRef.current;
  const protocolNoteDirty = protocolNote !== noteBaselineRef.current;
  const protocolHasUnsavedWork = Boolean(open && (isGenerating || (hasSignature && !reusedSignature) || (draftHasSignature && !reusedSignature) || paymentDraftDirty || protocolNoteDirty));
  const storedPayment = paymentReady ? getPaymentDraftFromJob(protocolJob) : { enabled: false, amount: "", method: "", paidDate: "" };
  const paymentVisible = editing ? paymentDraft : storedPayment;
  const recipientEmail = getJobProtocolRecipientEmail(protocolJob);
  const canSendEmail = isValidProtocolEmail(recipientEmail);
  const emailResend = isProtocolResend(protocolEmailState);
  const techniciansDisplay = protocolData.technicians.join(", ");

  return (
    <>
      <AppModal
        open={open}
        warnBeforeUnload={protocolHasUnsavedWork}
        onClose={isGenerating || signatureOpen ? undefined : handleClose}
        overlayClassName="formOverlay mobileDeviceWizardOverlay"
        contentClassName="card modal mobileDeviceWizardModal protocolWizardModal"
        contentRef={protocolModalRef}
        lockPagePosition
        closeOnOverlay={!isGenerating && !signatureOpen}
        closeOnEscape={!isGenerating && !signatureOpen}
      >
        <div className="mobileDeviceWizard mobileProtocolWizard">
          <div className="mobileDeviceWizardHeader">
            <button type="button" className="mobileDeviceWizardBack" onClick={handleClose} disabled={isGenerating} aria-label="Wróć"><ProtocolBackIcon /></button>
            <h2>Protokół klienta</h2>
            <button type="button" className="mobileDeviceWizardClose" onClick={handleClose} disabled={isGenerating}>Zamknij</button>
          </div>
          <div className="mobileDeviceWizardBody mobileProtocolWizardBody">
            <p className="protocolTestClientName">{protocolData.client}</p>
            {protocolRecordUnknown && !savedRecord ? (
              <div className="protocolTestMessage" role="status" data-testid="protocol-record-unknown">Nie udało się sprawdzić, czy montaż ma już protokół (brak internetu). Przed zapisem aplikacja to sprawdzi.</div>
            ) : null}
            {!online && editing ? (
              <div className="protocolTestMessage" role="status" data-testid="protocol-offline-notice">{PROTOCOL_OFFLINE_NOTICE}</div>
            ) : null}
            <div className={`protocolTestNotice${savedRecord && !editing ? " saved" : ""}`} role="note">
              {savedRecord && !editing
                ? `Protokół podpisany i zapisany${formatStoredProtocolDate(savedRecord.signed_at || savedRecord.created_at) ? ` · ${formatStoredProtocolDate(savedRecord.signed_at || savedRecord.created_at)}` : ""}.`
                : protocolIsCompleted
                  ? "Protokół można uzupełnić lub podpisać ponownie."
                  : "Wypełnij, podpisz i zapisz protokół przed zakończeniem montażu."}
            </div>

            <section className="protocolTestSection">
              <h3>Dane z karty zlecenia</h3>
              <dl className="protocolTestDetails">
                <div><dt>Klient</dt><dd>{protocolData.client}</dd></div>
                <div><dt>Telefon</dt><dd>{protocolData.phone}</dd></div>
                <div><dt>E-mail</dt><dd>{protocolData.email}</dd></div>
                <div><dt>Adres</dt><dd>{protocolData.address}</dd></div>
                <div><dt>Data montażu</dt><dd>{protocolData.installationDate}</dd></div>
                <div><dt>Monterzy</dt><dd>{techniciansDisplay}</dd></div>
              </dl>
            </section>

            <section className="protocolTestSection">
              <h3>Urządzenia i tabliczki</h3>
              <div className="protocolTestDevices">
                <div className="protocolTestDeviceHeader"><span>Urządzenie</span><span>Dane z tabliczki</span></div>
                {protocolData.deviceRows.length ? protocolData.deviceRows.map((row, index) => (
                  <div className="protocolTestDeviceRow" key={`${row.unit}-${index}`}>
                    <strong>{row.unit}</strong>
                    <span className="protocolTestDeviceModel">{formatProtocolDevicePreviewModel(row.model)}</span>
                    <span className="protocolTestDeviceMeta">
                      <span className="protocolTestDeviceType">
                        {row.unit === "JZ" ? "Jednostka Z" : "Jednostka W"} · urządzenie {row.deviceIndex || 1}
                      </span>
                      <span className="protocolTestDeviceSerial">S/N: {row.serialNumber}</span>
                    </span>
                  </div>
                )) : <div className="protocolTestEmpty">Brak urządzeń w karcie zlecenia.</div>}
              </div>
              <div className="protocolTestPhotoSummary">
                <span>Tabliczki: <strong>{protocolData.readyNameplateCount} z {protocolData.requiredNameplateCount}</strong></span>
                <span>Pozostałe zdjęcia: <strong>{protocolData.regularPhotoCount}</strong></span>
              </div>
            </section>

            <div ref={protocolBottomStartRef} className="protocolBottomStartAnchor" aria-hidden="true" />
            {!paymentReady ? (
              <section className="protocolTestSection protocolPaymentSection">
                <div className="protocolPaymentHeading"><h3>Potwierdzenie zapłaty</h3></div>
                <div className="protocolTestNotice" role="status">
                  {paymentLoadError
                    ? `Nie udało się pobrać aktualnych danych płatności: ${paymentLoadError}`
                    : "Pobieranie aktualnych danych płatności…"}
                </div>
              </section>
            ) : editing || paymentVisible.enabled ? <section className="protocolTestSection protocolPaymentSection">
              <div className="protocolPaymentHeading">
                <h3>Potwierdzenie zapłaty</h3>
              </div>
              {editing ? (
                <div className="protocolPaymentForm">
                  <label className="protocolPaymentMethodField"><span>Sposób płatności</span><select className="input" value={paymentDraft.method} onChange={(event) => updatePaymentDraft({ method: event.target.value })} disabled={isGenerating}>{paymentDraft.method ? null : <option value="" disabled>Gotówka lub przelew</option>}{PAYMENT_METHODS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
                  <label className="protocolPaymentAmountField"><span>{paymentDraft.method === "transfer" ? "Kwota (opcjonalna)" : "Kwota"}</span><div className="protocolPaymentAmount"><input className="input" inputMode="decimal" placeholder={paymentDraft.method === "transfer" ? "0,00 — można pominąć" : "0,00"} value={paymentDraft.amount} onChange={(event) => updatePaymentDraft({ amount: event.target.value })} disabled={isGenerating} /><b>zł</b></div></label>
                  <label className="protocolPaymentDateField"><span>Data zapłaty</span><div className="protocolPaymentDateShell"><input className="protocolPaymentDateInput" type="date" value={paymentDraft.paidDate} onChange={(event) => updatePaymentDraft({ paidDate: event.target.value })} disabled={isGenerating} /></div></label>
                </div>
              ) : null}
              {paymentVisible.enabled && !editing ? (
                <dl className="protocolPaymentSummary">
                  {paymentVisible.amount != null && Number(paymentVisible.amount) > 0 ? <div><dt>Kwota</dt><dd>{formatPaymentAmount(paymentVisible.amount)}</dd></div> : null}
                  <div><dt>Sposób</dt><dd>{getPaymentMethodLabel(paymentVisible.method)}</dd></div>
                  <div><dt>Data</dt><dd>{paymentVisible.paidDate.split("-").reverse().join(".")}</dd></div>
                </dl>
              ) : null}
            </section> : null}

            {editing && !noteOpen ? (
              <button type="button" className="btn protocolNoteToggle" onClick={() => setNoteOpen(true)} disabled={isGenerating}>
                <span aria-hidden="true">＋</span>
                <span>Dodaj uwagę <small>(opcjonalnie)</small></span>
              </button>
            ) : null}

            {noteOpen || (!editing && protocolNote.trim()) ? (
              <section className="protocolTestSection protocolNoteSection">
                <div className="protocolNoteHeading">
                  <h3>Uwagi <small>(opcjonalnie)</small></h3>
                  {editing ? <button type="button" className="protocolNoteRemove" onClick={removeProtocolNote} disabled={isGenerating}>Usuń</button> : null}
                </div>
                {editing ? (
                  <>
                    <textarea
                      className="input protocolNoteInput"
                      value={protocolNote}
                      maxLength={PROTOCOL_NOTE_MAX_LENGTH}
                      rows={3}
                      placeholder="Np. utrudniony dostęp do jednostki, dodatkowe ustalenia z klientem…"
                      onChange={(event) => updateProtocolNote(event.target.value)}
                      disabled={isGenerating}
                    />
                    <div className="protocolNoteCounter">{protocolNote.length}/{PROTOCOL_NOTE_MAX_LENGTH}</div>
                  </>
                ) : (
                  <div className="protocolNoteReadOnly">{protocolNote}</div>
                )}
              </section>
            ) : null}

            {clientDataEditable ? (
              <section className={`protocolTestSection protocolClientSection${clientGateBlocked ? " needsAttention" : ""}`} data-testid="protocol-client-section">
                <h3>Dane klienta <small>(sprawdź z klientem przed podpisem)</small></h3>
                <label className="protocolClientField">
                  <span>{clientDraft.isCompany ? "Nazwa firmy" : "Imię i nazwisko"}</span>
                  <input
                    className="input"
                    data-testid="protocol-client-name"
                    value={clientDraft.client}
                    autoComplete="off"
                    autoCapitalize="words"
                    placeholder={clientDraft.isCompany ? "np. Firma Instal sp. z o.o." : "np. Jan Kowalski"}
                    onChange={(event) => updateClientDraft({ client: event.target.value })}
                    disabled={isGenerating}
                  />
                </label>
                <label className="protocolClientCheck">
                  <input type="checkbox" data-testid="protocol-client-company" checked={clientDraft.isCompany} onChange={(event) => updateClientDraft({ isCompany: event.target.checked })} disabled={isGenerating} />
                  <span>Firma (nazwa firmy zamiast imienia i nazwiska)</span>
                </label>
                {clientCheck.name.error ? <div className="protocolClientError" role="alert" data-testid="protocol-client-name-error">{clientCheck.name.error}</div> : null}
                {!clientCheck.name.error && clientCheck.name.hint ? <div className="protocolClientHint" data-testid="protocol-client-name-hint">{clientCheck.name.hint}</div> : null}
                <label className="protocolClientField">
                  <span>E-mail <small>(protokół i faktura)</small></span>
                  <input
                    className="input"
                    data-testid="protocol-client-email"
                    type="email"
                    inputMode="email"
                    autoComplete="off"
                    autoCapitalize="none"
                    value={clientDraft.email}
                    placeholder={clientDraft.emailDeclined ? "Klient nie podał e-maila" : "np. jan.kowalski@gmail.com"}
                    onChange={(event) => updateClientDraft({ email: event.target.value, emailDeclined: event.target.value.trim() ? false : clientDraft.emailDeclined })}
                    disabled={isGenerating}
                  />
                </label>
                <label className="protocolClientCheck">
                  <input type="checkbox" data-testid="protocol-client-no-email" checked={clientDraft.emailDeclined && !normalizeClientEmail(clientDraft.email)} onChange={(event) => updateClientDraft({ emailDeclined: event.target.checked, email: event.target.checked ? "" : clientDraft.email })} disabled={isGenerating} />
                  <span>Klient nie podał e-maila</span>
                </label>
                {clientCheck.email.error ? (
                  <div className="protocolClientError" role="alert" data-testid="protocol-client-email-error">
                    {clientCheck.email.error}
                    {clientCheck.email.suggestion ? (
                      <button type="button" className="btn protocolClientFix" data-testid="protocol-client-email-fix" onClick={() => updateClientDraft({ email: clientCheck.email.suggestion })} disabled={isGenerating}>Popraw na {clientCheck.email.suggestion}</button>
                    ) : null}
                  </div>
                ) : null}
              </section>
            ) : null}

            <section ref={protocolConfirmationRef} className="protocolTestSection">
              <h3>Potwierdzenie klienta</h3>
              <div className={`protocolTestSignatureStatus${hasSignature || (savedRecord && !editing) ? " ready" : ""}`}>
                {hasSignature || (savedRecord && !editing) ? <div>
                  <strong>{savedRecord && !editing ? "Protokół podpisany i zapisany" : "Podpis klienta zapisany"}</strong>
                  {savedRecord && !editing ? null : <span>{reusedSignature ? "Zachowano wcześniejszy podpis klienta. Możesz podpisać ponownie." : "Możesz zapisać protokół PDF albo zmienić podpis."}</span>}
                </div> : null}
                {editing && hasSignature && signatureDataUrl ? (
                  <div className="protocolSignaturePdfOrientation" style={{ width: "100%", marginTop: 12 }}>
                    <label htmlFor="protocolSignatureRotationMode" style={{ display: "block", marginBottom: 6, fontWeight: 750 }}>
                      Ułożenie podpisu na protokole PDF
                    </label>
                    <select id="protocolSignatureRotationMode" className="input"
                      value={signatureRotation} onChange={(event) => setSignatureRotation(event.target.value)}
                      disabled={isGenerating}>
                      <option value="auto">Automatycznie (według kształtu podpisu)</option>
                      <option value="0">Bez obrotu</option>
                      <option value="90">Obróć 90° w prawo</option>
                      <option value="270">Obróć 90° w lewo</option>
                      <option value="180">Obróć 180°</option>
                    </select>
                    <div style={{ width: "100%", minHeight: 84, marginTop: 8, padding: 8, background: "#fff", border: "1px solid #d6e0ec", borderRadius: 10, textAlign: "center" }}>
                      {signaturePdfPreview || signatureDataUrl ? (
                        // 13.79 (test iPhone): podgląd potrafił utknąć na „Przygotowuję…” po przywróceniu podpisu —
                        // do czasu przygotowania obrotu pokazujemy sam podpis.
                        <img src={signaturePdfPreview || signatureDataUrl} alt="Podgląd ułożenia podpisu na PDF" style={{ maxWidth: "100%", maxHeight: 72, objectFit: "contain" }} />
                      ) : "Przygotowuję podgląd podpisu…"}
                    </div>
                    <small>Obracamy tylko podpis na nowym PDF. Oryginalny zapis klienta pozostaje niezmieniony.</small>
                  </div>
                ) : null}
                {editing ? (
                  <button type="button" className="btn protocolTestSignatureOpen" data-testid="protocol-signature-open" onClick={openSignature} disabled={isGenerating || clientGateBlocked || !paymentReady || Boolean(paymentLoadError)}>{reusedSignature ? "Podpisz ponownie" : hasSignature ? "Zmień podpis" : "Podpis klienta"}</button>
                ) : (
                  <button type="button" className="btn protocolTestSignatureOpen" onClick={beginEditingStoredProtocol} disabled={!paymentReady || Boolean(paymentLoadError)}>Uzupełnij protokół</button>
                )}
              </div>
            </section>

            {actionMenuOpen && savedRecord && !editing ? (
              <section ref={outputActionsRef} className="protocolOutputActions" aria-label="Drukowanie i wysyłka protokołu">
                <h3>{protocolIsCompleted ? "Drukuj lub wyślij" : "Drukuj"}</h3>
                <button type="button" className="btn primary" onClick={() => runSavedAction("print")} disabled={Boolean(actionBusy)}>{actionBusy === "print" ? "Przygotowuję..." : "Drukuj protokół"}</button>
                {/* 15.61 (właściciel 28.12.2026): przed zakończeniem samo „Drukuj” — mail wychodzi sam po zakończeniu,
                    a ręczna wysyłka jest dopiero przy zakończonym montażu (np. gdy klient go nie dostał). */}
                {protocolIsCompleted ? (
                  <div className="protocolEmailAction">
                    <button type="button" className="btn" onClick={() => runSavedAction("email")} disabled={Boolean(actionBusy) || !canSendEmail}>{actionBusy === "email" ? "Wysyłam..." : emailResend ? "Wyślij ponownie" : `Wyślij z ${JOB_PROTOCOL_EMAIL_SENDER}`}</button>
                    <span>{canSendEmail ? `Do: ${recipientEmail}` : "Uzupełnij prawidłowy e-mail klienta w zleceniu."}</span>
                  </div>
                ) : null}
                <button type="button" className="btn" onClick={() => runSavedAction("download")} disabled={Boolean(actionBusy)}>{actionBusy === "download" ? "Pobieram..." : "Zapisz PDF w telefonie"}</button>
                {savedRecord.revision_history?.length ? (
                  <div className="protocolPreviousVersions">
                    <strong>Poprzednie wersje protokołu</strong>
                    {savedRecord.revision_history.map((entry, index) => (
                      <div key={`${entry.storage_path}-${index}`} className="protocolPreviousVersion">
                        <span>{`Wersja ${index + 1} · ${formatStoredProtocolDate(entry.signed_at)}`}</span>
                        <button type="button" className="btn" disabled={Boolean(actionBusy)} onClick={() => runSavedAction("download", entry)}>Pobierz starszy PDF</button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </section>
            ) : null}
            {message ? <div className="protocolTestMessage" role="status">{message}</div> : null}
          </div>

          <div ref={protocolFooterRef} className="mobileDeviceWizardFooter">
            <div className="protocolTestFooterActions">
              <button type="button" className="btn" onClick={handleClose} disabled={isGenerating || Boolean(actionBusy)}>Zamknij</button>
              {savedRecord && !editing ? (
                <button type="button" className="btn primary protocolTestGenerate" onClick={() => setActionMenuOpen((value) => !value)} disabled={Boolean(actionBusy)}>{protocolIsCompleted ? "Drukuj lub wyślij" : "Drukuj"}</button>
              ) : (
                <button type="button" className="btn primary protocolTestGenerate" onClick={createPdf} disabled={!canWriteProtocol || !hasSignature || clientGateBlocked || isGenerating || !paymentReady || Boolean(paymentLoadError)} aria-busy={isGenerating}>{isGenerating ? (saveProgressLabel || "Zapisuję protokół…") : "Zapisz protokół"}</button>
              )}
            </div>
          </div>
        </div>
      </AppModal>

      <AppModal open={signatureOpen} onClose={closeSignature} overlayClassName="protocolSignatureOverlay" contentClassName="protocolSignatureModal" closeOnOverlay={false} closeOnEscape>
        <div className="protocolSignatureScreen">
          <div className="protocolSignatureHeader">
            <button type="button" className="protocolSignatureBack" onClick={closeSignature} aria-label="Wróć"><ProtocolBackIcon /></button>
            <div><h2>Podpis klienta</h2><p>{protocolData.client}</p></div>
          </div>
          <p className="protocolSignatureInstruction">Proszę podpisać się palcem w białym polu. Ten ekran nie przewija się podczas podpisywania.</p>
          <div className="protocolSignatureCanvasWrap">
            <canvas ref={canvasRef} id="protocol-test-signature" className="protocolSignatureCanvas" onPointerDown={startDrawing} onPointerMove={continueDrawing} onPointerUp={stopDrawing} onPointerCancel={stopDrawing} onPointerLeave={stopDrawing} aria-label="Pole podpisu klienta" />
          </div>
          <div className="protocolSignatureActions">
            <button type="button" className="btn" onClick={clearSignature} disabled={!draftHasSignature || !signatureCanvasReady}>Wyczyść podpis</button>
            <button type="button" className="btn primary" onClick={confirmSignature} disabled={!draftHasSignature || !signatureCanvasReady}>Zatwierdź podpis</button>
          </div>
        </div>
      </AppModal>
    </>
  );
}

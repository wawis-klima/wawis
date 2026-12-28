import React from "react";
import MOBILE_DEVICE_TABLE_V889_CSS from "./mobile-device-table-v889.css.js";
import { IconCalendar, IconCamera, IconCheckCircle, IconClock, IconFileText, IconImage, IconMail, IconMapPin, IconMessageCircle, IconPhone, IconUsers } from "./ui.jsx";
import { getInitials, getViewerNames, renderInitialBadges } from "../utils/jobHelpers.jsx";
import JobAddressLink from "./JobAddressLink.jsx";
import { canAddJobComment, canDeleteJob, canDeleteJobComment, canEditJob, canManageAdminNote, canManageJobViewers, canModifyJobPhotos, canWorkerFinishJob, canWorkerRestartJob, isWorkerLockedCompletedJob, STATUSES } from "../utils/jobPermissions.js";
import { getDeviceIndoorUnits, getDeviceOutdoorModel, getJobDeviceRows } from "../modules/job-devices.js";
import { getNameplatePhotoMetadata } from "../modules/photos.js";
import { areJobNameplatesReadyForProtocol, formatMissingNameplateMessage, getJobNameplateCompletion, getLatestNameplatePhotoForUnit, isNameplatePhotoReady } from "../modules/nameplate-requirements.js";
import { getManualNameplateVerification, setManualNameplateVerification } from "../../modules/nameplate-verification.js";
import { formatStoredProtocolDate, loadJobProtocolRecord } from "../modules/job-protocol-storage.js";
import { getJobProtocolRecipientEmail, isValidProtocolEmail } from "../modules/job-protocol-email.js";
import { describeProtocolEmailState, getProtocolEmailState, loadProtocolEmailLog } from "../modules/protocol-email-status.js";
import { isTransientSupabaseError } from "../modules/supabase-errors.js";
import { blockUnsavedWork } from "../../modules/update-reload-guard.js";
import ProtocolTestModal from "./modals/ProtocolTestModal.jsx";
import ConfirmActionModal from "./modals/ConfirmActionModal.jsx";
import SmoothCollapse from "./jobs/SmoothCollapse.jsx";
import { JobDeviceQrScanner, JobDeviceQrStickerRow, unassignJobDeviceQrSticker, useJobQrStickers } from "./qr/JobDeviceQrSticker.jsx";
import { formatMissingQrDevices, formatQrStickerCode, missingJobQrStickers } from "../../modules/qr-stickers.js";
import { openLeakTestProtocolPdf } from "../modules/leak-test-protocol-pdf.js";
import { loadConfirmedInvoiceInfo, openFakturowniaInvoicePdf } from "../modules/invoice-pdf.js";
import "./qr/QrStickerScanner.css";

const PROTOCOL_READ_TIMEOUT_MS = 3200;
const PROTOCOL_READ_RETRY_DELAYS_MS = Object.freeze([0, 500]);

function formatInstallationDate(dateStr = "") {
  if (!dateStr) return "-";
  const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    return `${match[3]}.${match[2]}.${match[1].slice(-2)}`;
  }
  return dateStr;
}

function formatCompletionDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pl-PL', {
    timeZone: 'Europe/Warsaw',
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatViewerChipName(fullName = "") {
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0];
  const [firstName, ...rest] = parts;
  return `${firstName.charAt(0)}. ${rest.join(" ")}`;
}

function useAutoFitSingleLineText(text, { maxFontSize, minFontSize = 10.5 }) {
  const elementRef = React.useRef(null);

  React.useLayoutEffect(() => {
    const element = elementRef.current;
    if (!element) return undefined;

    const container = element.parentElement;
    if (!container) return undefined;

    let animationFrame = 0;
    let cancelled = false;

    const fitText = () => {
      if (cancelled) return;

      element.style.setProperty('font-size', `${maxFontSize}px`, 'important');
      element.dataset.autoFit = 'default';
      element.dataset.autoFitFont = maxFontSize.toFixed(1);

      const availableWidth = Math.max(0, container.clientWidth - 2);
      const naturalWidth = element.scrollWidth;
      if (!availableWidth || naturalWidth <= availableWidth) return;

      const proportionalSize = maxFontSize * (availableWidth / naturalWidth) * 0.98;
      const fittedSize = Math.max(minFontSize, Math.floor(proportionalSize * 10) / 10);
      element.style.setProperty('font-size', `${fittedSize}px`, 'important');
      element.dataset.autoFit = 'reduced';
      element.dataset.autoFitFont = fittedSize.toFixed(1);
    };

    const scheduleFit = () => {
      cancelAnimationFrame(animationFrame);
      animationFrame = requestAnimationFrame(fitText);
    };

    scheduleFit();
    const resizeObserver = typeof ResizeObserver === 'function'
      ? new ResizeObserver(scheduleFit)
      : null;
    resizeObserver?.observe(container);
    if (document.fonts?.ready) {
      void document.fonts.ready.then(scheduleFit).catch(() => {});
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(animationFrame);
      resizeObserver?.disconnect();
    };
  }, [maxFontSize, minFontSize, text]);

  return elementRef;
}

function DeviceUnitDocumentationRow({
  unitCode,
  unitLabel,
  model,
  photo,
  photoIndex,
  previewPhotos,
  openPreview,
  openEditor,
  busy,
  retryPhotoUpload,
  isAdmin = false,
  manualVerification = null,
  manualVerificationBusy = false,
  onToggleManualVerification,
  onDeleteIndoorUnit,
}) {
  const photoUrl = photo?.thumbnail_image_url || photo?.local_preview_url || photo?.image_url || photo?.signed_url || photo?.original_image_url || '';
  const uploadStatus = String(photo?.upload_status || '').trim();
  const isLocal = uploadStatus === 'local';
  const isUploading = uploadStatus === 'uploading';
  const isFailed = uploadStatus === 'error';
  const isReady = isNameplatePhotoReady(photo);
  const isManuallyVerified = Boolean(manualVerification) && !isReady;
  const effectiveReady = isReady || isManuallyVerified;
  const modelLabel = String(model || '').trim() || 'Model nieuzupełniony';
  const isOutdoor = unitCode === 'JZ';

  function handleAction() {
    if (isUploading || busy) return;
    if (isFailed && photo) {
      retryPhotoUpload?.(photo);
      return;
    }
    if ((isReady || isLocal) && photo) {
      openPreview(photo, photoIndex, previewPhotos);
      return;
    }
    openEditor?.();
  }

  function handleKeyDown(event) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    handleAction();
  }

  const actionLabel = isUploading
    ? 'Wysyłanie tabliczki'
    : isFailed
      ? 'Wyślij ponownie tabliczkę'
      : (isReady || isLocal)
        ? 'Otwórz tabliczkę znamionową'
        : 'Dodaj tabliczkę znamionową';

  const statusLabel = isManuallyVerified
    ? 'Potwierdzono ręcznie'
    : uploadStatus === 'local'
      ? 'Zapisano na telefonie'
      : uploadStatus === 'uploading'
        ? 'Wysyłanie'
        : uploadStatus === 'error'
          ? 'Błąd wysyłania'
          : photo
            ? 'Zapisano w systemie'
            : 'Brak tabliczki';

  const stateLabel = isReady
    ? 'Tabliczka zapisana'
    : isManuallyVerified
      ? 'Tabliczka potwierdzona ręcznie przez administratora'
      : isUploading
        ? 'Wysyłanie tabliczki'
        : isFailed
          ? 'Błąd wysyłania tabliczki'
          : isLocal
            ? 'Tabliczka zapisana na telefonie'
            : 'Brak tabliczki';

  return (
    <div
      className={`deviceUnitDocumentationRow${effectiveReady ? ' hasNameplate' : ' missingNameplate'}${isManuallyVerified ? ' manualNameplate' : ''}`}
      role="button"
      tabIndex={busy || isUploading ? -1 : 0}
      aria-disabled={busy || isUploading}
      aria-label={`${actionLabel} ${unitCode}`}
      title={`${actionLabel} ${unitCode}`}
      onClick={handleAction}
      onKeyDown={handleKeyDown}
    >
      <div className="deviceUnitDocumentationIdentity">
        <span className={`deviceUnitDocumentationCode ${isOutdoor ? 'outdoor' : 'indoor'}`}>{unitCode}</span>
        <span className="deviceUnitDocumentationKind">{unitLabel}</span>
      </div>
      <div className="deviceUnitDocumentationModel" title={modelLabel}>
        <span>{modelLabel}</span>
      </div>
      <div className="deviceUnitDocumentationStatus" aria-label={`Tabliczka ${unitCode}: ${statusLabel}`}>
        <IconFileText />
        <span className={`deviceUnitDocumentationSync sync-${isManuallyVerified ? 'manual' : (photo ? (uploadStatus || 'uploaded') : 'missing')}`}>{statusLabel}</span>
      </div>
      <div
        className={`deviceUnitDocumentationState ${isReady ? 'ready' : isManuallyVerified ? 'manual' : isFailed ? 'error' : isUploading ? 'uploading' : isLocal ? 'local' : 'missing'}`}
        role="img"
        aria-label={stateLabel}
        title={stateLabel}
      >
        <span aria-hidden="true">{effectiveReady ? '✓' : isFailed ? '!' : isUploading ? '↻' : isLocal ? '•' : '—'}</span>
      </div>
      {isAdmin && typeof onDeleteIndoorUnit === 'function' ? (
        <button
          type="button"
          className="deviceUnitDocumentationRemoveBtn"
          disabled={Boolean(busy || manualVerificationBusy || isUploading)}
          onClick={(event) => { event.stopPropagation(); onDeleteIndoorUnit(); }}
          onKeyDown={(event) => event.stopPropagation()}
          aria-label={`Usuń jednostkę ${unitCode}`}
        >
          Usuń
        </button>
      ) : null}
      {isAdmin && !isReady ? (
        <button
          type="button"
          className={`deviceUnitManualVerifyBtn${isManuallyVerified ? ' revoke' : ''}`}
          disabled={Boolean(busy || manualVerificationBusy || isUploading)}
          onClick={(event) => {
            event.stopPropagation();
            onToggleManualVerification?.(!isManuallyVerified);
          }}
          onKeyDown={(event) => event.stopPropagation()}
          title={isManuallyVerified
            ? `Cofnij ręczne potwierdzenie ${unitCode}`
            : `Potwierdź ręcznie ${unitCode} bez zdjęcia`}
        >
          {manualVerificationBusy
            ? 'Zapisywanie...'
            : (isManuallyVerified ? 'Cofnij ręczne' : 'Potwierdź ręcznie')}
        </button>
      ) : null}
    </div>
  );
}

function getPhotoUploadStatusLabel(photo = {}) {
  const explicitLabel = String(photo.upload_status_label || "").trim();
  if (explicitLabel) return explicitLabel;
  const status = String(photo.upload_status || "").trim();
  if (status === "local") return "Zapisano na telefonie";
  if (status === "uploading") return "Wysyłanie";
  if (status === "uploaded") return "Zapisano w systemie";
  if (status === "error") return "Błąd wysyłania";
  return "";
}

export default function JobDetailsPanel({
  selectedJob,
  isAdmin,
  quickProtocolRequest = null,
  onQuickProtocolRequestHandled = () => {},
  busy,
  profiles,
  formatDate,
  openEditJob,
  openSerialNumbersJob,
  deleteJob,
  deleteDeviceFromJob,
  deleteIndoorUnitFromJob,
  setSelectedJob,
  setJobs,
  requestClearAdminNote,
  openPreview,
  deletePhoto,
  deletingPhotoId,
  handlePhotoUpload,
  retryPhotoUpload,
  onThumbnailLoadError,
  onThumbnailLoad,
  toggleViewer,
  commentDrafts,
  setCommentDrafts,
  addComment,
  requestRemoveComment,
  updateStatus,
  protocolEmailVersion = 0,
  onProtocolReadyToSend,
  supabase,
  currentUserId = '',
  showReturnToCalendar = false,
  calendarReturnDateKey = "",
  onReturnToCalendar,
  detailsLoading = false,
  onRetryDetails,
}) {
  const [protocolTestOpen, setProtocolTestOpen] = React.useState(false);
  const [finishReminderOpen, setFinishReminderOpen] = React.useState(false);
  const pendingFinishReminderRef = React.useRef("");
  // 15.61: podpis na montażu już zakończonym — po zamknięciu okna protokołu mail wychodzi do klienta.
  const pendingEmailSendRef = React.useRef("");
  const [protocolEmailLog, setProtocolEmailLog] = React.useState(null);
  const [protocolEmailReloadKey, setProtocolEmailReloadKey] = React.useState(0);
  const [protocolRecord, setProtocolRecord] = React.useState(null);
  const [protocolLoading, setProtocolLoading] = React.useState(false);
  const [protocolMessage, setProtocolMessage] = React.useState("");
  const [leakTestBusy, setLeakTestBusy] = React.useState(false);
  const [leakTestMessage, setLeakTestMessage] = React.useState("");
  const [protocolBackendAvailable, setProtocolBackendAvailable] = React.useState(true);
  const [protocolReloadKey, setProtocolReloadKey] = React.useState(0);
  // WAWIS 13.78 (test iPhone 26.10.2026, 13.77): bez internetu nie da się sprawdzić, czy montaż ma już protokół —
  // przycisk „Sprawdź” blokował otwarcie protokołu i ochronę podpisu z 13.77. Teraz protokół można wypełnić
  // i podpisać; przed zapisem (z internetem) okno protokołu samo sprawdza, czy protokół już nie istnieje.
  const [protocolCheckOffline, setProtocolCheckOffline] = React.useState(false);
  // 13.79: „Zapisz teraz” z paska — protokół otwierany z prośbą o zapis przywróconego podpisu.
  const [protocolAutoSaveRequested, setProtocolAutoSaveRequested] = React.useState(false);
  const [protocolCheckedJobId, setProtocolCheckedJobId] = React.useState("");
  const [expandedDeviceIndexes, setExpandedDeviceIndexes] = React.useState([]);
  const [commentSaving, setCommentSaving] = React.useState(false);
  const [manualVerificationBusyKey, setManualVerificationBusyKey] = React.useState('');
  const selectedJobId = String(selectedJob?.id || "");
  // 14.28: komunikat protokołu szczelności dotyczy tylko otwartego montażu.
  React.useEffect(() => { setLeakTestMessage(""); }, [selectedJobId]);
  // 14.08: naklejki QR urządzeń (opcjonalne, wymagają internetu).
  const jobQr = useJobQrStickers({ supabase, jobId: selectedJobId, enabled: Boolean(selectedJobId) && !selectedJob?.offline_pending, refreshKey: `${selectedJob?.updated_at || ''}|${selectedJob?.device_model || ''}|${selectedJob?.detailsLoaded ? 1 : 0}` });
  const [qrScanTarget, setQrScanTarget] = React.useState(null);
  const [qrMessage, setQrMessage] = React.useState(null);
  const [qrBusy, setQrBusy] = React.useState(false);
  React.useEffect(() => { setQrMessage(null); setQrScanTarget(null); }, [selectedJobId]);

  function applyPaymentPatchToJobState(paymentPatch = {}) {
    if (!selectedJobId || !paymentPatch || typeof paymentPatch !== 'object') return;
    const patchJob = (current) => (
      current && String(current.id || '') === selectedJobId
        ? { ...current, ...paymentPatch }
        : current
    );
    setSelectedJob((current) => patchJob(current));
    setJobs?.((currentJobs) => (currentJobs || []).map(patchJob));
  }

  const currentCommentDraft = selectedJobId ? String(commentDrafts?.[selectedJobId] || "") : "";
  const commentHasUnsavedWork = Boolean(selectedJobId && (currentCommentDraft.trim() || commentSaving));
  const selectedJobStatus = String(selectedJob?.status || "");
  const selectedJobIsCompleted = selectedJobStatus === "Zakończone";
  const selectedJobSupportsProtocol = selectedJobIsCompleted || selectedJobStatus === "W trakcie";
  // Protokół wolno rozpocząć dopiero po komplecie tabliczek na serwerze.
  // W przeciwieństwie do zakończenia offline, zdjęcia wyłącznie lokalne nie wystarczają.
  const protocolNameplatesReady = selectedJobIsCompleted || (
    Boolean(selectedJob?.detailsLoaded)
    && areJobNameplatesReadyForProtocol(selectedJob)
  );
  // 14.24/14.25 (decyzje właściciela 06.11.2026): w aplikacji na iPhonie naklejka QR na każdym urządzeniu jest
  // wymagana przed protokołem i zakończeniem — od pracownika i od administratora (jak tabliczki). Ominąć brak
  // może tylko administrator w wersji na komputerze (baza zwalnia administratora, blokuje pracownika).
  const qrStickersRequired = Boolean(selectedJob) && !selectedJobIsCompleted && canWorkerFinishJob(selectedJob, isAdmin);
  const qrMissingDevices = selectedJob
    ? missingJobQrStickers({ deviceCount: getJobDeviceRows(selectedJob).length, stickers: jobQr.stickers })
    : [];
  const qrStickersChecked = Boolean(selectedJobId) && jobQr.loadedJobId === selectedJobId && jobQr.available;
  // Blokujemy tylko przy POTWIERDZONYM braku. Bez internetu (13.78: protokół i podpis dostępne offline) naklejek
  // nie da się sprawdzić — wtedy decyduje kontrola przy „Zakończ” (online) i wyzwalacz w bazie (job_qr_sticker_required).
  const protocolQrReady = !qrStickersRequired || !qrStickersChecked || qrMissingDevices.length === 0;
  const protocolStepsReady = protocolNameplatesReady && protocolQrReady;
  const qrMissingLabel = formatMissingQrDevices(qrMissingDevices);
  const photosCollapsible = selectedJobIsCompleted || selectedJobStatus === "Niezrealizowane";
  const [adminNoteExpanded, setAdminNoteExpanded] = React.useState(!selectedJobIsCompleted);
  const [photosExpanded, setPhotosExpanded] = React.useState(!photosCollapsible);
  const [viewersExpanded, setViewersExpanded] = React.useState(!selectedJobIsCompleted);
  const [commentsExpandedOverride, setCommentsExpandedOverride] = React.useState(null);
  const emailAutoFitRef = useAutoFitSingleLineText(String(selectedJob?.email || ''), { maxFontSize: 12.5 });

  React.useEffect(() => {
    // Przypomnienie jest jednorazowe dla zapisu protokołu na bieżącym montażu.
    // Nie przenosimy go na następny montaż ani na ponowne otwarcie PDF.
    pendingFinishReminderRef.current = "";
    pendingEmailSendRef.current = "";
    setFinishReminderOpen(false);
  }, [selectedJobId]);

  React.useEffect(() => {
    setExpandedDeviceIndexes([]);
    setCommentSaving(false);
    setManualVerificationBusyKey('');
  }, [selectedJobId]);

  React.useEffect(() => {
    setAdminNoteExpanded(!selectedJobIsCompleted);
  }, [selectedJobId, selectedJobIsCompleted]);

  React.useEffect(() => {
    setPhotosExpanded(!photosCollapsible);
  }, [selectedJobId, photosCollapsible]);

  React.useEffect(() => {
    setViewersExpanded(!selectedJobIsCompleted);
  }, [selectedJobId, selectedJobIsCompleted]);

  React.useEffect(() => {
    setCommentsExpandedOverride(null);
  }, [selectedJobId, selectedJobIsCompleted]);

  React.useEffect(() => {
    if (!commentHasUnsavedWork) return undefined;
    return blockUnsavedWork(`mobile-job-comment:${selectedJobId}`);
  }, [commentHasUnsavedWork, selectedJobId]);

  React.useEffect(() => {
    let cancelled = false;
    setProtocolTestOpen(false);
    setProtocolCheckedJobId("");
    setProtocolRecord(null);
    setProtocolMessage("");
    setProtocolBackendAvailable(true);
    setProtocolCheckOffline(false);

    if (!supabase || !selectedJobId || !selectedJobSupportsProtocol) {
      setProtocolLoading(false);
      return () => { cancelled = true; };
    }

    // Protokół jest poboczny wobec zdjęć i komentarzy. Nie dokładamy kolejnego
    // requestu do Supabase, dopóki podstawowe szczegóły montażu nie są gotowe.
    if (!selectedJob?.detailsLoaded) {
      setProtocolLoading(false);
      return () => { cancelled = true; };
    }

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      // Bez internetu nie czekamy na nieudane zapytania — od razu tryb „bez sprawdzenia”.
      setProtocolBackendAvailable(false);
      setProtocolCheckOffline(true);
      setProtocolMessage("Brak internetu — nie można sprawdzić, czy montaż ma już protokół. Możesz wypełnić i podpisać protokół; przed zapisem aplikacja to sprawdzi.");
      setProtocolCheckedJobId(selectedJobId);
      setProtocolLoading(false);
      return () => { cancelled = true; };
    }

    setProtocolLoading(true);
    void (async () => {
      let lastError = null;

      for (let attemptIndex = 0; attemptIndex < PROTOCOL_READ_RETRY_DELAYS_MS.length; attemptIndex += 1) {
        const delayMs = PROTOCOL_READ_RETRY_DELAYS_MS[attemptIndex];
        if (delayMs) await new Promise((resolve) => window.setTimeout(resolve, delayMs));
        if (cancelled) return;

        try {
          const result = await loadJobProtocolRecord({
            supabase,
            jobId: selectedJobId,
            timeoutMs: PROTOCOL_READ_TIMEOUT_MS,
          });
          if (cancelled) return;

          setProtocolRecord(result.record);
          setProtocolBackendAvailable(result.backendAvailable);
          if (!result.backendAvailable) {
            setProtocolMessage("Obsługa zapisu protokołów wymaga aktualizacji bazy aplikacji.");
          }
          return;
        } catch (error) {
          lastError = error;
          if (cancelled) return;

          const hasNextAttempt = attemptIndex + 1 < PROTOCOL_READ_RETRY_DELAYS_MS.length;
          if (!isTransientSupabaseError(error) || !hasNextAttempt) break;
        }
      }

      if (cancelled) return;
      setProtocolBackendAvailable(false);
      if (isTransientSupabaseError(lastError) && typeof navigator !== "undefined" && navigator.onLine === false) {
        setProtocolCheckOffline(true);
        setProtocolMessage("Brak internetu — nie można sprawdzić, czy montaż ma już protokół. Możesz wypełnić i podpisać protokół; przed zapisem aplikacja to sprawdzi.");
      } else if (isTransientSupabaseError(lastError)) {
        // Nie pokazujemy użytkownikowi AbortError/timeoutu. Protokół jest funkcją
        // dodatkową, więc po chwilowej awarii zostawiamy bezpieczny przycisk retry.
        setProtocolBackendAvailable(false);
        setProtocolMessage("Nie udało się teraz sprawdzić protokołu. Kliknij „Sprawdź”.");
      } else {
        setProtocolMessage(lastError?.message || "Nie udało się sprawdzić protokołu.");
      }
    })().finally(() => {
      if (!cancelled) {
        setProtocolCheckedJobId(selectedJobId);
        setProtocolLoading(false);
      }
    });

    return () => { cancelled = true; };
  }, [protocolReloadKey, selectedJobId, selectedJobSupportsProtocol, selectedJob?.detailsLoaded, supabase]);

  // 13.78: po powrocie internetu sprawdzamy protokół ponownie — ale nie przy otwartym oknie protokołu
  // (ponowne sprawdzenie zamyka okno; samo okno sprawdza protokół przed zapisem).
  React.useEffect(() => {
    if (!protocolCheckOffline || protocolTestOpen || typeof window === "undefined") return undefined;
    const recheck = () => setProtocolReloadKey((value) => value + 1);
    if (navigator.onLine !== false) {
      recheck();
      return undefined;
    }
    window.addEventListener("online", recheck);
    return () => window.removeEventListener("online", recheck);
  }, [protocolCheckOffline, protocolTestOpen]);

  React.useEffect(() => {
    if (!quickProtocolRequest || String(quickProtocolRequest.jobId) !== selectedJobId) return;
    if (!selectedJobSupportsProtocol || !selectedJob?.detailsLoaded) return;
    if (protocolCheckedJobId !== selectedJobId || protocolLoading) return;
    // Same safety gate as the existing action: never show an editable protocol
    // while its stored record cannot be checked.
    if (!protocolNameplatesReady) {
      setProtocolMessage("Najpierw uzupełnij i zsynchronizuj wymagane tabliczki znamionowe.");
      onQuickProtocolRequestHandled(quickProtocolRequest.nonce);
      return;
    }
    if (!protocolQrReady) {
      setProtocolMessage(`Najpierw przypisz naklejkę QR: ${qrMissingLabel}.`);
      onQuickProtocolRequestHandled(quickProtocolRequest.nonce);
      return;
    }
    if (protocolBackendAvailable || protocolCheckOffline) {
      setProtocolAutoSaveRequested(Boolean(quickProtocolRequest.autoSave));
      setProtocolTestOpen(true);
    }
    onQuickProtocolRequestHandled(quickProtocolRequest.nonce);
  }, [quickProtocolRequest, selectedJobId, selectedJobSupportsProtocol, selectedJob?.detailsLoaded, protocolCheckedJobId, protocolLoading, protocolBackendAvailable, protocolCheckOffline, protocolNameplatesReady, protocolQrReady, qrStickersChecked, qrMissingLabel, onQuickProtocolRequestHandled]);

  // 15.60: czy protokół poszedł do klienta mailem (dziennik serwera). Dopiero po protokole, żeby nie obciążać
  // otwierania montażu; gdy odczyt się nie uda, nie pokazujemy nic — nigdy „niewysłany” bez sprawdzenia.
  const protocolEmailRecordKey = selectedJobSupportsProtocol && String(protocolRecord?.job_id || "") === selectedJobId
    ? `${selectedJobId}|${protocolRecord?.storage_path || ""}` : "";
  React.useEffect(() => {
    setProtocolEmailLog(null);
    if (!protocolEmailRecordKey || !supabase) return undefined;
    let cancelled = false;
    loadProtocolEmailLog({ supabase, jobId: selectedJobId })
      .then((entries) => { if (!cancelled) setProtocolEmailLog({ key: protocolEmailRecordKey, entries }); })
      .catch((error) => console.warn("Nie udało się sprawdzić wysyłki protokołu.", error?.message || error));
    return () => { cancelled = true; };
  }, [protocolEmailRecordKey, protocolEmailReloadKey, protocolEmailVersion, selectedJobId, supabase]);

  // 14.46: faktura VAT z Fakturowni — tylko administrator, zakończony montaż z potwierdzoną fakturą.
  const [invoiceInfo, setInvoiceInfo] = React.useState(null);
  const [invoiceBusy, setInvoiceBusy] = React.useState(false);
  const [invoiceMessage, setInvoiceMessage] = React.useState('');
  React.useEffect(() => {
    setInvoiceInfo(null);
    setInvoiceMessage('');
    if (!isAdmin || !selectedJobIsCompleted || !selectedJobId || !supabase) return undefined;
    let cancelled = false;
    loadConfirmedInvoiceInfo({ supabase, jobId: selectedJobId })
      .then((info) => { if (!cancelled) setInvoiceInfo(info); })
      .catch(() => { if (!cancelled) setInvoiceInfo(null); });
    return () => { cancelled = true; };
  }, [isAdmin, selectedJobIsCompleted, selectedJobId, supabase]);

  if (!selectedJob) {
    return <div className="card premiumCard"><div className="muted">Kliknij dowolny wiersz w tabeli, aby zobaczyć szczegóły montażu.</div></div>;
  }

  const photos = Array.isArray(selectedJob.photos) ? selectedJob.photos : [];
  const detailsLoaded = Boolean(selectedJob.detailsLoaded);
  const detailsLoadError = String(selectedJob.detailsLoadError || '').trim();
  const showDetailsLoading = !detailsLoaded && !detailsLoadError;
  const accessViewers = Array.isArray(selectedJob.viewers) ? selectedJob.viewers : [];
  const installersConfirmed = Array.isArray(selectedJob.installer_ids);
  const installerIds = [...new Set(
    (installersConfirmed
      ? selectedJob.installer_ids
      : [selectedJob.main_technician_id, ...accessViewers.map((viewer) => viewer?.user_id)])
      .map((value) => String(value || '').trim())
      .filter(Boolean),
  )];
  const viewers = installerIds.map((userId) => ({ user_id: userId }));
  const comments = Array.isArray(selectedJob.comments) ? selectedJob.comments : [];
  const manualVerifications = Array.isArray(selectedJob.nameplateVerifications) ? selectedJob.nameplateVerifications : [];
  const completionDateTimeLabel = formatCompletionDateTime(selectedJob.completed_at);
  const completedByProfile = (profiles || []).find((person) => String(person?.id || '') === String(selectedJob.completed_by || ''));
  const completedByLabel = completedByProfile?.full_name || completedByProfile?.email || '';
  const isCompletedJob = selectedJobIsCompleted;
  const commentsExpanded = !isCompletedJob
    || (commentsExpandedOverride ?? (detailsLoaded && comments.length > 0));
  const showAdminNoteContents = !isCompletedJob || adminNoteExpanded;
  const showViewersContents = !isCompletedJob || viewersExpanded;
  const showCommentsContents = commentsExpanded;
  const isWorkerCompletedLock = isWorkerLockedCompletedJob(selectedJob, isAdmin);
  const canFinishJob = canWorkerFinishJob(selectedJob, isAdmin);
  const completionProtocolRequired = canFinishJob;
  // Zakończenie tylko po sprawdzeniu podpisanego protokołu dla bieżącego zlecenia.
  const protocolReadyForCompletion = !completionProtocolRequired || (
    protocolCheckedJobId === selectedJobId
    && String(protocolRecord?.job_id || "") === selectedJobId
    && Boolean(protocolRecord?.signed_at && protocolRecord?.storage_path)
    && Number(protocolRecord?.file_size_bytes || 0) > 0
  );
  const protocolEmailState = protocolEmailLog && protocolEmailLog.key === protocolEmailRecordKey
    ? getProtocolEmailState({ entries: protocolEmailLog.entries, record: protocolRecord }) : null;
  const protocolEmailInfo = protocolEmailState ? describeProtocolEmailState({ state: protocolEmailState, job: selectedJob }) : null;
  // 15.61: adres widać PRZED zakończeniem — wysłanego maila nie da się cofnąć.
  const protocolEmailAddress = getJobProtocolRecipientEmail(selectedJob);
  const finishEmailNote = protocolEmailState && protocolEmailState.kind !== "none" ? null
    : isValidProtocolEmail(protocolEmailAddress)
      ? <>Mail do klienta: <strong style={{ overflowWrap: "anywhere" }}>{protocolEmailAddress}</strong></>
      : "Klient nie ma e-maila, protokół nie wyjdzie.";
  const canRestartJob = canWorkerRestartJob(selectedJob, isAdmin);
  const workerStartLabel = String(selectedJob.status || '') === 'Nowe' ? 'Rozpocznij' : 'Rozpocznij ponownie';
  const canEditSelectedJob = canEditJob(selectedJob, isAdmin);
  const canModifySelectedJobPhotos = canModifyJobPhotos(selectedJob, isAdmin);
  const canAddSelectedJobComment = canAddJobComment(selectedJob, isAdmin);
  const canManageSelectedJobViewers = canManageJobViewers(selectedJob, isAdmin);
  const canManageSelectedAdminNote = canManageAdminNote(selectedJob, isAdmin);
  const canDeleteSelectedJob = canDeleteJob(selectedJob, isAdmin);
  const canSubmitComment = canAddSelectedJobComment && !busy && !commentSaving && currentCommentDraft.trim().length > 0;
  const jobDevices = getJobDeviceRows(selectedJob);
  const nameplateCompletion = getJobNameplateCompletion(selectedJob, { allowLocal: !isAdmin });
  const effectiveNameplateComplete = nameplateCompletion.isComplete;
  const hasConfiguredDevices = nameplateCompletion.hasConfiguredDevices;
  // 13.88: brakujące tabliczki na serwerze (bez zdjęć tylko z telefonu) — nazwane w komunikacie „Krok 1/3”.
  const missingServerNameplatesLabel = selectedJob?.detailsLoaded
    ? formatMissingNameplateMessage(getJobNameplateCompletion(selectedJob))
    : '';
  const hasLocallySavedNameplates = nameplateCompletion.units.some((unit) => {
    const status = String(unit.photo?.upload_status || '').toLowerCase();
    return status === 'local' || status === 'uploading';
  });
  const nameplatePhotos = photos.filter((photo) => getNameplatePhotoMetadata(photo).photo_kind === 'nameplate');
  const regularPhotos = photos.filter((photo) => getNameplatePhotoMetadata(photo).photo_kind !== 'nameplate');
  const singleDeviceIndoorUnits = jobDevices.length === 1 ? getDeviceIndoorUnits(jobDevices[0], { keepEmpty: true }) : [];
  const singleDeviceTypeLabel = jobDevices.length === 1 ? (singleDeviceIndoorUnits.length > 1 ? 'Multi-split' : 'Single-split') : '';

  async function handleAddComment() {
    if (!selectedJobId || commentSaving) return;
    setCommentSaving(true);
    try {
      await addComment?.(selectedJobId, 'Komentarz');
    } finally {
      setCommentSaving(false);
    }
  }

  async function handleToggleManualVerification(deviceIndex, unitRef, approved) {
    if (!isAdmin || !selectedJobId || !supabase) return;
    const busyKey = `${deviceIndex}:${unitRef}`;
    setManualVerificationBusyKey(busyKey);
    try {
      const result = await setManualNameplateVerification({
        supabase,
        jobId: selectedJobId,
        deviceIndex,
        unitRef,
        approved,
      });
      const targetDeviceIndex = Number(result?.deviceIndex || 0);
      const targetUnitRef = String(result?.unitRef || '').trim().toLowerCase();
      setSelectedJob((current) => {
        if (!current || String(current.id) !== selectedJobId) return current;
        const existing = Array.isArray(current.nameplateVerifications) ? current.nameplateVerifications : [];
        const filtered = existing.filter((item) => !(
          Number(item?.device_index || 0) === targetDeviceIndex
          && String(item?.unit_ref || '').trim().toLowerCase() === targetUnitRef
        ));
        return {
          ...current,
          nameplateVerifications: result?.removed || !result?.verification
            ? filtered
            : [...filtered, result.verification],
          nameplateVerificationTableMissing: false,
        };
      });
    } catch (error) {
      alert(error?.message || 'Nie udało się zmienić ręcznego potwierdzenia tabliczki.');
    } finally {
      setManualVerificationBusyKey('');
    }
  }

  return (
    <>
      <style data-wawis-mobile-device-table="8.89">{MOBILE_DEVICE_TABLE_V889_CSS}</style>
      <div className="card premiumCard">
      {selectedJob.offline_conflict ? (
        <div className="workerReadOnlyNote" role="status">
          Konflikt synchronizacji · lokalna zmiana nie została zapisana na serwerze. Sprawdź Centrum synchronizacji.
        </div>
      ) : selectedJob.offline_pending ? (
        <div className="workerReadOnlyNote" role="status">Zmiany zapisane na telefonie · oczekują na synchronizację</div>
      ) : null}
      <div className="jobHead detailHeader">
        <div className="detailIdentity">
          <h2 className="detailTitle">{selectedJob.client || selectedJob.title}</h2>

          <div className="detailMeta">
            <div className="infoItem contactInfoItem contactEmailInfoItem">
              <span className="infoLabel infoLabelWithIcon"><IconMail /><span>Email</span></span>
              <div className="infoValue">
                {selectedJob.email ? (
                  <div className="infoValueActions">
                    <a
                      ref={emailAutoFitRef}
                      href={`mailto:${selectedJob.email}`}
                      className="emailLink autoFitSingleLineText"
                      title="Kliknij, aby otworzyć klienta poczty"
                      aria-label={`Wyślij email do ${selectedJob.email}`}
                    >
                      {selectedJob.email}
                    </a>
                  </div>
                ) : "Brak emaila"}
              </div>
            </div>

            <div className="infoItem contactInfoItem contactPhoneInfoItem">
              <span className="infoLabel infoLabelWithIcon"><IconPhone /><span>Telefon</span></span>
              <div className="infoValue">
                {selectedJob.phone ? (
                  <div className="infoValueActions">
                    <a
                      href={`tel:${selectedJob.phone}`}
                      className="phoneLink"
                      title="Kliknij, aby zadzwonić"
                      aria-label={`Zadzwoń pod numer ${selectedJob.phone}`}
                    >
                      {selectedJob.phone}
                    </a>
                  </div>
                ) : "Brak telefonu"}
              </div>
            </div>

            <div className="infoItem contactInfoItem contactAddressInfoItem">
              <span className="infoLabel infoLabelWithIcon"><IconMapPin /><span>Adres</span></span>
              <div className="infoValue">
                <JobAddressLink
                  job={selectedJob}
                  className="addressLink"
                  emptyLabel="Brak adresu"
                  title="Kliknij, aby otworzyć adres w Google Maps"
                />
              </div>
            </div>

            <div className="infoItem jobDateInfoItem jobDateInfoItemV995" data-date-layout="9.95">
              <span className="infoLabel infoLabelWithIcon"><IconCalendar /><span>Data</span></span>
              <div className="infoValue jobDateInfoValue jobDateInfoValueV995">{formatInstallationDate(selectedJob.installation_date)}</div>
            </div>

            {isAdmin && isCompletedJob ? (
              <div className="infoItem jobCompletionInfoItem jobCompletionInfoItemV999" data-completion-layout="9.99">
                <span className="infoLabel infoLabelWithIcon"><IconClock /><span>Zakończono</span></span>
                <div className="infoValue jobCompletionInfoValue jobCompletionInfoValueV999">
                  <div className="jobCompletionDateTime">{completionDateTimeLabel || 'Brak dokładnej godziny (zlecenie sprzed 9.14)'}</div>
                  {completedByLabel ? <div className="muted jobCompletionBy" title={completedByLabel}>{completedByLabel}</div> : null}
                </div>
              </div>
            ) : null}

            <div className="infoItem infoItemWide jobDevicesDetailsItem jobDevicesTableV888" data-mobile-device-table="8.89">
              <div className="jobDevicesTableV888Heading">
                <span className="infoLabel infoLabelWithIcon"><IconCheckCircle /><span>Urządzenia i tabliczki</span></span>
                {singleDeviceTypeLabel ? (
                  <span className={`jobDevicesTableV888Type ${singleDeviceTypeLabel === 'Multi-split' ? 'multi' : 'single'}`}>{singleDeviceTypeLabel}</span>
                ) : null}
              </div>
              <div className="jobDeviceDocumentationList" data-device-collapsible="9.98">
                {jobDevices.length ? jobDevices.map((device, deviceOffset) => {
                  const deviceIndex = deviceOffset + 1;
                  const isExpanded = expandedDeviceIndexes.includes(deviceIndex);
                  const photoIndoorNumbers = nameplatePhotos
                    .map((photo) => getNameplatePhotoMetadata(photo))
                    .filter((meta) => Number(meta.device_index) === deviceIndex && /^jw-[1-5]$/.test(String(meta.unit_ref || '')))
                    .map((meta) => Number(String(meta.unit_ref).split('-')[1]));
                  const indoorUnits = getDeviceIndoorUnits(device, {
                    keepEmpty: true,
                    minimumLength: Math.max(1, ...photoIndoorNumbers),
                  });
                  const isMultiSplit = indoorUnits.length > 1;
                  const outdoorModel = getDeviceOutdoorModel(device) || (!isMultiSplit ? indoorUnits[0]?.model : '') || String(device?.model || '').trim();
                  const outdoorPhoto = getLatestNameplatePhotoForUnit(nameplatePhotos, deviceIndex, 'jz');
                  const outdoorManualVerification = getManualNameplateVerification(manualVerifications, deviceIndex, 'jz');
                  const indoorRows = indoorUnits.map((unit) => {
                    const unitRef = `jw-${unit.unitNumber}`;
                    const photo = getLatestNameplatePhotoForUnit(nameplatePhotos, deviceIndex, unitRef);
                    const manualVerification = getManualNameplateVerification(manualVerifications, deviceIndex, unitRef);
                    return { ...unit, model: unit.model || (!isMultiSplit ? outdoorModel : ''), unitRef, photo, manualVerification };
                  });
                  const requiredUnits = [
                    { photo: outdoorPhoto, manualVerification: outdoorManualVerification },
                    ...indoorRows.map((unit) => ({ photo: unit.photo, manualVerification: unit.manualVerification })),
                  ];
                  const missingCount = requiredUnits.filter((unit) => !isNameplatePhotoReady(unit.photo) && !unit.manualVerification).length;
                  return (
                    <section className={`jobDeviceDocumentationCard ${isExpanded ? 'isExpanded' : 'isCollapsed'}`} key={`selected-job-device-${deviceOffset}`}>
                      <div className="jobDeviceDocumentationTitle">
                        <button
                          type="button"
                          className="jobDeviceDocumentationToggle"
                          aria-expanded={isExpanded}
                          aria-controls={`job-device-details-${deviceIndex}`}
                          aria-label={`${isExpanded ? 'Zwiń' : 'Rozwiń'} Urządzenie ${deviceIndex}`}
                          onClick={() => setExpandedDeviceIndexes((current) => (
                            current.includes(deviceIndex)
                              ? current.filter((index) => index !== deviceIndex)
                              : [...current, deviceIndex]
                          ))}
                        >
                          <strong>Urządzenie {deviceIndex}</strong>
                          <span className={`jobDeviceDocumentationType ${isMultiSplit ? 'multi' : 'single'}`}>{isMultiSplit ? 'Multi-split' : 'Single-split'}</span>
                          {/* 14.21 (decyzja właściciela): bez znaczka QR w nagłówku — ucinał nazwę urządzenia; naklejka jest w sekcji „Naklejka QR” poniżej. */}
                        </button>
                        <div className="jobDeviceDocumentationTitleActions">
                            {isAdmin ? (
                              <button
                                type="button"
                                className="jobDeviceDocumentationDeleteBtn"
                                disabled={busy}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  deleteDeviceFromJob?.(selectedJob, deviceIndex);
                                }}
                              >
                                Usuń
                              </button>
                            ) : null}
                        </div>
                      </div>
                      <SmoothCollapse open={isExpanded} id={`job-device-details-${deviceIndex}`} keepMounted>
                        <div className="jobDeviceDocumentationBody">
                        <div className="deviceUnitDocumentationTableHeader" aria-hidden="true">
                          <span>Urządzenie</span>
                          <span>Model / moc</span>
                          <span>Tabliczka</span>
                        </div>
                        <div className="jobDeviceDocumentationUnits">
                          <DeviceUnitDocumentationRow
                            unitCode="JZ"
                            unitLabel="Jednostka zewnętrzna"
                            model={outdoorModel}
                            photo={outdoorPhoto}
                            photoIndex={outdoorPhoto ? nameplatePhotos.indexOf(outdoorPhoto) : -1}
                            previewPhotos={nameplatePhotos}
                            openPreview={openPreview}
                            openEditor={() => openSerialNumbersJob(selectedJob)}
                            busy={busy}
                            retryPhotoUpload={retryPhotoUpload}
                            isAdmin={isAdmin}
                            manualVerification={outdoorManualVerification}
                            manualVerificationBusy={manualVerificationBusyKey === `${deviceIndex}:jz`}
                            onToggleManualVerification={(approved) => handleToggleManualVerification(deviceIndex, 'jz', approved)}
                          />
                          {indoorRows.map((unit) => (
                            <DeviceUnitDocumentationRow
                              key={`device-${deviceIndex}-${unit.unitRef}`}
                              unitCode={`JW${unit.unitNumber}`}
                              unitLabel={`Jednostka wewnętrzna ${unit.unitNumber}`}
                              model={unit.model}
                              photo={unit.photo}
                              photoIndex={unit.photo ? nameplatePhotos.indexOf(unit.photo) : -1}
                              previewPhotos={nameplatePhotos}
                              openPreview={openPreview}
                              openEditor={() => openSerialNumbersJob(selectedJob)}
                              busy={busy}
                              retryPhotoUpload={retryPhotoUpload}
                              isAdmin={isAdmin}
                              manualVerification={unit.manualVerification}
                              manualVerificationBusy={manualVerificationBusyKey === `${deviceIndex}:${unit.unitRef}`}
                              onToggleManualVerification={(approved) => handleToggleManualVerification(deviceIndex, unit.unitRef, approved)}
                               onDeleteIndoorUnit={isAdmin && indoorRows.length > 2
                                 ? () => deleteIndoorUnitFromJob?.(selectedJob, deviceIndex, unit.unitNumber)
                                 : null}
                            />
                          ))}
                        </div>
                        <div className={`jobDeviceDocumentationCompletion${missingCount ? ' missing' : ' ready'}`}>
                          <span aria-hidden="true">{missingCount ? '●' : '✓'}</span>
                          <span>{missingCount ? `Brakuje ${missingCount} ${missingCount === 1 ? 'tabliczki lub potwierdzenia' : 'tabliczek lub potwierdzeń'}` : 'Komplet tabliczek potwierdzony'}</span>
                        </div>
                        {jobQr.available ? (
                          <JobDeviceQrStickerRow
                            code={jobQr.stickers[deviceIndex] || ''}
                            canAssign={canEditSelectedJob && !selectedJob?.offline_pending}
                            isAdmin={isAdmin}
                            busy={busy || qrBusy}
                            message={qrMessage?.deviceIndex === deviceIndex ? qrMessage : null}
                            onAssign={() => { setQrMessage(null); setQrScanTarget({ deviceIndex, currentCode: jobQr.stickers[deviceIndex] || '' }); }}
                            onUnassign={async () => {
                              const code = jobQr.stickers[deviceIndex];
                              if (!code || !window.confirm(`Zwolnić naklejkę ${formatQrStickerCode(code)} z Urządzenia ${deviceIndex}? Naklejkę będzie można przypisać do innego urządzenia.`)) return;
                              setQrBusy(true);
                              try {
                                await unassignJobDeviceQrSticker({ supabase, code });
                                await jobQr.reload();
                                setQrMessage({ deviceIndex, ok: true, text: `Naklejka ${formatQrStickerCode(code)} zwolniona.` });
                              } catch (error) {
                                setQrMessage({ deviceIndex, ok: false, text: error?.message || 'Nie udało się zwolnić naklejki.' });
                              } finally {
                                setQrBusy(false);
                              }
                            }}
                          />
                        ) : null}
                      </div>
                      </SmoothCollapse>
                    </section>
                  );
                }) : null /* 14.86 (decyzja właściciela): bez napisu o braku urządzeń — sam nagłówek sekcji. */}
              </div>
            </div>

            {!isAdmin ? (
              <>
                {!isCompletedJob ? (
                  <div className="infoItem">
                    <span className="infoLabel infoLabelWithIcon"><IconUsers /><span>Monterzy</span></span>
                    <div className="infoValue">{renderInitialBadges(getViewerNames(selectedJob, profiles))}</div>
                  </div>
                ) : null}

                <div className="infoItem workerCreatedAtInfoItem">
                  <span className="infoLabel infoLabelWithIcon"><IconClock /><span>Data utworzenia</span></span>
                  <div className="infoValue workerCreatedAtInfoValue">{selectedJob.created_at ? formatDate(selectedJob.created_at) : "-"}</div>
                </div>
              </>
            ) : null}
          </div>

          <div className={`detailActions detailActionsBottom mobileFourButtons${!isAdmin ? " workerDetailsActionGridV1295" : ""}${isAdmin && canFinishJob ? " adminProtocolActionGridV1323" : ""}`}>
            {canEditSelectedJob ? (
              <button className="btn mobileActionCompact workerActionEditV1295" onClick={() => openEditJob(selectedJob)}>
                <span className="desktopLabel">{isAdmin ? 'Edytuj montaż' : 'Edytuj dane klienta'}</span>
                <span className="mobileLabel">Edytuj</span>
              </button>
            ) : null}
            {canEditSelectedJob ? (
              <button className="btn mobileActionCompact workerSerialNumbersBtn workerActionNameplatesV1295" onClick={() => openSerialNumbersJob(selectedJob)}>
                <span className="desktopLabel">{isAdmin ? 'Dodaj / edytuj urządzenia i tabliczki' : 'Uzupełnij urządzenia i tabliczki'}</span>
                <span className="mobileLabel">{isAdmin ? 'Urządzenia' : 'Tabliczki'}</span>
              </button>
            ) : null}
            {canDeleteSelectedJob ? (
              <button className="btn premiumActionBtn premiumDangerBtn deleteCardBtn mobileActionCompact" onClick={() => deleteJob(selectedJob)}>
                <span className="desktopLabel">Usuń kartę</span>
                <span className="mobileLabel">Usuń</span>
              </button>
            ) : null}
            {canRestartJob ? (
              <button
                className="btn premiumActionBtn restartJobBtn mobileActionCompact"
                onClick={() => updateStatus(selectedJob.id, "W trakcie")}
                disabled={busy}
                title="Zmień status zlecenia na W trakcie"
              >
                <span className="desktopLabel">{workerStartLabel}</span>
                <span className="mobileLabel">{workerStartLabel}</span>
              </button>
            ) : null}
            {canFinishJob ? (
              <button
                className="btn premiumActionBtn finishJobBtn mobileActionCompact workerActionFinishV1295"
                onClick={() => updateStatus(selectedJob.id, "Zakończone")}
                disabled={busy || showDetailsLoading || !effectiveNameplateComplete || !protocolNameplatesReady || !protocolQrReady || !protocolReadyForCompletion || (completionProtocolRequired && (protocolLoading || !protocolBackendAvailable))}
                title={!hasConfiguredDevices
                  ? 'Dodaj urządzenie przed zakończeniem'
                  : !effectiveNameplateComplete || !protocolNameplatesReady
                    ? 'Najpierw uzupełnij i zsynchronizuj tabliczki znamionowe'
                    : !protocolQrReady
                      ? 'Najpierw przypisz naklejki QR do urządzeń'
                    : completionProtocolRequired && !protocolRecord
                      ? 'Wypełnij i zapisz protokół przed zakończeniem'
                      : 'Zakończ zlecenie'}
              >
                <span className="desktopLabel">Zakończone zlecenie</span>
                <span className="mobileLabel">Zakończ</span>
              </button>
            ) : null}
            {showReturnToCalendar ? (
              <button
                type="button"
                className="btn premiumActionBtn calendarReturnBtn mobileActionCompact"
                onClick={onReturnToCalendar}
                title={calendarReturnDateKey ? `Wróć do kalendarza na dzień ${calendarReturnDateKey}` : 'Wróć do kalendarza'}
              >
                <span className="desktopLabel">Wróć do kalendarza</span>
                <span className="mobileLabel">Kalendarz</span>
              </button>
            ) : null}
            {selectedJobSupportsProtocol && protocolLoading ? (
              <button type="button" className="btn premiumActionBtn protocolTestButton mobileActionCompact workerActionProtocolV1295" disabled>
                <span className="desktopLabel">Sprawdzam protokół...</span>
                <span className="mobileLabel">Sprawdzam...</span>
              </button>
            ) : null}
            {selectedJobSupportsProtocol && !protocolLoading && (protocolBackendAvailable || protocolCheckOffline) ? (
              <button
                type="button"
                className="btn premiumActionBtn protocolTestButton mobileActionCompact workerActionProtocolV1295"
                disabled={busy || !protocolStepsReady}
                onClick={() => { if (protocolStepsReady) setProtocolTestOpen(true); }}
                title={!protocolNameplatesReady
                  ? "Najpierw dodaj i zsynchronizuj wymagane tabliczki znamionowe"
                  : !protocolQrReady
                  ? "Najpierw przypisz naklejki QR do urządzeń"
                  : protocolRecord
                  ? "Otwórz zapisany protokół"
                  : selectedJobIsCompleted
                    ? "Utwórz protokół dla zakończonego zlecenia"
                    : "Wypełnij i podpisz protokół przed zakończeniem zlecenia"}
              >
                <span className="desktopLabel">Protokół</span>
                <span className="mobileLabel">Protokół</span>
              </button>
            ) : null}
            {selectedJobSupportsProtocol && !protocolLoading && !protocolRecord && !protocolBackendAvailable && !protocolCheckOffline ? (
              <button
                type="button"
                className="btn premiumActionBtn protocolTestButton mobileActionCompact workerActionProtocolV1295"
                disabled={!protocolStepsReady || busy}
                onClick={() => { if (protocolStepsReady) setProtocolReloadKey((value) => value + 1); }}
                title={protocolNameplatesReady ? "Sprawdź ponownie dostępność protokołu" : "Najpierw dodaj wymagane tabliczki"}
              >
                <span className="desktopLabel">Sprawdź protokół</span>
                <span className="mobileLabel">Sprawdź</span>
              </button>
            ) : null}
            <button className="btn mobileActionCompact workerActionCloseV1295" onClick={() => setSelectedJob(null)}>
              <span className="desktopLabel">Zamknij</span>
              <span className="mobileLabel">Zamknij</span>
            </button>
          </div>
          {canFinishJob && showDetailsLoading ? (
            <div className="finishNameplateRequirement checking">Sprawdzam wymagane zdjęcia i potwierdzenia tabliczek…</div>
          ) : null}
          {canFinishJob && !showDetailsLoading && !hasConfiguredDevices ? (
            <div className="finishNameplateRequirement missing">Najpierw dodaj urządzenie (JW/JZ), aby zakończyć zlecenie.</div>
          ) : null}
          {/* 13.88: u administratora zielony komunikat tylko przy komplecie zdjęć tabliczek — wcześniej
              pokazywał „Urządzenia są dodane” mimo brakującej tabliczki (obok czerwonego „Krok 1/3”). */}
          {canFinishJob && !showDetailsLoading && effectiveNameplateComplete && (!isAdmin || nameplateCompletion.photosComplete) ? (
            <div className="finishNameplateRequirement ready">
              {isAdmin
                ? (protocolReadyForCompletion ? 'Urządzenia i protokół są gotowe. Możesz zakończyć zlecenie.' : 'Urządzenia są dodane. Uzupełnij protokół, aby zakończyć zlecenie.')
                : hasLocallySavedNameplates
                  ? 'Tabliczki zapisano na telefonie. Zaczekaj na synchronizację przed protokołem.'
                  : 'Wszystkie wymagane zdjęcia tabliczek są zapisane.'}
            </div>
          ) : null}
          {completionProtocolRequired && !protocolNameplatesReady ? (
            <div className="finishNameplateRequirement missing" data-testid="finish-nameplate-step-missing">
              Krok 1/3: uzupełnij i zsynchronizuj tabliczki. Dopiero potem aktywuje się „Protokół”.
              {missingServerNameplatesLabel ? <> Brakuje: {missingServerNameplatesLabel}.</> : null}
            </div>
          ) : null}
          {qrStickersRequired && protocolNameplatesReady && !protocolQrReady ? (
            <div className="finishNameplateRequirement missing" data-testid="finish-qr-step-missing">
              Krok 2/3: przypisz naklejkę QR ({qrMissingLabel}) — przycisk „Przypisz naklejkę QR” przy urządzeniu. Dopiero potem aktywuje się „Protokół”.
            </div>
          ) : null}
          {completionProtocolRequired && protocolLoading ? (
            <div className="finishNameplateRequirement checking">Sprawdzam zapisany protokół klienta…</div>
          ) : null}
          {completionProtocolRequired && protocolStepsReady && !protocolLoading && !protocolRecord ? (
            <div className="finishNameplateRequirement missing">Najpierw wypełnij, podpisz i zapisz protokół klienta, aby zakończyć zlecenie.</div>
          ) : null}
          {completionProtocolRequired && protocolStepsReady && !protocolLoading && protocolRecord ? (
            <div className="finishNameplateRequirement ready">Protokół klienta jest zapisany.</div>
          ) : null}
          {isWorkerCompletedLock ? (
            <div className="workerReadOnlyNote" role="status">Zakończone</div>
          ) : null}
          {selectedJobSupportsProtocol && protocolRecord ? (
            <div className="protocolStoredStatus" role="status">
              {isAdmin
                ? <>Ostatnia wersja protokołu{formatStoredProtocolDate(protocolRecord.signed_at || protocolRecord.created_at) ? ` · ${formatStoredProtocolDate(protocolRecord.signed_at || protocolRecord.created_at)}` : ""}</>
                : "Protokół zapisany"}
            </div>
          ) : null}
          {protocolEmailInfo ? (
            <div className={`protocolEmailStatus ${protocolEmailInfo.tone}`} role="status" data-testid="protocol-email-status">E-mail do klienta: {protocolEmailInfo.text}</div>
          ) : null}
          {selectedJobSupportsProtocol && protocolMessage ? <div className="protocolActionMessage" role="status">{protocolMessage}</div> : null}
          {/* 14.28: protokół z próby szczelności (PDF z danych montażu) — zakończony montaż, administrator. */}
          {isAdmin && selectedJobIsCompleted ? (
            <button
              type="button"
              className="btn leakTestProtocolBtn"
              data-testid="leak-test-protocol-btn"
              disabled={leakTestBusy}
              onClick={() => {
                setLeakTestBusy(true);
                setLeakTestMessage('');
                openLeakTestProtocolPdf({ job: selectedJob, profiles, supabase })
                  .catch((error) => setLeakTestMessage(error?.message || 'Nie udało się przygotować protokołu szczelności.'))
                  .finally(() => setLeakTestBusy(false));
              }}
            >
              {leakTestBusy ? 'Przygotowuję…' : 'Protokół szczelności (PDF)'}
            </button>
          ) : null}
          {leakTestMessage ? <div className="protocolActionMessage" role="alert">{leakTestMessage}</div> : null}
          {isAdmin && selectedJobIsCompleted && invoiceInfo ? (
            <button
              type="button"
              className="btn leakTestProtocolBtn invoicePdfBtn"
              data-testid="invoice-pdf-btn"
              disabled={invoiceBusy}
              onClick={() => {
                setInvoiceBusy(true);
                setInvoiceMessage('');
                openFakturowniaInvoicePdf({ supabase, jobId: selectedJobId })
                  .catch((error) => setInvoiceMessage(error?.message || 'Nie udało się pobrać faktury z Fakturowni.'))
                  .finally(() => setInvoiceBusy(false));
              }}
            >
              {invoiceBusy ? 'Pobieram fakturę…' : `Faktura VAT${invoiceInfo.invoiceNumber ? ` ${invoiceInfo.invoiceNumber}` : ''} (PDF)`}
            </button>
          ) : null}
          {invoiceMessage ? <div className="protocolActionMessage" role="alert">{invoiceMessage}</div> : null}
        </div>
      </div>

      <section className={`detailsSection adminNoteSection${isCompletedJob ? ' adminNoteSectionCollapsible' : ''}`}>
        {isCompletedJob ? (
          <button
            type="button"
            className="adminNoteToggle sectionHeadingWithIcon"
            aria-expanded={adminNoteExpanded}
            aria-controls={`admin-note-content-${selectedJobId}`}
            aria-label={`${adminNoteExpanded ? 'Zwiń' : 'Rozwiń'} komentarz administratora`}
            onClick={() => setAdminNoteExpanded((expanded) => !expanded)}
          >
            <IconFileText />
            <span>Komentarz administratora</span>
            <span className="adminNoteToggleChevron" aria-hidden="true">⌄</span>
          </button>
        ) : (
          <h4 className="sectionHeadingWithIcon"><IconFileText /><span>Komentarz administratora</span></h4>
        )}
        <SmoothCollapse open={showAdminNoteContents} id={`admin-note-content-${selectedJobId}`}>
          <div className="adminNoteContent">
            {/* 14.86 (decyzja właściciela): pusty komentarz = bez napisu o braku komentarza i bez przycisku „Usuń”. */}
            {selectedJob.admin_note ? <div className="muted adminNoteText">{selectedJob.admin_note}</div> : null}
            {canManageSelectedAdminNote && selectedJob.admin_note ? (
              <div className="row leftAlign adminNoteActions">
                <button
                  type="button"
                  className="btn premiumActionBtn premiumDangerBtn adminNoteDeleteBtn compactDangerBtn"
                  onClick={() => requestClearAdminNote(selectedJob)}
                  disabled={busy || !selectedJob.admin_note}
                >
                  Usuń
                </button>
              </div>
            ) : null}
          </div>
        </SmoothCollapse>
      </section>

      {showDetailsLoading ? (
        <div className="muted mobileDetailsLoading">Ładowanie zdjęć i komentarzy dla tej karty...</div>
      ) : null}

      {detailsLoadError ? (
        <div className="mobileDetailsLoadError" role="status">
          <span>{detailsLoadError}</span>
          <button type="button" className="btn premiumActionBtn" onClick={onRetryDetails} disabled={detailsLoading}>
            {detailsLoading ? 'Pobieranie...' : 'Ponów'}
          </button>
        </div>
      ) : null}

      <section className={`detailsSection${photosCollapsible ? ' photosSectionCollapsible' : ''}`}>
        {photosCollapsible ? (
          <button
            type="button"
            className="adminNoteToggle sectionHeadingWithIcon photosSectionToggle"
            aria-expanded={photosExpanded}
            aria-controls={`photos-content-${selectedJobId}`}
            aria-label={`${photosExpanded ? 'Zwiń' : 'Rozwiń'} zdjęcia`}
            onClick={() => setPhotosExpanded((expanded) => !expanded)}
          >
            <IconCamera />
            <span>Zdjęcia ({regularPhotos.length})</span>
            <span className="adminNoteToggleChevron" aria-hidden="true">⌄</span>
          </button>
        ) : (
          <h4 className="sectionHeadingWithIcon"><IconCamera /><span>Zdjęcia</span></h4>
        )}
        <SmoothCollapse open={!photosCollapsible || photosExpanded} id={`photos-content-${selectedJobId}`}>
          <div>
          <div className="thumbGrid">
        {regularPhotos.map((photo, index) => {
          const uploadStatus = String(photo.upload_status || "").trim();
          const uploadStatusLabel = getPhotoUploadStatusLabel(photo);
          const isUploadingPhoto = uploadStatus === "uploading";
          const isFailedPhoto = uploadStatus === "error";
          const canOpenPhotoPreview = Boolean(photo.thumbnail_image_url || photo.local_preview_url || photo.storage_path || photo.original_image_url || photo.image_url || photo.signed_url);
          const thumbnailSource = photo.thumbnail_load_failed
            ? ''
            : (photo.thumbnail_image_url || photo.local_preview_url || photo.image_url || photo.signed_url || photo.original_image_url || '');
          return (
            <div key={photo.id} className={`thumbCard ${uploadStatus ? `photoUploadState-${uploadStatus}` : ""}`}>
              <button
                type="button"
                className="thumbBtn desktopThumbBtn"
                onClick={() => canOpenPhotoPreview && openPreview(photo, index, regularPhotos)}
                disabled={!canOpenPhotoPreview}
              >
                {thumbnailSource ? (
                  <img
                    src={thumbnailSource}
                    className="thumb desktopThumb"
                    loading="lazy"
                    decoding="async"
                    onError={() => { void onThumbnailLoadError?.(photo); }}
                    onLoad={() => onThumbnailLoad?.(photo)}
                  />
                ) : (
                  <span className="photoThumbPlaceholder">{canOpenPhotoPreview ? 'Otwórz zdjęcie' : 'Zdjęcie'}</span>
                )}
                <span
                  className="photoUploaderBadge"
                  title={photo.uploader_name || "Pracownik"}
                  aria-label={`Instalator: ${photo.uploader_name || "Pracownik"}`}
                >
                  {getInitials(photo.uploader_name || "Pracownik")}
                </span>
                {isUploadingPhoto ? <span className="photoUploadOverlay">{uploadStatusLabel || "Wysyłanie"}...</span> : null}
              </button>
              <div className="photoMeta">
                <span className="photoMetaText photoDateMeta">{formatDate(photo.created_at)}</span>
                <span className="photoMetaText photoInstallerMeta" title={photo.uploader_name || "Pracownik"}>{getInitials(photo.uploader_name || "Pracownik")}</span>
              </div>
              {uploadStatusLabel ? (
                <div className={`photoUploadStatus photoUploadStatus-${uploadStatus}`} title={photo.upload_error || uploadStatusLabel}>
                  <span className="photoUploadStatusDot" aria-hidden="true" />
                  <span>{uploadStatusLabel}</span>
                </div>
              ) : null}
              {isFailedPhoto && photo.upload_error ? (
                <div className="photoUploadErrorText">{photo.upload_error}</div>
              ) : null}
              {canModifySelectedJobPhotos ? (
                <div className="photoQueueActions">
                  {isFailedPhoto ? (
                    <button
                      type="button"
                      className="btn premiumActionBtn photoRetryBtn compactDangerBtn"
                      disabled={busy}
                      onClick={(e) => {
                        e.stopPropagation();
                        retryPhotoUpload?.(photo);
                      }}
                    >
                      Wyślij ponownie
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn premiumActionBtn premiumDangerBtn photoDeleteBtn compactDangerBtn"
                    disabled={deletingPhotoId === photo.id || busy || isUploadingPhoto}
                    onClick={(e) => {
                      e.stopPropagation();
                      deletePhoto(photo);
                    }}
                  >
                    {isUploadingPhoto ? "Wysyłanie" : deletingPhotoId === photo.id ? "Usuwanie..." : "Usuń"}
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}
        {regularPhotos.length === 0 && showDetailsLoading ? <div className="muted">Ładowanie zdjęć…</div> : null}
        {/* 14.88 (decyzja właściciela): bez napisu o braku zdjęć — przyciski „Aparat” i „Galeria” wystarczają. */}
        </div>
        {canModifySelectedJobPhotos ? (
          <div className="photoUploadActions" aria-label="Dodawanie zdjęć do zlecenia">
            <label className="btn photoUploadBtn photoUploadBtnCamera">
              <span className="photoUploadBtnIcon"><IconCamera /></span>
              <span className="photoUploadBtnLabel">Aparat</span>
              <input type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => handlePhotoUpload(selectedJob.id, e)} />
            </label>
            <label className="btn photoUploadBtn photoUploadBtnGallery">
              <span className="photoUploadBtnIcon"><IconImage /></span>
              <span className="photoUploadBtnLabel">Galeria</span>
              <input type="file" accept="image/*" multiple hidden onChange={(e) => handlePhotoUpload(selectedJob.id, e)} />
            </label>
          </div>
        ) : null}
          </div>
        </SmoothCollapse>
      </section>

      {(canManageSelectedJobViewers || (!isAdmin && isCompletedJob)) ? (
        <section className={`detailsSection detailsSectionCompact${isCompletedJob ? ' adminNoteSectionCollapsible' : ''}`}>
          {isCompletedJob ? (
            <button
              type="button"
              className="adminNoteToggle sectionHeadingWithIcon"
              aria-expanded={viewersExpanded}
              aria-controls={`viewers-content-${selectedJobId}`}
              aria-label={`${viewersExpanded ? 'Zwiń' : 'Rozwiń'} monterów`}
              onClick={() => setViewersExpanded((expanded) => !expanded)}
            >
              <IconUsers />
              <span>Monterzy</span>
              <span className="adminNoteToggleChevron" aria-hidden="true">⌄</span>
            </button>
          ) : (
            <h4 className="sectionHeadingWithIcon"><IconUsers /><span>Monterzy</span></h4>
          )}
          <SmoothCollapse open={showViewersContents} id={`viewers-content-${selectedJobId}`}>
            <div>
              {!installersConfirmed ? (
              <div className="muted" role="status" style={{ marginBottom: 8 }}>
                Lista monterów w tym starszym montażu nie została jeszcze potwierdzona. Zaznaczenia są podpowiedzią z dawnego dostępu do zlecenia.
              </div>
            ) : null}
            {canManageSelectedJobViewers ? (
                <div className="viewerInlineRow" aria-label="Wybór monterów">
                  {profiles.map((person) => {
                    const active = viewers.some((viewer) => viewer.user_id === person.id);
                    const isMainTechnician = String(selectedJob.main_technician_id || '') === String(person.id || '');
                    const installerLabel = isMainTechnician
                      ? `${person.full_name} — główny monter (zmiana w edycji montażu)`
                      : `${person.full_name} — ${active ? "Monter" : "Nie monter"}`;
                    return (
                      <button
                        key={person.id}
                        type="button"
                        className={`viewerDot ${active ? "active" : ""}`}
                        onClick={() => toggleViewer(selectedJob.id, person.id)}
                        disabled={isMainTechnician}
                        title={installerLabel}
                        aria-label={installerLabel}
                      >
                        <span className="viewerDotText">{formatViewerChipName(person.full_name)}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="infoValue">{renderInitialBadges(getViewerNames(selectedJob, profiles))}</div>
              )}
            </div>
          </SmoothCollapse>
        </section>
      ) : null}

      <section className={`detailsSection${isCompletedJob ? ' adminNoteSectionCollapsible' : ''}`}>
        {isCompletedJob ? (
          <button
            type="button"
            className="adminNoteToggle sectionHeadingWithIcon"
            aria-expanded={commentsExpanded}
            aria-controls={`comments-content-${selectedJobId}`}
            aria-label={`${commentsExpanded ? 'Zwiń' : 'Rozwiń'} komentarze i pytania`}
            onClick={() => setCommentsExpandedOverride((current) => {
              const automaticValue = detailsLoaded && comments.length > 0;
              return !(current ?? automaticValue);
            })}
          >
            <IconMessageCircle />
            <span>Komentarze i pytania</span>
            <span className="adminNoteToggleChevron" aria-hidden="true">⌄</span>
          </button>
        ) : (
          <h4 className="sectionHeadingWithIcon"><IconMessageCircle /><span>Komentarze i pytania</span></h4>
        )}
        <SmoothCollapse open={showCommentsContents} id={`comments-content-${selectedJobId}`}>
          <div>
            <div className="comments">
            {comments.map((comment) => (
              <div key={comment.id} className="comment">
                <div className="commentHeader">
                  <div className="commentAuthor">
                    <strong>{comment.author_name}</strong>
                    {comment.offline_pending ? <span className="muted commentPendingLabel">zapisano na telefonie</span> : null}
                  </div>
                  {canDeleteJobComment(comment, isAdmin) ? (
                    <button
                      type="button"
                      className="btn premiumActionBtn premiumDangerBtn commentDeleteBtn compactDangerBtn"
                      onClick={() => requestRemoveComment(comment)}
                      disabled={busy}
                    >
                      Usuń
                    </button>
                  ) : null}
                </div>
                <div className="commentText">{comment.text}</div>
              </div>
            ))}
            {comments.length === 0 && showDetailsLoading ? <div className="muted">Ładowanie komentarzy…</div> : null}
            {/* 14.86 (decyzja właściciela): bez napisu o braku komentarzy — pole do wpisania wystarcza. */}
            </div>
            {canAddSelectedJobComment ? (
              <>
                <textarea className="input textarea" placeholder="Napisz komentarz..." value={currentCommentDraft} onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [selectedJob.id]: e.target.value }))} />
                <div className="row">
                  <button className="btn premiumActionBtn commentAddBtn" onClick={() => void handleAddComment()} disabled={!canSubmitComment}>Dodaj komentarz</button>
                </div>
              </>
            ) : null}
          </div>
        </SmoothCollapse>
      </section>

      {isAdmin ? (
        <section className="detailsSection detailsSectionCompact">
          <h4 className="sectionHeadingWithIcon"><IconCheckCircle /><span>Status</span></h4>
          <select className="input" value={selectedJob.status} onChange={(e) => updateStatus(selectedJob.id, e.target.value)}>
            {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </section>
      ) : null}
      </div>
      <JobDeviceQrScanner
        supabase={supabase}
        jobId={selectedJobId}
        target={qrScanTarget}
        isAdmin={isAdmin}
        userId={currentUserId}
        onClose={() => setQrScanTarget(null)}
        onAssigned={async (deviceIndex, code, already, info = {}) => {
          setQrScanTarget(null);
          jobQr.setStickers((current) => ({ ...current, [deviceIndex]: code }));
          setExpandedDeviceIndexes((current) => (current.includes(deviceIndex) ? current : [...current, deviceIndex]));
          if (info.queued) {
            // 14.99: zapis na telefonie — przypisze się po powrocie internetu.
            setQrMessage({ deviceIndex, ok: true, text: `Brak internetu — naklejkę ${formatQrStickerCode(code)} zapisano na telefonie. Przypisze się automatycznie, gdy wróci internet.` });
            return;
          }
          setQrMessage({ deviceIndex, ok: true, text: already ? `Naklejka ${formatQrStickerCode(code)} była już przypisana do tego urządzenia.` : `Przypisano naklejkę ${formatQrStickerCode(code)} do Urządzenia ${deviceIndex}.` });
          await jobQr.reload();
        }}
      />
      <ProtocolTestModal
        open={protocolTestOpen && protocolStepsReady}
        canWriteProtocol={protocolStepsReady}
        job={selectedJob}
        profiles={profiles}
        supabase={supabase}
        protocolRecord={protocolRecord}
        protocolRecordUnknown={protocolCheckOffline}
        protocolEmailState={protocolEmailState}
        onEmailSent={() => setProtocolEmailReloadKey((value) => value + 1)}
        autoSaveRestoredDraft={protocolAutoSaveRequested}
        onClose={() => {
          setProtocolTestOpen(false);
          setProtocolAutoSaveRequested(false);
          const shouldRemind = pendingFinishReminderRef.current === selectedJobId
            && canFinishJob
            && protocolStepsReady
            && String(protocolRecord?.job_id || "") === selectedJobId
            && Boolean(protocolRecord?.signed_at && protocolRecord?.storage_path)
            && Number(protocolRecord?.file_size_bytes || 0) > 0;
          pendingFinishReminderRef.current = "";
          if (shouldRemind) setFinishReminderOpen(true);
          setProtocolEmailReloadKey((value) => value + 1);
          if (pendingEmailSendRef.current && pendingEmailSendRef.current === selectedJobId) onProtocolReadyToSend?.(selectedJobId);
          pendingEmailSendRef.current = "";
        }}
        onPaymentLoaded={(paymentPatch = {}) => {
          applyPaymentPatchToJobState(paymentPatch);
        }}
        onSaved={(record, paymentPatch = {}) => {
          setProtocolRecord(record);
          applyPaymentPatchToJobState(paymentPatch);
          setProtocolMessage("");
          if (canFinishJob
            && String(record?.job_id || "") === selectedJobId
            && Boolean(record?.signed_at && record?.storage_path)
            && Number(record?.file_size_bytes || 0) > 0) {
            pendingFinishReminderRef.current = selectedJobId;
          }
          if (selectedJobIsCompleted && String(record?.job_id || "") === selectedJobId) pendingEmailSendRef.current = selectedJobId;
        }}
      />
      <ConfirmActionModal
        open={finishReminderOpen && !protocolTestOpen && canFinishJob}
        onClose={() => setFinishReminderOpen(false)}
        onConfirm={() => {
          setFinishReminderOpen(false);
          if (!busy && canFinishJob && selectedJobId) {
            void updateStatus(selectedJobId, "Zakończone");
          }
        }}
        title="Protokół podpisany"
        message={finishEmailNote ? <>Zakończyć montaż?<br />{finishEmailNote}</> : "Wszystko gotowe. Zakończyć montaż?"}
        confirmLabel="Zakończ montaż"
        cancelLabel="Jeszcze nie"
        compact
        busy={busy}
      />
    </>
  );
}

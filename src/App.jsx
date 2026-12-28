import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { lazy } from "./modules/lazy-safe.jsx";
import AuthScreen from "./components/AuthScreen";
import AppAuthenticatedLayout from "./components/layout/AppAuthenticatedLayout.jsx";
import JobsPanel from "./components/JobsPanel";
import ConfirmActionModal from "./components/modals/ConfirmActionModal.jsx";
import ProtocolEmailWindow from "./mobile791/components/modals/ProtocolEmailWindow.jsx";
import { useProtocolEmailQueue } from "./hooks/useProtocolEmailQueue.js";

import PreviewModal from "./components/modals/PreviewModal";
import { createJobAccessors } from "./utils/jobAccessors.js";
import { countSmsDueToday } from "./modules/sms.js";
import { fetchAdminDevices } from "./modules/devices-fetch.js";
import { loadDashboardMetrics } from "./modules/dashboard-metrics.js";
import { canModifyJobPhotos, normalizeStatus, STATUSES } from "./utils/jobPermissions.js";
import { supabase, supabaseUrl, LOGOUT_FLAG_KEY, isSupabaseConfigured } from "./lib/supabase.js";
import { useMfaGate } from "./hooks/useMfaGate.js";
import MfaChallengeScreen from "./components/auth/MfaChallengeScreen.jsx";
import { EMPTY_JOB_FORM, loadJobDetailsData, loadJobSummaryData } from "./modules/jobs.js";
import { loadContractors } from "./modules/contractors-fetch.js";
import { runWithAbortableDeadline } from "./modules/details-deadline.js";
import {
  formatDate,
  getNextSortValue,
  getSortLabel as getSortLabelForField,
  getVisibleJobs,
} from "./modules/jobs-selectors.js";
import { createNotification } from "./modules/notifications.js";
import { getPhotoStoragePath, getSignedPhotoUrl } from "./modules/photos.js";
import { sendAssignmentPush, sendJobCompletionPush } from "./modules/jobs-assignment.js";
import { usePhotoPreview } from "./hooks/usePhotoPreview.js";
import { canDrawOnPhoto } from "./modules/photo-draw.js";
import { useJobFormModal } from "./hooks/useJobFormModal.js";
import { useConfirmDialog } from "./hooks/useConfirmDialog.js";
import { useRealtimeRefresh } from "./hooks/useRealtimeRefresh.js";
import { useAppSession } from "./hooks/useAppSession.js";
import { useSelectedJobActions } from "./hooks/useSelectedJobActions.js";
import { getRequestedJobIdFromLocation } from "./utils/jobSelectionState.js";
import { logDiagnostic, startSilentDiagnosticSync } from "./modules/diagnostics.js";
import { APP_VERSION } from "./version.js";
import { rememberActivePosition, restorePositionAfterUpdate, consumeUpdateReloadMarker, splitRestoredPosition } from "./modules/update-reload-position.js";

const statusBlueImg = "/status-buttons/status-blue.png";
const statusAmberImg = "/status-buttons/status-amber.png";
const statusSlateImg = "/status-buttons/status-slate.png";
const statusGreenImg = "/status-buttons/status-green.png";
const statusRedInvoiceImg = "/status-buttons/status-red-invoice.png";

const SmsPanel = lazy(() => import("./components/sms/SmsPanel.jsx"));
const ContractorsPanel = lazy(() => import("./components/contractors/ContractorsPanel.jsx"));
const DevicesAndServicesPanel = lazy(() => import("./components/devices/DevicesAndServicesPanel.jsx"));
const CalendarPanel = lazy(() => import("./components/calendar/CalendarPanel.jsx"));
const Centrum360Panel = lazy(() => import("./components/dashboard/Centrum360Panel.jsx"));
const JobDetailsPanel = lazy(() => import("./components/JobDetailsPanel.jsx"));
const JobFormModal = lazy(() => import("./components/modals/JobFormModal.jsx"));
// 15.57: rysowanie po zdjęciu montażu (ten sam ekran co na telefonie).
const PhotoDrawEditor = lazy(() => import("./mobile791/components/photo-draw/PhotoDrawEditor.jsx"));
const DiagnosticsPanel = lazy(() => import("./components/diagnostics/DiagnosticsPanel.jsx"));
const FuelPanel = lazy(() => import("./components/fuel/FuelPanel.jsx"));
const ServiceRequestsPanel = lazy(() => import("./components/service-requests/ServiceRequestsPanel.jsx"));
const LeakTestsPanel = lazy(() => import("./components/leak-tests/LeakTestsPanel.jsx"));
// 15.05: moduł „Wyceny” (etap 1, tylko administrator na komputerze).
const TimeClockSetup = lazy(() => import("./time-clock/TimeClockSetup.jsx"));
const WorkTimePanel = lazy(() => import("./components/work-time/WorkTimePanel.jsx"));
const QuotesPanel = lazy(() => import("./components/quotes/QuotesPanel.jsx"));
// 15.17: „Kontrola montaży” — zakończone montaże bez urządzenia, daty montażu albo protokołu (tylko odczyt).
const JobVerificationPanel = lazy(() => import("./components/verification/JobVerificationPanel.jsx"));
import { formatNavBadge, loadNewServiceRequestCount, loadSmsNavCount } from "./modules/communication-counters.js";
import { setServiceRequestStatus } from "./modules/service-requests.js";
import { isIpadUserAgent } from "./time-clock/time-clock-device.js";

const DESKTOP_GLOBAL_SEARCH_ENABLED = false;

const adminModuleFallback = (
  <div className="card authCard">Trwa ładowanie modułu...</div>
);

const jobDetailsFallback = (
  <div className="card premiumCard">Trwa ładowanie szczegółów montażu...</div>
);

const jobFormModalFallback = (
  <div className="card authCard">Trwa ładowanie formularza montażu...</div>
);

const JOBS_PAGE_SIZE = 10;
const JOB_DETAILS_TIMEOUT_MS = 12000;
const JOB_DETAILS_RETRY_DELAYS_MS = Object.freeze([0, 1500]);
const DASHBOARD_CACHE_TTL_MS = 5 * 60 * 1000;

function toCalendarDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getCalendarDateKeyForJob(job = {}) {
  const rawDate = job.installation_date;
  if (!rawDate) return "";
  const date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) return "";
  return toCalendarDateKey(date);
}

function getIsProbablyPhoneDevice() {
  if (typeof navigator === "undefined") return true;

  const userAgent = navigator.userAgent || "";
  const platform = navigator.platform || "";

  // Pozwala na typowe telefony. Celowo nie traktujemy tabletów jako telefonu,
  // bo rola Pracownik ma korzystać z aplikacji w widoku mobilnym.
  const matchesPhoneUserAgent = /Android.+Mobile|iPhone|iPod|Windows Phone|IEMobile|Opera Mini|Mobi/i.test(userAgent);
  const isIphoneLike = /iPhone|iPod/i.test(platform);

  return matchesPhoneUserAgent || isIphoneLike;
}

function EmployeeMobileOnlyBlock({ profile, logout }) {
  return (
    <div className="page mobileOnlyBlockPage">
      <div className="card authCard mobileOnlyBlockCard">
        <div className="sectionPill">Dostęp pracownika</div>
        <h1>Aplikacja dla pracownika jest dostępna tylko na telefonie</h1>
        <p>
          Zaloguj się z telefonu, aby korzystać z modułu zleceń.
          Wersja komputerowa jest dostępna tylko dla administratora.
        </p>
        <p className="mobileOnlyBlockUser">
          Zalogowano jako: <strong>{profile?.name || profile?.email || "Pracownik"}</strong>
        </p>
        <button className="btn primary" type="button" onClick={logout}>Wyloguj</button>
      </div>
    </div>
  );
}

export default function App() {
  const [selectedJob, setSelectedJob] = useState(null);
  const selectedJobIdRef = useRef(null);
  const jobDetailsRequestsRef = useRef(new Map());
  const jobDetailsAutoLoadRef = useRef('');
  const jobDetailsStartupRecoveryRef = useRef('');
  const selectedJobRef = useRef(null);
  const jobSummaryRequestsRef = useRef(new Map());
  const jobsRef = useRef([]);
  const profilesRef = useRef([]);
  const dashboardMetricsCacheRef = useRef({ value: null, expiresAt: 0, promise: null });
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("date_desc");
  const [desktopStatusFilter, setDesktopStatusFilter] = useState("Nowe");
  const [isMobile, setIsMobile] = useState(() => typeof window !== "undefined" ? window.innerWidth <= 700 : false);
  const [isProbablyPhoneDevice, setIsProbablyPhoneDevice] = useState(getIsProbablyPhoneDevice);
  // 15.63: iPad po zalogowaniu administratora pokazuje sam rejestrator; cała aplikacja dopiero po wybraniu jej na tym ekranie.
  const [ipadFullApp, setIpadFullApp] = useState(false);
  const [commentDrafts, setCommentDrafts] = useState({});
  // 14.05: po przeładowaniu przez aktualizację wracamy do modułu użytkownika. Moduły administratora
  // ustawiamy dopiero po wczytaniu profilu — strażnik ról poniżej działa bez zmian.
  const [restoredPosition] = useState(() => splitRestoredPosition(restorePositionAfterUpdate({
    fallbackModule: "center360",
    allowedModules: ["center360", "jobs", "contractors", "fuel", "sms", "devices", "calendar", "diagnostics", "requests", "leaktests", "quotes", "verification", "worktime"],
  }), { fallbackModule: "center360", workerModules: ["jobs", "fuel"] }));
  const initialPosition = restoredPosition.initial;
  const pendingAdminPositionRef = useRef(restoredPosition.adminPending);
  const [activeModule, setActiveModule] = useState(initialPosition.module);
  const [contractorsCatalog, setContractorsCatalog] = useState([]);
  const [globalSearchContractors, setGlobalSearchContractors] = useState([]);
  const [globalSearchDevices, setGlobalSearchDevices] = useState([]);
  const [globalSearchDevicesLoading, setGlobalSearchDevicesLoading] = useState(false);
  const [globalSearchRequested, setGlobalSearchRequested] = useState(false);
  const [requestedContractorId, setRequestedContractorId] = useState(null);
  const [requestedDeviceId, setRequestedDeviceId] = useState(null);
  // 14.21: liczniki KOMUNIKACJA i przegląd planowany ze zgłoszenia klienta.
  const [communicationCounts, setCommunicationCounts] = useState({ requests: 0, sms: 0 });
  const [serviceOpenRequest, setServiceOpenRequest] = useState(null);
  const [desktopNavKey, setDesktopNavKey] = useState(initialPosition.section);
  useEffect(() => { rememberActivePosition(activeModule, desktopNavKey); }, [activeModule, desktopNavKey]);
  useEffect(() => { consumeUpdateReloadMarker(); }, []);
  const [jobsPage, setJobsPage] = useState(1);
  const [pendingOpenJobId, setPendingOpenJobId] = useState(null);
  const [pendingPushOpenJobId, setPendingPushOpenJobId] = useState("");
  const [calendarReturnContext, setCalendarReturnContext] = useState(null);
  const [calendarFocusDateKey, setCalendarFocusDateKey] = useState("");
  const [dashboardMetrics, setDashboardMetrics] = useState(null);
  const [detailsLoadingJobId, setDetailsLoadingJobId] = useState(null);

  const isConfigured = isSupabaseConfigured;
  const desktopStatusLabels = {
    "Nowe": "Nowe",
    "W trakcie": "W trakcie",
    "Niezrealizowane": "Niezrealizowane",
    "Zakończone": "Zakończone",
    // 15.03: zakończone montaże bez faktury VAT (piąta ikona, tylko administrator na komputerze).
    "Bez faktury": "Bez faktury VAT",
  };
  const statusButtonConfig = {
    "Nowe": { buttonClass: "statusButtonBlue", imageSrc: statusBlueImg },
    "W trakcie": { buttonClass: "statusButtonAmber", imageSrc: statusAmberImg },
    "Niezrealizowane": { buttonClass: "statusButtonSlate", imageSrc: statusSlateImg },
    "Zakończone": { buttonClass: "statusButtonGreen", imageSrc: statusGreenImg },
    "Bez faktury": { buttonClass: "statusButtonRedInvoice", imageSrc: statusRedInvoiceImg },
  };

  const {
    sessionUser,
    profile,
    profiles,
    jobs,
    busy,
    errorMsg,
    authResolved,
    loginForm,
    registerForm,
    showRegisterModal,
    showAssignedJobsOnly,
    isRefreshingData,
    setJobs,
    setBusy,
    setLoginForm,
    setRegisterForm,
    setShowRegisterModal,
    setShowAssignedJobsOnly,
    refreshAll,
    refreshChanged,
    captureCurrentSessionToken,
    isSessionTokenCurrent,
    login,
    registerUser,
    logout,
  } = useAppSession({
    supabase,
    logoutFlagKey: LOGOUT_FLAG_KEY,
    normalizeStatus,
    selectedJobIdRef,
    setSelectedJob,
  });
  // 14.72: kod z telefonu (MFA) — po haśle, zanim pokażemy dane.
  const mfaGate = useMfaGate({
    supabase,
    sessionUser,
    onVerified: (user) => { if (user) void refreshAll(user, { silent: true, preserveJobDetails: true }); },
  });

  const isAdmin = profile?.role === "Administrator";
  useEffect(() => {
    // 14.05: przywrócenie modułu administratora po potwierdzeniu roli (nigdy dla pracownika).
    const pending = pendingAdminPositionRef.current;
    if (!pending || !profile) return;
    pendingAdminPositionRef.current = null;
    if (isAdmin) handleDesktopNavigation(pending.module, pending.section);
  }, [profile, isAdmin]);

  const applyContractorsCatalogSnapshot = React.useCallback((rows) => {
    const safeRows = Array.isArray(rows) ? rows : [];
    setGlobalSearchContractors(safeRows);
    setContractorsCatalog(safeRows.filter((item) => item.is_active !== false));
  }, []);

  useEffect(() => {
    jobDetailsRequestsRef.current.clear();
    jobSummaryRequestsRef.current.clear();
    jobDetailsAutoLoadRef.current = '';
    jobDetailsStartupRecoveryRef.current = '';
    setDetailsLoadingJobId(null);
  }, [sessionUser?.id]);

  useEffect(() => startSilentDiagnosticSync({
    supabase,
    userId: sessionUser?.id || '',
    appVersion: APP_VERSION,
    platform: 'desktop',
  }), [sessionUser?.id]);

  const resolveFullPhotoUrl = React.useCallback(async (photoOrUrl) => {
    if (typeof photoOrUrl === 'string') return photoOrUrl;
    const photo = photoOrUrl && typeof photoOrUrl === 'object' ? photoOrUrl : null;
    if (!photo) return '';
    const alreadyResolved = String(photo.image_url || photo.signed_url || photo.preview_full_url || '').trim();
    if (alreadyResolved) return alreadyResolved;
    const storagePath = getPhotoStoragePath({ photo, supabaseUrl });
    return getSignedPhotoUrl({
      storagePath,
      fallbackUrl: photo.original_image_url || '',
      supabase,
    });
  }, []);

  function handleDesktopNavigation(targetModule, navKey = targetModule) {
    setActiveModule(targetModule);
    setDesktopNavKey(navKey);
  }

  const { previewImage, previewPhoto, setPreviewImage, openPreview, previewPrev, previewNext } = usePhotoPreview(selectedJob, resolveFullPhotoUrl);
  // 15.57: rysowanie po zdjęciu montażu — przycisk „Rysuj” w podglądzie, tylko gdy wolno dodawać zdjęcia do tego montażu.
  const [drawTarget, setDrawTarget] = useState(null);
  // 15.61: protokół wychodzi do klienta po zakończeniu montażu także z komputera.
  const protocolEmailQueue = useProtocolEmailQueue(profile?.id);
  const [protocolEmailVersion, setProtocolEmailVersion] = useState(0);
  const previewStoragePath = previewImage && previewPhoto ? getPhotoStoragePath({ photo: previewPhoto, supabaseUrl }) : "";
  const canDrawOnPreview = Boolean(selectedJob?.id) && canDrawOnPhoto({
    photo: previewPhoto, storagePath: previewStoragePath, canModify: canModifyJobPhotos(selectedJob, isAdmin),
  });

  const {
    confirmModalProps,
    openConfirmDialog,
    runConfirmAction,
  } = useConfirmDialog();

  const {
    showModal,
    editingJobId,
    serialOnlyMode,
    jobForm,
    jobFormDirty,
    jobFormRef,
    jobFormBaseJobRef,
    setJobForm,
    resetJobModalState,
    openAddJob,
    openEditJobForm,
    closeJobModal,
  } = useJobFormModal({
    emptyJobForm: EMPTY_JOB_FORM,
    normalizeStatus,
    openConfirmDialog,
  });

  const {
    getResolvedJob,
    canEditResolvedJob,
    canModifyResolvedJobPhotos,
    canAddResolvedJobComment,
    canManageResolvedJobViewers,
  } = useMemo(() => createJobAccessors({ jobs, selectedJob, isAdmin }), [jobs, selectedJob, isAdmin]);

  const createNotificationAction = ({ userId, title, body, linkJobId = null }) => createNotification({
    supabase,
    userId,
    title,
    body,
    linkJobId,
  });

  const sendAssignmentPushAction = ({ newUserIds, jobId }) => sendAssignmentPush({
    supabase,
    newUserIds,
    jobId,
  });

  const sendCompletionPushAction = ({ jobId }) => sendJobCompletionPush({
    supabase,
    jobId,
  });

  const hydrateJobThumbnails = React.useCallback(async (jobId, photos = [], sessionToken = captureCurrentSessionToken()) => {
    const targetId = String(jobId || '').trim();
    if (!targetId || !supabase || !Array.isArray(photos) || photos.length === 0 || !isSessionTokenCurrent(sessionToken)) return;

    const settled = await Promise.allSettled(photos.map(async (photo) => {
      if (!photo || photo.thumbnail_image_url) return null;
      const storagePath = getPhotoStoragePath({ photo, supabaseUrl });
      if (!storagePath && !photo.original_image_url) return null;
      const thumbnailUrl = await getSignedPhotoUrl({
        storagePath,
        fallbackUrl: storagePath ? '' : (photo.original_image_url || ''),
        supabase,
        transform: { width: 400, quality: 72, resize: 'contain' },
      });
      return thumbnailUrl ? { id: String(photo.id || ''), thumbnailUrl } : null;
    }));

    if (!isSessionTokenCurrent(sessionToken)) return;

    const patches = new Map(
      settled
        .filter((item) => item.status === 'fulfilled' && item.value?.id && item.value?.thumbnailUrl)
        .map((item) => [item.value.id, item.value.thumbnailUrl]),
    );
    if (patches.size === 0) return;

    const patchJob = (job) => {
      if (!job || String(job.id) !== targetId || !Array.isArray(job.photos)) return job;
      return {
        ...job,
        photos: job.photos.map((photo) => {
          const thumbnailUrl = patches.get(String(photo?.id || ''));
          return thumbnailUrl ? { ...photo, thumbnail_image_url: thumbnailUrl } : photo;
        }),
      };
    };

    setJobs((prev) => prev.map(patchJob));
    setSelectedJob((prev) => patchJob(prev));
  }, [captureCurrentSessionToken, isSessionTokenCurrent, supabase]);

  const reloadJobDetails = React.useCallback(async (jobId, options = {}) => {
    const targetId = String(jobId || '').trim();
    const sessionToken = captureCurrentSessionToken();
    if (!targetId || !supabase || !isSessionTokenCurrent(sessionToken)) return null;

    // Po logowaniu wybrana karta może wyprzedzić synchronizację jobsRef.
    const targetJob = jobsRef.current.find((job) => String(job.id) === targetId)
      || (String(selectedJobRef.current?.id || '') === targetId ? selectedJobRef.current : null);
    if (!targetJob) {
      if (options.showMissingError) {
        const message = 'Nie udało się rozpocząć pobierania zdjęć i komentarzy. Kliknij „Ponów”.';
        setSelectedJob((prev) => (
          prev && String(prev.id) === targetId ? { ...prev, detailsLoaded: false, detailsLoadError: message } : prev
        ));
        logDiagnostic('job.details.startup_missing', { jobId: targetId });
      }
      return null;
    }
    if (targetJob.detailsLoaded && !options.force) return targetJob;

    const requestKey = `${sessionToken.generation}:${sessionToken.userId}:${targetId}`;
    const existingRequest = jobDetailsRequestsRef.current.get(requestKey);
    if (existingRequest) return existingRequest;

    if (!options.background) setDetailsLoadingJobId(targetId);
    const request = (async () => {
      let lastError = null;

      for (let attemptIndex = 0; attemptIndex < JOB_DETAILS_RETRY_DELAYS_MS.length; attemptIndex += 1) {
        const delayMs = JOB_DETAILS_RETRY_DELAYS_MS[attemptIndex];
        if (delayMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          if (!isSessionTokenCurrent(sessionToken)) return null;
        }

        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;

        try {
          // AbortSignal nie gwarantuje zakończenia wiszącego Promise.
          // Twardy deadline musi zawsze zwolnić spinner i uruchomić retry.
          const details = await runWithAbortableDeadline(
            (signal) => loadJobDetailsData({
              supabase,
              jobId: targetId,
              team: profilesRef.current,
              getSignedPhotoUrl,
              supabaseUrl,
              signal,
              deferThumbnailSigning: true,
            }),
            { controller, timeoutMs: JOB_DETAILS_TIMEOUT_MS },
          );
          if (!isSessionTokenCurrent(sessionToken)) return null;

          const cleanDetails = { ...details, detailsLoadError: '' };
          let mergedJob = null;
          setJobs((prev) => prev.map((job) => {
            if (String(job.id) !== targetId) return job;
            mergedJob = { ...job, ...cleanDetails };
            return mergedJob;
          }));
          setSelectedJob((prev) => (prev && String(prev.id) === targetId ? { ...prev, ...cleanDetails } : prev));

          // Metadane zdjęć/komentarzy są już na ekranie. Miniatury podpisujemy dopiero
          // w tle, żeby Storage nie blokował całych szczegółów montażu.
          void hydrateJobThumbnails(targetId, cleanDetails.photos || [], sessionToken);

          if (attemptIndex > 0) {
            logDiagnostic('job.details.recovered', {
              jobId: targetId,
              attempt: attemptIndex + 1,
              timeoutMs: JOB_DETAILS_TIMEOUT_MS,
            });
          }
          return mergedJob;
        } catch (error) {
          lastError = error;
          if (!isSessionTokenCurrent(sessionToken)) return null;

          const aborted = error?.name === 'AbortError' || controller?.signal?.aborted;
          const errorMessage = String(error?.message || error || '');
          const transient = aborted || /timeout|timed out|network|failed to fetch|fetch failed|502|503|504/i.test(errorMessage);
          const canRetry = transient && attemptIndex < JOB_DETAILS_RETRY_DELAYS_MS.length - 1;

          if (canRetry) {
            logDiagnostic('job.details.retry', {
              jobId: targetId,
              attempt: attemptIndex + 1,
              nextAttempt: attemptIndex + 2,
              timeoutMs: JOB_DETAILS_TIMEOUT_MS,
              delayMs: JOB_DETAILS_RETRY_DELAYS_MS[attemptIndex + 1],
              aborted,
              error: errorMessage,
            });
            continue;
          }

          // Odświeżenie w tle nie może schować już załadowanych danych.
          // Przy chwilowym 5xx/timeout zostawiamy ostatni poprawny stan na ekranie.
          if (options.background && targetJob.detailsLoaded) {
            console.warn('Tło szczegółów montażu nie odświeżyło się — zachowuję poprzednie dane.', error?.message || error);
            return targetJob;
          }

          const message = aborted
            ? 'Serwer nie odpowiedział po ponownej próbie. Kliknij „Ponów”.'
            : 'Nie udało się pobrać zdjęć i komentarzy. Kliknij „Ponów”.';
          const patchError = (job) => (
            job && String(job.id) === targetId
              ? { ...job, detailsLoaded: false, detailsLoadError: message }
              : job
          );
          setJobs((prev) => prev.map(patchError));
          setSelectedJob((prev) => patchError(prev));
          logDiagnostic('job.details.failed', {
            jobId: targetId,
            attempts: attemptIndex + 1,
            timeoutMs: JOB_DETAILS_TIMEOUT_MS,
            aborted,
            error: errorMessage,
          });
          console.warn('Nie udało się pobrać szczegółów montażu.', error?.message || error);
          return null;
        }
      }

      if (lastError) console.warn('Nie udało się pobrać szczegółów montażu.', lastError?.message || lastError);
      return null;
    })().finally(() => {
      if (!options.background && isSessionTokenCurrent(sessionToken)) {
        setDetailsLoadingJobId((current) => (current === targetId ? null : current));
      }
    });

    jobDetailsRequestsRef.current.set(requestKey, request);
    try {
      return await request;
    } finally {
      if (jobDetailsRequestsRef.current.get(requestKey) === request) {
        jobDetailsRequestsRef.current.delete(requestKey);
      }
    }
  }, [captureCurrentSessionToken, hydrateJobThumbnails, isSessionTokenCurrent, supabase]);

  const reloadJobSummary = React.useCallback(async (jobId) => {
    const targetId = String(jobId || '').trim();
    const sessionToken = captureCurrentSessionToken();
    if (!targetId || !supabase || !isSessionTokenCurrent(sessionToken)) return null;

    const requestKey = `${sessionToken.generation}:${sessionToken.userId}:${targetId}`;
    const existingRequest = jobSummaryRequestsRef.current.get(requestKey);
    if (existingRequest) return existingRequest;

    const request = (async () => {
      try {
        const summary = await loadJobSummaryData({ supabase, jobId: targetId });
        if (!isSessionTokenCurrent(sessionToken)) return null;
        if (summary?.missing || !summary?.job) {
          setJobs((prev) => prev.filter((job) => String(job.id) !== targetId));
          setSelectedJob((prev) => (prev && String(prev.id) === targetId ? null : prev));
          return null;
        }

        let mergedJob = null;
        setJobs((prev) => {
          const existing = prev.find((job) => String(job.id) === targetId);
          const nextJob = { ...(existing || {}), ...summary.job, viewers: summary.viewers || [] };
          mergedJob = nextJob;
          if (!existing) return [nextJob, ...prev];
          return prev.map((job) => (String(job.id) === targetId ? nextJob : job));
        });
        setSelectedJob((prev) => (
          prev && String(prev.id) === targetId
            ? { ...prev, ...summary.job, viewers: summary.viewers || [] }
            : prev
        ));
        return mergedJob;
      } catch (error) {
        if (!isSessionTokenCurrent(sessionToken)) return null;
        console.warn('Nie udało się odświeżyć pojedynczego montażu.', error?.message || error);
        return null;
      }
    })();

    jobSummaryRequestsRef.current.set(requestKey, request);
    try {
      return await request;
    } finally {
      if (jobSummaryRequestsRef.current.get(requestKey) === request) {
        jobSummaryRequestsRef.current.delete(requestKey);
      }
    }
  }, [captureCurrentSessionToken, isSessionTokenCurrent, supabase]);

  const {
    deletingPhotoId,
    addJob,
    openEditJob,
    openSerialNumbersJob,
    saveEditedJob,
    deleteJob,
    deleteDeviceFromJob,
    deleteIndoorUnitFromJob,
    updateStatus,
    saveAdminNote,
    requestClearAdminNote,
    addComment,
    removeComment,
    requestRemoveComment,
    deletePhoto,
    handlePhotoUpload,
    toggleViewer,
  } = useSelectedJobActions({
    supabase,
    supabaseUrl,
    profile,
    profiles,
    jobs,
    contractorsCatalog,
    selectedJob,
    setJobs,
    setSelectedJob,
    sessionUser,
    isAdmin,
    normalizeStatus,
    createNotification: createNotificationAction,
    sendAssignmentPush: sendAssignmentPushAction,
    sendCompletionPush: sendCompletionPushAction,
    onJobCompleted: protocolEmailQueue.enqueue,
    openConfirmDialog,
    runConfirmAction,
    previewImage,
    setPreviewImage,
    jobFormRef,
    jobFormBaseJobRef,
    editingJobId,
    serialOnlyMode,
    resetJobModalState,
    openEditJobForm,
    commentDrafts,
    setCommentDrafts,
    getResolvedJob,
    canEditResolvedJob,
    canModifyResolvedJobPhotos,
    canAddResolvedJobComment,
    canManageResolvedJobViewers,
    refreshAll,
    reloadJobSummary,
    reloadJobDetails,
    setBusy,
  });

  function toggleSort(field) {
    setSortBy((prev) => getNextSortValue(prev, field));
  }

  function getSortLabel(field, label) {
    return getSortLabelForField(sortBy, field, label);
  }

  useEffect(() => {
    jobsRef.current = jobs;
  }, [jobs]);

  useEffect(() => {
    profilesRef.current = profiles;
  }, [profiles]);

  useEffect(() => {
    selectedJobIdRef.current = selectedJob?.id || null;
    selectedJobRef.current = selectedJob;
  }, [selectedJob]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const media = window.matchMedia("(max-width: 700px)");
    const updateMobileState = (event) => setIsMobile(event.matches);

    setIsMobile(media.matches);
    setIsProbablyPhoneDevice(getIsProbablyPhoneDevice());

    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", updateMobileState);
      return () => media.removeEventListener("change", updateMobileState);
    }

    media.addListener(updateMobileState);
    return () => media.removeListener(updateMobileState);
  }, []);

  useRealtimeRefresh({
    supabase,
    sessionUser,
    isMobile,
    selectedJobId: selectedJob?.id || null,
    refreshAll,
    refreshChanged,
    reloadJobSummary,
    reloadJobDetails,
  });

  const fallbackSmsDueTodayCount = useMemo(() => countSmsDueToday(jobs), [jobs]);

  const loadCachedDashboardMetrics = React.useCallback(async () => {
    if (!isAdmin || !supabase) return null;
    const cache = dashboardMetricsCacheRef.current;
    if (cache.expiresAt > Date.now()) return cache.value;
    if (cache.promise) return cache.promise;

    const request = loadDashboardMetrics({ supabase, isAdmin });
    cache.promise = request;
    try {
      const value = await request;
      cache.value = value;
      cache.expiresAt = Date.now() + DASHBOARD_CACHE_TTL_MS;
      return value;
    } finally {
      if (cache.promise === request) cache.promise = null;
    }
  }, [isAdmin, supabase]);

  useEffect(() => {
    let cancelled = false;

    async function refreshDashboardMetrics() {
      if (!isAdmin || !supabase) {
        setDashboardMetrics(null);
        return;
      }
      if (activeModule !== 'center360') return;

      try {
        const metrics = await loadCachedDashboardMetrics();
        if (!cancelled) setDashboardMetrics(metrics);
      } catch (error) {
        console.warn('Nie udało się pobrać centralnych liczników Centrum 360.', error?.message || error);
        if (!cancelled) setDashboardMetrics(null);
      }
    }

    void refreshDashboardMetrics();

    return () => {
      cancelled = true;
    };
  }, [activeModule, isAdmin, jobs, loadCachedDashboardMetrics]);

  const smsDueTodayCount = dashboardMetrics?.smsDueToday ?? fallbackSmsDueTodayCount;

  // 14.21: liczniki w lewym panelu — nowe zgłoszenia klientów i SMS-y. Błąd = bez znaczka.
  // 14.78: SMS = liczba klientów na liście modułu SMS (jak „Klienci na liście”), także w weekend.
  const communicationJobsRef = useRef(jobs);
  communicationJobsRef.current = jobs;
  const communicationJobsReady = Array.isArray(jobs) && jobs.length > 0;
  // 14.79: liczymy dopiero po potwierdzeniu kodem z telefonu — przed nim baza (słusznie) nie zwraca danych,
  // a pusty wynik zapamiętany na 10 min ukrywał licznik po ponownym logowaniu.
  const communicationReady = mfaGate.status === "ok";
  const refreshCommunicationCounts = useCallback(async () => {
    if (!isAdmin || !supabase || !communicationReady) return;
    const [requests, sms] = await Promise.allSettled([
      loadNewServiceRequestCount({ supabase }),
      loadSmsNavCount({ supabase, jobs: communicationJobsRef.current || [], userId: sessionUser?.id || "" }),
    ]);
    if (sms.status === "rejected") console.warn("Nie udało się policzyć SMS-ów na liście.", sms.reason?.message || sms.reason);
    setCommunicationCounts({
      requests: requests.status === "fulfilled" ? requests.value : 0,
      sms: sms.status === "fulfilled" ? sms.value : 0,
    });
  }, [isAdmin, supabase, communicationReady, sessionUser?.id]);
  useEffect(() => {
    if (!isAdmin || !sessionUser?.id || !communicationReady) return undefined;
    void refreshCommunicationCounts();
    const tick = () => { if (document.visibilityState !== "hidden") void refreshCommunicationCounts(); };
    const timer = window.setInterval(tick, 60000);
    window.addEventListener("focus", tick);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", tick); };
  }, [isAdmin, sessionUser?.id, communicationReady, refreshCommunicationCounts, activeModule, communicationJobsReady]);
  const communicationNavBadges = useMemo(() => ({
    requests: formatNavBadge(communicationCounts.requests),
    sms: formatNavBadge(communicationCounts.sms),
  }), [communicationCounts]);



  useEffect(() => {
    if (!selectedJob?.id || activeModule !== 'jobs') {
      jobDetailsAutoLoadRef.current = '';
      return;
    }

    const selectedId = String(selectedJob.id);
    if (selectedJob.detailsLoaded) {
      jobDetailsAutoLoadRef.current = selectedId;
      return;
    }

    // Błąd szczegółów z poprzedniego wejścia nie może blokować nowej próby.
    // Dla jednego otwarcia wykonujemy dokładnie jeden automatyczny cykl
    // (wewnątrz reloadJobDetails nadal działa retry), więc nie ma pętli.
    if (jobDetailsAutoLoadRef.current === selectedId) return;
    jobDetailsAutoLoadRef.current = selectedId;
    jobDetailsStartupRecoveryRef.current = '';

    if (selectedJob.detailsLoadError) {
      const clearStaleDetailsError = (job) => (
        job && String(job.id) === selectedId
          ? { ...job, detailsLoadError: '' }
          : job
      );
      setJobs((prev) => prev.map(clearStaleDetailsError));
      setSelectedJob((prev) => clearStaleDetailsError(prev));
    }

    void reloadJobDetails(selectedId, { force: true }).then((loaded) => {
      if (loaded) return;
      // Jeśli pierwsze pobranie pominięto podczas startu sesji, wykonaj
      // jeszcze jedną próbę bez przechodzenia do innego montażu.
      setTimeout(() => {
        if (jobDetailsAutoLoadRef.current !== selectedId || String(selectedJobIdRef.current || '') !== selectedId) return;
        const latestJob = jobsRef.current.find((job) => String(job.id) === selectedId)
          || (String(selectedJobRef.current?.id || '') === selectedId ? selectedJobRef.current : null);
        if (latestJob?.detailsLoaded || latestJob?.detailsLoadError) return;
        if (jobDetailsStartupRecoveryRef.current === selectedId) return;
        jobDetailsStartupRecoveryRef.current = selectedId;
        logDiagnostic('job.details.startup_recovery', { jobId: selectedId });
        void reloadJobDetails(selectedId, { force: true, showMissingError: true });
      }, 500);
    });
  }, [activeModule, selectedJob?.id, selectedJob?.detailsLoaded, reloadJobDetails]);

  function openJobInJobsModule(jobLike, options = {}) {
    const requestedJobId = String(jobLike?.source_job_id || jobLike?.job_id || jobLike?.id || '').trim();
    if (!requestedJobId) return false;
    const resolvedJob = jobs.find((job) => String(job.id) === requestedJobId);
    if (!resolvedJob) return false;

    if (options.fromCalendar) {
      const dateKey = options.calendarDateKey || getCalendarDateKeyForJob(resolvedJob);
      setCalendarReturnContext({ jobId: String(resolvedJob.id), dateKey });
      if (dateKey) setCalendarFocusDateKey(dateKey);
    } else {
      setCalendarReturnContext(null);
    }

    setQuery('');
    setShowAssignedJobsOnly(false);
    setDesktopStatusFilter(normalizeStatus(resolvedJob.status || 'Nowe'));
    setSelectedJob(resolvedJob);
    setPendingOpenJobId(String(resolvedJob.id));
    handleDesktopNavigation('jobs', 'orders');
    return true;
  }

  function handleOpenJobFromSms(jobLike) {
    // 14.47: SMS dowiaduje się, czy montaż został otwarty (komunikat zamiast cichego braku reakcji).
    return openJobInJobsModule(jobLike);
  }

  function handleOpenJobFromCalendar(jobLike) {
    openJobInJobsModule(jobLike, { fromCalendar: true, calendarDateKey: getCalendarDateKeyForJob(jobLike) });
  }

  function handleReturnToCalendarFromJobDetails() {
    const dateKey = calendarReturnContext?.dateKey || getCalendarDateKeyForJob(selectedJob);
    if (dateKey) setCalendarFocusDateKey(dateKey);
    handleDesktopNavigation('calendar', 'calendar');
  }

  function handleOpenContractorFromSms(jobLike) {
    const requestedId = String(jobLike?.contractor_id || '').trim();
    if (!requestedId) return;
    setRequestedContractorId(requestedId);
    handleDesktopNavigation('contractors', 'contractors');
  }

  function handleGlobalSearchResult(result) {
    if (!result?.type || !result?.source) return;

    if (result.type === 'job') {
      openJobInJobsModule(result.source);
      return;
    }

    if (result.type === 'contractor') {
      const contractorId = String(result.source.id || '').trim();
      if (!contractorId) return;
      setRequestedContractorId(contractorId);
      handleDesktopNavigation('contractors', 'contractors');
      return;
    }

    if (result.type === 'device') {
      const deviceId = String(result.source.id || '').trim();
      if (!deviceId) return;
      setRequestedDeviceId(deviceId);
      handleDesktopNavigation('devices', 'devices_catalog');
    }
  }

  useEffect(() => {
    if (!isAdmin && !["jobs", "fuel"].includes(activeModule)) {
      handleDesktopNavigation("jobs", "orders");
    }
  }, [activeModule, isAdmin]);

  useEffect(() => {
    if (isAdmin && isMobile && activeModule === "devices") {
      handleDesktopNavigation("jobs", "orders");
    }
  }, [activeModule, isAdmin, isMobile]);

  useEffect(() => {
    let cancelled = false;

    async function loadAdminContractorsCatalog() {
      if (!isAdmin) {
        setContractorsCatalog([]);
        setGlobalSearchContractors([]);
        return;
      }

      // Katalog kontrahentów nie jest potrzebny w module SMS. Nie uruchamiamy
      // ciężkiego RPC tylko dlatego, że administrator zmienił zakładkę.
      if (!showModal && !globalSearchRequested && !['jobs', 'contractors'].includes(activeModule)) return;

      try {
        const data = await loadContractors({ supabase, isAdmin: true });
        if (!cancelled) applyContractorsCatalogSnapshot(data);
      } catch (error) {
        console.warn('Nie udało się pobrać bazy kontrahentów do formularza montażu.', error?.message || error);
      }
    }

    void loadAdminContractorsCatalog();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, showModal, activeModule, globalSearchRequested]);

  useEffect(() => {
    let cancelled = false;

    async function loadGlobalSearchDevices() {
      if (!isAdmin || !supabase) {
        setGlobalSearchDevices([]);
        setGlobalSearchDevicesLoading(false);
        return;
      }
      if (!globalSearchRequested) {
        setGlobalSearchDevicesLoading(false);
        return;
      }

      setGlobalSearchDevicesLoading(true);
      try {
        const result = await fetchAdminDevices({
          supabase,
          isAdmin: true,
          jobs,
          trySync: false,
        });
        if (!cancelled) setGlobalSearchDevices(Array.isArray(result?.devices) ? result.devices : []);
      } catch (error) {
        console.warn('Nie udało się pobrać urządzeń do globalnego wyszukiwania.', error?.message || error);
        if (!cancelled) setGlobalSearchDevices([]);
      } finally {
        if (!cancelled) setGlobalSearchDevicesLoading(false);
      }
    }

    void loadGlobalSearchDevices();
    return () => {
      cancelled = true;
    };
  }, [globalSearchRequested, isAdmin, jobs, supabase]);

  const visibleJobs = useMemo(() => getVisibleJobs({
    jobs,
    profile,
    query,
    isAdmin,
    showAssignedJobsOnly,
    desktopStatusFilter,
    sortBy,
    normalizeStatus,
  }), [desktopStatusFilter, isAdmin, jobs, profile, query, showAssignedJobsOnly, sortBy]);

  const jobsTotalPages = Math.max(1, Math.ceil(visibleJobs.length / JOBS_PAGE_SIZE));
  const currentJobsPage = Math.min(jobsPage, jobsTotalPages);
  const pagedVisibleJobs = useMemo(() => {
    const start = (currentJobsPage - 1) * JOBS_PAGE_SIZE;
    return visibleJobs.slice(start, start + JOBS_PAGE_SIZE);
  }, [currentJobsPage, visibleJobs]);

  useEffect(() => {
    setJobsPage(1);
  }, [desktopStatusFilter, query, sortBy, showAssignedJobsOnly]);

  useEffect(() => {
    if (!pendingOpenJobId) return;
    const targetIndex = visibleJobs.findIndex((job) => String(job.id) === String(pendingOpenJobId));
    if (targetIndex === -1) return;

    const targetPage = Math.floor(targetIndex / JOBS_PAGE_SIZE) + 1;
    setJobsPage(targetPage);
    setSelectedJob(visibleJobs[targetIndex]);
    setPendingOpenJobId(null);
  }, [pendingOpenJobId, visibleJobs]);

  useEffect(() => {
    setJobsPage((previousPage) => Math.min(Math.max(previousPage, 1), jobsTotalPages));
  }, [jobsTotalPages]);

  useEffect(() => {
    if (selectedJob && !visibleJobs.some((job) => job.id === selectedJob.id)) {
      setSelectedJob(null);
    }
  }, [selectedJob, visibleJobs]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return undefined;

    const handlePushNavigationMessage = (event) => {
      if (event.data?.type !== "WAWIS_OPEN_JOB") return;
      const requestedJobId = String(event.data?.jobId || "").trim();
      if (!requestedJobId) return;
      setPendingPushOpenJobId(requestedJobId);
    };

    navigator.serviceWorker.addEventListener("message", handlePushNavigationMessage);
    return () => navigator.serviceWorker.removeEventListener("message", handlePushNavigationMessage);
  }, []);

  useEffect(() => {
    if (!pendingPushOpenJobId || !jobs.length) return;

    const requestedJob = jobs.find((job) => String(job.id) === String(pendingPushOpenJobId));
    if (!requestedJob) return;

    openJobInJobsModule(requestedJob);
    setPendingPushOpenJobId("");

    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("jobId");
    const cleanHref = `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`;
    window.history.replaceState(window.history.state, "", cleanHref);
  }, [pendingPushOpenJobId, jobs]);

  useEffect(() => {
    if (typeof window === "undefined" || !jobs.length) return;

    const requestedJobId = getRequestedJobIdFromLocation(window.location.href);
    if (!requestedJobId) return;

    const requestedJob = jobs.find((job) => String(job.id) === String(requestedJobId));
    if (!requestedJob) return;

    openJobInJobsModule(requestedJob);

    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("jobId");
    const cleanHref = `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`;
    window.history.replaceState(window.history.state, "", cleanHref);
  }, [jobs]);

  if (!isConfigured) {
    return <div className="page"><div className="card authCard">Brakuje pliku .env.local z Supabase.</div></div>;
  }

  if (!authResolved) {
    return <div className="page"><div className="card authCard">Trwa przywracanie sesji...</div></div>;
  }

  if (!sessionUser) {
    return (
      <AuthScreen
        loginForm={loginForm}
        setLoginForm={setLoginForm}
        registerForm={registerForm}
        setRegisterForm={setRegisterForm}
        login={login}
        registerUser={registerUser}
        busy={busy}
        showRegisterModal={showRegisterModal}
        setShowRegisterModal={setShowRegisterModal}
        errorMsg={errorMsg}
      />
    );
  }

  if (mfaGate.status === "checking") {
    return <div className="page"><div className="card authCard">Trwa przywracanie sesji...</div></div>;
  }

  if (mfaGate.status === "required") {
    return (
      <MfaChallengeScreen
        email={sessionUser?.email || ""}
        busy={mfaGate.busy}
        error={mfaGate.error}
        onVerify={mfaGate.verify}
        onLogout={logout}
      />
    );
  }

  if (!profile) {
    return <div className="page"><div className="card authCard">{errorMsg || "Logowanie zakończone. Trwa ładowanie danych..."}</div></div>;
  }

  const isWorker = profile?.role === "Pracownik";
  const shouldBlockWorkerDesktop = isWorker && (!isMobile || !isProbablyPhoneDevice);

  if (shouldBlockWorkerDesktop) {
    return <EmployeeMobileOnlyBlock profile={profile} logout={logout} />;
  }

  if (isAdmin && !ipadFullApp && isIpadUserAgent(navigator.userAgent)) {
    return (
      <Suspense fallback={<div className="page"><div className="card authCard">Ładowanie…</div></div>}>
        <TimeClockSetup supabase={supabase} onLogout={logout} onOpenApp={() => setIpadFullApp(true)} />
      </Suspense>
    );
  }

  return (
    <>
      <AppAuthenticatedLayout
        navBadges={communicationNavBadges}
        isMobile={isMobile}
        isAdmin={isAdmin}
        showAssignedJobsOnly={showAssignedJobsOnly}
        desktopStatusFilter={desktopStatusFilter}
        desktopStatusLabels={desktopStatusLabels}
        errorMsg={errorMsg}
        isRefreshingData={isRefreshingData}
        activeModule={activeModule}
        activeNavKey={desktopNavKey}
        setActiveModule={setActiveModule}
        onDesktopNavigate={handleDesktopNavigation}
        profile={profile}
        logout={logout}
        // 14.94 (decyzja właściciela 24.11.2026): bez górnego paska wyszukiwania na komputerze —
        // w Montażach jest filtr obok ikon statusów. Komponent zostaje, gdyby pasek miał wrócić.
        globalSearchProps={DESKTOP_GLOBAL_SEARCH_ENABLED && isAdmin && !isMobile ? {
          jobs,
          contractors: globalSearchContractors,
          devices: globalSearchDevices,
          profiles,
          devicesLoading: globalSearchDevicesLoading,
          onSearchStart: () => setGlobalSearchRequested(true),
          onSelectResult: handleGlobalSearchResult,
        } : null}
        jobsPanel={activeModule === "jobs" || (!isAdmin && activeModule !== "fuel") ? (
          <JobsPanel
            desktopStatusLabels={desktopStatusLabels}
            desktopStatusFilter={desktopStatusFilter}
            statuses={STATUSES}
            jobs={jobs}
            normalizeStatusFn={normalizeStatus}
            statusButtonConfig={statusButtonConfig}
            setDesktopStatusFilter={setDesktopStatusFilter}
            isAdmin={isAdmin}
            openAddJob={openAddJob}
            refreshAll={refreshAll}
            sessionUser={sessionUser}
            logout={logout}
            query={query}
            setQuery={setQuery}
            profile={profile}
            showAssignedJobsOnly={showAssignedJobsOnly}
            toggleAssignedJobsOnly={() => setShowAssignedJobsOnly((prev) => !prev)}
            isMobile={isMobile}
            visibleJobs={visibleJobs}
            pagedVisibleJobs={pagedVisibleJobs}
            jobsPageSize={JOBS_PAGE_SIZE}
            jobsCurrentPage={currentJobsPage}
            jobsTotalPages={jobsTotalPages}
            setJobsPage={setJobsPage}
            selectedJob={selectedJob}
            setSelectedJob={setSelectedJob}
            formatDate={formatDate}
            toggleSort={toggleSort}
            getSortLabel={getSortLabel}
            profiles={profiles}
            pushControl={null}
          />
        ) : activeModule === "center360" ? (
          <Suspense fallback={adminModuleFallback}>
            <Centrum360Panel
              jobs={jobs}
              contractors={contractorsCatalog}
              profiles={profiles}
              profile={profile}
              smsDueTodayCount={smsDueTodayCount}
              metrics={dashboardMetrics}
              onNavigate={handleDesktopNavigation}
              supabase={supabase}
            />
          </Suspense>
        ) : (
          <Suspense fallback={adminModuleFallback}>
            {activeModule === "contractors" ? (
              <ContractorsPanel key={sessionUser?.id || "signed-out"} userId={sessionUser?.id || ""}
                supabase={supabase}
                isAdmin={isAdmin}
                refreshAll={refreshAll}
                jobs={jobs}
                requestedContractorId={requestedContractorId}
                initialContractors={globalSearchContractors}
                onContractorsLoaded={applyContractorsCatalogSnapshot}
              />
            ) : activeModule === "devices" ? (
              <DevicesAndServicesPanel key={sessionUser?.id || "signed-out"} userId={sessionUser?.id || ""}
                supabase={supabase}
                jobs={jobs}
                contractors={contractorsCatalog}
                isAdmin={isAdmin}
                refreshAll={refreshAll}
                requestedDeviceId={requestedDeviceId}
                section={desktopNavKey}
                onSectionChange={(section) => handleDesktopNavigation("devices", section)}
                openServiceRequest={serviceOpenRequest}
                onRequestPlanned={async (requestId) => {
                  await setServiceRequestStatus({ supabase, id: requestId, status: "zalatwione" });
                  void refreshCommunicationCounts();
                }}
              />
            ) : activeModule === "calendar" ? (
              <CalendarPanel
                jobs={jobs}
                focusedDateKey={calendarFocusDateKey}
                onOpenJob={handleOpenJobFromCalendar}
              />
            ) : activeModule === "leaktests" ? (
              <LeakTestsPanel supabase={supabase} />
            ) : activeModule === "quotes" ? (
              <QuotesPanel supabase={supabase} />
            ) : activeModule === "worktime" ? (
              <WorkTimePanel supabase={supabase} onLogout={logout} />
            ) : activeModule === "verification" ? (
              <JobVerificationPanel supabase={supabase} jobs={jobs} onOpenJob={handleOpenJobFromSms} onBack={() => handleDesktopNavigation("center360", "center360")} />
            ) : activeModule === "requests" ? (
              <ServiceRequestsPanel
                supabase={supabase}
                onOpenContractor={(contractorId) => handleOpenContractorFromSms({ contractor_id: contractorId })}
                onChanged={refreshCommunicationCounts}
                onPlanVisit={(row) => {
                  setServiceOpenRequest({
                    nonce: Date.now(),
                    id: row.contractor_id,
                    name: row.contractor_name || "Klient",
                    phone: row.contractor_phone || "",
                    city: row.contractor_city || "",
                    street: row.contractor_street || "",
                    plan: { deviceIds: [row.device_id], notes: row.notes || "", requestId: row.id },
                  });
                  handleDesktopNavigation("devices", "devices");
                }}
              />
            ) : activeModule === "diagnostics" ? (
              <DiagnosticsPanel
                profile={profile}
                selectedJobId={selectedJob?.id || ''}
                onJobsChanged={() => refreshAll(sessionUser, { silent: true, preserveJobDetails: true })}
              />
            ) : activeModule === "fuel" ? (
              <FuelPanel key={sessionUser?.id || "signed-out"} userId={sessionUser?.id || ""}
                supabase={supabase}
                isAdmin={isAdmin}
                showVehicleOverview={!isMobile}
                logDiagnostic={logDiagnostic}
              />
            ) : (
              <SmsPanel
                supabase={supabase}
                jobs={jobs}
                isAdmin={isAdmin}
                isMobile={isMobile}
                refreshAll={refreshAll}
                onOpenJob={handleOpenJobFromSms}
                onOpenContractor={handleOpenContractorFromSms}
                requestedSection={desktopNavKey}
              />
            )}
          </Suspense>
        )}
        smsDueTodayCount={smsDueTodayCount}
        detailsPanel={activeModule === "jobs" && selectedJob ? (
          <Suspense fallback={jobDetailsFallback}>
            <JobDetailsPanel
              selectedJob={selectedJob}
              isAdmin={isAdmin}
              busy={busy}
              profiles={profiles}
              formatDate={formatDate}
              openEditJob={openEditJob}
              openSerialNumbersJob={openSerialNumbersJob}
              deleteJob={deleteJob}
              deleteDeviceFromJob={deleteDeviceFromJob}
              deleteIndoorUnitFromJob={deleteIndoorUnitFromJob}
              setSelectedJob={setSelectedJob}
              setSelectedJobByUpdater={setSelectedJob}
              setJobs={setJobs}
              saveAdminNote={saveAdminNote}
              requestClearAdminNote={requestClearAdminNote}
              openPreview={openPreview}
              deletePhoto={deletePhoto}
              deletingPhotoId={deletingPhotoId}
              handlePhotoUpload={handlePhotoUpload}
              toggleViewer={toggleViewer}
              commentDrafts={commentDrafts}
              setCommentDrafts={setCommentDrafts}
              addComment={addComment}
              removeComment={removeComment}
              requestRemoveComment={requestRemoveComment}
              updateStatus={updateStatus}
              protocolEmailVersion={protocolEmailVersion}
              supabase={supabase}
              showReturnToCalendar={Boolean(calendarReturnContext?.jobId && selectedJob?.id && String(calendarReturnContext.jobId) === String(selectedJob.id))}
              calendarReturnDateKey={calendarReturnContext?.dateKey || ''}
              onReturnToCalendar={handleReturnToCalendarFromJobDetails}
              refreshAll={refreshAll}
              detailsLoading={detailsLoadingJobId === String(selectedJob?.id || '')}
              onRetryDetails={() => reloadJobDetails(selectedJob.id, { force: true })}
            />
          </Suspense>
        ) : null}
      />

      <PreviewModal previewImage={previewImage} setPreviewImage={setPreviewImage} previewNext={previewNext} previewPrev={previewPrev}
        onDraw={canDrawOnPreview ? () => { setDrawTarget({ jobId: selectedJob.id, storagePath: previewStoragePath }); setPreviewImage(null); } : null} />
      {drawTarget ? (
        <Suspense fallback={null}>
          <PhotoDrawEditor
            key={drawTarget.storagePath}
            supabase={supabase}
            storagePath={drawTarget.storagePath}
            onSave={(file) => handlePhotoUpload(drawTarget.jobId, { target: { files: [file], value: "" } })}
            onClose={() => setDrawTarget(null)}
          />
        </Suspense>
      ) : null}
      {profile && protocolEmailQueue.current ? (
        <ProtocolEmailWindow
          key={protocolEmailQueue.current.jobId}
          supabase={supabase}
          jobId={protocolEmailQueue.current.jobId}
          resumed={protocolEmailQueue.current.resumed}
          onSettled={protocolEmailQueue.settle}
          onSent={() => setProtocolEmailVersion((value) => value + 1)}
          onClose={() => protocolEmailQueue.finish(protocolEmailQueue.current.jobId)}
        />
      ) : null}
      <ConfirmActionModal {...confirmModalProps} />
      <Suspense fallback={showModal ? jobFormModalFallback : null}>
        <JobFormModal
          showModal={showModal}
          closeJobModal={() => closeJobModal({ busy })}
          editingJobId={editingJobId}
          serialOnlyMode={serialOnlyMode}
          jobForm={jobForm}
          jobFormDirty={jobFormDirty}
          setJobForm={setJobForm}
          profiles={profiles}
          contractors={contractorsCatalog}
          supabase={supabase}
          addJob={addJob}
          saveEditedJob={saveEditedJob}
          busy={busy}
        />
      </Suspense>
    </>
  );
}

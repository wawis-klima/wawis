import { useRef, useState } from "react";
import { assignPendingJobQrStickers, describeQrRealignment, describeQrStickerRequired, loadJobQrStickers, missingJobQrStickers, preserveQrStickersAroundDeviceRemoval } from "../../modules/qr-stickers.js";
import {
  ADMIN_NOTE_DELETE_ERROR_MESSAGE,
  COMMENT_DELETE_ERROR_MESSAGE,
  EDIT_SAVE_ERROR_MESSAGE,
  JOB_DELETE_ERROR_MESSAGE,
  SAVE_ERROR_MESSAGE,
  WORKER_COMPLETED_JOB_LOCK_MESSAGE,
  WORKER_FINISH_STATUS_MESSAGE,
} from "../utils/jobMessages.js";
import { canChangeJobStatus, canDeleteJob, canManageAdminNote } from "../utils/jobPermissions.js";
import {
  addJobRecord,
  buildEditJobForm,
  confirmDeleteJobRecord,
  saveEditedJobRecord,
  saveJobDeviceSerialsRecord,
  saveJobAdminNote,
  updateJobStatus,
  loadJobNameplatePhotosData,
} from "../modules/jobs.js";
import { addJobComment, deleteJobComment, withTimeout } from "../modules/jobs-comments.js";
import { getLegacyInstallerSuggestionIds, normalizeInstallerIds, toggleJobViewer } from "../modules/jobs-assignment.js";
import { deleteJobPhoto, getNameplatePhotoMetadata, getSignedPhotoUrl, isLocalQueuedPhoto, PHOTO_OFFLINE_BLOCKED_MESSAGE, PHOTO_OFFLINE_DISABLED_CODE, prepareJobDocumentationPhotoIdentities, retryQueuedJobPhoto, serverPhotoMatchesDocumentationIdentity, uploadJobDocumentationPhotos, uploadJobPhotos } from "../modules/photos.js";
import { normalizeDatabaseErrorMessage } from "../modules/database-errors.js";
import { loadJobProtocolRecord } from "../modules/job-protocol-storage.js";
import { formatMissingNameplateMessage, getJobNameplateCompletion } from "../modules/nameplate-requirements.js";
import { logDiagnostic } from "../modules/diagnostics.js";
import { verifyNameplatesWithRecovery } from "../modules/nameplate-save-recovery.js";
import { getJobDeviceRows, serializeJobDevicesToFields } from "../modules/job-devices.js";
import { describeDuplicateDeviceSerials, findDuplicateDeviceSerials } from "../modules/device-serial-duplicates.js";
import { validateJobDevicesForCompletion } from "../../modules/job-device-completion-validation.js";
import { createOfflineUuid, listOfflineJobOperations, queueOfflineJobOperation } from "../modules/job-offline-store.js";
import { buildDeviceFieldsChange, buildOfflineContactChange } from "../modules/jobs-form.js";
import { queueQrStickerOffline } from "../modules/qr-offline.js";
import { describePhotoQueueFailure } from "../modules/photo-offline-queue.js";
import { clearDeviceFormDraft, saveDeviceFormDraft, takeDeviceFormDraft } from "../modules/device-form-drafts.js";
import { isTransientSupabaseError } from "../modules/supabase-errors.js";
import { deleteJobDeviceRecord, deleteJobIndoorUnitRecord } from "../modules/job-device-delete.js";


const NAMEPLATE_SAVE_TIMEOUT_MS = 15000;
const NAMEPLATE_VERIFY_TIMEOUT_MS = 8000;

function buildPendingNameplatePreviewPhotos(documents = []) {
  return (documents || []).filter((document) => document?.file).map((document, index) => ({
    id: `pending-new-job-${index}`,
    photo_kind: 'nameplate',
    device_index: Number(document.deviceIndex || 0) + 1,
    unit_ref: String(document.unitRef || '').toLowerCase(),
    upload_status: 'local',
    local_preview_url: 'pending://nameplate',
  }));
}

function getNewJobLocalNameplateCompletion(form = {}) {
  return getJobNameplateCompletion({
    ...form,
    photos: buildPendingNameplatePreviewPhotos(form.pending_nameplate_photos || []),
  }, { allowLocal: true });
}


function isBrowserOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function settleWithin(promise, timeoutMs, label) {
  let timeoutId;
  const timeoutPromise = new Promise((resolve) => {
    timeoutId = setTimeout(() => resolve({ timedOut: true, label }), timeoutMs);
  });
  return Promise.race([
    Promise.resolve(promise).then((value) => ({ timedOut: false, value })),
    timeoutPromise,
  ]).finally(() => clearTimeout(timeoutId));
}

function getPendingNameplateKeys(documents = []) {
  return new Set((documents || []).filter((item) => item?.file).map((item) => (
    `${Number(item.deviceIndex || 0) + 1}:${String(item.unitRef || '').toLowerCase()}`
  )));
}

function serverHasPendingNameplates(photos = [], documents = []) {
  const pendingDocuments = (documents || []).filter((item) => item?.file);
  if (!pendingDocuments.length) return true;

  return pendingDocuments.every((document) => {
    // Sama zgodność device/unit nie wystarcza: przy wymianie tabliczki stary plik
    // tej samej JW/JZ nie może potwierdzić nowego uploadu. Sprawdzamy dokładnie
    // deterministyczną ścieżkę wyliczoną z istniejącego upload identity.
    const serverPhoto = (photos || []).find((photo) => serverPhotoMatchesDocumentationIdentity(photo, document));
    if (!serverPhoto) return false;
    if (!document.verified && String(document.ocrStatus || '').toLowerCase() !== 'approved') return true;
    return String(serverPhoto.ocr_status || '').toLowerCase() === 'approved'
      && Boolean(serverPhoto.ocr_checked_at);
  });
}

export function useSelectedJobActions({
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
  createNotification,
  sendAssignmentPush,
  sendCompletionPush,
  onJobCompleted,
  openConfirmDialog,
  runConfirmAction,
  previewImage,
  setPreviewImage,
  jobFormRef,
  jobFormBaseJobRef,
  setJobForm,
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
  onPhotoSyncStart,
  onPhotoSyncSuccess,
  onPhotoSyncError,
  performOfflineJobSync,
}) {
  const [deletingPhotoId, setDeletingPhotoId] = useState(null);
  const photoDetailsSyncTimersRef = useRef(new Map());
  const photoSessionIdentityRef = useRef('');
  photoSessionIdentityRef.current = `${String(sessionUser?.id || '')}:${String(profile?.id || '')}`;

  function capturePhotoSessionGuard() {
    const identity = photoSessionIdentityRef.current;
    return () => Boolean(identity) && photoSessionIdentityRef.current === identity;
  }

  function applyOptimisticJobPatch(jobId, patch) {
    const applyPatch = (job) => (String(job?.id) === String(jobId) ? { ...job, ...patch } : job);
    setJobs((prev) => prev.map(applyPatch));
    setSelectedJob((prev) => (prev && String(prev.id) === String(jobId) ? applyPatch(prev) : prev));
  }

  // 13.66: zapis urządzeń i tabliczek bez internetu został wyłączony (decyzja właściciela 25.10.2026).

  async function queueCommentOffline({ jobId, type, text, commentId, reason = 'offline' }) {
    await queueOfflineJobOperation({
      id: `comment-${commentId}`,
      user_id: profile.id,
      job_id: jobId,
      type: 'comment',
      payload: { comment_id: commentId, type, text: text.trim() },
    });
    const localComment = {
      id: commentId,
      job_id: jobId,
      author_id: profile.id,
      author_name: profile.full_name || profile.email || 'Pracownik',
      type,
      text: text.trim(),
      created_at: new Date().toISOString(),
      offline_pending: true,
    };
    const addLocalComment = (job) => {
      if (String(job?.id) !== String(jobId)) return job;
      const comments = Array.isArray(job.comments) ? job.comments : [];
      return { ...job, comments: [...comments.filter((comment) => String(comment.id) !== String(commentId)), localComment], detailsLoaded: true, offline_pending: true };
    };
    setJobs((prev) => prev.map(addLocalComment));
    setSelectedJob((prev) => (prev && String(prev.id) === String(jobId) ? addLocalComment(prev) : prev));
    setCommentDrafts((prev) => ({ ...prev, [jobId]: '' }));
    logDiagnostic('offline.comment.queued', { jobId, commentId, reason });
  }

  async function queueStatusOffline({ job, status, reason = 'offline', message = '' }) {
    await queueOfflineJobOperation({
      user_id: profile.id,
      job_id: job.id,
      type: 'status',
      base: { status: normalizeStatus(job.status) },
      payload: { status },
    });
    applyOptimisticJobPatch(job.id, { status, offline_pending: true, offline_previous_status: normalizeStatus(job.status) });
    logDiagnostic('offline.status.queued', { jobId: job.id, status, reason });
    alert(message || 'Zakończenie zapisano na telefonie. Zostanie wysłane automatycznie po synchronizacji tabliczek.');
  }

  function refreshAfterNameplateSave(jobId, source) {
    logDiagnostic('nameplate.save.refresh.started', { jobId, source });
    const targetedRefresh = Promise.all([
      reloadJobSummary?.(jobId),
      reloadJobDetails?.(jobId, { force: true, background: true }),
    ]);
    void settleWithin(targetedRefresh, NAMEPLATE_SAVE_TIMEOUT_MS, 'refresh')
      .then((result) => {
        if (result.timedOut) {
          logDiagnostic('nameplate.save.refresh.timeout', { jobId, source, timeoutMs: NAMEPLATE_SAVE_TIMEOUT_MS });
          return;
        }
        logDiagnostic('nameplate.save.refresh.completed', { jobId, source });
      })
      .catch((error) => logDiagnostic('nameplate.save.refresh.failed', { jobId, source, error }));
  }

  async function verifyPendingNameplatesOnServer(jobId, documents, source) {
    logDiagnostic('nameplate.save.verify.started', { jobId, source, pendingCount: getPendingNameplateKeys(documents).size });
    try {
      const result = await settleWithin(loadJobNameplatePhotosData({ supabase, jobId }), NAMEPLATE_VERIFY_TIMEOUT_MS, 'verify');
      if (result.timedOut) {
        logDiagnostic('nameplate.save.verify.timeout', { jobId, source, timeoutMs: NAMEPLATE_VERIFY_TIMEOUT_MS });
        return false;
      }
      const confirmed = serverHasPendingNameplates(result.value?.photos || [], documents);
      logDiagnostic('nameplate.save.verify.completed', { jobId, source, confirmed });
      return confirmed;
    } catch (error) {
      logDiagnostic('nameplate.save.verify.failed', { jobId, source, error });
      return false;
    }
  }

  async function verifyPendingNameplatesWithRecovery(jobId, documents, source, {
    retryMissingUploads = false,
    uploadedPhotos = [],
  } = {}) {
    const uploadedPaths = new Set((uploadedPhotos || []).map((photo) => String(photo?.storage_path || '')));
    const result = await verifyNameplatesWithRecovery({
      verify: (attempt) => verifyPendingNameplatesOnServer(jobId, documents, attempt === 1 ? source : `${source}-retry-${attempt}`),
      online: () => !isBrowserOffline(),
      retryUpload: !retryMissingUploads ? null : () => {
        let retryCount = 0;
        for (const document of documents || []) {
          const identity = document?.uploadIdentity;
          if (!document?.file || !identity?.localId || !identity?.plannedStoragePath) continue;
          // Nie ponawiamy zdjęć, które na pewno zapisano w bieżącym uploadzie.
          if (uploadedPaths.has(String(identity.plannedStoragePath))) continue;
          const approved = Boolean(document.verified || String(document.ocrStatus || '').toLowerCase() === 'approved');
          const started = retryQueuedJobPhoto({
            supabase, profile, setJobs, setSelectedJob, supabaseUrl,
            photo: {
              id: identity.localId,
              job_id: jobId,
              upload_key: identity.uploadKey,
              planned_storage_path: identity.plannedStoragePath,
              file_fingerprint: identity.fileFingerprint,
              unit_key: identity.unitKey,
              uploaded_by: profile?.id,
              photo_kind: 'nameplate',
              device_index: Number(document.deviceIndex || 0) + 1,
              unit_ref: String(document.unitRef || '').toLowerCase(),
              ocr_status: approved ? 'approved' : null,
              ocr_checked_at: document.ocrCheckedAt || (approved ? new Date().toISOString() : null),
              __localFile: document.file,
              upload_status: 'error',
            },
            onPhotoUploaded: (photo) => {
              onPhotoSyncSuccess?.();
              schedulePhotoDetailsSync(photo?.job_id || jobId);
            },
            onPhotoUploadError: onPhotoSyncError,
          });
          if (started) retryCount += 1;
        }
        logDiagnostic('nameplate.save.recovery.retry-upload', { jobId, source, retryCount });
      },
    });
    logDiagnostic('nameplate.save.recovery.finished', { jobId, source, attempts: result.attempts, confirmed: result.confirmed, reason: result.reason });
    return result.confirmed;
  }

  async function addJob(formOverride) {
    if (!supabase || !profile) return;
    if (isBrowserOffline()) {
      alert('Dodanie nowego klienta wymaga internetu. Wróć do formularza po odzyskaniu połączenia.');
      return;
    }
    const form = formOverride || jobFormRef.current;
    const workerWantsImmediateCompletion = !isAdmin && normalizeStatus(form.status) === 'Zakończone';
    if (workerWantsImmediateCompletion) {
      const localCompletion = getNewJobLocalNameplateCompletion(form);
      if (!localCompletion.isComplete) {
        alert(`Nie można zakończyć montażu od razu. Dodaj wymagane zdjęcia tabliczek znamionowych: ${formatMissingNameplateMessage(localCompletion)}.`);
        return;
      }
    }
    // 14.25: na iPhonie montaż kończy się dopiero z naklejką QR na każdym urządzeniu — także u administratora.
    // Nowy montaż nie ma jeszcze zapisanych urządzeń, więc naklejek nie da się przypisać przed zapisem.
    if (isAdmin && normalizeStatus(form.status) === 'Zakończone') {
      alert('Na iPhonie montaż kończy się po przypisaniu naklejek QR. Zapisz go jako „W trakcie”, przypisz naklejki przy urządzeniach i zakończ z karty montażu (bez naklejek — tylko na komputerze).');
      return;
    }
    setBusy(true);

    try {
      const createdJob = await addJobRecord({
        supabase,
        profile,
        form,
        contractors: contractorsCatalog,
        isAdmin,
        normalizeStatus,
        createNotification,
        sendAssignmentPushFn: sendAssignmentPush,
      });

      const postCreateWarnings = [...new Set((createdJob?.post_create_warnings || [])
        .map((warning) => String(warning?.message || '').trim())
        .filter(Boolean))];
      if (postCreateWarnings.length) {
        logDiagnostic('new-job.post-create.warning', {
          jobId: createdJob?.id,
          phases: (createdJob?.post_create_warnings || []).map((warning) => warning?.phase).filter(Boolean),
        });
      }

      // Komentarz administratora zapisuje addJobRecord w jobs.admin_note;
      // do sekcji zwykłych komentarzy dodajemy wyłącznie wpis pracownika.
      if (!isAdmin && String(form.worker_comment || '').trim() && createdJob?.id) {
        try {
          await addJobComment({
            supabase,
            profile,
            jobs: [...jobs, {
              id: createdJob.id,
              title: String(form.client || '').trim(),
              client: String(form.client || '').trim(),
              viewers: [{ user_id: profile.id }],
            }],
            profiles,
            jobId: createdJob.id,
            type: 'Komentarz',
            text: String(form.worker_comment || '').trim(),
            createNotification,
          });
        } catch (commentError) {
          logDiagnostic('new-job.comment.failed', { jobId: createdJob.id, error: commentError });
          window.alert('Montaż został zapisany, ale komentarza nie udało się dodać. Możesz dopisać go po otwarciu montażu.');
        }
      }

      const documentationResult = await uploadJobDocumentationPhotos({
        supabase,
        profile,
        isSessionCurrent: capturePhotoSessionGuard(),
        jobId: createdJob?.id,
        documents: form.pending_nameplate_photos || [],
        setJobs,
        setSelectedJob,
        supabaseUrl,
        onPhotoUploaded: (uploadedPhoto) => {
          onPhotoSyncSuccess?.();
          schedulePhotoDetailsSync(uploadedPhoto?.job_id || createdJob?.id);
          if (workerWantsImmediateCompletion && typeof window !== 'undefined') {
            window.setTimeout(() => { void performOfflineJobSync?.(); }, 700);
          }
        },
        onPhotoUploadError: onPhotoSyncError,
        background: true,
      });

      let immediateCompletionQueued = false;
      if (workerWantsImmediateCompletion && createdJob?.id && !documentationResult.failedCount) {
        await queueOfflineJobOperation({
          user_id: profile.id,
          job_id: createdJob.id,
          type: 'status',
          base: { status: 'W trakcie' },
          payload: { status: 'Zakończone' },
        });
        immediateCompletionQueued = true;
        logDiagnostic('worker.new-job.immediate-completion.queued', { jobId: createdJob.id, queuedPhotos: documentationResult.queuedCount });
        if (typeof window !== 'undefined') {
          window.setTimeout(() => { void performOfflineJobSync?.(); }, 900);
        }
      }

      resetJobModalState();
      logDiagnostic('nameplate.save.modal.closed', { jobId: createdJob?.id, source: 'new-job', uploadedCount: documentationResult.uploadedCount, queuedCount: documentationResult.queuedCount });
      refreshAfterNameplateSave(createdJob?.id, 'new-job');
      let outcomeMessage = '';
      if (documentationResult.failedCount) {
        const persistHint = documentationResult.persistErrorMessage ? ` ${documentationResult.persistErrorMessage}` : '';
        outcomeMessage = workerWantsImmediateCompletion
          ? `Montaż został zapisany jako W trakcie, ale ${documentationResult.failedCount} zdjęć nie udało się wysłać. Dodaj je ponownie z karty montażu, a potem zakończ zlecenie.${persistHint}`
          : `Montaż został zapisany, ale ${documentationResult.failedCount} zdjęć nie udało się wysłać. Dodaj je ponownie z karty montażu.${persistHint}`;
      } else if (immediateCompletionQueued) {
        outcomeMessage = 'Montaż został zapisany. Zakończy się automatycznie po wysłaniu i potwierdzeniu wszystkich tabliczek znamionowych.';
      } else if (documentationResult.backgroundCount) {
        outcomeMessage = `Montaż został zapisany. ${documentationResult.backgroundCount} ${documentationResult.backgroundCount === 1 ? 'zdjęcie wysyła się' : 'zdjęcia wysyłają się'} w tle.`;
      } else if (documentationResult.queuedCount) {
        outcomeMessage = `${documentationResult.queuedCount} ${documentationResult.queuedCount === 1 ? 'zdjęcie zapisano' : 'zdjęcia zapisano'} na telefonie. Aplikacja wyśle je automatycznie po odzyskaniu internetu.`;
      }
      if (postCreateWarnings.length) {
        const warningText = postCreateWarnings.join(' ');
        outcomeMessage = outcomeMessage
          ? `${outcomeMessage} ${warningText}`
          : `Montaż został zapisany. ${warningText}`;
      }
      if (outcomeMessage) alert(outcomeMessage);
    } catch (error) {
      alert(normalizeDatabaseErrorMessage(error, SAVE_ERROR_MESSAGE));
    } finally {
      setBusy(false);
    }
  }

  function openEditJob(job) {
    if (!job) return;
    if (!canEditResolvedJob(job)) {
      alert(WORKER_COMPLETED_JOB_LOCK_MESSAGE);
      return;
    }
    const linkedContractor = (contractorsCatalog || []).find((item) => String(item?.id || '') === String(job.contractor_id || '')) || null;
    const nextForm = {
      ...buildEditJobForm({ job, profiles, normalizeStatus }),
      nip: linkedContractor?.nip || '',
    };
    openEditJobForm({ jobId: job.id, form: nextForm, baseJob: job, serialOnly: false });
  }

  // 13.68: przywrócony szkic (urządzenia i zdjęcia wpisane bez internetu) + aktualne tabliczki z serwera.
  // 13.71: szkic z pamięci telefonu (aplikacja była zamknięta) zawiera tylko tekst urządzeń — reszta formularza
  // pochodzi z serwera, a zdjęcia tabliczek trzeba dodać ponownie.
  function withRestoredDraft(draft, freshForm) {
    const savedAt = new Date(draft.savedAt);
    const time = Number.isNaN(savedAt.getTime()) ? '' : savedAt.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
    const base = draft.fromStorage
      ? { ...freshForm, ...draft.form, pending_nameplate_photos: [] }
      : { ...draft.form };
    return {
      ...base,
      existing_nameplate_photos: freshForm?.existing_nameplate_photos || draft.form?.existing_nameplate_photos || [],
      restored_draft_notice: draft.fromStorage
        ? `Przywrócono niezapisane numery urządzeń${time ? ` z ${time}` : ''}. Aplikacja była zamknięta, więc zdjęcia tabliczek trzeba dodać ponownie. Sprawdź dane i naciśnij „Zapisz urządzenia i tabliczki”.`
        : `Przywrócono niezapisane dane urządzeń${time ? ` z ${time}` : ''}. Sprawdź je i naciśnij „Zapisz urządzenia i tabliczki”.`,
    };
  }

  function isDraftSameAsServer(draft, freshForm) {
    if ((draft?.form?.pending_nameplate_photos || []).length) return false;
    const a = serializeJobDevicesToFields(draft?.form || {});
    const b = serializeJobDevicesToFields(freshForm || {});
    return a.device_model === b.device_model && a.device_serial_number === b.device_serial_number;
  }

  // 13.72: autoSave=true (pasek „Zapisz teraz”) — po otwarciu przywróconego szkicu od razu uruchamiamy zwykły zapis.
  async function openSerialNumbersJob(job, { autoSave = false } = {}) {
    if (!job) return;
    if (!canEditResolvedJob(job)) {
      alert(WORKER_COMPLETED_JOB_LOCK_MESSAGE);
      return;
    }
    const linkedContractor = (contractorsCatalog || []).find((item) => String(item?.id || '') === String(job.contractor_id || '')) || null;

    if (isBrowserOffline()) {
      // Nie udajemy, że brak zdjęć w cache oznacza brak tabliczek na serwerze.
      const offlineForm = { ...buildEditJobForm({ job, profiles, normalizeStatus }), nip: linkedContractor?.nip || '' };
      const offlineDraft = takeDeviceFormDraft(job.id);
      openEditJobForm(offlineDraft
        ? { jobId: job.id, form: withRestoredDraft(offlineDraft, offlineForm), initialForm: offlineForm, baseJob: job, serialOnly: true }
        : { jobId: job.id, form: offlineForm, baseJob: job, serialOnly: true });
      return;
    }

    setBusy(true);
    try {
      // Każde otwarcie kreatora zaczyna się od aktualnego stanu serwera;
      // inaczej poprzedni udany zapis sam wywołuje JOB_EDIT_CONFLICT.
      const currentRead = await settleWithin(Promise.all([
        supabase.from('jobs')
          .select('id,status,device_model,device_serial_number')
          .eq('id', job.id)
          .single(),
        loadJobNameplatePhotosData({ supabase, jobId: job.id }),
      ]), NAMEPLATE_VERIFY_TIMEOUT_MS, 'nameplate-open');
      if (currentRead.timedOut) throw new Error('Odczyt urządzeń z serwera trwa zbyt długo. Spróbuj ponownie za chwilę.');
      const [jobResponse, photoResult] = currentRead.value;
      if (jobResponse.error || !jobResponse.data) throw jobResponse.error || new Error('Nie udało się pobrać aktualnego montażu.');

      const currentJob = { ...job, ...jobResponse.data, photos: photoResult.photos || [] };
      if (!canEditResolvedJob(currentJob)) {
        alert(WORKER_COMPLETED_JOB_LOCK_MESSAGE);
        return;
      }

      const photoUrls = await settleWithin(Promise.all((photoResult.photos || []).map(async (photo) => {
        if (String(photo.photo_kind || '').toLowerCase() !== 'nameplate' || !photo.storage_path) return photo;
        try {
          const url = await getSignedPhotoUrl({
            storagePath: photo.storage_path,
            supabase,
            transform: { width: 400, quality: 72, resize: 'contain' },
          });
          return { ...photo, thumbnail_image_url: url || '' };
        } catch {
          return photo; // storage_path wciąż poprawnie oznacza zapisane zdjęcie.
        }
      })), 4000, 'nameplate-preview');
      const readyJob = photoUrls.timedOut
        ? currentJob
        : { ...currentJob, photos: photoUrls.value };
      const nextForm = {
        ...buildEditJobForm({ job: readyJob, profiles, normalizeStatus }),
        nip: linkedContractor?.nip || '',
      };
      let draft = takeDeviceFormDraft(job.id);
      if (draft && isDraftSameAsServer(draft, nextForm)) {
        clearDeviceFormDraft(job.id); // szkic nie wnosi zmian (np. zapisany już z innego miejsca)
        draft = null;
      }
      openEditJobForm(draft
        ? { jobId: job.id, form: { ...withRestoredDraft(draft, nextForm), auto_save_draft: Boolean(autoSave) }, initialForm: nextForm, baseJob: currentJob, serialOnly: true }
        : { jobId: job.id, form: nextForm, baseJob: currentJob, serialOnly: true });
      if (draft) logDiagnostic('device.draft.restored', { jobId: job.id, pendingCount: (draft.form?.pending_nameplate_photos || []).length });
    } catch (error) {
      logDiagnostic('nameplate.open.refresh.failed', { jobId: job.id, error });
      alert('Nie udało się potwierdzić aktualnych urządzeń i tabliczek na serwerze. Nie zapisuj ich ponownie na ślepo. ' + String(error?.message || 'Spróbuj ponownie za chwilę.'));
    } finally {
      setBusy(false);
    }
  }

  // 14.96 (decyzja właściciela 24.11.2026): dane kontaktowe klienta (nazwa, telefon, e-mail, adres)
  // można zapisać bez internetu albo przy słabym zasięgu — trafiają do kolejki offline (jak status i komentarze)
  // i wysyłają się same. Zwraca true, gdy formularz został obsłużony (zapisany w kolejce albo pokazano błąd).
  function describeOfflineContactChange(form) {
    const baseJob = jobFormBaseJobRef?.current || getResolvedJob(editingJobId);
    if (!baseJob || !profile?.id) return null;
    const linkedContractor = (contractorsCatalog || []).find((item) => String(item?.id || '') === String(baseJob.contractor_id || '')) || null;
    return buildOfflineContactChange({ form, baseJob, isAdmin, normalizeStatus, baseNip: linkedContractor?.nip || '' });
  }

  async function queueContactChangeOffline(form, change, reason) {
    const jobId = editingJobId;
    if (!form.client?.trim()) { alert('Podaj klienta.'); return true; }
    if (!form.city?.trim()) { alert('Podaj miejscowość.'); return true; }
    if (!form.street?.trim()) { alert('Podaj ulicę.'); return true; }
    let queued = null;
    try {
      queued = await queueOfflineJobOperation({
        user_id: profile.id,
        job_id: jobId,
        type: 'contact',
        payload: { fields: change.fields, expected: change.expected },
      });
      // „Zapisano na telefonie” dopiero po potwierdzonym odczycie wpisu z pamięci telefonu.
      const stored = (await listOfflineJobOperations(profile.id)).some((item) => String(item.id) === String(queued?.id));
      if (!stored) throw new Error('Wpis nie został odnaleziony w pamięci telefonu.');
    } catch (error) {
      logDiagnostic('offline.contact.queue-failed', { jobId, reason, error });
      alert('Nie udało się zapisać danych na telefonie. Formularz pozostaje otwarty — spróbuj ponownie, gdy złapiesz zasięg.');
      return true;
    }
    applyOptimisticJobPatch(jobId, { ...change.fields, offline_pending: true });
    logDiagnostic('offline.contact.queued', { jobId, reason, fields: Object.keys(change.fields) });
    resetJobModalState();
    alert(reason === 'offline'
      ? 'Brak internetu — zmiany zapisano na telefonie. Wyślą się automatycznie, gdy wróci internet.'
      : 'Słaby internet — zmiany zapisano na telefonie. Wyślą się automatycznie, gdy połączenie się poprawi.');
    if (reason !== 'offline' && typeof window !== 'undefined') {
      window.setTimeout(() => { void performOfflineJobSync?.(); }, 1500);
    }
    return true;
  }

  // 14.97 (decyzja właściciela 24.11.2026): modele i numery seryjne (sam tekst) bez internetu albo przy słabym
  // zasięgu trafiają do kolejki i wysyłają się same. Zdjęcia tabliczek i naklejki QR nadal tylko z internetem.
  function describeOfflineDeviceChange(form) {
    const baseJob = jobFormBaseJobRef?.current || getResolvedJob(editingJobId);
    if (!baseJob || !profile?.id) return null;
    const pendingPhotos = getPendingNameplateKeys(form.pending_nameplate_photos || []).size;
    const pendingQr = form.pending_qr_stickers ? Object.keys(form.pending_qr_stickers).length : 0;
    const change = buildDeviceFieldsChange({ form, baseJob });
    // 14.99: naklejki QR zeskanowane w kreatorze też idą do kolejki (bez nowych zdjęć tabliczek).
    return { ...change, baseJob, pendingQr, textOnly: (change.changed || pendingQr > 0) && !pendingPhotos };
  }

  async function queueDeviceTextOffline(form, change, reason) {
    const jobId = editingJobId;
    const duplicateSerials = findDuplicateDeviceSerials(form);
    if (duplicateSerials.length) {
      alert(describeDuplicateDeviceSerials(duplicateSerials));
      return true;
    }
    const deviceFields = serializeJobDevicesToFields(form);
    const desired = {
      device_model: String(deviceFields.device_model || '').trim() || null,
      device_serial_number: String(deviceFields.device_serial_number || '').trim() || null,
    };
    let queued = null;
    const pendingQrEntries = Object.entries(form.pending_qr_stickers || {})
      .map(([index, code]) => [Number(index) + 1, String(code || '')])
      .filter(([index, code]) => Number.isInteger(index) && index >= 1 && code);
    try {
      if (!change.changed) {
        // Same naklejki QR (dane urządzeń bez zmian).
        for (const [deviceIndex, code] of pendingQrEntries) {
          await queueQrStickerOffline({ userId: profile.id, jobId, deviceIndex, code });
        }
        queued = null;
      } else {
      queued = await queueOfflineJobOperation({
        user_id: profile.id,
        job_id: jobId,
        type: 'device',
        base: {
          device_model: change.baseJob?.device_model ?? null,
          device_serial_number: change.baseJob?.device_serial_number ?? null,
        },
        payload: { device_fields: desired },
      });
      // „Zapisano na telefonie” dopiero po potwierdzonym odczycie wpisu z pamięci telefonu.
      const stored = (await listOfflineJobOperations(profile.id)).some((item) => String(item.id) === String(queued?.id));
      if (!stored) throw new Error('Wpis nie został odnaleziony w pamięci telefonu.');
      // 14.99: naklejki QR po urządzeniach (w kolejce wysyłają się po zapisie urządzeń).
      for (const [deviceIndex, code] of pendingQrEntries) {
        await queueQrStickerOffline({ userId: profile.id, jobId, deviceIndex, code });
      }
      }
    } catch (error) {
      logDiagnostic('offline.device.queue-failed', { jobId, reason, error });
      alert('Nie udało się zapisać urządzeń na telefonie. Formularz pozostaje otwarty — spróbuj ponownie, gdy złapiesz zasięg.');
      return true;
    }
    clearDeviceFormDraft(jobId);
    if (change.changed) applyOptimisticJobPatch(jobId, { ...desired, offline_pending: true });
    logDiagnostic('offline.device.queued', { jobId, reason });
    resetJobModalState();
    const savedWhat = [change.changed ? 'modele i numery seryjne' : '', pendingQrEntries.length ? 'naklejki QR' : ''].filter(Boolean).join(' i ');
    alert(reason === 'offline'
      ? `Brak internetu — ${savedWhat} zapisano na telefonie. Wyślą się automatycznie, gdy wróci internet. Zdjęcia tabliczek dodaj, gdy będzie internet.`
      : `Słaby internet — ${savedWhat} zapisano na telefonie. Wyślą się automatycznie, gdy połączenie się poprawi. Zdjęcia tabliczek dodaj, gdy będzie internet.`);
    if (reason !== 'offline' && typeof window !== 'undefined') {
      window.setTimeout(() => { void performOfflineJobSync?.(); }, 1500);
    }
    return true;
  }

  async function saveEditedJob(formOverride) {
    if (!supabase || !editingJobId) return;
    if (!canEditResolvedJob(editingJobId)) {
      alert(WORKER_COMPLETED_JOB_LOCK_MESSAGE);
      return;
    }
    const form = formOverride || jobFormRef.current;
    // 14.25: administrator zmieniający w edycji status na „Zakończone” — na iPhonie wymagane naklejki QR
    // (jak przy przycisku „Zakończ”). Bez internetu pełna edycja i tak jest zablokowana niżej.
    const editedBaseJob = getResolvedJob(editingJobId);
    if (isAdmin && !isBrowserOffline() && normalizeStatus(form.status) === 'Zakończone'
      && normalizeStatus(editedBaseJob?.status) !== 'Zakończone') {
      let qrMissing = [];
      try {
        const stickers = await loadJobQrStickers({ supabase, jobId: editingJobId });
        qrMissing = missingJobQrStickers({ deviceCount: getJobDeviceRows(editedBaseJob || form).length, stickers });
      } catch (qrError) {
        console.warn('Nie udało się sprawdzić naklejek QR przed zakończeniem.', qrError?.message || qrError);
        alert('Nie udało się sprawdzić naklejek QR. Sprawdź internet i spróbuj ponownie.');
        return;
      }
      if (qrMissing.length) {
        alert(describeQrStickerRequired(qrMissing));
        return;
      }
    }
    const pendingDocuments = form.pending_nameplate_photos || [];
    const operationId = `${editingJobId}-${Date.now()}`;
    setBusy(true);
    logDiagnostic('nameplate.save.started', { jobId: editingJobId, operationId, serialOnlyMode, pendingCount: getPendingNameplateKeys(pendingDocuments).size });

    try {
      if (isBrowserOffline()) {
        // 14.96: same dane kontaktowe klienta — zapis do kolejki offline.
        if (!serialOnlyMode) {
          const contactChange = describeOfflineContactChange(form);
          if (contactChange?.contactOnly) {
            await queueContactChangeOffline(form, contactChange, 'offline');
            return;
          }
        } else {
          // 14.97: modele i numery seryjne (bez nowych zdjęć tabliczek i naklejek QR) — do kolejki offline.
          const deviceChange = describeOfflineDeviceChange(form);
          if (deviceChange?.textOnly) {
            await queueDeviceTextOffline(form, deviceChange, 'offline');
            return;
          }
        }
        // 13.66 (decyzja właściciela): urządzenia, tabliczki i pełna edycja wymagają internetu — u każdego.
        logDiagnostic('offline.full-edit.blocked', { jobId: editingJobId, operationId, serialOnlyMode, isAdmin });
        // 13.68: zamiast samego komunikatu — wybór „Zamknij okno” (powrót do aplikacji) albo „Zostań w formularzu”.
        openConfirmDialog({
          variant: 'warning',
          title: 'Brak internetu',
          message: serialOnlyMode
            ? 'Nowych zdjęć tabliczek nie można zapisać bez internetu. „Zamknij okno” zachowa wpisane dane i zdjęcia — gdy będziesz mieć internet, otwórz ponownie „Urządzenia” w tym montażu i naciśnij „Zapisz”. Dane są zachowane do zamknięcia aplikacji.'
            : 'Bez internetu można zapisać dane klienta (nazwa, telefon, e-mail, adres), datę montażu i notatkę administratora. Pozostałe zmiany (np. NIP, kontrahent, monterzy, status) wymagają internetu. Możesz zamknąć okno albo zostać w formularzu i zapisać po odzyskaniu internetu.',
          confirmLabel: 'Zamknij okno',
          cancelLabel: 'Zostań w formularzu',
          onConfirm: async () => runConfirmAction(async () => {
            const draftJobId = editingJobId;
            if (serialOnlyMode) saveDeviceFormDraft(draftJobId, { ...(jobFormRef.current || form), restored_draft_notice: '', auto_save_draft: false });
            logDiagnostic('offline.full-edit.closed', { jobId: draftJobId, serialOnlyMode, isAdmin, draftKept: Boolean(serialOnlyMode) });
            resetJobModalState();
            return true;
          }),
        });
        return;
      }
      // 13.71: powtórzone numery seryjne — jasny komunikat przed zapisem zamiast błędu bazy.
      const duplicateSerials = findDuplicateDeviceSerials(form);
      if (duplicateSerials.length) {
        logDiagnostic('nameplate.save.duplicate-serial', { jobId: editingJobId, operationId, count: duplicateSerials.length });
        alert(describeDuplicateDeviceSerials(duplicateSerials));
        return;
      }
      const recordSave = serialOnlyMode
        ? saveJobDeviceSerialsRecord({ supabase, editingJobId, form, baseJob: jobFormBaseJobRef?.current })
        : saveEditedJobRecord({
          supabase, editingJobId, form, baseJob: jobFormBaseJobRef?.current, contractors: contractorsCatalog, isAdmin, jobs, normalizeStatus, sendAssignmentPushFn: sendAssignmentPush,
        });
      const recordResult = await settleWithin(recordSave, NAMEPLATE_SAVE_TIMEOUT_MS, 'record-save');
      if (recordResult.timedOut) {
        logDiagnostic('nameplate.save.record.timeout', { jobId: editingJobId, operationId, timeoutMs: NAMEPLATE_SAVE_TIMEOUT_MS });
        if (serialOnlyMode) {
          // 14.97: słaby zasięg — sam tekst urządzeń do kolejki (ponowna wysyłka tej samej wartości jest bezpieczna).
          const deviceChange = describeOfflineDeviceChange(form);
          if (deviceChange?.textOnly) {
            await queueDeviceTextOffline(form, deviceChange, 'weak-connection');
            return;
          }
          throw new Error('Zapisywanie danych urządzenia trwa zbyt długo. Spróbuj ponownie.');
        }
        // 14.96: słaby zasięg przy zwykłej edycji. Dane kontaktowe — do kolejki (ponowna wysyłka tej samej
        // wartości jest bezpieczna, nawet jeśli pierwszy zapis jednak dotarł). Inne zmiany — jasny komunikat.
        const contactChange = describeOfflineContactChange(form);
        if (contactChange?.contactOnly) {
          await queueContactChangeOffline(form, contactChange, 'weak-connection');
          return;
        }
        alert('Słaby internet — zapisu nie udało się potwierdzić. Dane są nadal w formularzu. Spróbuj ponownie, gdy złapiesz zasięg.');
        return;
      }
      logDiagnostic('nameplate.save.record.completed', { jobId: editingJobId, operationId });
      // 15.61: montaż zakończony w „Edytuj” — protokół wychodzi tak samo jak po „Zakończ”.
      if (!serialOnlyMode && normalizeStatus(form.status) === 'Zakończone' && normalizeStatus(editedBaseJob?.status) !== 'Zakończone') {
        onJobCompleted?.(editingJobId);
      }

      // 14.09: naklejki QR zeskanowane w kreatorze — po zapisie urządzeń (wiersze urządzeń już istnieją).
      // Nieudane przypisanie nie blokuje zapisu urządzeń i tabliczek.
      let qrNote = '';
      if (form.pending_qr_stickers && Object.keys(form.pending_qr_stickers).length) {
        const qrOutcome = await assignPendingJobQrStickers({ supabase, jobId: editingJobId, pending: form.pending_qr_stickers });
        logDiagnostic('qr.sticker.pending.assigned', { jobId: editingJobId, assigned: qrOutcome.assigned.length, failed: qrOutcome.failures.length });
        if (qrOutcome.assigned.length) {
          setJobForm?.((prev) => {
            const next = { ...(prev.pending_qr_stickers || {}) };
            qrOutcome.assigned.forEach(({ index }) => { delete next[index]; });
            return { ...prev, pending_qr_stickers: next };
          });
        }
        if (qrOutcome.failures.length) {
          qrNote = `Naklejki QR nie przypisano: ${qrOutcome.failures.map((item) => `Urządzenie ${item.index + 1} — ${item.message}`).join(' | ')} Możesz przypisać ją w karcie montażu.`;
        }
      }
      if (qrNote) alert(qrNote);

      // Tożsamość i docelowa ścieżka muszą być znane przed rozpoczęciem oczekiwania
      // na upload. Dzięki temu timeout może potwierdzić dokładnie nowy plik, a nie
      // starszą tabliczkę tej samej JW/JZ.
      const preparedPendingDocuments = pendingDocuments.length
        ? await prepareJobDocumentationPhotoIdentities({ jobId: editingJobId, documents: pendingDocuments })
        : [];

      const uploadPromise = uploadJobDocumentationPhotos({
        supabase, profile, jobId: editingJobId, documents: preparedPendingDocuments, setJobs, setSelectedJob, supabaseUrl,
        onPhotoUploaded: (uploadedPhoto) => {
          onPhotoSyncSuccess?.();
          schedulePhotoDetailsSync(uploadedPhoto?.job_id || editingJobId);
        },
        onPhotoUploadError: onPhotoSyncError,
      });
      logDiagnostic('nameplate.save.upload.started', { jobId: editingJobId, operationId });
      const uploadOutcome = await settleWithin(uploadPromise, NAMEPLATE_SAVE_TIMEOUT_MS, 'upload');

      if (uploadOutcome.timedOut) {
        logDiagnostic('nameplate.save.upload.timeout', { jobId: editingJobId, operationId, timeoutMs: NAMEPLATE_SAVE_TIMEOUT_MS });
        // Oryginalny upload może nadal trwać. Nie uruchamiamy drugiego uploadu równolegle.
        void uploadPromise.catch((error) => logDiagnostic('nameplate.save.late-upload.failed', { jobId: editingJobId, operationId, error }));
        const confirmed = await verifyPendingNameplatesWithRecovery(editingJobId, preparedPendingDocuments, 'upload-timeout');
        if (confirmed) {
          clearDeviceFormDraft(editingJobId);
          resetJobModalState();
          logDiagnostic('nameplate.save.modal.closed.after-timeout-confirmation', { jobId: editingJobId, operationId });
          refreshAfterNameplateSave(editingJobId, 'upload-timeout-confirmed');
          return;
        }
        logDiagnostic('nameplate.save.modal.kept-open', { jobId: editingJobId, operationId, reason: 'upload-timeout-not-confirmed' });
        alert('Połączenie nie pozwoliło potwierdzić tabliczek na serwerze. Okno i lokalne zdjęcia pozostają bez zmian. Nie usuwaj aplikacji; po odzyskaniu stabilnego połączenia ponów zapis lub synchronizację.');
        return;
      }

      const documentationResult = uploadOutcome.value;
      logDiagnostic('nameplate.save.upload.completed', {
        jobId: editingJobId, operationId, uploadedCount: documentationResult.uploadedCount, queuedCount: documentationResult.queuedCount, failedCount: documentationResult.failedCount,
      });

      const pendingNameplateCount = getPendingNameplateKeys(preparedPendingDocuments).size;
      let nameplateServerConfirmed = false;
      if (serialOnlyMode && pendingNameplateCount) {
        nameplateServerConfirmed = await verifyPendingNameplatesWithRecovery(editingJobId, preparedPendingDocuments, 'upload-completed', {
          retryMissingUploads: Boolean(documentationResult.queuedCount || documentationResult.failedCount),
          uploadedPhotos: documentationResult.photos || [],
        });
        if (!nameplateServerConfirmed) {
          logDiagnostic('nameplate.save.modal.kept-open', {
            jobId: editingJobId,
            operationId,
            reason: 'server-verification-incomplete',
            pendingCount: pendingNameplateCount,
            uploadedCount: documentationResult.uploadedCount,
            queuedCount: documentationResult.queuedCount,
            failedCount: documentationResult.failedCount,
          });
          refreshAfterNameplateSave(editingJobId, 'server-verification-incomplete');
          alert('Nie udało się jeszcze potwierdzić wszystkich tabliczek na serwerze. Aplikacja ponowiła kontrolę i próbę wysyłki. Okno zostaje otwarte — nie usuwaj aplikacji ani lokalnych zdjęć. Sprawdź status wysyłania i ponów synchronizację.');
          return;
        }
      }

      // 13.62: niepotwierdzone zdjęcia zatrzymują okno także w pełnej edycji (wcześniej formularz był zamykany,
      // a pliki z formularza przepadały mimo braku kopii w telefonie i na serwerze).
      if (documentationResult.failedCount) {
        const confirmed = nameplateServerConfirmed || await verifyPendingNameplatesWithRecovery(editingJobId, preparedPendingDocuments, 'reported-failure');
        if (!confirmed) {
          const uploadedKeys = new Set(documentationResult.photos.map((photo) => {
            const metadata = getNameplatePhotoMetadata(photo);
            return `${Number(metadata.device_index) - 1}:${metadata.unit_ref}`;
          }));
          setJobForm?.((prev) => {
            const previousExisting = Array.isArray(prev.existing_nameplate_photos) ? prev.existing_nameplate_photos : [];
            const nextExistingByKey = new Map(previousExisting.map((item) => [`${Number(item.deviceIndex)}:${item.unitRef}`, item]));
            documentationResult.photos.forEach((photo) => {
              const metadata = getNameplatePhotoMetadata(photo);
              const deviceIndex = Number(metadata.device_index) - 1;
              const unitRef = String(metadata.unit_ref || '');
              if (deviceIndex < 0 || !unitRef) return;
              nextExistingByKey.set(`${deviceIndex}:${unitRef}`, { deviceIndex, unitRef, url: photo.image_url || photo.signed_url || photo.original_image_url || '', uploadStatus: String(photo.upload_status || 'uploaded') });
            });
            return { ...prev, pending_nameplate_photos: (prev.pending_nameplate_photos || []).filter((item) => !uploadedKeys.has(`${Number(item.deviceIndex)}:${item.unitRef}`)), existing_nameplate_photos: [...nextExistingByKey.values()] };
          });
          logDiagnostic('nameplate.save.modal.kept-open', { jobId: editingJobId, operationId, reason: 'failed-photos-not-confirmed', failedCount: documentationResult.failedCount });
          refreshAfterNameplateSave(editingJobId, 'partial-failure');
          alert(`Nie udało się potwierdzić ${documentationResult.failedCount} zdjęć tabliczek. Okno pozostaje otwarte.${documentationResult.persistErrorMessage ? ` ${documentationResult.persistErrorMessage}` : ''}`);
          return;
        }
      }

      clearDeviceFormDraft(editingJobId);
      resetJobModalState();
      logDiagnostic('nameplate.save.modal.closed', { jobId: editingJobId, operationId, uploadedCount: documentationResult.uploadedCount, queuedCount: documentationResult.queuedCount });
      refreshAfterNameplateSave(editingJobId, 'save-confirmed');

      if (serialOnlyMode && nameplateServerConfirmed) {
        alert('Urządzenia i tabliczki zostały zapisane.');
      } else if (documentationResult.failedCount) {
        alert(`Zmiany zapisano, ale ${documentationResult.failedCount} zdjęć nie udało się zachować w kolejce. Dodaj je ponownie z karty montażu.`);
      } else if (documentationResult.queuedCount) {
        alert(`${documentationResult.queuedCount} ${documentationResult.queuedCount === 1 ? 'zdjęcie zapisano' : 'zdjęcia zapisano'} na telefonie. Aplikacja wyśle je automatycznie.`);
      } else if (serialOnlyMode) {
        alert('Urządzenia i tabliczki zostały zapisane.');
      }
    } catch (error) {
      logDiagnostic('nameplate.save.failed', { jobId: editingJobId, operationId, error });
      if (isTransientSupabaseError(error)) {
        logDiagnostic('offline.full-edit.network-unconfirmed', { jobId: editingJobId, operationId, isAdmin });
        if (!serialOnlyMode) {
          const contactChange = describeOfflineContactChange(form);
          if (contactChange?.contactOnly) {
            await queueContactChangeOffline(form, contactChange, 'weak-connection');
            return;
          }
        } else {
          const deviceChange = describeOfflineDeviceChange(form);
          if (deviceChange?.textOnly) {
            await queueDeviceTextOffline(form, deviceChange, 'weak-connection');
            return;
          }
        }
        alert('Słaby internet — zapisu nie udało się potwierdzić. Formularz pozostaje otwarty — po odzyskaniu internetu sprawdź dane i zapisz ponownie.');
        return;
      }
      alert(normalizeDatabaseErrorMessage(error, EDIT_SAVE_ERROR_MESSAGE));
    } finally {
      setBusy(false);
    }
  }

  function deleteIndoorUnitFromJob(job, deviceIndex, unitNumber) {
    if (!isAdmin || !job?.id) return;
    const d = Number(deviceIndex), u = Number(unitNumber);
    if (!Number.isInteger(d) || !Number.isInteger(u)) return;
    openConfirmDialog({
      variant: "delete",
      title: `Usunąć JW${u}?`,
      message: `Usuniesz tylko JW${u} z urządzenia ${d}, wraz z jej tabliczką i potwierdzeniem. JZ i pozostałe jednostki JW zostaną zachowane i poprawnie przenumerowane. Tej operacji nie można cofnąć.`,
      confirmLabel: `Usuń JW${u}`,
      onConfirm: async () => {
        setBusy(true);
        try {
          return await runConfirmAction(async () => {
            const result = await deleteJobIndoorUnitRecord({ supabase, job, deviceIndex: d, unitNumber: u, isAdmin });
            const patchJob = (current) => (
              !current || String(current.id) !== String(job.id) ? current : {
                ...current,
                devices: result.devices,
                device_model: result.device_model,
                device_serial_number: result.device_serial_number,
                detailsLoaded: false,
              }
            );
            setJobs((prev) => prev.map(patchJob));
            setSelectedJob((prev) => patchJob(prev));
            await Promise.all([reloadJobSummary?.(job.id), reloadJobDetails?.(job.id, { force: true })]);
            return true;
          });
        } catch (error) {
          alert(normalizeDatabaseErrorMessage(error, 'Nie udało się usunąć jednostki JW.'));
          return false;
        } finally {
          setBusy(false);
        }
      },
    });
  }

  function deleteDeviceFromJob(job, deviceIndex) {
    if (!isAdmin || !job?.id) return;
    const normalizedDeviceIndex = Math.max(1, Number(deviceIndex) || 1);
    openConfirmDialog({
      variant: "delete",
      title: `Usunąć urządzenie ${normalizedDeviceIndex}?`,
      message: `Usunięte zostaną dane urządzenia ${normalizedDeviceIndex} oraz jego tabliczki JZ/JW. Pozostałe urządzenia zostaną poprawnie przenumerowane. Naklejka QR usuwanego urządzenia zostanie zwolniona, a naklejki pozostałych urządzeń przeniesione razem z nimi. Tej operacji nie można cofnąć.`,
      confirmLabel: "Usuń urządzenie",
      onConfirm: async () => {
        setBusy(true);
        try {
          return await runConfirmAction(async () => {
            // 14.09: naklejki QR zostają przy tych samych fizycznych urządzeniach po przenumerowaniu.
            const { result, qr } = await preserveQrStickersAroundDeviceRemoval({
              supabase,
              jobId: job.id,
              removedIndex: normalizedDeviceIndex,
              run: () => deleteJobDeviceRecord({
                supabase,
                supabaseUrl,
                job,
                deviceIndex: normalizedDeviceIndex,
                isAdmin,
              }),
            });
            const qrNote = describeQrRealignment(qr);
            if (qrNote) alert(qrNote);

            const patchJob = (current) => {
              if (!current || String(current.id) !== String(job.id)) return current;
              return {
                ...current,
                devices: result.devices,
                device_model: result.device_model || '',
                device_serial_number: result.device_serial_number || '',
                detailsLoaded: false,
              };
            };
            setJobs((prev) => prev.map(patchJob));
            setSelectedJob((prev) => patchJob(prev));
            await Promise.all([
              reloadJobSummary?.(job.id),
              reloadJobDetails?.(job.id, { force: true }),
            ]);
            return true;
          });
        } catch (error) {
          alert(normalizeDatabaseErrorMessage(error, 'Nie udało się usunąć urządzenia.'));
          return false;
        } finally {
          setBusy(false);
        }
      },
    });
  }

  function deleteJob(job) {
    if (!canDeleteJob(job, isAdmin)) return;
    openConfirmDialog({
      variant: "delete",
      title: "Usunąć kartę montażu?",
      // 15.41: karta trafia do kosza (private.job_recycle_bin), nie jest kasowana na stałe.
      message: `Czy na pewno chcesz usunąć: ${job.title}? Karta trafi do kosza zleceń — administrator przywróci ją albo usunie na zawsze w Diagnostyce na komputerze.`,
      confirmLabel: "Usuń do kosza",
      onConfirm: async () => {
        if (!supabase) return;
        setBusy(true);

        try {
          await runConfirmAction(async () => {
            await confirmDeleteJobRecord({ supabase, jobToDelete: job });
            if (selectedJob?.id === job.id) {
              setSelectedJob(null);
            }
            await refreshAll(sessionUser);
            return true;
          });
        } catch (error) {
          alert(normalizeDatabaseErrorMessage(error, JOB_DELETE_ERROR_MESSAGE));
        } finally {
          setBusy(false);
        }
      },
    });
  }

  async function updateStatus(jobId, status) {
    let job = getResolvedJob(jobId);
    const currentStatus = normalizeStatus(job?.status);
    const completingNow = status === "Zakończone" && currentStatus !== "Zakończone";
    const workerFinishing = !isAdmin && status === "Zakończone";
    const workerRestarting = !isAdmin && status === "W trakcie" && ["Nowe", "Niezrealizowane"].includes(currentStatus);

    if (!canChangeJobStatus(job, status, isAdmin)) {
      if (workerFinishing && currentStatus !== "Zakończone") {
        alert(WORKER_FINISH_STATUS_MESSAGE);
      }
      return;
    }

    if (completingNow && getJobDeviceRows(job).length === 0) {
      alert('Nie można zakończyć zlecenia. Najpierw dodaj urządzenie (JW/JZ).');
      return;
    }

    if (completingNow) {
      let deviceValidation = validateJobDevicesForCompletion(job);
      if (!deviceValidation.ok && deviceValidation.code === 'single_pair_mismatch') {
        const confirmed = window.confirm(
          `Uwaga — różne serie JW/JZ. ${deviceValidation.message}\n\n`
          + 'Sprawdź modele i numery seryjne na obu tabliczkach oraz zgodność techniczną zestawu. '
          + 'Czy mimo ostrzeżenia chcesz zakończyć zlecenie?',
        );
        if (!confirmed) return;
        deviceValidation = validateJobDevicesForCompletion(job, { allowSinglePairMismatch: true });
      }
      if (!deviceValidation.ok) {
        alert(`Nie można zakończyć zlecenia. ${deviceValidation.message}`);
        return;
      }
    }

    if (workerFinishing && currentStatus === "Zakończone") return;

    if (workerRestarting && isBrowserOffline()) {
      try {
        await queueStatusOffline({
          job,
          status,
          reason: 'offline-restart',
          message: currentStatus === 'Nowe' ? 'Rozpoczęcie zapisano na telefonie. Status zmieni się w systemie automatycznie po odzyskaniu internetu.' : 'Ponowne rozpoczęcie zapisano na telefonie. Status zmieni się w systemie automatycznie po odzyskaniu internetu.',
        });
      } catch (error) {
        alert(error?.message || 'Nie udało się zapisać ponownego rozpoczęcia w pamięci telefonu.');
      }
      return;
    }

    if (workerFinishing && isBrowserOffline()) {
      const localCompletion = getJobNameplateCompletion(job, { allowLocal: true });
      if (!localCompletion.isComplete) {
        alert(`Nie można zakończyć zlecenia. Dodaj wymagane zdjęcia tabliczek znamionowych: ${formatMissingNameplateMessage(localCompletion)}.`);
        return;
      }
      try {
        await queueStatusOffline({ job, status });
      } catch (error) {
        alert(error?.message || 'Nie udało się zapisać zakończenia w pamięci telefonu.');
      }
      return;
    }

    if (completingNow || workerRestarting) setBusy(true);
    try {
      // 14.24/14.25: w aplikacji na iPhonie montaż kończy się tylko z naklejką QR na każdym urządzeniu —
      // pracownik i administrator. Pracownika dodatkowo blokuje baza (job_qr_sticker_required), więc błąd
      // odczytu u pracownika nie blokuje; administratora baza zwalnia, więc bez sprawdzenia nie kończymy.
      if (completingNow) {
        let qrMissing = [];
        try {
          const stickers = await loadJobQrStickers({ supabase, jobId });
          qrMissing = missingJobQrStickers({ deviceCount: getJobDeviceRows(job).length, stickers });
        } catch (qrError) {
          console.warn('Nie udało się sprawdzić naklejek QR przed zakończeniem.', qrError?.message || qrError);
          if (isAdmin) {
            alert('Nie udało się sprawdzić naklejek QR. Sprawdź internet i spróbuj ponownie.');
            return;
          }
        }
        if (qrMissing.length) {
          alert(describeQrStickerRequired(qrMissing));
          return;
        }
      }
      if (completingNow) {
        let verificationJob = job;
        try {
          const verification = await loadJobNameplatePhotosData({ supabase, jobId });
          verificationJob = { ...job, photos: verification.photos };
        } catch (verificationError) {
          console.warn('Nie udało się pobrać lekkiej weryfikacji tabliczek.', verificationError?.message || verificationError);
          const localCompletion = getJobNameplateCompletion(job);
          const locallyConfirmedOnServer = localCompletion.isComplete
            && localCompletion.units.every((unit) => {
              const photo = unit.photo || {};
              const uploadStatus = String(photo.upload_status || '').trim().toLowerCase();
              return !isLocalQueuedPhoto(photo)
                && uploadStatus !== 'uploading'
                && uploadStatus !== 'error'
                && Boolean(String(photo.storage_path || '').trim());
            });

          if (!locallyConfirmedOnServer) {
            alert('Nie udało się potwierdzić zdjęć tabliczek na serwerze. Odśwież zlecenie i spróbuj ponownie.');
            return;
          }
        }

        const completion = getJobNameplateCompletion(verificationJob);
        if (!completion.isComplete) {
          const localCompletion = getJobNameplateCompletion(job, { allowLocal: true });
          if (workerFinishing && localCompletion.isComplete) {
            await queueStatusOffline({ job, status, reason: 'waiting-for-photo-sync' });
            return;
          }
          const missingLabel = formatMissingNameplateMessage(completion);
          alert(`Nie można zakończyć zlecenia. Dodaj wymagane zdjęcia tabliczek znamionowych: ${missingLabel}.`);
          return;
        }
      }

      // Mobilny administrator także musi mieć podpisany protokół — niezależnie od UI.
      if (completingNow && isAdmin) {
        const protocol = await loadJobProtocolRecord({ supabase, jobId, timeoutMs: 5000 });
        const record = protocol.record;
        if (!protocol.backendAvailable
          || String(record?.job_id || "") !== String(jobId)
          || !record?.signed_at
          || !record?.storage_path
          || Number(record?.file_size_bytes || 0) <= 0) {
          alert('Najpierw wypełnij, podpisz i zapisz protokół klienta, aby zakończyć zlecenie.');
          return;
        }
      }

      const statusResult = await updateJobStatus({
        supabase,
        jobId,
        status,
        expectedStatus: job?.status ?? currentStatus,
      });
      // 15.61: protokół do klienta — po potwierdzeniu serwera, bez czekania na powiadomienia i odświeżenie.
      if (completingNow) onJobCompleted?.(jobId);
      if (completingNow && statusResult?.outcome === 'changed') {
        try {
          await sendCompletionPush?.({ jobId });
        } catch (pushError) {
          console.warn('Zlecenie zostało zakończone, ale push do administratora nie został wysłany:', pushError?.message || pushError);
        }
      }
      await reloadJobSummary?.(jobId);
    } catch (error) {
      if (workerRestarting && isTransientSupabaseError(error)) {
        try {
          await queueStatusOffline({
            job,
            status,
            reason: 'transient-restart',
            message: currentStatus === 'Nowe' ? 'Rozpoczęcie zapisano na telefonie. Status zmieni się w systemie automatycznie po synchronizacji.' : 'Ponowne rozpoczęcie zapisano na telefonie. Status zmieni się w systemie automatycznie po synchronizacji.',
          });
          return;
        } catch (queueError) {
          alert(queueError?.message || 'Nie udało się zapisać ponownego rozpoczęcia w pamięci telefonu.');
          return;
        }
      }
      if (workerFinishing && isTransientSupabaseError(error)) {
        const localCompletion = getJobNameplateCompletion(job, { allowLocal: true });
        if (localCompletion.isComplete) {
          try {
            await queueStatusOffline({ job, status, reason: 'transient-error' });
            return;
          } catch (queueError) {
            alert(queueError?.message || 'Nie udało się zapisać zakończenia w pamięci telefonu.');
            return;
          }
        }
      }
      alert(normalizeDatabaseErrorMessage(error));
    } finally {
      if (completingNow || workerRestarting) setBusy(false);
    }
  }

  async function saveAdminNote(jobId, admin_note) {
    if (!supabase || !jobId) return false;
    const normalizedAdminNote = String(admin_note || '').trim() || null;
    const original = (selectedJob?.id === jobId ? selectedJob : null)
      || jobs.find((job) => job.id === jobId);
    const expectedAdminNote = original?.admin_note ?? null;

    // 14.98 (decyzja właściciela 24.11.2026): notatka administratora bez internetu / przy słabym zasięgu — do kolejki
    // na telefonie (ta sama funkcja serwera z kontrolą równoległej zmiany, ponowna wysyłka bezpieczna).
    const queueAdminNoteOffline = async (reason) => {
      try {
        const queued = await queueOfflineJobOperation({
          user_id: profile.id,
          job_id: jobId,
          type: 'contact',
          payload: { fields: { admin_note: normalizedAdminNote }, expected: { admin_note: String(expectedAdminNote || '').trim() || null } },
        });
        const stored = (await listOfflineJobOperations(profile.id)).some((item) => String(item.id) === String(queued?.id));
        if (!stored) throw new Error('Wpis nie został odnaleziony w pamięci telefonu.');
      } catch (queueError) {
        logDiagnostic('offline.admin-note.queue-failed', { jobId, reason, error: queueError });
        alert('Nie udało się zapisać notatki na telefonie. Spróbuj ponownie, gdy złapiesz zasięg.');
        return false;
      }
      applyOptimisticJobPatch(jobId, { admin_note: normalizedAdminNote, offline_pending: true });
      logDiagnostic('offline.admin-note.queued', { jobId, reason });
      alert(reason === 'offline'
        ? 'Brak internetu — notatkę zapisano na telefonie. Wyśle się automatycznie, gdy wróci internet.'
        : 'Słaby internet — notatkę zapisano na telefonie. Wyśle się automatycznie, gdy połączenie się poprawi.');
      if (reason !== 'offline' && typeof window !== 'undefined') {
        window.setTimeout(() => { void performOfflineJobSync?.(); }, 1500);
      }
      return true;
    };

    if (isBrowserOffline() && profile?.id) return queueAdminNoteOffline('offline');

    try {
      await saveJobAdminNote({ supabase, jobId, adminNote: normalizedAdminNote, expectedAdminNote });
    } catch (error) {
      if (isTransientSupabaseError(error) && profile?.id) return queueAdminNoteOffline('weak-connection');
      alert(normalizeDatabaseErrorMessage(error, ADMIN_NOTE_DELETE_ERROR_MESSAGE));
      return false;
    }

    setJobs((prev) => prev.map((job) => (job.id === jobId ? { ...job, admin_note: normalizedAdminNote } : job)));
    setSelectedJob((prev) => (prev?.id === jobId ? { ...prev, admin_note: normalizedAdminNote } : prev));
    try {
      await reloadJobSummary?.(jobId);
    } catch (refreshError) {
      console.warn('Notatka została zapisana, ale odświeżenie karty nie powiodło się:', refreshError);
    }
    return true;
  }


  function requestClearAdminNote(job) {
    if (!canManageAdminNote(job, isAdmin)) return;
    openConfirmDialog({
      variant: "delete",
      title: "Usunąć komentarz administratora?",
      message: "Komentarz administratora zostanie wyczyszczony z tej karty.",
      onConfirm: async () => runConfirmAction(() => saveAdminNote(job.id, "")),
    });
  }

  async function addComment(jobId, type) {
    if (!profile) return;
    if (!canAddResolvedJobComment(jobId)) {
      alert(WORKER_COMPLETED_JOB_LOCK_MESSAGE);
      return;
    }
    const text = commentDrafts[jobId] || "";
    if (!text.trim()) return;
    const commentId = createOfflineUuid();

    try {
      if (!isAdmin && isBrowserOffline()) {
        await queueCommentOffline({ jobId, type, text, commentId });
        return;
      }
      await addJobComment({
        supabase,
        profile,
        jobs,
        profiles,
        jobId,
        type,
        text,
        commentId,
        createNotification,
      });
      setCommentDrafts((prev) => ({ ...prev, [jobId]: "" }));
      await reloadJobDetails?.(jobId, { force: true });
    } catch (error) {
      if (!isAdmin && isTransientSupabaseError(error)) {
        try {
          await queueCommentOffline({ jobId, type, text, commentId, reason: 'transient-error' });
          return;
        } catch (queueError) {
          alert(queueError?.message || 'Nie udało się zapisać komentarza w pamięci telefonu.');
          return;
        }
      }
      alert(normalizeDatabaseErrorMessage(error));
    }
  }

  async function removeComment(commentId) {
    if (!supabase || !isAdmin || !commentId) return false;

    const previousJobs = jobs;
    const previousSelectedJob = selectedJob;

    setJobs((prev) => prev.map((job) => ({
      ...job,
      comments: Array.isArray(job.comments) ? job.comments.filter((comment) => comment.id !== commentId) : [],
    })));
    setSelectedJob((prev) => (prev ? {
      ...prev,
      comments: Array.isArray(prev.comments) ? prev.comments.filter((comment) => comment.id !== commentId) : [],
    } : prev));

    try {
      await deleteJobComment({ supabase, commentId });

      const selectedJobId = previousSelectedJob?.id;
      void (async () => {
        try {
          if (selectedJobId) {
            await withTimeout(
              reloadJobDetails?.(selectedJobId, { force: true }),
              15000,
              "Odświeżanie szczegółów zlecenia trwa zbyt długo.",
            );
          }
        } catch (refreshError) {
          console.warn("Nie udało się odświeżyć komentarzy w tle po usunięciu.", refreshError);
        }
      })();

      return true;
    } catch (error) {
      setJobs(previousJobs);
      setSelectedJob(previousSelectedJob);
      alert(normalizeDatabaseErrorMessage(error, COMMENT_DELETE_ERROR_MESSAGE));
      return false;
    }
  }

  function requestRemoveComment(comment) {
    if (!comment?.id || !isAdmin) return;
    openConfirmDialog({
      variant: "delete",
      title: "Usunąć komentarz?",
      message: `Czy na pewno chcesz usunąć komentarz użytkownika ${comment.author_name || ""}?`.trim(),
      onConfirm: async () => runConfirmAction(() => removeComment(comment.id)),
    });
  }

  function deletePhoto(photo) {
    if (!canModifyResolvedJobPhotos(photo?.job_id)) {
      alert(WORKER_COMPLETED_JOB_LOCK_MESSAGE);
      return;
    }
    if (!photo) return;

    openConfirmDialog({
      variant: "delete",
      title: "Usunąć zdjęcie?",
      message: "Czy na pewno chcesz usunąć to zdjęcie z karty montażu?",
      onConfirm: async () => runConfirmAction(async () => {
        onPhotoSyncStart?.();
        const deleted = await deleteJobPhoto({
          supabase,
          photo,
          deletingPhotoId,
          previewImage,
          setPreviewImage,
          jobs,
          selectedJob,
          setJobs,
          setSelectedJob,
          setDeletingPhotoId,
          supabaseUrl,
          skipConfirmation: true,
        });
        if (deleted) {
          await reloadJobDetails?.(photo.job_id, { force: true, background: true });
          onPhotoSyncSuccess?.();
        } else {
          onPhotoSyncError?.();
        }
        return deleted;
      }),
    });
  }

  function schedulePhotoDetailsSync(jobId) {
    if (!jobId || typeof window === "undefined" || typeof window.setTimeout !== "function") return;

    // Realtime jest podstawą. Zostaje tylko jeden debounced fallback dla konkretnego
    // zlecenia, zamiast czterech kolejnych odświeżeń 1,2 / 5 / 12 / 20 s.
    const targetId = String(jobId);
    const existingTimer = photoDetailsSyncTimersRef.current.get(targetId);
    if (existingTimer) window.clearTimeout(existingTimer);
    const timerId = window.setTimeout(() => {
      photoDetailsSyncTimersRef.current.delete(targetId);
      void reloadJobDetails?.(targetId, { force: true, background: true });
    }, 1200);
    photoDetailsSyncTimersRef.current.set(targetId, timerId);
  }

  async function handlePhotoUpload(jobId, event) {
    if (!canModifyResolvedJobPhotos(jobId)) {
      if (event?.target) event.target.value = "";
      alert(WORKER_COMPLETED_JOB_LOCK_MESSAGE);
      return;
    }

    if (event?.target?.files?.length && isBrowserOffline()) {
      // 13.66: zdjęcia tylko z internetem — nic nie trafia do pamięci aplikacji.
      if (event?.target) event.target.value = "";
      alert(PHOTO_OFFLINE_BLOCKED_MESSAGE);
      return;
    }
    if (event?.target?.files?.length) onPhotoSyncStart?.();
    void (async () => {
      try {
        const result = await uploadJobPhotos({
          supabase,
          profile,
          isSessionCurrent: capturePhotoSessionGuard(),
          jobId,
          event,
          setJobs,
          setSelectedJob,
          supabaseUrl,
          onPhotoUploaded: (uploadedPhoto) => {
            onPhotoSyncSuccess?.();
            schedulePhotoDetailsSync(uploadedPhoto?.job_id || jobId);
          },
          onPhotoUploadError: onPhotoSyncError,
        });
        if (result?.failedCount) {
          alert(result.persistErrorCode === PHOTO_OFFLINE_DISABLED_CODE
            ? PHOTO_OFFLINE_BLOCKED_MESSAGE
            : `${result.failedCount} ${result.failedCount === 1 ? 'zdjęcia nie udało się' : 'zdjęć nie udało się'} zapisać na telefonie. ${result.persistErrorMessage || describePhotoQueueFailure(result.persistErrorCode)}`);
        }
      } catch (error) {
        alert(error?.message || 'Nie udało się dodać zdjęcia.');
      }
    })();
  }

  function retryPhotoUpload(photo) {
    if (!photo) return false;
    onPhotoSyncStart?.();
    return retryQueuedJobPhoto({
      supabase,
      profile,
      isSessionCurrent: capturePhotoSessionGuard(),
      photo,
      setJobs,
      setSelectedJob,
      supabaseUrl,
      onPhotoUploaded: (uploadedPhoto) => {
        onPhotoSyncSuccess?.();
        schedulePhotoDetailsSync(uploadedPhoto?.job_id || photo.job_id);
      },
      onPhotoUploadError: onPhotoSyncError,
    });
  }

  async function toggleViewer(jobId, userId) {
    if (!canManageResolvedJobViewers(jobId)) {
      alert(WORKER_COMPLETED_JOB_LOCK_MESSAGE);
      return;
    }

    const previousJobs = jobs;
    const previousSelectedJob = selectedJob;
    const currentJob = getResolvedJob(jobId) || jobs.find((job) => String(job?.id) === String(jobId)) || {};
    const currentInstallerIds = Array.isArray(currentJob.installer_ids)
      ? normalizeInstallerIds(currentJob.installer_ids)
      : getLegacyInstallerSuggestionIds(currentJob);
    const exists = currentInstallerIds.includes(String(userId));
    const nextInstallerIds = normalizeInstallerIds(
      exists
        ? currentInstallerIds.filter((installerId) => installerId !== String(userId))
        : [...currentInstallerIds, String(userId)],
    );

    const applyOptimisticInstallers = (job) => (
      String(job?.id) === String(jobId)
        ? { ...job, installer_ids: nextInstallerIds }
        : job
    );
    setJobs((prev) => prev.map(applyOptimisticInstallers));
    setSelectedJob((prev) => (prev && String(prev.id) === String(jobId) ? applyOptimisticInstallers(prev) : prev));

    try {
      await toggleJobViewer({
        supabase,
        jobId,
        userId,
        job: currentJob,
        jobs,
        sendAssignmentPushFn: sendAssignmentPush,
      });
      await reloadJobSummary?.(jobId);
    } catch (error) {
      setJobs(previousJobs);
      setSelectedJob(previousSelectedJob);
      alert(normalizeDatabaseErrorMessage(error));
    }
  }

  return {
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
    retryPhotoUpload,
    toggleViewer,
  };
}

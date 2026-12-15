import {
  getAssignedUserIdsFromForm,
  getAssignedUserIdsFromJob,
  getLegacyInstallerSuggestionIds,
  normalizeInstallerIds,
  shouldSendAssignmentPushForInstallationDate,
} from './jobs-assignment.js';
import { applyAutoLinkedContractorToJobForm } from './job-contractors.js';
import { checkWorkerSameNameClient } from './worker-same-name-client.js';
import { DEVICE_TYPE_SINGLE, ensureJobFormDevices, getJobDeviceRows, serializeJobDevicesToFields } from './job-devices.js';
import { getNameplatePhotoMetadata } from './photos.js';
import { insertJobIdempotently } from '../../modules/job-create-idempotency.js';
import { reconcileConcurrentDevicePatch } from './job-device-concurrency.js';


export function normalizeWorkerCreateStatus(status) {
  const normalized = String(status || '').trim();
  if (normalized === 'W trakcie' || normalized === 'Zakończone') return 'W trakcie';
  return 'Nowe';
}

export const EMPTY_JOB_FORM = {
  create_operation_id: '',
  title: '',
  client: '',
  email: '',
  phone: '',
  nip: '',
  city: '',
  street: '',
  location: '',
  contractor_id: '',
  device_model: '',
  device_serial_number: '',
  pending_nameplate_photos: [],
  existing_nameplate_photos: [],
  devices: [{ model: '', indoor_model: '', indoor_models: [''], outdoor_model: '', serial_number: '', indoor_serial_number: '', indoor_serial_numbers: [''], outdoor_serial_number: '', legacy_serial_number: '', device_type: DEVICE_TYPE_SINGLE }],
  status: 'Nowe',
  installation_date: '',
  admin_note: '',
  worker_comment: '',
  main_technician_id: '',
  sms_consent: true,
  sms_reminder_enabled: true,
  sms_recipient_phone: '',
  viewers: [],
  installers_confirmed: true,
};


function getExistingNameplatePhotos(job = {}) {
  const newestByUnit = new Map();
  const photos = Array.isArray(job?.photos) ? job.photos : [];
  photos.forEach((photo, photoIndex) => {
    const metadata = getNameplatePhotoMetadata(photo);
    if (metadata.photo_kind !== 'nameplate' || !metadata.device_index || !metadata.unit_ref) return;
    const key = `${metadata.device_index}:${metadata.unit_ref}`;
    const createdAtTimestamp = Date.parse(photo?.created_at || '');
    const timestamp = Number.isFinite(createdAtTimestamp) ? createdAtTimestamp : photoIndex;
    const current = newestByUnit.get(key);
    if (!current || timestamp >= current.timestamp) {
      newestByUnit.set(key, {
        timestamp,
        deviceIndex: Number(metadata.device_index) - 1,
        unitRef: String(metadata.unit_ref),
        url: photo.thumbnail_image_url || photo.signed_url || photo.image_url || photo.original_image_url || '',
        // Prywatny bucket: image_url celowo jest pusty. storage_path jest trwałym
        // dowodem zapisania tabliczki i nie zależy od ważności podpisanego URL.
        storagePath: String(photo.storage_path || ''),
        uploadStatus: String(photo.upload_status || ''),
        ocrStatus: String(photo.ocr_status || ''),
        ocrCheckedAt: photo.ocr_checked_at || null,
      });
    }
  });
  return [...newestByUnit.values()].map(({ timestamp, ...photo }) => photo);
}

export function buildEditJobForm({ job, profiles, normalizeStatus }) {
  return ensureJobFormDevices({
    title: job.client || job.title || '',
    client: job.client || '',
    email: job.email || '',
    phone: job.sms_recipient_phone || job.phone || '',
    nip: '',
    city: job.city || (job.location?.split(',')[0]?.trim() || ''),
    street: job.street || (job.location?.split(',').slice(1).join(',').trim() || ''),
    location: job.location || '',
    contractor_id: job.contractor_id || '',
    contractor_address_id: job.contractor_address_id || '',
    contractor_address_label: '',
    device_model: job.device_model || '',
    device_serial_number: job.device_serial_number || '',
    pending_nameplate_photos: [],
    existing_nameplate_photos: getExistingNameplatePhotos(job),
    devices: getJobDeviceRows(job),
    status: normalizeStatus(job.status),
    installation_date: job.installation_date || '',
    admin_note: job.admin_note || '',
    worker_comment: '',
    main_technician_id: job.main_technician_id || '',
    sms_consent: true,
    sms_reminder_enabled: true,
    sms_recipient_phone: job.sms_recipient_phone || job.phone || '',
    viewers: (() => {
      const installerIds = Array.isArray(job.installer_ids)
        ? normalizeInstallerIds(job.installer_ids)
        : getLegacyInstallerSuggestionIds(job);
      return profiles
        .filter((person) => installerIds.includes(String(person.id)) && String(person.id) !== String(job.main_technician_id || ''))
        .map((person) => person.id);
    })(),
    installers_confirmed: Array.isArray(job.installer_ids),
  });
}



function runInBackground(task, label) {
  Promise.resolve()
    .then(task)
    .catch((error) => {
      console.error(label, error?.message || error);
    });
}

function normalizeJobText(value) {
  return String(value || '').trim();
}

async function syncContractorNip({ supabase, contractorId, nip }) {
  const normalizedContractorId = normalizeJobText(contractorId);
  const normalizedNip = normalizeJobText(nip);
  if (!supabase || typeof supabase.rpc !== 'function' || !normalizedContractorId || !normalizedNip) return null;

  const { data, error } = await supabase.rpc('save_job_contractor_nip', {
    p_contractor_id: normalizedContractorId,
    p_nip: normalizedNip,
  });
  if (error) throw error;
  return data;
}

function mergeContractorSnapshotIntoForm(form = {}, contractor = {}) {
  const nextForm = { ...form };
  if (contractor?.id) nextForm.contractor_id = contractor.id;
  if (!normalizeJobText(nextForm.email) && normalizeJobText(contractor?.email)) nextForm.email = normalizeJobText(contractor.email);
  if (!normalizeJobText(nextForm.phone) && normalizeJobText(contractor?.phone)) nextForm.phone = normalizeJobText(contractor.phone);
  if (!normalizeJobText(nextForm.nip) && normalizeJobText(contractor?.nip)) nextForm.nip = normalizeJobText(contractor.nip);
  if (!normalizeJobText(nextForm.city) && normalizeJobText(contractor?.city)) nextForm.city = normalizeJobText(contractor.city);
  if (!normalizeJobText(nextForm.street) && normalizeJobText(contractor?.street)) nextForm.street = normalizeJobText(contractor.street);
  return nextForm;
}

async function createContractorFromJobForm({ supabase, form }) {
  if (!supabase || typeof supabase.rpc !== 'function') return null;
  const companyName = normalizeJobText(form.client);
  if (!companyName) return null;

  const { data, error } = await supabase.rpc('admin_upsert_contractor', {
    p_id: null,
    p_company_name: companyName,
    p_contact_person: null,
    p_phone: normalizeJobText(form.phone) || null,
    p_email: normalizeJobText(form.email) || null,
    p_city: normalizeJobText(form.city) || null,
    p_street: normalizeJobText(form.street) || null,
    p_notes: 'Utworzono automatycznie z nowego montażu.',
    p_nip: normalizeJobText(form.nip) || null,
    p_is_active: true,
  });

  if (error) throw error;
  return data || null;
}

async function createContractorFromWorkerJobForm({ supabase, form }) {
  if (!supabase || typeof supabase.rpc !== 'function') return null;
  const companyName = normalizeJobText(form.client);
  if (!companyName) return null;

  const { data, error } = await supabase.rpc('worker_create_or_get_contractor_for_job', {
    p_company_name: companyName,
    p_phone: normalizeJobText(form.phone) || null,
    p_email: normalizeJobText(form.email) || null,
    p_city: normalizeJobText(form.city) || null,
    p_street: normalizeJobText(form.street) || null,
  });

  if (error) throw error;
  return data || null;
}

async function resolveJobFormForSave({ supabase, form = {}, contractors = [], isAdmin = false }) {
  if (!isAdmin) return { ...form };

  const linked = applyAutoLinkedContractorToJobForm(form, contractors).form;
  if (normalizeJobText(linked.contractor_id)) return linked;

  const createdContractor = await createContractorFromJobForm({ supabase, form: linked });
  return createdContractor?.id ? mergeContractorSnapshotIntoForm(linked, createdContractor) : linked;
}

async function resolveEditedJobFormForSave({ supabase, form = {}, contractors = [], existingJob = null }) {
  const existingContractorId = normalizeJobText(existingJob?.contractor_id);
  const requestedContractorId = normalizeJobText(form.contractor_id);
  const seeded = requestedContractorId
    ? { ...form }
    : existingContractorId
      ? { ...form, contractor_id: existingContractorId }
      : { ...form };

  if (normalizeJobText(seeded.contractor_id)) return seeded;

  // WAWIS 14.14: klient o tej samej nazwie nie jest przypisywany po cichu — pytamy przed zapisem.
  await checkWorkerSameNameClient({ supabase, form: seeded });
  const linked = applyAutoLinkedContractorToJobForm(seeded, contractors).form;
  if (normalizeJobText(linked.contractor_id)) return linked;

  const contractor = await createContractorFromWorkerJobForm({ supabase, form: linked });
  return contractor?.id ? mergeContractorSnapshotIntoForm(linked, contractor) : linked;
}

async function resolveNewJobFormForSave({ supabase, form = {}, contractors = [], isAdmin = false }) {
  if (isAdmin) {
    return resolveJobFormForSave({ supabase, form, contractors, isAdmin: true });
  }

  const workerForm = {
    ...form,
    contractor_id: '',
    admin_note: '',
    main_technician_id: form.main_technician_id || '',
    viewers: [...new Set((form.viewers || []).filter(Boolean))],
    status: normalizeWorkerCreateStatus(form.status),
  };
  // WAWIS 14.14: klient o tej samej nazwie nie jest przypisywany po cichu — pytamy przed zapisem.
  await checkWorkerSameNameClient({ supabase, form: workerForm });
  const contractor = await createContractorFromWorkerJobForm({ supabase, form: workerForm });
  return contractor?.id ? mergeContractorSnapshotIntoForm(workerForm, contractor) : workerForm;
}

// 15.16: numer telefonu obowiązkowy przy nowym montażu (to samo sprawdzenie co w contractors.js).
const CLIENT_PHONE_REQUIRED_MESSAGE = 'Podaj numer telefonu klienta (np. 600 100 200). Bez numeru nie zapiszemy nowego klienta ani montażu.';

function hasClientPhone(value) {
  const raw = String(value ?? '').trim();
  if (!raw || !/^[0-9+()\s./-]+$/.test(raw)) return false;
  return raw.replace(/\D+/g, '').length >= 9;
}

function requireClientPhone(value) {
  if (!hasClientPhone(value)) throw new Error(CLIENT_PHONE_REQUIRED_MESSAGE);
}

// 15.16: numer telefonu obowiązkowy przy nowym montażu. Administrator może wybrać klienta z katalogu — wtedy
// bierzemy jego numer, jeśli w formularzu nie wpisano innego (montaż i przypomnienia SMS dostają ten numer).
function withRequiredClientPhone(form = {}, contractors = [], isAdmin = false) {
  const typed = normalizeJobText(form.phone);
  if (typed) {
    requireClientPhone(typed);
    return form;
  }
  if (isAdmin) {
    const linkedId = normalizeJobText(applyAutoLinkedContractorToJobForm(form, contractors).form.contractor_id);
    const linked = linkedId ? contractors.find((item) => String(item?.id || '') === linkedId) : null;
    const contractorPhone = normalizeJobText(linked?.phone);
    if (hasClientPhone(contractorPhone)) return { ...form, phone: contractorPhone };
  }
  throw new Error(CLIENT_PHONE_REQUIRED_MESSAGE);
}

export async function addJobRecord({
  supabase,
  profile,
  form,
  contractors = [],
  isAdmin = false,
  normalizeStatus,
  createNotification,
  sendAssignmentPushFn,
}) {
  if (!supabase || !profile) return;
  if (!form.client.trim()) throw new Error('Podaj klienta.');
  if (!form.city.trim()) throw new Error('Podaj miejscowość.');
  if (!form.street.trim()) throw new Error('Podaj ulicę.');
  // 15.16: nowy montaż tylko z numerem telefonu klienta (wpisanym albo z wybranego klienta z katalogu).
  form = withRequiredClientPhone(form, contractors, isAdmin);

  const resolvedForm = await resolveNewJobFormForSave({ supabase, form, contractors, isAdmin });
  const deviceFields = serializeJobDevicesToFields(resolvedForm);

  const jobPayload = {
    title: resolvedForm.client.trim(),
    client: resolvedForm.client.trim(),
    email: resolvedForm.email.trim(),
    phone: resolvedForm.phone.trim(),
    city: resolvedForm.city.trim(),
    street: resolvedForm.street.trim(),
    location: `${resolvedForm.city.trim()}, ${resolvedForm.street.trim()}`,
    status: isAdmin ? normalizeStatus(resolvedForm.status) : normalizeWorkerCreateStatus(form.status),
    installation_date: resolvedForm.installation_date || null,
    admin_note: isAdmin ? (resolvedForm.admin_note.trim() || null) : null,
    created_by: profile.id,
    main_technician_id: resolvedForm.main_technician_id || null,
    sms_consent: true,
    sms_reminder_enabled: true,
    sms_recipient_phone: resolvedForm.phone.trim() || null,
    contractor_id: resolvedForm.contractor_id || null,
    contractor_address_id: resolvedForm.contractor_address_id && resolvedForm.contractor_address_id !== '__custom__'
      ? resolvedForm.contractor_address_id
      : null,
    device_model: deviceFields.device_model || null,
    device_serial_number: deviceFields.device_serial_number || null,
    installer_ids: getAssignedUserIdsFromForm(resolvedForm),
  };

  const createdJob = await insertJobIdempotently({
    supabase,
    payload: jobPayload,
    operationId: form.create_operation_id || resolvedForm.create_operation_id,
    selectFields: 'id, status',
  });

  // Od tego miejsca rekord jobs już istnieje. Błędy etapów pobocznych nie mogą
  // zostać zgłoszone jako błąd całego formularza, bo ponowne "Zapisz" mogłoby
  // utworzyć drugi montaż. Zwracamy ID oraz jawne ostrzeżenia etapów dodatkowych.
  const postCreateWarnings = [];
  if (normalizeJobText(resolvedForm.contractor_id) && normalizeJobText(resolvedForm.nip)) {
    try {
      await syncContractorNip({
        supabase,
        contractorId: resolvedForm.contractor_id,
        nip: resolvedForm.nip,
      });
    } catch (nipError) {
      postCreateWarnings.push({
        phase: 'contractor_nip',
        message: 'Montaż został zapisany, ale NIP klienta nie został zapisany. Spróbuj ponownie z edycji klienta.',
        error: String(nipError?.message || nipError || ''),
      });
    }
  }
  const selectedUsers = [...new Set([profile.id, ...getAssignedUserIdsFromForm(resolvedForm)])];
  let accessConfirmed = true;

  if (selectedUsers.length) {
    try {
      const { error: accessError } = await supabase.from('job_access').insert(
        selectedUsers.map((userId) => ({ job_id: createdJob.id, user_id: userId })),
      );
      if (accessError) throw accessError;
    } catch (accessError) {
      accessConfirmed = false;
      postCreateWarnings.push({
        phase: 'job_access',
        message: 'Nie udało się potwierdzić przypisania monterów. Otwórz zapisany montaż i ustaw przypisania ponownie.',
        error: String(accessError?.message || accessError || ''),
      });
    }

    if (accessConfirmed) {
      for (const userId of selectedUsers) {
        if (userId == profile.id) continue;
        try {
          await createNotification({
            userId,
            title: 'Nowe',
            body: `Dodano nowe zlecenie: ${resolvedForm.client.trim()}`,
            linkJobId: createdJob.id,
          });
        } catch (notificationError) {
          postCreateWarnings.push({
            phase: 'notification',
            user_id: userId,
            message: 'Nie udało się wysłać jednego z powiadomień w aplikacji.',
            error: String(notificationError?.message || notificationError || ''),
          });
        }
      }
    }
  }

  const assignedUserIds = getAssignedUserIdsFromForm(resolvedForm).filter((userId) => userId !== profile.id);
  if (accessConfirmed && assignedUserIds.length && shouldSendAssignmentPushForInstallationDate(resolvedForm.installation_date)) {
    try {
      await sendAssignmentPushFn?.({ newUserIds: assignedUserIds, jobId: createdJob.id });
    } catch (pushError) {
      postCreateWarnings.push({
        phase: 'push',
        message: 'Nie udało się wysłać powiadomienia PUSH o przypisaniu monterów.',
        error: String(pushError?.message || pushError || ''),
      });
    }
  }

  return {
    ...createdJob,
    access_confirmed: accessConfirmed,
    post_create_warnings: postCreateWarnings,
  };
}


function normalizeEditText(value) {
  return String(value ?? '').trim();
}

function valuesMatch(left, right) {
  return JSON.stringify(left ?? null) === JSON.stringify(right ?? null);
}

export function buildJobEditChangeSet({ form = {}, baseJob = {}, isAdmin = false, normalizeStatus, includeDeviceChanges = true }) {
  const fields = {};
  const expected = {};
  const add = (field, nextValue, baseValue) => {
    fields[field] = nextValue;
    expected[field] = baseValue ?? null;
  };

  const nextClient = normalizeEditText(form.client);
  const baseClient = normalizeEditText(baseJob.client || baseJob.title);
  if (nextClient !== baseClient) {
    add('client', nextClient, baseJob.client);
    add('title', nextClient, baseJob.title);
  }

  const nextEmail = normalizeEditText(form.email);
  if (nextEmail !== normalizeEditText(baseJob.email)) add('email', nextEmail, baseJob.email);

  const nextPhone = normalizeEditText(form.phone);
  const baseFormPhone = normalizeEditText(baseJob.sms_recipient_phone || baseJob.phone);
  if (nextPhone !== baseFormPhone) {
    add('phone', nextPhone, baseJob.phone);
    add('sms_recipient_phone', nextPhone || null, baseJob.sms_recipient_phone);
  }

  const nextCity = normalizeEditText(form.city);
  const nextStreet = normalizeEditText(form.street);
  const cityChanged = nextCity !== normalizeEditText(baseJob.city);
  const streetChanged = nextStreet !== normalizeEditText(baseJob.street);
  if (cityChanged) add('city', nextCity, baseJob.city);
  if (streetChanged) add('street', nextStreet, baseJob.street);
  if (cityChanged || streetChanged) add('location', `${nextCity}, ${nextStreet}`, baseJob.location);

  const nextStatus = normalizeStatus(form.status);
  if (nextStatus !== normalizeStatus(baseJob.status)) add('status', nextStatus, baseJob.status);

  const nextInstallationDate = normalizeEditText(form.installation_date) || null;
  const baseInstallationDate = normalizeEditText(baseJob.installation_date) || null;
  if (!valuesMatch(nextInstallationDate, baseInstallationDate)) add('installation_date', nextInstallationDate, baseJob.installation_date);

  const nextContractorId = normalizeEditText(form.contractor_id) || null;
  const baseContractorId = normalizeEditText(baseJob.contractor_id) || null;
  if (!valuesMatch(nextContractorId, baseContractorId)) add('contractor_id', nextContractorId, baseJob.contractor_id);

  if (Object.prototype.hasOwnProperty.call(form, 'contractor_address_id') || Object.prototype.hasOwnProperty.call(baseJob, 'contractor_address_id')) {
    const rawAddressId = normalizeEditText(form.contractor_address_id);
    const nextAddressId = rawAddressId && rawAddressId !== '__new__' ? rawAddressId : null;
    const baseAddressId = normalizeEditText(baseJob.contractor_address_id) || null;
    if (!valuesMatch(nextAddressId, baseAddressId)) add('contractor_address_id', nextAddressId, baseJob.contractor_address_id);
  }

  // Dedicated Tabliczki wizard owns device writes; normal admin mobile edit only saves client/job fields.
  if (includeDeviceChanges) {
    const deviceFields = serializeJobDevicesToFields(form);
    const nextDeviceModel = normalizeEditText(deviceFields.device_model) || null;
    const nextDeviceSerial = normalizeEditText(deviceFields.device_serial_number) || null;
    const baseDeviceModel = normalizeEditText(baseJob.device_model) || null;
    const baseDeviceSerial = normalizeEditText(baseJob.device_serial_number) || null;
    if (!valuesMatch(nextDeviceModel, baseDeviceModel)) add('device_model', nextDeviceModel, baseJob.device_model);
    if (!valuesMatch(nextDeviceSerial, baseDeviceSerial)) add('device_serial_number', nextDeviceSerial, baseJob.device_serial_number);
  }

  if (isAdmin) {
    const nextAdminNote = normalizeEditText(form.admin_note) || null;
    const baseAdminNote = normalizeEditText(baseJob.admin_note) || null;
    if (!valuesMatch(nextAdminNote, baseAdminNote)) add('admin_note', nextAdminNote, baseJob.admin_note);

    const nextMainTechnician = normalizeEditText(form.main_technician_id) || null;
    const baseMainTechnician = normalizeEditText(baseJob.main_technician_id) || null;
    if (!valuesMatch(nextMainTechnician, baseMainTechnician)) add('main_technician_id', nextMainTechnician, baseJob.main_technician_id);
  }

  return { fields, expected };
}

// WAWIS 14.96 (decyzja właściciela 24.11.2026): bez internetu pracownik może zapisać DANE KONTAKTOWE
// klienta (nazwa, telefon, e-mail, miejscowość, ulica). Zmiana trafia do kolejki offline i jest wysyłana
// tą samą funkcją serwera co zwykła edycja (save_job_concurrent_v1168: kontrola równoległej zmiany,
// ponowna wysyłka tej samej wartości jest bezpieczna). Urządzenia, tabliczki, zdjęcia i pozostałe pola
// nadal wymagają internetu (decyzja 13.66).
// 14.98 (decyzja właściciela 24.11.2026): także data montażu i notatka administratora (admin_note tylko administrator —
// buildJobEditChangeSet dodaje to pole wyłącznie dla administratora).
export const OFFLINE_CONTACT_FIELDS = Object.freeze(['client', 'title', 'email', 'phone', 'sms_recipient_phone', 'city', 'street', 'location', 'installation_date', 'admin_note']);

export function buildOfflineContactChange({ form = {}, baseJob = {}, isAdmin = false, normalizeStatus, baseNip = '' }) {
  const { fields, expected } = buildJobEditChangeSet({
    form, baseJob, isAdmin, normalizeStatus, includeDeviceChanges: !isAdmin,
  });
  const blocked = Object.keys(fields).filter((key) => !OFFLINE_CONTACT_FIELDS.includes(key));
  if (normalizeEditText(form.nip) !== normalizeEditText(baseNip)) blocked.push('nip');
  if (Array.isArray(form.pending_nameplate_photos) && form.pending_nameplate_photos.length) blocked.push('photos');
  if (form.pending_qr_stickers && Object.keys(form.pending_qr_stickers).length) blocked.push('qr_stickers');
  if (!isAdmin) {
    const expectedInstallerIds = Array.isArray(baseJob.installer_ids) ? normalizeInstallerIds(baseJob.installer_ids) : null;
    const baselineInstallerIds = expectedInstallerIds ?? getLegacyInstallerSuggestionIds(baseJob);
    if (!valuesMatch(getAssignedUserIdsFromForm(form), baselineInstallerIds)) blocked.push('installer_ids');
  }
  return {
    fields,
    expected,
    blocked,
    changed: Object.keys(fields).length > 0,
    contactOnly: Object.keys(fields).length > 0 && blocked.length === 0,
  };
}

// 14.96: wysyłka zmiany danych kontaktowych z kolejki offline.
export async function saveJobContactPatch({ supabase, jobId, fields = {}, expected = {} }) {
  return saveJobConcurrentPatch({ supabase, editingJobId: jobId, fields, expected });
}

async function saveJobConcurrentPatch({
  supabase,
  editingJobId,
  fields = {},
  expected = {},
  installerIds = null,
  expectedInstallerIds = null,
  updateInstallers = false,
}) {
  if (!supabase || !editingJobId) return null;
  if (!Object.keys(fields).length && !updateInstallers) {
    return { id: editingJobId, installer_ids: expectedInstallerIds };
  }

  const { data, error } = await supabase.rpc('save_job_concurrent_v1168', {
    p_id: editingJobId,
    p_fields: fields,
    p_expected: expected,
    p_installer_ids: updateInstallers ? installerIds : null,
    p_expected_installer_ids: updateInstallers ? expectedInstallerIds : null,
    p_update_installers: Boolean(updateInstallers),
  });
  if (error) throw error;
  return data || { id: editingJobId, installer_ids: installerIds };
}

// WAWIS 13.85: dane klienta uzupełnione w protokole (imię i nazwisko, e-mail). Ten sam zapis z kontrolą
// równoległej edycji co formularz montażu; trigger bazy (v1089) przenosi zmianę do karty kontrahenta.
export async function saveJobClientContact({ supabase, job, client, email }) {
  const jobId = normalizeJobText(job?.id);
  if (!supabase || !jobId) return null;
  const fields = {};
  const expected = {};
  const nextClient = normalizeEditText(client);
  const nextEmail = normalizeEditText(email);
  if (nextClient && nextClient !== normalizeEditText(job?.client || job?.title)) {
    fields.client = nextClient;
    expected.client = job?.client ?? null;
    fields.title = nextClient;
    expected.title = job?.title ?? null;
  }
  if (nextEmail !== normalizeEditText(job?.email)) {
    fields.email = nextEmail;
    expected.email = job?.email ?? null;
  }
  if (!Object.keys(fields).length) return { changed: false, patch: {} };
  await saveJobConcurrentPatch({ supabase, editingJobId: jobId, fields, expected });
  return { changed: true, patch: fields };
}

export async function saveEditedJobRecord({
  supabase,
  editingJobId,
  form,
  baseJob = null,
  contractors = [],
  isAdmin = false,
  jobs = [],
  normalizeStatus,
  sendAssignmentPushFn,
}) {
  if (!supabase || !editingJobId) return null;
  if (!form.client.trim()) throw new Error('Podaj klienta.');
  if (!form.city.trim()) throw new Error('Podaj miejscowość.');
  if (!form.street.trim()) throw new Error('Podaj ulicę.');

  const originalJob = baseJob || jobs.find((job) => String(job?.id) === String(editingJobId)) || {};
  const resolvedForm = await resolveEditedJobFormForSave({
    supabase,
    form,
    contractors,
    existingJob: originalJob,
  });
  if (normalizeJobText(resolvedForm.contractor_id) && normalizeJobText(resolvedForm.nip)) {
    await syncContractorNip({
      supabase,
      contractorId: resolvedForm.contractor_id,
      nip: resolvedForm.nip,
    });
  }

  const { fields, expected } = buildJobEditChangeSet({
    form: resolvedForm,
    baseJob: originalJob,
    isAdmin,
    normalizeStatus,
    includeDeviceChanges: !isAdmin,
  });

  const expectedInstallerIds = Array.isArray(originalJob.installer_ids)
    ? normalizeInstallerIds(originalJob.installer_ids)
    : null;
  const baselineInstallerIds = expectedInstallerIds ?? getLegacyInstallerSuggestionIds(originalJob);
  const nextInstallerIds = getAssignedUserIdsFromForm(resolvedForm);
  const installerSelectionChanged = !valuesMatch(nextInstallerIds, baselineInstallerIds);
  // Admin no longer edits installers in this mobile modal; never mutate hidden assignments.
  const updateInstallers = !isAdmin && (expectedInstallerIds !== null
    ? installerSelectionChanged
    : Boolean(resolvedForm.installers_confirmed || installerSelectionChanged));

  const previousAssignedUserIds = expectedInstallerIds ?? getAssignedUserIdsFromJob(originalJob);
  const newlyAssignedUserIds = updateInstallers
    ? nextInstallerIds.filter((userId) => !previousAssignedUserIds.includes(userId))
    : [];

  const result = await saveJobConcurrentPatch({
    supabase,
    editingJobId,
    fields,
    expected,
    installerIds: nextInstallerIds,
    expectedInstallerIds,
    updateInstallers,
  });

  if (newlyAssignedUserIds.length && shouldSendAssignmentPushForInstallationDate(resolvedForm.installation_date)) {
    runInBackground(async () => {
      await Promise.allSettled([
        sendAssignmentPushFn?.({ newUserIds: newlyAssignedUserIds, jobId: editingJobId }),
      ].filter(Boolean));
    }, 'saveEditedJobRecord background notifications failed');
  }

  return {
    ...(result || {}),
    jobId: editingJobId,
    newlyAssignedUserIds,
    installer_ids: updateInstallers ? nextInstallerIds : expectedInstallerIds,
  };
}

export function buildDeviceFieldsChange({ form = {}, baseJob = {} }) {
  const originalJob = baseJob || {};
  const deviceFields = serializeJobDevicesToFields(form);
  const fields = {};
  const expected = {};
  const nextModel = normalizeEditText(deviceFields.device_model) || null;
  const nextSerial = normalizeEditText(deviceFields.device_serial_number) || null;
  const baseModel = normalizeEditText(originalJob.device_model) || null;
  const baseSerial = normalizeEditText(originalJob.device_serial_number) || null;

  if (!valuesMatch(nextModel, baseModel)) {
    fields.device_model = nextModel;
    expected.device_model = originalJob.device_model ?? null;
  }
  if (!valuesMatch(nextSerial, baseSerial)) {
    fields.device_serial_number = nextSerial;
    expected.device_serial_number = originalJob.device_serial_number ?? null;
  }
  return { fields, expected, changed: Object.keys(fields).length > 0 };
}

export async function saveJobDeviceSerialsRecord({
  supabase,
  editingJobId,
  form,
  baseJob = null,
}) {
  if (!supabase || !editingJobId) return null;
  const { fields, expected } = buildDeviceFieldsChange({ form, baseJob });
  return saveJobDeviceFieldsPatch({ supabase, jobId: editingJobId, fields, expected });
}

// 14.97: zapis modeli i numerów seryjnych (tekst) — wspólny dla zapisu online i kolejki offline.
export async function saveJobDeviceFieldsPatch({ supabase, jobId, fields = {}, expected = {} }) {
  const editingJobId = jobId;
  if (!supabase || !editingJobId) return null;
  try {
    const result = await saveJobConcurrentPatch({
      supabase,
      editingJobId,
      fields,
      expected,
    });
    return { ...(result || {}), jobId: editingJobId };
  } catch (conflictError) {
    // Serwer porównuje cały tekst device_model / device_serial_number.
    // Jeśli zapisano już wcześniejszą porcję tabliczek, lokalny snapshot bywa
    // przestarzały mimo braku drugiego edytora. Ponownie pobierz źródło prawdy,
    // scal tylko niekolidujące wiersze i wykonaj ponowny atomowy CAS.
    if (!/JOB_EDIT_CONFLICT:/i.test(String(conflictError?.message || ''))) throw conflictError;
    const { data: currentJob, error: loadError } = await supabase
      .from('jobs')
      .select('device_model,device_serial_number')
      .eq('id', editingJobId)
      .maybeSingle();
    if (loadError || !currentJob) throw conflictError;

    const reconciled = reconcileConcurrentDevicePatch({ fields, expected, current: currentJob });
    if (!reconciled) throw conflictError; // Rzeczywisty konflikt: nic nie nadpisujemy.

    const result = await saveJobConcurrentPatch({
      supabase,
      editingJobId,
      fields: reconciled.fields,
      expected: reconciled.expected,
    });
    return { ...(result || {}), jobId: editingJobId };
  }
}


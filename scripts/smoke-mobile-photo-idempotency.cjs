const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { pathToFileURL } = require('url');

const root = path.resolve(__dirname, '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8').replace(/\r\n/g, '\n');

(async () => {
  const queueSource = read('src/mobile791/modules/photo-offline-queue.js');
  const photosSource = read('src/mobile791/modules/photos.js');
  const requirementsSource = read('src/mobile791/modules/nameplate-requirements.js');
  const actionsSource = read('src/mobile791/hooks/useSelectedJobActions.js');
  const appSource = read('src/mobile791/App.jsx');
  const migrationSource = read('supabase/migrations/archive/photo-upload-idempotency-v8.82.sql');

  const queueVersion = Number(queueSource.match(/const DB_VERSION = (\d+);/)?.[1] || 0);
  assert(queueVersion >= 2, 'Kolejka IndexedDB nie zachowuje migracji identyfikatorów uploadu z wersji 2.');
  assert(queueSource.includes("ensureIndex(store, 'upload_key', 'upload_key')"), 'Brak indeksu stałego identyfikatora uploadu.');
  assert(queueSource.includes('file_fingerprint'), 'Kolejka nie przechowuje odcisku pliku.');
  assert(queueSource.includes('planned_storage_path'), 'Kolejka nie przechowuje stałej ścieżki wysyłki.');
  assert(photosSource.includes('activePhotoUploadPromises'), 'Brak blokady równoległego wysyłania tego samego zdjęcia.');
  assert(photosSource.includes('findExistingServerPhotoForQueuedPhoto'), 'Brak kontroli serwera przed ponownym uploadem.');
  assert(photosSource.includes('reconcileQueuedPhotoFromServer'), 'Brak uzgodnienia lokalnego błędu z poprawnym zdjęciem serwerowym.');
  assert(photosSource.includes('findLegacyServerNameplate'), 'Brak naprawy starych wpisów kolejki z wersji 8.81.');
  assert(photosSource.includes('prepareJobDocumentationPhotoIdentities'), 'C8: brak przygotowania tożsamości tabliczki przed uploadem.');
  assert(photosSource.includes('serverPhotoMatchesDocumentationIdentity'), 'C8: brak dopasowania dokładnej ścieżki pliku.');
  assert(actionsSource.includes('documents: preparedPendingDocuments'), 'C8: upload musi używać przygotowanych tożsamości.');
  assert(actionsSource.includes('uploadedPaths.has(String(identity.plannedStoragePath))'), 'C8: ponowienie nie może wysyłać ponownie ścieżki potwierdzonej w bieżącym uploadzie.');
  assert(actionsSource.includes('verifyNameplatesWithRecovery'), 'C8: weryfikacja musi ponowić odczyt po timeout zamiast uznać zdjęcie za brakujące.');
  assert(actionsSource.includes("verifyPendingNameplatesWithRecovery(editingJobId, preparedPendingDocuments, 'upload-timeout')"), 'C8: timeout musi sprawdzać przygotowane tożsamości.');
  assert(
    photosSource.includes("queuedPhoto = { ...queuedPhoto, upload_status: record.upload_status || queuedPhoto.upload_status };"),
    'Worker kolejki musi zachować status przejętego rekordu do uzgodnienia starej tabliczki z serwerem.',
  );
  // 15.29: przerwany przebieg kolejki oddaje przejęte zdjęcie (bez 3 min „Wysyłanie”), a odtworzenie kolejki
  // uzgadnia starą tabliczkę według statusu zapisanego w kolejce. Zachowanie sprawdza mobile-photo-queue-claim-release-v1529.
  assert(queueSource.includes('export async function releasePhotoQueueItemClaim('), '15.29: brak zwalniania przejętego zdjęcia.');
  assert(queueSource.includes("String(current.lease_until || '') !== String(claimedRecord.lease_until)"), '15.29: zwolnienie musi dotyczyć tylko własnego przejęcia.');
  assert((photosSource.match(/await releaseClaim\(\); break;/g) || []).length >= 4, '15.29: każde przerwanie po przejęciu zdjęcia musi je zwolnić.');
  assert(photosSource.includes('queuedPhoto: { ...photo, upload_status: record.upload_status || photo.upload_status },'), '15.29: odtworzenie kolejki musi uzgadniać tabliczkę według statusu z kolejki.');
  assert(photosSource.includes('new Map(queuedCandidates.map((photo) => [String(photo.id), photo]))'), 'Brak deduplikacji identycznych zdjęć przed zapisem kolejki.');
  assert(requirementsSource.includes('priority = isNameplatePhotoReady(photo)'), 'Poprawna tabliczka serwerowa nie ma pierwszeństwa nad lokalnym błędem.');

  // 10.86 / F5: restore nadal musi uzgadniać kolejkę z Supabase, ale teraz
  // dodatkowo ma obowiązkowy guard bieżącej generacji sesji. Testujemy kontrakt
  // wywołania zamiast kruchej kolejności sąsiadujących linii argumentów.
  const restoreStart = appSource.indexOf('await restorePersistedJobPhotos({');
  const restoreEnd = appSource.indexOf('});', restoreStart);
  const restoreCall = appSource.slice(restoreStart, restoreEnd + 3);
  assert(restoreStart >= 0, 'Brak odtwarzania kolejki zdjęć.');
  assert(restoreCall.includes('supabase,'), 'Odtwarzanie kolejki nie uzgadnia już danych z Supabase.');
  assert(restoreCall.includes('supabaseUrl,'), 'Odtwarzanie kolejki nie ma adresu Supabase do uzgadniania zdjęć.');
  assert(restoreCall.includes('profile: currentProfile,'), 'Odtwarzanie kolejki nie używa aktualnego właściciela sesji.');
  assert(restoreCall.includes('isSessionCurrent: isQueueSessionCurrent,'), 'F5: odtwarzanie kolejki nie ma guardu generacji sesji.');
  assert(restoreCall.includes('setJobs,'), 'Odtwarzanie kolejki nie aktualizuje listy zleceń po uzgodnieniu.');
  assert(restoreCall.includes('setSelectedJob,'), 'Odtwarzanie kolejki nie aktualizuje otwartego zlecenia po uzgodnieniu.');

  const resumeStart = appSource.indexOf('await resumePersistedPhotoUploads({');
  const resumeEnd = appSource.indexOf('});', resumeStart);
  const resumeCall = appSource.slice(resumeStart, resumeEnd + 3);
  assert(resumeStart >= 0, 'Brak wznowienia wysyłki zdjęć.');
  assert(resumeCall.includes('supabase,'), 'Wznawianie kolejki nie korzysta z Supabase.');
  assert(resumeCall.includes('profile: currentProfile,'), 'Wznawianie kolejki nie używa aktualnego właściciela sesji.');
  assert(resumeCall.includes('isSessionCurrent: isQueueSessionCurrent,'), 'F5: wznawianie kolejki nie ma guardu generacji sesji.');

  assert(migrationSource.includes('create unique index if not exists photos_storage_path_unique_v882'), 'Brak unikalności ścieżki zdjęcia po stronie Supabase.');

  const photosModule = await import(pathToFileURL(path.join(root, 'src/mobile791/modules/photos.js')).href);
  const sameBytesA = new File([Buffer.from('wawis-identyczne-zdjecie')], 'tabliczka-a.jpg', { type: 'image/jpeg', lastModified: 1 });
  const sameBytesB = new File([Buffer.from('wawis-identyczne-zdjecie')], 'inna-nazwa.jpg', { type: 'image/jpeg', lastModified: 999 });
  const otherBytes = new File([Buffer.from('wawis-inne-zdjecie')], 'tabliczka-b.jpg', { type: 'image/jpeg', lastModified: 1 });
  const metadata = { photo_kind: 'nameplate', device_index: 1, unit_ref: 'jz' };

  const first = await photosModule.createPhotoUploadIdentity({ file: sameBytesA, jobId: 'job-1', metadata });
  const duplicate = await photosModule.createPhotoUploadIdentity({ file: sameBytesB, jobId: 'job-1', metadata });
  const changedFile = await photosModule.createPhotoUploadIdentity({ file: otherBytes, jobId: 'job-1', metadata });
  const otherUnit = await photosModule.createPhotoUploadIdentity({ file: sameBytesA, jobId: 'job-1', metadata: { ...metadata, unit_ref: 'jw-1' } });

  assert.strictEqual(first.fileFingerprint, duplicate.fileFingerprint, 'Odcisk identycznych bajtów powinien być taki sam.');
  assert.strictEqual(first.uploadKey, duplicate.uploadKey, 'Identyczne zdjęcie tej samej tabliczki powinno dostać ten sam identyfikator uploadu.');
  assert.strictEqual(first.localId, duplicate.localId, 'Identyczne zdjęcie nie może tworzyć drugiego rekordu lokalnego.');
  assert.notStrictEqual(first.uploadKey, changedFile.uploadKey, 'Inne zdjęcie powinno dostać inny identyfikator.');
  assert.notStrictEqual(first.uploadKey, otherUnit.uploadKey, 'To samo zdjęcie przypisane do innej jednostki powinno mieć osobny identyfikator.');

  const previousFile = new File([Buffer.from('poprzednia-tabliczka')], 'previous.jpg', { type: 'image/jpeg', lastModified: 1 });
  const replacementFile = new File([Buffer.from('zastepcza-tabliczka')], 'replacement.jpg', { type: 'image/jpeg', lastModified: 2 });
  const [previousDocument] = await photosModule.prepareJobDocumentationPhotoIdentities({
    jobId: 'job-c8',
    documents: [{ file: previousFile, deviceIndex: 0, unitRef: 'jz', serialNumber: 'SN-1' }],
  });
  const [replacementDocument] = await photosModule.prepareJobDocumentationPhotoIdentities({
    jobId: 'job-c8',
    documents: [{ file: replacementFile, deviceIndex: 0, unitRef: 'jz', serialNumber: 'SN-1' }],
  });

  assert.notStrictEqual(
    previousDocument.uploadIdentity.plannedStoragePath,
    replacementDocument.uploadIdentity.plannedStoragePath,
    'C8: podmieniony plik tej samej jednostki musi mieć inną ścieżkę.',
  );
  assert.strictEqual(
    photosModule.serverPhotoMatchesDocumentationIdentity(
      { storage_path: previousDocument.uploadIdentity.plannedStoragePath },
      replacementDocument,
    ),
    false,
    'C8: wcześniejszy plik tej samej jednostki nie może potwierdzić podmiany.',
  );
  assert.strictEqual(
    photosModule.serverPhotoMatchesDocumentationIdentity(
      { storage_path: replacementDocument.uploadIdentity.plannedStoragePath },
      replacementDocument,
    ),
    true,
    'C8: dokładnie podmieniony plik ma zostać rozpoznany.',
  );

  const preparedPair = await photosModule.prepareJobDocumentationPhotoIdentities({
    jobId: 'job-c8-partial',
    documents: [
      { file: replacementFile, deviceIndex: 0, unitRef: 'jz', serialNumber: 'OUT-1' },
      { file: sameBytesA, deviceIndex: 0, unitRef: 'jw-1', serialNumber: 'IN-1' },
    ],
  });
  const oneServerPhoto = [{ storage_path: preparedPair[0].uploadIdentity.plannedStoragePath }];
  assert.strictEqual(
    preparedPair.every((document) => oneServerPhoto.some((photo) => photosModule.serverPhotoMatchesDocumentationIdentity(photo, document))),
    false,
    'C8: częściowo wysłany komplet nie może zostać uznany za w pełni potwierdzony.',
  );

  const requirementsModule = await import(pathToFileURL(path.join(root, 'src/mobile791/modules/nameplate-requirements.js')).href);
  const remotePhoto = {
    id: 'server-photo',
    job_id: 'job-1',
    storage_path: 'job-1/nameplates/device-1_jz_SN_server.jpg',
    created_at: '2026-07-30T05:00:00.000Z',
    upload_status: 'uploaded',
  };
  const newerLocalError = {
    id: 'local-photo-upload-error',
    job_id: 'job-1',
    photo_kind: 'nameplate',
    device_index: 1,
    unit_ref: 'jz',
    created_at: '2026-07-30T05:05:00.000Z',
    upload_status: 'error',
    image_url: 'blob:local-error',
  };
  const preferred = requirementsModule.getLatestNameplatePhotoForUnit([remotePhoto, newerLocalError], 1, 'jz');
  assert.strictEqual(preferred.id, 'server-photo', 'Poprawna tabliczka serwerowa musi wygrać z nowszym lokalnym błędem.');
  assert.strictEqual(requirementsModule.isNameplatePhotoReady(preferred), true, 'Zlecenie powinno uznać serwerową tabliczkę za zapisaną.');

  console.log('OK smoke-mobile-photo-idempotency');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});

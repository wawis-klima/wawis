const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = (file) => fs.readFileSync(file, 'utf8');
const modal = read('src/mobile791/components/modals/JobFormModal.jsx');
const css = read('src/mobile791/v1297-admin-edit.css');
const boot = read('src/main.jsx');
const section = css.split('/* WAWIS 13.00:')[1];
assert.ok(section, 'Missing compact mobile admin styles');
assert.match(section, /@media \(max-width:700px\)/);
assert.match(modal, /editingJobId && isAdmin \? " adminMobileEditModalV1297" : ""/);
assert.match(modal, /editingJobId && !isAdmin \? " workerMobileEditModalV1295" : ""/);
assert.match(boot, /await import\('\.\/mobile791\/v1297-admin-edit\.css'\)/);
assert.match(section, /\.formModal\.adminMobileEditModalV1297/);
assert.match(section, /gap:4px!important/);
assert.match(section, /height:34px!important/);
assert.match(section, /font-size:14px!important/);
assert.match(section, /\.adminMobileEditModalV1297 \.installationDateInputShell/);
assert.doesNotMatch(section, /\.workerMobileEditModalV1295|\.jobFormCreateMode|\.desktopJobForm/);
assert.match(css, /\.adminMobileEditModalV1297 \.installationDateNativeInput/);
// 15.31 (audyt 17.12.2026): w pliku są dwie sekcje „WAWIS 13.01” (układ na jeden ekran i pomiar iPhone 14).
// `split(...)[1]` brało tylko pierwszą, więc sprawdzenie „measured iPhone 14 overflow fix” zawsze padało.
// Sprawdzamy obie sekcje 13.01, do początku 13.02.
const fit = css.split('/* WAWIS 13.01').slice(1).join('/* WAWIS 13.01').split('/* WAWIS 13.02')[0];
assert.ok(fit, 'Missing one-screen admin edit layout');
assert.match(fit, /grid-template-columns:minmax\(0,1fr\) 88px!important/);
assert.match(fit, /height:32px!important/);
assert.match(fit, /font-size:13px!important/);
assert.match(fit, /height:110px!important/);
assert.match(fit, /min-height:110px!important/);
assert.match(fit, /max-height:740px/);
assert.doesNotMatch(fit, /\.workerMobileEditModalV1295|\.jobFormCreateMode/);
assert.match(fit, /measured iPhone 14 overflow fix/);
assert.match(fit, /grid-template-columns:minmax\(0,1\.2fr\) minmax\(0,1\.4fr\) 66px!important/);
assert.match(fit, /input\[placeholder="Telefon klienta \/ SMS"\]/);
assert.match(fit, /height:104px!important/);
// 13.02: microphone text is hidden only in admin edit, while its accessible name remains.
const voice = read('src/components/voice/ClientVoiceInput.jsx');
const scope = css.split('/* WAWIS 13.02')[1];
assert.ok(scope, 'Missing mobile admin header and field layout');
assert.match(voice, /iconOnly = false/);
assert.match(voice, /aria-label=\{iconOnly/);
assert.match(voice, /!iconOnly \? <span>/);
assert.match(modal, /iconOnly=\{isAdmin\}/);
assert.match(modal, /adminClientNameV1302/);
assert.match(modal, /adminContactPairV1302/);
assert.match(modal, /adminClientNameRefV1302/);
assert.match(scope, /grid-template-columns:minmax\(0,1fr\) 38px 68px!important/);
assert.match(scope, /grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)!important/);
assert.match(scope, /gap:8px!important/);
assert.match(scope, /height:104px!important/);
assert.doesNotMatch(scope, /workerMobileEditModalV1295|jobFormCreateMode/);
console.log('OK admin-only compact edit, preserved worker/desktop/create and native iOS date');

// WAWIS 13.03: microphone only for existing admin note edits; full-width taller note.
const speech1303 = css.split('/* WAWIS 13.03')[1];
assert.ok(speech1303, 'Missing 13.03 styles');
assert.match(modal, /import ClientVoiceInput, \{ VoiceNoteButton, appendVoiceNoteText \}/);
assert.match(modal, /\{isAdmin && editingJobId \? \([\s\S]*?adminNoteHeaderActionsV1303[\s\S]*?<VoiceNoteButton/);
assert.match(modal, /appendVoiceNoteText\(prev\.admin_note, value\)/);
assert.doesNotMatch(modal, /VoiceFieldButton/);
assert.match(speech1303, /\.adminNoteHeaderActionsV1303 \.voiceFieldMicBtn/);
assert.match(speech1303, /height:108px!important/);
assert.match(speech1303, /max-height:620px/);
assert.doesNotMatch(speech1303, /workerMobileEditModalV1295|jobFormCreateMode|desktopJobForm/);

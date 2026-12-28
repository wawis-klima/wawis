const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const appSource = fs.readFileSync(path.join(root, 'src', 'App.jsx'), 'utf8');
const jobsPanelSource = fs.readFileSync(path.join(root, 'src', 'components', 'JobsPanel.jsx'), 'utf8');
const contractorsPanelSource = fs.readFileSync(path.join(root, 'src', 'components', 'contractors', 'ContractorsPanel.jsx'), 'utf8');
const devicesPanelSource = fs.readFileSync(path.join(root, 'src', 'components', 'devices', 'DevicesPanel.jsx'), 'utf8');
const moduleSwitcherSource = fs.readFileSync(path.join(root, 'src', 'components', 'layout', 'ModuleSwitcher.jsx'), 'utf8');
const mobileModuleSwitcherSource = fs.readFileSync(path.join(root, 'src', 'mobile791', 'components', 'layout', 'ModuleSwitcher.jsx'), 'utf8');
const authenticatedLayoutSource = fs.readFileSync(path.join(root, 'src', 'components', 'layout', 'AppAuthenticatedLayout.jsx'), 'utf8');
const adminDesktopShellSource = fs.readFileSync(path.join(root, 'src', 'components', 'layout', 'AdminDesktopShell.jsx'), 'utf8');

assert.match(appSource, /const SmsPanel = lazy\(\(\) => import\("\.\/components\/sms\/SmsPanel\.jsx"\)\);/);
assert.match(appSource, /const ContractorsPanel = lazy\(\(\) => import\("\.\/components\/contractors\/ContractorsPanel\.jsx"\)\);/);
assert.match(appSource, /const DevicesAndServicesPanel = lazy\(\(\) => import\("\.\/components\/devices\/DevicesAndServicesPanel\.jsx"\)\);/);
assert.match(fs.readFileSync(path.join(root, "src/components/devices/DevicesAndServicesPanel.jsx"), "utf8"), /const DevicesPanel=lazy\(/);
assert.match(appSource, /const CalendarPanel = lazy\(\(\) => import\("\.\/components\/calendar\/CalendarPanel\.jsx"\)\);/);
assert.match(appSource, /const Centrum360Panel = lazy\(\(\) => import\("\.\/components\/dashboard\/Centrum360Panel\.jsx"\)\);/);
assert.match(appSource, /const DiagnosticsPanel = lazy\(\(\) => import\("\.\/components\/diagnostics\/DiagnosticsPanel\.jsx"\)\);/);
assert.doesNotMatch(appSource, /import SmsPanel from "\.\/components\/sms\/SmsPanel\.jsx";/);
assert.doesNotMatch(appSource, /import ContractorsPanel from "\.\/components\/contractors\/ContractorsPanel\.jsx";/);
assert.doesNotMatch(appSource, /import DevicesPanel from "\.\/components\/devices\/DevicesPanel\.jsx";/);
assert.doesNotMatch(appSource, /import CalendarPanel from "\.\/components\/calendar\/CalendarPanel\.jsx";/);
assert.match(appSource, /<Suspense fallback=\{adminModuleFallback\}>/);
assert.match(appSource, /activeModule === "contractors"/);
assert.match(appSource, /activeModule === "devices"/);
assert.match(appSource, /activeModule === "calendar"/);
assert.match(appSource, /<SmsPanel/);
assert.match(authenticatedLayoutSource, /\["center360", "sms", "contractors", "devices", "calendar", "diagnostics", "fuel", "requests", "leaktests", "quotes", "verification", "worktime"\]\.includes\(activeModule\)/); // 14.28: + Próby szczelności; 15.05: + Wyceny; 15.17: + Kontrola montaży; 15.62: + Godziny

assert.match(jobsPanelSource, /const MobileJobsLayout = lazy\(\(\) => import\("\.\/jobs\/MobileJobsLayout\.jsx"\)\);/);
assert.match(jobsPanelSource, /const DesktopJobsLayout = lazy\(\(\) => import\("\.\/jobs\/DesktopJobsLayout\.jsx"\)\);/);
assert.match(jobsPanelSource, /<Suspense fallback=\{jobsLayoutFallback\}>/);
assert.match(jobsPanelSource, /Trwa ładowanie widoku montaży/);

// Desktop behavior remains unchanged; the pricelist is mobile-only.
assert.match(moduleSwitcherSource, /isAdmin \? true : \["jobs", "fuel"\]\.includes\(module\.id\)/);
// Mobile worker navigation adds a read-only pricelist, never contractors.
assert.match(mobileModuleSwitcherSource, /isAdmin \? true : \["jobs", "fuel", "pricelist"\]\.includes\(module\.id\)/);
assert.doesNotMatch(mobileModuleSwitcherSource, /\["jobs", "fuel", "contractors"/);
// Devices remain an administrator desktop module in the sidebar, not in the compact mobile switcher.
assert.match(adminDesktopShellSource, /key:\s*["']devices["']/);
assert.match(adminDesktopShellSource, /label:\s*["']Serwisy["']/);

// 15.19: bez importu/eksportu XLSX w Kontrahentach — panel nie ładuje modułów XLSX ani statycznie, ani leniwie.
assert.doesNotMatch(contractorsPanelSource, /xlsxImport|xlsxExport/);
assert.doesNotMatch(contractorsPanelSource, /import \{ parseXlsxContractorsFile \}/);
assert.doesNotMatch(contractorsPanelSource, /import \{ exportContractorsToXlsx, triggerBlobDownload \}/);

assert.match(devicesPanelSource, /await loadDevicesXlsxImportModule\(\)/);
assert.doesNotMatch(devicesPanelSource, /import \{ parseXlsxDevicesFile \}/);

console.log('Lazy loading smoke OK');
process.exit(0);

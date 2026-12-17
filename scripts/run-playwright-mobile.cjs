const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { assertPlaywrightCli, childExitCode } = require('./playwright-runner-utils.cjs');

const root = path.resolve(__dirname, '..');
const extraArgs = process.argv.slice(2);
const configPath = path.join(root, 'playwright.config.js');
// 15.24 (zgoda właściciela 17.12.2026): testy iPhone'a w 2 procesach zamiast 1 — próba w CI (3 przebiegi na
// wariant, 213 testów): 1 proces 13,1–13,5 min, 2 procesy 5,7–6,1 min bez ponowień, 3 procesy 2 z 3 nieudane
// (testy zależne od czasu). Dlatego najwyżej 2. WAWIS_MOBILE_E2E_WORKERS=1 — do diagnozy pojedynczo.
const MAX_MOBILE_WORKERS = 2;
const requestedWorkers = Number.parseInt(String(process.env.WAWIS_MOBILE_E2E_WORKERS || ''), 10);
const mobileWorkers = String(Number.isInteger(requestedWorkers) && requestedWorkers >= 1
  ? Math.min(requestedWorkers, MAX_MOBILE_WORKERS)
  : MAX_MOBILE_WORKERS);

let playwrightCli;
try {
  playwrightCli = assertPlaywrightCli(root);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const result = spawnSync(process.execPath, [
  playwrightCli,
  'test',
  '--config',
  configPath,
  '--grep',
  '@mobile',
  '--workers',
  mobileWorkers,
  ...extraArgs,
], {
  cwd: root,
  stdio: 'inherit',
  env: {
    ...process.env,
    VITE_SUPABASE_MODE: 'mock',
  },
});

const exitCode = childExitCode(result);
if (result.error) console.error(result.error.message);
if (result.signal) console.error(`Playwright mobile przerwany sygnałem ${result.signal}.`);
process.exit(exitCode);

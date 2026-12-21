// WAWIS 15.35 — karta „Zespół” w Centrum 360 (audyt 17.12.2026, decyzja właściciela 18.12.2026).
// Sprawdza: ocenę stanu (przypadek Krystiana: PUSH wysyłane, 0 wyświetlonych → czerwone), funkcję bazy (tylko
// administrator, tylko odczyt, bez anon), podłączenie karty i stylów, kolory tylko przez role.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {
  assessTeamNameplates, assessTeamPush, assessTeamQueue, assessTeamVersion, assessTeamActivity,
  buildTeamStatusRows, compareAppVersions, loadTeamStatus, TEAM_STATUS_RPC,
} from '../src/modules/team-status.js';

// Wersje: porównanie liczbowe (15.9 < 15.10 nie występuje, ale 15.08 < 15.33 i 16.01 > 15.99).
assert.equal(compareAppVersions('15.08', '15.33'), -1);
assert.equal(compareAppVersions('15.33', '15.33'), 0);
assert.equal(compareAppVersions('16.01', '15.99'), 1);
assert.equal(assessTeamVersion({ phone_version: '15.08' }, '15.35').tone, 'warn');
assert.match(assessTeamVersion({ phone_version: '15.08' }, '15.35').label, /15\.08 \(starsza\)/);
assert.equal(assessTeamVersion({ phone_version: '15.35' }, '15.35').tone, 'ok');
assert.equal(assessTeamVersion({}, '15.35').tone, 'neutral');

// PUSH — przypadek z audytu: aktywna subskrypcja, 12 wysłanych, 0 wyświetlonych → czerwone.
const krystian = assessTeamPush({ push_active_subscriptions: 1, push_sent_30d: 12, push_displayed_30d: 0 });
assert.equal(krystian.tone, 'bad');
assert.equal(krystian.label, 'Nie wyświetlają się (0/12)');
assert.equal(assessTeamPush({ push_active_subscriptions: 0, push_sent_30d: 5, push_displayed_30d: 5 }).tone, 'bad', 'brak subskrypcji');
assert.equal(assessTeamPush({ push_active_subscriptions: 1, push_sent_30d: 10, push_displayed_30d: 4 }).tone, 'warn');
assert.equal(assessTeamPush({ push_active_subscriptions: 2, push_sent_30d: 13, push_displayed_30d: 12 }).label, 'Działają (12/13)');
assert.equal(assessTeamPush({ push_active_subscriptions: 1, push_sent_30d: 0, push_displayed_30d: 0 }).tone, 'neutral');

// Kolejka zdjęć: błąd ważniejszy niż oczekujące; brak zgłoszenia ≠ „pusta”.
assert.equal(assessTeamQueue({ queue_pending: 3, queue_errors: 1 }).tone, 'bad');
assert.equal(assessTeamQueue({ queue_pending: 2, queue_errors: 0 }).label, '2 czeka');
assert.equal(assessTeamQueue({ queue_pending: 0, queue_errors: 0 }).label, 'Pusta');
assert.equal(assessTeamQueue({ queue_pending: null, queue_errors: null }).tone, 'neutral', 'brak danych nie udaje pustej kolejki');
assert.equal(assessTeamNameplates({ nameplate_issues_7d: 2 }).tone, 'warn');
const now = Date.parse('2026-12-18T12:00:00Z');
assert.equal(assessTeamActivity({ last_activity_at: '2026-12-09T10:00:00Z' }, now).tone, 'warn', 'ponad 7 dni bez aktywności');
assert.equal(assessTeamActivity({ last_activity_at: '2026-12-18T09:00:00Z' }, now).tone, 'ok');

const rows = buildTeamStatusRows([
  { user_id: 'a', full_name: 'Krystian Serwisant', role: 'Pracownik', phone_version: '15.08', push_active_subscriptions: 1, push_sent_30d: 12, push_displayed_30d: 0, last_activity_at: '2026-12-09T10:00:00Z' },
  { user_id: 'b', full_name: 'Paweł Technik', role: 'Pracownik', phone_version: '15.35', push_active_subscriptions: 1, push_sent_30d: 14, push_displayed_30d: 14, queue_pending: 0, queue_errors: 0, last_activity_at: '2026-12-18T11:00:00Z' },
], { currentVersion: '15.35', now });
assert.equal(rows[0].critical, true);
assert.equal(rows[0].attention, true);
assert.equal(rows[1].attention, false);

// Błąd bazy jest błędem — nigdy pustą listą („Wszystko w porządku”).
await assert.rejects(loadTeamStatus({ supabase: { rpc: async () => ({ data: null, error: { message: 'permission denied' } }) } }), /permission denied/);
await assert.rejects(loadTeamStatus({ supabase: { rpc: async () => ({ data: {}, error: null }) } }), /Nieprawidłowa odpowiedź/);
const loaded = await loadTeamStatus({ supabase: { rpc: async (name) => ({ data: { rows: [{ full_name: name }] }, error: null }) } });
assert.equal(loaded.rows[0].full_name, TEAM_STATUS_RPC);

// Funkcja bazy: tylko administrator, tylko odczyt, bez anon, stały search_path.
const migration = fs.readFileSync('supabase/migrations/20261218180000_admin_team_status_v1535.sql', 'utf8');
assert.match(migration, /create or replace function public\.admin_team_status_v1535\(\)/);
assert.match(migration, /security definer\s+set search_path = ''/);
assert.match(migration, /if not public\.current_user_is_admin\(\) then\s+raise exception/);
assert.match(migration, /revoke all on function public\.admin_team_status_v1535\(\) from public, anon;/);
assert.doesNotMatch(migration.replace(/--.*$/gm, ''), /\b(insert|update|delete|alter|drop|truncate)\b/i, 'tylko odczyt');
assert.doesNotMatch(migration.replace(/--.*$/gm, ''), /'(email|endpoint|p256dh|auth|error_message)'/, 'bez e-maili, adresów PUSH i treści zdarzeń');
assert.ok(fs.existsSync('docs/admin-team-status-rollback-v1535.sql'), 'skrypt wycofania');
const access = fs.readFileSync('src/lib/supabaseProductionAccess.js', 'utf8');
assert.match(access, /\badmin_team_status_v1535\b/, 'funkcja w zapisie uprawnień produkcji');

// Podłączenie karty i stylów; kolory przez role (bez wartości szesnastkowych), rozmiary liter z Centrum 360.
const centrum = fs.readFileSync('src/components/dashboard/Centrum360Panel.jsx', 'utf8');
assert.match(centrum, /<TeamStatusPanel supabase=\{supabase\} \/>/);
const layout = fs.readFileSync('src/components/layout/AppAuthenticatedLayout.jsx', 'utf8');
assert.match(layout, /import "\.\.\/\.\.\/styles\/centrum360-team-v1535\.css";/);
const css = fs.readFileSync('src/styles/centrum360-team-v1535.css', 'utf8');
assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i, 'kolory tylko przez role');
const sizes = new Set([...css.matchAll(/font-size:(\d+)px/g)].map((match) => Number(match[1])));
for (const size of sizes) assert.ok([13, 15].includes(size), `rozmiar liter ${size}px jak w Centrum 360`);

console.log('PASS WAWIS 15.35 — karta „Zespół”: ocena stanu (PUSH 0/12 → czerwone), funkcja tylko dla administratora i tylko do odczytu, podłączenie i style.');

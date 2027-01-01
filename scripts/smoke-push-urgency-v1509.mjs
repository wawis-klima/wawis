// WAWIS 15.09: every Web Push send must ask the push service (APNs/FCM) for
// immediate delivery. Without `urgency: "high"` iOS treats the message as
// normal priority and may hold it until the phone wakes up (incident 09.12.2026).
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../", import.meta.url).pathname;
const functionsDir = join(root, "supabase/functions");
const expected = [
  "backup-watchdog/index.ts", // 15.37: alarm o braku kopii zapasowej
  "work-time-alert/index.ts", // 15.84: rejestrator godzin nie działa o 7:15
  "send-assignment-push/index.ts",
  "send-fuel-entry-push/index.ts",
  "send-protocol-signed-push/index.ts",
  "send-service-visit-assignment-push/index.ts",
  "send-service-visit-completed-push/index.ts",
  "notify-new-login/index.ts",
  "generate-service-sms-queue/daily-run.ts",
  "qr-service-request/push.ts",
  "quote-public/push.ts",
];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const sendSites = walk(functionsDir)
  .filter((file) => file.endsWith(".ts"))
  .flatMap((file) => {
    const source = readFileSync(file, "utf8");
    const calls = [...source.matchAll(/sendNotification\(([\s\S]*?)\);/g)].map((m) => m[1]);
    return calls.map((args) => ({ file: file.slice(functionsDir.length + 1), args }));
  });

assert.deepEqual(
  [...new Set(sendSites.map((site) => site.file))].sort(),
  [...expected].sort(),
  "lista funkcji wysyłających PUSH zmieniła się — dopisz ją do smoke 15.09",
);
for (const site of sendSites) {
  assert.match(site.args, /\},\s*payload,\s*\{\s*urgency:\s*"high",\s*TTL:\s*86400\s*\}$/,
    `${site.file}: PUSH bez urgency: "high" i TTL 86400`);
}
console.log(`PASS: WAWIS 15.09 PUSH urgency high + TTL 24h (${sendSites.length} miejsc wysyłki)`);

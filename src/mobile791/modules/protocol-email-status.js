// WAWIS 15.60 (decyzja właściciela 28.12.2026): czy protokół poszedł do klienta mailem i czy zapytać o wysłanie.
//
// Skąd zmiana: mail da się wysłać dopiero po „Zakończ”, a wtedy montaż znika z listy „W trakcie” i łatwo o nim
// zapomnieć — w grudniu 2026 z 13 protokołów z adresem mailem wyszły 4. Aplikacja pyta, wysyła człowiek.
//
// Źródłem jest dziennik serwera (job_protocol_email_log), nie pamięć telefonu. Aplikacja nie wie o PDF-ach
// udostępnionych ręcznie z iPhone'a, a „wysłany” znaczy: przyjęty przez serwer pocztowy.
import { getJobProtocolRecipientEmail, isValidProtocolEmail } from "./job-protocol-email.js";

export const PROTOCOL_EMAIL_LOG_TABLE = "job_protocol_email_log";
export const PROTOCOL_EMAIL_LOG_COLUMNS = "id, status, recipient_email, sent_at, created_at, protocol_id, protocol_storage_path, protocol_signed_at";
const PROTOCOL_EMAIL_LOG_LIMIT = 20;

function normalizeText(value) {
  return String(value || "").trim();
}

function toTime(value) {
  const time = new Date(value || "").getTime();
  return Number.isNaN(time) ? 0 : time;
}

export function formatProtocolEmailDate(value) {
  if (!toTime(value)) return "";
  return new Intl.DateTimeFormat("pl-PL", {
    timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(new Date(value));
}

export async function loadProtocolEmailLog({ supabase, jobId }) {
  const id = normalizeText(jobId);
  if (!supabase || !id) return [];
  const { data, error } = await supabase
    .from(PROTOCOL_EMAIL_LOG_TABLE)
    .select(PROTOCOL_EMAIL_LOG_COLUMNS)
    .eq("job_id", id)
    .order("created_at", { ascending: false })
    .limit(PROTOCOL_EMAIL_LOG_LIMIT);
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

// Stan dla AKTUALNEGO protokołu:
//   sent        — klient dostał ten podpisany protokół (pdfChanged: PDF poprawiono już po wysyłce, podpis ten sam)
//   unconfirmed — serwer pocztowy nie potwierdził wyniku; nie pytamy, żeby nie wysłać dwa razy
//   older       — klient dostał wersję sprzed ponownego podpisu
//   none        — z aplikacji nic nie wyszło (także gdy serwer pocztowy odrzucił wysyłkę)
export function getProtocolEmailState({ entries, record }) {
  const list = Array.isArray(entries) ? entries : [];
  const path = normalizeText(record?.storage_path);
  const signedAt = toTime(record?.signed_at);
  const entryTime = (entry) => toTime(entry?.sent_at || entry?.created_at);
  const describe = (kind, entry, extra = {}) => ({
    kind, at: entry.sent_at || entry.created_at || "", to: normalizeText(entry.recipient_email), pdfChanged: false, ...extra,
  });
  const sent = list.filter((entry) => entry?.status === "sent").sort((a, b) => entryTime(b) - entryTime(a));
  const samePdf = (entry) => Boolean(path) && normalizeText(entry?.protocol_storage_path) === path;

  const current = sent.find(samePdf);
  if (current) return describe("sent", current);
  const unconfirmed = list.find((entry) => entry?.status === "sending" && samePdf(entry));
  if (unconfirmed) return describe("unconfirmed", unconfirmed);
  const sameSignature = sent.find((entry) => signedAt && toTime(entry?.protocol_signed_at) === signedAt);
  if (sameSignature) return describe("sent", sameSignature, { pdfChanged: true });
  if (sent.length) return describe("older", sent[0]);
  return { kind: "none", at: "", to: "", pdfChanged: false };
}

export function describeProtocolEmailState({ state, job }) {
  const when = formatProtocolEmailDate(state?.at);
  const to = state?.to ? ` na ${state.to}` : "";
  if (state?.kind === "sent") {
    return { tone: "sent", text: `wysłany ${when}${to}${state.pdfChanged ? " (później poprawiono PDF)" : ""}` };
  }
  if (state?.kind === "unconfirmed") {
    return { tone: "neutral", text: `wysyłka z ${when} niepotwierdzona przez serwer pocztowy` };
  }
  if (state?.kind === "older") {
    return { tone: "missing", text: `niewysłany — klient ma wcześniejszą wersję z ${when}` };
  }
  return isValidProtocolEmail(getJobProtocolRecipientEmail(job))
    ? { tone: "missing", text: "niewysłany" }
    : { tone: "neutral", text: "brak adresu e-mail" };
}

export function shouldAskToSendProtocol({ state, job, record }) {
  if (normalizeText(job?.status) !== "Zakończone") return false;
  if (!normalizeText(record?.id) || !record?.signed_at || !normalizeText(record?.storage_path)) return false;
  if (!isValidProtocolEmail(getJobProtocolRecipientEmail(job))) return false;
  return state?.kind === "none" || state?.kind === "older" || (state?.kind === "sent" && state.pdfChanged === true);
}

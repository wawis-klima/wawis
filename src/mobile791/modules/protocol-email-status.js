// WAWIS 15.61 (decyzja właściciela 28.12.2026): po zakończeniu montażu protokół idzie do klienta mailem SAM,
// a na ekranie widać, czy wyszedł. Po samym podpisie nie idzie — przed zakończeniem ekipa uzupełnia zdjęcia i dane.
// 15.60 tylko pytało; wcześniej łatwo było zapomnieć (w grudniu 2026 z 13 protokołów z adresem mailem wyszły 4).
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
  const address = getJobProtocolRecipientEmail(job);
  const completed = normalizeText(job?.status) === "Zakończone";
  if (!isValidProtocolEmail(address)) {
    return completed
      ? { tone: "neutral", text: "brak adresu e-mail" }
      : { tone: "missing", text: "brak adresu, protokół nie wyjdzie po zakończeniu" };
  }
  return completed
    ? { tone: "missing", text: "niewysłany" }
    : { tone: "neutral", text: `wyjdzie sam po zakończeniu montażu na ${address}` };
}

// Co zrobić z protokołem zakończonego montażu:
//   send       — klient nie dostał jeszcze nic: mail wychodzi sam
//   ask        — klient ma wcześniejszą wersję (poprawka po wysyłce): decyduje człowiek
//   no-address — nie ma dokąd wysłać: tylko informacja na ekranie
//   none       — nie ma podpisanego protokołu, mail już poszedł albo jego wynik jest niepotwierdzony
export function decideProtocolEmail({ state, job, record }) {
  if (normalizeText(job?.status) !== "Zakończone") return "none";
  if (!normalizeText(record?.id) || !record?.signed_at || !normalizeText(record?.storage_path)) return "none";
  if (state?.kind === "unconfirmed" || (state?.kind === "sent" && !state.pdfChanged)) return "none";
  if (!isValidProtocolEmail(getJobProtocolRecipientEmail(job))) return "no-address";
  return state?.kind === "none" ? "send" : "ask";
}

// Ręczny przycisk po zakończeniu montażu: „Wyślij ponownie”, gdy klient dostał już ten protokół (np. nie doszedł
// albo ma iść na inny adres). Ponowna wysyłka wymaga potwierdzenia i nowego klucza próby (forceNewAttempt).
export function isProtocolResend(state) {
  return state?.kind === "sent" && !state.pdfChanged;
}

export function describeProtocolResendQuestion({ state, job }) {
  const when = formatProtocolEmailDate(state?.at);
  return `Protokół wysłano już ${when}${state?.to ? ` na ${state.to}` : ""}.\n\nWysłać jeszcze raz na ${getJobProtocolRecipientEmail(job)}?`;
}

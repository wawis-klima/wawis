// WAWIS 15.07 — strona wyceny dla klienta: czysta logika (bez importów, testowana w Node).

export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,64}$/;
export const LIMITS = { questionsPerQuotePerDay: 5, questionsPerIpPerDay: 10, questionsGlobalPerHour: 30, noteMax: 500, questionMin: 3, questionMax: 1000 };
export const COMPANY = {
  name: "WaWis Chłodnictwo i Klimatyzacja Piotr Wasik",
  street: "ul. Rolnicza 40",
  city: "42-400 Zawiercie",
  email: "biuro@wawis.pl",
  www: "www.wawis.pl",
};

export function normalizeToken(input: unknown): string {
  const raw = String(input ?? "").trim();
  return TOKEN_PATTERN.test(raw) ? raw : "";
}

export function warsawToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function cleanText(input: unknown, max = 1000): string {
  return String(input ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F​-‏‪-‮⁦-⁩]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

/** Polski numer → 48XXXXXXXXX albo "" (jak przy SMS-ach i zgłoszeniach QR). */
export function normalizePhone(input: unknown): string {
  const raw = String(input ?? "").trim();
  if (!raw || !/^[0-9+()\s.-]+$/.test(raw)) return "";
  let digits = raw.replace(/\D+/g, "");
  if (digits.length === 13 && digits.startsWith("0048")) digits = digits.slice(2);
  else if (digits.length === 9) digits = `48${digits}`;
  return digits.length === 11 && digits.startsWith("48") ? digits : "";
}

export function formatPhone(phone48: string): string {
  const d = String(phone48 || "").replace(/^48/, "");
  return d.length === 9 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : String(phone48 || "");
}

function round2(value: number) {
  return Math.round(((Number(value) || 0) + Number.EPSILON) * 100) / 100;
}

export function quoteNet(items: Array<{ quantity?: unknown; price_net?: unknown }>): number {
  return round2(items.reduce((sum, item) => sum + round2(round2(Number(item.quantity) || 0) * round2(Number(item.price_net) || 0)), 0));
}

export function formatPLN(value: number): string {
  const [whole, cents] = round2(value).toFixed(2).split(".");
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, " ")},${cents} zł`;
}

type QuoteRow = Record<string, unknown>;

/** Czy klient może jeszcze zaakceptować: wysłana i nie po terminie ważności. */
export function canAccept(quote: QuoteRow, today: string): boolean {
  if (String(quote.status || "") !== "wyslana") return false;
  const validUntil = String(quote.valid_until || "");
  return !validUntil || validUntil >= today;
}

/** Widok dla klienta — tylko to, co jest na wycenie (bez notatki wewnętrznej, telefonu i e-maila klienta). */
export function publicQuoteView({ quote, items, settings, today }: { quote: QuoteRow; items: QuoteRow[]; settings: QuoteRow | null; today: string }) {
  const status = String(quote.status || "");
  const visible = status === "wyslana" || status === "zaakceptowana";
  const expired = status === "wyslana" && !canAccept(quote, today);
  const phone48 = normalizePhone(settings?.service_phone || "606553984");
  return {
    ok: true,
    state: !visible ? "inactive" : status === "zaakceptowana" ? "accepted" : expired ? "expired" : "open",
    company: { ...COMPANY, phone: formatPhone(phone48), phoneHref: phone48 ? `+${phone48}` : "" },
    quote: visible ? {
      number: String(quote.number || ""),
      issue_date: quote.issue_date || null,
      valid_until: quote.valid_until || null,
      client_name: String(quote.client_name || ""),
      client_street: String(quote.client_street || ""),
      client_city: String(quote.client_city || ""),
      vat_mode: String(quote.vat_mode || "oba"),
      layout: String(quote.layout || "standard"),
      intro: String(quote.intro || ""),
      scope: String(quote.scope || ""),
      discount_note: String(quote.discount_note || ""),
      client_notes: String(quote.client_notes || ""),
      accepted_at: status === "zaakceptowana" ? quote.accepted_at || null : null,
      accept_note: status === "zaakceptowana" ? String(quote.accept_note || "") : "",
    } : null,
    items: visible ? items.map((item) => ({
      section_index: Number(item.section_index) || 0,
      section_title: String(item.section_title || ""),
      name: String(item.name || ""),
      quantity: Number(item.quantity) || 0,
      unit: String(item.unit || "szt."),
      price_net: Number(item.price_net) || 0,
    })) : [],
  };
}

export type QuestionInput = { text: string; phone: string };

export function validateQuestion(body: Record<string, unknown> | null): { ok: true; value: QuestionInput } | { ok: false; field: string; error: string } {
  if (!body) return { ok: false, field: "form", error: "Nieprawidłowe żądanie." };
  if (String(body.website ?? "").trim()) return { ok: false, field: "form", error: "Nie udało się wysłać pytania." };
  const text = cleanText(body.text, LIMITS.questionMax + 1);
  if (text.length > LIMITS.questionMax) return { ok: false, field: "text", error: `Pytanie może mieć najwyżej ${LIMITS.questionMax} znaków.` };
  if (text.length < LIMITS.questionMin) return { ok: false, field: "text", error: "Wpisz pytanie." };
  const rawPhone = String(body.phone ?? "").trim();
  const phone = rawPhone ? normalizePhone(rawPhone) : "";
  if (rawPhone && !phone) return { ok: false, field: "phone", error: "Numer telefonu powinien mieć 9 cyfr." };
  return { ok: true, value: { text, phone } };
}

export function questionRateLimitError(counts: { perQuote: number; perIp: number; global: number }): string {
  if (counts.perQuote >= LIMITS.questionsPerQuotePerDay || counts.perIp >= LIMITS.questionsPerIpPerDay) {
    return "Twoje pytania już do nas dotarły. Jeśli sprawa jest pilna, zadzwoń.";
  }
  if (counts.global >= LIMITS.questionsGlobalPerHour) return "Chwilowo nie przyjmujemy pytań przez stronę. Zadzwoń do nas.";
  return "";
}

export function buildAdminPush(kind: "opened" | "accepted" | "question", { quote, net, note = "", phone = "" }: { quote: QuoteRow; net: number; note?: string; phone?: string }) {
  const client = String(quote.client_name || "Klient").trim() || "Klient";
  const number = String(quote.number || "");
  const amount = `${formatPLN(net)} netto`;
  if (kind === "opened") return { title: "Klient otworzył wycenę", body: `${client} — ${number} (${amount}). Dobry moment, żeby zadzwonić.` };
  if (kind === "accepted") {
    const extra = note ? ` Uwaga: ${note.slice(0, 120)}` : "";
    return { title: "Wycena zaakceptowana", body: `${client} — ${number} (${amount}).${extra}` };
  }
  const tel = phone ? ` Tel. ${formatPhone(phone)}.` : "";
  return { title: "Pytanie do wyceny", body: `${client} — ${number}: ${note.slice(0, 140)}${tel}` };
}

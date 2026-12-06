// WAWIS 15.07 — wysyłka wyceny do klienta (SMS + e-mail z linkiem i PDF): czysta logika (testowana w Node).

export const PUBLIC_BASE_URL = "https://serwis.wawis.pl";
export const MAX_PDF_BASE64 = 4 * 1024 * 1024;
export const MIN_SECONDS_BETWEEN_SENDS = 30;

export function quoteLink(token: string, base = PUBLIC_BASE_URL): string {
  return `${base.replace(/\/$/, "")}/?w=${encodeURIComponent(token)}`;
}

/** Losowy kod do linku: 24 bajty → 32 znaki base64url. */
export function newPublicToken(bytes = crypto.getRandomValues(new Uint8Array(24))): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function normalizePhone(input: unknown): string {
  const raw = String(input ?? "").trim();
  if (!raw || !/^[0-9+()\s.-]+$/.test(raw)) return "";
  let digits = raw.replace(/\D+/g, "");
  if (digits.length === 13 && digits.startsWith("0048")) digits = digits.slice(2);
  else if (digits.length === 9) digits = `48${digits}`;
  return digits.length === 11 && digits.startsWith("48") ? digits : "";
}

export function normalizeEmail(input: unknown): string {
  const email = String(input ?? "").trim().toLowerCase();
  return /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i.test(email) && email.length <= 200 ? email : "";
}

/** SMS bez polskich znaków (jedna wiadomość 160 znaków zamiast 70). */
export function asciiSms(text: string): string {
  return String(text || "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l").replace(/Ł/g, "L")
    .replace(/\s+/g, " ").trim();
}

export function buildQuoteSms({ kind, company, number, link, phone }: { kind: "send" | "reminder"; company: string; number: string; link: string; phone: string }): string {
  const name = String(company || "WaWis-Klima").trim();
  const tel = phone ? ` Pytania: ${phone}` : "";
  const text = kind === "reminder"
    ? `${name}: przypominamy o wycenie ${number}. Zobacz i zaakceptuj: ${link}${tel}`
    : `${name}: Twoja wycena ${number} jest gotowa. Zobacz i zaakceptuj: ${link}${tel}`;
  return asciiSms(text);
}

function escapeHtml(value: string): string {
  return String(value || "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch] as string));
}

function formatDate(value: unknown): string {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}.${match[2]}.${match[1]}` : "";
}

export function buildQuoteEmail({ kind, clientName, number, link, validUntil, netText, phone }: {
  kind: "send" | "reminder"; clientName: string; number: string; link: string; validUntil: unknown; netText: string; phone: string;
}) {
  const subject = kind === "reminder" ? `Przypomnienie: wycena ${number} – WAWIS Klimatyzacja` : `Wycena ${number} – WAWIS Klimatyzacja`;
  const greeting = clientName ? `Dzień dobry, ${clientName}` : "Dzień dobry";
  const lead = kind === "reminder"
    ? `przypominamy o przygotowanej dla Państwa wycenie ${number}.`
    : `w załączniku przesyłamy wycenę ${number}.`;
  const valid = formatDate(validUntil);
  const lines = [
    `${greeting},`,
    "",
    lead,
    `Kwota: ${netText}.`,
    valid ? `Wycena jest ważna do ${valid}.` : "",
    "",
    `Wycenę można zobaczyć i zaakceptować jednym kliknięciem: ${link}`,
    "",
    phone ? `W razie pytań prosimy o telefon: ${phone}.` : "",
    "",
    "Pozdrawiamy",
    "WaWis Chłodnictwo i Klimatyzacja Piotr Wasik",
    "ul. Rolnicza 40, 42-400 Zawiercie · biuro@wawis.pl · www.wawis.pl",
  ].filter((line, index, all) => !(line === "" && all[index - 1] === ""));
  const text = lines.join("\n");
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#10203a;line-height:1.5">
<p>${escapeHtml(greeting)},</p>
<p>${escapeHtml(lead)}<br>Kwota: <strong>${escapeHtml(netText)}</strong>.${valid ? `<br>Wycena jest ważna do ${escapeHtml(valid)}.` : ""}</p>
<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:bold">Zobacz i zaakceptuj wycenę</a></p>
${phone ? `<p>W razie pytań prosimy o telefon: <a href="tel:+48${escapeHtml(phone.replace(/\D/g, "").slice(-9))}">${escapeHtml(phone)}</a>.</p>` : ""}
<p>Pozdrawiamy<br>WaWis Chłodnictwo i Klimatyzacja Piotr Wasik<br>
<span style="color:#5a6b80">ul. Rolnicza 40, 42-400 Zawiercie · biuro@wawis.pl · www.wawis.pl</span></p>
</div>`;
  return { subject, text, html };
}

export function canSend(status: unknown, kind: "send" | "reminder"): string {
  const value = String(status || "");
  if (kind === "reminder") return value === "wyslana" ? "" : "Przypomnienie można wysłać tylko do wysłanej wyceny bez odpowiedzi.";
  return value === "szkic" || value === "wyslana" ? "" : "Ta wycena jest już zaakceptowana albo odrzucona.";
}

export function safePdfFileName(input: unknown): string {
  const name = String(input || "wycena.pdf").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 80);
  return /\.pdf$/i.test(name) ? name : `${name}.pdf`;
}

// WAWIS 15.05 — wycena jako PDF na papierze firmowym (układ jak oferty właściciela z 12.12.2024 i 20.11.2026):
// logo i dane firmy u góry, data, „Oferta”, wstęp, „Oferta obejmuje”, pozycje (etapy z sumami), rabat,
// kwota netto i brutto (8% dom / 23% firma), ważność, stopka z kontaktem. PDF tworzony w przeglądarce, nic nie zapisuje.
import regularFontUrl from 'dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url';
import boldFontUrl from 'dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url';
import { QUOTE_COMPANY, effectiveQuoteLayout, formatPLN, simplifiedTotalLines, formatQuoteDate, groupQuoteSections, itemNet, quotePdfFileName, quoteTotals } from './quotes.js';

const FONT = 'DejaVuSans';
const W = 595.28;
const H = 841.89;
const LEFT = 50;
const RIGHT = W - 50;
const FOOTER_Y = H - 52;
const INK = [16, 32, 58];
const MUTED = [90, 107, 128];
const ACCENT = [20, 70, 150];
const LOGO_URL = '/logo.png';
// Kolumny tabeli pozycji (pt, A4). Ilość — do prawej; j.m. — od lewej; ceny — do prawej.
// Najdłuższa cena („100 000,00 zł”, 9,5 pt) ma ok. 62 pt, więc j.m. kończy się co najmniej 30 pt przed ceną.
export const QUOTE_PDF_COLUMNS = Object.freeze({
  lp: LEFT, name: LEFT + 22, qty: RIGHT - 228, unit: RIGHT - 214, price: RIGHT - 92, value: RIGHT,
});
let fontPromise = null;
let logoPromise = null;

async function toBase64(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Nie udało się załadować czcionki wyceny.');
  const bytes = new Uint8Array(await res.arrayBuffer());
  const parts = [];
  for (let i = 0; i < bytes.length; i += 0x8000) parts.push(String.fromCharCode(...bytes.subarray(i, i + 0x8000)));
  return btoa(parts.join(''));
}

async function loadFonts(doc) {
  fontPromise ||= Promise.all([toBase64(regularFontUrl), toBase64(boldFontUrl)]);
  const [regular, bold] = await fontPromise;
  doc.addFileToVFS('DejaVuSans.ttf', regular); doc.addFont('DejaVuSans.ttf', FONT, 'normal');
  doc.addFileToVFS('DejaVuSans-Bold.ttf', bold); doc.addFont('DejaVuSans-Bold.ttf', FONT, 'bold');
}

async function loadLogo() {
  logoPromise ||= toBase64(LOGO_URL).then((data) => `data:image/png;base64,${data}`).catch(() => null);
  return logoPromise;
}

function quantityText(value) {
  const number = Number(value) || 0;
  return Number.isInteger(number) ? String(number) : String(number).replace('.', ',');
}

export function buildQuotePdfModel(quote = {}) {
  const items = Array.isArray(quote.items) ? quote.items : [];
  const sections = groupQuoteSections(items).map((section) => ({
    ...section,
    title: (quote.sectionTitles && quote.sectionTitles[section.index]) || section.title || '',
  }));
  return {
    number: quote.number || '',
    date: formatQuoteDate(quote.issue_date),
    validUntil: formatQuoteDate(quote.valid_until),
    client: [quote.client_name, [quote.client_street, quote.client_city].filter(Boolean).join(', '),
      [quote.client_phone ? `tel. ${quote.client_phone}` : '', quote.client_email].filter(Boolean).join(' · '),
      quote.client_nip ? `NIP ${quote.client_nip}` : ''].filter((line) => String(line || '').trim()),
    intro: String(quote.intro || '').trim(),
    scope: String(quote.scope || '').split('\n').map((line) => line.trim()).filter(Boolean),
    sections,
    discountNote: String(quote.discount_note || '').trim(),
    clientNotes: String(quote.client_notes || '').trim(),
    vatMode: quote.vat_mode || 'oba',
    layout: effectiveQuoteLayout(quote.layout, items),
    totals: quoteTotals(items),
  };
}

export async function createQuotePdfBlob(quote) {
  const model = buildQuotePdfModel(quote);
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  await loadFonts(doc);
  const logo = await loadLogo();
  let y = 0;

  const footer = () => {
    doc.setDrawColor(210, 220, 232); doc.setLineWidth(0.6); doc.line(LEFT, FOOTER_Y - 12, RIGHT, FOOTER_Y - 12);
    doc.setFont(FONT, 'normal'); doc.setFontSize(8.5); doc.setTextColor(...MUTED);
    doc.text(`${QUOTE_COMPANY.phone}   ${QUOTE_COMPANY.mobile}`, LEFT, FOOTER_Y);
    doc.text(`e-mail: ${QUOTE_COMPANY.email}   ${QUOTE_COMPANY.www}`, RIGHT, FOOTER_Y, { align: 'right' });
  };
  const header = (first) => {
    if (logo) doc.addImage(logo, 'PNG', LEFT, 34, 150, 38);
    doc.setFont(FONT, 'normal'); doc.setFontSize(9); doc.setTextColor(...MUTED);
    doc.text([QUOTE_COMPANY.name, QUOTE_COMPANY.street, QUOTE_COMPANY.city], RIGHT, 42, { align: 'right' });
    y = 96;
    if (!first) y = 92;
  };
  const ensure = (needed) => {
    if (y + needed <= FOOTER_Y - 24) return;
    footer();
    doc.addPage();
    header(false);
  };
  const paragraph = (text, { size = 10, bold = false, color = INK, indent = 0, gap = 4 } = {}) => {
    doc.setFont(FONT, bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(text), RIGHT - LEFT - indent);
    for (const line of lines) {
      ensure(size + 4);
      doc.text(line, LEFT + indent, y);
      y += size + 4;
    }
    y += gap;
  };

  header(true);
  doc.setFont(FONT, 'normal'); doc.setFontSize(10); doc.setTextColor(...INK);
  doc.text(`Zawiercie, ${model.date}`, RIGHT, y, { align: 'right' });
  y += 26;
  doc.setFont(FONT, 'bold'); doc.setFontSize(16); doc.setTextColor(...ACCENT);
  doc.text('Oferta', W / 2, y, { align: 'center' });
  y += 16;
  if (model.number) {
    doc.setFont(FONT, 'normal'); doc.setFontSize(9.5); doc.setTextColor(...MUTED);
    doc.text(`nr ${model.number}`, W / 2, y, { align: 'center' });
    y += 22;
  }
  if (model.client.length) {
    paragraph('Dla:', { size: 9.5, color: MUTED, gap: 0 });
    model.client.forEach((line, index) => paragraph(line, { size: 10.5, bold: index === 0, gap: 0 }));
    y += 10;
  }
  if (model.intro) paragraph(model.intro, { size: 10.5, gap: 8 });
  if (model.scope.length) {
    paragraph('Oferta obejmuje:', { size: 10.5, bold: true, gap: 2 });
    for (const line of model.scope) paragraph(`•  ${line}`, { size: 10, indent: 10, gap: 0 });
    y += 10;
  }

  // 15.08: oferta uproszczona (wzór „OSP Parkoszowice”): pozycje z ilością, bez cen, i jedna kwota razem.
  if (model.layout === 'uproszczona') {
    for (const section of model.sections) {
      for (const item of section.items) paragraph(`${item.name} – ${quantityText(item.quantity)} ${item.unit || 'szt.'}`, { size: 10.5, gap: 0 });
    }
    y += 10;
    if (model.discountNote) paragraph(model.discountNote, { size: 10, gap: 6 });
    for (const line of simplifiedTotalLines(model)) paragraph(line, { size: 10.5, bold: true, gap: 0 });
    y += 12;
    if (model.clientNotes) paragraph(model.clientNotes, { size: 10, gap: 8 });
    if (model.validUntil) paragraph(`Oferta ważna do ${model.validUntil}.`, { size: 9.5, color: MUTED, gap: 0 });
    footer();
    return { blob: doc.output('blob'), fileName: quotePdfFileName(quote), model };
  }

  // 15.06: szersze odstępy — „j.m.” i „Cena netto” nie nachodzą na siebie (zgłoszenie właściciela 06.12.2026).
  const col = QUOTE_PDF_COLUMNS;
  const multi = model.sections.length > 1;
  for (const section of model.sections) {
    ensure(60);
    if (section.title) paragraph(section.title, { size: 11, bold: true, color: ACCENT, gap: 2 });
    doc.setFont(FONT, 'bold'); doc.setFontSize(8.5); doc.setTextColor(...MUTED);
    doc.text('Lp.', col.lp, y); doc.text('Nazwa', col.name, y);
    doc.text('Ilość', col.qty, y, { align: 'right' }); doc.text('j.m.', col.unit, y);
    doc.text('Cena netto', col.price, y, { align: 'right' }); doc.text('Wartość netto', col.value, y, { align: 'right' });
    y += 5; doc.setDrawColor(210, 220, 232); doc.line(LEFT, y, RIGHT, y); y += 13;
    section.items.forEach((item, index) => {
      doc.setFont(FONT, 'normal'); doc.setFontSize(9.5);
      const lines = doc.splitTextToSize(String(item.name || ''), col.qty - col.name - 34);
      ensure(lines.length * 13 + 6);
      doc.setTextColor(...INK);
      doc.text(`${index + 1}.`, col.lp, y);
      doc.text(lines, col.name, y);
      doc.text(quantityText(item.quantity), col.qty, y, { align: 'right' });
      doc.text(String(item.unit || 'szt.'), col.unit, y);
      doc.text(formatPLN(item.price_net), col.price, y, { align: 'right' });
      doc.text(formatPLN(itemNet(item)), col.value, y, { align: 'right' });
      y += lines.length * 13 + 4;
    });
    doc.setDrawColor(230, 236, 244); doc.line(LEFT, y - 6, RIGHT, y - 6);
    if (multi) {
      ensure(18);
      doc.setFont(FONT, 'bold'); doc.setFontSize(10); doc.setTextColor(...INK);
      doc.text(`${section.title ? `Razem ${section.title}` : 'Razem'}: ${formatPLN(section.net)} netto`, RIGHT, y + 6, { align: 'right' });
      y += 20;
    }
    y += 8;
  }

  if (model.discountNote) paragraph(model.discountNote, { size: 10, gap: 6 });
  ensure(80);
  doc.setFont(FONT, 'bold'); doc.setFontSize(12); doc.setTextColor(...INK);
  doc.text(`Razem: ${formatPLN(model.totals.net)} netto`, RIGHT, y, { align: 'right' });
  y += 18;
  doc.setFont(FONT, 'normal'); doc.setFontSize(10); doc.setTextColor(...INK);
  if (model.vatMode !== 'firma') { doc.text(`z VAT 8% (dom): ${formatPLN(model.totals.gross8)} brutto`, RIGHT, y, { align: 'right' }); y += 15; }
  if (model.vatMode !== 'dom') { doc.text(`z VAT 23% (firma): ${formatPLN(model.totals.gross23)} brutto`, RIGHT, y, { align: 'right' }); y += 15; }
  y += 10;
  if (model.clientNotes) paragraph(model.clientNotes, { size: 10, gap: 8 });
  if (model.validUntil) paragraph(`Oferta ważna do ${model.validUntil}.`, { size: 9.5, color: MUTED, gap: 0 });
  footer();
  return { blob: doc.output('blob'), fileName: quotePdfFileName(quote), model };
}

/** Otwiera PDF w nowej karcie (okno otwierane w kliknięciu), a gdy przeglądarka nie pozwala — pobiera plik. */
export async function openQuotePdf(loadQuoteForPdf) {
  const previewWindow = typeof window !== 'undefined' && typeof window.open === 'function' ? window.open('', '_blank') : null;
  try {
    if (previewWindow) {
      previewWindow.document.title = 'Wycena';
      previewWindow.document.body.innerHTML = '<p style="font:16px system-ui;padding:24px">Przygotowuję wycenę PDF…</p>';
    }
    const quote = typeof loadQuoteForPdf === 'function' ? await loadQuoteForPdf() : loadQuoteForPdf;
    const { blob, fileName } = await createQuotePdfBlob(quote);
    const url = URL.createObjectURL(blob);
    if (previewWindow) {
      previewWindow.location.replace(url);
    } else {
      const link = document.createElement('a');
      link.href = url; link.download = fileName; link.rel = 'noopener';
      document.body.appendChild(link); link.click(); link.remove();
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 600_000);
    return { fileName };
  } catch (error) {
    try { previewWindow?.close(); } catch {}
    throw error;
  }
}

// WAWIS 15.07 — strona wyceny dla klienta (link z SMS-a / e-maila), bez logowania.
// Pokazuje wycenę jak w PDF: pozycje, etapy, kwota netto i brutto, ważność. Akcje: „Akceptuję” (jednorazowo,
// z opcjonalną uwagą) i „Mam pytanie” (pytanie + telefon firmy). Decyzje właściciela 06.12.2026.
import React, { useEffect, useMemo, useState } from 'react';
import { acceptPublicQuote, askPublicQuote, fetchPublicQuote } from './public-quote-api.js';
import { formatPLN, formatQuoteDate, groupQuoteSections, itemNet, quoteTotals } from '../modules/quotes.js';
import '../public-qr/public-qr.css';
import './public-quote.css';

function toPdfQuote(data) {
  const quote = data?.quote || {};
  const sectionTitles = {};
  for (const item of data?.items || []) {
    if (!sectionTitles[item.section_index] && item.section_title) sectionTitles[item.section_index] = item.section_title;
  }
  return { ...quote, items: data?.items || [], sectionTitles };
}

export default function PublicQuotePage({ token, preview = false }) {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [mode, setMode] = useState('');
  const [note, setNote] = useState('');
  const [question, setQuestion] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState({ field: '', message: '' });
  const [done, setDone] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);

  const load = () => {
    setLoadError('');
    setData(null);
    fetchPublicQuote(token, { preview })
      .then((payload) => setData(payload))
      .catch((error) => setLoadError(error.status === 404 ? 'unknown' : (error.message || 'Nie udało się wczytać wyceny.')));
  };
  useEffect(load, [token, preview]);
  useEffect(() => { document.title = 'WAWIS — wycena'; }, []);

  const items = data?.items || [];
  const sections = useMemo(() => groupQuoteSections(items).map((section) => ({
    ...section, title: items.find((item) => item.section_index === section.index && item.section_title)?.section_title || '',
  })), [items]);
  const totals = useMemo(() => quoteTotals(items), [items]);
  const quote = data?.quote || null;
  const company = data?.company || {};
  // 15.08: oferta uproszczona — pozycje bez cen, jedna kwota „urządzenia wraz z montażem”.
  const simplified = quote?.layout === 'uproszczona';
  const scope = String(quote?.scope || '').split('\n').map((line) => line.trim()).filter(Boolean);
  const state = done === 'accepted' ? 'accepted' : data?.state;

  const callBlock = company.phone ? (
    <a className="pqrCall" href={`tel:${company.phoneHref}`} data-testid="public-quote-call">
      <span className="pqrCallLabel">Zadzwoń do nas</span>
      <span className="pqrCallNumber">{company.phone}</span>
    </a>
  ) : null;

  async function accept(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setFormError({ field: '', message: '' });
    try {
      await acceptPublicQuote({ token, note: note.trim(), website });
      setDone('accepted');
      setMode('');
      window.scrollTo?.({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setFormError({ field: 'accept', message: error.message });
    } finally {
      setBusy(false);
    }
  }

  async function ask(event) {
    event.preventDefault();
    if (busy) return;
    if (question.trim().length < 3) {
      setFormError({ field: 'text', message: 'Wpisz pytanie.' });
      return;
    }
    if (phone.trim() && phone.replace(/\D/g, '').length < 9) {
      setFormError({ field: 'phone', message: 'Numer telefonu powinien mieć 9 cyfr.' });
      return;
    }
    setBusy(true);
    setFormError({ field: '', message: '' });
    try {
      await askPublicQuote({ token, text: question.trim(), phone: phone.trim(), website });
      setDone('question');
      setMode('');
      setQuestion('');
    } catch (error) {
      setFormError({ field: error.field || 'question', message: error.message });
    } finally {
      setBusy(false);
    }
  }

  async function downloadPdf() {
    if (pdfBusy || !data) return;
    setPdfBusy(true);
    try {
      const { createQuotePdfBlob } = await import('../modules/quote-pdf.js');
      const { blob, fileName } = await createQuotePdfBlob(toPdfQuote(data));
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = fileName; link.rel = 'noopener';
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 600_000);
    } catch {
      setFormError({ field: 'pdf', message: 'Nie udało się przygotować PDF. Spróbuj ponownie.' });
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <div className="pqrPage pquPage" data-testid="public-quote-page">
      <header className="pqrHeader">
        <img src="/logo.png" alt="WAWIS" className="pquLogo" />
      </header>

      <main className="pqrMain">
        {preview ? <p className="pquPreview" role="note">Podgląd pracownika — otwarcie nie jest liczone jako otwarcie przez klienta.</p> : null}
        {!data && !loadError ? <p className="pqrMuted" role="status">Wczytywanie wyceny…</p> : null}
        {loadError === 'unknown' ? (
          <section className="pqrCard" role="alert">
            <h1>Nie znaleziono wyceny</h1>
            <p>Link jest nieprawidłowy albo niepełny. Sprawdź, czy otwierasz cały link z wiadomości, albo zadzwoń do nas.</p>
          </section>
        ) : null}
        {loadError && loadError !== 'unknown' ? (
          <section className="pqrCard" role="alert">
            <h1>Nie udało się wczytać</h1>
            <p>{loadError}</p>
            <button type="button" className="pqrBtn pqrBtnGhost" onClick={load}>Spróbuj ponownie</button>
          </section>
        ) : null}

        {data && state === 'inactive' ? (
          <section className="pqrCard" role="alert" data-testid="public-quote-inactive">
            <h1>Wycena nieaktualna</h1>
            <p>Ta wycena została wycofana. Zadzwoń do nas — przygotujemy aktualną.</p>
            {callBlock}
          </section>
        ) : null}

        {data && quote ? (
          <>
            {state === 'accepted' ? (
              <section className="pqrCard pqrDone" role="status" data-testid="public-quote-accepted">
                <div className="pqrDoneIcon" aria-hidden="true">✓</div>
                <h1>Wycena zaakceptowana</h1>
                <p>Dziękujemy! Zadzwonimy, żeby ustalić termin montażu.</p>
              </section>
            ) : null}
            {state === 'expired' ? (
              <section className="pqrCard pquExpired" role="alert" data-testid="public-quote-expired">
                <h1>Wycena po terminie ważności</h1>
                <p>Wycena była ważna do {formatQuoteDate(quote.valid_until)}. Zadzwoń — sprawdzimy aktualne ceny.</p>
                {callBlock}
              </section>
            ) : null}
            {done === 'question' ? (
              <section className="pqrCard pqrDone" role="status" data-testid="public-quote-question-sent">
                <h1>Pytanie dotarło</h1>
                <p>Odpowiemy najszybciej, jak to możliwe. Jeśli sprawa jest pilna, zadzwoń.</p>
              </section>
            ) : null}

            <section className="pqrCard pquCard" aria-label="Wycena">
              <div className="pqrEyebrow">Wycena {quote.number}</div>
              <h1>{quote.client_name || 'Wycena'}</h1>
              <dl className="pqrFacts">
                <dt>Data</dt><dd>{formatQuoteDate(quote.issue_date)}</dd>
                {quote.valid_until ? (<><dt>Ważna do</dt><dd>{formatQuoteDate(quote.valid_until)}</dd></>) : null}
              </dl>
              {quote.intro ? <p>{quote.intro}</p> : null}
              {scope.length ? (
                <div>
                  <strong>Oferta obejmuje:</strong>
                  <ul className="pquScope">{scope.map((line) => <li key={line}>{line}</li>)}</ul>
                </div>
              ) : null}
            </section>

            {sections.map((section) => (
              <section key={section.index} className="pqrCard pquCard" aria-label={section.title || 'Pozycje'}>
                {section.title ? <h2 className="pquSectionTitle">{section.title}</h2> : null}
                <ul className="pquItems">
                  {section.items.map((item, index) => (
                    <li key={`${section.index}-${index}`} className="pquItem" data-testid="public-quote-item">
                      <span className="pquItemName">{item.name}</span>
                      {simplified ? (
                        <span className="pquItemQty">{String(item.quantity).replace('.', ',')} {item.unit}</span>
                      ) : (
                        <>
                          <span className="pquItemQty">{String(item.quantity).replace('.', ',')} {item.unit} × {formatPLN(item.price_net)}</span>
                          <span className="pquItemValue">{formatPLN(itemNet(item))}</span>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
                {sections.length > 1 && !simplified ? <div className="pquSectionSum">Razem {section.title}: <strong>{formatPLN(section.net)}</strong> netto</div> : null}
              </section>
            ))}

            <section className="pqrCard pquTotals" aria-label="Podsumowanie" data-testid="public-quote-totals">
              {quote.discount_note ? <p>{quote.discount_note}</p> : null}
              <div className="pquTotal main"><span>{simplified ? 'Koszt urządzeń wraz z montażem' : 'Razem netto'}</span><strong data-testid="public-quote-net">{formatPLN(totals.net)}</strong></div>
              {quote.vat_mode !== 'firma' ? <div className="pquTotal"><span>z VAT 8% (dom)</span><strong>{formatPLN(totals.gross8)}</strong></div> : null}
              {quote.vat_mode !== 'dom' ? <div className="pquTotal"><span>z VAT 23% (firma)</span><strong>{formatPLN(totals.gross23)}</strong></div> : null}
              {quote.client_notes ? <p className="pquNotes">{quote.client_notes}</p> : null}
              <button type="button" className="pqrBtn pqrBtnGhost" onClick={() => void downloadPdf()} disabled={pdfBusy} data-testid="public-quote-pdf">
                {pdfBusy ? 'Przygotowuję PDF…' : 'Pobierz PDF'}
              </button>
              {formError.field === 'pdf' ? <p className="pqrError" role="alert">{formError.message}</p> : null}
            </section>

            {state === 'open' ? (
              <section className="pqrCard" aria-label="Odpowiedź na wycenę">
                <div className="pqrChoices" role="group" aria-label="Odpowiedź">
                  <button type="button" className={`pqrChoice pquAccept ${mode === 'accept' ? 'pqrChoiceActive' : ''}`} aria-pressed={mode === 'accept'}
                    onClick={() => { setMode('accept'); setFormError({ field: '', message: '' }); }}>Akceptuję</button>
                  <button type="button" className={`pqrChoice ${mode === 'question' ? 'pqrChoiceActive' : ''}`} aria-pressed={mode === 'question'}
                    onClick={() => { setMode('question'); setFormError({ field: '', message: '' }); }}>Mam pytanie</button>
                </div>
                {mode === 'accept' ? (
                  <form className="pqrForm" onSubmit={accept} noValidate data-testid="public-quote-accept-form">
                    <h2>Akceptacja wyceny {quote.number}</h2>
                    <label htmlFor="pqu-note">Uwagi (opcjonalnie), np. dogodny termin</label>
                    <textarea id="pqu-note" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)}
                      placeholder="Np. najlepiej po 15 grudnia, w godzinach popołudniowych" />
                    <div className="pqrTrap" aria-hidden="true">
                      <label htmlFor="pqu-website">Strona www</label>
                      <input id="pqu-website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                    </div>
                    {formError.field === 'accept' ? <p className="pqrError" role="alert">{formError.message}</p> : null}
                    <button type="submit" className="pqrBtn" disabled={busy}>{busy ? 'Zapisywanie…' : `Potwierdzam akceptację — ${formatPLN(totals.net)} netto`}</button>
                    <p className="pqrPrivacy">Akceptacja to potwierdzenie zamówienia. Zadzwonimy, żeby ustalić termin.</p>
                  </form>
                ) : null}
                {mode === 'question' ? (
                  <form className="pqrForm" onSubmit={ask} noValidate data-testid="public-quote-question-form">
                    <h2>Pytanie do wyceny</h2>
                    {callBlock}
                    <label htmlFor="pqu-question">Twoje pytanie</label>
                    <textarea id="pqu-question" rows={4} maxLength={1000} value={question} aria-invalid={formError.field === 'text'}
                      onChange={(e) => setQuestion(e.target.value)} placeholder="Np. czy można zamontować jednostkę na balkonie?" />
                    {formError.field === 'text' ? <p className="pqrError" role="alert">{formError.message}</p> : null}
                    <label htmlFor="pqu-phone">Telefon do kontaktu (opcjonalnie)</label>
                    <input id="pqu-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} aria-invalid={formError.field === 'phone'}
                      onChange={(e) => setPhone(e.target.value)} placeholder="np. 600 100 200" />
                    {formError.field === 'phone' ? <p className="pqrError" role="alert">{formError.message}</p> : null}
                    <div className="pqrTrap" aria-hidden="true">
                      <label htmlFor="pqu-website2">Strona www</label>
                      <input id="pqu-website2" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                    </div>
                    {formError.message && !['text', 'phone', 'accept', 'pdf'].includes(formError.field) ? <p className="pqrError" role="alert">{formError.message}</p> : null}
                    <button type="submit" className="pqrBtn" disabled={busy}>{busy ? 'Wysyłanie…' : 'Wyślij pytanie'}</button>
                  </form>
                ) : null}
              </section>
            ) : null}
            {state !== 'expired' ? callBlock : null}
          </>
        ) : null}
      </main>

      <footer className="pqrFooter pquFooter">
        <span>{company.name || 'WaWis Chłodnictwo i Klimatyzacja Piotr Wasik'}</span>
        <span>{[company.street, company.city].filter(Boolean).join(', ')}</span>
        <span>{[company.email, company.www].filter(Boolean).join(' · ')}</span>
      </footer>
    </div>
  );
}

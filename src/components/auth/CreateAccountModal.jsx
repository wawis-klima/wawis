// WAWIS 15.71 — „Załóż konto”: administrator zakłada konto pracownikowi (Diagnostyka i „Godziny” → osoby bez konta).
// Hasło jest widoczne celowo: administrator wymyśla je i przekazuje pracownikowi, a w aplikacji nie ma zmiany hasła.
import React, { useState } from 'react';
import AppModal from '../../mobile791/components/modals/AppModal.jsx';
import { createUserAccount, newAccountError } from '../../modules/user-access.js';
import '../work-time/work-time.css';

const PLAIN = { autoComplete: 'off', autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false };

export default function CreateAccountModal({ supabase, person = null, onClose, onCreated }) {
  const [form, setForm] = useState({ name: person?.name || '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const [copied, setCopied] = useState('');
  const change = (key) => (event) => { setError(''); setForm({ ...form, [key]: event.target.value }); };

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    const problem = newAccountError(form);
    if (problem) { setError(problem); return; }
    setBusy(true); setError('');
    try {
      const account = await createUserAccount({ supabase, ...form, personId: person?.id || null });
      setCreated(account);
      void onCreated?.(account);
    } catch (failure) { setError(failure.message); }
    setBusy(false);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(`WAWIS: ${window.location.origin}\nE-mail: ${created.email}\nHasło: ${form.password}`);
      setCopied('Skopiowano.');
    } catch (_) { setCopied('Nie udało się skopiować. Przepisz dane.'); }
  }

  if (created) {
    return (
      <AppModal open contentClassName="card modal wtModal" closeOnOverlay={false}>
        <div data-testid="account-created">
          <h3 className="wtModalTitle">Konto gotowe</h3>
          <p>{created.name} może się już zalogować. Przekaż te dane:</p>
          <p>E-mail: <strong>{created.email}</strong><br />Hasło: <strong>{form.password}</strong></p>
          <p className="wtMuted">Zapisz hasło teraz. Po zamknięciu nie da się go odczytać.</p>
          {created.linked === true ? <p className="wtMuted">Brelok, godziny i urlop z „Godzin” są już na tym koncie.</p> : null}
          {created.linked === false ? <p className="wtError" role="alert">Godziny nie przeszły na konto. W „Godziny” → „Breloki i iPad” wybierz przy tej osobie „Ma już konto”.</p> : null}
          {copied ? <p className="wtMuted" role="status">{copied}</p> : null}
          <div className="wtModalActions">
            <button type="button" className="btn" onClick={copy}>Kopiuj</button>
            <button type="button" className="btn primary" onClick={onClose}>Gotowe</button>
          </div>
        </div>
      </AppModal>
    );
  }
  return (
    <AppModal open onClose={busy ? undefined : onClose} contentClassName="card modal wtModal" closeOnOverlay={false}>
      <form data-testid="create-account-modal" noValidate onSubmit={save}>
        <h3 className="wtModalTitle">Załóż konto</h3>
        <label className="wtField">Imię i nazwisko<input className="input" type="text" autoComplete="off" maxLength={80} value={form.name} onChange={change('name')} /></label>
        <label className="wtField">E-mail (login)<input className="input" type="email" inputMode="email" maxLength={200} {...PLAIN} value={form.email} onChange={change('email')} /></label>
        <label className="wtField">Hasło (co najmniej 8 znaków)<input className="input" type="text" maxLength={72} {...PLAIN} value={form.password} onChange={change('password')} /></label>
        <p className="wtMuted">{person ? 'Brelok, godziny i urlop przejdą na to konto. ' : ''}Konto pracownika działa od razu, bez potwierdzania mailem.</p>
        {error ? <p className="wtError" role="alert">{error}</p> : null}
        <div className="wtModalActions">
          <button type="button" className="btn" disabled={busy} onClick={onClose}>Anuluj</button>
          <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Zakładanie…' : 'Załóż konto'}</button>
        </div>
      </form>
    </AppModal>
  );
}

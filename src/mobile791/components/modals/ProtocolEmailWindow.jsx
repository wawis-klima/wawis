import React from "react";
import AppModal from "./AppModal.jsx";
import { FINISH_ACTIONS, FINISH_CANCEL, FINISH_CONFIRM, FINISH_MESSAGE, FINISH_PANEL, FINISH_TITLE } from "./ConfirmActionModal.jsx";
import { loadJobProtocolRecord } from "../../modules/job-protocol-storage.js";
import { getJobProtocolRecipientEmail, PROTOCOL_EMAIL_NO_CONNECTION, sendJobProtocolEmail } from "../../modules/job-protocol-email.js";
import { decideProtocolEmail, formatProtocolEmailDate, getProtocolEmailState, loadProtocolEmailLog } from "../../modules/protocol-email-status.js";
import { isTransientSupabaseError } from "../../modules/supabase-errors.js";

const READ_TIMEOUT_MS = 5000;
const RETRY_DELAY_MS = 30_000;
const CONFIRM_DELAY_MS = 5000;
const FREE_SCREEN_CHECK_MS = 700;
const STRONG = { color: "var(--wr-text-c-10203a)", fontWeight: 700, overflowWrap: "anywhere" };
const ERROR = { ...FINISH_MESSAGE, color: "var(--wr-text-red-700)", fontWeight: 700 };
const SINGLE_ACTION = { ...FINISH_ACTIONS, gridTemplateColumns: "minmax(0, 1fr)" };

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const isOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;
// iPhone nazywa zerwane połączenie po swojemu („The network connection was lost”, „The Internet connection appears to be offline”).
const isConnectionProblem = (problem) => isTransientSupabaseError(problem)
  || /network connection|internet connection|offline|fetch/i.test(String(problem?.message || ""));

async function loadTarget({ supabase, jobId }) {
  const [jobResult, protocolResult, entries] = await Promise.all([
    supabase.from("jobs").select("id, client, status, email").eq("id", jobId).maybeSingle(),
    loadJobProtocolRecord({ supabase, jobId, timeoutMs: READ_TIMEOUT_MS }),
    loadProtocolEmailLog({ supabase, jobId }),
  ]);
  if (jobResult.error) throw jobResult.error;
  const job = jobResult.data;
  const record = protocolResult.record;
  const state = getProtocolEmailState({ entries, record });
  return { job, record, state, decision: decideProtocolEmail({ state, job, record }) };
}

// 15.61: wysyłka protokołu po zakończeniu montażu i informacja, czy mail wyszedł (telefon i komputer).
// Klient bez żadnego maila → wysyłka od razu; klient z wcześniejszą wersją → pytanie; brak adresu → sama informacja.
// Adres i dziennik bierzemy świeżo z serwera. Mail nie pójdzie dwa razy: decyduje dziennik i stały klucz próby.
export default function ProtocolEmailWindow({ supabase, jobId, resumed = false, onSettled, onSent, onClose }) {
  const [target, setTarget] = React.useState(null);
  const [phase, setPhase] = React.useState("checking");
  const [error, setError] = React.useState("");
  const [hidden, setHidden] = React.useState(resumed);
  const [screenFree, setScreenFree] = React.useState(false);
  const [retryKey, setRetryKey] = React.useState(0);
  const busyRef = React.useRef(false);
  const mountedRef = React.useRef(false);
  const hiddenRef = React.useRef(hidden);
  hiddenRef.current = hidden;
  const callbacks = React.useRef({});
  callbacks.current = { onSettled, onSent, onClose };

  React.useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  function markSent() {
    callbacks.current.onSettled?.(jobId);
    callbacks.current.onSent?.(jobId);
    if (!mountedRef.current) return;
    // Schowane okno nie wyskakuje po udanej wysyłce — status widać przy protokole.
    if (hiddenRef.current) callbacks.current.onClose?.();
    else setPhase("sent");
  }

  function fail(problem, { loading = false } = {}) {
    if (!mountedRef.current) return;
    if (isOffline() || problem?.code === PROTOCOL_EMAIL_NO_CONNECTION || (loading && isConnectionProblem(problem))) {
      setPhase("waiting");
      return;
    }
    setError(problem?.message || "Nie udało się wysłać protokołu.");
    setPhase("failed");
    setHidden(false);
  }

  async function send(next) {
    setPhase("sending");
    setError("");
    try {
      await sendJobProtocolEmail({ supabase, job: next.job, record: next.record });
      markSent();
    } catch (problem) {
      if (problem?.code === "PROTOCOL_EMAIL_PENDING") {
        // Poprzednie żądanie mogło właśnie się kończyć — sprawdzamy dziennik, zamiast od razu zgłaszać problem.
        await wait(CONFIRM_DELAY_MS);
        const confirmed = await loadTarget({ supabase, jobId }).catch(() => null);
        if (confirmed?.state.kind === "sent" && !confirmed.state.pdfChanged) { markSent(); return; }
      }
      fail(problem);
    }
  }

  async function run({ confirmed = false } = {}) {
    if (busyRef.current) return;
    busyRef.current = true;
    if (phase !== "checking") setPhase("sending");
    try {
      const next = await loadTarget({ supabase, jobId });
      if (!mountedRef.current) return;
      setTarget(next);
      if (next.decision === "none") callbacks.current.onClose?.();
      else if (next.decision === "no-address") {
        callbacks.current.onSettled?.(jobId);
        if (hiddenRef.current) callbacks.current.onClose?.();
        else setPhase("no-address");
      }
      else if (next.decision === "ask" && !confirmed) { setPhase("ask"); setHidden(false); }
      else await send(next);
    } catch (problem) {
      fail(problem, { loading: true });
    } finally {
      busyRef.current = false;
    }
  }

  React.useEffect(() => {
    // Zero opóźnienia, ale z możliwością odwołania: podwójne zamontowanie (StrictMode) nie uruchamia dwóch wysyłek.
    const timer = setTimeout(() => { void run(); }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId, retryKey, supabase]);

  // Brak połączenia: ponawiamy po powrocie internetu, a przy słabym zasięgu co pół minuty.
  React.useEffect(() => {
    if (phase !== "waiting") return undefined;
    const retry = () => setRetryKey((value) => value + 1);
    const timer = setInterval(() => { if (!isOffline()) retry(); }, RETRY_DELAY_MS);
    window.addEventListener("online", retry);
    return () => { clearInterval(timer); window.removeEventListener("online", retry); };
  }, [phase]);

  // Okno czeka, aż ekran będzie wolny — nie może przerwać np. podpisu innego klienta. Sama wysyłka nie czeka.
  const wantsScreen = phase !== "checking" && !hidden;
  React.useEffect(() => {
    if (!wantsScreen) { setScreenFree(false); return undefined; }
    if (screenFree) return undefined;
    const check = () => { if (!document.querySelector(".appModalOverlay")) setScreenFree(true); };
    check();
    const timer = setInterval(check, FREE_SCREEN_CHECK_MS);
    return () => clearInterval(timer);
  }, [screenFree, wantsScreen]);

  if (!wantsScreen || !screenFree) return null;

  const address = getJobProtocolRecipientEmail(target?.job);
  const client = String(target?.job?.client || "").trim();
  const view = {
    sending: { title: "Wysyłam protokół do klienta…" },
    sent: { title: "Protokół wysłany do klienta" },
    waiting: { title: "Protokół czeka na wysłanie" },
    failed: { title: "Protokół nie został wysłany" },
    "no-address": { title: "Protokół nie został wysłany" },
    ask: { title: "Wysłać poprawiony protokół?" },
  }[phase];
  const working = phase === "sending";
  const single = phase === "sent" || phase === "no-address" || phase === "waiting" || working;
  const hide = () => setHidden(true);
  const close = working || phase === "waiting" ? hide : onClose;

  return (
    <AppModal
      open
      onClose={close}
      overlayClassName="confirmDeleteOverlay"
      contentClassName="wawisProtocolEmailWindow1561"
      contentStyle={FINISH_PANEL}
      closeOnOverlay={false}
    >
      <div role="heading" aria-level={2} style={FINISH_TITLE}>{view.title}</div>
      {client ? <div style={{ ...FINISH_MESSAGE, ...STRONG }}>{client}</div> : null}
      {address && phase !== "no-address" ? <div style={FINISH_MESSAGE}>Na adres <span data-testid="protocol-email-address" style={STRONG}>{address}</span></div> : null}
      {phase === "ask" ? <div style={FINISH_MESSAGE}>Klient dostał wcześniejszą wersję ({formatProtocolEmailDate(target.state.at)}).</div> : null}
      {phase === "no-address" ? <div style={FINISH_MESSAGE}>{address ? `Adres e-mail w montażu jest nieprawidłowy: ${address}` : "W montażu nie ma adresu e-mail klienta."}</div> : null}
      {phase === "waiting" ? <div style={FINISH_MESSAGE}>Brak połączenia. Protokół wyjdzie sam, gdy wróci internet.</div> : null}
      {phase === "failed" ? <div role="alert" style={ERROR}>{error}</div> : null}
      {single ? (
        <div style={SINGLE_ACTION}>
          <button type="button" style={working ? FINISH_CANCEL : FINISH_CONFIRM} onClick={close}>{working ? "Schowaj" : "OK"}</button>
        </div>
      ) : (
        <div style={FINISH_ACTIONS}>
          <button type="button" style={FINISH_CANCEL} onClick={onClose}>{phase === "ask" ? "Nie teraz" : "Zamknij"}</button>
          <button type="button" style={FINISH_CONFIRM} onClick={() => void run({ confirmed: phase === "ask" })}>{phase === "ask" ? "Wyślij" : "Spróbuj ponownie"}</button>
        </div>
      )}
    </AppModal>
  );
}

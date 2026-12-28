import React from "react";
import AppModal from "./AppModal.jsx";
import { FINISH_ACTIONS, FINISH_CANCEL, FINISH_CONFIRM, FINISH_MESSAGE, FINISH_PANEL, FINISH_TITLE } from "./ConfirmActionModal.jsx";
import { loadJobProtocolRecord } from "../../modules/job-protocol-storage.js";
import { getJobProtocolRecipientEmail, JOB_PROTOCOL_EMAIL_SENDER, sendJobProtocolEmail } from "../../modules/job-protocol-email.js";
import { formatProtocolEmailDate, getProtocolEmailState, loadProtocolEmailLog, shouldAskToSendProtocol } from "../../modules/protocol-email-status.js";

const PROMPT_READ_TIMEOUT_MS = 5000;
const ADDRESS = { color: "var(--wr-text-c-10203a)", fontWeight: 700, overflowWrap: "anywhere" };
const ERROR = { ...FINISH_MESSAGE, color: "var(--wr-text-red-700)", fontWeight: 700 };
const SINGLE_ACTION = { ...FINISH_ACTIONS, gridTemplateColumns: "minmax(0, 1fr)" };

// 15.60: pytanie po zakończeniu montażu (albo po podpisie na montażu już zakończonym). Samo nic nie wysyła —
// mail idzie dopiero po „Wyślij”. Adres i status bierzemy świeżo z serwera, więc widać dokładnie ten adres,
// na który pójdzie wiadomość. Gdy nie ma o co pytać (brak adresu, już wysłany, brak zasięgu), okna nie ma.
export default function ProtocolEmailPrompt({ supabase, jobId, onSent, onClose }) {
  const [target, setTarget] = React.useState(null);
  const [phase, setPhase] = React.useState("ask");
  const [error, setError] = React.useState("");
  const sendingRef = React.useRef(false);
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [jobResult, protocolResult, entries] = await Promise.all([
          supabase.from("jobs").select("id, status, email").eq("id", jobId).maybeSingle(),
          loadJobProtocolRecord({ supabase, jobId, timeoutMs: PROMPT_READ_TIMEOUT_MS }),
          loadProtocolEmailLog({ supabase, jobId }),
        ]);
        if (cancelled) return;
        if (jobResult.error) throw jobResult.error;
        const job = jobResult.data;
        const record = protocolResult.record;
        const state = getProtocolEmailState({ entries, record });
        if (shouldAskToSendProtocol({ state, job, record })) setTarget({ job, record, state });
        else onCloseRef.current?.();
      } catch (loadError) {
        console.warn("Nie udało się sprawdzić, czy zapytać o wysłanie protokołu.", loadError?.message || loadError);
        if (!cancelled) onCloseRef.current?.();
      }
    })();
    return () => { cancelled = true; };
  }, [jobId, supabase]);

  async function send() {
    if (!target || sendingRef.current) return;
    sendingRef.current = true;
    setPhase("sending");
    setError("");
    try {
      await sendJobProtocolEmail({ supabase, job: target.job, record: target.record });
      setPhase("sent");
      onSent?.(jobId);
    } catch (sendError) {
      setError(sendError?.message || "Nie udało się wysłać protokołu.");
      setPhase("ask");
    } finally {
      sendingRef.current = false;
    }
  }

  if (!target) return null;
  const address = getJobProtocolRecipientEmail(target.job);
  const sending = phase === "sending";
  const correction = target.state.kind !== "none";

  return (
    <AppModal
      open
      onClose={sending ? undefined : onClose}
      overlayClassName="confirmDeleteOverlay"
      contentClassName="wawisProtocolEmailPrompt1560"
      contentStyle={FINISH_PANEL}
      closeOnOverlay={false}
      closeOnEscape={!sending}
    >
      {phase === "sent" ? (
        <>
          <div role="heading" aria-level={2} style={FINISH_TITLE}>Protokół wysłany</div>
          <div role="status" style={FINISH_MESSAGE}>Na adres <span style={ADDRESS}>{address}</span></div>
          <div style={SINGLE_ACTION}>
            <button type="button" style={FINISH_CONFIRM} onClick={onClose}>OK</button>
          </div>
        </>
      ) : (
        <>
          <div role="heading" aria-level={2} style={FINISH_TITLE}>{correction ? "Wysłać poprawiony protokół?" : "Wysłać protokół do klienta?"}</div>
          <div style={FINISH_MESSAGE}>Na adres <span data-testid="protocol-email-address" style={ADDRESS}>{address}</span></div>
          <div style={FINISH_MESSAGE}>
            {correction
              ? `Klient dostał wcześniejszą wersję (${formatProtocolEmailDate(target.state.at)}).`
              : `PDF z podpisem wyjdzie z ${JOB_PROTOCOL_EMAIL_SENDER}.`}
          </div>
          {error ? <div role="alert" style={ERROR}>{error}</div> : null}
          <div style={FINISH_ACTIONS}>
            <button type="button" style={FINISH_CANCEL} onClick={onClose} disabled={sending}>Nie teraz</button>
            <button type="button" style={FINISH_CONFIRM} onClick={send} disabled={sending}>{sending ? "Wysyłam…" : error ? "Spróbuj ponownie" : "Wyślij"}</button>
          </div>
        </>
      )}
    </AppModal>
  );
}

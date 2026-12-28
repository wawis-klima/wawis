// WAWIS 15.62 — zegar w górnym pasku telefonu administratora: ile osób jest teraz w pracy; dotknięcie otwiera „Godziny”.
import React, { useEffect, useState } from 'react';
import { loadWorkTimeStatus } from '../../../modules/work-time.js';

const REFRESH_MS = 60_000;

export default function WorkTimeClockButton({ supabase, onOpen }) {
  const [atWork, setAtWork] = useState(0);
  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      // Bez internetu albo przy błędzie zostaje ostatnia liczba — zegar nigdy nie przeszkadza w pracy z montażami.
      loadWorkTimeStatus({ supabase }).then((count) => { if (active) setAtWork(count); }).catch(() => {});
    };
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => { active = false; clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [supabase]);
  const label = atWork ? `Godziny pracy. Teraz w pracy: ${atWork}` : 'Godziny pracy';
  return (
    <button type="button" className="mobileActionBtn wawisOneLineAction wawisWorkTimeButton" onClick={() => onOpen?.()} title={label} aria-label={label} data-testid="work-time-open">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.2 2" /></svg>
      {atWork ? <span className="wawisWorkTimeCount" data-testid="work-time-count" aria-hidden="true">{atWork}</span> : null}
    </button>
  );
}

import { useCallback, useEffect, useRef, useState } from "react";

// WAWIS 15.61: montaże, których protokół ma wyjść do klienta po zakończeniu. Kolejka, bo po powrocie zasięgu może się
// zakończyć kilka montaży naraz. Zapis w telefonie (osobno dla każdego użytkownika), żeby zamknięcie aplikacji między
// „Zakończ” a wysyłką nie zgubiło maila — po otwarciu okno samo sprawdza dziennik serwera i wysyła tylko brakujące.
const STORAGE_KEY = "wawis-protocol-email-queue-v1561";

function readStored(userId) {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(`${STORAGE_KEY}:${userId}`) || "[]");
    return Array.isArray(parsed) ? [...new Set(parsed.map((id) => String(id || "")).filter(Boolean))] : [];
  } catch { return []; }
}

function writeStored(userId, jobIds) {
  try {
    if (jobIds.length) window.localStorage.setItem(`${STORAGE_KEY}:${userId}`, JSON.stringify(jobIds));
    else window.localStorage.removeItem(`${STORAGE_KEY}:${userId}`);
  } catch { /* brak pamięci przeglądarki: kolejka działa do zamknięcia aplikacji */ }
}

export function useProtocolEmailQueue(profileId) {
  const userId = String(profileId || "").trim();
  const userIdRef = useRef(userId);
  userIdRef.current = userId;
  const [queue, setQueue] = useState({ userId: "", items: [] });

  useEffect(() => {
    setQueue({ userId, items: userId ? readStored(userId).map((jobId) => ({ jobId, resumed: true })) : [] });
  }, [userId]);

  const enqueue = useCallback((jobId) => {
    const id = String(jobId || "").trim();
    const owner = userIdRef.current;
    if (!id || !owner) return;
    writeStored(owner, [...new Set([...readStored(owner), id])]);
    setQueue((current) => {
      const items = current.userId === owner ? current.items : [];
      return items.some((item) => item.jobId === id) ? current : { userId: owner, items: [...items, { jobId: id, resumed: false }] };
    });
  }, []);

  // Załatwione (wysłany / nie ma czego wysyłać / decyzja użytkownika): nie wracać do tego po ponownym otwarciu.
  const settle = useCallback((jobId) => {
    const owner = userIdRef.current;
    if (owner) writeStored(owner, readStored(owner).filter((id) => id !== String(jobId)));
  }, []);

  const finish = useCallback((jobId) => {
    settle(jobId);
    setQueue((current) => ({ ...current, items: current.items.filter((item) => item.jobId !== String(jobId)) }));
  }, [settle]);

  return { current: userId && queue.userId === userId ? queue.items[0] || null : null, enqueue, settle, finish };
}

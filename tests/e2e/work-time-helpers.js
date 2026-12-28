// WAWIS 15.62 — wspólne dane testów „Godzin”: poniedziałek 28.12.2026, 12:30. Osoby i breloki fikcyjne.
export const NOW = '2026-12-28T12:30:00+01:00';
export const entry = (id, profile, name, date, from, to, extra = {}) => ({
  id, profile_id: profile, person_name: name, work_date: date, started_at: new Date(`${date}T${from}:20+01:00`).toISOString(),
  ended_at: to ? new Date(`${date}T${to}:40+01:00`).toISOString() : null, start_source: 'card', end_source: to ? 'card' : null, ...extra,
});
export const JAN = ['e2e-jan', 'Jan Próbny'];
export const EWA = ['e2e-ewa', 'Ewa Testowa'];

export async function seedWorkTime(page) {
  await page.evaluate(({ entries, people }) => {
    window.__KLIMA_MOCK_SUPABASE__.mutate((store) => {
      for (const [id, name] of people) if (!store.profiles.some((row) => row.id === id)) store.profiles.push({ id, full_name: name, email: `${id}@example.test`, role: 'Pracownik' });
      store.work_time_entries = JSON.parse(JSON.stringify(entries));
      store.work_time_cards = [
        { id: 'card-jan', profile_id: 'e2e-jan', person_name: 'Jan Próbny', card_uid: '0011112222', created_at: '2026-12-01T08:00:00Z' },
        { id: 'card-ewa', profile_id: 'e2e-ewa', person_name: 'Ewa Testowa', card_uid: '0033334444', created_at: '2026-12-01T08:00:00Z' },
      ];
      store.work_time_unknown_cards = [{ uid: '0055556789', at: '2026-12-28T11:20:00Z' }];
      store.work_time_devices = [{ id: 'dev-1', name: 'iPad przy wejściu', created_at: '2026-12-01T08:00:00Z', last_seen_at: '2026-12-28T11:29:00Z' }];
    });
  }, {
    people: [JAN, EWA],
    entries: [
      entry('e-1', ...JAN, '2026-12-28', '06:58', null),
      entry('e-2', ...EWA, '2026-12-28', '07:12', '12:05'),
      entry('e-3', ...JAN, '2026-12-23', '07:00', null),
      entry('e-4', ...EWA, '2026-12-23', '06:55', '15:31'),
      entry('e-5', ...JAN, '2026-12-22', '07:20', '15:20'),
    ],
  });
}

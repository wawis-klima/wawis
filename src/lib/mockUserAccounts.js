// WAWIS 15.71 — zakładanie kont w atrapach bazy: te same reguły co funkcja serwera (jeden plik logic.ts), inne tylko zapisy.
// Plik nie trafia do aplikacji.
import { createAccount, NEW_ACCOUNT_ROLE, parseAccountRequest } from '../../supabase/functions/create-user-account/logic.ts';
import { mockWorkTimeRpc } from './mockWorkTime.js';

const refuse = (error) => ({ data: null, error: { message: 'Edge Function returned a non-2xx status code', context: { json: async () => ({ error }) } } });

export async function mockCreateUserAccount({ store, body, me, now, createMockUser }) {
  const profile = (store.profiles || []).find((item) => String(item.id) === String(me));
  if (profile?.role !== 'Administrator') return refuse('Konta zakłada tylko administrator.');
  if (store.mockCreateAccountOffline) return { data: null, error: { message: 'Failed to send a request to the Edge Function' } };
  const parsed = parseAccountRequest(JSON.stringify(body));
  if (!parsed.ok) return refuse(parsed.error);
  const outcome = await createAccount(parsed.input, {
    listAccountNames: async () => ({ names: store.profiles.map((item) => item.full_name || ''), error: null }),
    listGuests: async () => ({ guests: (store.work_time_people || []).filter((item) => !item.archived_at), error: null }),
    createUser: async ({ name, email }) => {
      if (store.profiles.some((item) => String(item.email || '').toLowerCase() === email)) return { id: '', error: { code: 'email_exists' } };
      const id = `mock-account-${store.profiles.length + 1}`;
      store.users.push(createMockUser({ id, email, full_name: name, role: NEW_ACCOUNT_ROLE }));
      store.profiles.push({ id, email, full_name: name, role: 'Oczekujący' });
      return { id, error: null };
    },
    approve: async (id, name) => {
      Object.assign(store.profiles.find((item) => item.id === id), { role: NEW_ACCOUNT_ROLE, full_name: name });
      return { role: NEW_ACCOUNT_ROLE, error: null };
    },
    removeUser: async () => ({ error: null }),
    linkGuest: async (guestId, id) => ({
      error: store.mockLinkGuestError ? { message: 'atrapa' }
        : mockWorkTimeRpc({ store, name: 'admin_work_time_link_person_v1570', payload: { p_person_id: guestId, p_profile_id: id }, isAdmin: true, userId: me, now }).error,
    }),
  });
  return outcome.status === 200 ? { data: outcome.body, error: null } : refuse(String(outcome.body.error));
}

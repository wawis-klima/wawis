// WAWIS 15.71 — administrator zakłada konto pracownikowi (zgoda właściciela 30.12.2026: „dodać tego konta od razu stąd,
// żeby on tego nie musiał robić”). Tylko administrator z potwierdzonym logowaniem (current_user_is_admin: rola + kod z telefonu).
// Konto jest od razu potwierdzone i ma rolę „Pracownik”; osoba bez konta z „Godzin” oddaje mu brelok, godziny i urlop.
// Hasło trafia wyłącznie do Supabase Auth: nie zapisujemy go, nie odsyłamy i nie wypisujemy w dziennikach.
import { createClient } from "npm:@supabase/supabase-js@2";
import { createAccount, NEW_ACCOUNT_ROLE, parseAccountRequest } from "./logic.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
});

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Nieobsługiwane żądanie." }, 405);
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!supabaseUrl || !anonKey || !serviceRoleKey) return json({ error: "Brakuje konfiguracji serwera." }, 503);
    const options = { auth: { persistSession: false, autoRefreshToken: false } };
    const session = createClient(supabaseUrl, anonKey, { ...options, global: { headers: { Authorization: request.headers.get("Authorization") || "" } } });
    const { data: identity, error: identityError } = await session.auth.getUser();
    if (identityError || !identity?.user) return json({ error: "Zaloguj się ponownie." }, 401);
    const { data: isAdmin, error: adminError } = await session.rpc("current_user_is_admin");
    if (adminError || isAdmin !== true) return json({ error: "Konta zakłada tylko administrator." }, 403);

    const parsed = parseAccountRequest(await request.text());
    if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
    const server = createClient(supabaseUrl, serviceRoleKey, options);
    const outcome = await createAccount(parsed.input, {
      listAccountNames: async () => {
        const { data, error } = await server.from("profiles").select("full_name");
        return { names: (data || []).map((row) => String(row.full_name || "")), error };
      },
      listGuests: async () => {
        const { data, error } = await server.from("work_time_people").select("id, name").is("archived_at", null);
        return { guests: (data || []).map((row) => ({ id: String(row.id), name: String(row.name) })), error };
      },
      createUser: async ({ name, email, password }) => {
        const { data, error } = await server.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
        return { id: String(data?.user?.id || ""), error };
      },
      approve: async (id, name) => {
        const { data, error } = await server.from("profiles").update({ role: NEW_ACCOUNT_ROLE, full_name: name }).eq("id", id).select("role").maybeSingle();
        return { role: String(data?.role || ""), error };
      },
      removeUser: async (id) => ({ error: (await server.auth.admin.deleteUser(id)).error }),
      // Sesją administratora: funkcja bazy sama sprawdza uprawnienia i pilnuje nakładających się godzin.
      linkGuest: async (guestId, id) => ({ error: (await session.rpc("admin_work_time_link_person_v1570", { p_person_id: guestId, p_profile_id: id })).error }),
    });
    if (outcome.status !== 200 || outcome.body.linked === false) console.error("create-user-account", outcome.status, outcome.body.linked === false ? "link" : "refused");
    return json(outcome.body, outcome.status);
  } catch (error) {
    console.error("create-user-account", error instanceof Error ? error.name : "error");
    return json({ error: "Nie udało się założyć konta. Spróbuj ponownie." }, 503);
  }
});

// WAWIS 15.62 — rejestrator godzin przy wejściu (iPad). Zgoda właściciela 28.12.2026: „Bez konta, nowa funkcja”.
// Bez logowania (verify_jwt = false): wpuszcza wyłącznie losowy klucz urządzenia, który administrator może odłączyć.
// Potrafi dwie rzeczy: zapisać odbicie breloka i oddać zegar z imionami do wyświetlenia. Nie ma dostępu do klientów,
// montaży ani zapisanych godzin.
import { createClient } from "npm:@supabase/supabase-js@2";
import { describeDatabaseError, parseRequest } from "./logic.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
});

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Nieobsługiwane żądanie.", retry: false }, 405);
  try {
    const parsed = parseRequest(await request.text());
    if (!parsed.ok) return json({ error: parsed.error, retry: false }, parsed.status);
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!supabaseUrl || !serviceRoleKey) return json({ error: "Usługa chwilowo niedostępna.", retry: true }, 503);
    const client = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await client.rpc(parsed.rpc, parsed.args);
    if (error) {
      const failure = describeDatabaseError(error);
      if (failure.retry) console.error("time-clock", parsed.rpc, error.code, error.message);
      return json({ error: failure.error, retry: failure.retry }, failure.status);
    }
    return json(data);
  } catch (error) {
    console.error("time-clock", error instanceof Error ? error.message : String(error));
    return json({ error: "Usługa chwilowo niedostępna.", retry: true }, 503);
  }
});

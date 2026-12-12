-- WAWIS 15.11 — ostrzeżenie SMS o zaciętych PUSH tylko w godzinach pracy 7:00–16:59 (decyzja właściciela 12.12.2026:
-- „sprawdzaj to tylko w godzinach między 7 a 17”). Wcześniej (15.10): 6:00–21:59. Reszta bez zmian.
-- Wycofanie do 15.10: ponowne uruchomienie 20261211140000_push_stall_alert_v1510.sql (create or replace).

create or replace function private.run_push_stall_check_v1510()
returns integer language plpgsql security definer set search_path = ''
as $fn$
declare
  v_hour integer := extract(hour from (now() at time zone 'Europe/Warsaw'))::integer;
  v_stalled record;
  v_run_id uuid;
  v_token text;
  v_sent integer := 0;
begin
  if v_hour < 7 or v_hour >= 17 then
    return 0;
  end if;
  for v_stalled in select * from private.push_stalled_admins_v1510(now()) loop
    v_token := encode(extensions.gen_random_bytes(32), 'hex');
    insert into private.push_stall_alerts_v1510 (user_id, run_token, oldest_push_at, stalled_count)
    values (v_stalled.user_id, v_token, v_stalled.oldest_push_at, v_stalled.stalled_count)
    returning id into v_run_id;
    perform net.http_post(
      url => 'https://uohziyaudbpwmupvljyd.supabase.co/functions/v1/push-stall-alert',
      body => jsonb_build_object('eventType', 'push_stall_v1510', 'runId', v_run_id, 'token', v_token),
      headers => '{"Content-Type":"application/json"}'::jsonb,
      timeout_milliseconds => 30000
    );
    v_sent := v_sent + 1;
  end loop;
  delete from private.push_stall_alerts_v1510 where created_at < now() - interval '180 days';
  return v_sent;
end;
$fn$;
revoke all on function private.run_push_stall_check_v1510() from public, anon, authenticated;

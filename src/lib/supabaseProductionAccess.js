// WAWIS 15.25 — uprawnienia produkcyjnej bazy (Supabase) dla konta aplikacji, zapisane zapytaniem tylko do odczytu
// (scripts/supabase-access-snapshot.sql). Używają tego obie atrapy bazy (komputer i iPhone), żeby testy dostawały
// te same odmowy co produkcja (błąd 15.19 „permission denied for table service_requests” przeszedł testy, bo atrapa
// pozwalała na odczyt), oraz test scripts/smoke-supabase-access-v1525.mjs, który sprawdza każde wywołanie bazy
// w kodzie aplikacji. Plik trafia tylko do atrap i testów — aplikacja go nie importuje.
// Odświeżenie: po każdej zmianie uprawnień, tabel, funkcji bazy albo funkcji serwera na produkcji.

export const PRODUCTION_ACCESS_SNAPSHOT_DATE = '2026-12-30'; // 15.70: osoby bez konta — tabela bez dostępu wprost, 2 funkcje administratora; 15.69: dni wolne i limity urlopu — 2 tabele bez dostępu wprost, 4 funkcje administratora; 15.62: godziny pracy — 5 tabel bez dostępu wprost, 8 funkcji dla administratora, funkcja serwera time-clock; 15.56: wybór SMS-ów dla urządzeń spoza montaży — 1 funkcja dla administratora; 15.51: przeglądy po SMS — 2 funkcje dla administratora; 15.41: kosz zleceń — 2 funkcje dla administratora, funkcja serwera job-recycle-bin-purge; 15.42: + podgląd karty z kosza; 15.43: właściciel usunął testową funkcję serwera sms-stage4-bundle-probe (23 funkcje)

// Tabele public: S = SELECT, I = INSERT, U = UPDATE, D = DELETE dla roli `authenticated`;
// małe litery = uprawnienie tylko do wybranych kolumn, „-” = brak.
export const PRODUCTION_TABLE_ACCESS = Object.freeze({
  app_diagnostic_events: 'SI-D',
  comments: 'SIUD',
  contractors: 'SIUD',
  devices: 'SIUD',
  fakturownia_invoice_attempts: '----',
  fuel_entries: 'SIUD',
  fuel_market_prices: 'S---',
  fuel_reference_prices: 'S---',
  fuel_tank_movements: 'SIUD',
  fuel_vehicles: 'SIUD',
  job_access: 'SIUD',
  job_protocol_email_log: 'S---',
  job_protocols: 'SIUD',
  jobs: 'SIUD',
  leak_test_records: '----',
  leak_test_signatures: '----',
  mobile_change_feed: 'S---',
  nameplate_manual_verifications: 'SIUD',
  nameplate_product_catalog: 'SIUD',
  notifications: 'SIUD',
  photo_audit_log: 'SIUD',
  photos: 'SIUD',
  profiles: 'SIUD',
  push_delivery_log: 'SIUD',
  push_subscriptions: 'S---',
  qr_sticker_events: '----',
  qr_stickers: '----',
  quote_events: 'S---',
  quote_items: 'S---',
  quote_price_list: 'SIUD',
  quotes: 'S-UD',
  service_requests: '----',
  service_visit_assignment_events: 'SIUD',
  service_visit_change_events: 'S---',
  service_visit_devices: 'SI--',
  service_visit_photos: 'SIUD',
  service_visit_protocol_email_log: 'S---',
  service_visit_protocols: 'S---',
  service_visits: 'SIu-',
  services: 'SIUD',
  sms_log: '----',
  sms_settings: '----',
  work_time_absences: '----',
  work_time_cards: '----',
  work_time_changes: '----',
  work_time_devices: '----',
  work_time_entries: '----',
  work_time_leave_limits: '----',
  work_time_people: '----',
  work_time_punches: '----',
});

// Funkcje bazy (schemat public), które konto aplikacji może wywołać (`EXECUTE` dla `authenticated`).
export const PRODUCTION_RPC_AUTHENTICATED = Object.freeze(`
admin_add_fuel_tank_movement_v1266 admin_add_fuel_tank_movement_v1389 admin_cleanup_sms_duplicate_logs
admin_confirm_job_vat_invoice_fakturownia admin_delete_comment admin_delete_contractor admin_delete_device
admin_delete_job_device admin_delete_job_idempotent admin_delete_job_indoor_unit admin_delete_jobs_recoverable
admin_dismiss_ended_reminder_v1514 admin_extend_service_reminders_v1512 admin_extend_service_reminders_v1513
admin_get_contractor_devices admin_get_contractors_catalog admin_get_dashboard_metrics admin_get_device_sms_history
admin_get_device_sms_history_page admin_get_job_recycle_bin_entry_v1542 admin_get_job_photo_audit admin_get_sms_history_page admin_get_sms_module_snapshot
admin_get_sms_settings admin_import_nameplate_products admin_job_orphan_files_summary_v1541 admin_list_contractors admin_list_deleted_jobs
admin_list_devices_basic admin_list_devices_for_service admin_list_devices_with_contractor
admin_list_devices_with_contractor_v2 admin_list_ended_reminder_dismissals_v1514 admin_list_job_recycle_bin_v1541 admin_list_user_logins_v1476
admin_restore_deleted_job admin_set_device_sms_plan_v1556 admin_set_fuel_purchase_price_v1389 admin_set_job_vat_invoice_issued admin_set_sms_followup_v1551 admin_set_sms_phone_v1515
admin_set_user_blocked_v1476 admin_sms_followups_v1551 admin_sync_device_from_job admin_sync_devices_from_jobs admin_team_status_v1535 admin_update_device_status
admin_upsert_contractor admin_upsert_device admin_upsert_nameplate_product admin_upsert_sms_settings
admin_work_time_archive_person_v1570 admin_work_time_assign_card_v1562 admin_work_time_cancel_absence_v1569 admin_work_time_cancel_entry_v1562 admin_work_time_create_device_v1562 admin_work_time_leave_v1569 admin_work_time_link_person_v1570 admin_work_time_overview_v1562
admin_work_time_revoke_card_v1562 admin_work_time_revoke_device_v1562 admin_work_time_save_absence_v1569 admin_work_time_save_entry_v1562 admin_work_time_save_leave_v1569 admin_work_time_save_person_v1570 admin_work_time_set_photos_v1575 admin_work_time_status_v1562
calculate_service_due_date change_job_status_guarded current_user_can_access_job current_user_can_edit_job
current_user_can_finalize_job current_user_can_view_job current_user_can_write_job_protocol current_user_is_admin
current_user_is_staff current_user_mfa_ok get_fuel_tank_status get_mobile_change_batch get_mobile_change_head
job_file_can_be_deleted leak_test_get_v1428 leak_test_installers_v1432 leak_test_pending_own_v1429 leak_test_save_v1428
leak_test_save_v1432 leak_test_set_temperature_v1434 leak_test_sign_own_v1429 leak_tests_list_v1428
normalize_contractor_addresses normalize_contractors_email normalize_contractors_nip normalize_contractors_phone
normalize_contractors_text photo_audit_log_event push_subscription_disable_self push_subscription_sync_self
qr_sticker_assign_device qr_sticker_assign_job_device qr_sticker_assign_service_device_v1423 qr_sticker_lookup
qr_sticker_unassign qr_stickers_for_devices qr_stickers_for_job qr_stickers_for_service_visit_v1423 quote_save_v1505
save_job_concurrent_v1168 save_job_contractor_nip save_job_with_access service_request_set_status_v1420
service_requests_list_v1420 service_visit_admin_cancel service_visit_admin_complete service_visit_admin_create
service_visit_admin_delete_photo service_visit_admin_restore service_visit_admin_save_item service_visit_admin_search
service_visit_admin_trash service_visit_admin_wait_for_signature staff_signature_get_own_v1433
staff_signature_save_own_v1433 staff_signatures_admin_list_v1434 storage_object_job_id
worker_create_or_get_contractor_for_job
`.trim().split(/\s+/));

// Funkcje wywoływalne bez logowania (`anon`). 15.26 (decyzja właściciela 17.12.2026): żadnej — odebrano dostęp
// do admin_delete_jobs_recoverable, save_job_with_access i current_user_mfa_ok (migracja *_revoke_anon_execute_v1526).
export const PRODUCTION_RPC_ANON = Object.freeze([]);

export const PRODUCTION_STORAGE_BUCKETS = Object.freeze(['fuel-odometer-photos', 'job-photos', 'job-protocol-signatures', 'job-protocols', 'service-visit-files', 'work-time-photos']);

export const PRODUCTION_EDGE_FUNCTIONS = Object.freeze(`
backup-watchdog create-user-account fakturownia-client fuel-reference-prices generate-service-sms-queue gus-bir-lookup job-recycle-bin-purge notify-new-login postal-code-lookup
purge-service-visit push-delivery-receipt push-stall-alert qr-service-request quote-public quote-send
send-assignment-push send-fuel-entry-push send-job-protocol-email send-protocol-signed-push send-service-sms
send-service-visit-assignment-push send-service-visit-completed-push send-service-visit-protocol-email
smsapi-delivery-webhook time-clock work-time-alert
`.trim().split(/\s+/));

// Tabele z prawem zmiany tylko wybranych kolumn (mała litera „u” powyżej) — dozwolone kolumny.
export const PRODUCTION_UPDATABLE_COLUMNS = Object.freeze({
  service_visits: Object.freeze(['additional_technician_ids', 'notes', 'primary_technician_id', 'scheduled_date', 'scheduled_time']),
});

const OPERATION_LETTER = Object.freeze({ select: 0, insert: 1, update: 2, delete: 3 });

/**
 * Odpowiedź produkcji na operację na tabeli: `null` = dozwolone, inaczej błąd w kształcie Supabase/PostgREST.
 * Przy zmianie (`update`) tabeli z prawem do wybranych kolumn podaj `columns` — inne kolumny są odrzucane jak na produkcji.
 */
export function productionTableAccessError(tableName, operation, columns = null) {
  const table = String(tableName || '');
  const access = PRODUCTION_TABLE_ACCESS[table];
  if (!access) {
    return { code: 'PGRST205', message: `Could not find the table 'public.${table}' in the schema cache` };
  }
  const index = OPERATION_LETTER[operation];
  if (index === undefined) return null;
  if (access[index] === '-') return { code: '42501', message: `permission denied for table ${table}` };
  const allowedColumns = operation === 'update' ? PRODUCTION_UPDATABLE_COLUMNS[table] : null;
  if (allowedColumns && Array.isArray(columns)) {
    const blocked = columns.filter((column) => !allowedColumns.includes(column));
    if (blocked.length) return { code: '42501', message: `permission denied for table ${table}` };
  }
  return null;
}

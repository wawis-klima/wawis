import { createClient } from "npm:@supabase/supabase-js@2.105.4";
import { buildJobInvoiceOid, findIssuedVatInvoiceForJob, inspectManualInvoiceMatch, findInvoiceCandidatesForManualConfirmation, isIssuedVatInvoiceRecord } from "./invoice-match.js";

type SyncInvoiceClientRequest = {
  action?: "prepare" | "verify" | "link_by_number" | "pending" | "invoice_pdf";
  jobId?: string;
  clientId?: string | number;
  invoiceNumber?: string;
};

type FakturowniaClient = {
  id?: number | string;
  name?: string;
  first_name?: string;
  last_name?: string;
  company?: boolean | number | string;
  tax_no?: string;
  email?: string;
  phone?: string;
  city?: string;
  street?: string;
  post_code?: string;
  external_id?: string | number;
};

type FakturowniaInvoice = {
  id?: number | string;
  number?: string;
  kind?: string;
  status?: string;
  client_id?: number | string;
  oid?: string;
  issue_date?: string;
  created_at?: string;
  buyer_name?: string;
  buyer_street?: string;
  buyer_city?: string;
  buyer_post_code?: string;
  buyer_tax_no?: string;
};

const FAKTUROWNIA_DOMAIN = "wawis.fakturownia.pl";
const FAKTUROWNIA_BASE_URL = `https://${FAKTUROWNIA_DOMAIN}`;
const PROVIDER_TIMEOUT_MS = 12_000;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Dozwolona jest wyłącznie metoda POST." }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseAnonKey = readSupabaseKey("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEYS");
    const serviceRoleKey = readSupabaseKey("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS");
    const apiToken = normalizeText(Deno.env.get("FAKTUROWNIA_API_TOKEN"));

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return json({ error: "Brakuje konfiguracji Supabase dla integracji Fakturowni." }, 500);
    }
    if (!apiToken) {
      return json({ error: "Integracja Fakturowni nie jest skonfigurowana. Brakuje FAKTUROWNIA_API_TOKEN." }, 503);
    }

    const authHeader = request.headers.get("Authorization") || "";
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) {
      return json({ error: "Sesja wygasła. Zaloguj się ponownie." }, 401);
    }

    // WAWIS 14.75: konto z włączonym kodem z telefonu musi mieć sesję potwierdzoną kodem (aal2).
    const { data: mfaOk, error: mfaError } = await userClient.rpc("current_user_mfa_ok");
    if (mfaError || mfaOk !== true) return json({ error: "Potwierdź logowanie kodem z telefonu." }, 403);

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (profileError) return json({ error: "Nie udało się sprawdzić uprawnień użytkownika." }, 500);
    const role = normalizeText(profile?.role);
    if (!["Administrator", "admin"].includes(role)) {
      return json({ error: "Tylko administrator może otwierać wystawianie faktur." }, 403);
    }

    const body = (await request.json()) as SyncInvoiceClientRequest;
    const action = normalizeText(body.action || "prepare").toLowerCase();

    if (action === "pending") {
      const jobId = normalizeText(body.jobId);
      if (!isUuid(jobId)) return json({ error: "Nieprawidłowy montaż." }, 400);
      const { data: attempt, error: attemptError } = await adminClient
        .from("fakturownia_invoice_attempts")
        .select("job_id, expires_at").eq("job_id", jobId).maybeSingle();
      if (attemptError) throw new Error("Nie udało się sprawdzić rozpoczętej faktury.");
      return json({ ok: true, pending: Boolean(attempt && Date.parse(attempt.expires_at) > Date.now()) });
    }

    if (action === "invoice_pdf") {
      // 14.45: podgląd potwierdzonej faktury w WAWIS (tylko administrator — sprawdzone wyżej).
      // Plik pobierany na żądanie z Fakturowni; WAWIS go nie przechowuje, więc zawsze jest aktualny.
      const jobId = normalizeText(body.jobId);
      if (!isUuid(jobId)) return json({ error: "Nieprawidłowy montaż." }, 400);
      const { data: job, error: jobError } = await adminClient.from("jobs")
        .select("id, vat_invoice_fakturownia_confirmed, vat_invoice_fakturownia_invoice_id, vat_invoice_fakturownia_invoice_number")
        .eq("id", jobId).maybeSingle();
      if (jobError) throw new Error("Nie udało się odczytać montażu.");
      if (!job) return json({ error: "Nie znaleziono montażu." }, 404);
      const invoiceId = normalizeText(job.vat_invoice_fakturownia_invoice_id);
      if (job.vat_invoice_fakturownia_confirmed !== true || !/^[1-9][0-9]{0,17}$/.test(invoiceId)) {
        return json({ error: "Ten montaż nie ma potwierdzonej faktury z Fakturowni." }, 409);
      }
      const pdfBase64 = await fakturowniaGetInvoicePdfBase64(apiToken, invoiceId);
      const invoiceNumber = normalizeText(job.vat_invoice_fakturownia_invoice_number);
      const fileStem = (invoiceNumber || invoiceId).replace(/[^0-9A-Za-z]+/g, "-").replace(/^-+|-+$/g, "") || invoiceId;
      return json({ ok: true, invoiceNumber, fileName: `faktura-${fileStem}.pdf`, pdfBase64 });
    }

    if (action === "verify") {
      const jobId = normalizeText(body.jobId);
      if (!isUuid(jobId)) return json({ error: "Brak prawidłowego identyfikatora montażu." }, 400);
      const trusted = await getTrustedJobBuyer(adminClient, jobId);
      if (!trusted) return json({ error: "Nie znaleziono montażu." }, 404);
      if (trusted.job.status !== "Zakończone") return json({ error: "Weryfikacja jest dostępna tylko dla zakończonego montażu." }, 400);
      if (trusted.job.vat_invoice_fakturownia_confirmed) return json({ ok:true,found:false,reasonCode:"ALREADY_CONFIRMED",reason:"Faktura została już potwierdzona.",candidates:[] });
      // An Fakturownia customer external_id can be absent or unsearchable for old invoices.
      // It is an optional hint, never a required identity for an already issued invoice.
      // A server-owned prepare snapshot already pins the correct Fakturownia
      // client. Do not repeat the provider's client search on a normal return.
      const { data: preparedAttempt, error: preparedError } = await adminClient
        .from("fakturownia_invoice_attempts").select("client_id").eq("job_id", jobId).maybeSingle();
      if (preparedError) throw new Error("Nie udało się odczytać przygotowanego wystawiania faktury.");
      const trustedClientId = normalizeText(preparedAttempt?.client_id)
        || await findOptionalTrustedClientId(apiToken, trusted.externalId);
      const invoiceOid = buildJobInvoiceOid(jobId);
      const rawOid = await fakturowniaGetInvoices(apiToken, {
        oid: invoiceOid, page: "1", per_page: "100", order: "updated_at.desc",
      });
      const oidMatches = rawOid.filter((item) => normalizeText(item.oid) === invoiceOid);
      let foundInvoice: FakturowniaInvoice | null = null;
      if (oidMatches.length > 1) return json({
        ok: true, found: false, candidates: [], reasonCode: "OID_CONFLICT",
        reason: "Kilka faktur ma OID tego montażu. Zatrzymano automatyczne powiązanie.",
      });
      if (oidMatches.length === 1) {
        const invoice = await hydrateInvoice(apiToken, oidMatches[0]);
        const verdict = inspectManualInvoiceMatch(invoice, {
          jobId, clientId: trustedClientId, invoiceNumber: normalizeText(invoice.number), buyer: trusted.buyer,
          allowDifferentBuyer: true,
        });
        if (!verdict.ok) return json({
          ok: true, found: false, candidates: [], reasonCode: verdict.code,
          reason: "Faktura z OID montażu nie przeszła kontroli nabywcy lub dokumentu: " + verdict.reason,
        });
        foundInvoice = invoice;
      }
      let candidates: Array<{ invoiceId: string; invoiceNumber: string; issueDate: string }> = [];
      let complete = true;
      let automaticBlockReason = "";
      if (!foundInvoice) {
        const recent = await getRecentIssuedInvoices(apiToken, "");
        complete = recent.complete;
        // Only a recorded, complete server snapshot allows zero-click confirmation.
        // A sole invoice matching the buyer is NOT enough when the customer can have many jobs.
        const outcome = await tryAutoMatchPreparedInvoice({
          adminClient, apiToken, jobId, buyer: trusted.buyer, current: recent,
        });
        if (outcome.invoice) {
          // A single new VAT invoice was already checked against the baseline,
          // buyer, job, status, time and global invoice ID. Avoid the expensive
          // manual-candidates scan once the safe automatic result is known.
          foundInvoice = outcome.invoice;
        } else {
          automaticBlockReason = outcome.reason;
          const details = await hydrateLikelyBuyerInvoices(apiToken, recent.invoices, trusted.buyer);
          const matching = findInvoiceCandidatesForManualConfirmation(details, {
            jobId, clientId: trustedClientId, buyer: trusted.buyer, limit: 50,
          });
          if (matching.length) {
            const { data: assigned, error: assignedError } = await adminClient.from("jobs")
              .select("vat_invoice_fakturownia_invoice_id")
              .in("vat_invoice_fakturownia_invoice_id", matching.map((row) => row.invoiceId));
            if (assignedError) throw new Error("Nie można sprawdzić powiązań znalezionych faktur.");
            const taken = new Set((assigned || []).map((row) => normalizeText(row.vat_invoice_fakturownia_invoice_id)));
            candidates = matching.filter((row) => !taken.has(row.invoiceId)).slice(0, 5);
          }
        }
      }
      return json({
        ok: true, found: Boolean(foundInvoice?.id),
        invoiceOid, invoiceId: normalizeText(foundInvoice?.id), invoiceNumber: normalizeText(foundInvoice?.number),
        invoiceStatus: normalizeText(foundInvoice?.status), invoiceKind: normalizeText(foundInvoice?.kind),
        candidates,
        reasonCode: foundInvoice ? "VERIFIED" : candidates.length ? "OID_MISSING_CANDIDATES"
          : complete ? "NO_MATCHING_BUYER" : "SCAN_INCOMPLETE",
        reason: foundInvoice ? ""
          : candidates.length
            ? (automaticBlockReason ? automaticBlockReason + " " : "") + "Znaleziono faktury klienta. Wybierz właściwy numer."
            : complete
              ? (automaticBlockReason ? automaticBlockReason + " " : "") + "Nie znaleziono faktury z jednoznacznie zgodnymi danymi nabywcy."
              : "Nie udało się przejrzeć pełnej listy ostatnich faktur. Wpisz dokładny numer dokumentu.",
      });
    }

    if (action === "link_by_number") {
      const jobId = normalizeText(body.jobId);
      const invoiceNumber = normalizeText(body.invoiceNumber);
      // Direct document ID from Fakturownia URL is a separate, read-only
      // lookup path; never confuse the document ID with its printed number.
      const byIdPrefix = /^ID\s*:/i.test(invoiceNumber);
      const invoiceIdMatch = /^ID\s*:\s*([1-9][0-9]{0,17})$/i.exec(invoiceNumber);
      if (byIdPrefix && !invoiceIdMatch) return json({
        error: "Podaj identyfikator z adresu Fakturowni, np. ID:584755572.",
      }, 400);
      if (!isUuid(jobId)) return json({ error: "Nieprawidłowy identyfikator montażu." }, 400);
      if (!invoiceNumber || invoiceNumber.length > 100) return json({ error: "Podaj prawidłowy numer faktury (maksymalnie 100 znaków)." }, 400);

      const { data: job, error: jobError } = await adminClient
        .from("jobs")
        .select("id, contractor_id, status, vat_invoice_fakturownia_confirmed")
        .eq("id", jobId)
        .maybeSingle();
      if (jobError || !job) return json({ error: "Nie znaleziono montażu." }, 404);
      if (job.status !== "Zakończone") return json({ error: "Fakturę można powiązać tylko z zakończonym montażem." }, 400);
      if (job.vat_invoice_fakturownia_confirmed) return json({ error: "Ta karta ma już potwierdzoną fakturę. Powiązania nie można zmienić." }, 409);

      const trusted = await getTrustedJobBuyer(adminClient, jobId);
      if (!trusted) return json({ error: "Nie znaleziono danych nabywcy montażu." }, 404);
      // On prepare we stored the exact Fakturownia client ID for this job.
      // Prefer it to external_id lookup, which can be absent on old clients.
      const { data: preparedAttempt, error: attemptError } = await adminClient
        .from("fakturownia_invoice_attempts").select("client_id").eq("job_id", jobId).maybeSingle();
      if (attemptError) throw new Error("Nie udało się sprawdzić zapisanej kartoteki nabywcy.");
      const trustedClientId = normalizeText(preparedAttempt?.client_id)
        || await findOptionalTrustedClientId(apiToken, trusted.externalId);
      let invoice: FakturowniaInvoice | null = null;
      if (invoiceIdMatch) {
        // A precise, authenticated GET — never create/update an invoice here.
        // Authorization and buyer/duplicate checks below are identical for both paths.
        try {
          invoice = await hydrateInvoice(apiToken, { id: invoiceIdMatch[1] });
        } catch (error) {
          if (/\(404\)/.test(String(error))) return json({
            ok: true, found: false, reasonCode: "NOT_FOUND",
            reason: "Fakturownia nie znalazła faktury o tym ID.",
          });
          throw error;
        }
      } else {
        const invoices = await fakturowniaGetInvoices(apiToken, {
          number: invoiceNumber, page: "1", per_page: "100",
        });
        // Fakturownia może ograniczyć wynik. Bez kompletności nie wolno stwierdzić unikatowości.
        if (invoices.length >= 100) return json({ error: "Wyszukiwanie zwróciło zbyt wiele faktur. Zweryfikuj numer bezpośrednio w Fakturowni." }, 409);
        const exactMatches = invoices.filter((row) => normalizeText(row?.number) === invoiceNumber);
        if (exactMatches.length > 1) return json({ ok: true, found: false, reasonCode: "DUPLICATE_NUMBER",
          reason: "Znaleziono więcej niż jedną fakturę o tym numerze. Powiązanie zostało zablokowane." });
        invoice = exactMatches[0] ? await hydrateInvoice(apiToken, exactMatches[0]) : null;
      }
      const verifiedInvoiceNumber = invoiceIdMatch ? normalizeText(invoice?.number) : invoiceNumber;
      if (invoiceIdMatch && !verifiedInvoiceNumber) return json({
        ok: true, found: false, reasonCode: "NUMBER_MISSING",
        reason: "Fakturownia nie zwróciła numeru wskazanej faktury. Powiązanie jest zablokowane.",
      });
      const verdict = inspectManualInvoiceMatch(invoice, {
        jobId, clientId: trustedClientId, invoiceNumber: verifiedInvoiceNumber, buyer: trusted.buyer,
        allowDifferentBuyer: true,
      });
      if (!verdict.ok) return json({ ok: true, found: false, reasonCode: verdict.code, reason: verdict.reason });

      return json({
        ok: true, found: true, reasonCode: "VERIFIED",
        invoiceId: normalizeText(invoice?.id),
        invoiceNumber: normalizeText(invoice?.number),
        invoiceStatus: normalizeText(invoice?.status),
        invoiceKind: normalizeText(invoice?.kind),
      });
    }

    if (action !== "prepare") return json({ error: "Nieznana operacja integracji Fakturowni." }, 400);

    const jobId = normalizeText(body.jobId);
    if (!isUuid(jobId)) return json({ error: "Brak prawidłowego identyfikatora montażu." }, 400);

    const { data: job, error: jobError } = await adminClient
      .from("jobs")
      .select("id, contractor_id, client, title, email, phone, city, street, device_model, payment_method")
      .eq("id", jobId)
      .maybeSingle();

    if (jobError || !job) return json({ error: "Nie znaleziono montażu." }, 404);

    let contractor: Record<string, unknown> | null = null;
    const contractorId = normalizeText(job.contractor_id);
    if (contractorId) {
      const { data, error } = await adminClient
        .from("contractors")
        .select("id, company_name, contact_person, phone, email, city, street, nip, addresses")
        .eq("id", contractorId)
        .maybeSingle();
      if (error) return json({ error: "Nie udało się pobrać danych kontrahenta." }, 500);
      contractor = data;
    }

    const clientName = normalizeText(contractor?.company_name || job.client || job.title);
    if (!clientName) return json({ error: "Klient nie ma nazwy potrzebnej do Fakturowni." }, 400);

    const address = getPrimaryAddress(contractor);
    const storedCity = normalizeText(address.city || contractor?.city || job.city);
    const cityParts = splitPostalCity(storedCity);
    const taxNo = digitsOnly(contractor?.nip);
    const isCompany = Boolean(taxNo);
    const personName = splitPrivatePersonName(clientName);
    const invoiceBrand = detectInvoiceBrand(job.device_model);
    const invoicePositionName = invoiceBrand
      ? `Dostawa i montaż klimatyzatora marki ${invoiceBrand}`
      : "Dostawa i montaż klimatyzatora";
    const invoiceTax = isCompany ? 23 : 8;
    const invoicePayment = getInvoicePaymentPrefill(job.payment_method);
    const clientData = compactObject({
      name: clientName,
      first_name: isCompany ? "" : personName.firstName,
      last_name: isCompany ? "" : personName.lastName,
      company: isCompany,
      tax_no: taxNo,
      // E-mail nie jest wymagany na fakturze ani do utworzenia kartoteki. Nie przekazujemy go do Fakturowni.
      phone: normalizeText(contractor?.phone || job.phone),
      post_code: cityParts.postalCode,
      city: cityParts.city,
      street: normalizeText(address.street || contractor?.street || job.street),
      country: "PL",
      person: normalizeText(contractor?.contact_person),
      external_id: contractorId || `job-${jobId}`,
    });

    const externalId = String(clientData.external_id || "");
    const externalCandidates = await fakturowniaGetClients(apiToken, { external_id: externalId });
    const matchingExternal = externalCandidates.filter(
      (row) => normalizeText(row?.external_id) === externalId && normalizeText(row?.id),
    );
    if (matchingExternal.length > 1) {
      throw new Error("Fakturownia zwróciła kilka kartotek z tym samym external_id. Wymagana ręczna weryfikacja.");
    }
    let matchedClient: FakturowniaClient | null = matchingExternal[0] || null;
    let matchSource = matchedClient ? "external_id" : "";

    if (matchedClient && taxNo && digitsOnly(matchedClient.tax_no) && digitsOnly(matchedClient.tax_no) !== taxNo) {
      throw new Error("Kartoteka external_id ma inny NIP. Zatrzymano synchronizację klienta.");
    }

    if (!matchedClient && taxNo) {
      const candidates = await fakturowniaGetClients(apiToken, { tax_no: taxNo });
      const exactMatches = candidates.filter((row) => digitsOnly(row?.tax_no) === taxNo && normalizeText(row?.id));
      if (exactMatches.length > 1) {
        throw new Error("Kilka kartotek ma ten sam NIP. Wymagana ręczna weryfikacja.");
      }
      if (exactMatches.length) {
        const candidate = exactMatches[0];
        const linkedExternalId = normalizeText(candidate.external_id);
        if (linkedExternalId && linkedExternalId !== externalId) {
          // WAWIS 15.47: ta sama kartoteka mogła już zostać użyta przez WAWIS dla tego kontrahenta i tego NIP
          // (np. formularz otwarty i zamknięty bez wystawienia faktury). Wtedy to nie jest obcy kontrahent.
          const usedBefore = await wasClientPreparedForContractor(adminClient, {
            clientId: normalizeText(candidate.id), contractorId, jobId, taxNo,
          });
          if (!usedBefore) {
            throw new Error("Kartoteka o podanym NIP jest powiązana z innym kontrahentem. Wymagana ręczna weryfikacja.");
          }
          matchSource = "prepared_before";
        } else {
          matchSource = "tax_no";
        }
        matchedClient = candidate;
      }
    }

    // Fakturownia udostępnia wyszukiwanie po nazwie. Nie wysyłamy e-maila
    // ani nie identyfikujemy nim klienta. Przy istniejącej osobie prywatnej
    // dopasowanie wymaga jednoznacznego pełnego nazwiska, adresu i miejscowości.
    // Bez pewnego dopasowania nową kartotekę utworzymy bez e-maila.
    if (!matchedClient && !taxNo) {
      const candidates = await fakturowniaGetClients(apiToken, { name: clientName, per_page: "100" });
      if (candidates.length >= 100) {
        throw new Error("Zbyt wiele wyników wyszukiwania klienta po nazwie. Sprawdź kartotekę w Fakturowni.");
      }
      const named = candidates.filter((row) => /^[0-9]+$/.test(normalizeText(row.id))
        && privateBuyerKey(row.name || [row.first_name, row.last_name].filter(Boolean).join(" ")) === privateBuyerKey(clientName));
      if (named.length > 20) {
        throw new Error("Zbyt wiele kartotek o tej samej nazwie. Wymagana ręczna weryfikacja.");
      }
      const verified: FakturowniaClient[] = [];
      for (const row of named) {
        const details = await fakturowniaRequest<FakturowniaClient>(
          `/clients/${encodeURIComponent(String(row.id))}.json`, apiToken, { method: "GET" },
        );
        if (isSamePrivateFakturowniaBuyer(details, clientData, externalId)) verified.push(details);
      }
      if (verified.length > 1) {
        throw new Error("Kilka kartotek ma identyczne dane nabywcy. Wymagana ręczna weryfikacja, aby uniknąć duplikatu.");
      }
      if (verified.length === 1) {
        matchedClient = verified[0];
        matchSource = "name_address_verified";
      }
    }

    let savedClient: FakturowniaClient;
    let created = false;

    if (matchedClient?.id && (matchSource === "name_address_verified" || matchSource === "prepared_before")) {
      // Nie nadpisujemy archiwalnej kartoteki ani jej external_id.
      savedClient = matchedClient;
    } else if (matchedClient?.id) {
      savedClient = await fakturowniaRequest<FakturowniaClient>(
        `/clients/${encodeURIComponent(String(matchedClient.id))}.json`,
        apiToken,
        {
          method: "PUT",
          body: { client: clientData },
        },
      );
    } else {
      created = true;
      savedClient = await fakturowniaRequest<FakturowniaClient>(
        "/clients.json",
        apiToken,
        {
          method: "POST",
          body: { client: clientData },
        },
      );
    }

    const clientId = normalizeText(savedClient?.id || matchedClient?.id);
    if (!clientId) return json({ error: "Fakturownia nie zwróciła identyfikatora klienta." }, 502);

    // Captured BEFORE the user opens the Fakturownia form. This is the only
    // trusted signal that an invoice belongs to this WAWIS creation attempt
    // when the provider web form drops the OID parameter.
    const verifiedJob = await getTrustedJobBuyer(adminClient, jobId);
    if (!verifiedJob || verifiedJob.job.status !== "Zakończone") {
      return json({ error: "Automatyczne wystawianie wymaga zakończonego montażu." }, 409);
    }
    if (!verifiedJob.job.vat_invoice_fakturownia_confirmed) {
      const before = await getRecentIssuedInvoices(apiToken, "");
      if (!before.complete) {
        return json({ error: "Fakturownia zwróciła zbyt wiele dokumentów do bezpiecznego zapamiętania stanu. Spróbuj ponownie później." }, 409);
      }
      const started = new Date();
      const { error: trackingError } = await adminClient
        .from("fakturownia_invoice_attempts")
        .upsert({
          job_id: jobId,
          client_id: clientId,
          prepared_by: authData.user.id,
          buyer_snapshot: { ...verifiedJob.buyer, _baselineScope: "account_v1360", _positionName: invoicePositionName },
          baseline_invoice_ids: before.invoices.map((row) => normalizeText(row.id)).filter(Boolean),
          started_at: started.toISOString(),
          expires_at: new Date(started.getTime() + 2 * 60 * 60 * 1000).toISOString(),
        }, { onConflict: "job_id" });
      if (trackingError) throw new Error("Nie udało się zapamiętać rozpoczętego wystawiania faktury. Formularz nie został otwarty.");
    }

    // Formularz pozostaje po stronie Fakturowni. Każdy montaż dostaje własny OID,
    // dzięki czemu późniejsza weryfikacja nie zgaduje po "pierwszej nowej fakturze klienta".
    const invoiceOid = buildJobInvoiceOid(jobId);
    const invoiceUrl = buildInvoiceFormUrl({
      clientId,
      invoiceOid,
      positionName: invoicePositionName,
      tax: invoiceTax,
      paymentType: invoicePayment.paymentType,
      paymentToKind: invoicePayment.paymentToKind,
      status: invoicePayment.status,
    });
    const clientUrl = `${FAKTUROWNIA_BASE_URL}/clients/${encodeURIComponent(clientId)}`;

    return json({
      ok: true,
      clientId,
      clientName,
      created,
      matchSource: matchSource || (created ? "created" : "unknown"),
      invoiceOid,
      invoiceUrl,
      clientUrl,
      invoicePrefill: {
        brand: invoiceBrand,
        positionName: invoicePositionName,
        tax: invoiceTax,
        paymentType: invoicePayment.paymentType,
        paymentToKind: invoicePayment.paymentToKind,
        status: invoicePayment.status,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return json({ error: message || "Nie udało się połączyć z Fakturowią." }, 500);
  }
});


// Czy WAWIS przygotował już fakturę na tej kartotece dla tego samego kontrahenta (albo montażu) i tego samego NIP.
// Zapis powstaje wyłącznie na serwerze (fakturownia_invoice_attempts), więc nie zależy od danych z przeglądarki.
async function wasClientPreparedForContractor(
  adminClient: ReturnType<typeof createClient>,
  expected: { clientId: string; contractorId: string; jobId: string; taxNo: string },
): Promise<boolean> {
  if (!expected.clientId || !expected.taxNo) return false;
  const { data: attempts, error: attemptsError } = await adminClient
    .from("fakturownia_invoice_attempts").select("job_id, buyer_snapshot").eq("client_id", expected.clientId).limit(200);
  if (attemptsError) throw new Error("Nie udało się sprawdzić wcześniejszych prób wystawienia faktury.");
  const jobIds = (attempts || [])
    .filter((row) => digitsOnly((row.buyer_snapshot as Partial<TrustedBuyer> | null)?.taxNo) === expected.taxNo)
    .map((row) => normalizeText(row.job_id)).filter(Boolean);
  if (jobIds.includes(expected.jobId)) return true;
  if (!jobIds.length || !expected.contractorId) return false;
  const { data: jobs, error: jobsError } = await adminClient
    .from("jobs").select("id").in("id", jobIds).eq("contractor_id", expected.contractorId).limit(1);
  if (jobsError) throw new Error("Nie udało się sprawdzić wcześniejszych prób wystawienia faktury.");
  return Boolean(jobs?.length);
}

type TrustedBuyer = { name: string; street: string; city: string; postCode: string; taxNo: string };

async function getTrustedJobBuyer(adminClient: ReturnType<typeof createClient>, jobId: string) {
  const { data: job, error: jobError } = await adminClient.from("jobs")
    .select("id, contractor_id, client, title, city, street, status, vat_invoice_fakturownia_confirmed")
    .eq("id", jobId).maybeSingle();
  if (jobError) throw new Error("Nie udało się odczytać montażu z WAWIS.");
  if (!job) return null;
  const contractorId = normalizeText(job.contractor_id);
  let contractor: Record<string, unknown> | null = null;
  if (contractorId) {
    const { data, error } = await adminClient.from("contractors")
      .select("id, company_name, city, street, nip, addresses")
      .eq("id", contractorId).maybeSingle();
    if (error) throw new Error("Nie udało się odczytać nabywcy montażu.");
    contractor = data;
  }
  const primary = getPrimaryAddress(contractor);
  const city = splitPostalCity(primary.city || contractor?.city || job.city);
  const buyer: TrustedBuyer = {
    name: normalizeText(contractor?.company_name || job.client || job.title),
    street: normalizeText(primary.street || contractor?.street || job.street),
    city: city.city,
    postCode: city.postalCode,
    taxNo: digitsOnly(contractor?.nip),
  };
  return { job, buyer, externalId: contractorId || ("job-" + jobId) };
}

async function findOptionalTrustedClientId(apiToken: string, externalId: string): Promise<string> {
  const clients = (await fakturowniaGetClients(apiToken, { external_id: externalId }))
    .filter((client) => normalizeText(client.id) && normalizeText(client.external_id) === externalId);
  return clients.length === 1 ? normalizeText(clients[0].id) : "";
}

async function hydrateInvoice(apiToken: string, invoice: FakturowniaInvoice): Promise<FakturowniaInvoice> {
  const id = normalizeText(invoice.id);
  if (!/^[0-9]+$/.test(id)) throw new Error("Fakturownia zwróciła nieprawidłowy identyfikator dokumentu.");
  const value = await fakturowniaRequest<unknown>(
    "/invoices/" + encodeURIComponent(id) + ".json", apiToken, { method: "GET" });
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Fakturownia zwróciła nieprawidłowe szczegóły faktury.");
  }
  return value as FakturowniaInvoice;
}


// WAWIS 14.43 — które inne rozpoczęte wystawienia naprawdę blokują automatyczne potwierdzenie.
// Od 13.60 nowa faktura jest szukana w całym koncie, więc każde otwarte wystawienie (2 h) mogłoby
// „zabrać” tę samą fakturę. Montaż z potwierdzoną i powiązaną fakturą ma wystawienie zakończone
// (jego faktura jest zajęta i wykluczona z dopasowania), więc nie blokuje kolejnego montażu.
function unresolvedConcurrentJobIds(otherJobIds: unknown[], jobs: Array<Record<string, unknown>>): string[] {
  const finished = new Set(
    (Array.isArray(jobs) ? jobs : [])
      .filter((job) => job?.vat_invoice_fakturownia_confirmed === true
        && String(job?.vat_invoice_fakturownia_invoice_id ?? "").trim() !== "")
      .map((job) => String(job?.id ?? "").trim()),
  );
  return [...new Set((Array.isArray(otherJobIds) ? otherJobIds : []).map((id) => String(id ?? "").trim()).filter(Boolean))]
    .filter((id) => !finished.has(id));
}

type AutoMatchResult = { invoice: FakturowniaInvoice | null; reason: string };

async function tryAutoMatchPreparedInvoice({
  adminClient, apiToken, jobId, buyer, current,
}: {
  adminClient: ReturnType<typeof createClient>;
  apiToken: string;
  jobId: string;
  buyer: TrustedBuyer;
  current: { invoices: FakturowniaInvoice[]; complete: boolean };
}): Promise<AutoMatchResult> {
  const no = (reason: string): AutoMatchResult => ({ invoice: null, reason });
  const { data: attempt, error } = await adminClient.from("fakturownia_invoice_attempts")
    .select("job_id, client_id, buyer_snapshot, baseline_invoice_ids, started_at, expires_at")
    .eq("job_id", jobId).maybeSingle();
  if (error) throw new Error("Nie można odczytać rozpoczętego wystawiania faktury.");
  if (!attempt) return no("Brak wcześniejszego rozpoczęcia wystawiania faktury w WAWIS.");
  const startedMs = Date.parse(attempt.started_at);
  const expiresMs = Date.parse(attempt.expires_at);
  if (!Number.isFinite(startedMs) || !Number.isFinite(expiresMs)
      || Date.now() > expiresMs || Date.now() < startedMs) {
    return no("Upłynął bezpieczny czas automatycznej weryfikacji (2 godziny).");
  }
  if (!current.complete) return no("Niepełna lista faktur — bezpieczne potwierdzenie automatyczne jest niedostępne.");
  const snapshot = attempt.buyer_snapshot || {};
  const buyerFields: Array<keyof TrustedBuyer> = ["name", "street", "city", "postCode", "taxNo"];
  if (buyerFields.some((field) => normalizeText(snapshot[field]) !== normalizeText(buyer[field]))) {
    return no("Dane klienta zmieniono podczas wystawiania faktury.");
  }
  const cid = normalizeText(attempt.client_id);
  if (!cid) return no("Brak identyfikatora klienta zapisanego przy rozpoczęciu.");
  const globalScope = normalizeText(snapshot._baselineScope) === "account_v1360";
  const positionName = normalizeText(snapshot._positionName);
  if (globalScope && !positionName) return no("Brak zapisanej pozycji wystawianej faktury.");
  // A non-OID fallback is allowed only with an exclusive, prepared issuance window.
  // For the new account-wide baseline, exclude ALL concurrent WAWIS attempts, not just the same client.
  let otherAttemptsQuery = adminClient.from("fakturownia_invoice_attempts").select("job_id");
  if (!globalScope) otherAttemptsQuery = otherAttemptsQuery.eq("client_id", cid);
  const { data: otherAttempts, error: otherError } = await otherAttemptsQuery
    .gt("expires_at", new Date().toISOString()).neq("job_id", jobId).limit(200);
  if (otherError) throw new Error("Nie udało się sprawdzić równoczesnych prób wystawiania.");
  const otherJobIds = (otherAttempts || []).map((row) => normalizeText(row.job_id)).filter(Boolean);
  if (otherAttempts?.length && otherJobIds.length !== otherAttempts.length) {
    return no("Inne zlecenie ma jednocześnie otwarte wystawianie faktury.");
  }
  if (otherJobIds.length) {
    // 14.43: wystawienie zakończone potwierdzoną fakturą nie blokuje kolejnego montażu.
    const { data: otherJobs, error: otherJobsError } = await adminClient.from("jobs")
      .select("id, vat_invoice_fakturownia_confirmed, vat_invoice_fakturownia_invoice_id")
      .in("id", otherJobIds);
    if (otherJobsError) throw new Error("Nie udało się sprawdzić równoczesnych prób wystawiania.");
    if (unresolvedConcurrentJobIds(otherJobIds, otherJobs || []).length) {
      return no("Inne zlecenie ma jednocześnie otwarte wystawianie faktury.");
    }
  }
  const { data: job, error: jobError } = await adminClient.from("jobs")
    .select("contractor_id").eq("id", jobId).maybeSingle();
  if (jobError || !job) return no("Brak danych montażu do kontroli kolizji.");
  if (job.contractor_id) {
    const { data: competingJobs, error: competingError } = await adminClient.from("jobs")
      .select("id").eq("contractor_id", job.contractor_id)
      .eq("status", "Zakończone").eq("vat_invoice_issued", false)
      .neq("id", jobId).limit(1);
    if (competingError) throw new Error("Nie można zweryfikować innych montaży klienta.");
    if (competingJobs?.length) return no("Klient ma inny zakończony montaż bez wystawionej faktury.");
  }
  const baseline = new Set(Array.isArray(attempt.baseline_invoice_ids) ? attempt.baseline_invoice_ids.map(normalizeText) : []);
  const expectedOid = buildJobInvoiceOid(jobId);
  const newer = current.invoices.filter((row) => normalizeText(row.id)
    && (globalScope || normalizeText(row.client_id) === cid)
    && !baseline.has(normalizeText(row.id))
    && (!normalizeText(row.oid) || normalizeText(row.oid) === expectedOid)
    && isIssuedVatInvoiceRecord(row));
  if (newer.length !== 1) return no(newer.length
    ? "Od rozpoczęcia wystawiania pojawiło się kilka faktur tego klienta."
    : "Nie wykryto jeszcze nowej wystawionej faktury tego klienta.");
  const invoice = await hydrateInvoice(apiToken, newer[0]);
  const createdMs = Date.parse(normalizeText(invoice.created_at));
  if (!Number.isFinite(createdMs) || createdMs < startedMs - 60_000 || createdMs > Date.now() + 60_000) {
    return no("Fakturownia nie zwróciła wiarygodnej daty utworzenia nowej faktury.");
  }
  if (!globalScope && normalizeText(invoice.client_id) !== cid) return no("Nowa faktura ma innego klienta.");
  if (globalScope) {
    // Buyer/customer may be changed in the Fakturownia form. Correlate by the
    // unique new issued VAT number + timestamp + unchanged prefilled line item.
    // Never guess when the invoice text was also changed or positions are missing.
    const positions = Array.isArray(invoice.positions) ? invoice.positions : [];
    if (!positions.some((position) => normalizeText(position?.name) === positionName)) {
      // WAWIS 15.50: opis pozycji można zmienić w formularzu (np. „klimatyzatorów”). Wtedy wymagamy tej samej
      // kartoteki i tego samego nabywcy (firma: NIP, osoba: nazwa i adres) oraz opisu dostawy lub montażu klimatyzacji.
      const sameBuyer = inspectManualInvoiceMatch(invoice, {
        jobId, clientId: cid, buyer, invoiceNumber: normalizeText(invoice.number),
      });
      if (!sameBuyer.ok || !describesPreparedInstallation(positions, positionName)) {
        return no("Nowa faktura nie zachowała pozycji przygotowanej przez WAWIS.");
      }
    }
  }
  const verdict = inspectManualInvoiceMatch(invoice, {
    jobId, clientId: cid, buyer, invoiceNumber: normalizeText(invoice.number),
    allowDifferentBuyer: globalScope,
  });
  if (!verdict.ok) return no("Nowa faktura nie przeszła weryfikacji numeru, statusu lub powiązania.");
  const { data: existing, error: existingError } = await adminClient.from("jobs")
    .select("id").eq("vat_invoice_fakturownia_invoice_id", normalizeText(invoice.id)).limit(1);
  if (existingError) throw new Error("Nie udało się sprawdzić, czy faktura jest już powiązana.");
  if (existing?.length) return no("Faktura jest już powiązana z innym montażem.");
  return { invoice, reason: "" };
}

// Czy pozycje faktury opisują dostawę lub montaż klimatyzacji (albo urządzeń przygotowanej marki), a nie np. serwis.
function describesPreparedInstallation(positions: unknown[], preparedName: string): boolean {
  const text = privateBuyerKey(positions
    .map((position) => normalizeText((position as Record<string, unknown> | null)?.name)).join(" "));
  const brand = privateBuyerKey(preparedName).split(" marki ")[1] || "";
  const airConditioning = text.includes("klimat") || Boolean(brand && text.includes(brand));
  return airConditioning && /\b(montaz|dostaw|instalacj|zainstal)/.test(text);
}

async function getRecentIssuedInvoices(apiToken: string, clientId: string) {
  const invoices: FakturowniaInvoice[] = [];
  const MAX_PAGES = 5;
  for (let page = 1; page <= MAX_PAGES; page++) {
    const chunk = await fakturowniaGetInvoices(apiToken, {
      ...(clientId ? { client_id: clientId } : {}),
      period: "last_30_days", page: String(page), per_page: "100", order: "updated_at.desc",
    });
    invoices.push(...chunk);
    if (chunk.length < 100) return { invoices, complete: true };
  }
  return { invoices, complete: false };
}

async function hydrateLikelyBuyerInvoices(
  apiToken: string, invoices: FakturowniaInvoice[], buyer: TrustedBuyer,
): Promise<FakturowniaInvoice[]> {
  const comparable = (x: unknown) => normalizeText(x).toLocaleLowerCase("pl-PL")
    .replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const results: FakturowniaInvoice[] = [];
  for (const invoice of invoices) {
    if (comparable(invoice.buyer_name) !== comparable(buyer.name)) continue;
    if (!invoice.buyer_street || (!invoice.buyer_city && !invoice.buyer_post_code)) {
      if (results.length >= 15) break;
      results.push(await hydrateInvoice(apiToken, invoice));
    } else results.push(invoice);
    if (results.length >= 50) break;
  }
  return results;
}

async function fakturowniaGetClients(apiToken: string, params: Record<string, string>): Promise<FakturowniaClient[]> {
  const query = new URLSearchParams(params);
  const result = await fakturowniaRequest<unknown>(`/clients.json?${query.toString()}`, apiToken, { method: "GET" });
  if (!Array.isArray(result) || !result.every((item) => item && typeof item === "object" && !Array.isArray(item))) {
    throw new Error("Nieprawidłowa odpowiedź listy klientów Fakturowni. Zatrzymano synchronizację.");
  }
  return result as FakturowniaClient[];
}

async function fakturowniaGetInvoices(apiToken: string, params: Record<string, string>): Promise<FakturowniaInvoice[]> {
  const query = new URLSearchParams(params);
  const result = await fakturowniaRequest<unknown>(`/invoices.json?${query.toString()}`, apiToken, { method: "GET" });
  if (!Array.isArray(result) || !result.every((item) => item && typeof item === "object" && !Array.isArray(item))) {
    throw new Error("Nieprawidłowa odpowiedź listy faktur Fakturowni. Zatrzymano weryfikację.");
  }
  return result as FakturowniaInvoice[];
}

async function fakturowniaRequest<T>(
  path: string,
  apiToken: string,
  options: { method: "GET" | "POST" | "PUT"; body?: Record<string, unknown> },
): Promise<T> {
  const url = new URL(path, FAKTUROWNIA_BASE_URL);
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  let body: string | undefined;
  if (options.method === "GET") {
    url.searchParams.set("api_token", apiToken);
  } else {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify({
      api_token: apiToken,
      ...(options.body || {}),
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: options.method,
      headers,
      body,
      signal: controller.signal,
    });
    const payload = await safeResponseJson(response);
    if (!response.ok) {
      const providerMessage = normalizeText(
        (payload as Record<string, unknown>)?.message
        || (payload as Record<string, unknown>)?.error
        || response.statusText,
      );
      throw new Error(`Fakturownia odrzuciła operację (${response.status})${providerMessage ? `: ${providerMessage}` : "."}`);
    }
    return payload as T;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("Fakturownia nie odpowiedziała w wymaganym czasie.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

const INVOICE_PDF_MAX_BYTES = 8 * 1024 * 1024;

async function fakturowniaGetInvoicePdfBase64(apiToken: string, invoiceId: string): Promise<string> {
  const url = new URL(`/invoices/${encodeURIComponent(invoiceId)}.pdf`, FAKTUROWNIA_BASE_URL);
  url.searchParams.set("api_token", apiToken);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  let bytes: Uint8Array;
  try {
    const response = await fetch(url, { method: "GET", headers: { Accept: "application/pdf" }, signal: controller.signal });
    if (response.status === 404) throw new Error("Fakturownia nie znalazła tej faktury. Mogła zostać usunięta.");
    if (!response.ok) throw new Error(`Fakturownia odrzuciła pobranie PDF (${response.status}).`);
    bytes = new Uint8Array(await response.arrayBuffer());
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("Fakturownia nie odpowiedziała w wymaganym czasie.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
  if (bytes.length > INVOICE_PDF_MAX_BYTES) throw new Error("PDF faktury jest zbyt duży do podglądu.");
  if (bytes.length < 5 || String.fromCharCode(...bytes.subarray(0, 5)) !== "%PDF-") {
    throw new Error("Fakturownia nie zwróciła pliku PDF.");
  }
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}

function getPrimaryAddress(contractor: Record<string, unknown> | null): { city: string; street: string } {
  const addresses = Array.isArray(contractor?.addresses) ? contractor?.addresses as Array<Record<string, unknown>> : [];
  const primary = addresses.find((item) => item?.is_primary === true) || addresses[0] || null;
  return {
    city: normalizeText(primary?.city),
    street: normalizeText(primary?.street),
  };
}


type InvoicePaymentPrefill = {
  paymentType: "" | "cash" | "transfer";
  paymentToKind: "" | "off" | "3";
  status: "" | "paid" | "issued";
};

function getInvoicePaymentPrefill(value: unknown): InvoicePaymentPrefill {
  const method = normalizeText(value).toLowerCase();
  if (method === "cash") {
    return { paymentType: "cash", paymentToKind: "off", status: "paid" };
  }
  if (method === "transfer") {
    return { paymentType: "transfer", paymentToKind: "3", status: "issued" };
  }
  return { paymentType: "", paymentToKind: "", status: "" };
}

function detectInvoiceBrand(value: unknown): string {
  const text = normalizeText(value);
  if (!text) return "";

  const brands: Array<[RegExp, string]> = [
    [/\bMitsubishi\s+Heavy(?:\s+Industries)?\b/i, "Mitsubishi Heavy Industries"],
    [/\bMitsubishi\s+Electric\b/i, "Mitsubishi Electric"],
    [/\bRotenso\b/i, "Rotenso"],
    [/\bDaikin\b/i, "Daikin"],
    [/\bSamsung\b/i, "Samsung"],
    [/\bGree\b/i, "Gree"],
    [/\bKaisai\b/i, "Kaisai"],
    [/\bHaier\b/i, "Haier"],
    [/\bPanasonic\b/i, "Panasonic"],
    [/\bToshiba\b/i, "Toshiba"],
    [/\bFujitsu\b/i, "Fujitsu"],
    [/\bHitachi\b/i, "Hitachi"],
    [/\bHisense\b/i, "Hisense"],
    [/\bSinclair\b/i, "Sinclair"],
    [/\bMidea\b/i, "Midea"],
    [/\bAUX\b/i, "AUX"],
    [/\bLG\b/i, "LG"],
    [/\bMitsubishi\b/i, "Mitsubishi Electric"],
  ];

  return brands.find(([pattern]) => pattern.test(text))?.[1] || "";
}

function buildInvoiceFormUrl({
  clientId,
  invoiceOid,
  positionName,
  tax,
  paymentType,
  paymentToKind,
  status,
}: {
  clientId: string;
  invoiceOid: string;
  positionName: string;
  tax: number;
  paymentType: string;
  paymentToKind: string;
  status: string;
}): string {
  const url = new URL("/invoices/new", FAKTUROWNIA_BASE_URL);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("invoice[oid]", invoiceOid);

  // Te parametry wyłącznie wstępnie uzupełniają formularz WWW.
  // Nie wysyłamy POST /invoices.json, więc samo kliknięcie w WAWIS nie tworzy dokumentu.
  url.searchParams.set("invoice[positions][0][name]", positionName);
  url.searchParams.set("invoice[positions][0][tax]", String(tax));
  url.searchParams.set("invoice[positions][0][quantity]", "1");

  if (paymentType) url.searchParams.set("invoice[payment_type]", paymentType);
  if (paymentToKind) url.searchParams.set("invoice[payment_to_kind]", paymentToKind);
  if (status) url.searchParams.set("invoice[status]", status);

  return url.toString();
}

function compactObject(values: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== null && value !== undefined && normalizeText(value) !== ""),
  );
}

function readSupabaseKey(legacyName: string, dictionaryName: string): string {
  const legacy = Deno.env.get(legacyName) || "";
  if (legacy) return legacy;
  try {
    const dictionary = JSON.parse(Deno.env.get(dictionaryName) || "{}") as Record<string, string>;
    return normalizeText(dictionary.default || Object.values(dictionary)[0]);
  } catch {
    return "";
  }
}

function normalizeText(value: unknown): string {
  return String(value ?? "").trim();
}

function splitPostalCity(value: unknown): { postalCode: string; city: string } {
  const text = normalizeText(value);
  const match = text.match(/^(\d{2}-\d{3})\s+(.+)$/);
  return match
    ? { postalCode: match[1], city: normalizeText(match[2]) }
    : { postalCode: "", city: text };
}

function splitPrivatePersonName(value: unknown): { firstName: string; lastName: string } {
  const parts = normalizeText(value).split(/\s+/).filter(Boolean);
  if (!parts.length) return { firstName: "", lastName: "" };
  if (parts.length === 1) return { firstName: "", lastName: parts[0] };
  return {
    firstName: parts.slice(0, -1).join(" "),
    lastName: parts[parts.length - 1],
  };
}


function privateBuyerKey(value: unknown): string {
  return normalizeText(value).toLowerCase().replace(/ł/g, "l")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,]+/g, " ").replace(/\s+/g, " ").trim();
}

function privateBuyerStreet(value: unknown): string {
  return privateBuyerKey(value).replace(/^(ulica|ul)\s+/, "").replace(/[^a-z0-9]/g, "");
}

function privateBuyerCity(value: unknown): string {
  return privateBuyerKey(value).replace(/\b\d{2}[- ]?\d{3}\b/g, "").trim();
}

function isSamePrivateFakturowniaBuyer(
  existing: FakturowniaClient, expected: Record<string, unknown>, externalId: string,
): boolean {
  if (!existing || !/^[0-9]+$/.test(normalizeText(existing.id))) return false;
  if (digitsOnly(expected.tax_no) || digitsOnly(existing.tax_no)) return false;
  const otherExternalId = normalizeText(existing.external_id);
  if (otherExternalId && otherExternalId !== externalId) return false;
  // Legacy Fakturownia records may flag private persons as company=true.
  // Name + full address + no NIP on either side are authoritative here.
  const clientName = normalizeText(existing.name)
    || [existing.first_name, existing.last_name].map(normalizeText).filter(Boolean).join(" ");
  const expectedName = privateBuyerKey(expected.name);
  const expectedStreet = privateBuyerStreet(expected.street);
  const expectedCity = privateBuyerCity(expected.city);
  if (!expectedName || !expectedStreet || !expectedCity) return false;
  if (privateBuyerKey(clientName) !== expectedName) return false;
  if (!privateBuyerStreet(existing.street) || privateBuyerStreet(existing.street) !== expectedStreet) return false;
  if (!privateBuyerCity(existing.city) || privateBuyerCity(existing.city) !== expectedCity) return false;
  const expectedPostal = digitsOnly(expected.post_code);
  const existingPostal = digitsOnly(existing.post_code);
  if (expectedPostal && existingPostal && expectedPostal !== existingPostal) return false;
  return true;
}

function normalizeEmail(value: unknown): string {
  return normalizeText(value).toLowerCase();
}

function digitsOnly(value: unknown): string {
  return normalizeText(value).replace(/\D+/g, "");
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function safeResponseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return { status: response.status, statusText: response.statusText };
  }
}

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

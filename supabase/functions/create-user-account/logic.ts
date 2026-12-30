// WAWIS 15.71 — zakładanie kont przez administratora: sprawdzenie danych i kolejność kroków (czyste funkcje, testowane w Node).

export const MAX_BODY_LENGTH = 2000;
export const NEW_ACCOUNT_ROLE = "Pracownik"; // stała: tą drogą nigdy nie powstanie administrator
export const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72; // granica bcrypt — dalsze znaki nie liczyłyby się do hasła
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AccountRequest = { name: string; email: string; password: string; personId: string | null };
export type Parsed = { ok: true; input: AccountRequest } | { ok: false; status: number; error: string };
export type Outcome = { status: number; body: Record<string, unknown> };
type Failure = { code?: string; status?: number; message?: string } | null;
export type Guest = { id: string; name: string };

// Dostęp do serwera podstawiany w testach; prawdziwy jest w index.ts.
export type Steps = {
  listAccountNames: () => Promise<{ names: string[]; error: Failure }>;
  listGuests: () => Promise<{ guests: Guest[]; error: Failure }>;
  createUser: (input: AccountRequest) => Promise<{ id: string; error: Failure }>;
  approve: (id: string, name: string) => Promise<{ role: string; error: Failure }>;
  removeUser: (id: string) => Promise<{ error: Failure }>;
  linkGuest: (guestId: string, id: string) => Promise<{ error: Failure }>;
};

const fail = (status: number, error: string): Parsed => ({ ok: false, status, error });
export const cleanName = (value: unknown) => String(value ?? "").trim().replace(/\s+/g, " ");
const same = (left: string, right: string) => cleanName(left).toLocaleLowerCase("pl") === cleanName(right).toLocaleLowerCase("pl");

export function parseAccountRequest(raw: string): Parsed {
  if (raw.length > MAX_BODY_LENGTH) return fail(413, "Żądanie jest za długie.");
  let body: Record<string, unknown> | null = null;
  try { body = JSON.parse(raw); } catch { body = null; }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail(400, "Nieprawidłowe żądanie.");
  const name = cleanName(body.name);
  if (name.length < 3 || name.length > 80) return fail(422, "Wpisz imię i nazwisko.");
  const email = String(body.email ?? "").trim().toLowerCase();
  if (email.length > 200 || !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>".]{2,}$/.test(email)) return fail(422, "Wpisz poprawny adres e-mail.");
  const password = typeof body.password === "string" ? body.password : "";
  if (/\s/.test(password)) return fail(422, "Hasło nie może mieć spacji.");
  if (password.length < MIN_PASSWORD_LENGTH) return fail(422, `Hasło musi mieć co najmniej ${MIN_PASSWORD_LENGTH} znaków.`);
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) return fail(422, "Hasło jest za długie.");
  const personId = body.personId == null || body.personId === "" ? null : String(body.personId);
  if (personId !== null && !UUID.test(personId)) return fail(422, "Nie znaleziono tej osoby.");
  return { ok: true, input: { name, email, password, personId } };
}

export function describeCreateError(error: Failure): { status: number; error: string } {
  const code = String(error?.code || "");
  const message = String(error?.message || "");
  if (/email_exists|user_already_exists/.test(code) || /already (been )?registered|already exists/i.test(message)) return { status: 409, error: "Konto z tym adresem e-mail już istnieje." };
  if (code === "weak_password" || /weak|pwned/i.test(message)) return { status: 422, error: "To hasło jest za łatwe do odgadnięcia. Wymyśl inne." };
  if (code === "email_address_invalid" || /invalid.*email|email.*invalid/i.test(message)) return { status: 422, error: "Wpisz poprawny adres e-mail." };
  return { status: 503, error: "Nie udało się założyć konta. Spróbuj ponownie." };
}

// Kolejność: najpierw wszystko, co może odmówić, potem konto, zatwierdzenie i na końcu przeniesienie godzin.
export async function createAccount(input: AccountRequest, steps: Steps): Promise<Outcome> {
  const refuse = (status: number, error: string): Outcome => ({ status, body: { error } });
  const accounts = await steps.listAccountNames();
  const people = await steps.listGuests();
  if (accounts.error || people.error) return refuse(503, "Nie udało się sprawdzić listy osób. Spróbuj ponownie.");
  // Osoba bez konta: wskazana albo o tym samym imieniu i nazwisku (nazwiska na tej liście się nie powtarzają).
  const guest = input.personId ? people.guests.find((item) => item.id === input.personId) : people.guests.find((item) => same(item.name, input.name));
  if (input.personId && !guest) return refuse(404, "Nie znaleziono tej osoby. Odśwież listę.");
  if (accounts.names.some((name) => same(name, input.name))) return refuse(409, `${input.name} ma już konto w WAWIS.`);

  const created = await steps.createUser(input);
  if (created.error || !created.id) {
    const reason = describeCreateError(created.error);
    return refuse(reason.status, reason.error);
  }
  const approved = await steps.approve(created.id, input.name);
  if (approved.error || approved.role !== NEW_ACCOUNT_ROLE) {
    // Konto bez zatwierdzenia byłoby bezużyteczne i blokowałoby adres e-mail — wycofujemy je od razu.
    const removed = await steps.removeUser(created.id);
    return refuse(503, removed.error ? "Konto powstało, ale nie jest zatwierdzone. Zgłoś to przed kolejną próbą." : "Nie udało się założyć konta. Spróbuj ponownie.");
  }
  const body: Record<string, unknown> = { ok: true, id: created.id, name: input.name, email: input.email, linked: null };
  if (guest) body.linked = !(await steps.linkGuest(guest.id, created.id)).error;
  return { status: 200, body };
}

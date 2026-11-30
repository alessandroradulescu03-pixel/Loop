/* =========================================================
   Servizio prenotazioni — separato dalla UI.
   - Supabase configurato in config.js  → dati reali (REST, niente librerie)
   - Supabase vuoto                     → modalità DEMO con localStorage
   ========================================================= */
import { CONFIG } from '../config.js';
import { toISO, pad, oggi } from '../utils/helpers.js';

const P = CONFIG.prenotazioni;
const SB = CONFIG.supabase;
const LS_KEY = 'csc-demo-prenotazioni';

export const isDemo = () => !(SB.url && SB.anonKey);

/* ---------- utilità ---------- */
const headers = () => ({
  apikey: SB.anonKey,
  Authorization: `Bearer ${SB.anonKey}`,
  'Content-Type': 'application/json',
});

const readLocal = () => { try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; } catch { return []; } };
const writeLocal = (a) => { try { localStorage.setItem(LS_KEY, JSON.stringify(a)); } catch { /* storage non disponibile */ } };

export function endTime(start, minuti) {
  const [h, m] = start.split(':').map(Number);
  const t = h * 60 + m + minuti;
  return `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`;
}

export function maxDate() {
  const d = oggi();
  d.setDate(d.getDate() + P.giorniAvanti);
  return d;
}

/* ---------- date ---------- */
export function isDateBookable(date) {
  if (date < oggi() || date > maxDate()) return false;
  if (P.giorniSettimanaChiusi.includes(date.getDay())) return false;
  if (P.giorniChiusi.includes(toISO(date))) return false;
  return true;
}

/* ---------- prezzi ---------- */
export function getPrice(sport, start) {
  const s = P.sport[sport];
  return start >= s.inizioSera ? s.prezzi.sera : s.prezzi.giorno;
}

/* ---------- occupazione ---------- */
// Demo: occupazione finta ma stabile (stesso giorno = stessi slot occupati).
// L'occupazione è per CAMPO, non per sport: se calcio e tennis usano lo stesso
// campo (stesso nome in config.js), una prenotazione blocca entrambi.
function demoOccupato(iso, campo, start) {
  let h = 7;
  for (const c of iso + campo + start) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 100 < 30;
}

async function getBooked(sport, iso) {
  if (!isDemo()) {
    const r = await fetch(`${SB.url}/rest/v1/rpc/get_booked_slots`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ p_from: iso, p_to: iso }),
    });
    if (!r.ok) throw new Error('Impossibile leggere le disponibilità');
    const rows = await r.json();
    return rows.map((x) => ({ court: x.court, start: String(x.start_time).slice(0, 5) }));
  }
  const s = P.sport[sport];
  const out = [];
  for (const court of s.campi) for (const start of s.slot) if (demoOccupato(iso, court, start)) out.push({ court, start });
  readLocal()
    .filter((b) => b.booking_date === iso && s.campi.includes(b.court))
    .forEach((b) => out.push({ court: b.court, start: b.start_time }));
  return out;
}

export async function getAvailableSlots(sport, date) {
  const s = P.sport[sport];
  const iso = toISO(date);
  const booked = await getBooked(sport, iso);
  const now = new Date();
  const isToday = iso === toISO(now);
  const adesso = `${pad(now.getHours())}:${pad(now.getMinutes())}`;

  return s.slot.map((start) => {
    const passato = isToday && start <= adesso;
    const liberi = passato ? [] : s.campi.filter((c) => !booked.some((b) => b.court === c && b.start === start));
    return { start, end: endTime(start, s.durata), price: getPrice(sport, start), freeCourts: liberi, available: liberi.length > 0, passato };
  });
}

export async function checkSlotAvailability(sport, date, start) {
  const slots = await getAvailableSlots(sport, date);
  return slots.find((x) => x.start === start) || null;
}

/* ---------- creazione ---------- */
function codice() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const v = crypto.getRandomValues(new Uint8Array(6));
  return 'CV-' + Array.from(v, (n) => A[n % A.length]).join('');
}

export class SlotTakenError extends Error {}

export async function createBooking({ sport, date, start, court, players, nome, email, telefono }) {
  const s = P.sport[sport];
  const row = {
    code: codice(),
    sport,
    court,
    booking_date: toISO(date),
    start_time: start,
    end_time: endTime(start, s.durata),
    price: getPrice(sport, start),
    players,
    customer_name: nome.trim(),
    customer_email: email.trim(),
    customer_phone: telefono.trim(),
  };

  if (!isDemo()) {
    const r = await fetch(`${SB.url}/rest/v1/bookings`, {
      method: 'POST',
      headers: { ...headers(), Prefer: 'return=minimal' },
      body: JSON.stringify(row),
    });
    if (r.status === 409) throw new SlotTakenError('Slot già prenotato');
    if (!r.ok) throw new Error('Invio non riuscito');
    return { ...row, status: 'in_attesa' };
  }

  // DEMO: ricontrollo anti doppia prenotazione
  const slot = await checkSlotAvailability(sport, date, start);
  if (!slot || !slot.freeCourts.includes(court)) throw new SlotTakenError('Slot già prenotato');
  const saved = { ...row, status: 'demo', created_at: new Date().toISOString() };
  writeLocal([...readLocal(), saved]);
  return saved;
}

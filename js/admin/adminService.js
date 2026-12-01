/* =========================================================
   Dati del pannello admin.
   - Supabase configurato → legge/modifica la tabella bookings col token del gestore
   - Supabase vuoto       → DEMO: prenotazioni finte coerenti con quelle del sito
                            + quelle fatte dal sito demo in questo browser
   ========================================================= */
import { CONFIG } from '../config.js';
import { toISO, pad, oggi } from '../utils/helpers.js';
import { getToken, isDemo } from './auth.js';

const SB = CONFIG.supabase;
const P = CONFIG.prenotazioni;

export class SessioneScaduta extends Error {}
export class SlotOccupato extends Error {}

/* ---------- campi e orari presi da config.js ---------- */
export const SPORT = Object.entries(P.sport).map(([id, s]) => ({ id, ...s }));

// Un campo può servire più sport (stesso nome in config = campo condiviso)
export const CAMPI = (() => {
  const m = new Map();
  for (const s of SPORT) for (const c of s.campi) {
    if (!m.has(c)) m.set(c, { nome: c, sport: [] });
    m.get(c).sport.push(s.id);
  }
  return [...m.values()];
})();

export const ORARI = [...new Set(SPORT.flatMap((s) => s.slot))].sort();

export function endTime(start, minuti) {
  const [h, m] = start.split(':').map(Number);
  const t = h * 60 + m + minuti;
  return `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`;
}

export const prezzo = (sport, start) => {
  const s = P.sport[sport];
  return start >= s.inizioSera ? s.prezzi.sera : s.prezzi.giorno;
};

export function nuovoCodice() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const v = crypto.getRandomValues(new Uint8Array(6));
  return 'CV-' + Array.from(v, (n) => A[n % A.length]).join('');
}

/* normalizza una riga (orari "18:00:00" → "18:00", prezzo numero) */
const norm = (b) => ({
  ...b,
  start_time: String(b.start_time).slice(0, 5),
  end_time: String(b.end_time).slice(0, 5),
  price: Number(b.price),
  players: Number(b.players),
  status: b.status === 'demo' ? 'in_attesa' : b.status,
  notes: b.notes || '',
});

/* ---------- Supabase ---------- */
async function api(path, opt = {}, retry = true) {
  const t = await getToken();
  if (!t) throw new SessioneScaduta();
  const r = await fetch(`${SB.url}/rest/v1/${path}`, {
    ...opt,
    headers: { apikey: SB.anonKey, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', ...(opt.headers || {}) },
  });
  if (r.status === 401 && retry) { await getToken(true); return api(path, opt, false); }
  if (r.status === 401) throw new SessioneScaduta();
  if (r.status === 409) throw new SlotOccupato();
  if (!r.ok) throw new Error('Operazione non riuscita (' + r.status + ')');
  return r.status === 204 ? null : r.json();
}

/* ---------- DEMO ---------- */
const LS_SITO = 'csc-demo-prenotazioni';   // prenotazioni fatte dal sito demo
const LS_ADMIN = 'loop-admin-demo';         // modifiche fatte dal pannello demo
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage non disponibile */ } };

const NOMI = ['Marco Rota', 'Luca Belotti', 'Giulia Pesenti', 'Andrea Locatelli', 'Davide Facchinetti', 'Sara Mazzoleni', 'Matteo Ghisleni', 'Paolo Carminati', 'Elena Brembilla', 'Simone Cortinovis', 'Federico Gamba', 'Chiara Bonetti', 'Alessio Ravasio', 'Stefano Agazzi', 'Martina Ferrari', 'Nicola Vavassori', 'Riccardo Bresciani', 'Valentina Personeni'];

function hash(str) {
  let h = 7;
  for (const c of str) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

function demoGiorno(iso) {
  const out = [];
  const d = new Date(iso + 'T00:00');
  const limite = new Date(oggi()); limite.setDate(limite.getDate() + P.giorniAvanti);
  if (d > limite || P.giorniChiusi.includes(iso) || P.giorniSettimanaChiusi.includes(d.getDay())) return out;
  const passato = d < oggi();
  for (const s of SPORT) for (const court of s.campi) for (const start of s.slot) {
    const h = hash(iso + court + start);       // stesso calcolo del sito: stessi slot occupati
    const occupato = h % 100 < 30;
    const annullato = !occupato && h % 100 < 33;
    if (!occupato && !annullato) continue;
    const h2 = hash(start + iso + court);
    const h3 = hash(court + start + iso + 'stato');
    const vicino = (d - oggi()) / 864e5 <= 10;   // le richieste da confermare sono quelle dei prossimi giorni
    const nome = NOMI[h2 % NOMI.length];
    const [n, c] = nome.toLowerCase().split(' ');
    const g = s.giocatori;
    const created = new Date(d); created.setDate(created.getDate() - 1 - (h2 % 6)); created.setHours(9 + (h2 % 12), h2 % 60);
    out.push({
      id: `demo-${iso}-${court}-${start}`,
      code: 'CV-' + (h2 >>> 0).toString(36).toUpperCase().padStart(6, 'X').slice(-6),
      sport: s.id, court, booking_date: iso, start_time: start, end_time: endTime(start, s.durata),
      price: prezzo(s.id, start),
      players: g.min + (h2 % (g.max - g.min + 1)),
      customer_name: nome,
      customer_email: `${n}.${c}@esempio.it`,
      customer_phone: `+39 3${(h2 % 90 + 10)} ${String(h2).slice(-7).padStart(7, '0').replace(/(\d{3})(\d{4})/, '$1 $2')}`,
      status: annullato ? 'annullata' : (!passato && vicino && h3 % 4 === 0 ? 'in_attesa' : 'confermata'),
      notes: h3 % 13 === 5 ? 'Chiede se ci sono palloni disponibili' : '',
      created_at: created.toISOString(),
    });
  }
  return out;
}

function demoLista(from, to) {
  const mod = lsGet(LS_ADMIN, { modifiche: {}, nuove: [] });
  let out = [];
  for (let d = new Date(from + 'T00:00'); toISO(d) <= to; d.setDate(d.getDate() + 1)) out.push(...demoGiorno(toISO(d)));
  const sito = lsGet(LS_SITO, []).map((b) => ({ ...b, id: b.code, created_at: b.created_at || new Date().toISOString() }));
  out.push(...sito, ...mod.nuove);
  out = out.filter((b) => b.booking_date >= from && b.booking_date <= to);
  return out.map((b) => norm({ ...b, ...(mod.modifiche[b.id] || {}) }));
}

/* ---------- API pubblica del modulo ---------- */
export async function listBookings(from, to) {
  if (isDemo()) return demoLista(from, to).sort(ordina);
  const q = `bookings?select=*&booking_date=gte.${from}&booking_date=lte.${to}&order=booking_date.asc,start_time.asc`;
  return (await api(q)).map(norm);
}

export async function updateBooking(id, patch) {
  if (isDemo()) {
    const mod = lsGet(LS_ADMIN, { modifiche: {}, nuove: [] });
    // ripristinare una annullata: controllo che lo slot sia ancora libero
    if (patch.status && patch.status !== 'annullata') {
      const b = demoLista('2000-01-01', '2100-01-01').find((x) => x.id === id);
      if (b && b.status === 'annullata') {
        const conflitto = demoLista(b.booking_date, b.booking_date).some((x) => x.id !== id && x.court === b.court && x.start_time === b.start_time && x.status !== 'annullata');
        if (conflitto) throw new SlotOccupato();
      }
    }
    const nuova = mod.nuove.find((x) => x.id === id);
    if (nuova) Object.assign(nuova, patch); else mod.modifiche[id] = { ...(mod.modifiche[id] || {}), ...patch };
    lsSet(LS_ADMIN, mod);
    return;
  }
  await api(`bookings?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(patch) });
}

export async function createBooking(row) {
  const r = { code: nuovoCodice(), ...row };
  if (isDemo()) {
    const giorno = demoLista(r.booking_date, r.booking_date);
    if (giorno.some((x) => x.court === r.court && x.start_time === r.start_time && x.status !== 'annullata')) throw new SlotOccupato();
    const mod = lsGet(LS_ADMIN, { modifiche: {}, nuove: [] });
    mod.nuove.push({ ...r, id: 'admin-' + r.code, created_at: new Date().toISOString() });
    lsSet(LS_ADMIN, mod);
    return r;
  }
  await api('bookings', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(r) });
  return r;
}

export function resetDemo() { lsSet(LS_ADMIN, { modifiche: {}, nuove: [] }); }

export const ordina = (a, b) => (a.booking_date + a.start_time + a.court).localeCompare(b.booking_date + b.start_time + b.court);

/* =========================================================
   Area gestori — Agenda del giorno, Settimana, Elenco con filtri,
   Da confermare, dettaglio prenotazione e prenotazione manuale.
   ========================================================= */
import { CONFIG } from '../config.js';
import { esc, euro, pad, toISO, oggi, waNumero } from '../utils/helpers.js';
import { login, logout, utente, isDemo } from './auth.js';
import {
  SPORT, CAMPI, ORARI, endTime, prezzo, listBookings, updateBooking, createBooking,
  resetDemo, ordina, SessioneScaduta, SlotOccupato,
} from './adminService.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const P = CONFIG.prenotazioni;

/* ---------- costanti e piccole utilità ---------- */
const STATI = { in_attesa: 'In attesa', confermata: 'Confermata', annullata: 'Annullata' };
const nomeSport = (id) => P.sport[id]?.nome || id;
const coloreSport = (id) => (id === 'tennis' ? 'var(--court)' : 'var(--campo)');
const attiva = (b) => b.status !== 'annullata';
const daISO = (iso) => new Date(iso + 'T00:00');
const piuGiorni = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const lunedi = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const oraAdesso = () => { const n = new Date(); return `${pad(n.getHours())}:${pad(n.getMinutes())}`; };
const giornoChiuso = (d) => P.giorniChiusi.includes(toISO(d)) || P.giorniSettimanaChiusi.includes(d.getDay());
const passato = (iso, ora) => iso < toISO(new Date()) || (iso === toISO(new Date()) && ora <= oraAdesso());
const fData = (iso, o = { weekday: 'short', day: 'numeric', month: 'short' }) => daISO(iso).toLocaleDateString('it-IT', o);
const maiusc = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const fDataLunga = (iso) => maiusc(fData(iso, { weekday: 'long', day: 'numeric', month: 'long' }));
const fCreata = (ts) => (ts ? new Date(ts).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
const pill = (s) => `<span class="pill st-${s}">${STATI[s] || s}</span>`;
const sp = (id) => `<span class="sp sp-${esc(id)}">${esc(nomeSport(id))}</span>`;

// numero per WhatsApp: se manca il prefisso internazionale assumo Italia
const waTel = (t) => { let n = waNumero(t); if (n.startsWith('00')) n = n.slice(2); else if (n.length === 10 && n.startsWith('3')) n = '39' + n; return n; };
const waUrl = (t, testo) => `https://wa.me/${waTel(t)}?text=${encodeURIComponent(testo)}`;

const ICO = {
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  tel: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 3.5h3.3l1.6 4.2-2.1 1.4a11 11 0 0 0 5.1 5.1l1.4-2.1 4.2 1.6V17a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 3 5.7 2 2 0 0 1 5 3.5Z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1 0 12 2.5Z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>',
  csv: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 4v11m-4-4 4 4 4-4M5 19h14"/></svg>',
};

const MARCHIO = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="2" width="36" height="36" rx="11" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M27 2 13 38" stroke="currentColor" stroke-width="2.2"/><circle cx="20" cy="20" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
$$('[data-marchio]').forEach((el) => { el.innerHTML = `<span class="marchio">${MARCHIO}<span>Centro Sportivo<em>LooP</em>${el.dataset.marchio === 'corto' ? '' : '<small>Area gestori</small>'}</span></span>`; });

/* ---------- stato ---------- */
const S = {
  view: 'agenda',
  giorno: oggi(),
  settimana: lunedi(oggi()),
  dati: [],
  caricando: false,
  errore: '',
  aggiornato: null,
  attesa: [],          // prenotazioni in attesa (badge)
  aperta: null,        // id prenotazione nel dettaglio
  avviso: null,        // messaggio dopo un'azione nel dettaglio
  f: { q: '', periodo: 'prossimi7', da: toISO(oggi()), a: toISO(piuGiorni(oggi(), 30)), sport: 'tutti', stato: 'tutte', ordina: 'data', pagina: 1 },
};
const PER_PAGINA = 25;
const PERIODI = {
  oggi: ['Oggi', 0, 0],
  prossimi7: ['Prossimi 7 giorni', 0, 6],
  prossimi30: ['Prossimi 30 giorni', 0, 29],
  future: ['Tutte le future', 0, 120],
  ultimi7: ['Ultimi 7 giorni', -7, -1],
  ultimi30: ['Ultimi 30 giorni', -30, -1],
  pers: ['Date a scelta'],
};

/* ---------- toast ---------- */
function toast(msg, { errore = false, azione, onAzione } = {}) {
  const t = document.createElement('div');
  t.className = 'toast' + (errore ? ' errore' : '');
  t.innerHTML = `<span>${esc(msg)}</span>${azione ? `<button type="button">${esc(azione)}</button>` : ''}`;
  if (azione) t.querySelector('button').onclick = () => { onAzione(); t.remove(); };
  $('#toasts').append(t);
  setTimeout(() => t.remove(), azione ? 6000 : 3200);
}

/* ---------- conferma azione ---------- */
function chiedi(titolo, testo, si) {
  const d = $('#modal-conferma');
  $('#c-titolo').textContent = titolo;
  $('#c-testo').textContent = testo;
  $('#c-si').textContent = si;
  d.returnValue = '';
  d.showModal();
  return new Promise((ok) => d.addEventListener('close', () => ok(d.returnValue === 'si'), { once: true }));
}

/* =========================================================
   LOGIN
   ========================================================= */
function mostraLogin(msg = '') {
  $('#app').hidden = true;
  $('#login').hidden = false;
  $('#login-demo').hidden = !isDemo();
  $('#login-campi').hidden = isDemo();
  $('#login-btn').textContent = isDemo() ? 'Entra nella demo' : 'Entra';
  $('#login-err').textContent = msg;
  if (!isDemo()) setTimeout(() => $('#l-email').focus(), 50);
}

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#l-email').value;
  const pass = $('#l-pass').value;
  if (!isDemo() && (!email || !pass)) { $('#login-err').textContent = 'Inserisci email e password.'; return; }
  const btn = $('#login-btn');
  btn.disabled = true;
  $('#login-err').textContent = '';
  try {
    await login(email, pass);
    $('#l-pass').value = '';
    avvia();
  } catch (err) {
    $('#login-err').textContent = err.message;
  } finally {
    btn.disabled = false;
  }
});

$('#btn-esci').addEventListener('click', () => { logout(); chiudiDettaglio(); mostraLogin(); });

function sessioneScaduta() {
  logout();
  chiudiDettaglio();
  mostraLogin('La sessione è scaduta: rientra per continuare.');
}

/* =========================================================
   CARICAMENTO DATI
   ========================================================= */
function intervallo() {
  if (S.view === 'agenda') { const d = toISO(S.giorno); return [d, d]; }
  if (S.view === 'settimana') return [toISO(S.settimana), toISO(piuGiorni(S.settimana, 6))];
  const f = S.f;
  if (f.periodo === 'pers') return f.da <= f.a ? [f.da, f.a] : [f.a, f.da];
  const [, a, b] = PERIODI[f.periodo];
  return [toISO(piuGiorni(oggi(), a)), toISO(piuGiorni(oggi(), b))];
}

let richiesta = 0;
async function carica({ silenzioso = false } = {}) {
  const n = ++richiesta;
  const [da, a] = intervallo();
  if (!silenzioso) { S.caricando = true; disegna(); }
  try {
    const [dati, prossime] = await Promise.all([
      listBookings(da, a),
      listBookings(toISO(oggi()), toISO(piuGiorni(oggi(), 120))),
    ]);
    if (n !== richiesta) return;
    S.dati = dati;
    S.attesa = prossime.filter((b) => b.status === 'in_attesa');
    S.errore = '';
    S.aggiornato = new Date();
  } catch (err) {
    if (n !== richiesta) return;
    if (err instanceof SessioneScaduta) { sessioneScaduta(); return; }
    S.errore = err.message || 'Impossibile caricare le prenotazioni.';
  }
  S.caricando = false;
  disegna();
  if (S.aperta) disegnaDettaglio();
}

/* =========================================================
   NAVIGAZIONE
   ========================================================= */
function vai(view, { carica: ricarica = true } = {}) {
  if (view === 'attesa') { S.f = { ...S.f, stato: 'in_attesa', periodo: 'future', pagina: 1 }; }
  else if (view === 'elenco' && S.view === 'attesa') { S.f = { ...S.f, stato: 'tutte', periodo: 'prossimi7', pagina: 1 }; }
  S.view = view;
  if (location.hash !== '#' + view) history.replaceState(null, '', '#' + view);
  $$('.side-nav button').forEach((b) => { if (b.dataset.view === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (ricarica) carica();
}

$('.side-nav').addEventListener('click', (e) => {
  const b = e.target.closest('[data-view]');
  if (b) vai(b.dataset.view);
});

/* =========================================================
   DISEGNO
   ========================================================= */
function disegna() {
  const badge = $('#badge-attesa');
  badge.hidden = !S.attesa.length;
  badge.textContent = S.attesa.length;
  document.title = (S.attesa.length ? `(${S.attesa.length}) ` : '') + 'Area gestori — Centro Sportivo LooP';

  const v = { agenda: vistaAgenda, settimana: vistaSettimana, elenco: vistaElenco, attesa: vistaElenco }[S.view];
  v();
}

function aggiornatoHTML() {
  return `<span class="aggiornato">${S.aggiornato ? 'Aggiornato alle ' + S.aggiornato.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : ''}</span>
    <button type="button" class="icon-btn" data-az="ricarica" aria-label="Aggiorna" title="Aggiorna">${ICO.refresh}</button>`;
}

function statoCaricamento() {
  if (S.errore) return `<div class="vuoto"><b>Qualcosa non va</b>${esc(S.errore)}<p style="margin-top:14px"><button type="button" class="btn btn-bosco" data-az="ricarica">Riprova</button></p></div>`;
  if (S.caricando && !S.aggiornato) return '<div class="carica">Carico le prenotazioni…</div>';
  return '';
}

function kpi(lista, slotTotali) {
  const att = lista.filter(attiva);
  const inAttesa = att.filter((b) => b.status === 'in_attesa').length;
  const persone = att.reduce((s, b) => s + b.players, 0);
  const incasso = att.reduce((s, b) => s + b.price, 0);
  const occ = slotTotali ? Math.round((att.length / slotTotali) * 100) : 0;
  return `<dl class="kpi">
    <div><dt>Prenotazioni</dt><dd>${att.length}${slotTotali ? `<small>su ${slotTotali} slot</small>` : ''}</dd>${slotTotali ? `<div class="barra" title="Occupazione ${occ}%"><i style="width:${Math.min(occ, 100)}%"></i></div>` : ''}</div>
    <div class="${inAttesa ? 'evid' : ''}"><dt>Da confermare</dt><dd>${inAttesa}</dd></div>
    <div><dt>Persone attese</dt><dd>${persone}</dd></div>
    <div><dt>Incasso previsto</dt><dd>${euro(incasso)}</dd></div>
  </dl>`;
}

// slot prenotabili in un giorno per un campo (campo condiviso = unione degli orari dei suoi sport)
const slotCampo = (campo) => [...new Set(campo.sport.flatMap((s) => P.sport[s].slot))];
const slotGiorno = (d) => (giornoChiuso(d) ? 0 : CAMPI.reduce((s, c) => s + slotCampo(c).length, 0));

function intestazione(eyebrow, titolo, toolbar) {
  $('#v-eyebrow').textContent = eyebrow;
  $('#v-titolo').textContent = titolo;
  $('#toolbar').innerHTML = toolbar;
}

/* ---------- card prenotazione ---------- */
function card(b, mini = false) {
  const cls = ['pren', mini && 'mini', b.status === 'annullata' && 'st-annullata-c', b.status === 'in_attesa' && 'attesa'].filter(Boolean).join(' ');
  const titolo = `${b.customer_name} · ${nomeSport(b.sport)} ${b.start_time}–${b.end_time} · ${STATI[b.status]}`;
  if (mini) {
    return `<button type="button" class="${cls}" style="--c:${coloreSport(b.sport)}" data-id="${esc(b.id)}" title="${esc(titolo)}">
      <b>${esc(b.customer_name)}</b>${CAMPI.length > 1 ? `<small>${esc(nomeSport(b.sport))}</small>` : ''}</button>`;
  }
  return `<button type="button" class="${cls}" style="--c:${coloreSport(b.sport)}" data-id="${esc(b.id)}" aria-label="${esc(titolo)}">
    <span class="riga"><b>${esc(b.customer_name)}</b></span>
    <small>${b.players} pers. · ${euro(b.price)} · ${esc(nomeSport(b.sport))}</small>
    ${b.status !== 'confermata' ? `<span>${pill(b.status)}</span>` : ''}
  </button>`;
}

/* ---------- AGENDA (giorno) ---------- */
function vistaAgenda() {
  const d = S.giorno;
  const iso = toISO(d);
  const isOggi = iso === toISO(new Date());
  intestazione(
    isOggi ? 'Oggi' : (d < oggi() ? 'Giorno passato' : 'Agenda'),
    fDataLunga(iso),
    `<button type="button" class="icon-btn" data-az="giorno" data-n="-1" aria-label="Giorno precedente">${ICO.prev}</button>
     <button type="button" class="btn btn-linea" data-az="oggi"${isOggi ? ' disabled' : ''}>Oggi</button>
     <label class="icon-btn data-btn" title="Scegli una data">${ICO.cal}<span class="sr">Scegli una data</span><input type="date" data-az="vai-data" value="${iso}"></label>
     <button type="button" class="icon-btn" data-az="giorno" data-n="1" aria-label="Giorno successivo">${ICO.next}</button>
     ${aggiornatoHTML()}`,
  );

  const st = statoCaricamento();
  if (st) { $('#view').innerHTML = st; return; }

  const lista = S.dati.filter((b) => b.booking_date === iso);
  const ora = oraAdesso();
  const chiuso = giornoChiuso(d);

  let griglia = '<div class="ag-h" aria-hidden="true"></div>';
  griglia += CAMPI.map((c) => `<div class="ag-h"><b>${esc(c.nome)}</b><span>${c.sport.map(nomeSport).join(' · ')} · ${lista.filter((b) => b.court === c.nome && attiva(b)).length} pren.</span></div>`).join('');

  for (const o of ORARI) {
    const fine = endTime(o, Math.max(...SPORT.map((s) => s.durata)));
    const adesso = isOggi && o <= ora && ora < fine;
    griglia += `<div class="ag-ora${adesso ? ' adesso' : ''}">${o}</div>`;
    for (const c of CAMPI) {
      const qui = lista.filter((b) => b.court === c.nome && b.start_time === o);
      const attive = qui.filter(attiva);
      const offerto = !chiuso && slotCampo(c).includes(o);
      let html = attive.map((b) => card(b)).join('') + qui.filter((b) => !attiva(b)).map((b) => card(b)).join('');
      if (!attive.length && offerto) {
        html += passato(iso, o)
          ? '<span class="libero passato">Libero</span>'
          : `<button type="button" class="libero" data-nuova data-data="${iso}" data-ora="${o}" data-campo="${esc(c.nome)}" aria-label="Libero alle ${o}, ${esc(c.nome)}: aggiungi prenotazione">+ Libero</button>`;
      }
      griglia += `<div class="ag-cella${adesso ? ' ag-riga-adesso' : ''}${!offerto && !qui.length ? ' ag-chiusa' : ''}">${html}</div>`;
    }
  }

  const annullate = lista.filter((b) => !attiva(b)).length;
  $('#view').innerHTML = `
    ${chiuso ? '<div class="demo-banner"><span><strong>Giorno di chiusura</strong> · da config.js il centro non accetta prenotazioni online in questa data.</span></div>' : ''}
    ${kpi(lista, slotGiorno(d))}
    <div class="agenda-wrap"><div class="agenda" style="--campi:${CAMPI.length}">${griglia}</div></div>
    <p class="legenda"><span class="sp sp-calcio">Calcio</span><span class="sp sp-tennis">Tennis</span><span>● giallo = da confermare</span>${annullate ? `<span>${annullate} annullat${annullate === 1 ? 'a' : 'e'} (barrate)</span>` : ''}<span>Tasti ← → per cambiare giorno, N per una nuova prenotazione</span></p>`;
}

/* ---------- SETTIMANA ---------- */
function vistaSettimana() {
  const inizio = S.settimana;
  const fine = piuGiorni(inizio, 6);
  const stessaSett = toISO(inizio) === toISO(lunedi(oggi()));
  const mese = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
  intestazione(
    stessaSett ? 'Questa settimana' : 'Settimana',
    `${mese(inizio)} – ${mese(fine)}`,
    `<button type="button" class="icon-btn" data-az="sett" data-n="-7" aria-label="Settimana precedente">${ICO.prev}</button>
     <button type="button" class="btn btn-linea" data-az="questa"${stessaSett ? ' disabled' : ''}>Questa settimana</button>
     <button type="button" class="icon-btn" data-az="sett" data-n="7" aria-label="Settimana successiva">${ICO.next}</button>
     ${aggiornatoHTML()}`,
  );
  const st = statoCaricamento();
  if (st) { $('#view').innerHTML = st; return; }

  const giorni = Array.from({ length: 7 }, (_, i) => piuGiorni(inizio, i));
  const slotTot = giorni.reduce((s, d) => s + slotGiorno(d), 0);
  const tutteOre = new Set(SPORT.flatMap((s) => s.slot));
  const oggiISO = toISO(new Date());

  let g = '<div class="ag-h" aria-hidden="true"></div>';
  g += giorni.map((d) => {
    const iso = toISO(d);
    const n = S.dati.filter((b) => b.booking_date === iso && attiva(b)).length;
    const tot = slotGiorno(d);
    const occ = tot ? Math.round((n / tot) * 100) : 0;
    return `<button type="button" class="st-h${iso === oggiISO ? ' oggi' : ''}${tot ? '' : ' chiuso'}" data-az="apri-giorno" data-data="${iso}" title="Apri l'agenda del giorno">
      <b>${d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric' })}</b>
      <span>${tot ? `${n} pren. · ${occ}%` : 'Chiuso'}</span>
      ${tot ? `<div class="barra"><i style="width:${Math.min(occ, 100)}%"></i></div>` : ''}
    </button>`;
  }).join('');

  for (const o of ORARI) {
    if (!tutteOre.has(o)) continue;
    g += `<div class="ag-ora">${o}</div>`;
    for (const d of giorni) {
      const iso = toISO(d);
      const qui = S.dati.filter((b) => b.booking_date === iso && b.start_time === o && attiva(b)).sort((a, b) => a.court.localeCompare(b.court));
      const libero = !giornoChiuso(d) && !passato(iso, o) && CAMPI.some((c) => slotCampo(c).includes(o) && !qui.some((b) => b.court === c.nome));
      g += `<div class="st-c${iso === oggiISO ? ' oggi' : ''}">${qui.map((b) => card(b, true)).join('')}${libero ? `<button type="button" class="st-vuoto" data-nuova data-data="${iso}" data-ora="${o}" aria-label="Nuova prenotazione ${fData(iso)} alle ${o}"></button>` : ''}</div>`;
    }
  }

  $('#view').innerHTML = `${kpi(S.dati, slotTot)}
    <div class="agenda-wrap"><div class="sett">${g}</div></div>
    <p class="legenda"><span class="sp sp-calcio">Calcio</span><span class="sp sp-tennis">Tennis</span><span>● giallo = da confermare</span><span>Clicca un giorno per aprire l'agenda, uno spazio vuoto per prenotare</span></p>`;
}

/* ---------- ELENCO / DA CONFERMARE ---------- */
function filtrati() {
  const f = S.f;
  const q = f.q.trim().toLowerCase();
  const qNum = q.replace(/\D/g, '');
  let l = S.dati.filter((b) => {
    if (f.sport !== 'tutti' && b.sport !== f.sport) return false;
    if (!q) return true;
    return [b.customer_name, b.customer_email, b.code, b.court, b.notes].some((x) => String(x || '').toLowerCase().includes(q))
      || (qNum.length >= 3 && waNumero(b.customer_phone).includes(qNum));
  });
  const conteggi = { tutte: l.length, in_attesa: 0, confermata: 0, annullata: 0 };
  l.forEach((b) => { conteggi[b.status] = (conteggi[b.status] || 0) + 1; });
  if (f.stato !== 'tutte') l = l.filter((b) => b.status === f.stato);
  const ord = {
    data: ordina,
    data_desc: (a, b) => ordina(b, a),
    richiesta: (a, b) => String(b.created_at).localeCompare(String(a.created_at)),
    cliente: (a, b) => a.customer_name.localeCompare(b.customer_name, 'it'),
  }[f.ordina];
  return { lista: [...l].sort(ord), conteggi };
}

function vistaElenco() {
  const f = S.f;
  const attesa = S.view === 'attesa';
  intestazione(
    attesa ? 'Richieste dal sito' : 'Tutte le prenotazioni',
    attesa ? 'Da confermare' : 'Elenco',
    `${aggiornatoHTML()}<button type="button" class="btn btn-linea" data-az="csv">${ICO.csv} Esporta CSV</button>`,
  );

  // i filtri restano montati mentre si scrive nella ricerca (non perdono il focus)
  if (!$('#filtri') || $('#view').dataset.v !== S.view) {
    $('#view').dataset.v = S.view;
    $('#view').innerHTML = `
      <div class="filtri" id="filtri">
        <label class="cerca">${ICO.search}<span class="sr">Cerca</span><input class="input" type="search" id="f-q" placeholder="Cerca nome, telefono, email, codice…" value="${esc(f.q)}"></label>
        <select class="input" id="f-periodo" aria-label="Periodo">${Object.entries(PERIODI).map(([k, v]) => `<option value="${k}"${k === f.periodo ? ' selected' : ''}>${v[0]}</option>`).join('')}</select>
        <span class="date-pers" id="f-pers"${f.periodo === 'pers' ? '' : ' hidden'}>
          <input class="input" type="date" id="f-da" value="${f.da}" aria-label="Dal"> – <input class="input" type="date" id="f-a" value="${f.a}" aria-label="Al">
        </span>
        <select class="input" id="f-sport" aria-label="Sport"><option value="tutti">Tutti gli sport</option>${SPORT.map((s) => `<option value="${s.id}"${s.id === f.sport ? ' selected' : ''}>${esc(s.nome)}</option>`).join('')}</select>
        <select class="input" id="f-ordina" aria-label="Ordina per">
          <option value="data">Data partita ↑</option><option value="data_desc">Data partita ↓</option>
          <option value="richiesta">Richieste più recenti</option><option value="cliente">Cliente A–Z</option>
        </select>
      </div>
      <div class="elenco-top"><div class="chips" id="f-stati" role="group" aria-label="Stato"></div><p class="riass" id="riass"></p></div>
      <div id="tabella"></div>`;
    $('#f-ordina').value = f.ordina;
  }
  $('#f-periodo').value = f.periodo;
  $('#f-pers').hidden = f.periodo !== 'pers';

  const { lista, conteggi } = filtrati();
  $('#f-stati').innerHTML = [['tutte', 'Tutte'], ['in_attesa', 'In attesa'], ['confermata', 'Confermate'], ['annullata', 'Annullate']]
    .map(([k, n]) => `<button type="button" class="chip" data-stato="${k}" aria-pressed="${f.stato === k}">${n} <i>${conteggi[k] || 0}</i></button>`).join('');

  const att = lista.filter(attiva);
  $('#riass').innerHTML = lista.length ? `<b>${lista.length}</b> prenotazion${lista.length === 1 ? 'e' : 'i'} · ${att.reduce((s, b) => s + b.players, 0)} persone · <b>${euro(att.reduce((s, b) => s + b.price, 0))}</b> previsti` : '';

  const st = statoCaricamento();
  if (st) { $('#tabella').innerHTML = st; return; }
  if (S.caricando && !S.dati.length) { $('#tabella').innerHTML = '<div class="carica">Carico…</div>'; return; }

  if (!lista.length) {
    $('#tabella').innerHTML = `<div class="tab-wrap"><div class="vuoto"><b>${attesa && !f.q ? 'Tutto confermato 🎉' : 'Nessuna prenotazione'}</b>${attesa && !f.q ? 'Non ci sono richieste in attesa.' : 'Prova a cambiare periodo o filtri.'}</div></div>`;
    return;
  }

  const pagine = Math.ceil(lista.length / PER_PAGINA);
  f.pagina = Math.min(f.pagina, pagine);
  const pag = lista.slice((f.pagina - 1) * PER_PAGINA, f.pagina * PER_PAGINA);

  $('#tabella').innerHTML = `<div class="tab-wrap"><table class="tab">
    <thead><tr><th>Quando</th><th>Cliente</th><th>Sport e campo</th><th class="t-num">Persone</th><th class="t-num">Prezzo</th><th>Stato</th><th>Codice</th><th><span class="sr">Azioni</span></th></tr></thead>
    <tbody>${pag.map((b) => `
      <tr data-id="${esc(b.id)}" class="${b.status}" tabindex="0">
        <td class="t-data"><b>${fData(b.booking_date)}</b><span>${b.start_time}–${b.end_time}</span></td>
        <td class="t-cli"><b>${esc(b.customer_name)}</b><span>${esc(b.customer_phone)}</span></td>
        <td class="t-sp">${sp(b.sport)}<br><span>${esc(b.court)}</span></td>
        <td class="t-num t-gioc">${b.players}</td>
        <td class="t-num">${euro(b.price)}</td>
        <td class="t-st">${pill(b.status)}</td>
        <td class="t-cod">${esc(b.code)}</td>
        <td class="t-az">${b.status === 'in_attesa' ? `<button type="button" class="btn btn-ok" data-rapido="confermata" data-id="${esc(b.id)}">Conferma</button>` : ''}</td>
      </tr>`).join('')}
    </tbody></table></div>
    ${pagine > 1 ? `<div class="pagine">
      <button type="button" class="icon-btn" data-pag="-1"${f.pagina === 1 ? ' disabled' : ''} aria-label="Pagina precedente">${ICO.prev}</button>
      Pagina ${f.pagina} di ${pagine}
      <button type="button" class="icon-btn" data-pag="1"${f.pagina === pagine ? ' disabled' : ''} aria-label="Pagina successiva">${ICO.next}</button></div>` : ''}`;
}

/* ---------- eventi della vista ---------- */
const view = $('#view');
const main = $('#main');

main.addEventListener('click', async (e) => {
  const t = e.target;
  const az = t.closest('[data-az]');
  if (az && az.tagName !== 'INPUT') {
    const a = az.dataset.az;
    if (a === 'ricarica') carica();
    if (a === 'giorno') { S.giorno = piuGiorni(S.giorno, +az.dataset.n); carica(); }
    if (a === 'oggi') { S.giorno = oggi(); carica(); }
    if (a === 'sett') { S.settimana = piuGiorni(S.settimana, +az.dataset.n); carica(); }
    if (a === 'questa') { S.settimana = lunedi(oggi()); carica(); }
    if (a === 'apri-giorno') { S.giorno = daISO(az.dataset.data); vai('agenda'); }
    if (a === 'csv') esportaCSV();
    return;
  }
  const rapido = t.closest('[data-rapido]');
  if (rapido) { e.stopPropagation(); cambiaStato(rapido.dataset.id, rapido.dataset.stato, rapido); return; }
  const nuova = t.closest('[data-nuova]');
  if (nuova) { apriNuova({ data: nuova.dataset.data, ora: nuova.dataset.ora, campo: nuova.dataset.campo }); return; }
  const stato = t.closest('[data-stato]');
  if (stato) { S.f.stato = stato.dataset.stato; S.f.pagina = 1; disegna(); return; }
  const pg = t.closest('[data-pag]');
  if (pg) { S.f.pagina += +pg.dataset.pag; disegna(); view.scrollIntoView({ behavior: 'smooth' }); return; }
  const riga = t.closest('[data-id]');
  if (riga) apriDettaglio(riga.dataset.id);
});

main.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('tr[data-id]')) apriDettaglio(e.target.dataset.id);
});

main.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.az === 'vai-data' && t.value) { S.giorno = daISO(t.value); carica(); return; }
  const f = S.f;
  if (t.id === 'f-periodo') { f.periodo = t.value; f.pagina = 1; carica(); }
  if (t.id === 'f-da' || t.id === 'f-a') { f[t.id === 'f-da' ? 'da' : 'a'] = t.value; f.pagina = 1; if (f.da && f.a) carica(); }
  if (t.id === 'f-sport') { f.sport = t.value; f.pagina = 1; disegna(); }
  if (t.id === 'f-ordina') { f.ordina = t.value; f.pagina = 1; disegna(); }
});

let tCerca;
main.addEventListener('input', (e) => {
  if (e.target.id !== 'f-q') return;
  clearTimeout(tCerca);
  tCerca = setTimeout(() => { S.f.q = e.target.value; S.f.pagina = 1; disegna(); }, 150);
});

/* ---------- CSV ---------- */
function esportaCSV() {
  const { lista } = filtrati();
  if (!lista.length) { toast('Niente da esportare con questi filtri'); return; }
  const col = [['Codice', 'code'], ['Data', 'booking_date'], ['Inizio', 'start_time'], ['Fine', 'end_time'], ['Sport', (b) => nomeSport(b.sport)], ['Campo', 'court'],
    ['Persone', 'players'], ['Prezzo', (b) => String(b.price).replace('.', ',')], ['Stato', (b) => STATI[b.status]], ['Cliente', 'customer_name'],
    ['Telefono', 'customer_phone'], ['Email', 'customer_email'], ['Note', 'notes'], ['Richiesta il', (b) => fCreata(b.created_at)]];
  const cella = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const righe = [col.map((c) => c[0]).join(';'), ...lista.map((b) => col.map(([, k]) => cella(typeof k === 'function' ? k(b) : b[k])).join(';'))];
  const blob = new Blob(['﻿' + righe.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `prenotazioni-loop-${intervallo().join('_')}.csv` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`Esportate ${lista.length} prenotazioni`);
}

/* =========================================================
   DETTAGLIO PRENOTAZIONE
   ========================================================= */
const trova = (id) => S.dati.find((b) => b.id === id) || S.attesa.find((b) => b.id === id);
let ultimoFocus = null;

function apriDettaglio(id) {
  if (!trova(id)) return;
  if (!S.aperta) ultimoFocus = document.activeElement;
  S.aperta = id;
  S.avviso = null;
  disegnaDettaglio();
  $('#velo').hidden = false;
  $('#drawer').hidden = false;
  $('#drawer').focus();
}

function chiudiDettaglio() {
  if (!S.aperta) return;
  S.aperta = null;
  $('#velo').hidden = true;
  $('#drawer').hidden = true;
  ultimoFocus?.focus?.();
}

function messaggioWA(b, tipo) {
  const quando = `${fDataLunga(b.booking_date)} dalle ${b.start_time} alle ${b.end_time}`;
  return tipo === 'confermata'
    ? `Ciao ${b.customer_name.split(' ')[0]}! Ti confermiamo la prenotazione al ${CONFIG.centro.nome}: ${nomeSport(b.sport)}, ${quando} (${b.court}). Codice ${b.code}. A presto! ⚽🎾`
    : `Ciao ${b.customer_name.split(' ')[0]}, purtroppo la tua prenotazione di ${nomeSport(b.sport)} di ${quando} è stata annullata. Scrivici pure per trovare un altro orario. Codice ${b.code}.`;
}

function disegnaDettaglio() {
  const b = trova(S.aperta);
  const d = $('#drawer');
  if (!b) { chiudiDettaglio(); return; }
  const tel = b.customer_phone.replace(/\s/g, '');
  const pass = passato(b.booking_date, b.start_time);

  let azioni = '';
  if (b.status === 'in_attesa') azioni = `<button type="button" class="btn btn-ok" data-d="confermata">Conferma</button><button type="button" class="btn btn-linea" data-d="annullata">Annulla</button>`;
  if (b.status === 'confermata') azioni = `<button type="button" class="btn btn-linea" data-d="in_attesa">Rimetti in attesa</button><button type="button" class="btn btn-rosso" data-d="annullata">Annulla prenotazione</button>`;
  if (b.status === 'annullata') azioni = `<button type="button" class="btn btn-bosco" data-d="confermata">Ripristina come confermata</button>`;

  const av = S.avviso;
  d.innerHTML = `
    <header class="d-head">
      <div class="d-top">
        <span class="d-cod">${esc(b.code)} <button type="button" data-d="copia">Copia</button></span>
        <button type="button" class="x" data-d="chiudi" aria-label="Chiudi">×</button>
      </div>
      <h2 id="d-titolo">${esc(nomeSport(b.sport))}</h2>
      <p>${fDataLunga(b.booking_date)} · ${b.start_time}–${b.end_time}</p>
      <div>${pill(b.status)}${pass && b.status !== 'annullata' ? ' <span class="pill" style="background:rgba(255,255,255,.12);color:#D4DECF">Già giocata</span>' : ''}</div>
    </header>
    <div class="d-body">
      ${av ? `<div class="avviso${av.tipo === 'annullata' ? ' no' : ''}"><span>${esc(av.testo)}</span>
        <a class="btn btn-sm ${av.tipo === 'annullata' ? 'btn-rosso' : 'btn-ok'}" href="${waUrl(b.customer_phone, messaggioWA(b, av.tipo))}" target="_blank" rel="noopener">${ICO.wa} Avvisa ${esc(b.customer_name.split(' ')[0])} su WhatsApp</a></div>` : ''}
      <section class="d-sez">
        <h3>Cliente</h3>
        <div class="cliente">
          <b>${esc(b.customer_name)}</b>
          <a href="tel:${esc(tel)}">${esc(b.customer_phone)}</a>
          ${b.customer_email ? `<a href="mailto:${esc(b.customer_email)}">${esc(b.customer_email)}</a>` : ''}
          <div class="contatti">
            <a class="btn btn-linea btn-sm" href="tel:${esc(tel)}">${ICO.tel} Chiama</a>
            <a class="btn btn-linea btn-sm" href="${waUrl(b.customer_phone, `Ciao ${b.customer_name.split(' ')[0]}, ti scriviamo dal ${CONFIG.centro.nome} per la prenotazione ${b.code}.`)}" target="_blank" rel="noopener">${ICO.wa} WhatsApp</a>
            ${b.customer_email ? `<a class="btn btn-linea btn-sm" href="mailto:${esc(b.customer_email)}?subject=${encodeURIComponent('Prenotazione ' + b.code + ' — ' + CONFIG.centro.nome)}">${ICO.mail} Email</a>` : ''}
          </div>
        </div>
      </section>
      <section class="d-sez">
        <h3>Prenotazione</h3>
        <dl class="d-dl">
          <div><dt>Campo</dt><dd>${esc(b.court)}</dd></div>
          <div><dt>Persone</dt><dd>${b.players}</dd></div>
          <div><dt>Prezzo</dt><dd>${euro(b.price)}</dd></div>
          <div><dt>A persona</dt><dd>${b.players ? euro(Math.round((b.price / b.players) * 100) / 100) : '—'}</dd></div>
          <div><dt>Richiesta il</dt><dd>${fCreata(b.created_at)}</dd></div>
          <div><dt>Codice</dt><dd>${esc(b.code)}</dd></div>
        </dl>
      </section>
      <section class="d-sez d-note">
        <h3><label for="d-note">Note interne</label></h3>
        <textarea id="d-note" placeholder="Visibili solo ai gestori">${esc(b.notes)}</textarea>
        <div class="riga"><button type="button" class="btn btn-linea btn-sm" data-d="note">Salva note</button></div>
      </section>
    </div>
    <footer class="d-foot">${azioni}</footer>`;
}

async function cambiaStato(id, stato, btn) {
  const b = trova(id);
  if (!b) return;
  if (stato === 'annullata') {
    const ok = await chiedi('Annullare la prenotazione?', `${b.customer_name} · ${nomeSport(b.sport)} ${fData(b.booking_date)} alle ${b.start_time}. L'orario torna libero sul sito.`, 'Sì, annulla');
    if (!ok) return;
  }
  const prima = b.status;
  if (btn) btn.disabled = true;
  try {
    await updateBooking(id, { status: stato });
    b.status = stato;
    const testi = { confermata: 'Prenotazione confermata ✓', annullata: 'Prenotazione annullata', in_attesa: 'Rimessa in attesa' };
    if (S.aperta === id) {
      S.avviso = stato === 'in_attesa' ? null : { tipo: stato, testo: stato === 'confermata' ? 'Confermata! Vuoi avvisare il cliente?' : 'Annullata. Vuoi avvisare il cliente?' };
      disegnaDettaglio();
    }
    toast(testi[stato], {
      azione: 'Torna indietro',
      onAzione: async () => { try { await updateBooking(id, { status: prima }); S.avviso = null; carica({ silenzioso: true }); toast('Ripristinata'); } catch (err) { errore(err); } },
    });
    carica({ silenzioso: true });
  } catch (err) {
    errore(err);
  } finally {
    if (btn) btn.disabled = false;
  }
}

function errore(err) {
  if (err instanceof SessioneScaduta) { sessioneScaduta(); return; }
  if (err instanceof SlotOccupato) { toast('Quell\'orario è già occupato da un\'altra prenotazione', { errore: true }); return; }
  toast(err.message || 'Operazione non riuscita', { errore: true });
}

$('#drawer').addEventListener('click', async (e) => {
  const t = e.target.closest('[data-d]');
  if (!t) return;
  const a = t.dataset.d;
  const id = S.aperta;
  if (a === 'chiudi') return chiudiDettaglio();
  if (a === 'copia') { try { await navigator.clipboard.writeText(trova(id).code); toast('Codice copiato'); } catch { toast('Copia non riuscita', { errore: true }); } return; }
  if (a === 'note') {
    const note = $('#d-note').value.trim();
    t.disabled = true;
    try { await updateBooking(id, { notes: note || null }); trova(id).notes = note; toast('Note salvate'); } catch (err) { errore(err); }
    t.disabled = false;
    return;
  }
  if (STATI[a]) cambiaStato(id, a, t);
});
$('#velo').addEventListener('click', chiudiDettaglio);

/* =========================================================
   NUOVA PRENOTAZIONE (telefono, al banco…)
   ========================================================= */
const M = { el: $('#modal-nuova'), occupati: [], prezzoManuale: false };

$('#n-sport').insertAdjacentHTML('beforeend', SPORT.map((s, i) =>
  `<label style="--c:${coloreSport(s.id)}"><input type="radio" name="n-sport" value="${s.id}"${i ? '' : ' checked'}><span>${esc(s.nome)}</span></label>`).join(''));

const nSport = () => $('input[name="n-sport"]:checked').value;

function nAggiornaCampi(campo) {
  const s = P.sport[nSport()];
  $('#n-campo').innerHTML = s.campi.map((c) => `<option${c === campo ? ' selected' : ''}>${esc(c)}</option>`).join('');
  const g = $('#n-gioc');
  g.min = s.giocatori.min; g.max = s.giocatori.max;
  if (!g.value || +g.value > s.giocatori.max || +g.value < s.giocatori.min) g.value = s.giocatori.predefinito;
}

function nAggiornaOrari(ora) {
  const s = P.sport[nSport()];
  const iso = $('#n-data').value;
  const campo = $('#n-campo').value;
  const prima = ora || $('#n-ora').value;
  $('#n-ora').innerHTML = s.slot.map((o) => {
    const occ = M.occupati.some((b) => b.court === campo && b.start_time === o);
    const pass = iso && passato(iso, o);
    return `<option value="${o}"${occ ? ' disabled' : ''}>${o}–${endTime(o, s.durata)}${occ ? ' · occupato' : pass ? ' · già passato' : ''}</option>`;
  }).join('');
  const libero = [...$('#n-ora').options].find((op) => !op.disabled && op.value === prima) || [...$('#n-ora').options].find((op) => !op.disabled);
  if (libero) $('#n-ora').value = libero.value;
  nAggiornaPrezzo();
}

function nAggiornaPrezzo() {
  if (M.prezzoManuale || !$('#n-ora').value) return;
  $('#n-prezzo').value = prezzo(nSport(), $('#n-ora').value);
}

async function nCaricaOccupati() {
  const iso = $('#n-data').value;
  M.occupati = [];
  if (iso) {
    try { M.occupati = (await listBookings(iso, iso)).filter(attiva); } catch (err) { errore(err); }
  }
  nAggiornaOrari();
}

async function apriNuova({ data, ora, campo } = {}) {
  const f = $('#form-nuova');
  f.reset();
  $$('[aria-invalid]', f).forEach((x) => x.removeAttribute('aria-invalid'));
  $('#n-err').textContent = '';
  M.prezzoManuale = false;

  // sport: quello che usa il campo cliccato e ha quell'orario
  let sport = SPORT[0].id;
  if (campo) {
    const c = CAMPI.find((x) => x.nome === campo);
    sport = c?.sport.find((s) => !ora || P.sport[s].slot.includes(ora)) || c?.sport[0] || sport;
  } else if (ora) {
    sport = SPORT.find((s) => s.slot.includes(ora))?.id || sport;
  }
  $(`input[name="n-sport"][value="${sport}"]`).checked = true;
  $('#n-data').value = data || (S.view === 'agenda' ? toISO(S.giorno) : toISO(oggi()));
  nAggiornaCampi(campo);

  // senza campo indicato: primo campo libero a quell'ora
  M.occupati = (await listBookings($('#n-data').value, $('#n-data').value).catch(() => [])).filter(attiva);
  if (!campo && ora) {
    const libero = P.sport[sport].campi.find((c) => !M.occupati.some((b) => b.court === c && b.start_time === ora));
    if (libero) $('#n-campo').value = libero;
  }
  nAggiornaOrari(ora);
  M.el.showModal();
  $('#n-nome').focus();
}

$('#btn-nuova').addEventListener('click', () => apriNuova());
$$('[data-chiudi]', M.el).forEach((b) => b.addEventListener('click', () => M.el.close()));
$('#n-sport').addEventListener('change', () => { M.prezzoManuale = false; nAggiornaCampi(); nAggiornaOrari(); });
$('#n-campo').addEventListener('change', () => nAggiornaOrari());
$('#n-data').addEventListener('change', nCaricaOccupati);
$('#n-ora').addEventListener('change', nAggiornaPrezzo);
$('#n-prezzo').addEventListener('input', () => { M.prezzoManuale = true; });

$('#form-nuova').addEventListener('submit', async (e) => {
  e.preventDefault();
  const s = P.sport[nSport()];
  const v = {
    data: $('#n-data').value, ora: $('#n-ora').value, gioc: +$('#n-gioc').value, nome: $('#n-nome').value.trim(),
    tel: $('#n-tel').value.trim(), email: $('#n-email').value.trim(), prezzo: +$('#n-prezzo').value,
  };
  const errori = [];
  const segna = (id, cond, msg) => { if (cond) $(id).removeAttribute('aria-invalid'); else { $(id).setAttribute('aria-invalid', 'true'); errori.push(msg); } };
  segna('#n-data', !!v.data, 'scegli il giorno');
  segna('#n-ora', !!v.ora, 'nessun orario libero per questo campo');
  segna('#n-gioc', v.gioc >= 1 && v.gioc <= 30, 'persone tra 1 e 30');
  segna('#n-nome', v.nome.length >= 3 && v.nome.length <= 80, 'nome e cognome');
  segna('#n-tel', v.tel.replace(/\D/g, '').length >= 6 && v.tel.length <= 25, 'telefono valido');
  segna('#n-email', !v.email || /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v.email), 'email valida (o lasciala vuota)');
  segna('#n-prezzo', $('#n-prezzo').value !== '' && v.prezzo >= 0, 'prezzo');
  if (errori.length) { $('#n-err').textContent = 'Controlla: ' + errori.join(', ') + '.'; $('[aria-invalid="true"]', M.el)?.focus(); return; }

  const btn = $('#n-salva');
  btn.disabled = true;
  $('#n-err').textContent = '';
  try {
    const r = await createBooking({
      sport: nSport(), court: $('#n-campo').value, booking_date: v.data, start_time: v.ora, end_time: endTime(v.ora, s.durata),
      price: v.prezzo, players: v.gioc, customer_name: v.nome, customer_phone: v.tel, customer_email: v.email || null,
      status: $('#n-stato').value, notes: $('#n-note').value.trim() || null,
    });
    M.el.close();
    toast(`Prenotazione salvata · ${r.code}`);
    if (S.view === 'agenda') S.giorno = daISO(v.data);
    carica({ silenzioso: true });
  } catch (err) {
    if (err instanceof SlotOccupato) { $('#n-err').textContent = 'Quell\'orario è appena stato occupato: scegline un altro.'; nCaricaOccupati(); }
    else if (err instanceof SessioneScaduta) { M.el.close(); sessioneScaduta(); }
    else $('#n-err').textContent = err.message || 'Salvataggio non riuscito.';
  } finally {
    btn.disabled = false;
  }
});

/* =========================================================
   TASTIERA, AGGIORNAMENTO AUTOMATICO, AVVIO
   ========================================================= */
document.addEventListener('keydown', (e) => {
  if ($('#app').hidden) return;
  if (e.key === 'Escape' && S.aperta && !$('dialog[open]')) { chiudiDettaglio(); return; }
  if (e.target.closest('input, select, textarea, dialog') || e.metaKey || e.ctrlKey || e.altKey || S.aperta) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const n = e.key === 'ArrowLeft' ? -1 : 1;
    if (S.view === 'agenda') { S.giorno = piuGiorni(S.giorno, n); carica(); }
    if (S.view === 'settimana') { S.settimana = piuGiorni(S.settimana, n * 7); carica(); }
  }
  if (e.key === 'n' || e.key === 'N') { e.preventDefault(); apriNuova(); }
});

// le richieste dal sito arrivano da sole: aggiorno ogni minuto se la scheda è visibile
setInterval(() => {
  if (!$('#app').hidden && document.visibilityState === 'visible' && !$('dialog[open]')) carica({ silenzioso: true });
}, 60_000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !$('#app').hidden) carica({ silenzioso: true });
});

$('#btn-reset-demo').addEventListener('click', async () => {
  if (!(await chiedi('Azzerare la demo?', 'Le conferme, gli annullamenti e le prenotazioni aggiunte da questo pannello verranno cancellati.', 'Azzera'))) return;
  resetDemo();
  carica();
  toast('Demo azzerata');
});

function avvia() {
  $('#login').hidden = true;
  $('#app').hidden = false;
  $('#demo-banner').hidden = !isDemo();
  $('#side-user').textContent = isDemo() ? 'Modalità demo' : utente().email;
  const h = location.hash.slice(1);
  vai(['agenda', 'settimana', 'elenco', 'attesa'].includes(h) ? h : 'agenda');
}

if (utente()) avvia(); else mostraLogin();

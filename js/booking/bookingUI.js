import { CONFIG } from '../config.js';
import * as svc from './bookingService.js';
import { renderCalendar } from './calendar.js';
import { validate } from './validation.js';
import { esc, euro, dataCorta, dataLunga, oggi, waLink, waNumero } from '../utils/helpers.js';

const P = CONFIG.prenotazioni;

const ICONE = {
  calcio: `<svg viewBox="0 0 160 84" aria-hidden="true"><rect width="160" height="84" rx="10" fill="#3F7A4E"/><g fill="none" stroke="#F4F6EE" stroke-width="2"><rect x="8" y="8" width="144" height="68" rx="2"/><path d="M80 8v68M8 26h22v32H8M152 26h-22v32h22"/><circle cx="80" cy="42" r="12"/></g></svg>`,
  tennis: `<svg viewBox="0 0 160 84" aria-hidden="true"><rect width="160" height="84" rx="10" fill="#3E7F86"/><g fill="none" stroke="#F4F6EE" stroke-width="2"><rect x="10" y="10" width="140" height="64" rx="2"/><path d="M10 20h140M10 64h140M42 20v44M118 20v44M42 42h76"/></g><path d="M80 6v72" stroke="#18211B" stroke-width="3" opacity=".5"/></svg>`,
};

export function initBooking(root) {
  const $ = (s) => root.querySelector(s);
  const t = oggi();
  const state = { step: 1, max: 1, sport: null, date: null, slot: null, month: new Date(t.getFullYear(), t.getMonth(), 1) };
  const panels = { 1: $('#step-1'), 2: $('#step-2'), 3: $('#step-3'), 4: $('#step-4'), ok: $('#step-ok') };
  const stepBtns = [...root.querySelectorAll('.steps button')];
  const form = $('#form-dati');

  const note = document.getElementById('demo-note');
  if (note && svc.isDemo()) note.hidden = false;

  /* ---------- sport ---------- */
  $('#sport-grid').innerHTML = Object.entries(P.sport).map(([k, s]) => {
    const min = Math.min(s.prezzi.giorno, s.prezzi.sera);
    return `<button type="button" class="sport" data-sport="${k}" aria-pressed="false">${ICONE[k] || ''}<b>${esc(s.nome)}</b><small>da ${euro(min)} per ${s.durata} minuti</small></button>`;
  }).join('');

  $('#sport-grid').addEventListener('click', (e) => {
    const b = e.target.closest('.sport');
    if (b) selectSport(b.dataset.sport, true);
  });

  function selectSport(k, focus) {
    if (!P.sport[k]) return;
    if (state.sport !== k) { state.date = null; state.slot = null; state.max = 2; state.players = P.sport[k].giocatori.predefinito; }
    state.sport = k;
    renderPlayers();
    root.querySelectorAll('.sport').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sport === k)));
    $('#titolo-2').textContent = `Che giorno vuoi giocare a ${P.sport[k].nome.toLowerCase()}?`;
    drawCalendar();
    go(2, focus);
  }

  /* ---------- data ---------- */
  function drawCalendar() {
    renderCalendar($('#cal'), {
      month: state.month,
      selected: state.date,
      isBookable: svc.isDateBookable,
      maxDate: svc.maxDate(),
      onMonth: (m) => { state.month = m; drawCalendar(); },
      onSelect: (d) => {
        state.date = d; state.slot = null; state.max = 3;
        drawCalendar();
        go(3, true);
        loadSlots();
      },
    });
  }

  /* ---------- orari ---------- */
  async function loadSlots() {
    const box = $('#slots');
    $('#titolo-3').textContent = `Orari liberi ${dataLunga(state.date).replace(/ \d{4}$/, '')}`;
    box.innerHTML = '<p class="stato" role="status">Controllo gli orari liberi…</p>';
    try {
      const slots = await svc.getAvailableSlots(state.sport, state.date);
      const sera = P.sport[state.sport].inizioSera;
      const gruppi = [
        ['Mattina', slots.filter((s) => s.start < '12:00')],
        ['Pomeriggio', slots.filter((s) => s.start >= '12:00' && s.start < sera)],
        ['Sera', slots.filter((s) => s.start >= sera)],
      ].filter(([, a]) => a.length);

      if (!slots.some((s) => s.available)) {
        box.innerHTML = `<p class="stato">In questo giorno è tutto occupato. Scegli un altro giorno.</p><button type="button" class="btn btn-indietro" data-go="2">Cambia giorno</button>`;
        return;
      }
      box.innerHTML = gruppi.map(([nome, arr]) => `
        <div class="slot-group"><h4>${nome}</h4><div class="slot-grid">
          ${arr.map((s) => `<button type="button" class="slot" data-start="${s.start}" ${s.available ? '' : 'disabled'} aria-pressed="${state.slot?.start === s.start}">
            <b>${s.start} – ${s.end}</b><small>${s.available ? euro(s.price) : (s.passato ? 'Passato' : 'Occupato')}</small></button>`).join('')}
        </div></div>`).join('');
      box.onclick = (e) => {
        const b = e.target.closest('.slot');
        if (!b || b.disabled) return;
        state.slot = slots.find((s) => s.start === b.dataset.start);
        state.max = 4;
        box.querySelectorAll('.slot').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        renderPlayers();
        go(4, true);
      };
    } catch {
      box.innerHTML = `<p class="stato errore" role="alert">Non riesco a caricare gli orari. Controlla la connessione e riprova.</p><button type="button" class="btn btn-bosco" id="riprova">Riprova</button>`;
      $('#riprova').onclick = loadSlots;
    }
  }

  /* ---------- quante persone ---------- */
  function etichettaPersone(n) {
    if (state.sport === 'tennis' && n === 2) return '2 (singolo)';
    if (state.sport === 'tennis' && n === 4) return '4 (doppio)';
    return n === 1 ? '1 persona' : `${n} persone`;
  }

  function renderPlayers() {
    const g = P.sport[state.sport]?.giocatori;
    if (!g) return;
    state.players = Math.min(g.max, Math.max(g.min, state.players || g.predefinito));
    $('#gioc').textContent = state.players;
    root.querySelector('[data-gioc="-1"]').disabled = state.players <= g.min;
    root.querySelector('[data-gioc="1"]').disabled = state.players >= g.max;
    const tipo = state.sport === 'tennis' ? (state.players === 2 ? 'singolo, ' : state.players === 4 ? 'doppio, ' : '') : '';
    $('#a-testa').textContent = state.slot
      ? `${tipo}circa ${euro(Math.ceil((state.slot.price / state.players) * 2) / 2)} a testa`
      : tipo.replace(', ', '');
    updateSummary();
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-gioc]');
    if (!b || b.disabled) return;
    state.players += Number(b.dataset.gioc);
    renderPlayers();
  });

  /* ---------- dati e conferma ---------- */
  form.addEventListener('focusout', (e) => { if (e.target.name) validate(form, e.target.name); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#form-err');
    err.textContent = '';
    const primo = validate(form);
    if (primo) { primo.focus(); return; }
    const btn = $('#conferma');
    btn.disabled = true; btn.textContent = 'Invio in corso…';
    try {
      const pren = await svc.createBooking({
        sport: state.sport, date: state.date, start: state.slot.start, court: state.slot.freeCourts[0],
        players: state.players, nome: form.nome.value, email: form.email.value, telefono: form.telefono.value,
      });
      showOk(pren);
    } catch (ex) {
      if (ex instanceof svc.SlotTakenError) {
        state.slot = null; state.max = 3;
        go(3, true);
        await loadSlots();
        $('#slots').insertAdjacentHTML('afterbegin', '<p class="stato errore" role="alert">Nel frattempo qualcuno ha prenotato quell\'orario. Scegline un altro.</p>');
      } else {
        err.textContent = 'Invio non riuscito. Riprova tra qualche istante o chiama il centro.';
      }
    } finally {
      btn.disabled = false; btn.textContent = 'Conferma prenotazione';
    }
  });

  function showOk(p) {
    const s = P.sport[p.sport];
    panels.ok.innerHTML = `
      <div class="ok">
        <svg class="ok-mark" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30"/><path d="m19 33 9 9 17-19"/></svg>
        <h3 tabindex="-1">Prenotazione inviata</h3>
        <p class="ok-label">Codice prenotazione</p>
        <p class="codice">${esc(p.code)}</p>
        <dl class="ok-dl">
          <div><dt>Sport</dt><dd>${esc(s.nome)}</dd></div>
          <div><dt>Giorno</dt><dd>${esc(dataLunga(state.date))}</dd></div>
          <div><dt>Orario</dt><dd>${esc(p.start_time)} – ${esc(p.end_time)}</dd></div>
          <div><dt>Persone</dt><dd>${esc(etichettaPersone(p.players))}</dd></div>
          <div><dt>Prezzo campo</dt><dd>${euro(p.price)}</dd></div>
          <div><dt>A nome di</dt><dd>${esc(p.customer_name)}</dd></div>
        </dl>
        <p class="nota">${svc.isDemo()
          ? 'Questa è una prenotazione dimostrativa: resta salvata solo su questo dispositivo e non blocca davvero il campo.'
          : esc(P.messaggioConferma)}</p>
        ${waNumero(CONFIG.centro.whatsapp) ? `<p><a class="link" target="_blank" rel="noopener" href="${esc(waLink(CONFIG.centro.whatsapp, `Ciao! Ho prenotato il campo da ${s.nome.toLowerCase()} (codice ${p.code}) per ${dataLunga(state.date)} alle ${p.start_time}.`))}">Devi cambiare qualcosa? Scrivici su WhatsApp</a></p>` : ''}
        <button type="button" class="btn btn-bosco" id="nuova">Nuova prenotazione</button>
      </div>`;
    go('ok', true);
    $('#nuova').onclick = () => {
      form.reset();
      Object.assign(state, { sport: null, date: null, slot: null, players: null, max: 1 });
      root.querySelectorAll('.sport').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      go(1, true);
    };
  }

  /* ---------- navigazione ---------- */
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b) go(Number(b.dataset.go), true);
  });
  stepBtns.forEach((b, i) => b.addEventListener('click', () => go(i + 1, true)));

  function go(step, focus) {
    state.step = step;
    Object.entries(panels).forEach(([k, el]) => { el.hidden = String(k) !== String(step); });
    stepBtns.forEach((b, i) => {
      const n = i + 1;
      const li = b.parentElement;
      li.classList.toggle('attivo', n === step);
      li.classList.toggle('fatto', step === 'ok' || n < state.max || (n < step));
      b.disabled = step === 'ok' || n > state.max || n === step;
      if (n === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    updateSummary();
    if (focus) {
      const h = panels[step].querySelector('h3');
      h?.focus({ preventScroll: true });
      const top = root.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight * 0.6) root.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function updateSummary() {
    const s = state.sport && P.sport[state.sport];
    $('#r-sport').textContent = s ? s.nome : '—';
    $('#r-data').textContent = state.date ? dataCorta(state.date) : '—';
    $('#r-ora').textContent = state.slot ? `${state.slot.start} – ${state.slot.end}` : '—';
    $('#r-gioc').textContent = s && state.players ? etichettaPersone(state.players) : '—';
    $('#r-durata').textContent = s ? `${s.durata} min` : '—';
    $('#r-prezzo').textContent = state.slot ? euro(state.slot.price) : (s ? `da ${euro(Math.min(s.prezzi.giorno, s.prezzi.sera))}` : '—');
  }

  // Link esterni "Prenota calcio/tennis"
  document.addEventListener('prenota:sport', (e) => selectSport(e.detail, false));

  const nota = root.querySelector('.r-nota');
  if (nota) { nota.textContent = P.notaPagamento; nota.hidden = !P.notaPagamento; }

  go(1, false);

  // prenota.html#calcio / #tennis → sport già scelto
  const daHash = () => { const h = location.hash.slice(1); if (P.sport[h]) selectSport(h, false); };
  addEventListener('hashchange', daHash);
  daHash();
}

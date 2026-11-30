import { CONFIG } from './config.js';
import { header, footer, fab } from './layout.js';
import { initBooking } from './booking/bookingUI.js';
import { esc, waLink, waNumero } from './utils/helpers.js';

const $ = (s) => document.querySelector(s);
const C = CONFIG.centro;
const WA = waNumero(C.whatsapp);
const pagina = document.body.dataset.page;

const ICO = {
  whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1 0 12 2.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.6 7.8c.3-.6.6-.6.9-.6h.6c.2 0 .4 0 .6.5l.8 1.9c.1.3 0 .5-.1.7l-.5.6c-.2.2-.2.4 0 .7.4.7 1 1.4 1.6 1.9.7.6 1.3.9 1.7 1.1.3.1.5.1.7-.1l.7-.8c.2-.3.4-.3.7-.2l1.8.9c.3.1.4.2.4.4 0 .5-.2 1.2-.7 1.6-.6.5-1.4.7-2.2.5-1.4-.4-2.8-1.2-4-2.3-1.1-1-2-2.3-2.5-3.6-.4-1.1-.2-2.3.5-3.2Z" fill="currentColor"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 21v-7.5h2.6l.4-3H14V8.6c0-.9.3-1.5 1.5-1.5H17V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.8 1.4-3.8 3.9v2.3H8.5v3H11V21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  telefono: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.5h3.3l1.6 4.2-2.1 1.4a11 11 0 0 0 5.1 5.1l1.4-2.1 4.2 1.6V17a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 3 5.7 2 2 0 0 1 5 3.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
};

const canali = [
  { k: 'whatsapp', nome: 'WhatsApp', sotto: 'Scrivici per info, feste e tornei', url: WA && waLink(WA, 'Ciao! Vorrei qualche informazione sul Centro Sportivo di Covo.') },
  { k: 'instagram', nome: 'Instagram', sotto: 'Foto, eventi e novità del centro', url: CONFIG.social.instagram },
  { k: 'facebook', nome: 'Facebook', sotto: 'Eventi, avvisi e chiusure', url: CONFIG.social.facebook },
  { k: 'telefono', nome: 'Chiamaci', sotto: C.telefono || '', url: C.telefono && `tel:${C.telefono.replace(/\s/g, '')}` },
];
const vuoto = '<span class="da-inserire">da inserire</span>';

/* ---------- layout comune ---------- */
document.body.insertAdjacentHTML('afterbegin', header(pagina));
document.body.insertAdjacentHTML('beforeend', footer() + fab(pagina));

const top = $('#top');
const onScroll = () => top.classList.toggle('scrolled', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const menuBtn = $('.menu-btn');
const nav = $('#nav');
const setMenu = (open) => {
  menuBtn.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
  top.classList.toggle('menu-open', open);
  document.body.style.overflow = open ? 'hidden' : '';
};
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

$('#f-social').innerHTML = canali.filter((c) => c.url && c.k !== 'telefono')
  .map((c) => `<a href="${esc(c.url)}" target="_blank" rel="noopener" aria-label="${c.nome}">${ICO[c.k]}</a>`).join('');

/* pulsanti che diventano WhatsApp se c'è il numero */
document.querySelectorAll('[data-wa]').forEach((a) => {
  if (!WA) return;
  a.href = waLink(WA, a.dataset.wa);
  a.target = '_blank';
  a.rel = 'noopener';
  if (a.dataset.waLabel) a.textContent = a.dataset.waLabel;
});

/* pulsanti fissi in basso: nascosti sopra la testata e sul modulo di prenotazione */
const fabEl = $('#fab');
const fabWa = $('#fab-wa');
if (WA) { fabWa.href = waLink(WA, 'Ciao! Vorrei qualche informazione.'); fabWa.innerHTML = ICO.whatsapp; fabWa.hidden = false; }
const visti = new Map();
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => visti.set(e.target, e.isIntersecting));
  fabEl.classList.toggle('on', ![...visti.values()].some(Boolean));
}, { threshold: 0 });
document.querySelectorAll('.page-head, .hero, #booking').forEach((el) => io.observe(el));

/* ---------- contatti ---------- */
if ($('#canali')) {
  $('#canali').innerHTML = canali.map((c) => c.url
    ? `<a class="canale c-${c.k}" href="${esc(c.url)}"${c.k === 'telefono' ? '' : ' target="_blank" rel="noopener"'}>${ICO[c.k]}<span><b>${c.nome}</b><small>${esc(c.sotto)}</small></span></a>`
    : `<div class="canale c-${c.k} vuoto">${ICO[c.k]}<span><b>${c.nome}</b><small>${c.k === 'telefono' ? 'Numero' : 'Link'} da inserire</small></span></div>`).join('');
}

if ($('#contatti-grid')) {
  const tel = C.telefono ? `<a href="tel:${esc(C.telefono.replace(/\s/g, ''))}">${esc(C.telefono)}</a>` : vuoto;
  const mail = C.email ? `<a href="mailto:${esc(C.email)}">${esc(C.email)}</a>` : vuoto;
  const orari = C.orari.length
    ? `<dl class="orari">${C.orari.map((o) => `<div><dt>${esc(o.giorni)}</dt><dd>${esc(o.ore)}</dd></div>`).join('')}</dl>`
    : vuoto;
  $('#contatti-grid').innerHTML = `
    <div><h3>Dove siamo</h3><p>${C.indirizzo ? esc(C.indirizzo) : 'Covo (BG) — indirizzo ' + vuoto}</p><a class="link" href="${esc(C.mapsUrl)}" target="_blank" rel="noopener">Apri in Google Maps</a></div>
    <div><h3>Telefono</h3><p>${tel}</p><h3 class="h3-2">Email</h3><p>${mail}</p></div>
    <div><h3>Orari</h3>${orari}</div>`;
}

/* ---------- recensioni ---------- */
if ($('#rec-list')) {
  const G = CONFIG.google;
  $('#rec-totale').textContent = G.totale;
  $('#link-google').href = G.recensioniUrl;
  $('#rec-media').innerHTML = G.media ? `Media <strong>${esc(String(G.media).replace('.', ','))}</strong> su 5` : `Media su 5: ${vuoto}`;
  const stella = (fill) => `<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="g${fill}"><stop offset="${fill}%" stop-color="currentColor"/><stop offset="${fill}%" stop-color="transparent"/></linearGradient></defs><path d="m12 2.6 2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.2l-5.8 3.2 1.2-6.5-4.8-4.5 6.5-.8z" fill="url(#g${fill})" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
  const media = Number(G.media) || 0;
  $('#rec-stelle').innerHTML = [0, 1, 2, 3, 4].map((i) => stella(Math.round(Math.max(0, Math.min(1, media - i)) * 100))).join('');
  $('#rec-stelle').setAttribute('aria-label', media ? `${media} stelle su 5` : 'Media da inserire');
  $('#rec-list').innerHTML = (G.recensioni.length
    ? G.recensioni.map((r) => `<figure class="rec"><blockquote>${esc(r.testo)}</blockquote><figcaption><strong>${esc(r.autore)}</strong><span>${esc(r.data)}</span></figcaption></figure>`)
    : [1, 2, 3].map(() => `<figure class="rec vuota"><blockquote>Qui andrà il testo di una recensione vera, copiata da Google.</blockquote><figcaption><strong>Nome dell'autore</strong><span>Data della recensione</span></figcaption></figure>`)).join('');
}

/* ---------- eventi (home) ---------- */
if ($('#eventi-list') && CONFIG.eventi?.length) {
  $('#eventi-list').innerHTML = CONFIG.eventi.map((e) => `
    <article class="evento">
      <p class="ev-quando">${esc(e.quando)}</p>
      <h3>${esc(e.titolo)}</h3>
      <ul>${(e.dettagli || []).map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
      ${WA ? `<a class="btn btn-giallo" href="${esc(waLink(WA, e.messaggio || 'Ciao! Vorrei informazioni sull\'evento.'))}" target="_blank" rel="noopener">Iscriviti su WhatsApp</a>`
           : '<a class="btn btn-giallo" href="contatti.html">Chiedi informazioni</a>'}
    </article>`).join('');
  $('#eventi').hidden = false;
}

/* ---------- prenotazione ---------- */
if ($('#booking')) initBooking($('#booking'));

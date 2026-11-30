/* Header e footer condivisi da tutte le pagine (una sola fonte da modificare) */
import { CONFIG } from './config.js';
import { esc } from './utils/helpers.js';

export const PAGINE = [
  { id: 'home', href: 'index.html', nome: 'Il centro' },
  { id: 'spazi', href: 'spazi.html', nome: 'Gli spazi' },
  { id: 'tenda', href: 'tenda.html', nome: 'Feste e tenda' },
  { id: 'contatti', href: 'contatti.html', nome: 'Contatti' },
];

const MARCHIO = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="2" width="36" height="36" rx="11" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M27 2 13 38" stroke="currentColor" stroke-width="2.2"/><circle cx="20" cy="20" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';

export function header(pagina) {
  const link = PAGINE.map((p) => `<a href="${p.href}"${p.id === pagina ? ' aria-current="page"' : ''}>${p.nome}</a>`).join('');
  return `
  <a class="skip" href="#main">Vai al contenuto</a>
  <header class="top" id="top">
    <a class="brand" href="index.html" aria-label="${esc(CONFIG.centro.nome)}, pagina iniziale">${MARCHIO}<span>Centro Sportivo<em>di Covo</em></span></a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav"><span></span><span></span><span class="sr">Apri il menu</span></button>
    <nav class="nav" id="nav" aria-label="Principale">
      ${link}
      <a class="btn btn-giallo" href="prenota.html"${pagina === 'prenota' ? ' aria-current="page"' : ''}>Prenota un campo</a>
    </nav>
  </header>`;
}

export function footer() {
  const C = CONFIG.centro;
  return `
  <footer class="footer">
    <div class="wrap footer-grid">
      <div>
        <p class="f-nome">Centro Sportivo<em>di Covo</em></p>
        <p>${C.indirizzo ? esc(C.indirizzo) : 'Covo (BG)'}${C.telefono ? '<br>' + esc(C.telefono) : ''}${C.email ? '<br>' + esc(C.email) : ''}</p>
      </div>
      <nav aria-label="Footer">
        ${PAGINE.map((p) => `<a href="${p.href}">${p.nome}</a>`).join('')}
        <a href="prenota.html">Prenota un campo</a>
      </nav>
      <div class="f-legal">
        <p class="f-social" id="f-social"></p>
        <p>Privacy e cookie policy: <span class="da-inserire">da inserire</span></p>
        <p>P. IVA: <span class="da-inserire">da inserire</span></p>
      </div>
    </div>
    <div class="wrap f-bottom">
      <p>© ${new Date().getFullYear()} ${esc(C.nome)}</p>
      <p>Sito realizzato da ${CONFIG.zefiroUrl ? `<a href="${esc(CONFIG.zefiroUrl)}" target="_blank" rel="noopener">ZEFIRO Digital Studio</a>` : 'ZEFIRO Digital Studio'}</p>
    </div>
  </footer>`;
}

export function fab(pagina) {
  return `
  <div class="fab" id="fab">
    ${pagina === 'prenota' ? '' : '<a class="btn btn-giallo fab-prenota" href="prenota.html">Prenota un campo</a>'}
    <a class="fab-wa" id="fab-wa" hidden target="_blank" rel="noopener" aria-label="Scrivici su WhatsApp"></a>
  </div>`;
}

const REGOLE = {
  nome: (v) => (/\S+\s+\S+/.test(v.trim()) ? '' : 'Scrivi nome e cognome.'),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Controlla l\'email: manca qualcosa (es. nome@mail.it).'),
  telefono: (v) => {
    const cifre = v.replace(/\D/g, '');
    return /^\+?[\d\s./-]+$/.test(v.trim()) && cifre.length >= 8 && cifre.length <= 15 ? '' : 'Inserisci un numero di telefono valido.';
  },
  privacy: (_, el) => (el.checked ? '' : 'Serve il consenso per inviare la prenotazione.'),
};

/** Valida un campo (name) o tutto il form. Ritorna il primo campo con errore. */
export function validate(form, only) {
  let primo = null;
  for (const name of only ? [only] : Object.keys(REGOLE)) {
    const el = form.elements[name];
    if (!el || !REGOLE[name]) continue;
    const msg = REGOLE[name](el.value || '', el);
    const box = form.querySelector(`#err-${name}`);
    if (box) box.textContent = msg;
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg && !primo) primo = el;
  }
  return primo;
}

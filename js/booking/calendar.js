import { oggi } from '../utils/helpers.js';

const DOW = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const freccia = (d) => `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function renderCalendar(el, { month, selected, isBookable, maxDate, onSelect, onMonth }) {
  const y = month.getFullYear();
  const m = month.getMonth();
  const first = new Date(y, m, 1);
  const offset = (first.getDay() + 6) % 7;
  const giorni = new Date(y, m + 1, 0).getDate();
  const t = oggi();
  const meseCorrente = new Date(t.getFullYear(), t.getMonth(), 1);
  const prevOk = first > meseCorrente;
  const nextOk = new Date(y, m + 1, 1) <= maxDate;
  const label = first.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });

  let cells = DOW.map((d) => `<span class="cal-dow" aria-hidden="true">${d}</span>`).join('');
  cells += '<span aria-hidden="true"></span>'.repeat(offset);
  for (let d = 1; d <= giorni; d++) {
    const date = new Date(y, m, d);
    const ok = isBookable(date);
    const sel = selected && date.getTime() === selected.getTime();
    const isToday = date.getTime() === t.getTime();
    const nome = date.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
    cells += `<button type="button" class="day${isToday ? ' oggi' : ''}" data-d="${d}" ${ok ? '' : 'disabled'} aria-pressed="${!!sel}" aria-label="${nome}${ok ? '' : ', non prenotabile'}">${d}</button>`;
  }

  el.innerHTML = `
    <div class="cal-head">
      <button type="button" class="icon-btn" data-nav="-1" ${prevOk ? '' : 'disabled'} aria-label="Mese precedente">${freccia('M11 3 5 9l6 6')}</button>
      <strong aria-live="polite">${label}</strong>
      <button type="button" class="icon-btn" data-nav="1" ${nextOk ? '' : 'disabled'} aria-label="Mese successivo">${freccia('m7 3 6 6-6 6')}</button>
    </div>
    <div class="cal-grid">${cells}</div>
    <p class="cal-legenda"><span class="pallino"></span> oggi &nbsp; I giorni in grigio non sono prenotabili.</p>`;

  el.onclick = (e) => {
    const nav = e.target.closest('[data-nav]');
    if (nav && !nav.disabled) {
      const dir = nav.dataset.nav;
      onMonth(new Date(y, m + Number(dir), 1));
      const again = el.querySelector(`[data-nav="${dir}"]`);
      (again && !again.disabled ? again : el.querySelector('[data-nav]:not([disabled])'))?.focus();
      return;
    }
    const b = e.target.closest('.day');
    if (b && !b.disabled) onSelect(new Date(y, m, Number(b.dataset.d)));
  };
}

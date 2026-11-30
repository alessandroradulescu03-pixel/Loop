export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const euro = (n) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);

export const pad = (n) => String(n).padStart(2, '0');

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const dataCorta = (d) => d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });

export const dataLunga = (d) => d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const oggi = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

export const waNumero = (n) => String(n || '').replace(/\D/g, '');
export const waLink = (numero, testo) => `https://wa.me/${waNumero(numero)}?text=${encodeURIComponent(testo)}`;

export const get = (obj, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), obj);

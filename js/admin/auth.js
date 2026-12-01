/* =========================================================
   Login gestori — Supabase Auth via REST (niente librerie).
   La sessione resta solo in questa scheda (sessionStorage):
   chiudendo il browser bisogna rifare il login.
   ========================================================= */
import { CONFIG } from '../config.js';

const SB = CONFIG.supabase;
const KEY = 'loop-admin-sessione';

export const isDemo = () => !(SB.url && SB.anonKey);

const leggi = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };
const salva = (s) => { try { s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY); } catch { /* storage non disponibile */ } };

let sessione = leggi();

function daRisposta(j) {
  return {
    access_token: j.access_token,
    refresh_token: j.refresh_token,
    expires_at: Date.now() + (j.expires_in || 3600) * 1000,
    email: j.user?.email || '',
  };
}

async function token(grant, body) {
  const r = await fetch(`${SB.url}/auth/v1/token?grant_type=${grant}`, {
    method: 'POST',
    headers: { apikey: SB.anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = j.error_description || j.msg || j.error || '';
    if (/invalid login|invalid_grant|credentials/i.test(msg)) throw new Error('Email o password non corretti.');
    if (/not confirmed/i.test(msg)) throw new Error('Questo utente non ha ancora confermato l\'email.');
    throw new Error('Accesso non riuscito. Riprova tra poco.');
  }
  return daRisposta(j);
}

export async function login(email, password) {
  if (isDemo()) {
    sessione = { demo: true, email: 'demo@loop', expires_at: Date.now() + 864e5 };
  } else {
    sessione = await token('password', { email: email.trim(), password });
  }
  salva(sessione);
  return sessione;
}

export function logout() {
  if (sessione?.access_token && !isDemo()) {
    fetch(`${SB.url}/auth/v1/logout`, {
      method: 'POST',
      headers: { apikey: SB.anonKey, Authorization: `Bearer ${sessione.access_token}` },
    }).catch(() => {});
  }
  sessione = null;
  salva(null);
}

export const utente = () => sessione;

/* Restituisce un token valido, rinnovandolo se sta per scadere. null = serve il login. */
export async function getToken(forza = false) {
  if (!sessione) return null;
  if (sessione.demo) return 'demo';
  if (!forza && sessione.expires_at - Date.now() > 60_000) return sessione.access_token;
  try {
    sessione = await token('refresh_token', { refresh_token: sessione.refresh_token });
    salva(sessione);
    return sessione.access_token;
  } catch {
    logout();
    return null;
  }
}

/* =========================================================
   CONFIGURAZIONE CENTRALE — tutto quello che si modifica sta qui.
   Valori vuoti ('') = mostrati sul sito come "da inserire".
   ========================================================= */

export const CONFIG = {
  centro: {
    nome: 'Centro Sportivo di Covo',
    indirizzo: 'Via della Repubblica 13, 24050 Covo (BG)',
    telefono: '',             // es. '+39 0363 ...'
    email: '',
    whatsapp: '',             // numero con prefisso, es. '+39 333 1234567'
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Centro+Sportivo+Covo',
    // es. [{ giorni: 'Lunedì – Venerdì', ore: '9:00 – 23:00' }]
    orari: [],
  },

  social: {
    instagram: 'https://www.instagram.com/centrosportivo_loop',
    facebook: '',
  },

  google: {
    totale: '129+',
    media: null,              // es. 4.6 — inserire la media reale
    recensioniUrl: 'https://www.google.com/maps/search/?api=1&query=Centro+Sportivo+Covo',
    // Solo recensioni REALI copiate da Google: { testo, autore, data, stelle }
    recensioni: [],
  },

  zefiroUrl: '',              // link al sito di ZEFIRO Digital Studio

  /* Supabase: lasciare vuoto = modalità DEMO (localStorage).
     Usare SOLO la chiave "anon / publishable", mai la service_role. */
  supabase: {
    url: '',                  // es. 'https://xxxx.supabase.co'
    anonKey: '',
  },

  prenotazioni: {
    giorniAvanti: 45,                       // fino a quanti giorni si può prenotare
    giorniSettimanaChiusi: [],              // 0 = domenica … 6 = sabato
    giorniChiusi: ['2026-12-25', '2026-12-26', '2027-01-01'], // DEMO: festività
    notaPagamento: '',                      // es. 'Si paga al centro' (vuoto = non mostrato)
    messaggioConferma: 'Il centro ha ricevuto la tua richiesta. Conserva il codice: ti servirà per modifiche o disdette.',

    /* PREZZI E ORARI DIMOSTRATIVI — da sostituire con quelli reali */
    sport: {
      calcio: {
        nome: 'Calcio',
        campi: ['Campo calcio'],            // nomi dei campi. Stesso nome per calcio e tennis = campo condiviso
        durata: 60,                         // minuti
        inizioSera: '18:00',
        prezzi: { giorno: 60, sera: 75 },   // prezzo del campo, non a persona
        giocatori: { min: 2, max: 22, predefinito: 10 },
        slot: ['09:00','10:00','11:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00','22:00'],
      },
      tennis: {
        nome: 'Tennis',
        campi: ['Campo tennis'],
        durata: 60,
        inizioSera: '18:00',
        prezzi: { giorno: 16, sera: 20 },
        giocatori: { min: 2, max: 4, predefinito: 2 }, // 2 = singolo, 4 = doppio
        slot: ['08:00','09:00','10:00','11:00','12:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00'],
      },
    },
  },
};

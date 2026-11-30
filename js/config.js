/* =========================================================
   CONFIGURAZIONE CENTRALE — tutto quello che si modifica sta qui.
   Valori vuoti ('') = mostrati sul sito come "da inserire".
   ========================================================= */

export const CONFIG = {
  centro: {
    nome: 'Centro Sportivo LooP',
    indirizzo: 'Via della Repubblica 13, 24050 Covo (BG)',
    telefono: '+39 320 172 4808',
    email: '',
    whatsapp: '+39 320 172 4808',   // DA VERIFICARE: stesso numero del telefono?
    mapsUrl: 'https://www.google.com/maps/place/Bar+Centro+Sportivo+Comunale+Covo/@45.5023496,9.7687004,17z/data=!4m6!3m5!1s0x478140b7a0b01167:0xf540b9a2ca406502!8m2!3d45.5023496!4d9.7687004',
    // es. [{ giorni: 'Lunedì – Venerdì', ore: '9:00 – 23:00' }]
    orari: [
      { giorni: 'Lun – Gio e Dom', ore: '7:00 – 01:00' },
      { giorni: 'Ven – Sab', ore: '7:00 – 02:00' },
    ],
  },

  social: {
    instagram: 'https://www.instagram.com/centrosportivo_loop',
    facebook: '',
  },

  google: {
    totale: '129',
    media: 4.1,
    recensioniUrl: 'https://www.google.com/maps/place/Bar+Centro+Sportivo+Comunale+Covo/@45.5023496,9.7687004,17z/data=!4m6!3m5!1s0x478140b7a0b01167:0xf540b9a2ca406502!8m2!3d45.5023496!4d9.7687004',
    // Solo recensioni REALI copiate da Google: { testo, autore, data, stelle }
    recensioni: [
      { testo: 'Vengo da tempo, il personale è sempre gentile e disponibile. Aperitivi ottimi e serate passate in compagnia sempre tra una risata e l\'altra.', autore: 'Noemi Ronchi', data: 'Recensione Google' },
      { testo: 'Sono venuto con i miei amici ed è un bel posto per qualsiasi tipo di compagnia.', autore: 'Eglis Hoxha', data: 'Recensione Google' },
      { testo: 'Bello e poco affollato.', autore: 'Gianfranco Pasini', data: 'Recensione Google' },
    ],
  },

  /* Eventi in programma (home). Lista vuota = sezione nascosta. */
  eventi: [
    {
      titolo: 'Torneo invernale di calcio a 5 — Holly e Benji x LooP',
      quando: 'Dal 21 dicembre al 3 gennaio',
      dettagli: ['Iscrizione: 200 € a squadra + 30 € di cauzione', '1° classificato: 500 € e coppa', '2° classificato: 300 € e coppa'],
      messaggio: 'Ciao! Vorrei iscrivere una squadra al torneo invernale di calcio a 5.',
    },
  ],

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
        nome: 'Calcio a 5',
        campi: ['Campo calcio a 5'],        // nomi dei campi. Stesso nome per calcio e tennis = campo condiviso
        durata: 60,                         // minuti
        inizioSera: '18:00',
        prezzi: { giorno: 60, sera: 75 },   // prezzo del campo, non a persona
        giocatori: { min: 2, max: 14, predefinito: 10 },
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

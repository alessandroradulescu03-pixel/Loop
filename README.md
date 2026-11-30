# Centro Sportivo di Covo — sito (bozza)

Sito multipagina per il Centro Sportivo di Covo (BG) con prenotazione campi calcio e tennis.
Realizzato da **ZEFIRO Digital Studio**. Solo HTML, CSS e JavaScript (ES Modules): niente Node, npm o framework.

## Struttura

```
index.html         home: mappa del centro, cosa trovi, recensioni
spazi.html         calcio, tennis, bar e servizi, parco giochi
tenda.html         la tenda per feste ed eventi
prenota.html       prenotazione campi
contatti.html      WhatsApp, Instagram, Facebook, indirizzo, orari
assets/            favicon, images/ (foto reali da aggiungere)
css/
  variables.css    colori, font, misure (identità del sito)
  style.css        layout e sezioni
  booking.css      modulo di prenotazione
js/
  config.js        ⭐ TUTTI i dati modificabili (contatti, prezzi, orari, recensioni, Supabase)
  layout.js        header, menu e footer UGUALI per tutte le pagine (si modificano solo qui)
  main.js          menu, contatti, recensioni, pulsanti WhatsApp
  booking/
    bookingService.js  dati: Supabase oppure demo (localStorage)
    bookingUI.js       i 4 passaggi della prenotazione
    calendar.js        calendario
    validation.js      controlli del form
  utils/helpers.js
supabase/schema.sql    tabella, sicurezza (RLS) e funzione per gli orari occupati
```

## Avviarlo in locale

I moduli JS non funzionano aprendo il file con doppio clic: serve un piccolo server.
Sul Mac, dentro la cartella del progetto:

```
python3 -m http.server 8000
```

e apri http://localhost:8000. Oppure usa l'estensione "Live Server" di VS Code.

## Pubblicare su GitHub Pages

1. Carica la cartella in un repository.
2. Settings → Pages → Branch `main`, cartella `/ (root)`.
3. Tutti i percorsi sono relativi: funziona anche in sottocartella (`utente.github.io/nome-repo/`).

## Modificare i contenuti

Quasi tutto sta in `js/config.js`:

- `centro`: indirizzo, telefono, email, orari (finché vuoti il sito mostra "da inserire")
- `social`: Instagram e Facebook
- `google`: media, link e recensioni **reali** (`{ testo, autore, data }`)
- `prenotazioni.sport`: campi, durata, fasce orarie, prezzi giorno/sera, ora d'inizio della sera
- `prenotazioni.giorniChiusi` / `giorniSettimanaChiusi`: chiusure
- `zefiroUrl`: link del footer

I testi descrittivi sono nelle singole pagine HTML. Le voci del menu sono in `js/layout.js`.

### Campi condivisi
Se calcio e tennis si giocano **sullo stesso campo** della struttura coperta, in `config.js` dai lo stesso nome
a tutti e due (es. `campi: ['Campo coperto']`): così una prenotazione di calcio blocca anche il tennis
nello stesso orario, e viceversa. Il database fa lo stesso controllo.

## Sostituire le foto

Ogni segnaposto è un `<figure class="ph" data-foto="nome.jpg">`. Basta aggiungere l'immagine dentro:

```html
<figure class="ph" data-foto="calcio.jpg">
  <img src="assets/images/calcio.jpg" alt="Partita sul campo da calcio del centro" loading="lazy" width="1600" height="1000">
  ...
</figure>
```

L'immagine copre automaticamente il segnaposto. Consigliato: JPG/WebP larghi 1600 px, sotto i 300 KB.

## Prenotazioni: demo e Supabase

**Modalità demo** (Supabase vuoto in `config.js`): disponibilità finte ma stabili, le prenotazioni restano solo
nel browser (localStorage). Serve per mostrare il sito al cliente, non per prenotare davvero.

**Modalità reale con Supabase:**

1. Crea un progetto Supabase (meglio sull'account del cliente).
2. SQL Editor → incolla ed esegui `supabase/schema.sql`.
3. Project Settings → API: copia **Project URL** e chiave **anon / publishable**.
4. Incollale in `config.js` → `supabase.url` e `supabase.anonKey`. Fine: il sito passa da solo in modalità reale.

Sicurezza:
- La chiave anon può stare nel codice: le regole RLS permettono al pubblico solo di **inserire** richieste.
- Nessuno dal sito può leggere nomi, email o telefoni: gli orari occupati arrivano da `get_booked_slots`, che restituisce solo campo, giorno e ora.
- Le doppie prenotazioni sono bloccate dal database (indice unico), anche se due persone confermano nello stesso istante.
- Le prenotazioni entrano come `in_attesa`. Il prezzo è calcolato nel browser: va considerato indicativo finché il gestore conferma.
- **Mai** mettere la chiave `service_role` nel sito.

Prossimo passo: pannello `/admin` con login Supabase per vedere, confermare e annullare le prenotazioni
(le policy per gli utenti autenticati sono già nello schema).

## Da completare prima di presentarlo al cliente

1. Logo ufficiale
2. Foto reali (hero/panoramica, calcio, tennis, bar, tenda, parco giochi)
3. Descrizione ufficiale del centro
4. Campi da calcio: numero, superficie, giocatori, spogliatoi
5. Campi da tennis: numero, superficie, illuminazione, noleggio
6. Bar: orari e servizi
7. Tenda: capienza, disponibilità, allestimento, costo
8. Parco giochi: giochi presenti, età
9. Prezzi e fasce orarie reali
10. Orari di apertura
11. Indirizzo, telefono, email
12. Link Instagram e Facebook
13. Media Google
14. 3 recensioni Google autentiche
15. Link alle recensioni Google (scheda del centro)
16. Privacy policy, cookie policy, P. IVA
17. Dominio definitivo (`canonical`) e immagine `og-image.jpg` 1200×630

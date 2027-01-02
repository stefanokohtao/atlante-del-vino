/* Copia di riserva dell'Atlante del Vino, per quando la rete manca o è lenta.
   - Pagina, codice e dati di casa: pezzo comune rete_o_copia.js (COMPITO-RETE-LENTA del Metodo): rete con un limite di 3 s, poi la copia;
     i file con «?v=» dalla copia della stessa versione; una versione nuova entra tutta intera alla prossima apertura (niente skipWaiting).
   - Schede, traduzioni, zone e schede dei vitigni (dati/schede/, dati/tr/, dati/zone/, dati/vitigni/): la raccolta SALVATE, nostra.
     È ciò che le persone mettono da parte con «Salva per l'uso senza rete»: non si cancella mai, passa da una versione all'altra.
     Stessa versione: subito dalla copia. Versione diversa: rete con lo stesso limite, poi la copia di prima (i testi cambiano poco,
     gli id delle cantine restano). Prima volta: si aspetta la rete.
   - Lo sfondo della mappa e le foto già guardate restano da parte (fino a MAX), così senza rete si rivedono le zone già viste.
   Se cambia un file: alzare il numero in NOME (lo fa allinea.metti_versione). Se si aggiunge un file: metterlo in BASE. */
importScripts('rete_o_copia.js');
var NOME = 'vino-123', MAPPA = 'vino-mappa-1', SALVATE = 'vino-salvate', MAX = 1500, LIMITE = 3000, LIMITE_BREVE = 300, MEMORIA = 30000, lentaFino = 0;
var V = '?v=' + NOME.split('-')[1];
var BASE = ['./', 'index.html', 'stile.css', 'app.js', 'globo.js', 'versione.js', 'voce.js', 'ricerca.js', 'portami.js', 'collegamenti.js', 'affidabilita.js', 'omonimi.js', 'ponte.js', 'posto.js', 'vicino.js', 'suoni.js', 'giochi.js', 'novita.js', 'ricordi.js', 'testo.js', 'per_scuola.js', 'adesso.js', 'percorsi.js', 'avvertenze.js', 'dati/novita_mese.json', 'dati/ponte.json', 'vitigni.js', 'scoperte.js', 'viaggio.js', 'giro.js', 'bacco.js', 'ornamenti/nave.svg', 'ornamenti/fregio-bacco.svg', 'ornamenti/finale.svg', 'ornamenti/coppa-vuota.svg', 'ornamenti/anfora.svg', 'ornamenti/corona.svg', 'ornamenti/menade.svg', 'ornamenti/pantera.svg', 'ornamenti/greca.svg', 'ornamenti/bacco.svg', 'ornamenti/kantharos.svg', 'ornamenti/tirso.svg', 'genetica.js', 'disegni.js', 'logica.js', 'elisione.js', 'lingue.js', 'musica.js', 'rete_o_copia.js', 'nomi_mappa.js', 'icona.svg', 'app.webmanifest', 'app.ca.webmanifest', 'icone/icona-180.png', 'icone/icona-192.png', 'icone/icona-512.png',
  'lib/maplibre-gl.js', 'lib/scritture.js', 'lib/maplibre-gl.css', 'lib/caratteri/PlayfairDisplay.ttf',
  'dati/indice.json' + V, 'dati/paesi.json' + V, 'dati/extra.json' + V, 'dati/orari.json' + V, 'dati/revisori.json' + V, 'dati/riconoscimenti.json' + V, 'dati/vitigni.json' + V, 'dati/genetica.json' + V, 'dati/revisori_vitigni.json' + V, 'dati/glossario.json' + V, 'dati/adesso.json' + V, 'dati/percorsi.json' + V];
var CASE = { 'tiles.maps.eox.at': 1, 'tile.openstreetmap.org': 1, 'tiles.openfreemap.org': 1, 'server.arcgisonline.com': 1, 's3.amazonaws.com': 1,
  'upload.wikimedia.org': 1, 'commons.wikimedia.org': 1 };
var AMBIENTE = { caches: caches, fetch: function (r) { return fetch(r); }, Request: Request, nome: NOME, attesa: function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }, errore: function () { return Response.error(); } };

function raccolta(percorso) { return /\/dati\/(?:schede|tr|zone|vitigni)\//.test(percorso); }

self.addEventListener('install', function (e) { e.waitUntil(ReteOCopia.installa(AMBIENTE, NOME, BASE)); });
/* Sullo stesso indirizzo vivono anche gli altri atlanti: si cancellano solo le copie vecchie di questo.
   Prima, le schede che le persone avevano salvato nelle copie vecchie passano nella raccolta SALVATE (fino alla 101 stavano lì). */
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (nomi) {
    var vecchie = nomi.filter(function (n) { return n.indexOf('vino-') === 0 && n !== NOME && n !== MAPPA && n !== SALVATE; });
    return caches.open(SALVATE).then(function (s) {
      return Promise.all(vecchie.map(function (n) {
        return caches.open(n).then(function (c) {
          return c.keys().then(function (k) {
            return Promise.all(k.filter(function (r) { return raccolta(new URL(r.url).pathname); }).map(function (r) {
              return s.match(r.url, { ignoreSearch: true }).then(function (gia) { return gia || c.match(r).then(function (x) { if (x) return s.put(r.url, x); }); });
            }));
          });
        }).then(function () { return caches.delete(n); });
      }));
    });
  }));
});

function sfoltisci() {
  return caches.open(MAPPA).then(function (c) {
    return c.keys().then(function (k) { return Promise.all(k.slice(0, Math.max(0, k.length - MAX)).map(function (x) { return c.delete(x); })); });
  }).catch(function () {});
}

/* raccolta SALVATE: una copia per file (l'ultima versione arrivata), che non si cancella */
function daRaccolta(e) {
  var r = e.request, stessa = ReteOCopia.versionato(r.url);
  return caches.open(SALVATE).then(function (s) {
    return (stessa ? s.match(r.url) : Promise.resolve()).then(function (giusta) {
      if (giusta) return giusta;
      var rete = fetch(r).then(function (x) {
        if (x && x.ok && x.status !== 206) {
          var y = x.clone();
          e.waitUntil(s.delete(r.url, { ignoreSearch: true }).then(function () { return s.put(r.url, y); }).catch(function () {}));
        }
        return x;
      });
      e.waitUntil(rete.then(function () {}, function () {}));
      return s.match(r.url, { ignoreSearch: true }).then(function (prima) {
        if (!prima) return rete;
        return new Promise(function (ok) {
          var fatto = false, dai = function (x) { if (!fatto) { fatto = true; ok(x); } };
          rete.then(function (x) { dai(x && x.ok ? x : prima); }, function () { dai(prima); });
          /* come nel pezzo comune: scaduto un limite, per MEMORIA ms gli altri aspettano solo LIMITE_BREVE */
          setTimeout(function () { if (!fatto) lentaFino = Date.now() + MEMORIA; dai(prima); }, Date.now() < lentaFino ? LIMITE_BREVE : LIMITE);
        });
      });
    });
  }).catch(function () { return Response.error(); });
}

var messi = 0;
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin === self.location.origin) {
    if (raccolta(u.pathname)) { e.respondWith(daRaccolta(e)); return; }
    e.respondWith(ReteOCopia.rispondi(r, Object.assign({}, AMBIENTE, { waitUntil: function (p) { e.waitUntil(p); } })));
    return;
  }
  if (CASE[u.hostname]) {
    /* prima la copia, poi la rete */
    e.respondWith(caches.open(MAPPA).then(function (c) {
      return c.match(r.url).then(function (x) {
        return x || fetch(r).then(function (risposta) {
          if (risposta && (risposta.ok || risposta.type === 'opaque')) { c.put(r.url, risposta.clone()); if (++messi % 200 === 0) sfoltisci(); }
          return risposta;
        });
      });
    }));
  }
});

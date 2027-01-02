/* Logica pura dell'Atlante del Vino (niente mappa, niente rete): così si può provare in automatico. */
var Vino = (function () {
  'use strict';

  /* Categorie: ogni punto della mappa appartiene a una sola. */
  var CATEGORIE = [
    { id: 'fam', nome: 'Cantine e tenute', colore: '#8e1b3a', descr: 'aziende familiari, tenute, châteaux, bodegas' },
    { id: 'coop', nome: 'Cooperative', colore: '#c9862b', descr: 'cantine sociali e cooperative di viticoltori' },
    { id: 'spum', nome: 'Spumanti e Champagne', colore: '#c9a227', descr: 'maison di Champagne e case spumantistiche' },
    { id: 'gruppo', nome: 'Grandi gruppi', colore: '#3d5a99', descr: 'i grandi produttori e i gruppi mondiali' },
    { id: 'mon', nome: 'Monasteri e abbazie', colore: '#2f7f73', descr: 'il vino dei monaci, ieri e oggi' },
    { id: 'reg', nome: 'Regioni e denominazioni', colore: '#6a4c93', descr: 'zone vinicole, denominazioni, vigneti storici' },
    { id: 'storia', nome: 'Storia del vino', colore: '#b5541d', descr: 'i luoghi e le date che hanno fatto la storia' },
    { id: 'luoghi', nome: 'UNESCO, musei e primati', colore: '#1b7a8c', descr: 'paesaggi UNESCO, musei del vino, vigne da primato' },
    { id: 'leg', nome: 'Leggende e storie locali', colore: '#a23b72', descr: 'miti, santi, tradizioni e racconti dei luoghi del vino' },
    { id: 'eventi', nome: 'Fiere ed eventi', colore: '#3f7d20', descr: 'fiere, saloni, concorsi, aste e feste del vino nel mondo' }
  ];
  var PER_ID = {};
  CATEGORIE.forEach(function (c) { PER_ID[c.id] = c; });
  /* categorie che sono produttori (hanno un anno di fondazione) */
  var PRODUTTORI = { fam: 1, coop: 1, spum: 1, gruppo: 1, mon: 1 };

  /* Epoche di fondazione dei produttori. */
  var EPOCHE = [
    { id: 'medioevo', nome: 'Prima del 1500', da: -Infinity, a: 1500, descr: 'le tenute più antiche del mondo' },
    { id: 'moderna', nome: '1500 – 1799', da: 1500, a: 1800, descr: 'dal Rinascimento alla Rivoluzione' },
    { id: 'ottocento', nome: 'Ottocento', da: 1800, a: 1900, descr: 'le grandi case, prima e dopo la fillossera' },
    { id: 'novecento', nome: '1900 – 1969', da: 1900, a: 1970, descr: 'cooperative, guerre, denominazioni' },
    { id: 'rinascita', nome: '1970 – 1999', da: 1970, a: 2000, descr: 'la rinascita moderna e il Nuovo Mondo' },
    { id: 'nuove', nome: 'Dal 2000 a oggi', da: 2000, a: Infinity, descr: 'le cantine nuove' },
    { id: 'ignota', nome: 'Anno non registrato', da: NaN, a: NaN, descr: 'la data di fondazione non è negli archivi aperti' }
  ];

  /* Tappe del cursore «Viaggio nel tempo» (anni; negativi = a.C.). L'ultima vuol dire «oggi». */
  var TAPPE = [-6000, -4000, -3000, -2000, -1000, -500, 1, 500, 800, 1000, 1100, 1200, 1300, 1400, 1500, 1600, 1700,
    1750, 1800, 1850, 1875, 1900, 1925, 1950, 1970, 1980, 1990, 2000, 2010, 9999];

  function epocaDi(anno) {
    if (typeof anno !== 'number' || isNaN(anno)) return EPOCHE[6];
    for (var i = 0; i < 6; i++) if (anno >= EPOCHE[i].da && anno < EPOCHE[i].a) return EPOCHE[i];
    return EPOCHE[5];
  }

  function categoria(id) { return PER_ID[id] || CATEGORIE[0]; }

  function migliaia(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formattaAnno(anno) {
    if (typeof anno !== 'number' || isNaN(anno)) return '';
    if (anno >= 9999) return 'oggi';
    if (anno < 0) return migliaia(-anno) + ' a.C.';
    return String(anno);
  }

  /* numero con la virgola all'italiana e al massimo «dec» decimali */
  function numero(n, dec) {
    if (typeof n !== 'number' || isNaN(n)) return '—';
    var p = Math.pow(10, dec == null ? 1 : dec);
    var v = Math.round(n * p) / p;
    var parti = String(v).split('.');
    return migliaia(parti[0]).replace(/^-\./, '-') + (parti[1] ? ',' + parti[1] : '');
  }

  function semplifica(testo) {
    return String(testo || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  /* filtri: { testo, categorie:{id:bool}, epoche:{id:bool}, finoA, paese (sigla), soloNoti, soloVisite, soloBio, soloSito, miei:{id:1} }
     Il testo può avere più parole in qualsiasi ordine: devono esserci tutte.
     Chi cerca un nome lo trova in tutte le categorie, anche in quelle spente. */
  function filtra(voci, f) {
    var parole = semplifica(f.testo).split(/\s+/).filter(Boolean);
    var tempo = typeof f.finoA === 'number' && f.finoA < 9999;
    return voci.filter(function (v) {
      if (f.paese && v.iso !== f.paese) return false;
      if (!parole.length && f.categorie && f.categorie[v.cat] === false) return false;
      if (f.miei && !f.miei[v.id]) return false;
      if (PRODUTTORI[v.cat]) {
        if (f.epoche && f.epoche[epocaDi(v.anno).id] === false) return false;
        if (f.soloNoti && !(v.fama >= 2)) return false;
        if (f.soloVisite && !(v.fl & 2)) return false;
        if (f.soloBio && !(v.fl & 4)) return false;
        if (f.soloSito && !(v.fl & 1)) return false;
        if (f.soloPremi && !(v.fl & 16)) return false;
        if (f.soloContatti && !(v.fl & 32)) return false;
        if (f.soloRistorante && !(v.fl & 128)) return false;
        if (f.soloAlloggio && !(v.fl & 256)) return false;
        if (f.aperte && !f.aperte[v.id]) return false;   /* «aperte adesso»: l'elenco lo calcola app.js dagli orari */
      }
      if (tempo) {
        if (v.cat === 'reg') { if (typeof v.anno === 'number' && v.anno > f.finoA) return false; if (typeof v.anno !== 'number') return false; }
        else if (typeof v.anno !== 'number' || v.anno > f.finoA) return false;
      }
      if (parole.length) {
        var dove = v.cerca || semplifica(v.nome);
        for (var i = 0; i < parole.length; i++) if (dove.indexOf(parole[i]) === -1) return false;
      }
      return true;
    });
  }

  function sicuro(testo) {
    return String(testo == null ? '' : testo)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* Solo indirizzi http(s): niente «javascript:» o altro dentro i collegamenti. */
  function indirizzoSicuro(u) {
    u = String(u || '').replace(/[\u200b-\u200f\u2060\ufeff\u00a0]/g, ' ').trim().split(/\s+/)[0] || '';
    u = u.replace(/^(https?)\.\/\//i, '$1://');
    if (!u) return '';
    if (/^www\./i.test(u) || /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/[^\s]*)?$/i.test(u)) u = 'https://' + u;
    return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : '';
  }
  /* una descrizione serve solo se dice qualcosa in più del nome e dei contatti già mostrati nella scheda */
  function descrizioneUtile(d, nome) {
    function n(x) { return semplifica(String(x || '')).replace(/[^a-z0-9]+/g, ' ').trim(); }
    var resto = String(d || '').replace(/\S+@\S+|https?:\/\/\S+|www\.\S+/gi, ' ').replace(/\+?\d[\d\s\/().-]{5,}\d/g, ' ')
      .replace(/\b(e-?mail|tel|t[eé]l[eé]fono?|t[eé]l[eé]phone|fax|www|t)\b\.?\s*:?/gi, ' ');
    var dn = n(resto), nn = n(nome);
    if (!/[a-z]{3}/.test(dn)) return false;
    return !(dn === nn || (dn.length >= 4 && (' ' + nn + ' ').indexOf(' ' + dn + ' ') >= 0));
  }
  /* un indirizzo di posta usabile: il primo se ce ne sono più d'uno, con «(at)» e spazi sistemati */
  function posta(e, sito) {
    e = String(e || '').replace(/^mailto:/i, '').replace(/[\u200b-\u200f\u2060\ufeff\u00a0]/g, ' ').replace(/\s*(\(at\)|\[at\])\s*/gi, '@').replace(/\s*@\s*/g, '@')
      .replace(/@([^\s@;,.]+) ([a-z]{2,3})(?=$|[\s;,])/i, '@$1.$2');
    var l = e.split(/[\s;,]+/);
    for (var i = 0; i < l.length; i++) if (/^[^\s@<>"'\/:]+@[^\s@<>"'\/]+\.[a-z]{2,}$/i.test(l[i])) return l[i];
    /* dominio troncato («@cantina.d») che è l'inizio del dominio del sito della stessa cantina («cantina.de») */
    var m = /^([^\s@<>"'\/:]+)@([a-z0-9.-]+\.[a-z])$/i.exec(l[0] || ''), h = /^https?:\/\/(?:www\.)?([a-z0-9.-]+)/i.exec(indirizzoSicuro(sito));
    if (m && h && h[1].toLowerCase().indexOf(m[2].toLowerCase()) === 0 && /\.[a-z]{2,}$/i.test(h[1])) return m[1] + '@' + h[1].toLowerCase();
    return '';
  }

  /* distanza in km fra due punti (formula dell'emisenoverso) */
  function distanzaKm(lat1, lon1, lat2, lon2) {
    var R = 6371, r = Math.PI / 180;
    var a = Math.sin((lat2 - lat1) * r / 2), b = Math.sin((lon2 - lon1) * r / 2);
    var h = a * a + Math.cos(lat1 * r) * Math.cos(lat2 * r) * b * b;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  /* ordina: prima i più famosi, poi i più antichi, poi per nome */
  function ordina(voci) {
    return voci.slice().sort(function (a, b) {
      if ((b.fama || 0) !== (a.fama || 0)) return (b.fama || 0) - (a.fama || 0);
      var ha = typeof a.anno === 'number', hb = typeof b.anno === 'number';
      if (ha !== hb) return ha ? -1 : 1;
      if (ha && a.anno !== b.anno) return a.anno - b.anno;
      return String(a.nome).localeCompare(String(b.nome));
    });
  }

  /* conteggi per i «Confronti e numeri» */
  function conta(voci) {
    var perPaese = {}, perEpoca = {}, perCat = {};
    voci.forEach(function (v) {
      perCat[v.cat] = (perCat[v.cat] || 0) + 1;
      if (!PRODUTTORI[v.cat]) return;
      if (v.iso) perPaese[v.iso] = (perPaese[v.iso] || 0) + 1;
      var e = epocaDi(v.anno).id;
      perEpoca[e] = (perEpoca[e] || 0) + 1;
    });
    return { perPaese: perPaese, perEpoca: perEpoca, perCat: perCat };
  }

  /* i produttori più antichi fra le voci date */
  function piuAntichi(voci, quanti) {
    return voci.filter(function (v) { return PRODUTTORI[v.cat] && typeof v.anno === 'number'; })
      .sort(function (a, b) { return a.anno - b.anno; }).slice(0, quanti || 20);
  }

  /* dal file compatto {campi, righe} a oggetti */
  function apri(indice) {
    var c = indice.campi;
    return indice.righe.map(function (r) {
      var o = {};
      for (var i = 0; i < c.length; i++) if (r[i] != null) o[c[i]] = r[i];
      o.cerca = semplifica(o.nome + ' ' + (o.alt || '') + ' ' + (o.k || ''));
      delete o.k;
      return o;
    });
  }

  /* in quale file sta la scheda di una voce */
  function fileScheda(id, perFile) { return String(Math.floor(id / (perFile || 150))); }

  /* collegamenti verso l'esterno costruiti dal nome o dal punto: niente dati copiati, solo una ricerca già pronta */
  function collegamentiEsterni(nome, lat, lon) {
    var q = encodeURIComponent(String(nome || '').trim());
    var out = { prezzi: 'https://www.wine-searcher.com/find/' + q.replace(/%20/g, '+'), bevitori: 'https://www.vivino.com/search/wines?q=' + q };
    if (typeof lat === 'number' && typeof lon === 'number') out.strada = 'https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lon;
    return out;
  }
  /* un nome utente o un indirizzo di pagina sociale → indirizzo completo e sicuro */
  function paginaSociale(valore, base) {
    valore = String(valore || '').trim();
    if (!valore) return '';
    valore = valore.replace(/^(https?)\.\/\//i, '$1://');
    if (/^https?:\/\//i.test(valore)) return indirizzoSicuro(valore);
    if (/^(www\.|m\.)?(facebook|instagram)\.com\/\S+$/i.test(valore)) return indirizzoSicuro('https://' + valore);
    valore = valore.replace(/^[@\/]+/, '');
    if (/^share\/[A-Za-z0-9]+\/?$/.test(valore)) return base + valore;
    return /^[A-Za-z0-9._-]+$/.test(valore) || /^[^\s\/?#"'<>&]+-\d{6,}$/.test(valore) ? base + encodeURI(valore) : '';
  }
  /* solo cifre e «+» per i collegamenti telefonici; il primo numero se ce n'è più d'uno */
  function telefono(t) {
    var primo = String(t || '').split(/[;,\/]/)[0].replace(/[^0-9+]/g, '');
    return primo.length >= 6 ? primo : '';
  }

  /* Orari nella sintassi di OpenStreetMap («Mo-Fr 08:30-17:00; Su,PH off») resi leggibili nella lingua dell'app. */
  var ORARI = {
    it: { Mo: 'lun', Tu: 'mar', We: 'mer', Th: 'gio', Fr: 'ven', Sa: 'sab', Su: 'dom', PH: 'festivi', SH: 'vacanze scolastiche', off: 'chiuso', closed: 'chiuso', open: 'aperto',
      Jan: 'gennaio', Feb: 'febbraio', Mar: 'marzo', Apr: 'aprile', May: 'maggio', Jun: 'giugno', Jul: 'luglio', Aug: 'agosto', Sep: 'settembre', Oct: 'ottobre', Nov: 'novembre', Dec: 'dicembre',
      easter: 'Pasqua', day: 'giorno', days: 'giorni', week: 'settimana', sunrise: 'alba', sunset: 'tramonto', '24/7': 'sempre aperto' },
    en: { Mo: 'Mon', Tu: 'Tue', We: 'Wed', Th: 'Thu', Fr: 'Fri', Sa: 'Sat', Su: 'Sun', PH: 'public holidays', SH: 'school holidays', off: 'closed', closed: 'closed', open: 'open',
      Jan: 'Jan', Feb: 'Feb', Mar: 'Mar', Apr: 'Apr', May: 'May', Jun: 'Jun', Jul: 'Jul', Aug: 'Aug', Sep: 'Sep', Oct: 'Oct', Nov: 'Nov', Dec: 'Dec',
      easter: 'Easter', day: 'day', days: 'days', week: 'week', sunrise: 'sunrise', sunset: 'sunset', '24/7': 'always open' },
    es: { Mo: 'lun', Tu: 'mar', We: 'mié', Th: 'jue', Fr: 'vie', Sa: 'sáb', Su: 'dom', PH: 'festivos', SH: 'vacaciones escolares', off: 'cerrado', closed: 'cerrado', open: 'abierto',
      Jan: 'enero', Feb: 'febrero', Mar: 'marzo', Apr: 'abril', May: 'mayo', Jun: 'junio', Jul: 'julio', Aug: 'agosto', Sep: 'septiembre', Oct: 'octubre', Nov: 'noviembre', Dec: 'diciembre',
      easter: 'Pascua', day: 'día', days: 'días', week: 'semana', sunrise: 'amanecer', sunset: 'atardecer', '24/7': 'siempre abierto' },
    fr: { Mo: 'lun', Tu: 'mar', We: 'mer', Th: 'jeu', Fr: 'ven', Sa: 'sam', Su: 'dim', PH: 'jours fériés', SH: 'vacances scolaires', off: 'fermé', closed: 'fermé', open: 'ouvert',
      Jan: 'janv', Feb: 'févr', Mar: 'mars', Apr: 'avr', May: 'mai', Jun: 'juin', Jul: 'juil', Aug: 'août', Sep: 'sept', Oct: 'oct', Nov: 'nov', Dec: 'déc',
      easter: 'Pâques', day: 'jour', days: 'jours', week: 'semaine', sunrise: 'lever du soleil', sunset: 'coucher du soleil', '24/7': 'toujours ouvert' },
    ca: { Mo: 'dl.', Tu: 'dt.', We: 'dc.', Th: 'dj.', Fr: 'dv.', Sa: 'ds.', Su: 'dg.', PH: 'festius', SH: 'vacances escolars', off: 'tancat', closed: 'tancat', open: 'obert',
      Jan: 'gener', Feb: 'febrer', Mar: 'març', Apr: 'abril', May: 'maig', Jun: 'juny', Jul: 'juliol', Aug: 'agost', Sep: 'setembre', Oct: 'octubre', Nov: 'novembre', Dec: 'desembre',
      easter: 'Pasqua', day: 'dia', days: 'dies', week: 'setmana', sunrise: 'sortida del sol', sunset: 'posta de sol', '24/7': 'sempre obert' }
  };
  function orariLeggibili(o, lingua) {
    if (typeof o !== 'string' || !o) return o;
    var t = ORARI[lingua] || ORARI.it;
    return o.replace(/24\/7|\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|SH|off|closed|open|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|easter|days?|week|sunrise|sunset)\b/g,
      function (m) { return t[m] || m; }).replace(/\s*;\s*/g, '; ').replace(/,(?=\S)/g, ', ');
  }

  function scegliLingua(testi, lingua) {
    if (!testi) return null;
    var ordine = [lingua, 'it', 'en', 'fr', 'es', 'ca', 'de', 'pt'];
    for (var i = 0; i < ordine.length; i++) if (testi[ordine[i]]) return { lingua: ordine[i], testo: testi[ordine[i]] };
    var k = Object.keys(testi);
    return k.length ? { lingua: k[0], testo: testi[k[0]] } : null;
  }

  /* Nomi propri protetti dal traduttore del browser (Metodo Atlanti, punto 3, come proteggiNomi delle Immersioni): cantine,
     vitigni, comuni e zone vanno in <span translate="no" class="notranslate">, così Chrome o Safari non li traducono
     («Ca' del Bosco» non diventa «House of the Wood»). nomeProtetto: un nome solo; proteggiNomi: un testo in cui ogni comparsa
     dei nomi dati, di almeno 3 lettere, resta com'è. Rendono HTML con ogni carattere già sostituito (come sicuro). */
  function nomeProtetto(n) { return '<span translate="no" class="notranslate">' + sicuro(n) + '</span>'; }
  function proteggiNomi(testo, nomi) {
    testo = String(testo == null ? '' : testo);
    var lista = (nomi || []).map(function (n) { return String(n == null ? '' : n).trim(); })
      .filter(function (n, i, a) { return n.length >= 3 && a.indexOf(n) === i; })
      .sort(function (x, y) { return y.length - x.length; });
    if (!lista.length || !testo) return sicuro(testo);
    var re = new RegExp('(' + lista.map(function (n) { return n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'g');
    return testo.split(re).map(function (pezzo, i) { return i % 2 ? nomeProtetto(pezzo) : sicuro(pezzo); }).join('');
  }

  return {
    nomeProtetto: nomeProtetto, proteggiNomi: proteggiNomi,
    CATEGORIE: CATEGORIE, EPOCHE: EPOCHE, TAPPE: TAPPE, PRODUTTORI: PRODUTTORI,
    categoria: categoria, epocaDi: epocaDi, migliaia: migliaia, formattaAnno: formattaAnno, numero: numero,
    semplifica: semplifica, filtra: filtra, sicuro: sicuro, indirizzoSicuro: indirizzoSicuro, distanzaKm: distanzaKm,
    ordina: ordina, conta: conta, piuAntichi: piuAntichi, apri: apri, fileScheda: fileScheda, scegliLingua: scegliLingua, orariLeggibili: orariLeggibili,
    collegamentiEsterni: collegamentiEsterni, paginaSociale: paginaSociale, telefono: telefono, posta: posta, descrizioneUtile: descrizioneUtile
  };
})();
if (typeof module !== 'undefined') module.exports = Vino;

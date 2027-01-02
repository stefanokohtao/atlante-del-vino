/* Atlante del Vino — «Il mio giro»: un percorso di visita con più cantine (22/12/2026).
   Le tappe restano solo su questo apparecchio (localStorage «vino-giro»), come il quaderno.
   Si ordinano a mano o col percorso più breve (vicino più vicino + scambi 2-opt, in linea d'aria),
   si vedono sulla mappa con i numeri, si aprono nel navigatore (Google Maps, a tratti di al massimo 10 punti)
   e si condividono con un collegamento #giro=1-2-3.
   Le funzioni di calcolo (distanza, ordina, tratti) non toccano la pagina: le prova prove/prova_giro.py. */
var Giro = (function () {
  'use strict';
  var MAX = 50, PER_TRATTO = 10;

  /* ---------------- calcoli puri ---------------- */
  function distanza(a, b) {   // km in linea d'aria
    var r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 12742 * Math.asin(Math.min(1, Math.sqrt(x)));
  }
  function lunghezza(punti, partenza) {
    var t = 0, prima = partenza || null;
    punti.forEach(function (p) { if (prima) t += distanza(prima, p); prima = p; });
    return t;
  }
  /* il percorso più breve che tocca tutte le tappe, senza tornare indietro: se c'è una partenza (la mia posizione)
     si parte da lì, altrimenti la prima tappa resta la prima */
  /* fino a 12 tappe il percorso più breve si trova esatto (programmazione dinamica di Held-Karp) */
  function esatto(punti, partenza) {
    var fissa = partenza || punti[0], resto = partenza ? punti.slice() : punti.slice(1), n = resto.length, tutti = 1 << n;
    var costo = new Float64Array(tutti * n).fill(Infinity), da = new Int8Array(tutti * n).fill(-1);
    for (var i = 0; i < n; i++) costo[(1 << i) * n + i] = distanza(fissa, resto[i]);
    for (var m = 1; m < tutti; m++) {
      for (var j = 0; j < n; j++) {
        var c = costo[m * n + j];
        if (!(m & (1 << j)) || c === Infinity) continue;
        for (var k = 0; k < n; k++) {
          if (m & (1 << k)) continue;
          var m2 = m | (1 << k), nuovo = c + distanza(resto[j], resto[k]);
          if (nuovo < costo[m2 * n + k]) { costo[m2 * n + k] = nuovo; da[m2 * n + k] = j; }
        }
      }
    }
    var fine = 0, tuttoM = tutti - 1;
    for (var f = 1; f < n; f++) if (costo[tuttoM * n + f] < costo[tuttoM * n + fine]) fine = f;
    var via = [], mm = tuttoM, q = fine;
    while (q !== -1) { via.unshift(resto[q]); var pr = da[mm * n + q]; mm &= ~(1 << q); q = pr; }
    return partenza ? via : [punti[0]].concat(via);
  }
  function ordina(punti, partenza) {
    if (punti.length < 3 && !partenza) return punti.slice();
    if (punti.length - (partenza ? 0 : 1) <= 12) return esatto(punti, partenza);
    var resto = punti.slice(), via = [], qui = partenza;
    if (!qui) { qui = resto.shift(); via.push(qui); }
    while (resto.length) {
      var mi = 0;
      for (var i = 1; i < resto.length; i++) if (distanza(qui, resto[i]) < distanza(qui, resto[mi])) mi = i;
      qui = resto.splice(mi, 1)[0];
      via.push(qui);
    }
    /* 2-opt: si rovescia un pezzo del percorso finché qualche rovescio lo accorcia */
    var fisso = partenza ? 0 : 1, meglio = true, giri = 0;
    while (meglio && giri++ < 200) {
      meglio = false;
      for (var a = fisso; a < via.length - 1; a++) {
        for (var b = a + 1; b < via.length; b++) {
          var prima = a === 0 ? partenza : via[a - 1], dopo = via[b + 1];
          var ora = (prima ? distanza(prima, via[a]) : 0) + (dopo ? distanza(via[b], dopo) : 0);
          var poi = (prima ? distanza(prima, via[b]) : 0) + (dopo ? distanza(via[a], dopo) : 0);
          if (poi < ora - 1e-9) {
            var pezzo = via.slice(a, b + 1).reverse();
            Array.prototype.splice.apply(via, [a, pezzo.length].concat(pezzo));
            meglio = true;
          }
        }
      }
    }
    return via;
  }
  /* i collegamenti per il navigatore: Google Maps accetta pochi punti in un solo indirizzo,
     quindi il giro si spezza in tratti di al massimo 10 punti (l'ultimo punto di un tratto è il primo del seguente).
     Con «da dove sono» il primo tratto non ha partenza: il navigatore parte dalla posizione del telefono. */
  function tratti(punti, daMe) {
    function c(p) { return (Math.round(p.lat * 1e5) / 1e5) + ',' + (Math.round(p.lon * 1e5) / 1e5); }
    var seq = (daMe ? [null] : []).concat(punti), out = [], inizio = 0;
    if (!punti.length) return out;
    if (seq.length === 1) seq.unshift(null);   // una sola tappa: il navigatore parte da dove si è
    while (inizio < seq.length - 1) {
      var fine = Math.min(inizio + PER_TRATTO - 1, seq.length - 1), pezzo = seq.slice(inizio, fine + 1);
      var u = 'https://www.google.com/maps/dir/?api=1&travelmode=driving';
      if (pezzo[0]) u += '&origin=' + c(pezzo[0]);
      u += '&destination=' + c(pezzo[pezzo.length - 1]);
      if (pezzo.length > 2) u += '&waypoints=' + pezzo.slice(1, -1).map(c).join('%7C');
      var base = seq[0] === null ? 0 : 1;   // numero della tappa: la posizione di partenza è la «tappa 0»
      out.push({ da: inizio + base, a: fine + base, url: u });
      inizio = fine;
    }
    return out;
  }
  function leggiCollegamento(hash) {
    var m = /[#&]giro=([\d-]+)/.exec(hash || '');
    if (!m) return null;
    var visti = {};
    return m[1].split('-').map(Number).filter(function (n) { if (!n || visti[n]) return false; visti[n] = 1; return true; }).slice(0, MAX);
  }

  var calcoli = { distanza: distanza, lunghezza: lunghezza, ordina: ordina, tratti: tratti, leggiCollegamento: leggiCollegamento, MAX: MAX };
  var A = typeof window !== 'undefined' && window.AtlanteVino && window.AtlanteVino.attrezzi;
  if (!A || typeof document === 'undefined' || !document.getElementById('giro-box')) return calcoli;

  /* ---------------- nella pagina ---------------- */
  var S = A.S, tr = A.tr;
  function $(id) { return document.getElementById(id); }
  var tappe = [], mia = null, orari = {}, stratoPronto = false;
  try { tappe = (JSON.parse(localStorage.getItem('vino-giro') || '[]') || []).filter(function (n) { return typeof n === 'number'; }).slice(0, MAX); } catch (e) { tappe = []; }
  function salva() { try { localStorage.setItem('vino-giro', JSON.stringify(tappe)); } catch (e) {} }
  function voce(id) { var v = A.perId()[id]; return v && typeof v.lat === 'number' && typeof v.lon === 'number' ? v : null; }
  function punti() { return tappe.map(voce).filter(Boolean); }
  function km(x) { return x < 10 ? (Math.round(x * 10) / 10).toLocaleString(A.lingua()) : Math.round(x).toLocaleString(A.lingua()); }
  function ora(min) { min = min % 1440; return Math.floor(min / 60) + ':' + ('0' + (min % 60)).slice(-2); }
  function oggi(id) {
    var o = orari[id];
    if (o === undefined || typeof Scoperte === 'undefined' || !Scoperte.settimana) return '';
    var sett = o && Scoperte.settimana(o);
    if (!sett) return o ? tr('orari: vedi la scheda') : tr('orari non noti');
    var g = sett[new Date().getDay()];
    if (g === null) return tr('orari: vedi la scheda');
    return g.length ? tr('oggi {orari}', { orari: g.map(function (f) { return ora(f[0]) + '–' + ora(f[1]); }).join(', ') }) : tr('oggi chiuso');
  }
  function caricaOrari() {
    tappe.forEach(function (id) {
      if (orari[id] !== undefined || !A.caricaScheda) return;
      var v = A.perId()[id];
      if (!v) return;
      orari[id] = null;
      A.caricaScheda(v).then(function (s) { schede[id] = s || {}; orari[id] = (s && s.orari) || ''; if (s && s.punto_comune) circa[id] = 1; disegna(); });
    });
  }
  var circa = {}, schede = {};

  function disegna() {
    var p = punti(), l = $('giro-tappe');
    $('giro-vuoto').hidden = tappe.length > 0;
    $('giro-comandi').hidden = tappe.length === 0;
    var prima = mia && $('giro-da-me').checked ? mia : null;
    l.innerHTML = tappe.map(function (id, i) {
      var v = A.perId()[id];
      if (!v) return '';
      var pv = voce(id), salto = pv && prima ? distanza(prima, pv) : null;
      if (pv) prima = pv;
      var info = [salto !== null ? '+' + km(salto) + ' km' : '', oggi(id), circa[id] ? tr('posizione approssimata') : ''].filter(Boolean);
      return '<li><span class="giro-n">' + (i + 1) + '</span><span class="giro-nome"><button type="button" class="link" data-giro-apri="' + id + '">' + S(A.N(v)) + '</button>' +
        (info.length ? '<small>' + S(info.join(' · ')) + '</small>' : '') + '</span>' +
        '<span class="giro-muovi"><button type="button" data-giro-su="' + i + '" aria-label="' + S(tr('Sposta prima')) + '"' + (i ? '' : ' disabled') + '>▲</button>' +
        '<button type="button" data-giro-giu="' + i + '" aria-label="' + S(tr('Sposta dopo')) + '"' + (i < tappe.length - 1 ? '' : ' disabled') + '>▼</button>' +
        '<button type="button" data-giro-togli="' + i + '" aria-label="' + S(tr('Togli dal giro')) + '">✕</button></span></li>';
    }).join('');
    var tot = lunghezza(p, mia && $('giro-da-me').checked ? mia : null);
    $('giro-somma').textContent = tappe.length ? tr('{n} tappe · circa {km} km in linea d\'aria: su strada saranno di più.', { n: tappe.length, km: km(tot) }) : '';
    var t = tratti(p, $('giro-da-me').checked);
    $('giro-link').innerHTML = t.map(function (x, i) {
      return '<a class="bottone-piccolo" href="' + S(x.url) + '" target="_blank" rel="noopener noreferrer">' +
        S(t.length > 1 ? tr('Navigatore: tratto {n} (tappe {da}–{a})', { n: i + 1, da: x.da || tr('qui'), a: x.a }) : tr('Apri il percorso nel navigatore')) + '</a>';
    }).join(' ');
    mappaGiro();
    document.querySelectorAll('[data-giro-id]').forEach(aggiornaBottone);
  }
  function mappaGiro() {
    A.quandoPronta(function () {
      var m = A.mappa(), p = punti();
      if (!stratoPronto) {
        if (!p.length) return;
        m.addSource('giro', { type: 'geojson', data: A.vuoto() });
        m.addLayer({ id: 'giro-linea', type: 'line', source: 'giro', filter: ['==', ['geometry-type'], 'LineString'],
          paint: { 'line-color': '#f3d98a', 'line-width': 3, 'line-dasharray': [2, 1.5], 'line-opacity': 0.95 } });
        m.addLayer({ id: 'giro-punti', type: 'circle', source: 'giro', filter: ['==', ['geometry-type'], 'Point'],
          paint: { 'circle-radius': 11, 'circle-color': '#6d1a36', 'circle-stroke-color': '#f3d98a', 'circle-stroke-width': 2.5 } });
        m.addLayer({ id: 'giro-numeri', type: 'symbol', source: 'giro', filter: ['==', ['geometry-type'], 'Point'],
          layout: { 'text-field': ['to-string', ['get', 'n']], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-allow-overlap': true, 'icon-allow-overlap': true },
          paint: { 'text-color': '#fff' } });
        m.on('click', 'giro-punti', function (e) { var gc = window.AtlanteVino.attrezzi.ganci; if (gc.inCaccia && gc.inCaccia()) return; if (e.features && e.features[0]) window.AtlanteVino.apriScheda(e.features[0].properties.id, true); });
        m.on('mouseenter', 'giro-punti', function () { m.getCanvas().style.cursor = 'pointer'; });
        m.on('mouseleave', 'giro-punti', function () { m.getCanvas().style.cursor = ''; });
        stratoPronto = true;
      }
      var f = p.map(function (v) { return { type: 'Feature', geometry: { type: 'Point', coordinates: [v.lon, v.lat] }, properties: { id: v.id, n: tappe.indexOf(v.id) + 1 } }; });
      if (p.length > 1) f.unshift({ type: 'Feature', geometry: { type: 'LineString', coordinates: p.map(function (v) { return [v.lon, v.lat]; }) }, properties: {} });
      m.getSource('giro').setData({ type: 'FeatureCollection', features: f });
    });
  }
  function inquadra() {
    var p = punti();
    if (!p.length) return;
    A.quandoPronta(function () {
      var xs = p.map(function (v) { return v.lon; }), ys = p.map(function (v) { return v.lat; });
      if (mia && $('giro-da-me').checked) { xs.push(mia.lon); ys.push(mia.lat); }
      A.mappa().fitBounds([[Math.min.apply(null, xs), Math.min.apply(null, ys)], [Math.max.apply(null, xs), Math.max.apply(null, ys)]], { padding: 80, duration: 1500, maxZoom: 11 });
    });
  }
  function stato(t) { $('giro-stato').textContent = t || ''; }
  function metti(id) {
    if (tappe.indexOf(id) !== -1) return true;
    if (tappe.length >= MAX) { stato(tr('Un giro può avere al massimo {n} tappe.', { n: MAX })); return false; }
    if (!voce(id)) return false;
    tappe.push(id);
    return true;
  }
  function cambia() { salva(); caricaOrari(); disegna(); }

  /* il bottone nella scheda della cantina */
  function aggiornaBottone(b) {
    var id = Number(b.getAttribute('data-giro-id')), i = tappe.indexOf(id);
    b.setAttribute('aria-pressed', String(i !== -1));
    b.textContent = i === -1 ? tr('➕ Aggiungi al giro') : tr('✓ Tappa {n} del giro', { n: i + 1 });
  }
  function riempi(corpo) {
    Array.prototype.forEach.call(corpo.querySelectorAll('.posto-giro:not([data-fatto])'), function (p) {
      p.setAttribute('data-fatto', '1');
      var id = Number(p.getAttribute('data-id'));
      if (!voce(id)) return;
      p.innerHTML = '<button type="button" class="bottone-piccolo" data-giro-id="' + id + '"></button>';
      aggiornaBottone(p.firstChild);
    });
  }
  var corpo = $('scheda-corpo');
  if (corpo) {
    new MutationObserver(function () { riempi(corpo); }).observe(corpo, { childList: true });
    corpo.addEventListener('click', function (e) {
      var b = e.target.closest('[data-giro-id]');
      if (!b) return;
      var id = Number(b.getAttribute('data-giro-id')), i = tappe.indexOf(id);
      if (i === -1) metti(id); else tappe.splice(i, 1);
      stato('');
      cambia();
    });
  }
  /* il riquadro nel pannello laterale */
  $('giro-tappe').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var i;
    if (b.hasAttribute('data-giro-apri')) { window.AtlanteVino.apriScheda(Number(b.getAttribute('data-giro-apri')), true); return; }
    if (b.hasAttribute('data-giro-su')) { i = Number(b.getAttribute('data-giro-su')); tappe.splice(i - 1, 0, tappe.splice(i, 1)[0]); }
    else if (b.hasAttribute('data-giro-giu')) { i = Number(b.getAttribute('data-giro-giu')); tappe.splice(i + 1, 0, tappe.splice(i, 1)[0]); }
    else if (b.hasAttribute('data-giro-togli')) tappe.splice(Number(b.getAttribute('data-giro-togli')), 1);
    else return;
    stato('');
    cambia();
  });
  $('giro-ordina').addEventListener('click', function () {
    var p = punti(), prima = lunghezza(p, mia && $('giro-da-me').checked ? mia : null);
    var nuovo = ordina(p, mia && $('giro-da-me').checked ? mia : null);
    var senza = tappe.filter(function (id) { return !voce(id); });
    var dopo = lunghezza(nuovo, mia && $('giro-da-me').checked ? mia : null);
    if (dopo < prima - 0.05) tappe = nuovo.map(function (v) { return v.id; }).concat(senza);   // se non accorcia, l'ordine resta il tuo
    stato(dopo < prima - 0.05 ? tr('Percorso riordinato: da {a} a {b} km in linea d\'aria.', { a: km(prima), b: km(dopo) }) : tr('L\'ordine era già il più breve che ho trovato.'));
    cambia();
    inquadra();
  });
  $('giro-mappa').addEventListener('click', inquadra);
  $('giro-da-visitare').addEventListener('click', function () {
    var q = A.quaderno(), n = 0;
    Object.keys(q).forEach(function (k) { if (/^\d+$/.test(k) && q[k] && q[k].v && tappe.indexOf(Number(k)) === -1 && metti(Number(k))) n++; });
    stato(n ? tr('Aggiunte {n} cantine segnate «★ Da visitare».', { n: n }) : tr('Nessuna cantina nuova segnata «★ Da visitare».'));
    cambia();
  });
  $('giro-da-me').addEventListener('change', function () {
    var c = this;
    if (!c.checked) { disegna(); return; }
    if (!navigator.geolocation) { stato(tr('Questo apparecchio non sa dire dove si trova.')); disegna(); return; }
    stato(tr('Cerco la tua posizione…'));
    navigator.geolocation.getCurrentPosition(function (p) {
      mia = { lat: p.coords.latitude, lon: p.coords.longitude };
      stato(tr('Il giro parte da dove sei: tocca «Ordina» per il percorso più breve da qui.'));
      disegna();
    }, function () { stato(tr('Non ho il permesso di leggere la posizione: il navigatore partirà comunque da dove sei.')); disegna(); }, { timeout: 12000 });
  });
  $('giro-condividi').addEventListener('click', function () {
    var u = location.href.split('#')[0].split('?')[0] + '#giro=' + tappe.join('-');
    if (navigator.share) navigator.share({ title: tr('Il mio giro delle cantine'), url: u }).catch(function () {});
    else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(function () { stato(tr('Collegamento copiato: chi lo apre vede le stesse tappe.')); }, function () { stato(u); });
    else stato(u);
  });
  /* GPX, calendario e stampa (Metodo Atlanti, punto 39): il giro resta il nostro, i file li fanno le funzioni pure di viaggio.js
     (pezzo comune, senza la sua finestra). Niente rete: i file nascono nel telefono. */
  function perViaggio() { return punti().map(function (v) { return { id: v.id, nome: A.N(v), lat: v.lat, lon: v.lon }; }); }
  function scarica(nome, testo, tipo) {
    var url = URL.createObjectURL(new Blob([testo], { type: tipo })), a = document.createElement('a');
    a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    stato(tr('File pronto: lo trovi tra i download.'));
  }
  if (typeof Viaggio !== 'undefined') {
    $('giro-data').value = Viaggio.prossimoSabato();
    $('giro-gpx').addEventListener('click', function () {
      if (!punti().length) return;
      scarica('giro-delle-cantine.gpx', Viaggio.gpx(perViaggio(), tr('Il mio giro delle cantine'), 'Atlante del Vino'), 'application/gpx+xml');
    });
    $('giro-ics').addEventListener('click', function () {
      if (!punti().length) return;
      scarica('giro-delle-cantine.ics', Viaggio.ics(perViaggio(), { data: $('giro-data').value, giorni: $('giro-giorni').value,
        titolo: tr('Il mio giro delle cantine'), giorno: tr('Giorno {n} di {tot}'), dominio: 'atlante-del-vino' }), 'text/calendar');
    });
  } else $('giro-file').hidden = true;
  /* stampa pulita: un foglio con le tappe, il resto della pagina nascosto (@media print in stile.css) */
  $('giro-stampa').addEventListener('click', function () {
    var vecchio = $('giro-foglio'); if (vecchio) vecchio.remove();
    var f = document.createElement('section'); f.id = 'giro-foglio';
    f.innerHTML = '<h1>' + S(tr('Il mio giro delle cantine')) + '</h1><p>' + S($('giro-somma').textContent) + '</p><ol>' + tappe.map(function (id) {
      var v = A.perId()[id]; if (!v) return '';
      var s = schede[id] || {};
      return '<li><strong>' + S(A.N(v)) + '</strong>' + [s.ind, s.tel, s.orari].filter(Boolean).map(function (x) { return '<br>' + S(x); }).join('') + '</li>';
    }).join('') + '</ol><p class="nota">' + S(tr('Gli orari sono quelli segnati su OpenStreetMap: conviene sempre telefonare prima. Le distanze sono in linea d\'aria.')) + '</p>';
    document.body.appendChild(f);
    document.documentElement.classList.add('stampa-giro');
    window.addEventListener('afterprint', function via() { document.documentElement.classList.remove('stampa-giro'); f.remove(); window.removeEventListener('afterprint', via); });
    window.print();
  });
  $('giro-svuota').addEventListener('click', function () {
    if (!confirm(tr('Togliere tutte le tappe dal giro?'))) return;
    tappe = [];
    stato('');
    cambia();
  });
  /* un giro ricevuto con un collegamento: si mostra e si chiede se prenderlo, senza cancellare il proprio */
  function dalCollegamento() {
    var l = leggiCollegamento(location.hash);
    if (!l) return;
    datiPronti.then(function () {
      var buoni = l.filter(voce);
      if (!buoni.length) return;
      A.apriPannello('<h2>' + S(tr('Un giro condiviso con te')) + '</h2><p class="intro">' + S(tr('{n} tappe:', { n: buoni.length })) + '</p><ol>' +
        buoni.map(function (id) { return '<li>' + S(A.N(A.perId()[id])) + '</li>'; }).join('') + '</ol><p class="riga-bottoni">' +
        '<button type="button" class="bottone-piccolo" data-giro-prendi="' + buoni.join('-') + '">' + S(tr(tappe.length ? 'Sostituisci il mio giro con questo' : 'Usa questo giro')) + '</button>' +
        (tappe.length ? ' <button type="button" class="bottone-piccolo" data-giro-unisci="' + buoni.join('-') + '">' + S(tr('Aggiungilo al mio giro')) + '</button>' : '') + '</p>');
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-giro-prendi], [data-giro-unisci]');
    if (!b) return;
    var l = (b.getAttribute('data-giro-prendi') || b.getAttribute('data-giro-unisci')).split('-').map(Number);
    if (b.hasAttribute('data-giro-prendi')) tappe = [];
    l.forEach(metti);
    cambia();
    inquadra();
    b.closest('p').innerHTML = '<span class="nota">' + S(tr('Fatto: il giro è nel pannello «Il mio giro».')) + '</span>';
    if (/[#&]giro=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  });
  window.addEventListener('hashchange', dalCollegamento);
  /* app.js chiama ganci.lingua() quando i dati sono pronti e a ogni cambio di lingua */
  var avviato = false, segnale, datiPronti = new Promise(function (r) { segnale = r; });
  var prima = A.ganci.lingua;
  A.ganci.lingua = function () {
    if (prima) prima.apply(this, arguments);
    if (!avviato) { avviato = true; segnale(); caricaOrari(); dalCollegamento(); }
    disegna();
  };
  calcoli.tappe = function () { return tappe.slice(); };
  return calcoli;
})();
if (typeof module !== 'undefined') module.exports = Giro;

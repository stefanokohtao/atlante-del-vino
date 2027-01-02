/* Atlante del Vino: le cose che altri atlanti del vino non hanno (22/12/2026).
   - Le zone del vino sulla mappa (DOP europee e AVA americane), con i vitigni ammessi dal disciplinare e le cantine dentro i confini;
   - il glossario: le parole tecniche delle schede diventano toccabili e si spiegano, in quattro lingue;
   - i miei appunti: una nota libera su ogni cantina e vitigno, salvata solo su questo apparecchio, da scaricare e ricaricare;
   - gli orari di oggi e «aperta adesso», letti dagli orari di OpenStreetMap;
   - quanto è affidabile una scheda, detto in poche righe;
   - il collegamento da condividere con l'anteprima (titolo e foto nei messaggi).
   Usa gli attrezzi che app.js presta (window.AtlanteVino.attrezzi). Le schede lasciano dei «posti» vuoti (class="posto-…"):
   questo file li riempie appena compaiono. */
var Scoperte = (function () {
  'use strict';
  var A = window.AtlanteVino && window.AtlanteVino.attrezzi;
  if (!A) return {};
  var S = A.S, tr = A.tr;
  function $(id) { return document.getElementById(id); }
  function prendi(f) { return fetch(f + '?v=' + A.VERSIONE).then(function (r) { if (!r.ok) throw new Error(f); return r.json(); }); }

  /* ---------------- le zone del vino ---------------- */
  var zone = null, perCantina = null, perVitigno = null, caricaZone = null, confiniPronti = false, stratoAcceso = false;
  function datiZone() {
    if (!caricaZone) caricaZone = prendi('dati/zone/zone.json').then(function (d) {
      zone = d.zone || [];
      zone.fonti = d.fonti || [];
      perCantina = {}; perVitigno = {};
      zone.forEach(function (z, i) {
        z.i = i;
        (z.cantine || []).forEach(function (c) { (perCantina[c] = perCantina[c] || []).push(i); });
        (z.vit || []).forEach(function (v) { (perVitigno[v] = perVitigno[v] || []).push(i); });
      });
      return zone;
    }).catch(function () { caricaZone = null; return null; });
    return caricaZone;
  }
  function area(z) { return z.bb ? (z.bb[2] - z.bb[0]) * (z.bb[3] - z.bb[1]) : 1e9; }
  function tipoZona(z) { return z.tipo === 'ava' ? 'AVA' : tr('DOP'); }
  var COLORE_DOP = '#9b2348', COLORE_AVA = '#b8923a';
  function accendiStrato(si, poi) {
    stratoAcceso = si;
    A.premuto('zone-vino', si);
    A.quandoPronta(function () {
      var m = A.mappa();
      if (!si) { if (m.getLayer('zone-riempi')) ['zone-riempi', 'zone-linea', 'zone-scelte', 'zone-nomi'].forEach(function (l) { m.setLayoutProperty(l, 'visibility', 'none'); }); return; }
      Promise.all([datiZone(), confiniPronti ? null : prendi('dati/zone/confini.json')]).then(function (r) {
        if (!r[0]) return;
        if (!confiniPronti && r[1]) {
          r[1].features.forEach(function (f) { var z = zone[f.properties.i]; f.properties.n = z ? z.nome : ''; f.properties.t = z ? z.tipo : 'dop'; });
          m.addSource('zone', { type: 'geojson', data: r[1] });
          var sotto = m.getLayer('densita') ? 'densita' : undefined;
          var colore = ['case', ['==', ['get', 't'], 'ava'], COLORE_AVA, COLORE_DOP];
          m.addLayer({ id: 'zone-riempi', type: 'fill', source: 'zone', paint: { 'fill-color': colore, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0.14, 7, 0.06, 10, 0.025] } }, sotto);
          m.addLayer({ id: 'zone-linea', type: 'line', source: 'zone', paint: { 'line-color': colore, 'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.5, 9, 1.6], 'line-opacity': 0.85 } }, sotto);
          m.addLayer({ id: 'zone-scelte', type: 'fill', source: 'zone', filter: ['in', ['get', 'i'], ['literal', []]], paint: { 'fill-color': '#f3d98a', 'fill-opacity': 0.42, 'fill-outline-color': '#fff' } }, sotto);
          m.addLayer({ id: 'zone-nomi', type: 'symbol', source: 'zone', minzoom: 7,
            layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-max-width': 8, 'text-optional': true },
            paint: { 'text-color': '#fff', 'text-halo-color': 'rgba(90,18,38,.85)', 'text-halo-width': 1.3 } }, sotto);
          m.on('click', 'zone-riempi', cliccaZona);
          m.on('mouseenter', 'zone-riempi', function () { m.getCanvas().style.cursor = 'pointer'; });
          m.on('mouseleave', 'zone-riempi', function () { m.getCanvas().style.cursor = ''; });
          confiniPronti = true;
        }
        ['zone-riempi', 'zone-linea', 'zone-scelte', 'zone-nomi'].forEach(function (l) { m.setLayoutProperty(l, 'visibility', stratoAcceso ? 'visible' : 'none'); });
        if (poi) poi();
      });
    });
  }
  var PUNTI = ['piccoli', 'noti', 'curati', 'vit-punti', 'vit-bolle', 'prod-vit', 'giro-punti'];
  function cliccaZona(e) {
    if (A.ganci && A.ganci.inCaccia && A.ganci.inCaccia()) return;
    var m = A.mappa();
    var sopra = m.queryRenderedFeatures(e.point, { layers: PUNTI.filter(function (l) { return m.getLayer(l); }) });
    if (sopra.length) return;   /* si è toccato un punto: apre la sua scheda */
    var qui = {};
    (e.features || []).forEach(function (f) { qui[f.properties.i] = 1; });
    var l = Object.keys(qui).map(Number).sort(function (a, b) { return area(zone[a]) - area(zone[b]); });
    if (l.length) apriZona(l[0], l.slice(1));
  }
  function evidenzia(lista) {
    A.quandoPronta(function () { var m = A.mappa(); if (m.getLayer('zone-scelte')) m.setFilter('zone-scelte', ['in', ['get', 'i'], ['literal', lista]]); });
  }
  function inquadra(lista) {
    var bb = null;
    lista.forEach(function (i) {
      var b = zone[i] && zone[i].bb; if (!b) return;
      bb = bb ? [Math.min(bb[0], b[0]), Math.min(bb[1], b[1]), Math.max(bb[2], b[2]), Math.max(bb[3], b[3])] : b.slice();
    });
    if (bb) A.quandoPronta(function () { A.mappa().fitBounds([[bb[0], bb[1]], [bb[2], bb[3]]], { padding: 60, duration: 1500, maxZoom: 11 }); });
  }
  function mostraZone(lista) {
    accendiStrato(true, function () { evidenzia(lista); inquadra(lista); });
  }
  function bottoneZona(i) { var z = zone[i]; return '<button type="button" class="chip-vit" data-zona="' + i + '">' + S(z.nome) + ' <small>' + S(tipoZona(z)) + '</small></button>'; }
  function apriZona(i, altre) {
    datiZone().then(function () {
      var z = zone[i]; if (!z) return;
      var vit = A.vitigni ? A.vitigni() : null, per = A.perId();
      var h = '<p class="etichetta"><i class="pallino" style="background:' + (z.tipo === 'ava' ? COLORE_AVA : COLORE_DOP) + '"></i>' + S(tr('Zona del vino')) + ' · ' + S(tipoZona(z)) + '</p>';
      h += '<h2>' + S(z.nome) + '</h2><p class="dove">' + A.bandiera(z.iso) + S(A.nomePaese(z.iso)) + (z.stati ? ' · ' + S(z.stati) : '') + '</p>';
      var d = '';
      d += A.riga('Che cos\'è', S(tr(z.tipo === 'ava' ? 'American Viticultural Area: zona viticola riconosciuta dal governo degli Stati Uniti' : 'Denominazione di origine protetta dell\'Unione europea (in Italia DOC e DOCG, in Francia AOC, in Spagna DO)')));
      d += A.riga(z.tipo === 'ava' ? 'Riconosciuta nel' : 'Nel registro europeo dal', z.anno ? S(z.anno) : '');
      if (z.resa) d += A.riga('Resa massima', S(tr('{n} ettolitri per ettaro', { n: String(z.resa).replace('.', ',') })));
      h += '<dl>' + d + '</dl>';
      if ((z.vit && z.vit.length) || (z.altri && z.altri.length)) {
        var bott = (z.vit || []).map(function (v) {
          var x = vit && vit.perId[v];
          return x ? '<button type="button" class="chip-vit" data-vit="' + v + '">' + S(vit.nomeV(x)) + '</button>' : '';
        }).filter(Boolean);
        h += '<h3>' + S(tr('Vitigni ammessi dal disciplinare')) + ' <small>(' + ((z.vit || []).length + (z.altri || []).length) + ')</small></h3><p class="parenti">' + bott.join(' ') +
          ((z.altri || []).length ? ' <small>' + S(z.altri.join(', ')) + '</small>' : '') + '</p>' +
          '<p class="nota">' + S(tr('Secondo il registro europeo al 4/11/2021: sono i vitigni che il disciplinare permette, non tutti quelli davvero coltivati. I nomi in piccolo non sono stati collegati con certezza a un vitigno dell\'Atlante.')) + '</p>';
      }
      var c = (z.cantine || []).map(function (id) { return per[id]; }).filter(Boolean).sort(function (a, b) { return (b.fama || 0) - (a.fama || 0) || a.nome.localeCompare(b.nome); });
      if (c.length) h += '<h3>' + S(tr('Produttori dell\'Atlante dentro la zona')) + ' <small>(' + c.length + ')</small></h3><p class="parenti">' +
        c.slice(0, 40).map(function (v) { return '<button type="button" class="chip-vit" data-id="' + v.id + '">' + S(A.N(v)) + '</button>'; }).join(' ') +
        (c.length > 40 ? ' <small>' + S(tr('e altri {n}', { n: c.length - 40 })) + '</small>' : '') + '</p>';
      if (altre && altre.length) h += '<h3>' + S(tr('In questo punto ci sono anche')) + '</h3><p class="parenti">' + altre.slice(0, 12).map(bottoneZona).join(' ') + '</p>';
      h += '<p><button type="button" class="bottone-piccolo" data-zona-vola="' + i + '">' + S(tr('Inquadra sulla mappa')) + '</button>' +
        (z.url ? '<a class="bottone-piccolo" href="' + S(z.url) + '" target="_blank" rel="noopener noreferrer">' + S(tr(z.tipo === 'ava' ? 'Il testo ufficiale dei confini' : 'La scheda nel registro europeo')) + '</a>' : '') + '</p>';
      h += '<p class="nota">' + S(tr('Confini semplificati per la mappa: vicino al bordo una cantina può risultare dentro o fuori per errore.')) + '</p>';
      h += A.fonti(zone.fonti);
      A.apriPannello(h);
      evidenzia([i]);
    });
  }
  /* il posto delle zone nelle schede: per una cantina, le denominazioni in cui cade; per un vitigno, quelle che lo ammettono */
  function riempiZone(p) {
    datiZone().then(function () {
      if (!zone || !p.isConnected) return;
      var h = '';
      if (p.getAttribute('data-prod')) {
        var l = (perCantina[p.getAttribute('data-prod')] || []).slice().sort(function (a, b) { return area(zone[a]) - area(zone[b]); });
        if (l.length) h = '<h3>' + S(tr('Zone del vino')) + '</h3><p class="parenti">' + l.map(bottoneZona).join(' ') + '</p><p class="nota">' +
          S(tr(p.getAttribute('data-circa') ? 'La posizione di questa cantina è approssimata: le zone vanno prese con prudenza.' : 'Le denominazioni dentro i cui confini cade la cantina: toccane una per i vitigni ammessi.')) + '</p>';
      } else if (p.getAttribute('data-vit')) {
        /* prima le denominazioni dove il vitigno conta di più (al massimo tre vitigni ammessi, come Barolo) e con cantine dell'Atlante dentro,
           poi tutte le altre; in ogni gruppo le più ricche di cantine */
        var lv = (perVitigno[p.getAttribute('data-vit')] || []).slice(), peso = function (i) {
          var z = zone[i], n = (z.vit || []).length + (z.altri || []).length, c = (z.cantine || []).length;
          return (n <= 3 && c ? 0 : 1);
        };
        lv.sort(function (a, b) { return peso(a) - peso(b) || (zone[b].cantine || []).length - (zone[a].cantine || []).length; });
        if (lv.length) h = '<h3>' + S(tr('Dove è ammesso dai disciplinari')) + ' <small>(' + lv.length + ')</small></h3><p class="parenti">' + lv.slice(0, 24).map(bottoneZona).join(' ') +
          (lv.length > 24 ? ' <small>' + S(tr('e altri {n}', { n: lv.length - 24 })) + '</small>' : '') + '</p><p><button type="button" class="bottone-piccolo" data-zone-vit="' + S(p.getAttribute('data-vit')) + '">' +
          S(tr('Mostrale tutte sulla mappa')) + '</button></p><p class="nota">' + S(tr('Denominazioni europee (registro UE al 4/11/2021) che permettono questo vitigno.')) + '</p>';
      }
      p.innerHTML = h;
    });
  }

  /* ---------------- le cantine di un vitigno sulla mappa ---------------- */
  var prodVitPronto = false;
  function mostraCantine(ids) {
    var per = A.perId();
    var f = ids.map(function (id) { return per[id]; }).filter(function (v) { return v && typeof v.lon === 'number'; }).map(function (v) {
      return { type: 'Feature', geometry: { type: 'Point', coordinates: [v.lon, v.lat] }, properties: { id: v.id, nome: A.N(v) } };
    });
    A.quandoPronta(function () {
      var m = A.mappa();
      if (!prodVitPronto) {
        m.addSource('prod-vit', { type: 'geojson', data: A.vuoto() });
        m.addLayer({ id: 'prod-vit', type: 'circle', source: 'prod-vit', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 4, 8, 7, 12, 9], 'circle-color': COLORE_DOP, 'circle-stroke-color': '#f3d98a', 'circle-stroke-width': 2 } });
        m.addLayer({ id: 'prod-vit-nomi', type: 'symbol', source: 'prod-vit', minzoom: 5,
          layout: { 'text-field': ['get', 'nome'], 'text-font': ['Noto Sans Bold'], 'text-size': 11.5, 'text-offset': [0, 1], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true },
          paint: { 'text-color': '#fff', 'text-halo-color': 'rgba(90,18,38,.9)', 'text-halo-width': 1.4 } });
        m.on('click', 'prod-vit', function (e) { var gc = window.AtlanteVino.attrezzi.ganci; if (gc.inCaccia && gc.inCaccia()) return; if (e.features && e.features[0]) window.AtlanteVino.apriScheda(e.features[0].properties.id, true); });
        m.on('mouseenter', 'prod-vit', function () { m.getCanvas().style.cursor = 'pointer'; });
        m.on('mouseleave', 'prod-vit', function () { m.getCanvas().style.cursor = ''; });
        prodVitPronto = true;
      }
      m.getSource('prod-vit').setData({ type: 'FeatureCollection', features: f });
      if (f.length) {
        var xs = f.map(function (x) { return x.geometry.coordinates[0]; }), ys = f.map(function (x) { return x.geometry.coordinates[1]; });
        m.fitBounds([[Math.min.apply(null, xs), Math.min.apply(null, ys)], [Math.max.apply(null, xs), Math.max.apply(null, ys)]], { padding: 70, duration: 1500, maxZoom: 9 });
      }
    });
  }
  function togliCantine() { if (prodVitPronto) A.quandoPronta(function () { A.mappa().getSource('prod-vit').setData(A.vuoto()); }); }

  /* ---------------- il glossario ---------------- */
  var glossario = null, caricaGlossario = null, cercatori = {};
  function datiGlossario() {
    if (!caricaGlossario) caricaGlossario = prendi('dati/glossario.json').then(function (d) { glossario = d.voci || []; return glossario; }).catch(function () { caricaGlossario = null; return null; });
    return caricaGlossario;
  }
  function escape(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function cercatore(l) {
    if (cercatori[l]) return cercatori[l];
    var forme = {}, tutte = [];
    glossario.forEach(function (g, i) { ((g.v && g.v[l]) || []).forEach(function (f) { f = String(f).toLowerCase(); if (f.length > 2 && !(f in forme)) { forme[f] = i; tutte.push(f); } }); });
    tutte.sort(function (a, b) { return b.length - a.length; });
    var re = tutte.length ? new RegExp('(^|[^0-9A-Za-zÀ-ÖØ-öø-ÿĀ-ž])(' + tutte.map(escape).join('|') + ')(?![0-9A-Za-zÀ-ÖØ-öø-ÿĀ-ž])', 'i') : null;
    return (cercatori[l] = { re: re, forme: forme });
  }
  var DOVE = 'p, li, dd, .racconto p';
  var NO = 'button, a, h2, h3, .fonti, .etichetta, .dove, .nota-nome, small, figcaption, textarea, .spiegazione, .avviso-lingua, .affidabilita';
  function segnaTermini(corpo) {
    if (!glossario || !glossario.length) return;
    var c = cercatore(A.lingua());
    if (!c.re) return;
    var visti = {};
    Array.prototype.forEach.call(corpo.querySelectorAll(DOVE), function (el) {
      if (el.closest(NO)) return;
      var nodi = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false), n;
      while ((n = w.nextNode())) if (!n.parentNode.closest(NO)) nodi.push(n);
      nodi.forEach(function (nodo) {
        var resto = nodo;
        for (var giri = 0; giri < 6 && resto; giri++) {
          var m = c.re.exec(resto.nodeValue);
          if (!m) break;
          var i = c.forme[m[2].toLowerCase()];
          var inizio = m.index + m[1].length, fine = inizio + m[2].length;
          if (visti[i]) {   /* ogni parola si segna una volta sola per scheda: si cerca più avanti */
            var dopo = resto.splitText(fine); resto = dopo; continue;
          }
          visti[i] = 1;
          var parola = resto.splitText(inizio);
          resto = parola.splitText(m[2].length);
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'termine'; b.setAttribute('data-termine', i);
          b.title = tr('Che cosa vuol dire?');
          b.textContent = parola.nodeValue;
          parola.parentNode.replaceChild(b, parola);
        }
      });
    });
  }
  function voceGlossario(g, l) {
    var w = g.w && (g.w[l] || g.w.en || g.w.it), wl = g.w && (g.w[l] ? l : g.w.en ? 'en' : 'it');
    return '<strong>' + S((g.t && g.t[l]) || g.t.it) + '</strong> ' + S((g.d && g.d[l]) || g.d.it) +
      (w ? ' ' + A.link('https://' + wl + '.wikipedia.org/wiki/' + encodeURIComponent(String(w).replace(/ /g, '_')), tr('Wikipedia')) : '');
  }
  function spiega(b) {
    var g = glossario && glossario[Number(b.getAttribute('data-termine'))];
    if (!g) return;
    var blocco = b.closest('p, li, dd') || b.parentNode;
    var gia = blocco.nextElementSibling;
    if (gia && gia.classList.contains('spiegazione') && gia.getAttribute('data-per') === b.getAttribute('data-termine')) { gia.remove(); b.setAttribute('aria-expanded', 'false'); return; }
    if (gia && gia.classList.contains('spiegazione')) gia.remove();
    var box = document.createElement(blocco.tagName === 'DD' ? 'dd' : blocco.tagName === 'LI' ? 'li' : 'div');
    box.className = 'spiegazione'; box.setAttribute('data-per', b.getAttribute('data-termine')); box.setAttribute('role', 'note');
    box.innerHTML = '<span class="libretto" aria-hidden="true">📖</span> ' + voceGlossario(g, A.lingua());
    blocco.parentNode.insertBefore(box, blocco.nextSibling);
    b.setAttribute('aria-expanded', 'true');
  }
  var CAT_GLOSSARIO = [['vigna', 'In vigna'], ['malattie', 'Malattie e insetti'], ['genetica', 'Vitigni e genetica'], ['cantina', 'In cantina'], ['stili', 'Stili di vino'], ['denominazioni', 'Denominazioni e regole'], ['assaggio', 'All\'assaggio']];
  function apriGlossario() {
    datiGlossario().then(function () {
      if (!glossario) return;
      var l = A.lingua();
      var h = '<div class="testata-pagina bacco"><img src="ornamenti/fregio-bacco.svg" alt=""></div><h2>' + S(tr('Le parole del vino')) + '</h2><p class="intro">' + S(tr('Il glossario dell\'Atlante: {n} parole, in quattro lingue. Nelle schede le parole del glossario sono sottolineate: toccale per la spiegazione.', { n: glossario.length })) + '</p>';
      CAT_GLOSSARIO.forEach(function (c) {
        var voci = glossario.filter(function (g) { return g.c === c[0]; }).sort(function (a, b) { return ((a.t[l] || a.t.it)).localeCompare(b.t[l] || b.t.it, l); });
        if (voci.length) h += '<h3>' + S(tr(c[1])) + '</h3><ul class="glossario">' + voci.map(function (g) { return '<li>' + voceGlossario(g, l) + '</li>'; }).join('') + '</ul>';
      });
      A.apriPannello(h);
    });
  }

  /* ---------------- i miei appunti ---------------- */
  function riempiNota(p) {
    var k = p.getAttribute('data-chiave'), q = A.quaderno(), testo = (q[k] && q[k].n) || '';
    p.innerHTML = '<details' + (testo ? ' open' : '') + '><summary>' + S(tr('📝 I miei appunti')) + (testo ? '' : ' <small>' + S(tr('(vuoto)')) + '</small>') + '</summary>' +
      '<textarea rows="3" maxlength="2000" aria-label="' + S(tr('I miei appunti')) + '" placeholder="' + S(tr('Che cosa ho bevuto, con chi, che cosa mi è piaciuto… Resta solo su questo apparecchio.')) + '"></textarea></details>';
    var t = p.querySelector('textarea');
    t.value = testo;
    t.addEventListener('input', function () {
      var q2 = A.quaderno();
      q2[k] = q2[k] || {};
      if (t.value.trim()) q2[k].n = t.value; else delete q2[k].n;
      A.salvaQuaderno();
    });
  }
  function caricaQuaderno(file) {
    var r = new FileReader();
    r.onload = function () {
      var stato = $('quaderno-stato');
      try {
        var d = JSON.parse(r.result), nuovo = d && d.quaderno, q = A.quaderno(), n = 0;
        if (!nuovo || typeof nuovo !== 'object') throw new Error('formato');
        Object.keys(nuovo).forEach(function (k) {
          if (!/^v?\d+$/.test(k) || !nuovo[k] || typeof nuovo[k] !== 'object') return;
          q[k] = q[k] || {};
          ['v', 's', 'a'].forEach(function (x) { if (nuovo[k][x] === true) q[k][x] = true; });
          if (typeof nuovo[k].n === 'string' && nuovo[k].n.trim()) q[k].n = nuovo[k].n.slice(0, 2000);
          n++;
        });
        A.salvaQuaderno();
        if (stato) stato.textContent = tr('Ripresi {n} appunti.', { n: n });
        if (A.ridisegnaMiei) A.ridisegnaMiei();
      } catch (e) { if (stato) stato.textContent = tr('Questo file non sembra un salvataggio dell\'Atlante.'); }
    };
    r.readAsText(file);
  }

  /* ---------------- gli orari di oggi ---------------- */
  var GIORNI = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  /* legge la forma più comune degli orari di OpenStreetMap («Mo-Fr 09:00-12:00,14:00-18:00; Sa 10:00-13:00; Su off»);
     se c'è qualcosa che non sa leggere con certezza (mesi, festivi, «su appuntamento»…) non dice niente */
  function settimana(orari) {
    var s = String(orari || '').trim();
    if (!s) return null;
    if (s === '24/7') return [0, 1, 2, 3, 4, 5, 6].map(function () { return [[0, 1440]]; });
    var sett = [null, null, null, null, null, null, null], visto = false;
    var regole = s.split(/\s*;\s*/);
    for (var r = 0; r < regole.length; r++) {
      var x = regole[r].trim();
      if (!x) continue;
      if (/^PH\s+off$/i.test(x)) continue;
      var m = /^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?)(?:\s*,\s*(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?)*)?\s*(off|closed|(?:\d{1,2}:\d\d-\d{1,2}:\d\d)(?:\s*,\s*\d{1,2}:\d\d-\d{1,2}:\d\d)*)$/.exec(x);
      if (!m) return null;
      var giorni = [];
      (m[1] || 'Mo-Su').split(/\s*,\s*/).forEach(function (pz) {
        var ab = pz.split('-'), a = GIORNI.indexOf(ab[0]), b = GIORNI.indexOf(ab[1] || ab[0]);
        for (var g = a, giri = 0; giri < 7; g = (g + 1) % 7, giri++) { giorni.push(g); if (g === b) break; }
      });
      var fasce = /^(off|closed)$/.test(m[2]) ? [] : m[2].split(/\s*,\s*/).map(function (f) {
        var p = f.split('-').map(function (o) { var hm = o.split(':'); return Number(hm[0]) * 60 + Number(hm[1]); });
        return [p[0], p[1] <= p[0] ? p[1] + 1440 : p[1]];
      });
      giorni.forEach(function (g) { sett[g] = fasce; });
      visto = true;
    }
    return visto ? sett : null;
  }
  function ora(min) { min = min % 1440; return Math.floor(min / 60) + ':' + ('0' + (min % 60)).slice(-2); }
  /* «oggi»: il giorno sull'apparecchio. «Adesso» si dice solo se l'apparecchio e la cantina hanno più o meno lo stesso fuso orario
     (stimato dalla longitudine): altrimenti l'ora di chi guarda non è quella della cantina */
  /* vero o falso solo se l'orario si capisce e la cantina sta più o meno nel fuso di chi guarda; altrimenti null (non si sa) */
  function apertaAdesso(orari, lon, quando) {
    var sett = settimana(orari);
    if (!sett) return null;
    var d = quando || new Date(), g = d.getDay(), oggi = sett[g];
    if (oggi === null || typeof lon !== 'number' || Math.abs(-d.getTimezoneOffset() / 60 - lon / 15) > 1.5) return null;
    var adesso = d.getHours() * 60 + d.getMinutes();
    return oggi.some(function (f) { return adesso >= f[0] && adesso < f[1]; }) ||
      (sett[(g + 6) % 7] || []).some(function (f) { return f[1] > 1440 && adesso < f[1] - 1440; });
  }
  function orarioOggi(orari, lon) {
    var sett = settimana(orari);
    if (!sett) return '';
    var d = new Date(), g = d.getDay(), oggi = sett[g];
    if (oggi === null) return '';
    var h = '<span class="oggi">' + S(tr('Oggi')) + ': ' + (oggi.length ? S(oggi.map(function (f) { return ora(f[0]) + '–' + ora(f[1]); }).join(', ')) : S(tr('chiuso'))) + '</span>';
    var fuso = -d.getTimezoneOffset() / 60;
    if (typeof lon === 'number' && Math.abs(fuso - lon / 15) <= 1.5) {
      var adesso = d.getHours() * 60 + d.getMinutes();
      var aperta = oggi.some(function (f) { return adesso >= f[0] && adesso < f[1]; }) ||
        (sett[(g + 6) % 7] || []).some(function (f) { return f[1] > 1440 && adesso < f[1] - 1440; });
      h += ' <span class="orario-ora ' + (aperta ? 'si' : 'no') + '">' + S(tr(aperta ? 'aperta adesso' : 'chiusa adesso')) + '</span>';
    }
    return h + ' <small>' + S(tr('secondo gli orari su OpenStreetMap: meglio confermare prima di andare')) + '</small>';
  }

  /* ---------------- quanto è affidabile ---------------- */
  function affidabilita(tipo, v, s) {
    var voci = [];   /* [segno, testo]: ✓ verificato, • da una fonte, ! attenzione */
    if (tipo === 'prod') {
      var c = s.cur, nf = ((c && c.fonti) || s.fonti || []).length;
      if (c) voci.push(['✓', tr('Scheda scritta per l\'Atlante su {n} fonti, citate in fondo', { n: nf })]);
      if (c && c.vs && c.vs.n) voci.push([c.vs.sc ? '•' : '✓', tr(c.vs.sc ? 'Dati storici confrontati solo con il sito della cantina' : 'Dati storici confrontati con fonti indipendenti: {ok} confermati su {n}', { ok: c.vs.ok || 0, n: c.vs.n })]);
      if (c && c.rev && c.rev.e === 'concordi') voci.push(['✓', tr('Le fonti nelle varie lingue concordano')]);
      if (!c) voci.push(['•', tr(s.osm && s.wd ? 'Dati di base da OpenStreetMap e Wikidata, non riletti a mano' : s.wd ? 'Dati di base da Wikidata, non riletti a mano' : 'Dati di base da OpenStreetMap, inseriti da volontari e non riletti a mano')]);
      if (s.punto_comune) voci.push(['!', tr('Posizione approssimata: il centro del comune')]);
      if (s.anno_discorde || (c && (c.incerto || c.a_memoria))) voci.push(['!', tr('Qualche dato è discusso fra le fonti: vedi le note')]);
    } else {
      if (s.vivc) voci.push(['✓', tr('Identità controllata sul catalogo internazionale dei vitigni (VIVC)')]);
      if ((v.fl & 1) && v.g && v.g.length) voci.push(['✓', tr('Genitori confermati dalle analisi del DNA')]);
      else if (v.fl & 1) voci.push(['•', tr('Studiato col DNA, ma i genitori non sono ancora certi')]);
      else if (v.g && v.g.length) voci.push(['•', tr('Genitori dichiarati, non confermati dal DNA nelle fonti lette')]);
      if (s.rev && s.rev.e === 'concordi') voci.push(['✓', tr('Le fonti nelle varie lingue concordano')]);
      var n = (s.fonti || []).length;
      if (!s.vivc && n < 2) voci.push(['•', tr(n ? 'Da una sola fonte' : 'Solo da Wikidata')]);
      if (s.incerto || s.g_altre || (v.fl & 2) || s.a_memoria) voci.push(['!', tr('Qualche dato è discusso fra le fonti: vedi le note')]);
    }
    /* quanto è completa la scheda (Metodo Atlanti, punto 42): la percentuale la calcola il pezzo comune affidabilita.js; qui si dice quali
       campi contano e quanto. Il testo scritto per l'Atlante pesa di più; si contano solo i dati che la scheda può mostrare */
    if (typeof Affidabilita !== 'undefined' && Affidabilita.completezza) {
      var p = tipo === 'prod'
        ? Affidabilita.completezza(Object.assign({ storia: s.cur, foto: s.foto, anno: v.anno || s.anno_wd || s.anno_osm }, s),
            [['storia', 3], ['sito', 1], ['ind', 1], ['tel', 1], ['orari', 1], ['foto', 1], ['anno', 1], ['wd', 1]])
        : Affidabilita.completezza(Object.assign({ genitori: v.g, anno: v.anno }, s),
            [['testo', 3], ['genitori', 2], ['luogo', 1], ['anno', 1], ['vivc', 1], ['foto', 1], ['sin', 1]]);
      if (p != null) voci.push([p >= 80 ? '✓' : '•', tr('Scheda completa al {p}%', { p: p })]);
    }
    if (!voci.length) return '';
    return '<details class="affidabilita"><summary>' + S(tr('Quanto è affidabile questa scheda')) + ' <span class="aff-segni">' + voci.map(function (x) { return '<b class="aff-' + (x[0] === '✓' ? 'si' : x[0] === '!' ? 'no' : 'forse') + '" aria-hidden="true">' + x[0] + '</b>'; }).join('') + '</span></summary><ul>' +
      voci.map(function (x) { return '<li class="aff-' + (x[0] === '✓' ? 'si' : x[0] === '!' ? 'no' : 'forse') + '"><b aria-hidden="true">' + x[0] + '</b> ' + S(x[1]) + '</li>'; }).join('') + '</ul></details>';
  }

  /* ---------------- il collegamento da condividere ---------------- */
  /* le schede più importanti hanno una piccola pagina propria (s/c/N.html, s/v/N.html) con titolo, testo e foto per l'anteprima
     nei messaggi: la pagina porta subito alla scheda nell'Atlante. Le altre usano il collegamento con #id=N. */
  function indirizzo(tipo, id, fama) {
    var base = location.href.split('#')[0].split('?')[0].replace(/index\.html$/, '');
    if (tipo === 'c' ? fama >= 1 : fama >= 2) return base + 's/' + tipo + '/' + id + '.html';
    return base + '#' + (tipo === 'c' ? 'id=' : 'vitigno=') + id;
  }

  /* ---------------- i posti nelle schede ---------------- */
  function riempi(corpo) {
    Array.prototype.forEach.call(corpo.querySelectorAll('.posto-zone:not([data-fatto])'), function (p) { p.setAttribute('data-fatto', '1'); riempiZone(p); });
    Array.prototype.forEach.call(corpo.querySelectorAll('.posto-nota:not([data-fatto])'), function (p) { p.setAttribute('data-fatto', '1'); riempiNota(p); });
    if (corpo.id === 'scheda-corpo' && !corpo.querySelector('.termine')) datiGlossario().then(function () { if (!corpo.querySelector('.termine')) segnaTermini(corpo); });
  }
  ['scheda-corpo', 'numeri-corpo'].forEach(function (id) {
    var corpo = $(id);
    if (!corpo) return;
    new MutationObserver(function () { riempi(corpo); }).observe(corpo, { childList: true });
    corpo.addEventListener('click', function (e) {
      var t = e.target.closest('[data-termine]');
      if (t) { e.preventDefault(); spiega(t); return; }
      var z = e.target.closest('[data-zona]');
      if (z) { e.stopPropagation(); var i = Number(z.getAttribute('data-zona')); apriZona(i); mostraZone([i]); return; }
      var zv = e.target.closest('[data-zona-vola]');
      if (zv) { e.stopPropagation(); mostraZone([Number(zv.getAttribute('data-zona-vola'))]); $('numeri').hidden = true; return; }
      var zt = e.target.closest('[data-zone-vit]');
      if (zt) { e.stopPropagation(); datiZone().then(function () { mostraZone(perVitigno[zt.getAttribute('data-zone-vit')] || []); }); return; }
      var pm = e.target.closest('[data-prod-mappa]');
      if (pm) { e.stopPropagation(); mostraCantine(String(pm.getAttribute('data-prod-mappa')).split(',').map(Number)); pm.setAttribute('aria-pressed', 'true'); return; }
    }, true);
  });
  var bz = $('zone-vino');
  if (bz) bz.addEventListener('click', function () { var si = bz.getAttribute('aria-pressed') !== 'true'; accendiStrato(si); if (!si) evidenzia([]); });
  var bg = $('apri-glossario');
  if (bg) bg.addEventListener('click', apriGlossario);
  /* i vecchi file del quaderno («atlante-del-vino-miei-appunti…», fino alla versione 105) si leggono ancora dal bottone dei ricordi */
  var br = $('ricordi');
  if (br) br.addEventListener('change', function (e) {
    var f = e.target && e.target.files && e.target.files[0];
    if (f && /^atlante-del-vino-miei-appunti/.test(f.name)) { e.stopPropagation(); caricaQuaderno(f); e.target.value = ''; }
  }, true);
  /* cambiando lingua il glossario si rilegge con le parole della lingua nuova */
  if (A.ganci) { var prima = A.ganci.dopoLingua; A.ganci.dopoLingua = function () { if (prima) prima(); }; }

  return { orarioOggi: orarioOggi, apertaAdesso: apertaAdesso, settimana: settimana, affidabilita: affidabilita, indirizzo: indirizzo, togliCantine: togliCantine, apriZona: apriZona, apriGlossario: apriGlossario };
})();

/* Atlante del Vino: il «mondo dei vitigni» (genetica, famiglie, barra del tempo). La logica che si prova da sola sta in genetica.js. */
(function () {
  'use strict';
  if (typeof AtlanteVino === 'undefined' || typeof Genetica === 'undefined') return;
  var A = AtlanteVino.attrezzi, G = Genetica, V = Vino, tr = A.tr, S = A.S;
  function $(id) { return document.getElementById(id); }

  var vit = [], rete = { perId: {}, figli: {}, tutti: [] }, punti = {}, perFile = 400, eventi = [], rev = null, numeri = {};
  var rarita = {}, paesiVit = {}, giochi = null;
  var schede = {}, aperto = null, filtrati = [], mostrati = 60, perNome = {}, stratiFatti = false, cartello = null;
  var f = { testo: '', colori: {}, tipi: {}, paese: '', finoA: 9999 };
  var VERDE = '#5b8c2a';

  /* ---------- dati ---------- */
  function prendi(file) { return fetch(file + '?v=' + A.VERSIONE).then(function (r) { if (!r.ok) throw new Error(file); return r.json(); }); }
  var pronti = Promise.all([prendi('dati/vitigni.json'), prendi('dati/genetica.json').catch(function () { return []; }),
    prendi('dati/revisori_vitigni.json').catch(function () { return null; })]).then(function (r) {
    vit = G.apri(r[0]); rete = G.prepara(vit); punti = r[0].punti || {}; perFile = r[0].per_file || 400; numeri = r[0].numeri || {};
    eventi = r[1] || []; rev = r[2]; rarita = r[0].rarita || {}; paesiVit = r[0].paesi || {};
    vit.forEach(function (v) {
      [v.nome].concat(String(v.alt || '').split(' | '), v.tr ? Object.keys(v.tr).map(function (l) { return v.tr[l]; }) : []).forEach(function (n) {
        var k = G.semplifica(n).trim();
        if (k && (!perNome[k] || (perNome[k].fama || 0) < (v.fama || 0))) perNome[k] = v;
      });
    });
    return true;
  }).catch(function () { return false; });

  function posto(v) {
    if (!v) return null;
    if (typeof v.lat === 'number' && typeof v.lon === 'number') return [v.lon, v.lat];
    return v.iso && punti[v.iso] ? punti[v.iso] : null;
  }
  /* nome da mostrare: nella lingua scelta, se il vitigno ha un nome suo in quella lingua (Pinot Grigio → Pinot Gris, Silvaner → Sylvaner);
     i nomi nelle altre lingue (campo «tr») entrano anche nella ricerca, in ogni lingua */
  function nomeV(v) {
    if (!v) return '';
    var l = typeof Lingue !== 'undefined' ? Lingue.attuale() : 'it';
    return (v.tr && v.tr[l]) || v.nome;
  }
  function trovaVitigno(nome) {
    var k = G.semplifica(nome).trim();
    return perNome[k] || perNome[k.replace(/\s+(nero|bianco|rosso|noir|blanc|rouge|tinto|blanco|gris|grigio)$/, '')] || null;
  }
  function caricaScheda(v) {
    var n = String(Math.floor(v.id / perFile));
    if (!schede[n]) schede[n] = prendi('dati/vitigni/' + n + '.json').catch(function () { return {}; });
    return schede[n].then(function (d) { return d[v.id] || {}; });
  }
  function annoDi(v) { return typeof v.anno === 'number' ? A.annoTesto({ anno: v.anno }) : ''; }
  function sotto(v) {
    return [A.nomePaese(v.iso), tr(G.colore(v).nome), annoDi(v)].filter(Boolean).join(' · ');
  }

  /* ---------- mappa ---------- */
  function strati() {
    if (stratiFatti) return;
    stratiFatti = true;
    var m = A.mappa();
    ['vit-linee', 'vit-bolle', 'vit-punti', 'vit-scelto'].forEach(function (n) { m.addSource(n, { type: 'geojson', data: A.vuoto() }); });
    m.addLayer({ id: 'vit-linee', type: 'line', source: 'vit-linee', layout: { 'line-cap': 'round' },
      paint: { 'line-color': '#f3d98a', 'line-width': 2.4, 'line-dasharray': [1.5, 1.5], 'line-opacity': 0.95 } });
    m.addLayer({ id: 'vit-bolle', type: 'circle', source: 'vit-bolle',
      paint: { 'circle-radius': ['interpolate', ['linear'], ['sqrt', ['get', 'n']], 1, 9, 6, 17, 30, 38], 'circle-color': VERDE, 'circle-opacity': 0.78,
        'circle-stroke-color': '#fff', 'circle-stroke-width': 1.4 } });
    m.addLayer({ id: 'vit-bolle-n', type: 'symbol', source: 'vit-bolle',
      layout: { 'text-field': ['to-string', ['get', 'n']], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-allow-overlap': true },
      paint: { 'text-color': '#fff', 'text-halo-color': 'rgba(20,40,10,.8)', 'text-halo-width': 1 } });
    m.addLayer({ id: 'vit-punti', type: 'circle', source: 'vit-punti',
      paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, ['case', ['>=', ['get', 'fama'], 3], 5, 3.2], 6, ['case', ['>=', ['get', 'fama'], 3], 9, 6], 10, 11],
        'circle-color': ['get', 'colore'], 'circle-stroke-color': ['case', ['>=', ['get', 'fama'], 3], '#f3d98a', '#fff'], 'circle-stroke-width': 1.4 } });
    m.addLayer({ id: 'vit-punti-nomi', type: 'symbol', source: 'vit-punti', minzoom: 4.5,
      layout: { 'text-field': ['get', 'nome'], 'text-font': ['Noto Sans Bold'], 'text-size': 11.5, 'text-offset': [0, 1], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true,
        'symbol-sort-key': ['-', 0, ['get', 'fama']] },
      paint: { 'text-color': '#fff', 'text-halo-color': 'rgba(20,40,10,.9)', 'text-halo-width': 1.4 } });
    m.addLayer({ id: 'vit-scelto', type: 'circle', source: 'vit-scelto',
      paint: { 'circle-radius': 16, 'circle-color': 'rgba(255,255,255,0)', 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } });
    A.nomiCaccia();   // strati appena aggiunti: se c'è una caccia in corso, i loro nomi si spengono subito
    cartello = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 12, maxWidth: '260px' });
    m.on('click', 'vit-punti', function (e) {
      if (giochi && giochi.inCaccia()) return;
      var id = e.features && e.features[0] && e.features[0].properties.id, v = filtrati.filter(function (x) { return x.id === id; })[0];
      if (!v) return;
      /* più vitigni nello stesso punto: l'elenco di tutti, non solo il primo (Metodo Atlanti, punto 8) */
      var qui = filtrati.filter(function (x) { return typeof x.lat === 'number' && Math.abs(x.lat - v.lat) < 0.0001 && Math.abs(x.lon - v.lon) < 0.0001; });
      if (qui.length > 1 && A.mostraPila) A.mostraPila([v.lon, v.lat], qui, nomeV, sotto, function (id) { apri(id); });
      else apri(v.id);
    });
    m.on('click', 'vit-bolle', function (e) {
      if (giochi && giochi.inCaccia()) return;
      if (!e.features || !e.features[0]) return;
      $('vit-paese').value = e.features[0].properties.iso;
      f.paese = e.features[0].properties.iso;
      aggiorna();
      $('app').classList.add('aperto');
      var el = $('vit-elenco'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    });
    ['vit-punti', 'vit-bolle'].forEach(function (s) {
      m.on('mouseenter', s, function (e) {
        m.getCanvas().style.cursor = 'pointer';
        var p = e.features[0].properties, box = document.createElement('div');
        box.className = 'cartolina';
        if (s === 'vit-punti') {
          var v = rete.perId[p.id]; if (!v) return;
          box.innerHTML = '<div class="cartolina-testo"><strong>' + S(nomeV(v)) + '</strong><span>' + S(sotto(v)) + '</span><em>' + S(tr(G.tipo(v).nome)) + '</em></div>';
        } else box.innerHTML = '<div class="cartolina-testo"><strong>' + S(A.nomePaese(p.iso)) + '</strong><span>' + S(tr('{n} vitigni di cui si sa solo il paese d\'origine', { n: p.n })) + '</span><em>' + S(tr('tocca per l\'elenco')) + '</em></div>';
        cartello.setLngLat(e.features[0].geometry.coordinates.slice()).setDOMContent(box).addTo(m);
      });
      m.on('mouseleave', s, function () { m.getCanvas().style.cursor = ''; cartello.remove(); });
    });
  }
  function disegnaMappa() {
    A.quandoPronta(function () {
      strati();
      var m = A.mappa(), acceso = A.mondo() === 'vit';
      var pt = [], bolle = {};
      if (acceso) filtrati.forEach(function (v) {
        if (typeof v.lat === 'number') pt.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [v.lon, v.lat] }, properties: { id: v.id, nome: nomeV(v), colore: G.colore(v).colore, fama: v.fama || 0 } });
        else if (v.iso && punti[v.iso]) bolle[v.iso] = (bolle[v.iso] || 0) + 1;
      });
      m.getSource('vit-punti').setData({ type: 'FeatureCollection', features: pt });
      m.getSource('vit-bolle').setData({ type: 'FeatureCollection', features: Object.keys(bolle).map(function (i) {
        return { type: 'Feature', geometry: { type: 'Point', coordinates: punti[i] }, properties: { iso: i, n: bolle[i] } };
      }) });
      if (!acceso) { m.getSource('vit-linee').setData(A.vuoto()); m.getSource('vit-scelto').setData(A.vuoto()); if (cartello) cartello.remove(); }
    });
  }
  function disegnaParentele(v, vola) {
    A.quandoPronta(function () {
      strati();
      var m = A.mappa(), qui = posto(v), linee = [], confini = [];
      if (qui) confini.push(qui);
      G.genitori(rete, v.id).forEach(function (g) {
        var pg = posto(rete.perId[g]);
        if (pg && qui && (pg[0] !== qui[0] || pg[1] !== qui[1])) { linee.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: [pg, qui] }, properties: {} }); confini.push(pg); }
      });
      m.getSource('vit-linee').setData({ type: 'FeatureCollection', features: linee });
      m.getSource('vit-scelto').setData(qui ? { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: qui }, properties: {} }] } : A.vuoto());
      if (!vola || !qui) return;
      if (confini.length > 1) {
        var b = new maplibregl.LngLatBounds();
        confini.forEach(function (c) { b.extend(c); });
        m.fitBounds(b, { padding: 90, maxZoom: 6.5, duration: 1500 });
      } else m.flyTo({ center: qui, zoom: Math.max(m.getZoom(), typeof v.lat === 'number' ? 6.5 : 4.2), duration: 1500 });
    });
  }

  /* ---------- filtri ed elenco ---------- */
  function attivi() {
    return { testo: f.testo, colori: f.colori, tipi: f.tipi, paese: f.paese, finoA: f.finoA, soloGenitori: $('vit-genitori').checked, soloSchede: $('vit-schede').checked };
  }
  function aggiorna() {
    filtrati = G.filtra(vit, attivi());
    if ($('vit-dna').checked) filtrati = filtrati.filter(function (v) { return v.g.length && (v.fl & 1); });
    if ($('vit-sorprese').checked) filtrati = filtrati.filter(function (v) { return v.fl & 2; });
    mostrati = 60;
    disegnaMappa();
    disegnaElenco();
    $('vit-azzera').hidden = !(f.testo || f.paese || f.finoA < 9999 || $('vit-genitori').checked || $('vit-schede').checked || $('vit-dna').checked || $('vit-sorprese').checked ||
      G.COLORI.some(function (c) { return f.colori[c.id] === false; }) || G.TIPI.some(function (t) { return f.tipi[t.id] === false; }));
  }
  function disegnaElenco() {
    var l = G.ordina(filtrati, rete, f.testo);
    $('vit-conta').textContent = V.migliaia(l.length);
    var h = l.slice(0, mostrati).map(function (v) {
      var nf = (rete.figli[v.id] || []).length;
      return '<li><button type="button" data-vit="' + v.id + '"><i style="background:' + G.colore(v).colore + '"></i><span><strong>' + S(nomeV(v)) + '</strong><small>' + S(sotto(v)) +
        (nf ? ' · ' + S(tr('{n} figli', { n: nf })) : '') + '</small></span></button></li>';
    }).join('');
    if (!l.length) h = '<li class="vuoto">' + S(tr('Nessun vitigno con questi filtri.')) + '</li>';
    else if (l.length > mostrati) h += '<li><button type="button" class="ancora" data-ancora="1">' + S(tr('Mostrane altri')) + '</button></li>';
    $('vit-elenco').innerHTML = h;
  }
  function disegnaChips() {
    var c = G.conta(vit);
    $('vit-colori').innerHTML = G.COLORI.map(function (k) {
      if (!c.perColore[k.id]) return '';
      return '<button type="button" class="chip' + (f.colori[k.id] === false ? '' : ' attivo') + '" data-colore="' + k.id + '" aria-pressed="' + (f.colori[k.id] !== false) + '"><i style="background:' + k.colore + '"></i>' +
        S(tr(k.nome)) + ' <small>' + V.migliaia(c.perColore[k.id]) + '</small></button>';
    }).join('');
    $('vit-tipi').innerHTML = G.TIPI.map(function (k) {
      if (!c.perTipo[k.id]) return '';
      return '<button type="button" class="chip' + (f.tipi[k.id] === false ? '' : ' attivo') + '" data-tipo="' + k.id + '" aria-pressed="' + (f.tipi[k.id] !== false) + '" title="' + S(tr(k.descr)) + '">' +
        S(tr(k.nome)) + ' <small>' + V.migliaia(c.perTipo[k.id]) + '</small></button>';
    }).join('');
    var sigle = Object.keys(c.perPaese).sort(function (a, b) { return A.nomePaese(a).localeCompare(A.nomePaese(b), A.lingua()); });
    $('vit-paese').innerHTML = '<option value="">' + S(tr('Tutti i paesi')) + '</option>' + sigle.map(function (i) {
      return '<option value="' + S(i) + '"' + (f.paese === i ? ' selected' : '') + '>' + S(A.nomePaese(i)) + ' (' + V.migliaia(c.perPaese[i]) + ')</option>';
    }).join('');
  }
  $('vit-colori').addEventListener('click', function (e) {
    var b = e.target.closest('[data-colore]'); if (!b) return;
    f.colori[b.getAttribute('data-colore')] = f.colori[b.getAttribute('data-colore')] === false;
    disegnaChips(); aggiorna();
  });
  $('vit-tipi').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tipo]'); if (!b) return;
    f.tipi[b.getAttribute('data-tipo')] = f.tipi[b.getAttribute('data-tipo')] === false;
    disegnaChips(); aggiorna();
  });
  ['vit-genitori', 'vit-dna', 'vit-sorprese', 'vit-schede'].forEach(function (id) { $(id).addEventListener('change', aggiorna); });
  $('vit-paese').addEventListener('change', function () {
    f.paese = $('vit-paese').value;
    aggiorna();
    if (f.paese && punti[f.paese]) A.quandoPronta(function () { A.mappa().flyTo({ center: punti[f.paese], zoom: Math.max(A.mappa().getZoom(), 4), duration: 1300 }); });
  });
  $('vit-azzera').addEventListener('click', function () {
    f = { testo: '', colori: {}, tipi: {}, paese: '', finoA: 9999 };
    $('cerca').value = ''; $('vit-barra').value = G.TAPPE.length - 1; $('vit-tempo-valore').textContent = tr('oggi'); $('vit-fatto').textContent = '';
    ['vit-genitori', 'vit-dna', 'vit-sorprese', 'vit-schede'].forEach(function (id) { $(id).checked = false; });
    disegnaChips(); aggiorna();
  });
  $('vit-elenco').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.getAttribute('data-ancora')) { mostrati += 120; disegnaElenco(); return; }
    apri(Number(b.getAttribute('data-vit')), true);
  });
  $('vit-caso').addEventListener('click', function () {
    var l = filtrati.filter(function (v) { return v.fama >= 3 || v.g.length; });
    if (!l.length) l = filtrati;
    if (l.length) apri(l[Math.floor(Math.random() * l.length)].id, true);
  });

  /* ---------- giochi e carte: pezzo comune del Metodo Atlanti (giochi.js), solo per adulti ----------
     Le carte sono i vitigni: sono la parte dell'Atlante che si colleziona (ogni vitigno ha nome, colore, paese, genitori).
     La rarità viene da dati veri, calcolata in costruisci_vitigni.py: più sinonimi, cantine e pagine di Wikipedia = più comune;
     i vitigni che le fonti dicono quasi estinti o salvati sono i più rari. Gioco tutto nostro: «Chi è il genitore di…?» con la genetica. */
  function indiziVitigno(v) {
    if (!v.col || v.col === 'n' || !v.iso || (v.fama || 0) < 3) return null;   // il mistero si fa solo con vitigni conosciuti, se no è impossibile
    var l = [tr(G.colore(v).nome) + '.', tr('Viene da: {paese}.', { paese: A.nomePaese(v.iso) })];
    var gen = (v.g || []).map(function (id) { return rete.perId[id]; }).filter(Boolean);
    if (gen.length === 2) l.push(tr('I suoi genitori sono {a} e {b}.', { a: nomeV(gen[0]), b: nomeV(gen[1]) }));
    else if (G.tipo && G.tipo(v)) l.push(tr('Tipo: {tipo}.', { tipo: tr(G.tipo(v).nome) }));
    return l.length >= 3 ? l : null;
  }
  function giocoGenitori(voci, fascia, rng, come) {
    var figli = voci.filter(function (v) { return (v.g || []).some(function (id) { return rete.perId[id]; }); });
    if (!figli.length) return null;
    var v = figli[Math.floor(rng() * figli.length)];
    var gen = v.g.map(function (id) { return rete.perId[id]; }).filter(Boolean);
    var giusto = gen[Math.floor(rng() * gen.length)];
    var famosi = Giochi.mescola(voci.filter(function (w) { return w.fama >= 3 && w !== v && v.g.indexOf(w.id) < 0 && (w.g || []).indexOf(v.id) < 0; }), rng).slice(0, 3);
    if (famosi.length < 3) return null;
    /* dopo la risposta: tutti e due i genitori, come li dà la scheda (da VIVC e dagli studi del DNA) */
    var spiega = gen.length === 2 ? tr('{nome} è nato da {a} e {b}.', { nome: nomeV(v), a: nomeV(gen[0]), b: nomeV(gen[1]) })
      : tr('Un genitore noto di {nome} è {a}.', { nome: nomeV(v), a: nomeV(gen[0]) });
    return { tipo: 'genitori', testo: 'Chi è un genitore di {nome}?', dati: { nome: nomeV(v) }, soggetto: String(v.id), spiega: spiega,
      scelte: Giochi.mescola([giusto].concat(famosi), rng).map(function (w) { return { testo: nomeV(w), bandiera: Giochi.emoji(w.iso), giusta: w === giusto }; }) };
  }
  /* Due giochi nostri, per adulti (Metodo Atlanti, punto 35; idee di DOTAZIONE.md).
     1. «Quale vitigno ammette questa zona?»: la risposta giusta è nell'elenco ufficiale dei vitigni ammessi (registro UE delle DOP,
        dati/zone/zone.json); le sbagliate sono vitigni noti che non compaiono in NESSUNA zona dello stesso paese, così un nome
        mancato dal nostro abbinamento non diventa una risposta «sbagliata» che invece è giusta. La carta in palio è il vitigno giusto.
     2. «Cantine storiche in fila»: quattro cantine con l'anno della prima notizia documentata (non sempre la fondazione),
        lontane almeno 25 anni l'una dall'altra, da mettere in ordine. Niente carta: le carte sono i vitigni. */
  var zoneGioco = null;
  function caricaZoneGioco() {
    if (zoneGioco || typeof fetch === 'undefined') return;
    zoneGioco = [];
    fetch('dati/zone/zone.json?v=' + A.VERSIONE).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var z = (d && d.zone || []).filter(function (x) { return x.tipo === 'dop' && (x.vit || []).length >= 2 && x.nome; });
      var perPaese = {};
      z.forEach(function (x) { (x.vit || []).forEach(function (id) { (perPaese[x.iso] = perPaese[x.iso] || {})[id] = 1; }); });
      zoneGioco = z; zoneGioco.perPaese = perPaese;
    }, function () { zoneGioco = null; });
  }
  function giocoZona(voci, fascia, rng) {
    if (!zoneGioco || !zoneGioco.length) return null;
    var noti = voci.filter(function (w) { return w.fama >= 3; });
    var giro = Giochi.mescola(zoneGioco.slice(), rng);   // tutte le zone in ordine mescolato: 12 tentativi a caso a volte non bastavano
    for (var prova = 0; prova < giro.length; prova++) {
      var z = giro[prova];
      var ammessi = (z.vit || []).map(function (id) { return rete.perId[id]; }).filter(function (w) { return w && w.fama >= 2; });
      if (!ammessi.length) continue;
      var giusto = ammessi[Math.floor(rng() * ammessi.length)], nelPaese = zoneGioco.perPaese[z.iso] || {};
      var altri = Giochi.mescola(noti.filter(function (w) { return !nelPaese[w.id] && w !== giusto; }), rng).slice(0, 3);
      if (altri.length < 3) continue;
      return { tipo: 'zona', testo: 'Quale di questi vitigni è ammesso nella zona {zona} ({paese})?', dati: { zona: z.nome, paese: A.nomePaese(z.iso) },
        soggetto: String(giusto.id), spiega: tr('Il disciplinare di {zona} ammette {n} vitigni: {nome} è uno di questi (registro UE delle DOP).', { zona: z.nome, n: (z.vit || []).length, nome: nomeV(giusto) }),
        scelte: Giochi.mescola([giusto].concat(altri), rng).map(function (w) { return { testo: nomeV(w), bandiera: Giochi.emoji(w.iso), giusta: w === giusto }; }) };
    }
    return null;
  }
  function giocoCantineInFila(voci, fascia, rng) {
    var storiche = Object.keys(A.perId()).map(function (k) { return A.perId()[k]; }).filter(function (c) {
      return (c.cat === 'fam' || c.cat === 'mon') && typeof c.anno === 'number' && c.anno > 0 && c.anno <= new Date().getFullYear() && c.fama >= 3;
    });
    if (storiche.length < 8) return null;
    for (var prova = 0; prova < 12; prova++) {
      var scelte = [];
      Giochi.mescola(storiche, rng).some(function (c) {
        if (scelte.every(function (x) { return Math.abs(x.anno - c.anno) >= 25; })) scelte.push(c);
        return scelte.length === 4;
      });
      if (scelte.length < 4) continue;
      var fila = scelte.slice().sort(function (a, b) { return a.anno - b.anno; });
      return { tipo: 'cantine', ordina: true, testo: 'Metti in fila queste cantine, dalla prima che compare nei documenti:', dati: {}, soggetto: null,
        spiega: tr('Gli anni sono quelli della prima notizia documentata, non sempre della fondazione.'),
        scelte: scelte.map(function (c) { return { testo: A.N(c), bandiera: Giochi.emoji(c.iso), posto: fila.indexOf(c), dopo: String(c.anno) }; }) };
    }
    return null;
  }
  if (typeof Giochi !== 'undefined') {
    giochi = Giochi.collega({
      bottone: $('vit-giochi'), tr: function (s) { return tr(s); }, lingua: function () { return Lingue.attuale(); }, prefisso: 'vino', suoni: 'cristallo',
      voci: function () { return vit; },
      come: { gruppo: function (v) { return v.col || ''; },
        paesi: function (v) { return paesiVit[v.id] || (v.iso ? [v.iso] : []); },   // tutti i paesi dove è di casa: nessuno esce come risposta sbagliata   // nel mistero le risposte sbagliate hanno lo stesso colore d'uva
        nome: nomeV, sigla: function (v) { return v.iso || ''; }, anno: function (v) { return v.anno; }, indizi: indiziVitigno,
        luogo: function (v) { return v.iso ? A.nomePaese(v.iso) : ''; } },
      rarita: function (v) { return rarita[v.id]; },
      mappa: A.mappa, apri: function (id) { A.impostaMondo('vit'); apri(Number(id), true); },
      soloAdulti: true,
      extra: { genitori: giocoGenitori, zona: giocoZona, cantine: giocoCantineInFila },
      titoli: { genitori: 'Chi è il genitore di…?', zona: 'Quale vitigno ammette questa zona?', cantine: 'Cantine storiche in fila' },
      /* durante la caccia i nomi sul globo (stati, luoghi, cantine, vitigni) svelerebbero la risposta: app.js li spegne e poi li rimette */
      evento: function (tipo) { if (tipo === 'menu') caricaZoneGioco(); if (tipo === 'caccia-inizio' || tipo === 'caccia-fine') A.nomiCaccia(tipo === 'caccia-inizio'); },
      /* frasi adatte ai vitigni: il luogo è quello di nascita, l'anno è la prima notizia (non sempre la nascita); niente insegnanti, è per adulti */
      testi: { 'In che paese si trova {nome}?': 'Da che paese viene {nome}?', 'Quale di questi è più a nord?': 'Quale di questi vitigni è nato più a nord?',
        'Quale di questi è il più antico?': 'Quale di questi vitigni compare prima nella storia?', 'Trova sulla mappa: {nome}': 'Trova sulla mappa dove è nato: {nome}',
        'Domande scritte con l\'aiuto dell\'IA, non ancora rilette da un insegnante.': 'Domande scritte con l\'aiuto dell\'IA, non ancora rilette da un esperto.' }
    });
    A.ganci.inCaccia = function () { return giochi.inCaccia(); };
    /* «Sfida del giorno» (29/12/2026): il mistero del giorno dei giochi messo in vista nel pannello, con i giorni di fila.
       Il gioco è quello del pezzo comune (scrive «vino-mistero» quando è fatto); qui si contano solo i giorni, in «vino-sfida». */
    var bSfida = $('apri-sfida');
    var leggiSfida = function () { try { return JSON.parse(localStorage.getItem('vino-sfida') || '{}') || {}; } catch (e) { return {}; } };
    var statoSfida = function () {
      if (!bSfida) return;
      var oggi = Giochi.numeroDelGiorno(), fatta = false, st = leggiSfida();
      try { fatta = localStorage.getItem('vino-mistero') === String(oggi); } catch (e) {}
      if (fatta && st.ultimo !== oggi) {
        st = { ultimo: oggi, fila: st.ultimo === oggi - 1 ? (Number(st.fila) || 0) + 1 : 1 };
        try { localStorage.setItem('vino-sfida', JSON.stringify(st)); } catch (e) {}
      }
      var fila = st.ultimo === oggi || st.ultimo === oggi - 1 ? Number(st.fila) || 0 : 0;
      var giorni = fila === 1 ? tr('1 giorno di fila') : fila > 1 ? tr('{n} giorni di fila', { n: fila }) : '';
      $('sfida-stato').textContent = fatta ? '✓ ' + tr('fatta oggi') + (giorni ? ' · ' + giorni : '') : (giorni || tr('tre indizi, una risposta'));
      bSfida.classList.toggle('fatta', fatta);
    };
    if (bSfida) {
      bSfida.addEventListener('click', function () {
        A.impostaMondo('vit'); giochi.apri();
        setTimeout(function () { var g = document.querySelector('.giochi-giorno:not([disabled])'); if (g) g.click(); }, 60);
      });
      pronti.then(function () { bSfida.hidden = false; statoSfida(); setInterval(statoSfida, 4000); });
      var primaLingua = A.ganci.dopoLingua; A.ganci.dopoLingua = function () { if (primaLingua) primaLingua(); statoSfida(); };
    }
    pronti.then(function () { if (Giochi.leggiSfida(location.hash)) { A.impostaMondo('vit'); giochi.sfidaPronta(); } });
  }

  /* ---------- barra del tempo ---------- */
  var orologio = null;
  function impostaTempo(i) {
    $('vit-barra').value = i;
    f.finoA = G.TAPPE[i];
    $('vit-tempo-valore').textContent = f.finoA >= 9999 ? tr('oggi') : A.annoTesto({ anno: f.finoA });
    var ev = f.finoA < 9999 ? G.eventoDelPeriodo(eventi, i > 0 ? G.TAPPE[i - 1] : -Infinity, f.finoA) : null;
    $('vit-fatto').textContent = ev ? (ev.anno_testo || A.annoTesto({ anno: ev.anno })) + ': ' + A.D(ev.titolo) : '';
    aggiorna();
  }
  $('vit-barra').addEventListener('input', function () { impostaTempo(Number($('vit-barra').value)); });
  $('vit-via').addEventListener('click', function () {
    if (orologio) { clearInterval(orologio); orologio = null; A.premuto('vit-via', 0); $('vit-via').textContent = tr('▶ Fai scorrere i secoli'); return; }
    A.premuto('vit-via', 1); $('vit-via').textContent = tr('❚❚ Ferma');
    if (Number($('vit-barra').value) >= G.TAPPE.length - 1) impostaTempo(0);
    orologio = setInterval(function () {
      var i = Number($('vit-barra').value) + 1;
      impostaTempo(i);
      if (i >= G.TAPPE.length - 1) $('vit-via').click();
    }, 1600);
  });

  /* ---------- scheda del vitigno ---------- */
  function bottone(id, classe) {
    var v = rete.perId[id];
    if (!v) return '';
    return '<button type="button" class="' + (classe || 'vai') + '" data-vit="' + v.id + '">' + S(nomeV(v)) + '</button>';
  }
  function casella(id, ruolo) {
    var v = id == null ? null : rete.perId[id];
    if (!v) return '<div class="alb-casella ignoto"><small>' + S(tr(ruolo)) + '</small><span>' + S(tr('non si sa')) + '</span></div>';
    return '<button type="button" class="alb-casella" data-vit="' + v.id + '"><small>' + S(tr(ruolo)) + '</small><i style="background:' + G.colore(v).colore + '"></i><span>' + S(nomeV(v)) + '</span></button>';
  }
  /* l'albero di famiglia disegnato: i figli (i più noti), il vitigno, i genitori e i nonni; ogni casella si tocca */
  function disegnaAlbero(v) {
    var a = G.albero(rete, v.id);
    var haGenitori = !(a.genitori[0] == null && a.genitori[1] == null);
    var figli = G.figliDi(rete, v.id).map(function (i) { return rete.perId[i]; }).filter(Boolean)
      .sort(function (x, y) { return (y.fama || 0) - (x.fama || 0) || x.nome.localeCompare(y.nome); });
    if (!haGenitori && !figli.length) return '';
    var haNonni = haGenitori && a.nonni.some(function (x) { return x != null; });
    var colonne = (figli.length ? 1 : 0) + 1 + (haGenitori ? 1 : 0) + (haNonni ? 1 : 0);
    var h = '<div class="albero" style="grid-template-columns:repeat(' + colonne + ',minmax(0,1fr))">';
    if (figli.length) h += '<div class="alb-col figli">' + figli.slice(0, 5).map(function (x) { return casella(x.id, 'figlio'); }).join('') +
      (figli.length > 5 ? '<div class="alb-casella vuota"><small>' + S(tr('e altri {n}', { n: figli.length - 5 })) + '</small></div>' : '') + '</div>';
    h += '<div class="alb-col"><div class="alb-casella io"><small>' + S(tr('il vitigno')) + '</small><i style="background:' + G.colore(v).colore + '"></i><span>' + S(nomeV(v)) + '</span></div></div>';
    if (haGenitori) h += '<div class="alb-col">' + casella(a.genitori[0], 'genitore') + casella(a.genitori[1], 'genitore') + '</div>';
    if (haNonni) h += '<div class="alb-col">' + a.nonni.map(function (n, i) { return (a.genitori[i < 2 ? 0 : 1] == null) ? '<div class="alb-casella vuota"></div>' : casella(n, 'nonno'); }).join('') + '</div>';
    return h + '</div>';
  }
  function nomiCatalogo(t) {
    return String(t || '').toLowerCase().replace(/(^|[\s(\-])([a-zà-ÿ])/g, function (m, a, b) { return a + b.toUpperCase(); }).replace(/ X /g, ' × ');
  }
  function elencoVitigni(ids, quanti) {
    var l = ids.map(function (i) { return rete.perId[i]; }).filter(Boolean).sort(function (a, b) { return (b.fama || 0) - (a.fama || 0) || a.nome.localeCompare(b.nome); });
    return l.slice(0, quanti).map(function (x) { return bottone(x.id, 'chip-vit'); }).join(' ') + (l.length > quanti ? ' <small>' + S(tr('e altri {n}', { n: l.length - quanti })) + '</small>' : '');
  }
  /* il profilo uniforme: ogni dato è stato estratto dai testi della scheda e riletto da un revisore (strumenti/ricerca/profili_vitigni.json) */
  var PROFILO = [['mat', 'Maturazione', { precoce: 'precoce', media: 'media', tardiva: 'tardiva' }], ['acid', 'Acidità', { bassa: 'bassa', media: 'media', alta: 'alta' }],
    ['corpo', 'Corpo dei vini', { leggero: 'leggero', medio: 'medio', pieno: 'pieno' }], ['tann', 'Tannini', { bassi: 'bassi', medi: 'medi', alti: 'alti' }],
    ['alcol', 'Alcol', { basso: 'basso', medio: 'medio', alto: 'alto' }], ['resa', 'Produttività', { bassa: 'bassa', media: 'media', alta: 'alta' }]];
  var LIVELLO = { precoce: 1, media: 2, tardiva: 3, bassa: 1, alta: 3, leggero: 1, medio: 2, pieno: 3, bassi: 1, medi: 2, alti: 3, basso: 1, alto: 3 };
  var AROMI = { frutti_rossi: 'frutti rossi', frutti_neri: 'frutti neri', ciliegia: 'ciliegia', fragola: 'fragola', lampone: 'lampone', ribes_nero: 'ribes nero', mora: 'mora',
    prugna: 'prugna', agrumi: 'agrumi', limone: 'limone', pompelmo: 'pompelmo', mela: 'mela', pera: 'pera', pesca: 'pesca', albicocca: 'albicocca', frutta_tropicale: 'frutta tropicale',
    litchi: 'litchi', melone: 'melone', frutta_secca: 'frutta secca', mandorla: 'mandorla', nocciola: 'nocciola', floreale: 'fiori', rosa: 'rosa', violetta: 'violetta',
    fiori_bianchi: 'fiori bianchi', erbaceo: 'erba', peperone: 'peperone', erbe_aromatiche: 'erbe aromatiche', pepe: 'pepe', spezie: 'spezie', liquirizia: 'liquirizia', miele: 'miele',
    moscato: 'moscato', foxy: 'foxy (uva fragola)', minerale: 'minerale', affumicato: 'affumicato', terroso: 'terra', cuoio: 'cuoio', tabacco: 'tabacco', cioccolato: 'cioccolato',
    'caffè': 'caffè', vaniglia: 'vaniglia', petrolio: 'idrocarburi', burro: 'burro' };
  var VINI = { rosso: 'vini rossi', bianco: 'vini bianchi', rosato: 'rosati', spumante: 'spumanti', dolce: 'vini dolci', passito: 'passiti', liquoroso: 'vini liquorosi',
    uva_da_tavola: 'uva da tavola', succo: 'succo d\'uva', distillato: 'distillati', taglio: 'soprattutto in taglio con altre uve', varietale: 'spesso in purezza' };
  var RES = { res_oidio: 'resiste all\'oidio', sens_oidio: 'teme l\'oidio', res_peronospora: 'resiste alla peronospora', sens_peronospora: 'teme la peronospora',
    res_botrite: 'resiste alla botrite', sens_botrite: 'teme la botrite', res_freddo: 'resiste al freddo', sens_freddo: 'teme il freddo', res_siccita: 'resiste alla siccità', res_fillossera: 'resiste alla fillossera' };
  function misura(x) { var n = LIVELLO[x] || 0; return '<span class="misura" aria-hidden="true">' + [1, 2, 3].map(function (i) { return '<i' + (i <= n ? ' class="pieno"' : '') + '></i>'; }).join('') + '</span>'; }
  function profilo(v, s) {
    var pf = s.pf || {}, d = '';
    d += A.riga('Colore dell\'uva', v.col ? '<i class="pallino" style="background:' + G.colore(v).colore + '"></i> ' + S(tr(G.colore(v).nome)) : '');
    PROFILO.forEach(function (x) { if (pf[x[0]] && x[2][pf[x[0]]]) d += A.riga(x[1], misura(pf[x[0]]) + ' ' + S(tr(x[2][pf[x[0]]]))); });
    if (pf.aromi && pf.aromi.length) d += A.riga('Profumi tipici', pf.aromi.filter(function (a) { return AROMI[a]; }).map(function (a) { return '<span class="aroma">' + S(tr(AROMI[a])) + '</span>'; }).join(' '));
    if (pf.vini && pf.vini.length) d += A.riga('Che cosa se ne fa', S(pf.vini.filter(function (a) { return VINI[a]; }).map(function (a) { return tr(VINI[a]); }).join(', ')));
    if (pf.res && pf.res.length) d += A.riga('In vigna', S(pf.res.filter(function (a) { return RES[a]; }).map(function (a) { return tr(RES[a]); }).join(', ')));
    d += A.riga('Dove si coltiva di più', S((s.paesi || []).join(', ')));
    return '<section class="profilo"><h3>' + S(tr('Il profilo')) + '</h3><dl>' + d + '</dl>' +
      (s.pf ? '<p class="nota">' + S(tr('Ogni voce del profilo è presa dai testi di questa scheda e ricontrollata da un revisore; dove le fonti non dicono niente, la voce manca.')) + '</p>'
        : '<p class="nota">' + S(tr('Le fonti lette non descrivono ancora i vini di questo vitigno.')) + '</p>') + '</section>';
  }
  var COSA_ANNO = { incrocio: 'Anno dell\'incrocio', selezione: 'Anno della selezione', registrazione: 'Anno della registrazione', citazione: 'Prima citazione scritta' };
  var FONTE_G = { vivc: 'catalogo VIVC', atlante: 'scheda dell\'Atlante', wikidata: 'Wikidata' };

  function apri(id, vola) {
    var v = rete.perId[id];
    if (!v) { pronti.then(function () { if (rete.perId[id]) apri(id, vola); }); return; }
    if (A.mondo() !== 'vit') A.impostaMondo('vit');
    A.chiudiProduttore();
    if (typeof Scoperte !== 'undefined' && Scoperte.togliCantine && (!aperto || aperto.id !== id)) Scoperte.togliCantine();
    aperto = v; if (A.segnaIndirizzo) A.segnaIndirizzo('vitigno=' + id);
    $('numeri').hidden = true; $('scheda').hidden = false; $('app').classList.remove('aperto');
    $('scheda-corpo').innerHTML = '<p class="etichetta">' + S(tr('Carico…')) + '</p><h2>' + S(nomeV(v)) + '</h2>';
    disegnaParentele(v, vola);
    caricaScheda(v).then(function (s) { if (aperto === v) disegna(v, s); });
  }
  function disegna(v, s) {
    var testoIt = s.testo || s.gen;
    s = A.D(s);
    var h = '<div id="foto-posto"></div><div class="testata-scheda">' + Disegni.grappolo(v.col, v.id) + '</div>';
    h += '<p class="etichetta"><i class="pallino" style="background:' + G.colore(v).colore + '"></i>' + S(tr(G.tipo(v).nome)) + (v.fama >= 3 ? ' <span class="sigillo">' + S(tr('Scheda dell\'Atlante')) + '</span>' : '') + '</p>';
    /* le famiglie con un nome internazionale (Pinot Grigio → Pinot Gris) si mostrano con il nome della lingua scelta,
       con l'originale sotto; gli altri nomi restano com'erano (esistono vitigni chiamati «Italia» o «Lombardia») */
    var nomeT = nomeV(v);
    var nomiVit = [v.nome, nomeT].concat((s.sin || []).slice(0, 30));   // nomi protetti dal traduttore del browser (Metodo Atlanti, punto 3)
    h += '<h2>' + V.nomeProtetto(nomeT) + '</h2>' + (nomeT !== v.nome ? '<p class="nota-nome">' + S(tr('Nome italiano: {nome}', { nome: v.nome })) + '</p>' : '');
    var dove = [s.luogo, A.nomePaese(v.iso)].filter(Boolean);
    h += '<p class="dove">' + A.bandiera(v.iso) + S(dove.join(' · ') || tr('origine non registrata')) + '</p>';
    var q = A.quaderno()['v' + v.id];
    if (typeof Scoperte !== 'undefined' && Scoperte.affidabilita) h += Scoperte.affidabilita('vit', v, s);
    h += '<div class="azioni"><button type="button" class="bottone-piccolo" data-assaggio="1" aria-pressed="' + !!(q && q.a) + '">' + S(tr('🍷 Assaggiato')) + '</button>' +
      '<button type="button" class="bottone-piccolo" data-copia-vit="' + v.id + '">' + S(tr(navigator.share ? 'Condividi questa scheda' : 'Copia il collegamento a questa scheda')) + '</button>' + A.bottoneSegnala(nomeT, 'vitigno=' + v.id) + '</div>' +
      '<div class="posto-nota" data-chiave="v' + v.id + '"></div>';
    if (s.testo) h += A.avvisoLingua(testoIt) + '<p>' + V.proteggiNomi(s.testo, nomiVit) + '</p><p class="nota nota-ia">' + S(tr('Testo scritto con l\'intelligenza artificiale, non ancora riletto da un esperto.')) + '</p>';   // Metodo Atlanti, punto 4
    h += profilo(v, s);

    /* la genetica */
    var gen = G.genitori(rete, v.id), alb = disegnaAlbero(v);
    h += '<h3>' + S(tr('La genetica')) + '</h3>';
    if (s.gen) h += (s.testo ? '' : A.avvisoLingua(testoIt)) + '<p>' + V.proteggiNomi(s.gen, nomiVit.concat(gen.map(function (g) { return rete.perId[g] && rete.perId[g].nome; }))) + (s.studio ? ' <small>(' + S(s.studio) + ')</small>' : '') + '</p>';
    if (alb) h += alb;
    if (alb && gen.length) {
      h += '<p class="nota">' + S(tr('Genitori secondo: {fonte}.', { fonte: tr(FONTE_G[s.g_fonte] || 'le fonti') })) + ' ' +
        S(tr((v.fl & 1) ? 'Parentela confermata dalle analisi del DNA.' : 'Parentela dichiarata, non confermata dal DNA nelle fonti lette.')) + '</p>';
    } else if (s.genitori_testo) h += '<p>' + S(s.genitori_testo) + '</p>';
    else if (v.tipo !== 'sp' && !s.gen) h += '<p class="nota">' + S(tr('I genitori di questo vitigno non sono noti, o le fonti aperte non li riportano.')) + '</p>';
    if (v.fl & 2) h += '<p class="dubbio"><strong>' + S(tr('Sorpresa del DNA.')) + '</strong> ' + S(tr('Chi lo ha creato dichiarava «{a}»; le analisi hanno trovato «{b}».', { a: nomiCatalogo(s.pedigree), b: nomiCatalogo(s.pedigree_dna) })) + '</p>';
    else if (s.pedigree && !gen.length) h += '<p class="nota">' + S(tr('Genealogia dichiarata nel catalogo: {a}.', { a: nomiCatalogo(s.pedigree) })) + '</p>';
    if (s.g_altre) h += '<p class="dubbio"><strong>' + S(tr('Le fonti non sono concordi.')) + '</strong> ' + s.g_altre.map(function (x) { return S(x[0]) + ': ' + S((x[1] || []).join(' × ')); }).join('; ') + '</p>';
    if (v.fl & 4) h += '<p class="nota">' + S(tr('Nel catalogo questo nome indica un gruppo di vitigni quasi identici (per esempio Pinot nero, grigio e bianco), che per il DNA sono lo stesso vitigno.')) + '</p>';
    var figli = G.figliDi(rete, v.id), fr = G.fratelli(rete, v.id), disc = figli.length ? G.discendenti(rete, v.id) : [];
    if (figli.length) h += '<h3>' + S(tr('Figli')) + ' <small>(' + figli.length + (disc.length > figli.length ? ' · ' + S(tr('{n} discendenti in tutto', { n: disc.length })) : '') + ')</small></h3><p class="parenti">' + elencoVitigni(figli, 28) + '</p>';
    if (fr.pieni.length) h += '<h3>' + S(tr('Fratelli (stessi genitori)')) + ' <small>(' + fr.pieni.length + ')</small></h3><p class="parenti">' + elencoVitigni(fr.pieni, 20) + '</p>';
    if (fr.mezzi.length) h += '<h3>' + S(tr('Mezzi fratelli (un genitore in comune)')) + ' <small>(' + fr.mezzi.length + ')</small></h3><p class="parenti">' + elencoVitigni(fr.mezzi, 16) + '</p>';
    if (s.mut) h += '<h3>' + S(tr('Mutazioni e cloni')) + '</h3><p>' + S(s.mut) + '</p>';

    var d = '';
    d += A.riga('Come è nato', S(tr(G.tipo(v).nome)) + ' <small>(' + S(tr(G.tipo(v).descr)) + ')</small>');
    d += A.riga('Specie', S(nomiCatalogo(s.specie)));
    d += A.riga('Costitutore', S(s.cost));
    d += A.riga('Istituto', S(s.ist));
    if (typeof v.anno === 'number') d += A.riga(COSA_ANNO[s.anno_cosa] || 'Anno', S(annoDi(v)));
    if (s.cit && s.anno_cosa !== 'citazione') d += A.riga('Prima citazione scritta', S(String(s.cit)));
    if (s.anno_prot && s.anno_cosa !== 'registrazione') d += A.riga('Anno della registrazione', S(String(s.anno_prot)));
    d += A.riga('Sinonimi', S((s.sin || []).join(', ')) + (s.n_sin ? ' <small>(' + S(tr('{n} sinonimi nel catalogo VIVC', { n: s.n_sin })) + ')</small>' : ''));
    d += A.riga('Nel mondo', s.ettari ? V.migliaia(s.ettari) + ' ' + S(tr('ettari')) + (s.anno_ettari ? ' (' + s.anno_ettari + ')' : '') : '');
    h += '<h3>' + S(tr('Carta d\'identità')) + '</h3><dl>' + d + '</dl>';
    if (s.prod && s.prod.length) h += '<h3>' + S(tr('Produttori dell\'Atlante che lo coltivano')) + ' <small>(' + s.prod.length + ')</small></h3><p class="parenti">' + s.prod.slice(0, 30).map(function (p) {
      return '<button type="button" class="chip-vit" data-id="' + p[0] + '">' + S(p[1]) + '</button>';
    }).join(' ') + (s.prod.length > 30 ? ' <small>' + S(tr('e altri {n}', { n: s.prod.length - 30 })) + '</small>' : '') + '</p>' +
      '<p><button type="button" class="bottone-piccolo" aria-pressed="false" data-prod-mappa="' + s.prod.map(function (p) { return p[0]; }).join(',') + '">' + S(tr('Mostrali sulla mappa')) + '</button></p>' +
      '<p class="nota">' + S(tr('Dalle schede scritte per l\'Atlante e dai vitigni dichiarati dalle cantine su OpenStreetMap e Wikidata.')) + '</p>';
    h += '<div class="posto-zone" data-vit="' + v.id + '"></div>';
    h += '<div id="wiki-posto"></div>';
    h += A.dubbio(s);
    h += A.verificaStorica(s);
    h += A.revisione(s);
    if (s.a_memoria) h += '<p class="dubbio">' + S(tr('Parte di questa scheda non è stata riletta su una pagina aperta: va presa con prudenza.')) + '</p>';
    var est = [];
    if (s.vivc) est.push(A.link('https://www.vivc.de/index.php?r=passport%2Fview&id=' + s.vivc, tr('Carta d\'identità genetica sul catalogo VIVC')));
    if (s.q) est.push(A.link('https://www.wikidata.org/wiki/' + s.q, 'Wikidata'));
    h += A.fonti(s.fonti);
    if (est.length) h += '<p class="fonti">' + S(tr('Dati di base:')) + ' ' + est.join(' · ') + (typeof v.lat === 'number' ? '' : ' · ' + S(tr('sulla mappa: il paese d\'origine, non un luogo preciso'))) + '</p>';
    $('scheda-corpo').innerHTML = h;
    $('scheda').scrollTop = 0;
    if (s.foto) A.mettiFoto(String(s.foto).replace(/^http:/, 'https:') + '?width=960', 'Wikimedia Commons', String(s.foto).replace(/^http:/, 'https:'));
    var sc = V.scegliLingua(s.wiki, A.lingua());
    var nostro = A.wikiTradotto(s);   /* la voce non c'è nella lingua dell'app: la nostra traduzione */
    if (nostro) $('wiki-posto').innerHTML = nostro;
    if (sc) fetch('https://' + sc.lingua + '.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(sc.testo.replace(/ /g, '_')))
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (w) {
        if (!w || aperto !== v || !$('wiki-posto') || !w.extract) return;
        var pagina = w.content_urls && w.content_urls.desktop && w.content_urls.desktop.page;
        if (w.thumbnail && w.thumbnail.source && nostro) A.mettiFoto(w.thumbnail.source, 'Wikipedia', pagina);
        if (nostro) return;
        $('wiki-posto').innerHTML = '<h3>' + S(tr('Da Wikipedia')) + '</h3>' + (sc.lingua !== A.lingua() ? '<p class="avviso-lingua">' + S(tr('Testo disponibile in: {lingua}', { lingua: sc.lingua.toUpperCase() })) + '</p>' : '') +
          '<p>' + S(w.extract) + '</p><p class="fonti">' + A.link(pagina, tr('Leggi tutta la voce su Wikipedia')) + ' (CC BY-SA)</p>';
        if (w.thumbnail && w.thumbnail.source) A.mettiFoto(w.thumbnail.source, 'Wikipedia', pagina);
      }).catch(function () {});
  }
  function chiudi() {
    aperto = null;
    if (stratiFatti) A.quandoPronta(function () { A.mappa().getSource('vit-linee').setData(A.vuoto()); A.mappa().getSource('vit-scelto').setData(A.vuoto()); });
  }
  $('scheda-corpo').addEventListener('click', function (e) {
    var b = e.target.closest('[data-assaggio]');
    if (b && aperto) {
      var q = A.quaderno(), k = 'v' + aperto.id;
      q[k] = q[k] || {}; q[k].a = !q[k].a;
      b.setAttribute('aria-pressed', String(q[k].a));
      A.salvaQuaderno();
      return;
    }
    var c = e.target.closest('[data-copia-vit]');
    if (c) {
      var idv = Number(c.getAttribute('data-copia-vit')), vv = rete.perId[idv];
      var indirizzo = typeof Scoperte !== 'undefined' && Scoperte.indirizzo ? Scoperte.indirizzo('v', idv, vv ? vv.fama : 0) : location.href.split('#')[0] + '#vitigno=' + idv;
      if (navigator.share) { navigator.share({ title: (vv ? nomeV(vv) + ' · ' : '') + tr('Atlante del Vino'), url: indirizzo }).catch(function () {}); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(indirizzo).then(function () { c.textContent = tr('Collegamento copiato'); }, function () { location.hash = 'vitigno=' + c.getAttribute('data-copia-vit'); });
      else location.hash = 'vitigno=' + c.getAttribute('data-copia-vit');
    }
  });

  /* ---------- pannelli: la genetica nel tempo, le famiglie, i numeri ---------- */
  var TEMI = { domesticazione: 'Domesticazione', antichita: 'Antichità', prime_citazioni: 'Prime citazioni', ampelografia: 'Ampelografia', malattie_portinnesti: 'Malattie e portinnesti',
    incroci: 'Incroci', cloni: 'Cloni', dna: 'L\'era del DNA', genoma: 'Genoma', oggi: 'Oggi' };
  var tema = '';
  function graficoDecenni() {
    var dati = G.perDecennio(vit, 1800, 2029), max = Math.max.apply(null, dati.map(function (d) { return d.n; }).concat([1]));
    if (!dati.some(function (d) { return d.n; })) return '';
    var L = 640, H = 190, base = 160, w = (L - 30) / dati.length, h = '';
    dati.forEach(function (d, i) {
      var x = 26 + i * w, y = base;
      [['altri', '#b9a07a'], ['inc', '#8e1b3a'], ['ibr', VERDE]].forEach(function (p) {
        var alt = d[p[0]] / max * (base - 12);
        if (alt <= 0) return;
        y -= alt;
        h += '<rect x="' + (x + 1).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (w - 2).toFixed(1) + '" height="' + alt.toFixed(1) + '" fill="' + p[1] + '"><title>' + d.decennio + '–' + (d.decennio + 9) + ': ' + d.n + '</title></rect>';
      });
      if (d.decennio % 50 === 0) h += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (base + 15) + '" text-anchor="middle" font-size="11" fill="currentColor">' + d.decennio + '</text>';
    });
    h += '<line x1="26" y1="' + base + '" x2="' + L + '" y2="' + base + '" stroke="currentColor" stroke-opacity=".4"/><text x="22" y="16" text-anchor="end" font-size="11" fill="currentColor">' + max + '</text>';
    return '<h3>' + S(tr('Quanti vitigni nuovi, decennio per decennio')) + '</h3><svg class="grafico" viewBox="0 0 ' + L + ' ' + H + '" role="img" aria-label="' + S(tr('Quanti vitigni nuovi, decennio per decennio')) + '">' + h + '</svg>' +
      '<p class="legenda"><span><i style="background:#8e1b3a"></i>' + S(tr('Incroci voluti')) + '</span><span><i style="background:' + VERDE + '"></i>' + S(tr('Ibridi fra specie')) + '</span><span><i style="background:#b9a07a"></i>' + S(tr('altri')) + '</span></p>' +
      '<p class="nota">' + S(tr('Contano solo i vitigni di cui il catalogo registra l\'anno ({n}). Si vedono le due grandi ondate: gli ibridi dopo la fillossera e gli incroci del Novecento.', { n: V.migliaia(G.conta(vit).conAnno) })) + '</p>';
  }
  function apriTempo() {
    var h = '<h2>' + S(tr('La genetica nel tempo')) + '</h2><p class="intro">' + S(tr('Dalla vite selvatica al DNA: come sono nati e cambiati i vitigni, tappa per tappa, con le fonti.')) + '</p>';
    h += graficoDecenni();
    if (!eventi.length) h += '<p>' + S(tr('La linea del tempo è in preparazione.')) + '</p>';
    else {
      var temi = Object.keys(TEMI).filter(function (t) { return eventi.some(function (e) { return e.tema === t; }); });
      h += '<h3>' + S(tr('Le tappe')) + ' <small>(' + eventi.length + ')</small></h3><div class="linguette">' + [''].concat(temi).map(function (t) {
        return '<button type="button" class="bottone-piccolo" data-tema-gen="' + t + '" aria-pressed="' + (t === tema) + '">' + S(tr(t ? TEMI[t] : 'Tutto')) + '</button>';
      }).join('') + '</div>' + A.avvisoLingua(eventi[0] && eventi[0].testo) + '<ol class="tempo-linea">' + eventi.map(function (e, i) {
        e = A.D(e);
        if (tema && e.tema !== tema) return '';
        var vt = (e.vitigni || []).map(function (x) { return x[1] && rete.perId[x[1]] ? '<button type="button" class="chip-vit" data-vit="' + x[1] + '">' + S(x[0]) + '</button>' : '<span class="chip-vit spento">' + S(x[0]) + '</span>'; }).join(' ');
        return '<li><time>' + S(e.anno_testo || A.annoTesto({ anno: e.anno })) + '</time><h4>' + S(e.titolo) + '</h4><p>' + S(e.testo || '') + '</p>' +
          (e.incerto || e.nota ? '<p class="dubbio">' + S(e.nota || tr('Le fonti non sono concordi.')) + '</p>' : '') +
          (vt ? '<p class="parenti">' + vt + '</p>' : '') + A.verificaStorica(e) + A.revisione(e) +
          '<small>' + S([e.luogo, A.nomePaese(e.iso), (e.studiosi || []).join(', ')].filter(Boolean).join(' · ')) +
          (typeof e.lat === 'number' ? ' · <button type="button" class="vai" data-evento="' + i + '">' + S(tr('Vedi sulla mappa')) + '</button>' : '') + '</small>' +
          (e.fonti ? '<ul class="fonti">' + e.fonti.map(function (x) { return '<li>' + (A.link(x.u, x.t) || S(x.t)) + '</li>'; }).join('') + '</ul>' : '') + '</li>';
      }).join('') + '</ol>';
    }
    A.apriPannello(h);
  }
  function apriFamiglie() {
    var fo = G.fondatori(rete, 40, true);
    var h = '<h2>' + S(tr('Le grandi famiglie')) + '</h2><p class="intro">' + S(tr('Pochi vitigni antichi sono i genitori di centinaia di altri: sono i capostipiti delle vigne di oggi. Tocca un nome per vedere il suo albero.')) + '</p>';
    h += '<h3>' + S(tr('I capostipiti: chi ha più figli')) + '</h3>' + A.barre(fo.map(function (x) { return { nome: rete.perId[x.id].nome, n: x.figli, vit: x.id }; }), tr('figli'), 0)
      .replace(/<span class="nome">/g, '<span class="nome">');
    var sp = G.fondatori(rete, 200, false).filter(function (x) { return rete.perId[x.id].tipo === 'sp'; }).slice(0, 10);
    if (sp.length) h += '<h3>' + S(tr('Le viti selvatiche entrate negli ibridi')) + '</h3>' + A.barre(sp.map(function (x) { return { nome: rete.perId[x.id].nome, n: x.figli, vit: x.id }; }), tr('figli'), 0);
    var sor = vit.filter(function (v) { return v.fl & 2; }).sort(function (a, b) { return (b.fama || 0) - (a.fama || 0) || a.nome.localeCompare(b.nome); });
    if (sor.length) h += '<h3>' + S(tr('Le sorprese del DNA')) + ' <small>(' + sor.length + ')</small></h3><p>' + S(tr('Vitigni creati da un costitutore di cui il DNA ha trovato genitori diversi da quelli dichiarati.')) + '</p><p class="parenti">' +
      sor.slice(0, 60).map(function (v) { return bottone(v.id, 'chip-vit'); }).join(' ') + '</p>';
    h += '<p class="nota">' + S(tr('I conti si basano sui genitori registrati nel catalogo VIVC e, dove manca, su Wikidata: non tutte le parentele del mondo sono note.')) + '</p>';
    A.apriPannello(h.replace(/<span class="nome">([^<]*)<\/span>/g, function (m, nome) {
      var v = trovaVitigno(nome.replace(/&#39;/g, '\'').replace(/&amp;/g, '&'));
      return v ? '<button type="button" class="nome" data-vit="' + v.id + '">' + nome + '</button>' : m;
    }));
  }
  function apriNumeri() {
    var c = G.conta(vit), t = (rev && rev.totali) || {};
    var h = '<h2>' + S(tr('Numeri dei vitigni')) + '</h2><p class="intro">' + S(tr('Che cosa sappiamo, e che cosa ancora no, dei vitigni del mondo.')) + '</p>';
    h += '<div class="cifre">' + [[vit.length, 'vitigni e viti nell\'Atlante'], [c.conGenitori, 'con i genitori noti'], [t.con_genitori_confermati_dal_dna || 0, 'con genitori confermati dal DNA'],
      [vit.filter(function (v) { return v.fl & 2; }).length, 'sorprese del DNA'], [Object.keys(c.perPaese).length, 'paesi d\'origine'], [eventi.length, 'tappe della genetica']]
      .filter(function (x) { return x[0]; }).map(function (x) { return '<div class="cifra"><b>' + V.migliaia(x[0]) + '</b><span>' + S(tr(x[1])) + '</span></div>'; }).join('') + '</div>';
    h += '<h3>' + S(tr('Colore dell\'uva')) + '</h3>' + A.barre(G.COLORI.map(function (k) { return { nome: tr(k.nome), n: c.perColore[k.id] || 0 }; }), '', 0);
    h += '<h3>' + S(tr('Come è nato')) + '</h3>' + A.barre(G.TIPI.map(function (k) { return { nome: tr(k.nome), n: c.perTipo[k.id] || 0 }; }), '', 0);
    h += '<h3>' + S(tr('Paesi d\'origine')) + '</h3>' + A.barre(Object.keys(c.perPaese).map(function (i) { return { nome: A.nomePaese(i), n: c.perPaese[i] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 25), '', 0);
    h += '<p class="nota">' + S(tr('Attenzione: i paesi con registri e studi più completi (l\'Italia su tutti) risultano più ricchi. È ciò che registrano le fonti, non una classifica della natura.')) + '</p>';
    if (numeri.ettari && numeri.ettari.length) h += '<h3>' + S(tr('I vitigni più coltivati al mondo')) + '</h3>' + A.barre(numeri.ettari.filter(function (x) { return rete.perId[x[0]]; }).map(function (x) {
      return { nome: rete.perId[x[0]].nome, n: x[1] / 1000 };
    }).slice(0, 25), tr('mila ha'), 0);
    if (numeri.costitutori && numeri.costitutori.length) h += '<h3>' + S(tr('I costitutori che hanno creato più vitigni')) + '</h3>' + A.barre(numeri.costitutori.slice(0, 20).map(function (x) { return { nome: x[0], n: x[1] }; }), '', 0);
    h += graficoDecenni();
    A.apriPannello(h.replace(/<span class="nome">([^<]*)<\/span>/g, function (m, nome) {
      var v = trovaVitigno(nome.replace(/&#39;/g, '\'').replace(/&amp;/g, '&'));
      return v ? '<button type="button" class="nome" data-vit="' + v.id + '">' + nome + '</button>' : m;
    }));
  }
  $('vit-tempo').addEventListener('click', apriTempo);
  $('vit-famiglie').addEventListener('click', apriFamiglie);
  $('vit-numeri').addEventListener('click', apriNumeri);

  /* ---------- agganci con il resto dell'Atlante ---------- */
  var g = A.ganci;
  g.apriVitigno = function (id, vola) { pronti.then(function () { apri(id, vola); }); };
  g.chiudiVitigno = chiudi;
  g.trovaVitigno = trovaVitigno;
  g.reteVitigni = function () { return rete && rete.perId ? { perId: rete.perId, nomeV: nomeV } : null; };
  g.quantiVitigni = function () { return vit.length; };
  /* per la ricerca con bandierina (ricerca.js, collegata in app.js): tutti i nomi di un vitigno, in ogni lingua */
  g.vociVitigni = function () { return vit || []; };
  g.nomiVitigno = function (v) {
    var l = [nomeV(v), v.nome];
    if (v.tr) Object.keys(v.tr).forEach(function (k) { l.push(v.tr[k]); });
    return l.concat(v.alt ? String(v.alt).split(' | ') : []);
  };
  g.nomeVitigno = nomeV;
  g.cerca = function (testo) { f.testo = testo; aggiorna(); };
  g.mondo = function (m) {
    if (m === 'vit') pronti.then(function () { disegnaChips(); aggiorna(); });
    else disegnaMappa();
  };
  g.lingua = function () {
    pronti.then(function () {
      disegnaChips();
      $('vit-tempo-valore').textContent = f.finoA >= 9999 ? tr('oggi') : A.annoTesto({ anno: f.finoA });
      if (A.mondo() === 'vit') { aggiorna(); if (aperto) apri(aperto.id); }
    });
  };
  g.clicPannello = function (b) {
    if (b.getAttribute('data-vit')) { apri(Number(b.getAttribute('data-vit')), true); return true; }
    if (b.getAttribute('data-tema-gen') != null) { tema = b.getAttribute('data-tema-gen'); apriTempo(); return true; }
    if (b.getAttribute('data-evento') != null) {
      var e = eventi[Number(b.getAttribute('data-evento'))];
      if (e && typeof e.lat === 'number') A.quandoPronta(function () {
        $('numeri').hidden = true;
        A.mappa().flyTo({ center: [e.lon, e.lat], zoom: Math.max(A.mappa().getZoom(), 6), duration: 1500 });
        strati();
        var box = document.createElement('div');
        box.className = 'cartolina';
        box.innerHTML = '<div class="cartolina-testo"><strong>' + S(A.D(e.titolo)) + '</strong><span>' + S(e.anno_testo || A.annoTesto({ anno: e.anno })) + '</span><em>' + S(e.luogo || '') + '</em></div>';
        cartello.setLngLat([e.lon, e.lat]).setDOMContent(box).addTo(A.mappa());
      });
      return true;
    }
    return false;
  };
  g.verificaVitigni = function () { return (rev && rev.controlli && rev.controlli.verifica_storica) || {}; };
  g.righeRevisori = function () {
    var c = (rev && rev.controlli && rev.controlli.genitori) || {}, t = (rev && rev.totali) || {};
    if (!rev) return '';
    return '<li>' + S(tr('Vitigni: genitori confrontati fra catalogo VIVC, schede e Wikidata; {n} disaccordi, mostrati nella scheda.', { n: c.fonti_in_disaccordo || 0 })) + '</li>' +
      '<li>' + S(tr('Vitigni in cui il DNA ha smentito i genitori dichiarati dal costitutore: {n}.', { n: c.dichiarati_smentiti_dal_dna || 0 })) + '</li>' +
      '<li>' + S(tr('Vitigni con i genitori confermati dal DNA: {n} su {t} con genitori noti.', { n: t.con_genitori_confermati_dal_dna || 0, t: t.con_genitori || 0 })) + '</li>';
  };
  g.contiRevisori = function () { return (rev && rev.controlli && rev.controlli.revisori_di_categoria) || {}; };
  window.AtlanteVino.vitigni = { apri: apri, stato: function () { return { vitigni: vit.length, filtrati: filtrati.length, eventi: eventi.length, aperto: aperto ? aperto.id : null }; }, pronti: pronti };
})();

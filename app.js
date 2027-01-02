/* Atlante del Vino: la pagina. La logica che si può provare senza mappa sta in logica.js. */
(function () {
  'use strict';
  var V = Vino, VERSIONE = 123;
  function $(id) { return document.getElementById(id); }
  function tr(s, v) { return typeof Lingue !== 'undefined' ? Lingue.tr(s, v) : s; }
  /* D: i testi dei dati nella lingua scelta (un testo solo o un oggetto intero) */
  function N(v) { return v.cat === 'storia' || v.cat === 'luoghi' || v.cat === 'leg' ? D(v.nome) : v.nome; }
  function D(o) { return typeof Lingue !== 'undefined' && Lingue.traduci ? Lingue.traduci(o) : o; }
  function lingua() { return typeof Lingue !== 'undefined' ? Lingue.attuale() : 'it'; }
  var S = V.sicuro;

  var voci = [], perId = Object.create(null), paesi = { nomi: {}, cantine: {}, profili: {} }, extra = {}, revisori = null, perFile = 150;
  var elenchi = { elenchi: [] }, perElenco = {}, mondo = 'prod', ganci = {};
  var filtrate = [], mostrate = 60, schedeFile = {}, aperta = null, vicino = null;
  var filtri = { testo: '', categorie: {}, epoche: {}, finoA: 9999, paese: '' };
  var quaderno = {}, mieiScelta = '';
  try { quaderno = JSON.parse(localStorage.getItem('vino-quaderno') || '{}') || {}; } catch (e) {}

  /* ---------- nomi e confini sulla mappa (su satellite e carta) ----------
     Il nome nella lingua dell'app e, se diverso, quello originale più piccolo sotto (come in Ocean Atlas). */
  var sfondoSatellite = true;
  /* coda: una riga in più sotto i nomi (l'altezza dei monti); prima: un segno davanti (▲). La regola è il pezzo comune nomi_mappa.js
     (dove manca il nome nella lingua traduce anche il ripiego inglese: «Kagawa Prefecture» → «prefectura de Kagawa») */
  function nomeDoppio(coda, prima) {
    return NomiMappa.doppio(lingua(), { colore: sfondoSatellite ? '#cfe6f5' : '#4f6170', coda: coda, prima: prima });
  }
  /* La «Carta»: terre, acque, boschi, strade ed edifici disegnati con le tessere vettoriali OpenFreeMap (OpenStreetMap),
     non più le immagini con i nomi stampati di OpenStreetMap: così i nomi sopra sono tradotti anche qui. */
  function stratiCarta() {
    function z(a) { return ['interpolate', ['linear'], ['zoom']].concat(a); }
    function classe(v) { return ['in', ['get', 'class'], ['literal', v]]; }
    var nascosto = { visibility: 'none' };
    function strada(id, min, classi, colore, larghezza) {
      return { id: id, type: 'line', source: 'nomi', 'source-layer': 'transportation', minzoom: min, filter: classe(classi),
        layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': colore, 'line-width': larghezza } };
    }
    return [
      { id: 'carta-fondo', type: 'background', layout: nascosto, paint: { 'background-color': '#f2efe6' } },
      { id: 'carta-ghiaccio', type: 'fill', source: 'nomi', 'source-layer': 'landcover', filter: classe(['ice']), layout: nascosto, paint: { 'fill-color': '#ffffff' } },
      { id: 'carta-boschi', type: 'fill', source: 'nomi', 'source-layer': 'landcover', filter: classe(['wood', 'forest']), layout: nascosto, paint: { 'fill-color': '#cfe3c0', 'fill-opacity': 0.8 } },
      { id: 'carta-prati', type: 'fill', source: 'nomi', 'source-layer': 'landcover', filter: classe(['grass', 'farmland', 'wetland']), layout: nascosto, paint: { 'fill-color': '#e3ecd2', 'fill-opacity': 0.7 } },
      { id: 'carta-sabbia', type: 'fill', source: 'nomi', 'source-layer': 'landcover', filter: classe(['sand']), layout: nascosto, paint: { 'fill-color': '#f5e8c3' } },
      { id: 'carta-parchi', type: 'fill', source: 'nomi', 'source-layer': 'park', layout: nascosto, paint: { 'fill-color': '#c8e2b3', 'fill-opacity': 0.5 } },
      { id: 'carta-citta', type: 'fill', source: 'nomi', 'source-layer': 'landuse', filter: classe(['residential', 'suburb', 'neighbourhood', 'commercial', 'industrial']), layout: nascosto, paint: { 'fill-color': '#e7e1d6', 'fill-opacity': z([5, 0.4, 12, 0.8]) } },
      { id: 'carta-acqua', type: 'fill', source: 'nomi', 'source-layer': 'water', layout: nascosto, paint: { 'fill-color': '#9fcbe8' } },
      { id: 'carta-fiumi', type: 'line', source: 'nomi', 'source-layer': 'waterway', minzoom: 6, layout: nascosto, paint: { 'line-color': '#9fcbe8', 'line-width': z([6, 0.5, 12, 2, 16, 5]) } },
      { id: 'carta-edifici', type: 'fill', source: 'nomi', 'source-layer': 'building', minzoom: 14, layout: nascosto, paint: { 'fill-color': '#ddd4c6', 'fill-outline-color': '#cbbfae' } },
      strada('carta-strade-minori', 11, ['minor', 'service', 'track', 'path'], '#ffffff', z([11, 0.5, 16, 4])),
      strada('carta-strade', 5, ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'],
        ['match', ['get', 'class'], ['motorway', 'trunk'], '#f6c27a', '#ffffff'], z([5, 0.4, 10, 1.4, 16, 8])),
      { id: 'carta-traghetti', type: 'line', source: 'nomi', 'source-layer': 'transportation', minzoom: 6, filter: classe(['ferry']),
        layout: nascosto, paint: { 'line-color': '#5c8fb3', 'line-opacity': 0.45, 'line-width': 0.8, 'line-dasharray': [3, 3] } }
    ];
  }
  var STRATI_CARTA = stratiCarta().map(function (l) { return l.id; });
  function stratiNomi() {
    var ALONE = 'rgba(12, 6, 10, .85)';
    function z(a) { return ['interpolate', ['linear'], ['zoom']].concat(a); }
    function classe(e) { return ['in', ['get', 'class'], ['literal', e]]; }
    function confine(l) { return ['all', ['in', ['get', 'admin_level'], ['literal', l]], ['!=', ['get', 'maritime'], 1]]; }
    function scritta(id, strato, minzoom, filtro, layout, paint, maxzoom) {
      var l = { id: id, type: 'symbol', source: 'nomi', 'source-layer': strato, minzoom: minzoom, filter: filtro,
        layout: Object.assign({ 'text-field': nomeDoppio(), 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-max-width': 8, 'text-padding': 3, 'text-line-height': 1.15 }, layout),
        paint: Object.assign({ 'text-color': '#ffffff', 'text-halo-color': ALONE, 'text-halo-width': 1.4 }, paint) };
      if (maxzoom) l.maxzoom = maxzoom;
      return l;
    }
    function linea(id, strato, minzoom, filtro, paint) {
      return { id: id, type: 'line', source: 'nomi', 'source-layer': strato, minzoom: minzoom, filter: filtro,
        layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: paint };
    }
    return [
      linea('ov-fiumi', 'waterway', 6, classe(['river', 'canal']), { 'line-color': '#8fd0ff', 'line-opacity': 0.5, 'line-width': z([6, 0.5, 10, 1.4, 14, 3]) }),
      linea('ov-strade', 'transportation', 9, classe(['motorway', 'trunk', 'primary', 'secondary']), { 'line-color': '#fff3d6', 'line-opacity': 0.35, 'line-width': z([9, 0.4, 12, 1.2, 16, 3]) }),
      linea('ov-confini-regioni', 'boundary', 3, confine([3, 4]), { 'line-color': '#ffe9a8', 'line-opacity': 0.7, 'line-width': z([3, 0.5, 8, 1.4, 12, 2]), 'line-dasharray': [4, 2] }),
      linea('ov-confini-stati', 'boundary', 0, confine([2]), { 'line-color': '#ffffff', 'line-opacity': 0.9, 'line-width': z([1, 0.6, 6, 1.7, 10, 2.6]) }),
      scritta('ov-nomi-acque', 'water_name', 3, ['==', ['geometry-type'], 'Point'], { 'text-font': ['Noto Sans Italic'], 'text-size': z([3, 10.5, 10, 13]) }, { 'text-color': '#c6e6ff' }),
      /* isole (Metodo Atlanti, punto 6): in corsivo, come sulle carte stampate; anche le piccole del vino (Pantelleria, Santorini, Madeira) */
      scritta('ov-isole', 'place', 6, classe(['island']), { 'text-font': ['Noto Sans Italic'], 'text-size': z([6, 10.5, 12, 13.5]), 'symbol-sort-key': ['get', 'rank'] }, { 'text-color': '#e6f4ff' }),
      scritta('ov-regioni', 'place', 4.5, classe(['state', 'province']), { 'text-size': z([4.5, 10, 8, 13]), 'text-transform': 'uppercase', 'text-letter-spacing': 0.12, 'symbol-sort-key': ['get', 'rank'] }, { 'text-color': '#ffe9a8' }, 9),
      scritta('ov-paesi', 'place', 9.5, classe(['village']), { 'text-size': z([9, 10.5, 14, 13.5]), 'symbol-sort-key': ['get', 'rank'] }, {}),
      scritta('ov-cittadine', 'place', 7, classe(['town']), { 'text-size': z([7, 10.5, 12, 15]), 'symbol-sort-key': ['get', 'rank'] }, {}),
      scritta('ov-citta', 'place', 3.5, classe(['city']), { 'text-font': ['Noto Sans Bold'], 'text-size': z([3.5, 10.5, 8, 15, 13, 20]), 'symbol-sort-key': ['get', 'rank'] }, {}),
      scritta('ov-stati', 'place', 1.4, ['all', classe(['country']), ['!', ['in', ['coalesce', ['get', 'iso_a2'], ''], ['literal', ['VA', 'SM', 'MC', 'LI', 'AD']]]]], { 'text-font': ['Noto Sans Bold'], 'text-size': z([1.4, 10, 5, 17]), 'symbol-sort-key': ['get', 'rank'] }, {}, 7.5)
    ];
  }
  var STRATI_NOMI = stratiNomi().map(function (l) { return l.id; });
  /* i colori di partenza (pensati per il satellite), per rimetterli quando si torna dalla carta */
  var COLORI_SAT = {};
  stratiNomi().forEach(function (l) { COLORI_SAT[l.id] = l.paint; });
  /* sulla carta chiara: testi scuri con alone chiaro, confini viola come nelle carte stampate */
  var COLORI_CARTA = {
    'ov-nomi-fiumi': '#2f6f99', 'ov-nomi-acque': '#2f6f99', 'ov-nomi-mari': '#2f6f99', 'ov-nomi-laghi': '#2f6f99', 'ov-monti': '#6b4a1c',
    'ov-regioni': '#7a5a1c', 'ov-continenti': '#7a5a1c', 'ov-isole': '#3c5a70', 'ov-frazioni': '#3a4752',
    'ov-confini-stati': '#7d6a8c', 'ov-confini-regioni': '#a99bb4', 'ov-confini-comuni': '#b9afc2', 'ov-fiumi': '#6fa9d4', 'ov-torrenti': '#6fa9d4'
  };
  function coloriNomi(chiaro) {
    STRATI_NOMI.forEach(function (id) {
      var l = mappa && mappa.getLayer(id);
      if (!l) return;
      var p = COLORI_SAT[id];
      if (l.type === 'symbol') {
        mappa.setPaintProperty(id, 'text-color', chiaro ? (COLORI_CARTA[id] || '#1b2a36') : p['text-color']);
        mappa.setPaintProperty(id, 'text-halo-color', chiaro ? 'rgba(255, 255, 255, .9)' : p['text-halo-color']);
      } else mappa.setPaintProperty(id, 'line-color', chiaro && COLORI_CARTA[id] ? COLORI_CARTA[id] : p['line-color']);
    });
  }

  /* ---------- mappa ---------- */
  var CREDITI = {
    sat: 'Satellite: <a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless</a> di EOX (Copernicus, CC BY 4.0)',
    osm: 'Carta e cantine: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> (ODbL)',
    vicino: 'Immagini ravvicinate: Esri, Maxar, Earthstar Geographics',
    nomi: 'Nomi e confini: OpenFreeMap · dati: Wikidata (CC0), Wikipedia (CC BY-SA)',
    rilievo: 'Rilievi: Mapzen / AWS Terrain Tiles'
  };
  var mappa = null, globo = null, pronta = false, inAttesa = [];
  /* i gruppi di lettere già composti (blocchi indiani e area privata dell'Unicode) vengono da lib/glifi/, in un solo stile Noto */
  var BLOCCHI_COMPOSTI = [63488, 63232, 62976, 62720, 62464, 62208, 61952, 61696, 61440, 61184, 60928, 60672, 60416, 60160, 59904,
    59648, 59392, 59136, 58880, 58624, 58368, 58112, 57856, 57600, 3072, 2816, 2560, 2304, 10240, 10752];
  function glifiComposti(url, tipo) {
    if (tipo !== 'Glyphs') return undefined;
    var m = /(\d+)-(\d+)\.pbf$/.exec(url);
    if (m && BLOCCHI_COMPOSTI.indexOf(+m[1]) >= 0) return { url: new URL('lib/glifi/' + m[1] + '-' + m[2] + '.pbf', location.href).href };
    return undefined;
  }
  /* unisce le lettere dei nomi originali: arabo ed ebraico da destra, scritture indiane, birmano e khmer con i gruppi già composti
     (lib/scritture.js, composto da strumenti/scritture.py). Si carica subito: le lettere indiane non lo farebbero partire da sole. */
  try { if (window.maplibregl && maplibregl.getRTLTextPluginStatus() === 'unavailable') maplibregl.setRTLTextPlugin(new URL('lib/scritture.js', location.href).href, false); } catch (e) {}
  try {
    mappa = new maplibregl.Map({
      container: 'mappa',
      transformRequest: glifiComposti,
      style: {
        version: 8, projection: { type: 'globe' },
        sources: {
          sat: { type: 'raster', tileSize: 256, maxzoom: 14, tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],
            attribution: CREDITI.sat },
          vicino: { type: 'raster', tileSize: 256, maxzoom: 18, tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
            attribution: CREDITI.vicino },
          nomi: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: CREDITI.osm + ' · ' + CREDITI.nomi },
          rilievo: { type: 'raster-dem', tileSize: 256, maxzoom: 12, encoding: 'terrarium', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
            attribution: CREDITI.rilievo }
        },
        glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
        layers: [
          { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-saturation': 0.1, 'raster-contrast': 0.08 } },
          { id: 'sat-vicino', type: 'raster', source: 'vicino', minzoom: 12.5 },
        ].concat(stratiCarta()).concat(stratiNomi()),
        sky: { 'sky-color': '#12060c', 'horizon-color': '#e9b7c2', 'fog-color': '#f3d9de', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6,
          'fog-ground-blend': 0.4, 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] }
      },
      center: [12, 38], zoom: window.innerWidth > 760 ? 1.9 : 1, minZoom: 0.5, maxZoom: 17, maxPitch: 75, attributionControl: { compact: true }
    });
    /* da lontano il globo resta dritto, da vicino si gira e si inclina; «Raddrizza la mappa» quando è storta (pezzo comune globo.js) */
    if (typeof Globo !== 'undefined') globo = Globo.collega({ mappa: mappa, tr: function (s) { return tr(s); } });
    mappa.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
  } catch (e) {
    $('mappa-errore').hidden = false;
    $('mappa-errore').textContent = tr('Questo dispositivo non riesce a disegnare la mappa 3D. L\'elenco e le schede funzionano lo stesso.');
  }
  function quandoPronta(f) { if (pronta) f(); else inAttesa.push(f); }
  /* le voci mostrate che stanno nello stesso punto (entro una decina di metri) */
  function stessoPunto(a, b) { return Math.abs(a.lat - b.lat) < 0.0001 && Math.abs(a.lon - b.lon) < 0.0001; }
  function nelloStessoPunto(v) { return (filtrate || []).filter(function (x) { return x === v || stessoPunto(x, v); }); }
  /* elenco da cui scegliere quando più voci stanno nello stesso punto (punto 8 del Metodo; usato anche da vitigni.js) */
  var pila = null;
  function mostraPila(dove, lista, nome, sotto, apri) {
    if (!mappa || !lista.length) return;
    if (!pila) pila = new maplibregl.Popup({ closeButton: true, closeOnClick: true, offset: 12, maxWidth: '280px', className: 'pila-fumetto' });
    var box = document.createElement('div');
    box.className = 'pila';
    var ord = lista.slice().sort(function (a, b) { return (b.fama || 0) - (a.fama || 0) || String(nome(a)).localeCompare(String(nome(b))); });
    box.innerHTML = '<p class="pila-titolo">' + S(tr('{n} in questo punto: scegli quale aprire', { n: lista.length })) + '</p><ul>' +
      ord.slice(0, 200).map(function (x) { return '<li><button type="button" data-id="' + S(String(x.id)) + '">' + S(nome(x)) + (sotto(x) ? '<small>' + S(sotto(x)) + '</small>' : '') + '</button></li>'; }).join('') + '</ul>';
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-id]');
      if (!b) return;
      pila.remove(); apri(Number(b.getAttribute('data-id')));
    });
    pila.setLngLat(dove).setDOMContent(box).addTo(mappa);
  }
  function vuoto() { return { type: 'FeatureCollection', features: [] }; }
  function punto(v) {
    return { type: 'Feature', geometry: { type: 'Point', coordinates: [v.lon, v.lat] },
      properties: { id: v.id, nome: v.nome, colore: V.categoria(v.cat).colore, fama: v.fama || 0 } };
  }
  function raccolta(l) { return { type: 'FeatureCollection', features: l.map(punto) }; }

  function preparaStrati() {
    ['noti', 'curati', 'scelto', 'densita'].forEach(function (n) { mappa.addSource(n, { type: 'geojson', data: vuoto() }); });
    /* le cantine meno note: da lontano riunite in cerchi col numero, così si vedono tutte e non solo le famose (Metodo Atlanti, punto 8);
       dallo zoom 10 ogni cantina ha il suo punto */
    mappa.addSource('piccoli', { type: 'geojson', data: vuoto(), cluster: true, clusterRadius: 40, clusterMaxZoom: 9 });
    mappa.addLayer({ id: 'densita', type: 'heatmap', source: 'densita', maxzoom: 8, layout: { visibility: 'none' },
      paint: { 'heatmap-weight': 1, 'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 0.05, 3, 0.15, 6, 0.7],
        'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 4, 3, 10, 6, 24],
        'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(0,0,0,0)', 0.15, 'rgba(240,190,200,.5)', 0.4, 'rgba(200,70,100,.75)', 0.7, 'rgba(142,27,58,.88)', 1, 'rgba(70,8,28,.95)'],
        'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 6, 0.92, 8, 0] } });
    function raggio(m) { return ['interpolate', ['linear'], ['zoom'], 1, 2.2 * m, 4, 3.4 * m, 8, 5.5 * m, 12, 8 * m]; }
    mappa.addLayer({ id: 'gruppi', type: 'circle', source: 'piccoli', filter: ['has', 'point_count'],
      paint: { 'circle-color': '#7b1e3a', 'circle-opacity': 0.82, 'circle-stroke-color': '#f3d98a', 'circle-stroke-width': 1.4,
        'circle-radius': ['step', ['get', 'point_count'], 11, 20, 14, 100, 18, 1000, 23] } });
    mappa.addLayer({ id: 'gruppi-numero', type: 'symbol', source: 'piccoli', filter: ['has', 'point_count'],
      layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Bold'], 'text-size': 11.5, 'text-allow-overlap': true },
      paint: { 'text-color': '#fff' } });
    mappa.addLayer({ id: 'piccoli', type: 'circle', source: 'piccoli', filter: ['!', ['has', 'point_count']],
      paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 2, 8, 3.6, 12, 6], 'circle-color': ['get', 'colore'], 'circle-opacity': 0.88,
        'circle-stroke-color': '#fff', 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 5, 0.3, 10, 1] } });
    mappa.addLayer({ id: 'noti', type: 'circle', source: 'noti',
      paint: { 'circle-radius': raggio(1), 'circle-color': ['get', 'colore'], 'circle-stroke-color': '#fff', 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 1, 0.5, 6, 1.2] } });
    mappa.addLayer({ id: 'alone', type: 'circle', source: 'curati',
      paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 8, 4, 12, 8, 17, 12, 22], 'circle-color': ['get', 'colore'], 'circle-opacity': 0.3, 'circle-blur': 0.9 } });
    mappa.addLayer({ id: 'curati', type: 'circle', source: 'curati',
      paint: { 'circle-radius': raggio(1.45), 'circle-color': ['get', 'colore'], 'circle-stroke-color': '#f3d98a', 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 1, 0.9, 6, 2] } });
    mappa.addLayer({ id: 'nomi-curati', type: 'symbol', source: 'curati', minzoom: 6.5,
      layout: { 'text-field': ['get', 'nome'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true },
      paint: { 'text-color': '#fff', 'text-halo-color': 'rgba(60,10,25,.9)', 'text-halo-width': 1.5 } });
    mappa.addLayer({ id: 'nomi-noti', type: 'symbol', source: 'noti', minzoom: 9,
      layout: { 'text-field': ['get', 'nome'], 'text-font': ['Noto Sans Regular'], 'text-size': 11.5, 'text-offset': [0, 0.9], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true },
      paint: { 'text-color': '#fff', 'text-halo-color': 'rgba(20,8,14,.9)', 'text-halo-width': 1.4 } });
    mappa.addLayer({ id: 'nomi-piccoli', type: 'symbol', source: 'piccoli', minzoom: 11.5, filter: ['!', ['has', 'point_count']],
      layout: { 'text-field': ['get', 'nome'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-offset': [0, 0.8], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true },
      paint: { 'text-color': '#fff', 'text-halo-color': 'rgba(20,8,14,.9)', 'text-halo-width': 1.3 } });
    mappa.addLayer({ id: 'scelto', type: 'circle', source: 'scelto',
      paint: { 'circle-radius': 15, 'circle-color': 'rgba(255,255,255,0)', 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } });

    var cartolina = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 12, maxWidth: '260px' });
    ['piccoli', 'noti', 'curati'].forEach(function (strato) {
      mappa.on('click', strato, function (e) {
        if (ganci.inCaccia && ganci.inCaccia()) return;
        var v = e.features && e.features[0] && perId[e.features[0].properties.id];
        if (!v) return;
        /* più cantine nello stesso punto (spesso il centro del comune): l'elenco di tutte, non solo la prima (punto 8) */
        var qui = nelloStessoPunto(v);
        if (qui.length > 1) mostraPila([v.lon, v.lat], qui, N, sottotitolo, function (id) { apriScheda(id); });
        else apriScheda(v.id);
      });
      mappa.on('mouseenter', strato, function (e) {
        mappa.getCanvas().style.cursor = 'pointer';
        var v = perId[e.features[0].properties.id];
        if (!v) return;
        var box = document.createElement('div');
        box.className = 'cartolina';
        box.innerHTML = '<div class="cartolina-testo"><strong>' + S(N(v)) + '</strong><span>' + S(sottotitolo(v)) + '</span><em>' + S(tr(V.categoria(v.cat).nome)) + '</em></div>';
        cartolina.setLngLat([v.lon, v.lat]).setDOMContent(box).addTo(mappa);
      });
      mappa.on('mouseleave', strato, function () { mappa.getCanvas().style.cursor = ''; cartolina.remove(); });
    });
    mappa.on('click', 'gruppi', function (e) {
      if (ganci.inCaccia && ganci.inCaccia()) return;
      var f = e.features && e.features[0];
      if (!f) return;
      Promise.resolve(mappa.getSource('piccoli').getClusterExpansionZoom(f.properties.cluster_id)).then(function (z) {
        mappa.easeTo({ center: f.geometry.coordinates, zoom: Math.min(z + 0.3, 12), duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700 });
      }).catch(function () {});
    });
    mappa.on('mouseenter', 'gruppi', function () { mappa.getCanvas().style.cursor = 'pointer'; });
    mappa.on('mouseleave', 'gruppi', function () { mappa.getCanvas().style.cursor = ''; });
    mappa.on('moveend', function () { if ($('solo-vista').checked) aggiornaElenco(); });
    mappa.on('movestart', function () { $('suggerimento').classList.add('via'); });
  }
  /* gli strati dei punti si creano appena lo stile è letto, senza aspettare tutte le tessere del satellite (Metodo Atlanti, correzione 9):
     style.load, poi styledata e load come riserva; la guardia «pronta» li crea una volta sola */
  /* una volta sola: «preparando» ferma le chiamate che arrivano mentre preparaStrati è in corso (addSource e addLayer fanno scattare
     di nuovo styledata: senza la guardia la seconda chiamata trovava «piccoli» già creato e la mappa restava senza punti, versione 79);
     e si parte solo quando lo stile è letto davvero (style._loaded), così addSource non trova lo stile a metà */
  var preparando = false;
  function allaPartenza() {
    if (pronta || preparando || !(mappa.style && mappa.style._loaded)) return;
    preparando = true;
    try { preparaStrati(); } catch (e) { console.warn('strati della mappa:', e && e.message); return; }
    /* i crediti della mappa partono chiusi (si aprono dalla «i»): aperti coprirebbero i comandi sui telefoni */
    var crediti = document.querySelector('.maplibregl-ctrl-attrib');
    if (crediti) { crediti.classList.remove('maplibregl-compact-show'); crediti.removeAttribute('open'); }
    /* i nomi dei luoghi sopra i punti, così non restano coperti; sotto i nomi e i segni propri dell'atlante */
    mappa.getStyle().layers.map(function (x) { return x.id; }).filter(function (id) { return STRATI_NOMI.indexOf(id) >= 0; }).forEach(function (id) { var l = mappa.getLayer(id); if (l && l.type === 'symbol' && mappa.getLayer('nomi-curati')) mappa.moveLayer(id, 'nomi-curati'); });
    pronta = true; inAttesa.forEach(function (f) { f(); }); inAttesa = [];
    nomiNellaLingua();   // la lingua può essere stata scelta dopo che la mappa è nata (COMPITO-LINGUE)
    nomiCaccia();   // strati appena aggiunti: se c'è una caccia in corso, nomi spenti
  }
  if (mappa) { mappa.on('style.load', allaPartenza); mappa.on('styledata', allaPartenza); mappa.on('load', allaPartenza); }

  /* ---------- testi brevi ---------- */
  var nomiRegione = {};
  function nomePaese(iso) {
    if (!iso) return '';
    if (iso === 'SU') return tr('Unione Sovietica');
    var l = lingua();
    if (l === 'it' && paesi.nomi[iso] && paesi.nomi[iso] !== iso) return paesi.nomi[iso];
    try {
      nomiRegione[l] = nomiRegione[l] || new Intl.DisplayNames([l], { type: 'region' });
      return nomiRegione[l].of(iso) || paesi.nomi[iso] || iso;
    } catch (e) { return paesi.nomi[iso] || iso; }
  }
  function annoTesto(v) {
    if (typeof v.anno !== 'number') return '';
    var a = V.formattaAnno(v.anno);
    if (lingua() !== 'it') a = a.replace('a.C.', lingua() === 'en' ? 'BC' : lingua() === 'fr' ? 'av. J.-C.' : lingua() === 'ca' ? 'aC' : 'a. C.');
    return a;
  }
  function sottotitolo(v) {
    var p = [nomePaese(v.iso)];
    if (typeof v.anno === 'number') p.push(V.PRODUTTORI[v.cat] ? tr('dal {anno}', { anno: annoTesto(v) }) : annoTesto(v));
    return p.filter(Boolean).join(' · ');
  }
  function bandiera(iso) {
    return iso ? '<img class="bandiera" src="lib/bandiere/' + S(iso.toLowerCase()) + '.svg" alt="" onerror="this.remove()">' : '';
  }

  /* ---------- filtri ed elenco ---------- */
  function attivi() {
    var f = { testo: filtri.testo, categorie: filtri.categorie, epoche: filtri.epoche, finoA: filtri.finoA, paese: filtri.paese,
      soloNoti: $('solo-noti').checked, soloVisite: $('solo-visite').checked, soloBio: $('solo-bio').checked, soloSito: $('solo-sito').checked,
      soloPremi: $('solo-premi').checked, soloContatti: $('solo-contatti').checked,
      soloRistorante: $('solo-ristorante').checked, soloAlloggio: $('solo-alloggio').checked, aperte: $('solo-aperte').checked ? aperteOra || {} : null };
    if (mieiScelta) {
      f.miei = {};
      Object.keys(quaderno).forEach(function (id) { if (quaderno[id] && quaderno[id][mieiScelta]) f.miei[id] = 1; });
    }
    return f;
  }
  function aggiorna() {
    filtrate = V.filtra(voci, attivi());
    mostrate = 60;
    var p = [], n = [], c = [];
    if (mondo === 'prod') filtrate.forEach(function (v) { (v.fama >= 3 ? c : v.fama >= 1 ? n : p).push(v); });
    quandoPronta(function () {
      mappa.getSource('piccoli').setData(raccolta(p));
      mappa.getSource('noti').setData(raccolta(n));
      mappa.getSource('curati').setData(raccolta(c));
      mappa.getSource('densita').setData(raccolta(mondo === 'prod' ? filtrate.filter(function (v) { return V.PRODUTTORI[v.cat]; }) : []));
    });
    aggiornaElenco();
    var qualcosa = filtri.testo || filtri.paese || filtri.finoA < 9999 || mieiScelta || $('solo-noti').checked || $('solo-visite').checked ||
      $('solo-bio').checked || $('solo-sito').checked || $('solo-premi').checked || $('solo-contatti').checked ||
      $('solo-ristorante').checked || $('solo-alloggio').checked || $('solo-aperte').checked ||
      V.CATEGORIE.some(function (k) { return filtri.categorie[k.id] === false; }) || V.EPOCHE.some(function (k) { return filtri.epoche[k.id] === false; });
    $('azzera').hidden = !qualcosa;
  }
  function aggiornaElenco() {
    var lista = filtrate;
    if ($('solo-vista').checked && mappa) {
      var b = mappa.getBounds();
      lista = lista.filter(function (v) { return b.contains([v.lon, v.lat]); });
    }
    if (vicino) {
      lista = lista.filter(function (v) { return V.PRODUTTORI[v.cat]; }).map(function (v) { v.dist = V.distanzaKm(vicino.lat, vicino.lon, v.lat, v.lon); return v; })
        .sort(function (a, b) { return a.dist - b.dist; });
    } else lista = V.ordina(lista);
    $('conta').textContent = V.migliaia(lista.length);
    var h = lista.slice(0, mostrate).map(function (v) {
      return '<li><button type="button" data-id="' + v.id + '">' + Disegni.icona(v.cat, V.categoria(v.cat).colore) + '<span><strong>' + S(N(v)) +
        '</strong><small>' + S(sottotitolo(v)) + (vicino ? ' · ' + Vicino.scriviKm(v.dist, lingua()) : '') + '</small></span></button></li>';
    }).join('');
    if (!lista.length) h = '<li class="vuoto">' + S(tr('Nessuna voce con questi filtri.')) + '</li>';
    else if (lista.length > mostrate) h += '<li><button type="button" class="ancora" data-ancora="1">' + S(tr('Mostrane altri')) + '</button></li>';
    $('elenco').innerHTML = h;
  }
  $('elenco').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.getAttribute('data-ancora')) { mostrate += 120; aggiornaElenco(); return; }
    apriScheda(Number(b.getAttribute('data-id')), true);
  });

  function disegnaChips() {
    var c = V.conta(voci);
    $('categorie').innerHTML = V.CATEGORIE.map(function (k) {
      if (!c.perCat[k.id]) return '';
      return '<button type="button" class="chip' + (filtri.categorie[k.id] === false ? '' : ' attivo') + '" data-cat="' + k.id + '" aria-pressed="' + (filtri.categorie[k.id] !== false) +
        '" title="' + S(tr(k.descr)) + '"><i style="background:' + k.colore + '"></i>' + Disegni.icona(k.id, k.colore) + S(tr(k.nome)) + ' <small>' + V.migliaia(c.perCat[k.id]) + '</small></button>';
    }).join('');
    $('epoche').innerHTML = V.EPOCHE.map(function (k) {
      return '<button type="button" class="chip' + (filtri.epoche[k.id] === false ? '' : ' attivo') + '" data-epoca="' + k.id + '" aria-pressed="' + (filtri.epoche[k.id] !== false) +
        '" title="' + S(tr(k.descr)) + '">' + S(tr(k.nome)) + ' <small>' + V.migliaia(c.perEpoca[k.id] || 0) + '</small></button>';
    }).join('');
    var q = { v: 0, s: 0, a: 0 };
    Object.keys(quaderno).forEach(function (id) { ['v', 's', 'a'].forEach(function (x) { if (quaderno[id] && quaderno[id][x] && perId[id]) q[x]++; }); });
    $('miei').innerHTML = [['v', '★ Da visitare'], ['s', '✓ Ci sono stato'], ['a', '🍷 Assaggiato']].map(function (x) {
      return '<button type="button" class="chip' + (mieiScelta === x[0] ? ' attivo' : '') + '" data-mio="' + x[0] + '" aria-pressed="' + (mieiScelta === x[0]) + '">' + S(tr(x[1])) + ' <small>' + q[x[0]] + '</small></button>';
    }).join('');
  }
  $('categorie').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]'); if (!b) return;
    var id = b.getAttribute('data-cat');
    filtri.categorie[id] = filtri.categorie[id] === false;
    disegnaChips(); aggiorna();
  });
  $('epoche').addEventListener('click', function (e) {
    var b = e.target.closest('[data-epoca]'); if (!b) return;
    var id = b.getAttribute('data-epoca');
    filtri.epoche[id] = filtri.epoche[id] === false;
    disegnaChips(); aggiorna();
  });
  $('miei').addEventListener('click', function (e) {
    var b = e.target.closest('[data-mio]'); if (!b) return;
    mieiScelta = mieiScelta === b.getAttribute('data-mio') ? '' : b.getAttribute('data-mio');
    disegnaChips(); aggiorna();
  });
  ['solo-noti', 'solo-visite', 'solo-bio', 'solo-sito', 'solo-premi', 'solo-contatti', 'solo-ristorante', 'solo-alloggio'].forEach(function (id) { $(id).addEventListener('change', aggiorna); });
  /* «aperte adesso» (29/12/2026): gli orari stanno in dati/orari.json, letto solo quando serve. Conta l'ora di questo apparecchio:
     si dice «aperta» solo per le cantine più o meno nello stesso fuso (come nella scheda), le altre non si sa e restano fuori */
  var orariTutti = null, aperteOra = null;
  function calcolaAperte() {
    aperteOra = {};
    var n = 0, lon = {};
    voci.forEach(function (v) { lon[v.id] = v.lon; });
    Object.keys(orariTutti || {}).forEach(function (id) {
      if (typeof Scoperte !== 'undefined' && Scoperte.apertaAdesso(orariTutti[id], lon[id]) === true) { aperteOra[id] = 1; n++; }
    });
    $('aperte-nota').textContent = tr('{n} cantine aperte in questo momento, fra quelle con un orario scritto e nel tuo fuso orario. Gli orari vengono da OpenStreetMap: controlla prima di partire.', { n: V.migliaia(n) });
  }
  $('solo-aperte').addEventListener('change', function () {
    $('aperte-nota').hidden = !this.checked;
    if (!this.checked) return aggiorna();
    if (orariTutti) { calcolaAperte(); return aggiorna(); }
    $('aperte-nota').textContent = tr('Carico…');
    fetch('dati/orari.json?v=' + VERSIONE).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (d) {
      orariTutti = d; calcolaAperte(); aggiorna();
    });
  });
  $('solo-vista').addEventListener('change', aggiornaElenco);
  $('azzera').addEventListener('click', function () {
    filtri = { testo: '', categorie: {}, epoche: {}, finoA: 9999, paese: '' };
    mieiScelta = ''; vicino = null;
    if (vicinoAMe && vicinoAMe.togli) vicinoAMe.togli();   // via il pallino «Sei qui» e il messaggio
    $('cerca').value = ''; $('paese').value = ''; $('tempo').value = V.TAPPE.length - 1; $('tempo-valore').textContent = tr('oggi');
    ['solo-noti', 'solo-visite', 'solo-bio', 'solo-sito', 'solo-premi', 'solo-contatti', 'solo-ristorante', 'solo-alloggio', 'solo-aperte'].forEach(function (id) { $(id).checked = false; });
    $('aperte-nota').hidden = true;
    $('profilo-paese').hidden = true; $('luogo-stato').textContent = ''; $('tempo-fatto').textContent = '';
    segnaCercato(null);
    disegnaChips(); aggiorna();
  });

  /* ---------- ricerca ----------
     Scrivendo si filtra l'elenco (come prima); la tendina con bandierina è il pezzo comune del Metodo Atlanti (ricerca.js, 23/12/2026):
     cantine e vitigni insieme, poi città e paesi del mondo. Ricerca.collega gestisce frecce, Invio, Esc e il clic fuori. */
  var attesaCerca = null;
  $('cerca').addEventListener('input', function () {
    clearTimeout(attesaCerca);
    attesaCerca = setTimeout(function () {
      if (mondo === 'vit') { if (ganci.cerca) ganci.cerca($('cerca').value); return; }
      filtri.testo = $('cerca').value;
      aggiorna();
    }, 160);
    if (!$('cerca').value.trim()) segnaCercato(null);
  });
  /* il produttore scelto dalla ricerca: scheda aperta e puntina dorata con il nome */
  function scegliCercato(id) {
    var v = perId[id];
    apriScheda(id, true);
    if (v) segnaCercato(v.lon, v.lat, N(v));
    /* «Anelli sugli omonimi»: pezzo comune del Metodo Atlanti (omonimi.js): le altre cantine con lo stesso nome hanno un anello dorato */
    if (v && typeof Omonimi !== 'undefined') quandoPronta(function () { Omonimi.mostra(mappa, Omonimi.trova(voci, v, function (x) { return [N(x), x.nome]; })); });
  }
  function eVitigno(v) { return v && v.col !== undefined && v.cat === undefined; }
  function vociCerca() {
    var vt = ganci.vociVitigni ? ganci.vociVitigni() : [];
    return mondo === 'vit' ? vt : voci.concat(vt);
  }
  Ricerca.collega({
    casella: $('cerca'), tr: function (s) { return tr(s); }, lingua: lingua, voci: vociCerca,
    nomi: function (v) {
      if (eVitigno(v)) return ganci.nomiVitigno ? ganci.nomiVitigno(v) : [v.nome];
      return [N(v), v.nome].concat(v.alt ? String(v.alt).split(' | ') : []);
    },
    altro: function (v) {
      var iso = v.iso || '', l = [nomePaese(iso), Ricerca.nomePaese(iso, 'it')];
      if (eVitigno(v)) return l.concat([tr('vitigno'), 'vitigno']);
      return l.concat(v.k ? String(v.k).split(' ') : [], [tr(V.categoria(v.cat).nome || '')]);
    },
    fama: function (v) { return (v.fama || 0) + (eVitigno(v) ? 0.5 : 0); },
    nome: function (v) { return eVitigno(v) && ganci.nomeVitigno ? ganci.nomeVitigno(v) : N(v); },
    sigla: function (v) { return v.iso || ''; },
    sotto: function (v) { return [eVitigno(v) ? tr('vitigno') : '', v.iso ? nomePaese(v.iso) : ''].filter(Boolean).join(' · '); },
    scegli: function (v) {
      if (eVitigno(v)) { if (ganci.apriVitigno) ganci.apriVitigno(v.id, true); return; }
      scegliCercato(v.id);
    },
    vola: volaLuogo, nelMondo: true
  });

  /* ---------- un luogo del mondo (dalla tendina, OpenStreetMap) e puntina dorata ---------- */
  var segnoCercato = null;
  function segnaCercato(lon, lat, nome) {
    quandoPronta(function () {
      if (lon == null) { if (segnoCercato) segnoCercato.remove(); return; }
      if (!segnoCercato) {
        var el = document.createElement('div');
        el.className = 'cercato';
        el.innerHTML = '<span class="onda"></span><span class="onda due"></span><span class="punta"></span><span class="nome"></span>';
        segnoCercato = new maplibregl.Marker({ element: el, anchor: 'center' });
      }
      segnoCercato.getElement().querySelector('.nome').textContent = nome || '';
      segnoCercato.setLngLat([lon, lat]).addTo(mappa);
    });
  }
  /* luogo = { nome, lat, lon, limiti: [[ovest, sud], [est, nord]] o null }: la mappa ci va, e nel mondo dei produttori
     l'elenco mostra le cantine intorno, dalla più vicina */
  function volaLuogo(luogo) {
    if (!luogo) return;
    var nome = luogo.nome, lat = +luogo.lat, lon = +luogo.lon;
    if (mondo === 'prod') {
      filtri.testo = '';
      vicino = { lat: lat, lon: lon };
      $('luogo-stato').textContent = tr('Cantine intorno a {luogo}, dalla più vicina.', { luogo: nome });
      $('azzera').hidden = false;
      aggiorna();
    }
    segnaCercato(lon, lat, nome);
    quandoPronta(function () {
      var l = luogo.limiti;
      if (l && l[1][1] - l[0][1] < 40 && l[1][1] > l[0][1]) mappa.fitBounds(l, { padding: 40, maxZoom: 11, duration: 1800 });
      else mappa.flyTo({ center: [lon, lat], zoom: 9, duration: 1800 });
    });
  }

  /* ---------- paese ---------- */
  function riempiPaesi() {
    var sigle = Object.keys(paesi.cantine || {}).sort(function (a, b) { return nomePaese(a).localeCompare(nomePaese(b), lingua()); });
    $('paese').innerHTML = '<option value="">' + S(tr('Tutti i paesi')) + '</option>' + sigle.map(function (i) {
      return '<option value="' + S(i) + '"' + (filtri.paese === i ? ' selected' : '') + '>' + S(nomePaese(i)) + ' (' + V.migliaia(paesi.cantine[i]) + ')</option>';
    }).join('');
  }
  $('paese').addEventListener('change', function () {
    filtri.paese = $('paese').value;
    var b = $('profilo-paese');
    b.hidden = !(filtri.paese && paesi.profili[filtri.paese]);
    if (!b.hidden) b.textContent = tr('Il vino in {paese}: storia e numeri', { paese: nomePaese(filtri.paese) });
    aggiorna();
    var qui = filtrate.filter(function (v) { return V.PRODUTTORI[v.cat]; });
    if (filtri.paese && qui.length && mappa) {
      var b2 = new maplibregl.LngLatBounds();
      qui.forEach(function (v) { b2.extend([v.lon, v.lat]); });
      quandoPronta(function () { mappa.fitBounds(b2, { padding: 60, maxZoom: 8, duration: 1400 }); });
    }
  });
  $('profilo-paese').addEventListener('click', function () { apriPaese(filtri.paese); });

  /* ---------- viaggio nel tempo ---------- */
  var orologio = null;
  function impostaTempo(i) {
    $('tempo').value = i;
    filtri.finoA = V.TAPPE[i];
    $('tempo-valore').textContent = filtri.finoA >= 9999 ? tr('oggi') : annoTesto({ anno: filtri.finoA });
    var fatto = '';
    if (filtri.finoA < 9999) {
      var prima = i > 0 ? V.TAPPE[i - 1] : -Infinity;
      var ev = voci.filter(function (v) { return v.cat === 'storia' && v.anno > prima && v.anno <= filtri.finoA; }).sort(function (a, b) { return b.anno - a.anno; })[0];
      if (ev) fatto = annoTesto(ev) + ': ' + N(ev);
    }
    $('tempo-fatto').textContent = fatto;
    aggiorna();
  }
  $('tempo').addEventListener('input', function () { impostaTempo(Number($('tempo').value)); });
  $('tempo-via').addEventListener('click', function () {
    if (orologio) { clearInterval(orologio); orologio = null; $('tempo-via').setAttribute('aria-pressed', 'false'); $('tempo-via').textContent = tr('▶ Fai scorrere i secoli'); return; }
    $('tempo-via').setAttribute('aria-pressed', 'true'); $('tempo-via').textContent = tr('❚❚ Ferma');
    if (Number($('tempo').value) >= V.TAPPE.length - 1) impostaTempo(0);
    orologio = setInterval(function () {
      var i = Number($('tempo').value) + 1;
      impostaTempo(i);
      if (i >= V.TAPPE.length - 1) $('tempo-via').click();
    }, 1700);
  });

  /* ---------- scheda ---------- */
  function caricaScheda(v) {
    if (!V.PRODUTTORI[v.cat] && v.cat !== 'reg') return Promise.resolve(extra[v.id] || {});
    var f = V.fileScheda(v.id, perFile);
    if (!schedeFile[f]) schedeFile[f] = fetch('dati/schede/' + f + '.json?v=' + VERSIONE).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
    return schedeFile[f].then(function (d) { return d[v.id] || {}; });
  }
  function riga(dt, dd) { return dd ? '<dt>' + S(tr(dt)) + '</dt><dd>' + dd + '</dd>' : ''; }
  /* un sito che non risponde più (strumenti/controlla_siti.py, due visite a distanza di tempo): l'indirizzo senza collegamento e la data */
  function dataControllo(q) {
    var d = q ? new Date(q + 'T12:00:00') : null;
    return d && !isNaN(d) ? d.toLocaleDateString(lingua(), { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  }
  function sitoMorto(m) {
    if (!m || !m.u) return '';
    var data = dataControllo(m.d);
    return '<span class="sito-morto">' + S(String(m.u).replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')) + '</span> <small>' +
      S(tr('sito non più attivo (controllato il {data})', { data: data })) + '</small>';
  }
  function avvisoSito(s) {
    var testo = s && s.sito && { certificato: 'aprendolo, il browser può avvisare che il certificato di sicurezza del sito non è valido',
      errore: 'al momento il sito mostra un errore tecnico (controllato il {data})' }[s.sito_avviso];
    return testo ? ' <small class="sito-avviso">' + S(tr(testo, { data: dataControllo(s.sito_avviso_d) })) + '</small>' : '';
  }
  function link(u, testo) { u = V.indirizzoSicuro(u); return u ? '<a href="' + S(u) + '" target="_blank" rel="noopener noreferrer">' + S(testo || u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')) + '</a>' : ''; }
  function fonti(l) {
    if (!l || !l.length) return '';
    return '<h3>' + S(tr('Fonti')) + '</h3><ul class="fonti">' + l.map(function (f) { return '<li>' + (link(f.u, f.t) || S(f.t)) + '</li>'; }).join('') + '</ul>';
  }
  function lista(titolo, l) { return l && l.length ? '<h3>' + S(tr(titolo)) + '</h3><ul>' + l.map(function (x) { return '<li>' + S(x) + '</li>'; }).join('') + '</ul>' : ''; }
  function dubbio(c) {
    return c && (c.incerto || c.nota) ? '<p class="dubbio"><strong>' + S(tr(c.incerto ? 'Dato discusso.' : 'Nota.')) + '</strong> ' + S(c.nota || tr('Le fonti non sono concordi.')) + '</p>' : '';
  }
  /* il revisore di categoria: in quali lingue la scheda è stata messa a confronto, e con quale esito */
  var ESITI_REV = { concordi: 'le fonti nelle varie lingue concordano', corretta: 'scheda corretta dopo il confronto', 'da rivedere': 'da rivedere',
    'differenze fra le lingue': 'le fonti nelle varie lingue non dicono la stessa cosa', 'errore nella scheda': 'il revisore ha trovato un punto da correggere',
    'senza pagine': 'nessuna pagina in altre lingue con cui confrontarla', 'senza confronto': 'non è stato possibile confrontarla con altre fonti' };
  function revisione(c) {
    var r = c && c.rev;
    if (!r) return '';
    var lingue = (r.l || []).join(', ').toUpperCase();
    return '<div class="revisione"><h3>' + S(tr('Revisore di categoria')) + '</h3><p>' +
      (lingue ? S(tr('Lingue confrontate: {l}.', { l: lingue })) + ' ' : '') + '<strong>' + S(tr('Esito:')) + '</strong> ' + S(tr(ESITI_REV[r.e] || r.e)) + '.' +
      (r.dice ? '<br>' + S(r.dice) : '') + '</p>' +
      (r.f && r.f.length ? '<ul class="fonti">' + r.f.map(function (f) { return '<li>' + (link(f.u, f.t) || S(f.t)) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
  }
  /* la verifica storica: quanti dati della scheda sono stati ricontrollati sulle fonti storiche, e con quale esito */
  var TIPI_FONTE = { doc: 'Documento d\'epoca', arc: 'Archivio', reg: 'Registro dei beni culturali', stu: 'Studio o libro', ente: 'Ente pubblico',
    sta: 'Stampa di settore', cant: 'Sito della cantina', wiki: 'Wikipedia', alt: 'Altra fonte' };
  function verificaStorica(c) {
    var x = c && c.vs;
    if (!x || !x.n) return '';
    var voci = [['ok', '✓', 'Confermati: {n}'], ['corr', '✎', 'Corretti: {n}'], ['inc', '?', 'Discussi fra le fonti: {n}'], ['via', '✕', 'Tolti perché non confermati da altre fonti: {n}']]
      .filter(function (y) { return x[y[0]]; }).map(function (y) { return '<li class="vs-' + y[0] + '"><b aria-hidden="true">' + y[1] + '</b>' + S(tr(y[2], { n: x[y[0]] })) + '</li>'; }).join('');
    return '<div class="verifica-storica">' + titoloDisegnato('lente', tr('Verifica sulle fonti storiche')) +
      '<p>' + S(tr(x.sc ? 'Controllo di dicembre 2026: {n} dati storici di questa scheda confrontati con il sito della cantina; non sono state trovate fonti indipendenti.'
        : 'Controllo di dicembre 2026: {n} dati storici di questa scheda confrontati con fonti storiche e indipendenti.', { n: x.n })) + '</p>' +
      (voci ? '<ul class="vs-esiti">' + voci + '</ul>' : '') +
      (x.f && x.f.length ? '<details><summary>' + S(tr('Fonti consultate nella verifica ({n})', { n: x.f.length })) + '</summary><ul class="fonti">' + x.f.map(function (f) {
        return '<li><span class="tipo-fonte">' + S(tr(TIPI_FONTE[f.k] || TIPI_FONTE.alt)) + '</span> ' + (link(f.u, f.t) || S(f.t)) + '</li>';
      }).join('') + '</ul></details>' : '') + '</div>';
  }
  /* «Segnala un errore» (punto 19 della dotazione, 23/12/2026): apre una mail già pronta con atlante, scheda, link e lingua,
     all'indirizzo comune a tutti gli atlanti; l'indirizzo non è scritto intero in chiaro (meno spam) */
  function indirizzoSegnalazioni() { return ['earthandbeyond.problems', 'gmail.com'].join('@'); }
  function mailSegnalazione(titolo, link) {
    var oggetto = tr('Errore nell\'Atlante del Vino: {nome}', { nome: titolo });
    var corpo = tr('Atlante del Vino') + '\n' + tr('Scheda') + ': ' + titolo + '\n' + link + '\n' + tr('Lingua dell\'app') + ': ' + (typeof Lingue !== 'undefined' ? Lingue.NOMI[lingua()] : lingua()) +
      '\n\n' + tr('Che cosa è sbagliato?') + '\n\n';
    return 'mailto:' + indirizzoSegnalazioni() + '?subject=' + encodeURIComponent(oggetto) + '&body=' + encodeURIComponent(corpo);
  }
  function bottoneSegnala(titolo, frammento) {
    return '<a class="bottone-piccolo" data-segnala="1" href="' + S(mailSegnalazione(titolo, location.origin + location.pathname + '#' + frammento)) + '">✉️ ' + S(tr('Segnala un errore')) + '</a>';
  }
  function avvisoLingua(testo) { return lingua() === 'it' || (typeof Lingue !== 'undefined' && Lingue.datiPronti() && (testo == null || Lingue.haDato(testo))) ? '' : '<p class="avviso-lingua">' + S(tr('Questa scheda è stata scritta in italiano.')) + '</p>'; }
  var PROFILI = { storica: 'Tenuta storica', rinomata: 'Produttore rinomato', artigiano: 'Piccolo artigiano', nuova: 'Cantina nuova', grande_gruppo: 'Grande gruppo',
    cooperativa: 'Cooperativa', spumanti: 'Casa spumantistica', monastero: 'Monastero o abbazia' };
  var TIPI_LUOGO = { unesco: 'Patrimonio mondiale UNESCO', unesco_immateriale: 'Patrimonio immateriale UNESCO', museo: 'Museo del vino', primato: 'Primato', vigneto: 'Vigneto storico' };

  /* la scheda aperta sta nell'indirizzo (#id=… o #vitigno=…): dopo una ricarica, anche quella fatta da versione.js, torna da sola.
     replaceState non fa partire hashchange e non riempie la cronologia */
  function segnaIndirizzo(h) {
    try {
      var ora = location.hash.replace(/^#/, ''), nuovo = h || '';
      if (ora === nuovo || (!nuovo && !/^(id|vitigno)=\d+$/.test(ora))) return;   // un altro indirizzo (una sfida) si lascia stare finché non si apre una scheda
      history.replaceState(history.state, '', nuovo ? '#' + nuovo : location.pathname + location.search);
    } catch (e) {}
  }
  /* «Ascolta la scheda»: pezzo comune (voce.js), con la voce del dispositivo; legge il titolo e i testi con la classe «da-leggere» */
  function localeVoce() { return { it: 'it-IT', en: 'en-GB', es: 'es-ES', fr: 'fr-FR', ca: 'ca-ES' }[lingua()] || lingua(); }
  var voceScheda = typeof Voce !== 'undefined' ? Voce.collega({ radice: $('scheda-corpo'), selettore: 'h2, .da-leggere', tr: function (t) { return tr(t); }, locale: localeVoce }) : null;
  function apriScheda(id, vola) {
    if (voceScheda) voceScheda.ferma();
    var v = perId[id];
    if (!v) return;
    if (mondo !== 'prod') impostaMondo('prod');
    if (ganci.chiudiVitigno) ganci.chiudiVitigno();
    aperta = v; segnaIndirizzo('id=' + id);
    $('numeri').hidden = true;
    $('scheda').hidden = false;
    $('app').classList.remove('aperto');
    $('scheda-corpo').innerHTML = '<p class="etichetta">' + S(tr('Carico…')) + '</p><h2>' + S(N(v)) + '</h2>';
    quandoPronta(function () {
      mappa.getSource('scelto').setData(raccolta([v]));
      if (vola) mappa.flyTo({ center: [v.lon, v.lat], zoom: Math.max(mappa.getZoom(), v.cat === 'reg' ? 7 : 11), duration: 1600 });
    });
    caricaScheda(v).then(function (s) { if (aperta === v) disegnaScheda(v, s); });
  }
  /* le cantine storiche: racconto, linea del tempo, luogo, persone, prova della data, curiosità */
  function titoloDisegnato(icona, testo) { return '<h3 class="con-icona">' + Disegni.icona(icona) + '<span>' + S(testo) + '</span></h3>'; }
  function approfondimento(c, nomi) {
    if (!c || !(c.storia || c.cronologia || c.evoluzione || c.eventi)) return '';
    var h = '<section class="approfondimento">' + Disegni.fregio();
    if (c.storia) h += titoloDisegnato('libro', tr('La storia')) + '<div class="racconto">' + paragrafi(c.storia, nomi) + '</div>';
    if (c.cronologia && c.cronologia.length) h += titoloDisegnato('tempo', tr('Le tappe')) + '<ol class="tappe">' + c.cronologia.map(function (x) {
      return '<li><time>' + S(annoTesto({ anno: x.anno })) + '</time><span>' + S(x.fatto) + '</span></li>';
    }).join('') + '</ol>';
    /* come è cambiata nei secoli, un'epoca per volta, e i fatti fuori dal comune */
    if (c.evoluzione && c.evoluzione.length) h += titoloDisegnato('reg', tr('L\'evoluzione nel tempo')) + '<ol class="epoche">' + c.evoluzione.map(function (x) {
      return '<li><strong>' + S(x.periodo) + '</strong><p>' + S(x.testo) + '</p></li>';
    }).join('') + '</ol>';
    if (c.eventi && c.eventi.length) h += titoloDisegnato('lampo', tr('Eventi speciali')) + '<div class="eventi">' + c.eventi.map(function (x) {
      return '<article><time>' + S(annoTesto({ anno: x.anno })) + '</time><div><strong>' + S(x.titolo) + '</strong><p>' + S(x.fatto) + '</p></div></article>';
    }).join('') + '</div>';
    if (c.cantina) h += titoloDisegnato('botte', tr('Il luogo e le cantine')) + '<div class="luogo-cantina">' + Disegni.botti() + '<p>' + S(c.cantina) + '</p></div>';
    if (c.personaggi && c.personaggi.length) h += titoloDisegnato('persona', tr('Le persone')) + '<ul class="persone">' + c.personaggi.map(function (x) {
      return '<li><b aria-hidden="true">' + S(iniziali(x.nome)) + '</b><span><strong>' + S(x.nome) + '</strong>' + S(x.ruolo || '') + '</span></li>';
    }).join('') + '</ul>';
    if (c.documento) h += titoloDisegnato('documento', tr('Quanto è solida la data')) + '<p class="pergamena">' + S(c.documento) + '</p>';
    if (c.curiosita && c.curiosita.length) h += titoloDisegnato('lampo', tr('Curiosità')) + '<ul class="curiosita">' + c.curiosita.map(function (x) { return '<li>' + S(x) + '</li>'; }).join('') + '</ul>';
    return h + '</section>';
  }
  function iniziali(nome) {
    var p = String(nome || '').replace(/\(.*?\)/g, '').split(/\s+/).filter(function (x) { return /^[A-ZÀ-ÖØ-ÝŠŽČ]/.test(x); });
    return p.length ? (p[0].charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')) : '❦';
  }
  /* un racconto lungo si legge meglio a capoversi: si divide ogni tre-quattro frasi */
  function paragrafi(testo, nomi) {
    var parole = String(testo).split(/\s+/), frasi = [], f = [], out = [];
    parole.forEach(function (w, i) {
      f.push(w);
      var fine = /[.!?…][»”")]*$/.test(w) && w.replace(/[^A-Za-zÀ-ÿ0-9]/g, '').length > 2 && !/\.[A-Za-z]\.$/.test(w);
      if (i === parole.length - 1 || (fine && /^[«"“(]?[A-ZÀ-Ý0-9]/.test(parole[i + 1]))) { frasi.push(f.join(' ')); f = []; }
    });
    while (frasi.length) out.push(frasi.splice(0, frasi.length < 5 ? frasi.length : 3).join(' '));
    return out.map(function (x) { return '<p>' + V.proteggiNomi(x, nomi) + '</p>'; }).join('');
  }

  /* «Tutto su questo posto» (posto.js): le parti scelte per le cantine.
     Attenzione: Open-Meteo è gratuito solo per uso non commerciale: prima di vendere l'Atlante togliere 'meteo' o prendere il piano a pagamento */
  var PARTI_POSTO = ['guida', 'meteo', 'sito', 'strada', 'webcam'];
  function datiPosto(v, s) {
    return { lat: v.lat, lon: v.lon, nome: N(v), qid: s.wd, sito: V.indirizzoSicuro(s.sito) ? s.sito : '',
      sedia: s.ruote === 'si' ? 'si' : s.ruote === 'no' ? 'no' : s.ruote ? 'aiuto' : '' };
  }
  function disegnaScheda(v, s) {
    var testoIt = (s.cur || s).testo, s0 = s;
    s = D(s);
    var k = V.categoria(v.cat), c = s.cur || (V.PRODUTTORI[v.cat] || v.cat === 'reg' ? null : s), h = '';
    var c0 = s0.cur || (V.PRODUTTORI[v.cat] || v.cat === 'reg' ? null : s0);
    /* i vitigni si mostrano tradotti, ma la scheda del vitigno si cerca con il nome originale */
    function uveLink(tradotte, originali) {
      return (tradotte || []).map(function (n, i) {
        var o = (originali || [])[i] || n, vt = ganci.trovaVitigno && (ganci.trovaVitigno(o) || ganci.trovaVitigno(n));
        return vt ? '<button type="button" class="vai" data-vit="' + vt.id + '">' + S(n) + '</button>' : S(n);
      }).join(', ');
    }
    h += '<div id="foto-posto"></div><div class="testata-scheda">' + Disegni.copertina(Disegni.tipoDi(v.cat, v.anno, c && c.categoria, v.iso), v.id) + '</div>';
    h += '<p class="etichetta">' + Disegni.icona(v.cat, k.colore) + S(tr(k.nome)) + (v.fama >= 3 ? ' <span class="sigillo">' + S(tr('Scheda dell\'Atlante')) + '</span>' : '') + '</p>';
    /* nomi propri che il traduttore del browser non deve toccare, nel titolo e dentro i testi (Metodo Atlanti, punto 3) */
    var nomiScheda = [v.nome, N(v), c && c.comune, c && c.zona];
    h += '<h2>' + V.nomeProtetto(N(v)) + '</h2>';
    var dove = [c && c.comune, c && c.zona, c && c.regione, c && c.origine_luogo, c && c.luogo, nomePaese(v.iso)].filter(Boolean);
    h += '<p class="dove">' + bandiera(v.iso) + S(dove.filter(function (x, i) { return dove.indexOf(x) === i; }).join(' · ')) + '</p>';
    /* territori contesi: il paese è quello scritto dalle fonti, ma il punto sta in una zona contesa e lo diciamo */
    if (s && s.conteso) h += '<p class="nota conteso">' + S(tr('Zona contesa: {zona}', { zona: tr(s.conteso) })) + '</p>';
    if (V.PRODUTTORI[v.cat] && typeof Scoperte !== 'undefined' && Scoperte.affidabilita) h += Scoperte.affidabilita('prod', v, s);
    h += '<div class="azioni">' + [['v', '★ Da visitare'], ['s', '✓ Ci sono stato'], ['a', '🍷 Assaggiato']].map(function (x) {
      var si = quaderno[v.id] && quaderno[v.id][x[0]];
      return '<button type="button" class="bottone-piccolo" data-quaderno="' + x[0] + '" aria-pressed="' + !!si + '">' + S(tr(x[1])) + '</button>';
    }).join('') + (V.PRODUTTORI[v.cat] ? '<span class="posto-giro" data-id="' + v.id + '"></span>' : '') + '</div><div class="posto-nota" data-chiave="' + v.id + '"></div>';
    if (c && c.testo) h += avvisoLingua(testoIt) + (voceScheda ? voceScheda.bottone() : '') + '<p class="da-leggere">' + V.proteggiNomi(c.testo, nomiScheda) + '</p>';
    /* i testi delle schede li scrive un'IA che legge le fonti: lo si dice nella scheda, non solo nella pagina delle fonti (Metodo Atlanti, punto 4) */
    if (c && (c.testo || c.storia)) h += '<p class="nota nota-ia">' + S(tr('Testo scritto con l\'intelligenza artificiale, non ancora riletto da un esperto.')) + '</p>';
    var lungo = V.PRODUTTORI[v.cat] || v.cat === 'luoghi' ? approfondimento(c, nomiScheda) : '';   // con il racconto nostro, Wikipedia viene dopo
    if (!lungo) h += '<div id="wiki-posto"></div>';
    h += dubbio(c);
    var d = '', recapiti = '', dopo = '';
    if (V.PRODUTTORI[v.cat]) {
      d += riga('Fondazione', typeof v.anno === 'number' ? S((c && c.anno_testo) || annoTesto(v)) + ' <small>(' + S(tr(V.epocaDi(v.anno).nome)) + ')</small>' : '');
      if (s.anno_discorde) d += riga('Secondo Wikidata', S(String(s.anno_discorde)));
      d += riga('Profilo', c && c.categoria ? S(tr(PROFILI[c.categoria] || c.categoria)) : '');
      if (c && c.proprieta) d += riga('Proprietà', S(c.proprieta));
      else if ((s.padroni || []).length) d += riga('Proprietari, anche del passato (da Wikidata)', S(s.padroni.join(', ')));
      if (s.chiusa) d += riga('Attività', S(tr('cessata nel {anno}', { anno: s.chiusa })));
      if (s.conduce && !(c && c.proprieta)) d += riga('Chi la conduce', S(s.conduce));
      d += riga('Vigneti', (c && c.ettari) || s.ettari ? V.numero((c && c.ettari) || s.ettari, 1) + ' ' + S(tr('ettari')) : '');
      d += riga('Bottiglie l\'anno', (c && c.bottiglie_anno) || s.bottiglie ? V.migliaia((c && c.bottiglie_anno) || s.bottiglie) : '');
      d += riga('Enologo', S(c && c.enologo));
      d += riga('Fondatori', S((s.fondatori || []).join(', ')));
      d += riga('Dipendenti', s.dipendenti ? V.migliaia(s.dipendenti) : '');
      var uve = (c && c.vitigni) || s.vitigni;
      d += riga('Vitigni', uve ? uveLink(uve, (c0 && c0.vitigni) || s0.vitigni) : '');
      d += riga('Zona vinicola', S(s.zona_vino));
      if (s.comune_ric) d += riga('Comune amministrativo', S(s.comune_ric));
      if (v.fl & 4) d += riga('Coltivazione', S(tr('segnalata come biologica')));
      var rec = '';
      rec += riga('Indirizzo', S(s.ind));
      rec += riga('Orari', s.orari ? S((s.ot && s.ot[lingua()]) || V.orariLeggibili(s.orari, lingua())) +
        (typeof Scoperte !== 'undefined' && Scoperte.orarioOggi ? '<br>' + Scoperte.orarioOggi(s.orari, v.lon) : '') : '');
      rec += riga('Telefono', s.tel ? (V.telefono(s.tel) ? '<a href="tel:' + S(V.telefono(s.tel)) + '">' + S(s.tel) + '</a>' : S(s.tel)) : '');
      rec += riga('Posta elettronica', V.posta(s.email, s.sito) ? '<a href="mailto:' + S(V.posta(s.email, s.sito)) + '">' + S(V.posta(s.email, s.sito)) + '</a>' : '');
      rec += riga('Sito ufficiale', (link(V.indirizzoSicuro(s.sito) ? s.sito : (/^https?:\/\//i.test(s.email || '') ? s.email : '')) + avvisoSito(s)) || sitoMorto(s.sito_morto));
      var soc = [link(V.paginaSociale(s.fb, 'https://www.facebook.com/'), 'Facebook'), link(V.paginaSociale(s.ig, 'https://www.instagram.com/'), 'Instagram')].filter(Boolean);
      rec += riga('Pagine sociali', soc.join(' · '));
      rec += riga('Visite', S((c && typeof c.visite === 'string' && c.visite) || ((v.fl & 2) ? tr(s.assaggi ? 'accoglie visitatori, con assaggi' : 'risulta aperta ai visitatori') : '')));
      /* servizi segnati dai volontari di OpenStreetMap (costruisci.py servizi_osm): solo ciò che è scritto */
      var SERVIZI = { vendita: 'vendita diretta', ristorante: 'ristorante', bar: 'bar o caffè', alloggio: 'si può dormire', aperto: "tavoli all'aperto", wifi: 'wifi', carte: 'carte di pagamento accettate' };
      rec += riga('Servizi', (s.servizi || []).filter(function (x) { return SERVIZI[x]; }).map(function (x) { return S(tr(SERVIZI[x])); }).join(' · '));
      rec += riga('In sedia a rotelle', s.ruote ? S(tr(s.ruote === 'si' ? 'accessibile' : s.ruote === 'no' ? 'non accessibile' : 'accessibile in parte')) : '');
      if (rec) recapiti = '<h3>' + S(tr('Recapiti e visite')) + '</h3><dl>' + rec + '</dl>';
    } else if (v.cat === 'storia') {
      d += riga('Quando', S(c.anno_testo || annoTesto(v)));
      d += riga('Studiosi di riferimento', S((c.studiosi || []).join(', ')));
      if (c.verifica) {
        var ESITI = { confermato: 'Confermato da fonti indipendenti', corretto: 'Corretto dopo il confronto con le fonti', discusso: 'Gli storici non sono d\'accordo', 'non verificabile': 'Non è stato possibile verificarlo su fonti indipendenti' };
        dopo += '<div class="verifica"><h3>' + S(tr('Verifica storica')) + '</h3><p><strong>' + S(tr(ESITI[c.verifica.esito] || c.verifica.esito)) + '.</strong> ' + S(c.verifica.dice || '') + '</p>' +
          (c.verifica.fonti && c.verifica.fonti.length ? '<ul class="fonti">' + c.verifica.fonti.map(function (f) { return '<li>' + (link(f.u, f.t) || S(f.t)) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
      }
    } else if (v.cat === 'luoghi') {
      d += riga('Che cos\'è', S(tr(TIPI_LUOGO[c.tipo] || '')));
      d += riga('Anno', S(c.anno_testo || annoTesto(v)));
      if (c.tipo === 'vigneto') {
        d += riga('Vigneti', c.ettari ? V.numero(c.ettari, 1) + ' ' + S(tr('ettari')) : '');
        d += riga('Vitigni', uveLink(c.vitigni, c0 && c0.vitigni));
      }
      d += riga('Sito ufficiale', link(c.sito));
    } else if (v.cat === 'leg') {
      var TIPI_LEG = { leggenda: 'Leggenda', 'storia locale': 'Storia locale', tradizione: 'Tradizione', personaggio: 'Personaggio', 'mito antico': 'Mito antico' };
      d += riga('Che cos\'è', S(tr(TIPI_LEG[c.tipo] || 'Storia locale')));
      d += riga('Quando', S(c.anno_testo || (typeof v.anno === 'number' ? annoTesto(v) : '')));
      d += riga('Vino o vitigno', S(c.vino_o_vitigno || ''));
      d += riga('Fonti lette in', S((c.lingue_lette || []).join(', ').toUpperCase()));
      if (c.che_cosa_e_documentato) dopo += '<div class="verifica"><h3>' + S(tr('Che cosa è documentato')) + '</h3><p>' + S(c.che_cosa_e_documentato) + '</p>' +
        (c.versioni ? '<p><strong>' + S(tr('Le versioni')) + ':</strong> ' + S(c.versioni) + '</p>' : '') + '</div>';
    } else if (v.cat === 'eventi') {
      d += riga('Che cos\'è', S(tr(TIPI_EVENTO[c.tipo] || 'Evento del vino')));
      d += riga('Per chi', S(tr(PUBBLICO_EVENTO[c.pubblico] || '')));
      d += riga('Richiamo', S(tr(LIVELLI_EVENTO[c.livello] || '')));
      d += riga('Quando', S(quandoEvento(c)));
      d += riga('Prossima edizione', S(prossimaEvento(c)));
      d += riga('Dove', S(c.luogo || ''));
      d += riga('Dal', S(c.anno_testo || annoTesto(v)));
      d += riga('Organizzatore', c.organizzatore ? '<span translate="no">' + S(c.organizzatore) + '</span>' : '');
      d += riga('In cifre', S(String(c.numeri || '').replace(/^[«“"„]\s*([\s\S]*?)\s*[»”"]$/, '$1')));   // alcuni ricercatori l'hanno scritto fra virgolette
      d += riga('Sito ufficiale', link(c.sito));
      dopo += '<p class="fonti evento-avviso">' + S(tr(c.sospeso ? 'Evento sospeso: prima di partire controlla il sito ufficiale.' : 'Le date cambiano ogni anno: prima di partire controlla il sito ufficiale.')) +
        (c.itinerante ? ' ' + S(tr('Evento itinerante: cambia città a ogni edizione; il punto sulla mappa è solo un riferimento.')) : '') + '</p>';
    } else if (v.cat === 'reg') {
      d += riga('Che cos\'è', S(tr(s.tipo === 'vigneto' ? 'Vigneto' : 'Regione vinicola o denominazione')));
      d += riga('Dal', annoTesto(v));
      d += riga('Sito ufficiale', (link(s.sito) + avvisoSito(s)) || sitoMorto(s.sito_morto));
    }
    if (d) h += '<dl>' + d + '</dl>';
    if (V.PRODUTTORI[v.cat]) h += '<div class="posto-zone" data-prod="' + v.id + '"' + (s.punto_comune ? ' data-circa="1"' : '') + '></div>';
    if (lungo) h += lungo + '<div id="wiki-posto"></div>';
    h += dopo;
    h += verificaStorica(c);
    h += revisione(c);
    if (V.PRODUTTORI[v.cat]) {
      /* premi, classificazioni, associazioni: ogni voce con chi la assegna */
      var ric = (s.ric || []).map(function (r) {
        var el = perElenco[r.e];
        return '<li>' + (el ? '<button type="button" class="vai" data-elenco="' + S(r.e) + '">' + S(D(el.nome)) + '</button>' : S(r.e)) + (r.l ? ': <strong>' + S(livello(r.l)) + '</strong>' : '') + (r.a ? ' (' + S(String(r.a)) + ')' : '') + '</li>';
      }).concat((c && c.premi || []).map(function (x) { return '<li>' + S(x) + '</li>'; }))
        .concat((s.premi_wd || []).map(function (x) { return '<li>' + S(x) + ' <small>(Wikidata)</small></li>'; }))
        .concat((s.soci_wd || []).map(function (x) { return '<li>' + S(tr('Fa parte di:')) + ' ' + S(x) + ' <small>(Wikidata)</small></li>'; }));
      if (ric.length) h += '<h3>' + S(tr('Premi, classificazioni e associazioni')) + '</h3><ul>' + ric.join('') + '</ul>';
      if (c) h += lista('Certificazioni', c.certificazioni);
      if (c && c.catalogo && c.catalogo.length) {
        h += '<h3>' + S(tr('I vini principali')) + '</h3><table class="tab"><tr><th>' + S(tr('Vino')) + '</th><th>' + S(tr('Tipo')) + '</th><th>' + S(tr('Denominazione e vitigni')) + '</th></tr>' +
          c.catalogo.slice(0, 10).map(function (x) { return '<tr><td>' + S(x.vino) + '</td><td>' + S(x.tipo || '') + '</td><td>' + S([x.denominazione, x.vitigni].filter(Boolean).join(' · ')) + '</td></tr>'; }).join('') + '</table>';
      }
      if (c) h += lista('Vini simbolo', c.vini_simbolo);
      if (s.vini_wd && s.vini_wd.length) h += '<h3>' + S(tr('Vini e marchi (da Wikidata)')) + '</h3><p>' + S(s.vini_wd.join(' · ')) + '</p>';
      h += recapiti;
      var est = V.collegamentiEsterni(v.nome, v.lat, v.lon);
      /* «Portami lì»: pezzo comune del Metodo Atlanti (portami.js); se il punto è solo il centro del comune il bottone non c'è (soloZona) */
      h += Portami.blocco({ lat: v.lat, lon: v.lon, nome: N(v), soloZona: !!s.punto_comune }, tr);
      /* «Prima di andare»: pezzo comune (avvertenze.js), vicino a «Portami lì»; luoghi fragili nell'Atlante del Vino: nessuno (strumenti/luoghi_fragili.json) */
      if (typeof Avvertenze !== 'undefined') h += Avvertenze.zona(s, tr) + Avvertenze.blocco(['luogo', 'vino'], tr);
      /* «Tutto su questo posto» (posto.js) e «Nei dintorni, dagli altri atlanti» (ponte.js): pezzi comuni del Metodo Atlanti,
         si riempiono dopo; non quando il punto è solo il centro del comune (meteo e dintorni sarebbero di un altro posto) */
      if (!s.punto_comune && typeof Posto !== 'undefined') h += Posto.blocco(datiPosto(v, s), { tr: tr, lingua: lingua(), parti: PARTI_POSTO });
      if (!s.punto_comune) h += '<div id="ponte" class="ponte"></div>';
      h += '<h3>' + S(tr('Fuori dall\'Atlante')) + '</h3><p class="esterni">' +
        (s.sito ? '<a class="bottone-piccolo" href="' + S(V.indirizzoSicuro(s.sito)) + '" target="_blank" rel="noopener noreferrer">' + S(tr('Catalogo sul sito ufficiale')) + '</a>' : '') +
        '<a class="bottone-piccolo" href="' + S(est.prezzi) + '" target="_blank" rel="noopener noreferrer">' + S(tr('Cerca i prezzi su Wine-Searcher')) + '</a>' +
        '<a class="bottone-piccolo" href="' + S(est.bevitori) + '" target="_blank" rel="noopener noreferrer">' + S(tr('Cosa ne dicono i bevitori (Vivino)')) + '</a>' +
        '<button type="button" class="bottone-piccolo" data-copia="' + v.id + '">' + S(tr(navigator.share ? 'Condividi questa scheda' : 'Copia il collegamento a questa scheda')) + '</button>' + bottoneSegnala(N(v), 'id=' + v.id) + '</p>' +
        (typeof PerScuola !== 'undefined' ? '<div class="cita-riga">' + PerScuola.bottoneCita(tr) + '</div>' : '') +   /* «Cita questa scheda»: pezzo comune (per_scuola.js) */
        '<p class="nota">' + S(tr('L\'Atlante non dà voti e non vende niente: per prezzi e opinioni rimanda a siti esterni, dove i giudizi sono scritti dagli utenti.')) + '</p>';
      /* «Scopri di più su» e «Correggi alla fonte»: pezzo comune del Metodo Atlanti (collegamenti.js) */
      if (typeof Collegamenti !== 'undefined') h += Collegamenti.app({ qid: s.wd, wikipedia: s.wiki, lat: v.lat, lon: v.lon, temi: [] }, tr, lingua()) +
        Collegamenti.correggi({ qid: s.wd, osm: s.osm, ritorna: true }, tr);   /* ritorna: il giro mensile rilegge davvero OpenStreetMap e Wikidata (aggiorna_fonti.FONTI) */
    }
    if (c) h += lista('Da sapere', c.fatti);
    if (c && c.a_memoria) h += '<p class="dubbio">' + S(tr('Parte di questa scheda non è stata riletta su una pagina aperta: va presa con prudenza.')) + '</p>';
    if (s.descr && V.descrizioneUtile(s.descr, v.nome)) h += '<p><em>' + S((s.dt && s.dt[lingua()]) || s.descr) + '</em></p>';   /* «dt»: la descrizione della cantina tradotta dall'Atlante */
    /* una bottiglia della cantina (Open Food Facts), quando in cima c'è già la foto del posto: fonte, licenza e pagina dai dati */
    if (s.bott && V.indirizzoSicuro(s.bott.u)) h += '<figure class="foto intera bottiglia"><img src="' + S(s.bott.u) + '" alt="' + S(tr('Una bottiglia della cantina')) + '" loading="lazy" onerror="this.parentNode.remove()">' +
      '<figcaption>' + S(tr('Una bottiglia della cantina')) + ' · ' + S(tr('Foto:')) + ' ' + (link(s.bott.p, s.bott.f + ' · ' + s.bott.l) || S(s.bott.f + ' · ' + s.bott.l)) + '</figcaption></figure>';
    if (v.cat === 'reg' || V.PRODUTTORI[v.cat]) h += '<div id="vicine-posto"></div>';
    h += fonti((c && c.fonti) || s.fonti);
    var orig = [];
    if (s.osm) orig.push(link('https://www.openstreetmap.org/' + s.osm, 'OpenStreetMap'));
    if (s.wd) orig.push(link('https://www.wikidata.org/wiki/' + s.wd, 'Wikidata'));
    if (s.osm && revisori && revisori.fonti && revisori.fonti.osm && revisori.fonti.osm.quando) orig.push(S(tr('recapiti letti il {data}', { data: String(revisori.fonti.osm.quando).slice(0, 10).split('-').reverse().join('/') })));
    if (orig.length) h += '<p class="fonti">' + S(tr('Dati di base:')) + ' ' + orig.join(' · ') + (s.punto_comune ? ' · ' + S(tr('posizione: centro del comune')) : '') + '</p>';
    else if (s.punto_comune) h += '<p class="fonti">' + S(tr('Posizione sulla mappa: centro del comune o della zona, non la cantina esatta.')) + '</p>';
    else if (s.punto_via) h += '<p class="fonti">' + S(tr('Posizione sulla mappa: la via o la località della cantina, non l\'edificio esatto.')) + '</p>';
    $('scheda-corpo').innerHTML = h;
    if (V.PRODUTTORI[v.cat] && !s.punto_comune) {
      if (typeof Posto !== 'undefined') Posto.collega($('scheda-corpo'), datiPosto(v, s), { tr: tr, lingua: lingua(), parti: PARTI_POSTO });
      if (typeof Ponte !== 'undefined' && $('ponte')) Ponte.collega({ contenitore: $('ponte'), tr: tr, lingua: lingua(), atlante: 'vino', raggio: 30, lat: v.lat, lon: v.lon });
    }
    $('scheda').scrollTop = 0;
    /* foto di un'altra raccolta libera (Open Food Facts): fonte, licenza e pagina stanno nei dati (foto_cred); una bottiglia si mostra intera */
    if (s.foto && s.foto_cred) mettiFoto(String(s.foto), s.foto_cred.f + ' · ' + s.foto_cred.l, s.foto_cred.p, s.foto_b);
    else if (s.foto) mettiFoto(String(s.foto).replace(/^http:/, 'https:') + '?width=960', 'Wikimedia Commons', String(s.foto).replace(/^http:/, 'https:'), s.foto_b);
    if (typeof PerScuola !== 'undefined') PerScuola.cita($('scheda-corpo') || document.body, { nome: N(v), atlante: tr('Atlante del Vino'), indirizzo: 'https://stefanokohtao.github.io/atlante-del-vino/#id=' + v.id, lingua: lingua() }, tr);
    if (s.wiki) caricaWikipedia(v, s);
    vicine(v);
  }
  function mettiFoto(src, credito, pagina, intera) {
    var p = $('foto-posto');
    if (!p || p.firstChild || !V.indirizzoSicuro(src)) return;
    p.innerHTML = '<figure class="foto' + (intera ? ' intera' : '') + '"><img src="' + S(src) + '" alt="" loading="lazy" onerror="this.parentNode.remove()"><figcaption>' + S(tr('Foto:')) + ' ' + (link(pagina, credito) || S(credito)) + '</figcaption></figure>';
    autoreFoto(src, pagina, credito, p.querySelector('figcaption'));
  }
  /* autore e licenza della singola foto, letti dalla pagina del file (extmetadata: Artist, LicenseShortName) e scritti sotto la foto
     come testo pulito (Metodo Atlanti, correzione 16). Se non si leggono resta il credito generico. */
  var decodifica = document.createElement('textarea');
  function testoPulito(t) {
    decodifica.innerHTML = String(t || '').replace(/<[^>]*>/g, ' ');   // textarea: legge i codici (&amp;…) senza eseguire niente
    return decodifica.value.replace(/\s+/g, ' ').trim();
  }
  function fileDellaFoto(src, pagina) {
    var u = String(src || ''), m = /Special:FilePath\/([^?#]+)/i.exec(u) || /Special:FilePath\/([^?#]+)/i.exec(String(pagina || ''));
    if (m) return { sito: 'commons.wikimedia.org', nome: decodeURIComponent(m[1]) };
    m = /^https:\/\/upload\.wikimedia\.org\/wikipedia\/([a-z-]+)\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^\/?#]+)/.exec(u);
    if (m) return { sito: m[1] === 'commons' ? 'commons.wikimedia.org' : m[1] + '.wikipedia.org', nome: decodeURIComponent(m[2]) };
    return null;
  }
  function autoreFoto(src, pagina, credito, dida) {
    var f = fileDellaFoto(src, pagina);
    if (!f || !dida) return;
    fetch('https://' + f.sito + '/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=extmetadata|url' +
      '&iiextmetadatafilter=Artist|LicenseShortName&iiextmetadatalanguage=en&titles=' + encodeURIComponent('File:' + f.nome.replace(/_/g, ' ')))
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        var pg = d && d.query && d.query.pages, k = pg && Object.keys(pg)[0], i = k && pg[k].imageinfo && pg[k].imageinfo[0];
        if (!i || !dida.isConnected) return;
        var m = i.extmetadata || {}, autore = testoPulito(m.Artist && m.Artist.value).slice(0, 80), licenza = testoPulito(m.LicenseShortName && m.LicenseShortName.value).slice(0, 40);
        if (!autore && !licenza) return;
        var dove = f.sito === 'commons.wikimedia.org' ? 'Wikimedia Commons' : credito;
        dida.innerHTML = S(tr('Foto:')) + ' ' + [autore, licenza].filter(Boolean).map(S).join(' · ') + ' · ' + (link(i.descriptionurl || pagina, dove) || S(dove));
      }).catch(function () {});
  }
  /* Il testo di Wikipedia si legge al momento, nella lingua dell'app se c'è, altrimenti in un'altra. */
  /* Quando Wikipedia non ha la voce nella lingua dell'app, la scheda porta la nostra traduzione (campo «wr», lingua d'origine «wl»). */
  function wikiTradotto(s) {
    var l = lingua(), t = s && s.wr && s.wr[l];
    if (!t || (s.wiki && s.wiki[l]) || !s.wl || !s.wiki || !s.wiki[s.wl]) return '';
    var pagina = 'https://' + s.wl + '.wikipedia.org/wiki/' + encodeURIComponent(String(s.wiki[s.wl]).replace(/ /g, '_'));
    return '<h3>' + S(tr('Da Wikipedia')) + '</h3><p class="avviso-lingua">' + S(tr('Traduzione dell\'Atlante dalla voce di Wikipedia in {lingua}', { lingua: s.wl.toUpperCase() })) + '</p>' +
      '<p>' + S(t) + '</p><p class="fonti">' + link(pagina, voceWiki(s.wl)) + ' (CC BY-SA)</p>';
  }
  /* il link dice in che lingua è la voce, quando non è quella scelta (correzione chiesta dal Metodo, 30/12/2026) */
  var LINGUE_WIKI = { it: 'Italiano', en: 'English', es: 'Español', fr: 'Français', ca: 'Català', de: 'Deutsch', pt: 'Português', nl: 'Nederlands', ja: '日本語', zh: '中文', ru: 'Русский',
    el: 'Ελληνικά', hu: 'Magyar', ro: 'Română', cs: 'Čeština', sl: 'Slovenščina', hr: 'Hrvatski', af: 'Afrikaans', sv: 'Svenska', pl: 'Polski', tr: 'Türkçe', ka: 'ქართული', bg: 'Български', uk: 'Українська', he: 'עברית', gl: 'Galego', eu: 'Euskara' };
  function voceWiki(l) {
    if (!l || l === lingua()) return tr('Leggi tutta la voce su Wikipedia');
    return tr('Leggi tutta la voce su Wikipedia ({lingua})', { lingua: LINGUE_WIKI[l] || String(l).toUpperCase() });
  }
  function caricaWikipedia(v, s) {
    var sc = V.scegliLingua(s.wiki, lingua());
    var nostro = wikiTradotto(s);
    if (nostro && $('wiki-posto')) $('wiki-posto').innerHTML = nostro;
    if (!sc) return;
    fetch('https://' + sc.lingua + '.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(sc.testo.replace(/ /g, '_')))
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (w) {
        if (!w || aperta !== v || !$('wiki-posto')) return;
        if (nostro) { if (w.thumbnail && w.thumbnail.source) mettiFoto(w.thumbnail.source, 'Wikipedia', w.content_urls && w.content_urls.desktop && w.content_urls.desktop.page); return; }
        var h = '';
        if (w.extract) {
          h += '<h3>' + S(tr('Da Wikipedia')) + '</h3>';
          if (sc.lingua !== lingua()) h += '<p class="avviso-lingua">' + S(tr('Testo disponibile in: {lingua}', { lingua: sc.lingua.toUpperCase() })) + '</p>';
          h += '<p>' + S(w.extract) + '</p><p class="fonti">' + link(w.content_urls && w.content_urls.desktop && w.content_urls.desktop.page, voceWiki(sc.lingua)) + ' (CC BY-SA)</p>';
        }
        $('wiki-posto').innerHTML = h;
        if (w.thumbnail && w.thumbnail.source) mettiFoto(w.thumbnail.source, 'Wikipedia', w.content_urls && w.content_urls.desktop && w.content_urls.desktop.page);
      }).catch(function () {});
  }
  function vicine(v) {
    var p = $('vicine-posto');
    if (!p) return;
    var l = voci.filter(function (x) { return x !== v && x.fama >= 2 && Math.abs(x.lat - v.lat) < 0.6 && Math.abs(x.lon - v.lon) < 0.9; })
      .map(function (x) { return { v: x, d: V.distanzaKm(v.lat, v.lon, x.lat, x.lon) }; }).filter(function (x) { return x.d < 40; })
      .sort(function (a, b) { return a.d - b.d; }).slice(0, 6);
    if (!l.length) return;
    p.innerHTML = '<h3>' + S(tr('Nei dintorni')) + '</h3><ul>' + l.map(function (x) {
      return '<li><button type="button" class="vai" data-id="' + x.v.id + '">' + S(N(x.v)) + '</button> <small>' + V.numero(x.d, 0) + ' km · ' + S(tr(V.categoria(x.v.cat).nome)) + '</small></li>';
    }).join('') + '</ul>';
  }
  $('scheda-corpo').addEventListener('click', function (e) {
    var b = e.target.closest('[data-quaderno]');
    if (b && aperta) {
      var x = b.getAttribute('data-quaderno');
      quaderno[aperta.id] = quaderno[aperta.id] || {};
      quaderno[aperta.id][x] = !quaderno[aperta.id][x];
      b.setAttribute('aria-pressed', String(quaderno[aperta.id][x]));
      try { localStorage.setItem('vino-quaderno', JSON.stringify(quaderno)); } catch (err) {}
      disegnaChips();
      if (mieiScelta) aggiorna();
      return;
    }
    var cp = e.target.closest('[data-copia]');
    if (cp) {
      var idc = Number(cp.getAttribute('data-copia'));
      var indirizzo = typeof Scoperte !== 'undefined' && Scoperte.indirizzo ? Scoperte.indirizzo('c', idc, perId[idc] ? perId[idc].fama : 0) : location.href.split('#')[0] + '#id=' + idc;
      var fatto = function () { cp.textContent = tr('Collegamento copiato'); };
      /* sul telefono si apre il pannello per condividere (messaggi, posta…); altrove si copia l'indirizzo */
      if (navigator.share) { navigator.share({ title: (aperta ? N(aperta) + ' · ' : '') + tr('Atlante del Vino'), url: indirizzo }).catch(function () {}); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(indirizzo).then(fatto, function () { location.hash = 'id=' + cp.getAttribute('data-copia'); });
      else location.hash = 'id=' + cp.getAttribute('data-copia');
      return;
    }
    var el = e.target.closest('[data-elenco]');
    if (el) { apriElenchi(el.getAttribute('data-elenco')); return; }
    var vt = e.target.closest('[data-vit]');
    if (vt) { if (ganci.apriVitigno) ganci.apriVitigno(Number(vt.getAttribute('data-vit')), true); return; }
    var a = e.target.closest('[data-id]');
    if (a) apriScheda(Number(a.getAttribute('data-id')), true);
  });
  $('chiudi').addEventListener('click', function () {
    if (voceScheda) voceScheda.ferma();
    $('scheda').hidden = true; aperta = null; segnaIndirizzo('');
    if (typeof Omonimi !== 'undefined' && mappa) Omonimi.togli(mappa);
    if (ganci.chiudiVitigno) ganci.chiudiVitigno();
    quandoPronta(function () { mappa.getSource('scelto').setData(vuoto()); });
  });

  /* ---------- approfondimenti: numeri, storia, paese, fonti ---------- */
  function apriPannello(html) {
    $('scheda').hidden = true;
    $('numeri').hidden = false;
    $('app').classList.remove('aperto');
    $('numeri-corpo').innerHTML = (html.indexOf('testata-pagina') === -1 ? Disegni.fregio() : '') + html;
    $('numeri').scrollTop = 0;
  }
  $('chiudi-numeri').addEventListener('click', function () { $('numeri').hidden = true; });
  function barre(righe, unita, dec) {
    var max = Math.max.apply(null, righe.map(function (r) { return r.n; }).concat([1e-9]));
    return righe.map(function (r) {
      var nome = r.paese ? '<button type="button" class="nome" data-paese="' + S(r.paese) + '">' + S(r.nome) + '</button>' :
        r.id ? '<button type="button" class="nome" data-id="' + r.id + '">' + S(r.nome) + '</button>' : '<span class="nome">' + S(r.nome) + '</span>';
      return '<div class="barra">' + nome + '<span class="pista"><i style="width:' + Math.max(1, Math.round(r.n / max * 100)) + '%"></i></span><span class="num">' +
        (r.testo || V.numero(r.n, dec == null ? 1 : dec)) + (unita ? ' ' + S(unita) : '') + '</span></div>';
    }).join('');
  }
  var MISURE = [
    { id: 'produzione_mhl', nome: 'Produzione di vino', unita: 'mln hl' }, { id: 'superficie_kha', nome: 'Superficie vitata', unita: 'mila ha' },
    { id: 'consumo_mhl', nome: 'Consumo', unita: 'mln hl' }, { id: 'export_mhl', nome: 'Esportazioni (volume)', unita: 'mln hl' },
    { id: 'export_mld_eur', nome: 'Esportazioni (valore)', unita: 'mld €' }
  ];
  var misura = 'produzione_mhl';
  function apriNumeri() {
    var c = V.conta(voci), prod = voci.filter(function (v) { return V.PRODUTTORI[v.cat]; });
    var h = '<h2>' + S(tr('Confronti e numeri')) + '</h2><p class="intro">' + S(tr('Il mondo del vino in cifre: i paesi, le epoche, i primati.')) + '</p>';
    h += '<div class="cifre">' + [[prod.length, tr('produttori sulla mappa')], [Object.keys(c.perPaese).length, tr('paesi')], [c.perCat.reg || 0, tr('regioni e vigneti')],
      [voci.filter(function (v) { return v.fama >= 3; }).length, tr('schede scritte per l\'Atlante')], [c.perCat.storia || 0, tr('tappe della storia')], [ganci.quantiVitigni ? ganci.quantiVitigni() : 0, tr('vitigni')]]
      .filter(function (x) { return x[0]; }).map(function (x) { return '<div class="cifra"><b>' + V.migliaia(x[0]) + '</b><span>' + S(x[1]) + '</span></div>'; }).join('') + '</div>';
    var prof = Object.keys(paesi.profili || {});
    if (prof.length) {
      var m = MISURE.filter(function (x) { return x.id === misura; })[0];
      h += '<h3>' + S(tr('I paesi del vino')) + '</h3><div class="linguette">' + MISURE.map(function (x) {
        return '<button type="button" class="bottone-piccolo" data-misura="' + x.id + '" aria-pressed="' + (x.id === misura) + '">' + S(tr(x.nome)) + '</button>';
      }).join('') + '</div>';
      if (paesi.mondo && typeof paesi.mondo[misura] === 'number') h += '<p class="intro">' + S(tr('Mondo:')) + ' <strong>' + V.numero(paesi.mondo[misura], 1) + ' ' + S(tr(m.unita)) + '</strong></p>';
      h += barre(prof.filter(function (i) { return typeof paesi.profili[i][misura] === 'number'; }).map(function (i) { return { nome: nomePaese(i), n: paesi.profili[i][misura], paese: i }; })
        .sort(function (a, b) { return b.n - a.n; }).slice(0, 30), tr(m.unita));
      if (paesi.fonte) h += '<p class="fonti">' + S(tr('Fonte:')) + ' ' + (link(paesi.fonte.url, paesi.fonte.titolo) || S(paesi.fonte.titolo || '')) + (paesi.fonte.anno_dati ? ' · ' + S(tr('dati {anno}', { anno: paesi.fonte.anno_dati })) : '') + '</p>';
    }
    h += '<h3>' + S(tr('Cantine sulla mappa, per paese')) + '</h3>' + barre(Object.keys(c.perPaese).map(function (i) { return { nome: nomePaese(i), n: c.perPaese[i], paese: i }; })
      .sort(function (a, b) { return b.n - a.n; }).slice(0, 25), '', 0);
    h += '<p class="nota">' + S(tr('Attenzione: questo numero dice quante cantine sono registrate nelle fonti aperte, non quante ne esistono. I paesi con più volontari di OpenStreetMap risultano più ricchi.')) + '</p>';
    h += '<h3>' + S(tr('Quando sono nate')) + '</h3>' + barre(V.EPOCHE.filter(function (e) { return e.id !== 'ignota'; }).map(function (e) { return { nome: tr(e.nome), n: c.perEpoca[e.id] || 0 }; }), '', 0);
    h += '<p class="nota">' + S(tr('Contano solo i produttori di cui le fonti registrano l\'anno di fondazione ({n}).', { n: V.migliaia(prod.filter(function (v) { return typeof v.anno === 'number'; }).length) })) + '</p>';
    h += '<h3>' + S(tr('I produttori più antichi ancora in attività')) + '</h3><table class="tab"><tr><th>' + S(tr('Anno')) + '</th><th>' + S(tr('Produttore')) + '</th><th>' + S(tr('Paese')) + '</th></tr>' +
      V.piuAntichi(voci, 30).map(function (v) { return '<tr><td class="n">' + S(annoTesto(v)) + '</td><td><button type="button" class="vai" data-id="' + v.id + '">' + S(v.nome) + '</button></td><td>' + S(nomePaese(v.iso)) + '</td></tr>'; }).join('') + '</table>';
    h += '<p class="nota">' + S(tr('Molte date antiche indicano la prima menzione della tenuta o dell\'abbazia, non l\'inizio documentato della produzione di vino: i dubbi sono spiegati nelle schede.')) + '</p>';
    var cz = revisori && revisori.completezza;
    if (cz && cz.produttori) {
      h += '<h3>' + S(tr('Quanto sono complete le schede dei produttori')) + '</h3>' + barre([['sito', 'Sito ufficiale'], ['indirizzo', 'Indirizzo'], ['telefono', 'Telefono'], ['visite', 'Aperte ai visitatori'],
        ['email', 'Posta elettronica'], ['orari', 'Orari'], ['pagine_sociali', 'Pagine sociali'], ['catalogo_o_vini', 'Vini o catalogo'], ['premi_o_classificazioni', 'Premi o classificazioni'], ['biologiche', 'Segnalate come biologiche']]
        .map(function (x) { return { nome: tr(x[1]), n: cz[x[0]] || 0, testo: V.migliaia(cz[x[0]] || 0) + ' (' + V.numero((cz[x[0]] || 0) / cz.produttori * 100, 0) + '%)' }; }), '', 0);
      h += '<p class="nota">' + S(tr('Nessuno ha un\'anagrafe completa dei produttori di vino: qui si vede, voce per voce, quanto sanno le fonti aperte.')) + '</p>';
    }
    apriPannello(h);
  }
  $('apri-numeri').addEventListener('click', apriNumeri);

  var TEMI = { origini: 'Origini', antichita: 'Antichità', medioevo: 'Medioevo', moderna: 'Età moderna', scienza: 'Scienza', leggi: 'Leggi e denominazioni',
    malattie: 'Malattie della vite', nuovo_mondo: 'Nuovo Mondo', contemporanea: 'Età contemporanea' };
  var tema = '';
  function apriStoria() {
    var ev = voci.filter(function (v) { return v.cat === 'storia'; }).sort(function (a, b) { return a.anno - b.anno; });
    var h = '<div class="testata-pagina">' + ['storia', 'mon', 'spum'].map(function (x, i) { return Disegni.copertina(x, 5 + i); }).join('') + '</div><h2>' + S(tr('Storia del vino')) + '</h2><p class="intro">' + S(tr('Ottomila anni in {n} tappe, ognuna con il suo luogo sulla mappa e le sue fonti.', { n: ev.length })) + '</p>';
    if (!ev.length) h += '<p>' + S(tr('La linea del tempo è in preparazione.')) + '</p>';
    var temi = Object.keys(TEMI).filter(function (t) { return ev.some(function (v) { return (extra[v.id] || {}).tema === t; }); });
    h += '<div class="linguette">' + [''].concat(temi).map(function (t) { return '<button type="button" class="bottone-piccolo" data-tema="' + t + '" aria-pressed="' + (t === tema) + '">' + S(tr(t ? TEMI[t] : 'Tutto')) + '</button>'; }).join('') + '</div>';
    h += avvisoLingua() + '<ol class="tempo-linea">' + ev.filter(function (v) { return !tema || (extra[v.id] || {}).tema === tema; }).map(function (v) {
      var x = D(extra[v.id] || {});
      return '<li><time>' + S(x.anno_testo || annoTesto(v)) + '</time><h4>' + S(D(v.nome)) + '</h4><p>' + S(x.testo || '') + '</p><small>' + S([x.luogo, nomePaese(v.iso)].filter(Boolean).join(', ')) +
        ' · <button type="button" class="vai" data-id="' + v.id + '">' + S(tr('Vedi sulla mappa')) + '</button></small></li>';
    }).join('') + '</ol>';
    apriPannello(h);
  }
  $('apri-storia').addEventListener('click', apriStoria);

  /* ---------- fiere ed eventi del vino: il calendario mese per mese (dati: strumenti/ricerca/eventi_*.json) ---------- */
  var TIPI_EVENTO = { fiera: 'Fiera per operatori', salone: 'Salone aperto al pubblico', concorso: 'Concorso', asta: 'Asta', festa: 'Festa del vino', congresso: 'Congresso' };
  var TIPI_EVENTO_TANTI = { fiera: 'Fiere', salone: 'Saloni', concorso: 'Concorsi', asta: 'Aste', festa: 'Feste', congresso: 'Congressi' };
  var PUBBLICO_EVENTO = { operatori: 'per gli operatori del settore', tutti: 'aperto a tutti', entrambi: 'per operatori e pubblico' };
  var LIVELLI_EVENTO = { mondiale: 'mondiale', nazionale: 'nazionale', regionale: 'regionale' };
  var CADENZE_EVENTO = { annuale: 'ogni anno', biennale: 'ogni due anni', triennale: 'ogni tre anni' };
  var tipoEventi = '', paeseEventi = '';
  function nomeMese(m) {
    var t; try { t = new Intl.DateTimeFormat(lingua(), { month: 'long' }).format(new Date(2001, m - 1, 15)); } catch (e) { t = String(m); }
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function mesiEvento(c) { var m = c && c.mesi; return m && m.length === 2 ? (m[0] === m[1] ? nomeMese(m[0]) : nomeMese(m[0]) + ' – ' + nomeMese(m[1])) : ''; }
  /* le date della prossima edizione, lette ogni mese sul sito ufficiale (strumenti/rilettura_eventi.py); passate, non si mostrano più */
  function prossimaEvento(c) {
    var p = c && c.prossima, oggi = new Date().toISOString().slice(0, 10);
    if (!p || !p[0] || (p[1] || p[0]) < oggi) return '';
    try {
      var f = new Intl.DateTimeFormat(lingua(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), da = new Date(p[0] + 'T00:00:00Z'), a = new Date((p[1] || p[0]) + 'T00:00:00Z');
      return p[1] && p[1] !== p[0] && f.formatRange ? f.formatRange(da, a) : f.format(da);
    } catch (e) { return p[0] + (p[1] && p[1] !== p[0] ? ' – ' + p[1] : ''); }
  }
  function quandoEvento(c) { return [mesiEvento(c), c.cadenza ? tr(CADENZE_EVENTO[c.cadenza] || '') : (c.periodo || '')].filter(Boolean).join(' · '); }
  function apriEventi() {
    var ev = voci.filter(function (v) { return v.cat === 'eventi'; }), paesiQui = {}, tipiQui = {};
    ev.forEach(function (v) { paesiQui[v.iso] = 1; tipiQui[(extra[v.id] || {}).tipo] = 1; });
    var l = ev.filter(function (v) { return (!tipoEventi || (extra[v.id] || {}).tipo === tipoEventi) && (!paeseEventi || v.iso === paeseEventi); });
    var PESO = { mondiale: 0, nazionale: 1, regionale: 2 };
    l.sort(function (a, b) { var x = extra[a.id] || {}, y = extra[b.id] || {}; return (PESO[x.livello] === undefined ? 3 : PESO[x.livello]) - (PESO[y.livello] === undefined ? 3 : PESO[y.livello]) || a.nome.localeCompare(b.nome); });
    var h = '<div class="testata-pagina">' + ['eventi', 'palazzo', 'villa'].map(function (x, i) { return Disegni.copertina(x, 21 + i); }).join('') + '</div><h2>' + S(tr('Fiere ed eventi del vino')) + '</h2><p class="intro">' +
      S(tr('{n} fiere, saloni, concorsi, aste e feste del vino nel mondo, mese per mese. Le date cambiano ogni anno: controlla sempre il sito ufficiale.', { n: ev.length })) + '</p>';
    h += '<div class="linguette">' + [''].concat(Object.keys(TIPI_EVENTO_TANTI).filter(function (t) { return tipiQui[t]; })).map(function (t) {
      return '<button type="button" class="bottone-piccolo" data-tipo-evento="' + t + '" aria-pressed="' + (t === tipoEventi) + '">' + S(tr(t ? TIPI_EVENTO_TANTI[t] : 'Tutti')) + '</button>';
    }).join('') + '<select id="paese-eventi" aria-label="' + S(tr('Paese')) + '"><option value="">' + S(tr('Tutti i paesi')) + '</option>' +
      Object.keys(paesiQui).sort(function (a, b) { return nomePaese(a).localeCompare(nomePaese(b)); }).map(function (p) {
        return '<option value="' + S(p) + '"' + (p === paeseEventi ? ' selected' : '') + '>' + S(nomePaese(p)) + '</option>';
      }).join('') + '</select></div>' + avvisoLingua();
    function voce(v) {
      var x = D(extra[v.id] || {}), m = x.mesi;
      return '<li><h4 translate="no">' + S(v.nome) + '</h4><small>' + S([tr(TIPI_EVENTO[x.tipo] || 'Evento del vino'), m && m[0] !== m[1] ? mesiEvento(x) : '', x.livello ? tr(LIVELLI_EVENTO[x.livello]) : ''].filter(Boolean).join(' · ')) + '<br>' +
        (prossimaEvento(x) ? '<strong>' + S(prossimaEvento(x)) + '</strong> · ' : '') + S(x.luogo || '') + (x.luogo ? ', ' : '') + S(nomePaese(v.iso)) +
        ' · <button type="button" class="vai" data-id="' + v.id + '">' + S(tr('Vedi sulla mappa')) + '</button></small></li>';
    }
    var adesso = new Date().getMonth() + 1, i, m, delMese;
    if (!l.length) h += '<p>' + S(tr('Nessun evento con questi filtri.')) + '</p>';
    for (i = 0; i < 12; i++) {
      m = (adesso - 1 + i) % 12 + 1;
      delMese = l.filter(function (v) { var q = (extra[v.id] || {}).mesi; return q && q[0] === m; });
      if (delMese.length) h += '<h3 class="mese-eventi">' + S(nomeMese(m)) + (i === 0 ? ' <small>' + S(tr('questo mese')) + '</small>' : '') + '</h3><ul class="fiere-elenco">' + delMese.map(voce).join('') + '</ul>';
    }
    delMese = l.filter(function (v) { return !(extra[v.id] || {}).mesi; });
    if (delMese.length) h += '<h3 class="mese-eventi">' + S(tr('Periodo variabile')) + '</h3><ul class="fiere-elenco">' + delMese.map(voce).join('') + '</ul>';
    apriPannello(h);
  }
  $('apri-eventi').addEventListener('click', apriEventi);

  /* ---------- le cantine storiche: una galleria per epoca ---------- */
  var ETA = [
    { da: -9999, a: 1200, nome: 'Prima del 1200' }, { da: 1200, a: 1500, nome: 'Dal 1200 al 1499' }, { da: 1500, a: 1700, nome: 'Cinquecento e Seicento' },
    { da: 1700, a: 1800, nome: 'Settecento' }, { da: 1800, a: 9999, nome: 'Dall\'Ottocento in poi' }, { nome: 'Senza un anno certo' }
  ];
  var soloRacconto = false, paeseStoriche = '', vigneStoriche = false;
  function apriStoriche() {
    var l = voci.filter(function (v) { return vigneStoriche ? v.cat === 'luoghi' && (v.fl & 64) : V.PRODUTTORI[v.cat] && ((v.fl & 64) || (v.fama >= 3 && typeof v.anno === 'number' && v.anno < 1900)); }), paesiQui = {};
    l.forEach(function (v) { paesiQui[v.iso] = (paesiQui[v.iso] || 0) + 1; });
    if (paeseStoriche) l = l.filter(function (v) { return v.iso === paeseStoriche; });
    var lunghe = l.filter(function (v) { return v.fl & 64; }).length;
    if (soloRacconto && !vigneStoriche) l = l.filter(function (v) { return v.fl & 64; });
    function annoN(v) { return typeof v.anno === 'number' ? v.anno : 1e9; }
    l.sort(function (a, b) { return annoN(a) - annoN(b) || a.nome.localeCompare(b.nome); });
    var h = '<div class="testata-pagina">' + ['mon', 'storica', 'chateau'].map(function (x, i) { return Disegni.copertina(x, 12 + i); }).join('') + '</div><h2>' + S(tr(vigneStoriche ? 'I vigneti storici' : 'Le cantine storiche')) + '</h2><p class="intro">' +
      S(tr(vigneStoriche ? 'Vigne e viti celebri da secoli: chi le ha piantate, come sono cambiate e che cosa vi è successo.' : 'Abbazie, castelli, ospizi e famiglie che fanno vino da secoli. Le date sono quelle dichiarate o documentate: ogni scheda dice quanto sono solide.')) + '</p>';
    h += '<div class="linguette">' + [['0', 'Cantine'], ['1', 'Vigneti']].map(function (x) {
      return '<button type="button" class="bottone-piccolo" data-vigne="' + x[0] + '" aria-pressed="' + (vigneStoriche === (x[0] === '1')) + '">' + S(tr(x[1])) + '</button>';
    }).join('') + '</div>';
    h += '<div class="linguette">' + (vigneStoriche ? '' : '<button type="button" class="bottone-piccolo" data-racconto="0" aria-pressed="' + !soloRacconto + '">' + S(tr('Tutte')) + '</button>' +
      '<button type="button" class="bottone-piccolo" data-racconto="1" aria-pressed="' + soloRacconto + '">' + S(tr('Con il racconto completo ({n})', { n: lunghe })) + '</button>') +
      '<select id="paese-storiche" aria-label="' + S(tr('Paese')) + '"><option value="">' + S(tr('Tutti i paesi')) + '</option>' +
      Object.keys(paesiQui).sort(function (a, b) { return nomePaese(a).localeCompare(nomePaese(b)); }).map(function (p) {
        return '<option value="' + S(p) + '"' + (p === paeseStoriche ? ' selected' : '') + '>' + S(nomePaese(p)) + ' (' + paesiQui[p] + ')</option>';
      }).join('') + '</select></div>';
    ETA.forEach(function (e) {
      var q = l.filter(function (v) { return typeof v.anno === 'number' ? v.anno >= e.da && v.anno < e.a : e.da === undefined; });
      if (!q.length) return;
      h += '<h3 class="con-icona">' + Disegni.icona('tempo') + '<span>' + S(tr(e.nome)) + ' <small>(' + q.length + ')</small></span></h3><div class="galleria">' + q.map(function (v) {
        return '<button type="button" class="quadro" data-id="' + v.id + '">' + Disegni.copertina(Disegni.tipoDi(v.cat, v.anno, null, v.iso), v.id) + '<span class="quadro-testo">' + (typeof v.anno === 'number' ? '<b>' + S(annoTesto(v)) + '</b>' : '') + '<strong>' + S(v.nome) +
          '</strong><small>' + bandiera(v.iso) + S(nomePaese(v.iso)) + ((v.fl & 64) ? ' · ' + S(tr('racconto completo')) : '') + '</small></span></button>';
      }).join('') + '</div>';
    });
    h += '<p class="nota">' + S(tr('I disegni sono illustrazioni di genere: non ritraggono la cantina vera.')) + '</p>';
    apriPannello(h);
  }
  $('apri-storiche').addEventListener('click', apriStoriche);
  $('numeri-corpo').addEventListener('change', function (e) {
    if (e.target.id === 'paese-storiche') { paeseStoriche = e.target.value; apriStoriche(); }
    if (e.target.id === 'paese-eventi') { paeseEventi = e.target.value; apriEventi(); }
  });
  $('testata').innerHTML = Disegni.copertina('castello', 4);
  $('storiche-disegno').innerHTML = Disegni.icona('mon');

  function apriPaese(iso) {
    var p = D(paesi.profili[iso]);
    if (!p) return;
    var h = '<h2>' + bandiera(iso) + ' ' + S(nomePaese(iso)) + '</h2><p class="intro">' + S(tr('Il vino in {paese}: storia e numeri', { paese: nomePaese(iso) })) + '</p>';
    h += '<div class="cifre">' + MISURE.filter(function (m) { return typeof p[m.id] === 'number'; }).map(function (m) {
      return '<div class="cifra"><b>' + V.numero(p[m.id], 1) + '</b><span>' + S(tr(m.nome)) + ' (' + S(tr(m.unita)) + ')</span></div>';
    }).join('') + (paesi.cantine[iso] ? '<div class="cifra"><b>' + V.migliaia(paesi.cantine[iso]) + '</b><span>' + S(tr('cantine sulla mappa')) + '</span></div>' : '') + '</div>';
    if (p.anno_dati) h += '<p class="fonti">' + S(tr('dati {anno}', { anno: p.anno_dati })) + (typeof p.posto_produzione === 'number' ? ' · ' + S(tr('{n}° produttore al mondo', { n: p.posto_produzione })) : '') + '</p>';
    h += avvisoLingua();
    if (p.storia) h += '<h3>' + S(tr('Storia')) + '</h3><p>' + S(p.storia) + '</p>';
    if (p.sistema_denominazioni) h += '<h3>' + S(tr('Denominazioni')) + '</h3><p>' + S(p.sistema_denominazioni) + '</p>';
    if (p.regioni_principali) h += '<h3>' + S(tr('Regioni principali')) + '</h3><p>' + S(p.regioni_principali.join(' · ')) + '</p>';
    if (p.vitigni_principali) h += '<h3>' + S(tr('Vitigni principali')) + '</h3><p>' + S(p.vitigni_principali.join(' · ')) + '</p>';
    if (p.curiosita && p.curiosita.length) h += '<h3>' + S(tr('Da sapere')) + '</h3><ul>' + p.curiosita.map(function (x) { return '<li>' + S(x) + '</li>'; }).join('') + '</ul>';
    h += dubbio(p);
    var ant = V.piuAntichi(voci.filter(function (v) { return v.iso === iso; }), 8);
    if (ant.length) h += '<h3>' + S(tr('I produttori più antichi ancora in attività')) + '</h3><ul>' + ant.map(function (v) { return '<li>' + S(annoTesto(v)) + ' · <button type="button" class="vai" data-id="' + v.id + '">' + S(v.nome) + '</button></li>'; }).join('') + '</ul>';
    if (p.fonti) h += '<h3>' + S(tr('Fonti')) + '</h3><ul class="fonti">' + p.fonti.map(function (f) { return '<li>' + (link(f.url, f.titolo) || S(f.titolo)) + '</li>'; }).join('') + '</ul>';
    apriPannello(h);
  }

  function apriFonti() {
    var r = revisori || {}, t = r.totali || {}, f = r.fonti || {}, c = (r.controlli || {}).produttori || {};
    var h = '<h2>' + S(tr('Fonti, revisori e metodo')) + '</h2>' + avvisoLingua();
    h += '<p>' + S(tr('L\'Atlante unisce tre tipi di fonti, e dice sempre da dove viene ogni dato.')) + '</p><ul>' +
      '<li><strong>OpenStreetMap</strong> (ODbL)' + (typeof PerScuola !== 'undefined' ? PerScuola.riuso('libero', tr) : '') + ': ' + S(tr('la posizione e i recapiti di {n} cantine, raccolti da volontari di tutto il mondo.', { n: V.migliaia((f.osm || {}).cantine || 0) })) + '</li>' +
      '<li><strong>Nominatim</strong> (OpenStreetMap, ODbL): ' + S(tr('Quando cerchi una città o un paese del mondo, le parole scritte vanno a OpenStreetMap, e solo se premi Invio o scegli la riga che cerca nel mondo: non scriverci dati personali.')) + '</li>' +
      '<li><strong>GeoNames</strong> (CC BY 4.0), <strong>geo.api.gouv.fr, data.geopf.fr</strong> (Licence Ouverte), <strong>© Österreichisches Adressregister</strong>, data of the record date 01.04.2026, ' + S(tr('e')) + ' <strong>U.S. Census Geocoder</strong>: ' + S(tr('il centro dei comuni e gli indirizzi, per le cantine che mancano su OpenStreetMap.')) + '</li>' +
      '<li><strong>Wikidata</strong> (CC0) ' + S(tr('e')) + ' <strong>Wikipedia</strong> (CC BY-SA)' + (typeof PerScuola !== 'undefined' ? PerScuola.riuso('libero', tr) : '') + ': ' + S(tr('anni di fondazione, proprietà, regioni vinicole e i testi nelle varie lingue.')) + '</li>' +
      '<li><strong>Wikivoyage</strong> (CC BY-SA 4.0), <strong>Open-Meteo</strong> (CC BY 4.0), <strong>Mapillary, Panoramax, Windy</strong>: ' + S(tr('guida di viaggio, previsioni del tempo e collegamenti a foto e webcam in «Tutto su questo posto», letti solo quando apri quella sezione.')) + '</li>' +
      '<li><strong>' + S(tr('Schede dell\'Atlante')) + '</strong>: ' + S(tr('{n} schede scritte apposta, cercando in più lingue: soprattutto Wikipedia nelle varie lingue e siti ufficiali dei produttori, più OIV, UNESCO e Guinness dove serviva; ogni scheda elenca le sue fonti. Riviste di settore e libri degli storici del vino non erano consultabili in rete: è il prossimo passo.', { n: V.migliaia(t.schede_scritte || 0) })) + '</li></ul>';
    var st = (r.controlli || {}).storia || {}, rc = (r.controlli || {}).riconoscimenti || {};
    h += '<ul><li><strong>VIVC</strong> (Vitis International Variety Catalogue, Julius Kühn-Institut)' + (typeof PerScuola !== 'undefined' ? PerScuola.riuso('condizioni', tr) : '') + ': ' + S(tr('colore, paese, genitori e costitutore dei vitigni. Citazione: Röckel et al., Vitis International Variety Catalogue, www.vivc.de.')) + '</li>' +
      '<li><strong>' + S(tr('Elenchi ufficiali')) + '</strong>: ' + S(tr('{n} classificazioni, associazioni e premi, ciascuno con la sua fonte.', { n: rc.elenchi || 0 })) + '</li>' +
      '<li><strong>Plantgrape, Europe PMC, UC Davis</strong>: ' + S(tr('per la genetica dei vitigni: il catalogo francese dei vitigni e i riassunti degli articoli scientifici. Il catalogo VIVC limita le letture automatiche: ne abbiamo letto solo una parte, il resto dei genitori viene da Wikidata e dalle schede.')) + '</li></ul>';
    h += '<h3>' + S(tr('Chi siamo e come lavoriamo')) + '</h3><ul><li>' + S(tr('È un progetto personale, gratuito, senza pubblicità e senza iscrizione. Nessuno paga per comparire.')) + '</li><li>' +
      S(tr('L\'Atlante non dà voti ai vini e non vende niente: riporta fatti con la loro fonte, e per prezzi e opinioni rimanda ad altri.')) + '</li><li>' +
      S(tr('Prima di costruirlo abbiamo confrontato decine di siti e app del vino: il meglio è spesso a pagamento, le fonti quasi mai indicate, e nessuno unisce mappa, produttori e genetica dei vitigni.')) + '</li><li>' +
      S(tr('I testi delle schede sono scritti con l\'aiuto di un\'intelligenza artificiale che legge le fonti. Dove un dato non è stato riletto su una pagina aperta, la scheda lo dice.')) + '</li><li>' +
      S(tr('Le traduzioni in inglese, spagnolo e francese dei testi sono fatte da un\'intelligenza artificiale e controllate solo in modo meccanico (niente testi mancanti, anni conservati): il testo che fa fede è quello italiano.')) + '</li><li>' +
      S(tr('Le leggende e le storie locali vengono da enti del territorio, consorzi, musei, testi antichi in rete e Wikipedia nelle lingue del posto: ogni scheda separa ciò che è documentato da ciò che è racconto.')) + '</li></ul>';
    h += '<h3>' + S(tr('Che cosa fanno i revisori')) + '</h3><p>' + S(tr('Il primo passaggio è fatto di controlli meccanici, sempre uguali, che mettono le fonti una contro l\'altra.')) + '</p><ul>' +
      '<li>' + S(tr('Schede senza una fonte con indirizzo: scartate ({n}).', { n: c.senza_fonti_scartate || 0 })) + '</li>' +
      '<li>' + S(tr('Anno di fondazione diverso da quello di Wikidata: {n} casi, mostrati nella scheda.', { n: c.anno_diverso_da_wikidata || 0 })) + '</li>' +
      '<li>' + S(tr('Punto sulla mappa fuori dal paese dichiarato: {n} casi segnalati.', { n: c.punto_fuori_dal_paese || 0 })) + '</li>' +
      '<li>' + S(tr('Schede con un dato discusso fra le fonti, segnato come tale: {n}.', { n: c.segnate_incerte_dai_ricercatori || 0 })) + '</li>' +
      '<li>' + S(tr('Tappe della storia ricontrollate su fonti che non sono Wikipedia: {n} su {t}.', { n: st.verificati_su_fonti_non_wikipedia || 0, t: st.eventi || 0 })) + '</li>' +
      (function () {
        var vs = (r.controlli || {}).verifica_storica || {}, vv = ganci.verificaVitigni ? ganci.verificaVitigni() : {}, somma = function (k) { return (vs[k] || 0) + (vv[k] || 0); };
        return somma('voci') ? '<li>' + S(tr('Verifica sulle fonti storiche (dicembre 2026): {v} schede e {n} dati storici ricontrollati; confermati {ok}, corretti {c}, discussi {i}, tolti {t}.',
          { v: V.migliaia(somma('voci')), n: V.migliaia(somma('dati')), ok: V.migliaia(somma('confermato')), c: V.migliaia(somma('corretto')), i: V.migliaia(somma('incerto')), t: V.migliaia(somma('non trovato')) })) + '</li>' : '';
      })() +
      (ganci.righeRevisori ? ganci.righeRevisori() : '') + '</ul>';
    /* un revisore per ogni categoria: il confronto dei testi in tutte le lingue */
    var rcat = Object.assign({}, (r.controlli || {}).revisori_di_categoria || {}, ganci.contiRevisori ? ganci.contiRevisori() : {});
    var NOMI_REV = { vitigni: 'Vitigni', genetica: 'Tappe della genetica' }, ordine = V.CATEGORIE.map(function (x) { return x.id; }).concat(['vitigni', 'genetica']);
    var righeRev = ordine.filter(function (k) { return rcat[k]; }).map(function (k) {
      var x = rcat[k];
      return '<tr><td>' + S(tr(NOMI_REV[k] || V.categoria(k).nome)) + '</td><td class="n">' + x.voci + '</td><td class="n">' + x.concordi + '</td><td class="n">' + x.differenze +
        '</td><td class="n">' + x.corrette + '</td><td class="n">' + x.senza_confronto + '</td><td class="n">' + x.giudicate_dal_revisore + '</td></tr>';
    }).join('');
    if (righeRev) h += '<h3>' + S(tr('Un revisore per ogni categoria')) + '</h3><p>' +
      S(tr('Ogni categoria ha il suo revisore. Per ogni scheda si scaricano le pagine di Wikipedia in tutte le lingue disponibili (italiano, inglese, francese, spagnolo, tedesco, portoghese e la lingua del posto) e si confrontano fra loro e con la scheda. Il primo confronto è meccanico; i casi dubbi e un campione degli altri sono riletti da un revisore, che è un\'intelligenza artificiale: può sbagliare, e per questo ogni scheda mostra il suo esito e le fonti che ha aperto.')) +
      '</p><table class="tab"><tr><th>' + S(tr('Categoria')) + '</th><th>' + S(tr('Schede')) + '</th><th>' + S(tr('Concordi')) + '</th><th>' + S(tr('Con differenze')) + '</th><th>' + S(tr('Corrette')) +
      '</th><th>' + S(tr('Senza confronto')) + '</th><th>' + S(tr('Rilette dal revisore')) + '</th></tr>' + righeRev + '</table>';
    h += '<h3>' + S(tr('Che cosa l\'Atlante non sa')) + '</h3><ul><li>' + S(tr('Non esiste un elenco pubblico di tutti i produttori di vino del mondo: qui ci sono quelli registrati nelle fonti aperte. Molte cantine mancano, soprattutto fuori dall\'Europa.')) + '</li><li>' +
      S(tr('Per la maggior parte delle cantine l\'anno di fondazione non è registrato.')) + '</li><li>' + S(tr('Le date più antiche spesso riguardano la tenuta o l\'abbazia, non il vino: dove è così la scheda lo dice.')) + '</li></ul>';
    if (r.dubbi && r.dubbi.length) h += '<h3>' + S(tr('Dubbi e disaccordi trovati')) + '</h3><ul class="fonti">' + r.dubbi.slice(0, 80).map(function (d) { return '<li><strong>' + S(d.nome) + '</strong>: ' + S(D(d.cosa)) + '</li>'; }).join('') + '</ul>';
    apriPannello(h);
  }
  $('apri-fonti').addEventListener('click', apriFonti);

  /* ---------- classificazioni, associazioni, premi ---------- */
  var TIPI_ELENCO = { classificazione: 'Classificazioni ufficiali', associazione: 'Associazioni di produttori', certificazione: 'Certificazioni', premio: 'Premi' };
  /* livello di un premio o di una classifica: «17° posto» e le parole italiane degli elenchi vanno nella lingua scelta */
  function livello(l) {
    var m = /^(\d+)° posto$/.exec(String(l));
    return m ? tr('{n}° posto', { n: m[1] }) : tr(String(l));
  }
  function apriElenchi(aperto) {
    var l = elenchi.elenchi || [];
    var h = '<h2>' + S(tr('Classifiche, club e premi')) + '</h2><p class="intro">' + S(tr('Le classificazioni ufficiali, le associazioni e i premi più noti: chi li assegna, a chi, e dove sono sulla mappa.')) + '</p>' + avvisoLingua();
    if (!l.length) h += '<p>' + S(tr('Questa parte è in preparazione.')) + '</p>';
    Object.keys(TIPI_ELENCO).concat(['']).forEach(function (t) {
      var gruppo = l.filter(function (e) { return t ? e.tipo === t : !TIPI_ELENCO[e.tipo]; });
      if (!gruppo.length) return;
      h += '<h3>' + S(tr(t ? TIPI_ELENCO[t] : 'Altri elenchi')) + '</h3>';
      gruppo.forEach(function (e) {
        h += '<details class="elenco-ric"' + (e.id === aperto ? ' open' : '') + ' id="el-' + S(e.id) + '"><summary><strong>' + S(D(e.nome)) + '</strong> <small>' + S([e.paese, tr('{n} voci', { n: e.voci.length })].filter(Boolean).join(' · ')) + '</small></summary>';
        if (e.spiegazione) h += '<p>' + S(D(e.spiegazione)) + '</p>';
        h += '<table class="tab">' + e.voci.map(function (r) {
          var nome = r[5] && perId[r[5]] ? '<button type="button" class="vai" data-id="' + r[5] + '">' + S(r[0]) + '</button>' : S(r[0]);
          return '<tr><td>' + nome + (r[1] ? ' <small>' + S(r[1]) + '</small>' : '') + '</td><td>' + S(r[3] ? livello(r[3]) : '') + '</td><td class="n">' + S(r[4] ? String(r[4]) : '') + '</td></tr>';
        }).join('') + '</table><p class="fonti">' + S(tr('Fonte:')) + ' ' + (link(e.fonte.u, e.fonte.t) || S(e.fonte.t)) + '</p></details>';
      });
    });
    h += '<p class="nota">' + S(tr('I nomi sottolineati hanno una scheda sulla mappa. L\'Atlante riporta chi ha ricevuto che cosa e quando: non dà voti suoi.')) + '</p>';
    apriPannello(h);
    var el = aperto && document.getElementById('el-' + aperto);
    if (el && el.scrollIntoView) el.scrollIntoView();
  }
  $('apri-elenchi').addEventListener('click', function () { apriElenchi(); });

  /* ---------- i due mondi: produttori / vitigni e genetica ---------- */
  var TESTO_MONDO = { prod: 'Chi fa il vino: cantine, tenute, cooperative e grandi case di tutto il mondo, con storia, recapiti, premi e vini.',
    vit: 'Di che cosa è fatto il vino: i vitigni, i loro genitori scoperti col DNA, le famiglie e come sono cambiati nel tempo.' };
  var CERCA_MONDO = { prod: 'Cerca una cantina, una regione, un vitigno…', vit: 'Cerca un vitigno, anche con un sinonimo…' };
  function scritteMondo() {
    $('mondo-testo').textContent = tr(TESTO_MONDO[mondo]);
    $('cerca').setAttribute('placeholder', tr(CERCA_MONDO[mondo]));
  }
  function impostaMondo(m) {
    mondo = m === 'vit' ? 'vit' : 'prod';
    premuto('mondo-prod', mondo === 'prod'); premuto('mondo-vit', mondo === 'vit');
    $('lato-prod').hidden = mondo !== 'prod'; $('lato-vit').hidden = mondo !== 'vit';
    document.body.classList.toggle('mondo-vit', mondo === 'vit');
    $('testata').innerHTML = mondo === 'vit' ? Disegni.grappolo('r', 3) : Disegni.copertina('castello', 4);
    scritteMondo();
    $('cerca').value = ''; filtri.testo = '';
    if (voceScheda) voceScheda.ferma();
    $('scheda').hidden = true; $('numeri').hidden = true; aperta = null; segnaIndirizzo('');
    quandoPronta(function () { mappa.getSource('scelto').setData(vuoto()); });
    segnaCercato(null);   // la puntina dorata della voce cercata appartiene all'altro mondo
    // arrivando dalla scheda di una cantina la mappa è vicinissima a un punto dove di solito non c'è nessun vitigno:
    // la allargo, così si vede subito il nuovo mondo invece di una mappa vuota
    if (mondo === 'vit') quandoPronta(function () { if (mappa.getZoom() > 5) mappa.easeTo({ zoom: 4, duration: 1200 }); });
    if (ganci.chiudiVitigno) ganci.chiudiVitigno();
    aggiorna();
    if (ganci.mondo) ganci.mondo(mondo);
    try { sessionStorage.setItem('vino-mondo', mondo); } catch (e) {}
  }
  $('mondo-prod').addEventListener('click', function () { impostaMondo('prod'); });
  $('mondo-vit').addEventListener('click', function () { impostaMondo('vit'); });
  $('numeri-corpo').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.getAttribute('data-misura')) { misura = b.getAttribute('data-misura'); apriNumeri(); }
    else if (b.getAttribute('data-vigne')) { vigneStoriche = b.getAttribute('data-vigne') === '1'; paeseStoriche = ''; apriStoriche(); }
    else if (b.getAttribute('data-racconto')) { soloRacconto = b.getAttribute('data-racconto') === '1'; apriStoriche(); }
    else if (b.getAttribute('data-tema') != null) { tema = b.getAttribute('data-tema'); apriStoria(); }
    else if (b.getAttribute('data-tipo-evento') != null) { tipoEventi = b.getAttribute('data-tipo-evento'); apriEventi(); }
    else if (ganci.clicPannello && ganci.clicPannello(b)) { return; }
    else if (b.getAttribute('data-elenco')) apriElenchi(b.getAttribute('data-elenco'));
    else if (b.getAttribute('data-paese')) {
      var i = b.getAttribute('data-paese');
      if (paesi.profili[i]) apriPaese(i); else { $('paese').value = i; $('paese').dispatchEvent(new Event('change')); $('numeri').hidden = true; }
    } else if (b.getAttribute('data-id')) apriScheda(Number(b.getAttribute('data-id')), true);
  });

  /* ---------- cantine vicino a me: pezzo comune del Metodo Atlanti (vicino.js) ----------
     vicino.js chiede la posizione, mette il pallino «Sei qui», inquadra la mappa e scrive i messaggi; qui l'elenco si riordina */
  var vicinoAMe = Vicino.collega({
    maxZoom: 11,   // molte cantine sono al centro del comune: più vicino di così la mappa promette una precisione che non c'è
    bottone: $('vicino-a-me'), stato: $('luogo-stato'), tr: function (s) { return tr(s); }, lingua: lingua,
    mappa: function () { return mappa; },
    voci: function () { return voci.filter(function (v) { return V.PRODUTTORI[v.cat]; }); },
    mostra: function (lista, centro) {
      vicino = { lat: centro.lat, lon: centro.lon };
      $('azzera').hidden = false;
      aggiornaElenco();
    }
  });
  /* ---------- «Novità del mese»: pezzo comune del Metodo Atlanti (novita.js) ----------
     dati/novita_mese.json lo scrive il giro mensile (strumenti/novita_mese.py confronta); qui si dice solo come aprire una voce */
  Novita.collega({
    bottone: $('apri-novita'), tr: function (s) { return tr(s); }, lingua: lingua, prefisso: 'vino',
    voci: function () { return voci; }, come: { id: function (v) { return v.id; }, nome: N },
    apri: function (id) { apriScheda(Number(id), true); },
    testi: { 'Nuovi: {n}': 'Cantine nuove: {n}', 'Corretti: {n}': 'Cantine corrette: {n}' }
  });
  /* ---------- «I miei ricordi»: pezzo comune del Metodo Atlanti (ricordi.js) ----------
     Una copia sola per tutto ciò che la persona ha fatto: quaderno con gli appunti, giro, album delle carte, mistero del giorno.
     Ha preso il posto di «Scarica il quaderno» (niente due bottoni per la stessa cosa); i vecchi file «atlante-del-vino-miei-appunti»
     si leggono ancora: li prende scoperte.js prima del pezzo comune. «valida» accetta solo codici e forme giuste. */
  /* «Qui e adesso» (adesso.js) e «Percorsi guidati» (percorsi.js): pezzi comuni; dati da strumenti/costruisci_adesso.py.
     Qui e adesso: solo vendemmie e feste con il periodo di QUELLA zona dato da una fonte (strumenti/ricerca/adesso.json), mai regole generali */
  var adesso = null, percorsi = null;
  function volaSolo(id) { var v = perId[id]; if (v && mappa) quandoPronta(function () { mappa.flyTo({ center: [v.lon, v.lat], zoom: Math.max(mappa.getZoom(), v.cat === 'reg' ? 7 : 11), duration: 1400 }); }); }
  function colleghiDopoIDati() {
    if (typeof Adesso !== 'undefined' && !adesso) prendi('dati/adesso.json').then(function (d) {
      var voc = (d.voci || []).filter(function (x) { return perId[x.id]; });
      adesso = Adesso.collega({ bottone: $('apri-adesso'), tr: function (s) { return tr(s); }, lingua: lingua, voci: function () { return voc; },
        come: { id: function (x) { return x.id; }, nome: function (x) { return N(perId[x.id]); }, lat: function (x) { return perId[x.id].lat; }, lon: function (x) { return perId[x.id].lon; } },
        ci: function () { return voc.length >= 20; }, frase: tr('Vendemmie e feste del vino, solo dove una fonte dà il periodo di quella zona.'), apri: function (id) { apriScheda(Number(id), true); },
        quando: function (x, m) {
          if (!Adesso.nelMese(x.mesi, m)) return null;
          return { motivo: x.perche[lingua()] || x.perche.it, fonte: x.fonte, forza: (x.tipo === 'festa' ? 1 : 0) + (perId[x.id].fama || 0) / 10 };
        } });
    }).catch(function () {});
    if (typeof Percorsi !== 'undefined' && !percorsi) {
      percorsi = Percorsi.collega({ bottone: $('apri-percorsi'), tr: function (s) { return tr(s); }, lingua: lingua, locale: localeVoce, nome: function (id) { return perId[id] ? N(perId[id]) : ''; },
        esiste: function (id) { return !!perId[id]; }, vola: volaSolo, apri: function (id) { apriScheda(Number(id), true); },
        percorsi: prendi('dati/percorsi.json').then(function (d) { return d.percorsi; }) });
      if (percorsi) percorsi.controllaLink();
    }
  }
  var ricordi = null;
  /* «Aa», grandezza del testo: pezzo comune (testo.js); stile.css è in rem (strumenti/testo_scalabile.py) */
  var testo = typeof Testo !== 'undefined' ? Testo.collega({ bottone: $('aa'), spazi: $('spazi'), tr: function (s) { return tr(s); }, cambiato: function () { if (mappa) mappa.resize(); } }) : null;
  if (testo) quandoPronta(function () { Testo.comandiMappa($('mappa'), function (s) { return tr(s); }); });
  /* Il suggerimento «Trascina per girare…» non copre mai le attribuzioni della mappa (dovute per licenza): sta sopra i comandi in basso
     che gli passano sotto, anche col testo grande e col riquadro dei crediti aperto (dalla Fauna, Metodo 26/12/2026) */
  function alzaSuggerimento() {
    var s = $('suggerimento'), m = $('mappa'); if (!s || s.hidden || !m) return;
    s.style.bottom = ''; var r = s.getBoundingClientRect(), fondo = m.getBoundingClientRect().bottom, su = 0;
    m.querySelectorAll('.maplibregl-ctrl-bottom-left > *, .maplibregl-ctrl-bottom-right > *').forEach(function (c) {
      var q = c.getBoundingClientRect();
      if (q.width && q.left < r.right && q.right > r.left) su = Math.max(su, fondo - q.top);
    });
    if (su) s.style.bottom = Math.max(parseFloat(getComputedStyle(s).bottom) || 0, su + 8) + 'px';
  }
  /* I crediti della mappa (dovuti per licenza) non restano mai dietro la scheda: sul computer si spostano a sinistra della scheda
     aperta (variabile --destra, usata in stile.css); sul telefono la scheda copre tutta la mappa (dal modello, Metodo 28/12/2026) */
  function spazioScheda() {
    var largo = !matchMedia('(max-width: 760px), (max-height: 500px)').matches, s = $('scheda');
    document.documentElement.style.setProperty('--destra', largo && s && !s.hidden ? Math.round(s.getBoundingClientRect().width) + 'px' : '0px');
    alzaSuggerimento();
  }
  spazioScheda(); window.addEventListener('resize', spazioScheda);
  if (window.ResizeObserver) new ResizeObserver(spazioScheda).observe($('scheda'));
  if (window.MutationObserver) new MutationObserver(spazioScheda).observe($('scheda'), { attributes: true, attributeFilter: ['hidden'] });
  quandoPronta(function () {
    alzaSuggerimento();
    if (window.ResizeObserver) { var oss = new ResizeObserver(alzaSuggerimento); $('mappa').querySelectorAll('.maplibregl-ctrl-bottom-left, .maplibregl-ctrl-bottom-right').forEach(function (c) { oss.observe(c); }); oss.observe($('suggerimento')); }
    window.addEventListener('resize', alzaSuggerimento);
  });
  function soloCodici(x, re, ok) { return !!x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).every(function (k) { return re.test(k) && ok(x[k]); }); }
  if (typeof Ricordi !== 'undefined') ricordi = Ricordi.collega({ contenitore: $('ricordi'), prefisso: 'vino', nome: 'Atlante del Vino', tr: function (s) { return tr(s); }, lingua: lingua,
    chiavi: ['vino-quaderno', 'vino-giro', 'vino-album', 'vino-mistero'],
    valida: {
      'vino-quaderno': function (x) { return soloCodici(x, /^v?\d{1,7}$/, function (q) { return !!q && typeof q === 'object' && !Array.isArray(q) && Object.keys(q).every(function (c) { return c === 'n' ? typeof q.n === 'string' && q.n.length <= 2000 : /^[vsa]$/.test(c) && typeof q[c] === 'boolean'; }); }); },
      'vino-giro': function (x) { return Array.isArray(x) && x.length <= 50 && x.every(function (n) { return typeof n === 'number' && n >= 0 && n % 1 === 0; }); },
      'vino-album': function (x) { return soloCodici(x, /^\d{1,7}$/, function (n) { return typeof n === 'number'; }); },
      'vino-mistero': function (x) { return typeof x === 'number' && x > 0 && x % 1 === 0; } } });
  /* ---------- uso senza rete ----------
     Il «service worker» (sw.js) tiene già una copia dell'app e di ciò che si è guardato. Questo bottone mette da parte
     in una volta tutte le schede delle cantine e dei vitigni e le traduzioni della lingua scelta (circa 10 MB):
     poi l'Atlante si apre e si legge anche senza rete. La mappa satellitare resta solo nelle zone già viste. */
  var puoSenzaRete = 'serviceWorker' in navigator && 'caches' in window && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname));
  if (!puoSenzaRete) $('senza-rete-box').hidden = true;
  function statoRete(t) { $('rete-stato').textContent = t; }
  $('senza-rete').addEventListener('click', function () {
    var b = this, file = [], numeri = {}, falliti = 0, fatti = 0;
    /* solo i file che hanno davvero delle schede: se tutte le voci di un file sono state tolte, il file non esiste più */
    /* (storia, luoghi e leggende hanno il testo in extra.json, già salvato all'apertura: non hanno un file di schede) */
    Object.keys(perId).forEach(function (id) { if (!/^(storia|luoghi|leg)$/.test(perId[id].cat)) numeri[Math.floor(Number(id) / perFile)] = 1; });
    Object.keys(numeri).sort(function (a, b) { return a - b; }).forEach(function (n) { file.push('dati/schede/' + n + '.json?v=' + VERSIONE); });
    if (lingua() !== 'it') file.push('dati/tr/' + lingua() + '.json?v=' + VERSIONE);
    file.push('dati/zone/zone.json?v=' + VERSIONE, 'dati/zone/confini.json?v=' + VERSIONE);
    function prendi(f) {
      return fetch(f, { cache: 'no-cache' }).then(function (r) { if (!r.ok) falliti++; return r.ok; }, function () { falliti++; return false; });
    }
    b.disabled = true;
    file.reduce(function (prima, f) {
      return prima.then(function () { statoRete(tr('Salvo le schede: {fatti} di {tutti}…', { fatti: ++fatti, tutti: file.length })); return prendi(f); });
    }, navigator.serviceWorker.ready).then(function () {
      /* le schede dei vitigni stanno in file numerati: li prendo fino al primo che manca */
      var k = 0;
      function prossimo() {
        statoRete(tr('Salvo le schede dei vitigni…'));
        return fetch('dati/vitigni/' + k + '.json', { cache: 'no-cache' }).then(function (r) { if (r.ok && ++k < 80) return prossimo(); }, function () { falliti++; });
      }
      return prossimo();
    }).then(function () {
      b.disabled = false;
      if (falliti) { statoRete(tr('Non sono riuscito a salvare tutto ({n} file mancanti): riprova quando la rete è buona.', { n: falliti })); return; }
      try { localStorage.setItem('vino-senza-rete', String(VERSIONE)); } catch (e) {}
      statoRete(tr('Fatto: l\'Atlante e tutte le schede si aprono anche senza rete. La mappa satellitare si vede solo nelle zone già guardate.'));
    });
  });

  $('a-caso').addEventListener('click', function () {
    var l = filtrate.filter(function (v) { return v.fama >= 2; });
    if (!l.length) l = filtrate;
    if (l.length) apriScheda(l[Math.floor(Math.random() * l.length)].id, true);
  });

  /* ---------- comandi della mappa ---------- */
  function premuto(id, si) { $(id).setAttribute('aria-pressed', String(!!si)); }
  $('vista-globo').addEventListener('click', function () { premuto('vista-globo', 1); premuto('vista-piana', 0); quandoPronta(function () { mappa.setProjection({ type: 'globe' }); }); });
  $('vista-piana').addEventListener('click', function () { premuto('vista-globo', 0); premuto('vista-piana', 1); quandoPronta(function () { mappa.setProjection({ type: 'mercator' }); }); });
  function sfondo(sat) {
    premuto('sfondo-sat', sat); premuto('sfondo-carta', !sat);
    quandoPronta(function () {
      ['sat', 'sat-vicino'].forEach(function (l) { mappa.setLayoutProperty(l, 'visibility', sat ? 'visible' : 'none'); });
      STRATI_CARTA.forEach(function (l) { mappa.setLayoutProperty(l, 'visibility', sat ? 'none' : 'visible'); });
      sfondoSatellite = sat;
      mostraNomi($('etichette').getAttribute('aria-pressed') === 'true');
      coloriNomi(!sat);
      nomiNellaLingua();   // il nome originale sotto cambia colore con lo sfondo
    });
  }
  $('sfondo-sat').addEventListener('click', function () { sfondo(true); });
  $('sfondo-carta').addEventListener('click', function () { sfondo(false); });
  $('etichette').addEventListener('click', function () {
    var si = $('etichette').getAttribute('aria-pressed') !== 'true';
    premuto('etichette', si);
    quandoPronta(function () { mostraNomi(si); });
  });
  /* nomi e confini su satellite e carta; le strade disegnate sopra il satellite sulla carta non servono (ha le sue) */
  function mostraNomi(si) {
    STRATI_NOMI.forEach(function (l) { mappa.setLayoutProperty(l, 'visibility', si && (sfondoSatellite || l !== 'ov-strade') ? 'visible' : 'none'); });
    if (inCacciaNomi) { nomiSpenti = {}; nomiCaccia(); }   // durante la caccia i nomi restano nascosti anche se si riaccendono
  }
  /* «Caccia sul globo» (giochi.js): i nomi sul globo svelerebbero la risposta. Si spengono gli strati di scritte elencati per nome
     e alla fine si riaccendono solo quelli spenti qui. Se lo stile non ha ancora gli strati (caricamento lento) si riprova a ogni
     «styledata» finché dura la caccia (soluzione delle Immersioni, nel modello del Metodo Atlanti). */
  var NOMI_CACCIA = STRATI_NOMI.concat(['nomi-curati', 'nomi-noti', 'nomi-piccoli', 'gruppi-numero', 'zone-nomi', 'giro-numeri', 'vit-bolle-n', 'vit-punti-nomi', 'prod-vit-nomi']);
  var inCacciaNomi = false, nomiSpenti = {}, nomiInAttesa = false;
  function nomiCaccia(su) {
    if (typeof su === 'boolean') inCacciaNomi = su;
    if (!mappa) return;
    NOMI_CACCIA.forEach(function (id) {
      var l = mappa.getLayer(id);
      if (!l) return;
      if (l.type !== 'symbol') return;
      if (inCacciaNomi) {
        if (mappa.getLayoutProperty(id, 'visibility') !== 'none') { nomiSpenti[id] = 1; mappa.setLayoutProperty(id, 'visibility', 'none'); }
      } else if (nomiSpenti[id]) mappa.setLayoutProperty(id, 'visibility', 'visible');
    });
    if (!inCacciaNomi) nomiSpenti = {};
    else if (!nomiInAttesa) {   // finché dura la caccia: altre parti del sito (cambio di mondo, dati che arrivano) possono riaccendere i nomi
      nomiInAttesa = true; mappa.once('styledata', function () { nomiInAttesa = false; if (inCacciaNomi) nomiCaccia(); }); }
  }
  function nomiNellaLingua() {
    STRATI_NOMI.forEach(function (l) { if (mappa.getLayer(l) && mappa.getLayer(l).type === 'symbol') mappa.setLayoutProperty(l, 'text-field', nomeDoppio()); });
  }
  $('rilievi').addEventListener('click', function () {
    var si = $('rilievi').getAttribute('aria-pressed') !== 'true';
    premuto('rilievi', si);
    quandoPronta(function () {
      mappa.setTerrain(si ? { source: 'rilievo', exaggeration: 1.5 } : null);
      /* da lontano il globo resta dritto (globo.js): per vedere i rilievi inclinati ci si avvicina */
      if (si && mappa.getPitch() < 30) mappa.easeTo({ pitch: 55, zoom: Math.max(mappa.getZoom(), 9), duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900 });
    });
  });
  $('densita').addEventListener('click', function () {
    var si = $('densita').getAttribute('aria-pressed') !== 'true';
    premuto('densita', si);
    quandoPronta(function () { mappa.setLayoutProperty('densita', 'visibility', si ? 'visible' : 'none'); });
  });
  $('apri-pannello').addEventListener('click', function () { $('app').classList.toggle('aperto'); });
  /* Sul telefono i comandi della mappa stanno in un solo menu «Mappa ▾», così non coprono il globo (Metodo Atlanti, punto 21) */
  function apriComandi(si) {
    $('comandi').classList.toggle('aperti', si);
    $('apri-comandi').setAttribute('aria-expanded', String(si));
  }
  $('apri-comandi').addEventListener('click', function () { apriComandi(!$('comandi').classList.contains('aperti')); });
  $('mappa').addEventListener('pointerdown', function () { apriComandi(false); });
  /* Sul telefono la casella di ricerca (con la sua tendina) sta sempre in vista sopra la mappa; sul computer resta nel pannello.
     Si spostano gli stessi elementi: gli ascoltatori restano attaccati. */
  var TELEFONO = window.matchMedia ? matchMedia('(max-width: 760px)') : { matches: false };
  function sistemaRicerca() {
    var casella = document.querySelector('label.cerca');
    if (!casella) return;
    if (TELEFONO.matches) { if (casella.parentNode !== $('barra-telefono')) $('barra-telefono').appendChild(casella); }
    else if (casella.parentNode !== $('pannello')) $('pannello').insertBefore(casella, $('lato-prod'));
  }
  sistemaRicerca();
  if (TELEFONO.addEventListener) TELEFONO.addEventListener('change', sistemaRicerca);
  else if (TELEFONO.addListener) TELEFONO.addListener(sistemaRicerca);
  $('chiudi-pannello').addEventListener('click', function () { $('app').classList.remove('aperto'); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!$('numeri').hidden) $('numeri').hidden = true; else if (!$('scheda').hidden) $('chiudi').click();
  });

  /* ---------- musica ---------- */
  function musicaC() { return typeof Musica !== 'undefined' && Musica.disponibile(); }
  if (!musicaC()) $('musica').hidden = true;
  else {
    $('musica').addEventListener('click', function () {
      var si = !Musica.accesa();
      if (si) si = Musica.accendi(); else Musica.spegni();
      premuto('musica', si);
      $('musica').classList.toggle('prepara', !!si && !Musica.pronta());
    });
    if (Musica.quandoCambia) Musica.quandoCambia(function () { $('musica').classList.remove('prepara'); premuto('musica', Musica.accesa()); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && Musica.accesa()) { Musica.spegni(); premuto('musica', 0); } });
  }

  /* ---------- lingua ---------- */
  function traduciPagina() {
    document.documentElement.lang = lingua();
    document.querySelectorAll('[data-tr]').forEach(function (el) {
      if (el.children.length) return;
      if (!el.getAttribute('data-it')) el.setAttribute('data-it', el.textContent);
      el.textContent = tr(el.getAttribute('data-it'));
    });
    [['data-tr-ph', 'placeholder'], ['data-tr-title', 'title'], ['data-tr-aria', 'aria-label']].forEach(function (c) {
      document.querySelectorAll('[' + c[0] + ']').forEach(function (el) {
        if (!el.getAttribute(c[1])) return;
        if (!el.getAttribute(c[0])) el.setAttribute(c[0], el.getAttribute(c[1]));
        el.setAttribute(c[1], tr(el.getAttribute(c[0])));
      });
    });
    document.title = tr('Atlante del Vino');
    /* chi installa l'atlante mentre legge in catalano ha nome e avvio in catalano (stesso id: è la stessa app) */
    var mf = document.querySelector('link[rel="manifest"]'); if (mf) mf.setAttribute('href', lingua() === 'ca' ? 'app.ca.webmanifest' : 'app.webmanifest');
  }
  function disegnaLingue() {
    if (typeof Lingue === 'undefined') return;
    $('lingua-app').innerHTML = Lingue.CODICI.map(function (c) {
      return '<button type="button" data-lingua="' + c + '" aria-pressed="' + (c === lingua()) + '">' + S(Lingue.NOMI[c]) + '</button>';
    }).join('');
  }
  $('lingua-app').addEventListener('click', function (e) {
    var b = e.target.closest('[data-lingua]'); if (!b) return;
    Lingue.imposta(b.getAttribute('data-lingua'));
    try { localStorage.setItem('vino-lingua', lingua()); } catch (err) {}
    tuttoDaCapo();
    prendiTraduzioni().then(function (nuove) { if (nuove) tuttoDaCapo(); });
  });
  /* i testi delle schede nelle altre lingue: un file per lingua, preso solo quando serve */
  var traduzioniChieste = {};
  function prendiTraduzioni() {
    var l = lingua();
    if (l === 'it' || typeof Lingue === 'undefined' || !Lingue.caricaDati) return Promise.resolve(false);
    if (!traduzioniChieste[l]) traduzioniChieste[l] = fetch('dati/tr/' + l + '.json?v=' + VERSIONE).then(function (r) { if (!r.ok) throw new Error(l); return r.json(); })
      .then(function (d) { Lingue.caricaDati(l, d); return true; }).catch(function () { return false; });
    else return traduzioniChieste[l].then(function () { return false; });
    return traduzioniChieste[l];
  }
  /* i crediti in fondo alla mappa seguono la lingua scelta */
  function creditiMappa() {
    quandoPronta(function () {
      try {
        Object.keys(CREDITI).forEach(function (k) { var f = mappa.getSource(k); if (f) f.attribution = k === 'nomi' ? tr(CREDITI.osm) + ' · ' + tr(CREDITI.nomi) : tr(CREDITI[k]); });
        (mappa._controls || []).forEach(function (c) { if (c._updateAttributions) { c._attribHTML = null; c._updateAttributions(); } });
      } catch (e) {}
    });
  }
  function tuttoDaCapo() {
    disegnaLingue(); traduciPagina(); scritteMondo(); riempiPaesi(); disegnaChips(); aggiorna();
    if (ricordi) ricordi.disegna();
    if (adesso) adesso.aggiorna(); if (percorsi) percorsi.disegna();
    if (testo) testo.disegna();
    if (globo) globo.disegna();
    if (typeof Testo !== 'undefined') quandoPronta(function () { Testo.comandiMappa($('mappa'), function (s) { return tr(s); }); });
    if (ganci.lingua) ganci.lingua();
    creditiMappa();
    quandoPronta(alzaSuggerimento);
    $('tempo-valore').textContent = filtri.finoA >= 9999 ? tr('oggi') : annoTesto({ anno: filtri.finoA });
    quandoPronta(nomiNellaLingua);
    if (aperta) apriScheda(aperta.id);
  }
  try {
    /* quale lingua all'apertura (Metodo Atlanti, correzione 1 e COMPITO-CATALA del 25/12/2026), in quest'ordine:
       1. il link con ?lingua=ca (e si ricorda: chi apre un link in catalano ritrova il catalano anche dall'icona);
       2. la lingua scelta prima su questo dispositivo;
       3. ?avvio=ca, scritto nell'app installata in catalano (su iPhone l'app installata ha una memoria separata da Safari);
       4. la lingua del telefono, se è una delle nostre; 5. l'italiano. Il resto del link (#id=…, #vitigno=…) resta com'è. */
    var salvata = null; try { salvata = localStorage.getItem('vino-lingua'); } catch (e) {}
    var nelLink = /[?&]lingua=([a-z]{2})(?:&|$)/.exec(location.search), avvio = /[?&]avvio=([a-z]{2})(?:&|$)/.exec(location.search);
    var delTelefono = (navigator.language || 'it').slice(0, 2).toLowerCase();
    if (typeof Lingue !== 'undefined') {
      Lingue.imposta([nelLink && nelLink[1], salvata, avvio && avvio[1], delTelefono, 'it'].filter(function (l) { return Lingue.CODICI.indexOf(l) >= 0; })[0]);
      if (nelLink && Lingue.CODICI.indexOf(nelLink[1]) >= 0) try { localStorage.setItem('vino-lingua', nelLink[1]); } catch (e) {}
    }
  } catch (e) {}

  /* ---------- avvio ---------- */
  /* apre la scheda scritta nel collegamento (#id=… o #vitigno=…), all'avvio e anche ad app già aperta */
  function dalCollegamento() {
    var m = /[#&]id=(\d+)/.exec(location.hash), mv = /[#&]vitigno=(\d+)/.exec(location.hash);
    if (m) { if (!aperta || aperta.id !== Number(m[1])) apriScheda(Number(m[1]), true); return true; }
    if (mv && ganci.apriVitigno) { ganci.apriVitigno(Number(mv[1]), true); return true; }
    return false;
  }
  function prendi(f) { return fetch(f + '?v=' + VERSIONE).then(function (r) { if (!r.ok) throw new Error(f); return r.json(); }); }
  disegnaLingue(); traduciPagina();
  Promise.all([prendi('dati/indice.json'), prendi('dati/paesi.json').catch(function () { return paesi; }), prendi('dati/extra.json').catch(function () { return {}; }),
    prendi('dati/revisori.json').catch(function () { return null; }), prendi('dati/riconoscimenti.json').catch(function () { return { elenchi: [] }; })]).then(function (r) {
    perFile = r[0].per_file || 150;
    voci = V.apri(r[0]);
    voci.forEach(function (v) { perId[v.id] = v; });
    paesi = r[1]; extra = r[2]; revisori = r[3]; elenchi = r[4] || { elenchi: [] };
    (elenchi.elenchi || []).forEach(function (e) { perElenco[e.id] = e; });
    tuttoDaCapo();
    colleghiDopoIDati();
    prendiTraduzioni().then(function (nuove) { if (nuove) tuttoDaCapo(); });
    window.addEventListener('hashchange', dalCollegamento);
    if (!dalCollegamento()) { try { if (sessionStorage.getItem('vino-mondo') === 'vit') impostaMondo('vit'); } catch (e) {} }
  }).catch(function () {
    $('elenco').innerHTML = '<li class="vuoto">' + S(tr('Non riesco a leggere i dati dell\'Atlante. Riprova fra poco.')) + '</li>';
  });
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(function () {});
  /* una pagina lasciata aperta per giorni si ricarica da sola se c'è una versione nuova (pezzo comune versione.js); mai con la musica accesa o durante la caccia */
  if (typeof Versione !== 'undefined') Versione.collega({ occupato: function () { return inCacciaNomi || (typeof Musica !== 'undefined' && Musica.accesa && Musica.accesa()); } });
  window.AtlanteVino = { apriScheda: apriScheda, impostaMondo: impostaMondo, apriElenchi: apriElenchi,
    stato: function () { return { voci: voci.length, filtrate: filtrate.length, pronta: pronta, mondo: mondo }; },
    /* attrezzi che il mondo dei vitigni (vitigni.js) prende in prestito */
    attrezzi: { ganci: ganci, nomiCaccia: nomiCaccia, mostraPila: mostraPila, nomiNascostiOra: function () { return Object.keys(nomiSpenti); }, verificaStorica: verificaStorica, tr: tr, lingua: lingua, S: S, mappa: function () { return mappa; }, quandoPronta: quandoPronta, vuoto: vuoto, apriPannello: apriPannello,
      nomePaese: nomePaese, bandiera: bandiera, link: link, riga: riga, fonti: fonti, dubbio: dubbio, avvisoLingua: avvisoLingua, bottoneSegnala: bottoneSegnala, D: D, revisione: revisione, annoTesto: annoTesto, barre: barre,
      mettiFoto: mettiFoto, wikiTradotto: wikiTradotto, premuto: premuto, VERSIONE: VERSIONE, mondo: function () { return mondo; }, impostaMondo: impostaMondo,
      segnaIndirizzo: segnaIndirizzo,
      chiudiProduttore: function () { aperta = null; quandoPronta(function () { mappa.getSource('scelto').setData(vuoto()); }); },
      perId: function () { return perId; }, N: N, caricaScheda: caricaScheda, vitigni: function () { return ganci.reteVitigni ? ganci.reteVitigni() : null; },
      ridisegnaMiei: function () { disegnaChips(); aggiorna(); },
      quaderno: function () { return quaderno; }, salvaQuaderno: function () { try { localStorage.setItem('vino-quaderno', JSON.stringify(quaderno)); } catch (e) {} } } };
})();

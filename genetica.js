/* Logica pura del «mondo dei vitigni» (niente mappa, niente rete): parentele, famiglie, filtri, barra del tempo. */
var Genetica = (function () {
  'use strict';

  var COLORI = [
    { id: 'r', nome: 'Uva rossa', colore: '#8e1b3a' },
    { id: 'b', nome: 'Uva bianca', colore: '#d8c04a' },
    { id: 'g', nome: 'Uva rosa o grigia', colore: '#d08a9c' },
    { id: 'n', nome: 'Colore non registrato', colore: '#8a8f98' }
  ];
  /* come è nato il vitigno */
  var TIPI = [
    { id: 'trad', nome: 'Vitigni tradizionali', descr: 'antichi, o nati da incroci spontanei in vigna' },
    { id: 'inc', nome: 'Incroci voluti', descr: 'creati da un costitutore incrociando due vitigni' },
    { id: 'ibr', nome: 'Ibridi fra specie', descr: 'vite europea incrociata con viti americane o asiatiche' },
    { id: 'mut', nome: 'Mutazioni', descr: 'nati da un tralcio cambiato di un altro vitigno' },
    { id: 'sp', nome: 'Specie e viti selvatiche', descr: 'le specie di vite usate come genitori o portinnesti' }
  ];
  var PER_COLORE = {}, PER_TIPO = {};
  COLORI.forEach(function (c) { PER_COLORE[c.id] = c; });
  TIPI.forEach(function (t) { PER_TIPO[t.id] = t; });

  /* Tappe della barra del tempo della genetica (anni; negativi = a.C.). L'ultima vuol dire «oggi». */
  var TAPPE = [-9000, -6000, -3000, -1000, 1, 500, 1000, 1200, 1300, 1400, 1500, 1600, 1700, 1800, 1850, 1870, 1880, 1890,
    1900, 1910, 1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020, 9999];

  function semplifica(testo) {
    return String(testo || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  function colore(v) { return PER_COLORE[v && v.col] || PER_COLORE.n; }
  function tipo(v) { return PER_TIPO[v && v.tipo] || PER_TIPO.trad; }

  /* dal file compatto {campi, righe} a oggetti; «g» è l'elenco dei genitori (numeri d'ordine) */
  function apri(indice) {
    var c = indice.campi;
    return indice.righe.map(function (r) {
      var o = {};
      for (var i = 0; i < c.length; i++) if (r[i] != null) o[c[i]] = r[i];
      o.g = o.g || [];
      o.cerca = semplifica(o.nome + ' ' + (o.alt || '') + ' ' + (o.tr ? Object.keys(o.tr).map(function (l) { return o.tr[l]; }).join(' ') : ''));   /* «tr»: i nomi nelle altre lingue (Pinot Gris, Muscat …) */
      return o;
    });
  }

  /* costruisce gli indici: per numero e i figli di ognuno */
  function prepara(vitigni) {
    var perId = {}, figli = {};
    vitigni.forEach(function (v) { perId[v.id] = v; });
    vitigni.forEach(function (v) {
      v.g.forEach(function (g) { if (perId[g] && g !== v.id) (figli[g] = figli[g] || []).push(v.id); });
    });
    return { perId: perId, figli: figli, tutti: vitigni };
  }
  function genitori(r, id) {
    var v = r.perId[id];
    return v ? v.g.filter(function (g) { return r.perId[g]; }) : [];
  }
  function figliDi(r, id) { return (r.figli[id] || []).slice(); }

  /* fratelli: «pieni» hanno gli stessi due genitori, «mezzi» ne hanno uno solo in comune */
  function fratelli(r, id) {
    var g = genitori(r, id), pieni = [], mezzi = [], visti = {};
    g.forEach(function (p) {
      (r.figli[p] || []).forEach(function (f) {
        if (f === id || visti[f]) return;
        visti[f] = 1;
        var gf = genitori(r, f);
        var comuni = gf.filter(function (x) { return g.indexOf(x) !== -1; }).length;
        if (g.length >= 2 && comuni >= 2) pieni.push(f); else mezzi.push(f);
      });
    });
    return { pieni: pieni, mezzi: mezzi };
  }

  /* antenati per generazione: [[genitori], [nonni], ...]; un vitigno non compare due volte (niente giri infiniti) */
  function antenati(r, id, livelli) {
    var visti = {}, strato = [id], out = [];
    visti[id] = 1;
    for (var l = 0; l < (livelli || 3); l++) {
      var su = [];
      strato.forEach(function (x) {
        genitori(r, x).forEach(function (g) { if (!visti[g]) { visti[g] = 1; su.push(g); } });
      });
      if (!su.length) break;
      out.push(su);
      strato = su;
    }
    return out;
  }

  /* tutti i discendenti (figli, nipoti, ...) */
  function discendenti(r, id) {
    var visti = {}, coda = [id], out = [];
    visti[id] = 1;
    while (coda.length) {
      var x = coda.shift();
      (r.figli[x] || []).forEach(function (f) { if (!visti[f]) { visti[f] = 1; out.push(f); coda.push(f); } });
    }
    return out;
  }

  /* i «capostipiti»: i vitigni con più figli */
  function fondatori(r, quanti, senzaSpecie) {
    return Object.keys(r.figli).map(function (id) {
      return { id: Number(id), figli: r.figli[id].length };
    }).filter(function (x) { return r.perId[x.id] && !(senzaSpecie && r.perId[x.id].tipo === 'sp'); })
      .sort(function (a, b) { return b.figli - a.figli || a.id - b.id; }).slice(0, quanti || 20);
  }

  /* l'albero «all'indietro» per il disegno: [io, [padre, madre], [4 nonni]] con null dove non si sa */
  function albero(r, id) {
    function due(x) {
      var g = x == null ? [] : genitori(r, x);
      return [g[0] == null ? null : g[0], g[1] == null ? null : g[1]];
    }
    var p = due(id);
    return { io: id, genitori: p, nonni: due(p[0]).concat(due(p[1])) };
  }

  /* filtri: { testo, colori:{id:bool}, tipi:{id:bool}, paese, finoA, soloGenitori, soloSchede } */
  function filtra(vitigni, f) {
    var parole = semplifica(f.testo).split(/\s+/).filter(Boolean);
    var tempo = typeof f.finoA === 'number' && f.finoA < 9999;
    return vitigni.filter(function (v) {
      if (f.paese && v.iso !== f.paese) return false;
      if (!parole.length) {
        if (f.colori && f.colori[colore(v).id] === false) return false;
        if (f.tipi && f.tipi[tipo(v).id] === false) return false;
      }
      if (f.soloGenitori && !v.g.length) return false;
      if (f.soloSchede && !(v.fama >= 3)) return false;
      if (tempo && (typeof v.anno !== 'number' || v.anno > f.finoA)) return false;
      for (var i = 0; i < parole.length; i++) if (v.cerca.indexOf(parole[i]) === -1) return false;
      return true;
    });
  }

  function ordina(vitigni, r, testo) {
    var cercato = testo ? semplifica(testo).trim() : '';
    function esatto(v) { return cercato && (semplifica(v.nome).trim() === cercato || (v.tr && Object.keys(v.tr).some(function (l) { return semplifica(v.tr[l]).trim() === cercato; }))); }
    return vitigni.slice().sort(function (a, b) {
      if (cercato && esatto(a) !== esatto(b)) return esatto(a) ? -1 : 1;   /* chi porta proprio il nome cercato viene prima di chi lo ha fra i sinonimi */
      if ((b.fama || 0) !== (a.fama || 0)) return (b.fama || 0) - (a.fama || 0);
      var fa = r ? (r.figli[a.id] || []).length : 0, fb = r ? (r.figli[b.id] || []).length : 0;
      if (fa !== fb) return fb - fa;
      return String(a.nome).localeCompare(String(b.nome));
    });
  }

  function conta(vitigni) {
    var perColore = {}, perTipo = {}, perPaese = {}, conGenitori = 0, conAnno = 0;
    vitigni.forEach(function (v) {
      perColore[colore(v).id] = (perColore[colore(v).id] || 0) + 1;
      perTipo[tipo(v).id] = (perTipo[tipo(v).id] || 0) + 1;
      if (v.iso) perPaese[v.iso] = (perPaese[v.iso] || 0) + 1;
      if (v.g.length) conGenitori++;
      if (typeof v.anno === 'number') conAnno++;
    });
    return { perColore: perColore, perTipo: perTipo, perPaese: perPaese, conGenitori: conGenitori, conAnno: conAnno };
  }

  /* quanti vitigni nuovi per decennio (solo quelli con un anno), divisi per tipo */
  function perDecennio(vitigni, da, a) {
    var m = {};
    vitigni.forEach(function (v) {
      if (typeof v.anno !== 'number' || v.anno < da || v.anno > a) return;
      var d = Math.floor(v.anno / 10) * 10;
      m[d] = m[d] || { decennio: d, n: 0, inc: 0, ibr: 0, altri: 0 };
      m[d].n++;
      if (v.tipo === 'inc') m[d].inc++; else if (v.tipo === 'ibr') m[d].ibr++; else m[d].altri++;
    });
    var out = [];
    for (var d = Math.floor(da / 10) * 10; d <= a; d += 10) out.push(m[d] || { decennio: d, n: 0, inc: 0, ibr: 0, altri: 0 });
    return out;
  }

  /* l'evento della linea del tempo più vicino (prima o uguale) all'anno dato, dopo l'anno «prima» */
  function eventoDelPeriodo(eventi, prima, finoA) {
    var scelto = null;
    eventi.forEach(function (e) {
      if (typeof e.anno !== 'number' || e.anno <= prima || e.anno > finoA) return;
      if (!scelto || e.anno > scelto.anno) scelto = e;
    });
    return scelto;
  }

  return {
    COLORI: COLORI, TIPI: TIPI, TAPPE: TAPPE, semplifica: semplifica, colore: colore, tipo: tipo, apri: apri, prepara: prepara,
    genitori: genitori, figliDi: figliDi, fratelli: fratelli, antenati: antenati, discendenti: discendenti, fondatori: fondatori,
    albero: albero, filtra: filtra, ordina: ordina, conta: conta, perDecennio: perDecennio, eventoDelPeriodo: eventoDelPeriodo
  };
})();
if (typeof module !== 'undefined') module.exports = Genetica;

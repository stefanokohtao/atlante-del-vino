/* Musica di sottofondo dell'Atlante: un tema lento, rilassante ma «da esplorazione», scritto nota per nota qui sotto.
   Strumenti (tutti sintetizzati, nessuna registrazione):
   - un flauto che canta il tema;
   - un'arpa che accompagna con arpeggi larghi;
   - un tappeto di archi morbidi e un basso profondo;
   - un tamburo lontano e leggero, che dà il passo del viaggio;
   - una lira antica (lo strumento a corde pizzicate dei Greci), che accompagna con bicordi di quinta, e un sistro
     (il sonaglio egizio) che tintinna appena nella terza parte.
   Il brano dura circa tre minuti ed è in tre parti diverse: il tema; una parte più raccolta dove la lira viene avanti
   e il flauto risponde più in basso; il ritorno del tema, più in alto e più pieno, che poi si placa.
   Per non pesare sul telefono (dove la musica calcolata nota per nota «gracchiava»), il brano viene preparato
   in memoria una parte alla volta (la prima quando accendi la musica, le altre mentre questa suona) e poi solo riprodotto:
   mentre suona non costa quasi niente.
   Parte solo se la accendi tu. */
var Musica = (function () {
  'use strict';
  var BPM = 66, TEMPO = 60 / BPM, PER_PARTE = 16, PARTI = 3, BATTUTE = PER_PARTE * PARTI;
  var LUNGA = PER_PARTE * 4 * TEMPO, DURATA = BATTUTE * 4 * TEMPO, CODA = 6, VOLUME = 0.6;

  /* Un accordo per battuta (numeri MIDI: 60 = do centrale). Re minore, con aperture in maggiore che danno respiro. */
  var RE = { nome: 'Re m', basso: 38, note: [50, 57, 62, 65] }, SIB = { nome: 'Si♭', basso: 34, note: [46, 53, 58, 62] },
    FA = { nome: 'Fa', basso: 41, note: [48, 53, 57, 60] }, SOL = { nome: 'Sol m', basso: 43, note: [50, 55, 58, 62] },
    DO = { nome: 'Do', basso: 36, note: [48, 55, 60, 64] }, LA = { nome: 'La m', basso: 33, note: [48, 52, 57, 60] },
    LAS = { nome: 'La sus4', basso: 33, note: [45, 50, 52, 57] };
  var ACCORDI = [
    RE, RE, SIB, FA, SOL, RE, SIB, DO,   FA, DO, RE, SIB, SOL, RE, DO, RE,            // prima parte: il tema
    RE, LA, SIB, FA, SOL, SIB, DO, RE,   SIB, DO, RE, LA, SOL, SIB, DO, DO,           // seconda parte: più raccolta
    FA, DO, RE, SIB, FA, DO, SOL, LAS,   RE, SIB, FA, DO, SOL, RE, SIB, RE            // terza parte: il ritorno
  ];
  /* Il tema del flauto: per ogni battuta, coppie [nota, quanti tempi]; 0 = pausa. Ogni battuta dura quattro tempi. */
  var MELODIA = [
    [[0, 4]],
    [[0, 4]],
    [[74, 2], [77, 1], [79, 1]],
    [[81, 3], [79, 1]],
    [[77, 1.5], [79, 0.5], [74, 2]],
    [[0, 1], [69, 1], [74, 1], [77, 1]],
    [[79, 2], [77, 1], [74, 1]],
    [[76, 3], [0, 1]],
    [[81, 2], [84, 2]],
    [[79, 3], [76, 1]],
    [[77, 1], [76, 1], [74, 2]],
    [[0, 2], [74, 1], [77, 1]],
    [[79, 2], [81, 1], [82, 1]],
    [[81, 3], [77, 1]],
    [[76, 2], [79, 2]],
    [[74, 4]],
    // seconda parte: il flauto risponde più in basso, e per due battute tace e lascia sola la lira
    [[0, 2], [69, 1], [72, 1]],
    [[76, 3], [72, 1]],
    [[74, 2], [70, 2]],
    [[72, 3], [0, 1]],
    [[0, 1], [70, 1], [74, 1], [79, 1]],
    [[77, 2], [74, 2]],
    [[76, 2], [72, 1], [76, 1]],
    [[74, 4]],
    [[0, 4]],
    [[0, 4]],
    [[77, 1], [76, 1], [74, 1], [72, 1]],
    [[69, 3], [72, 1]],
    [[74, 2], [79, 2]],
    [[77, 3], [74, 1]],
    [[76, 2], [79, 2]],
    [[84, 3], [0, 1]],
    // terza parte: il tema torna più in alto, poi si placa
    [[81, 2], [84, 1], [81, 1]],
    [[79, 3], [76, 1]],
    [[77, 2], [81, 2]],
    [[82, 3], [81, 1]],
    [[84, 2], [81, 1], [77, 1]],
    [[79, 2], [76, 2]],
    [[74, 1], [77, 1], [79, 2]],
    [[81, 4]],
    [[0, 1], [74, 1], [77, 1], [81, 1]],
    [[82, 2], [81, 1], [77, 1]],
    [[81, 3], [79, 1]],
    [[76, 2], [79, 2]],
    [[77, 1.5], [79, 0.5], [74, 2]],
    [[0, 1], [69, 1], [74, 1], [77, 1]],
    [[74, 2], [72, 2]],
    [[74, 4]]
  ];
  /* Arpa: quale nota dell'accordo a ogni mezzo tempo (-1 = silenzio; 4 = la prima nota un'ottava sopra). */
  var ARPA = [0, 1, 2, 3, 4, 3, 2, 1];
  /* L'arpa cambia disegno a ogni parte: nella seconda suona rada, nella terza sale e scende più larga. */
  var ARPE = [ARPA, [0, -1, 2, -1, 3, -1, 2, -1], [0, 2, 1, 3, 2, 4, 3, 1]];
  /* Lira antica: in quali mezzi tempi pizzica il suo bicordo (nota di fondo e quinta), e quanto forte, parte per parte. */
  var LIRA = [
    [[0, 0.7], [4, 0.5]],
    [[0, 1], [3, 0.6], [4, 0.85], [6, 0.6], [7, 0.45]],
    [[0, 0.9], [3, 0.5], [4, 0.7], [6, 0.5]]
  ];
  /* Tamburo: in quali mezzi tempi della battuta batte, e quanto forte. */
  var TAMBURO = [[0, 1], [3, 0.45], [4, 0.7], [7, 0.35]];

  function hz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  /* ----- scrittura del brano dentro un contesto «fuori linea» (calcolato in anticipo, non in diretta) ----- */
  function scrivi(c, parte) {
    var asciutto = c.createGain(), sala = c.createConvolver(), quantaSala = c.createGain();
    asciutto.connect(c.destination);
    /* la sala: una coda di rumore che si spegne in tre secondi e mezzo */
    var lungo = Math.floor(c.sampleRate * 3.5), coda = c.createBuffer(2, lungo, c.sampleRate);
    for (var canale = 0; canale < 2; canale++) {
      var d = coda.getChannelData(canale);
      for (var i = 0; i < lungo; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / lungo, 3);
    }
    sala.buffer = coda; quantaSala.gain.value = 0.42;
    sala.connect(quantaSala); quantaSala.connect(c.destination);
    function manda(nodo, diretto, inSala, dove) {
      var a = c.createGain(); a.gain.value = diretto;
      var p = c.createStereoPanner ? c.createStereoPanner() : null;
      if (p) { p.pan.value = dove || 0; nodo.connect(p); p.connect(a); } else nodo.connect(a);
      a.connect(asciutto);
      var b = c.createGain(); b.gain.value = inSala; nodo.connect(b); b.connect(sala);
    }

    /* archi morbidi: due onde dolci per nota, appena scordate, che entrano e sfumano lentamente */
    function archi(accordo, quando, durata) {
      var g = c.createGain(), f = c.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 1100; f.Q.value = 0.4;
      g.gain.setValueAtTime(0.0001, quando);
      g.gain.linearRampToValueAtTime(0.05, quando + 1.4);
      g.gain.setValueAtTime(0.05, quando + durata - 0.3);
      g.gain.linearRampToValueAtTime(0.0001, quando + durata + 1.6);
      accordo.note.forEach(function (n) {
        [-5, 5].forEach(function (scordo) {
          var o = c.createOscillator();
          o.type = 'triangle'; o.frequency.value = hz(n); o.detune.value = scordo;
          o.connect(f); o.start(quando); o.stop(quando + durata + 1.7);
        });
      });
      f.connect(g); manda(g, 0.8, 0.9, 0);
    }
    function basso(midi, quando, durata) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = hz(midi);
      g.gain.setValueAtTime(0.0001, quando);
      g.gain.linearRampToValueAtTime(0.16, quando + 0.12);
      g.gain.setValueAtTime(0.16, quando + durata * 0.7);
      g.gain.linearRampToValueAtTime(0.0001, quando + durata);
      o.connect(g); g.connect(asciutto);
      o.start(quando); o.stop(quando + durata + 0.05);
    }
    /* arpa: una corda pizzicata, chiara all'attacco e subito più scura */
    function arpa(freq, quando, forza, dove) {
      var o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain();
      o.type = 'triangle'; o.frequency.value = freq;
      o2.type = 'sine'; o2.frequency.value = freq * 2;
      g2.gain.setValueAtTime(0.5, quando); g2.gain.exponentialRampToValueAtTime(0.01, quando + 0.35);
      g.gain.setValueAtTime(0.0001, quando);
      g.gain.linearRampToValueAtTime(0.085 * forza, quando + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, quando + 2.2);
      o.connect(g); o2.connect(g2); g2.connect(g);
      manda(g, 0.9, 0.55, dove);
      o.start(quando); o2.start(quando); o.stop(quando + 2.3); o2.stop(quando + 2.3);
    }
    /* flauto: nota tenuta con un leggero tremolio (vibrato) che arriva dopo l'attacco, e un filo di soffio */
    function flauto(midi, quando, durata) {
      var f0 = hz(midi), o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain();
      var vib = c.createOscillator(), quantoVib = c.createGain();
      o.type = 'sine'; o.frequency.value = f0;
      o2.type = 'sine'; o2.frequency.value = f0 * 2; g2.gain.value = 0.16;
      vib.frequency.value = 4.8;
      quantoVib.gain.setValueAtTime(0, quando);
      quantoVib.gain.linearRampToValueAtTime(f0 * 0.006, quando + Math.min(0.6, durata * 0.6));
      vib.connect(quantoVib); quantoVib.connect(o.frequency); quantoVib.connect(o2.frequency);
      var fine = quando + durata;
      g.gain.setValueAtTime(0.0001, quando);
      g.gain.linearRampToValueAtTime(0.10, quando + 0.09);
      g.gain.linearRampToValueAtTime(0.082, quando + Math.min(0.5, durata * 0.5));
      g.gain.setValueAtTime(0.082, fine - 0.08);
      g.gain.linearRampToValueAtTime(0.0001, fine + 0.22);
      o.connect(g); o2.connect(g2); g2.connect(g);
      var soffio = c.createBufferSource(), fs = c.createBiquadFilter(), gs = c.createGain();
      soffio.buffer = rumore; soffio.loop = true; fs.type = 'bandpass'; fs.frequency.value = f0 * 2; fs.Q.value = 1.5;
      gs.gain.setValueAtTime(0.0001, quando); gs.gain.linearRampToValueAtTime(0.012, quando + 0.05);
      gs.gain.linearRampToValueAtTime(0.004, quando + 0.3); gs.gain.linearRampToValueAtTime(0.0001, fine + 0.1);
      soffio.connect(fs); fs.connect(gs); gs.connect(g);
      manda(g, 0.85, 0.8, 0.12);
      [o, o2, vib, soffio].forEach(function (x) { x.start(quando); x.stop(fine + 0.3); });
    }
    /* tamburo a cornice, lontano: un colpo grave e morbido */
    function tamburo(quando, forza) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(105, quando); o.frequency.exponentialRampToValueAtTime(58, quando + 0.18);
      g.gain.setValueAtTime(0.0001, quando);
      g.gain.linearRampToValueAtTime(0.2 * forza, quando + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, quando + 0.5);
      o.connect(g); manda(g, 0.7, 0.6, -0.15);
      o.start(quando); o.stop(quando + 0.55);
    }

    /* lira antica: corda di budello pizzicata col plettro, più secca e nasale dell'arpa; due corde quasi insieme */
    function lira(midi, quando, forza) {
      [0, 7].forEach(function (salto, i) {
        var t = quando + i * 0.028, o = c.createOscillator(), f = c.createBiquadFilter(), cassa = c.createBiquadFilter(), g = c.createGain();
        o.type = 'sawtooth'; o.frequency.value = hz(midi + salto);
        f.type = 'lowpass'; f.Q.value = 1.2;
        f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(650, t + 0.5);
        cassa.type = 'peaking'; cassa.frequency.value = 850; cassa.Q.value = 1.4; cassa.gain.value = 7;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.05 * forza * (i ? 0.8 : 1), t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
        o.connect(f); f.connect(cassa); cassa.connect(g);
        manda(g, 0.9, 0.5, i ? -0.45 : -0.3);
        o.start(t); o.stop(t + 1.35);
      });
    }
    /* sistro: tre piccoli tintinnii di sonagli */
    function sistro(quando, forza) {
      [0, 0.07, 0.15].forEach(function (dopo, i) {
        var s0 = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = quando + dopo;
        s0.buffer = rumore; f.type = 'highpass'; f.frequency.value = 6500;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.02 * forza * (i === 1 ? 1 : 0.6), t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        s0.connect(f); f.connect(g); manda(g, 0.8, 0.5, 0.4);
        s0.start(t); s0.stop(t + 0.1);
      });
    }

    var n = Math.floor(c.sampleRate * 0.5), rumore = c.createBuffer(1, n, c.sampleRate), r = rumore.getChannelData(0);
    for (var j = 0; j < n; j++) r[j] = Math.random() * 2 - 1;

    for (var b = 0; b < PER_PARTE; b++) {
      var t0 = b * 4 * TEMPO, vera = parte * PER_PARTE + b, accordo = ACCORDI[vera], disegno = ARPE[parte];
      var ultime = parte === PARTI - 1 && b >= PER_PARTE - 2;      // le ultime due battute del brano: tutto si placa
      archi(accordo, t0, 4 * TEMPO);
      basso(accordo.basso, t0, 4 * TEMPO * 0.97);
      for (var m = 0; m < 8; m++) {
        var k = disegno[m];
        if (k < 0 || (b % 8 === 7 && m > 4)) continue;          // a fine frase l'arpa lascia spazio
        var nota = k === 4 ? accordo.note[0] + 12 : accordo.note[k];
        arpa(hz(nota + 12), t0 + m * TEMPO / 2 + (m % 2 ? 0.012 : 0), m === 0 ? 1 : 0.6, m % 2 ? 0.3 : -0.3);
      }
      if (!(parte === 0 && b < 4) && !ultime) LIRA[parte].forEach(function (p) { lira(accordo.basso + 12, t0 + p[0] * TEMPO / 2, p[1]); });
      if (!(parte === 0 && b < 2) && !ultime) TAMBURO.forEach(function (colpo) {
        tamburo(t0 + colpo[0] * TEMPO / 2, colpo[1] * (parte === 1 ? 0.6 : 1));
      });
      if (parte === 2 && b < PER_PARTE - 4) { sistro(t0 + TEMPO, 0.8); sistro(t0 + 3 * TEMPO, 1); }
      var t = t0;
      MELODIA[vera].forEach(function (x) { if (x[0]) flauto(x[0], t, x[1] * TEMPO * 0.94); t += x[1] * TEMPO; });
    }
  }

  /* Prepara in memoria una parte del brano, con la sua coda di riverbero: le parti poi si suonano una dopo l'altra,
     ognuna parte mentre la coda della precedente sta ancora sfumando, così non si sente nessuno stacco. */
  function prepara(parte, frequenza) {
    var Fuori = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var c = new Fuori(2, Math.floor((LUNGA + CODA) * frequenza), frequenza);
    scrivi(c, parte);
    return new Promise(function (fatto, errore) {
      c.oncomplete = function (e) { fatto(e.renderedBuffer); };
      var p;
      try { p = c.startRendering(); } catch (err) { errore(err); return; }
      if (p && p.then) p.then(fatto, errore);
    }).then(function (pezzo) {
      /* porto il punto più forte a un livello sicuro: così non può mai distorcere, nemmeno quando due parti si accavallano */
      var picco = 0, canale, i, v;
      for (canale = 0; canale < 2; canale++) {
        v = pezzo.getChannelData(canale);
        for (i = 0; i < v.length; i++) if (Math.abs(v[i]) > picco) picco = Math.abs(v[i]);
      }
      var scala = picco > 0 ? 0.6 / picco : 1;
      for (canale = 0; canale < 2; canale++) {
        v = pezzo.getChannelData(canale);
        for (i = 0; i < v.length; i++) v[i] *= scala;
      }
      return pezzo;
    });
  }

  /* ----- accensione e spegnimento ----- */
  var ctx = null, uscita = null, misura = null, pezzi = [], inPreparazione = false, sorgenti = [], accesa = false, statoCambiato = null;
  var timer = null, prossima = 0, prossimoInizio = 0, FREQUENZA = 24000;
  function avvisa() { if (statoCambiato) statoCambiato(); }
  function preparaTutto() {
    if (inPreparazione) return;
    inPreparazione = true;
    (function avanti(parte) {
      if (parte >= PARTI) { inPreparazione = false; return; }
      if (pezzi[parte]) { avanti(parte + 1); return; }
      prepara(parte, FREQUENZA).catch(function () { FREQUENZA = 44100; return prepara(parte, FREQUENZA); }).then(function (pezzo) {
        pezzi[parte] = pezzo;
        if (parte === 0) suona();
        avanti(parte + 1);
      }).catch(function () { inPreparazione = false; if (!pezzi[0]) { accesa = false; avvisa(); } });
    })(0);
  }
  /* Mette in fila la parte che viene dopo, qualche secondo prima che tocchi a lei. Se non è ancora pronta, ripete la prima. */
  function programma() {
    if (!accesa || !pezzi[0]) return;
    while (prossimoInizio - ctx.currentTime < 4) {
      var pezzo = pezzi[prossima] || pezzi[0], s = ctx.createBufferSource();
      s.buffer = pezzo; s.connect(uscita);
      s.start(Math.max(prossimoInizio, ctx.currentTime + 0.05));
      sorgenti.push(s);
      if (sorgenti.length > 3) sorgenti.shift();
      prossimoInizio = Math.max(prossimoInizio, ctx.currentTime + 0.05) + LUNGA;
      prossima = (prossima + 1) % PARTI;
    }
  }
  function suona() {
    if (!accesa || !pezzi[0]) return;
    fermaSorgenti();
    prossima = 0; prossimoInizio = ctx.currentTime + 0.1;
    uscita.gain.cancelScheduledValues(ctx.currentTime);
    uscita.gain.setValueAtTime(0.0001, ctx.currentTime);
    uscita.gain.exponentialRampToValueAtTime(VOLUME, ctx.currentTime + 2.5);
    programma();
    clearInterval(timer);
    timer = setInterval(programma, 700);
    avvisa();
  }
  function fermaSorgenti() {
    sorgenti.forEach(function (s) { try { s.stop(); } catch (e) {} });
    sorgenti = [];
  }
  function accendi() {
    if (accesa) return true;
    var Tipo = window.AudioContext || window.webkitAudioContext;
    if (!Tipo || !(window.OfflineAudioContext || window.webkitOfflineAudioContext)) return false;
    if (!ctx) {
      ctx = new Tipo();
      uscita = ctx.createGain(); uscita.gain.value = 0.0001;
      misura = ctx.createAnalyser(); misura.fftSize = 2048;
      uscita.connect(ctx.destination); uscita.connect(misura);
    }
    if (ctx.state === 'suspended') ctx.resume();
    accesa = true;
    if (pezzi[0]) suona();
    preparaTutto();
    return true;
  }
  function spegni() {
    if (!accesa) return;
    accesa = false;
    clearInterval(timer);
    if (!ctx || !sorgenti.length) return;
    uscita.gain.cancelScheduledValues(ctx.currentTime);
    uscita.gain.setValueAtTime(Math.max(uscita.gain.value, 0.0001), ctx.currentTime);
    uscita.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
    setTimeout(function () {
      if (accesa) return;
      fermaSorgenti();
      if (ctx.state === 'running') ctx.suspend();
    }, 1400);
  }
  /* Quanto è forte il suono in questo istante (0 = silenzio, 1 = massimo): serve a controllare che suoni e non distorca. */
  function livello() {
    if (!misura) return 0;
    var d = new Float32Array(misura.fftSize), picco = 0;
    misura.getFloatTimeDomainData(d);
    for (var i = 0; i < d.length; i++) if (Math.abs(d[i]) > picco) picco = Math.abs(d[i]);
    return picco;
  }

  return { accendi: accendi, spegni: spegni, accesa: function () { return accesa; },
    pronta: function () { return !!pezzi[0]; }, partiPronte: function () { return pezzi.filter(Boolean).length; }, quandoCambia: function (f) { statoCambiato = f; },
    disponibile: function () {
      return typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext) &&
        !!(window.OfflineAudioContext || window.webkitOfflineAudioContext);
    },
    livello: livello, ACCORDI: ACCORDI, MELODIA: MELODIA, ARPA: ARPA, ARPE: ARPE, LIRA: LIRA, TAMBURO: TAMBURO, BATTUTE: BATTUTE, PARTI: PARTI, DURATA: DURATA };
})();
if (typeof module !== 'undefined') module.exports = Musica;

/* Atlante del Vino — Bacco e i disegni a tema (22/12/2026).
   I disegni stanno in ornamenti/ e li fa strumenti/ornamenti.py, nello stile dei vasi greci a figure nere.
   Qui: il pannello «Bacco, il dio del vino» (dal medaglione in fondo al pannello laterale e dalla Corona di Arianna),
   e la Corona Boreale disegnata nel cielo nero intorno al globo quando la mappa è vista da lontano. */
var Bacco = (function () {
  'use strict';
  var A = window.AtlanteVino && window.AtlanteVino.attrezzi;
  if (!A) return {};
  var S = A.S, tr = A.tr;
  function $(id) { return document.getElementById(id); }
  var WIKI = { it: 'https://it.wikipedia.org/wiki/Dioniso', en: 'https://en.wikipedia.org/wiki/Dionysus', es: 'https://es.wikipedia.org/wiki/Dioniso', fr: 'https://fr.wikipedia.org/wiki/Dionysos', ca: 'https://ca.wikipedia.org/wiki/Dion%C3%ADs' };
  var CORONA = { it: 'https://it.wikipedia.org/wiki/Corona_Boreale', en: 'https://en.wikipedia.org/wiki/Corona_Borealis', es: 'https://es.wikipedia.org/wiki/Corona_Borealis', fr: 'https://fr.wikipedia.org/wiki/Couronne_bor%C3%A9ale', ca: 'https://ca.wikipedia.org/wiki/Corona_Boreal' };
  var NEL_MITO = /bacc|dionis|dionys|icari|ariann|baccanal|liber pater/i;

  function apri(dove) {
    var l = A.lingua(), per = A.perId();
    var miti = Object.keys(per).map(function (k) { return per[k]; })
      .filter(function (v) { return /^(leg|storia|luoghi)$/.test(v.cat) && (NEL_MITO.test(v.nome) || NEL_MITO.test(A.N(v))); })
      .sort(function (a, b) { return (a.anno || 0) - (b.anno || 0); });
    var h = '<div class="testata-pagina bacco"><img src="ornamenti/fregio-bacco.svg" alt=""></div>';
    h += '<h2>' + S(tr('Bacco, il dio del vino')) + '</h2>';
    h += '<img class="bacco-tondo" src="ornamenti/nave.svg" alt="' + S(tr('Dioniso sulla nave, con la vite che cresce dall\'albero e i delfini intorno')) + '" width="220" height="220">';
    h += '<p>' + S(tr('Per i Greci era Dioniso, per i Romani Bacco, accostato anche all\'antico dio italico Liber Pater. Era il dio del vino e della vendemmia, dell\'ebbrezza e della festa, e anche del teatro: dalle feste per Dioniso ad Atene nacquero la tragedia e la commedia.')) + '</p>';
    h += '<p>' + S(tr('Lo accompagnavano satiri e menadi. I suoi segni sono la vite e l\'edera, il tirso (un bastone con una pigna in cima), il kantharos (la coppa con le anse alte) e la pantera. A Roma i suoi riti segreti, i Baccanali, furono vietati dal Senato nel 186 a.C.')) + '</p>';
    h += '<p class="bacco-simboli"><img src="ornamenti/tirso.svg" alt="' + S(tr('Tirso')) + '" height="110"><img src="ornamenti/kantharos.svg" alt="' + S(tr('Kantharos')) + '" height="80">' +
      '<img src="ornamenti/anfora.svg" alt="' + S(tr('Anfora')) + '" height="110"><img src="ornamenti/bacco.svg" alt="' + S(tr('Dioniso')) + '" height="110"></p>';
    h += '<p class="bacco-simboli"><img src="ornamenti/menade.svg" alt="' + S(tr('Una menade che danza col tirso')) + '" height="200"><img src="ornamenti/pantera.svg" alt="' + S(tr('La pantera di Dioniso')) + '" height="140"></p>';
    h += '<p>' + S(tr('Le menadi (a Roma baccanti) erano le donne del suo seguito: danzavano nei boschi coperte di pelli di cerbiatto, con il tirso e le corone d\'edera. La pantera è il suo animale: lo accompagna sui vasi e nei mosaici, e spesso tira il suo carro.')) + '</p>';
    h += '<h3 id="bacco-corona">' + S(tr('La corona di Arianna')) + '</h3><p><img class="bacco-stelle" src="ornamenti/corona.svg" alt="" width="150">' +
      S(tr('Arianna, abbandonata da Teseo sull\'isola di Nasso, divenne la sposa di Dioniso; secondo il mito il dio mise in cielo la sua corona. È la costellazione della Corona Boreale, che l\'Atlante disegna nel cielo intorno al globo con le posizioni vere delle sue sette stelle.')) + '</p>';
    if (miti.length) h += '<h3>' + S(tr('Bacco nell\'Atlante')) + '</h3><p class="parenti">' + miti.map(function (v) {
      return '<button type="button" class="chip-vit" data-bacco-voce="' + v.id + '">' + S(A.N(v)) + '</button>';
    }).join(' ') + '</p>';
    h += '<h3>' + S(tr('I disegni')) + '</h3><p>' + S(tr('Sono fatti a mano per l\'Atlante nello stile dei vasi greci a figure nere. Il tondo con la nave si ispira alla coppa di Exekias (circa 530 a.C., oggi a Monaco di Baviera): Dioniso naviga mentre una vite cresce dall\'albero della nave, e i pirati che lo avevano rapito, mutati in delfini, nuotano intorno.')) + '</p>';
    h += '<p class="fonti">' + S(tr('Per saperne di più:')) + ' <a href="' + S(WIKI[l] || WIKI.it) + '" target="_blank" rel="noopener noreferrer">' + S(tr('Wikipedia: Dioniso')) + '</a> · ' +
      '<a href="' + S(CORONA[l] || CORONA.it) + '" target="_blank" rel="noopener noreferrer">' + S(tr('Wikipedia: Corona Boreale')) + '</a></p>';
    A.apriPannello(h);
    if (dove === 'corona') { var c = $('bacco-corona'), box = $('numeri'); if (c && box) box.scrollTop = c.getBoundingClientRect().top - box.getBoundingClientRect().top - 12; }
  }
  document.addEventListener('click', function (e) {
    var v = e.target.closest('[data-bacco-voce]');
    if (v) { window.AtlanteVino.apriScheda(Number(v.getAttribute('data-bacco-voce')), true); }
  });
  var b = $('apri-bacco');
  if (b) b.addEventListener('click', function () { apri(); });

  /* la Corona di Arianna nel cielo intorno al globo: solo da lontano, quando intorno c'è il cielo nero */
  var mappa = $('mappa');
  if (mappa && mappa.parentNode) {
    var c = document.createElement('button');
    c.type = 'button';
    c.id = 'corona-arianna';
    c.className = 'corona-cielo';
    c.hidden = true;
    c.innerHTML = '<img src="ornamenti/corona.svg" alt=""><span></span>';
    mappa.parentNode.appendChild(c);
    var scritta = function () { c.querySelector('span').textContent = tr('Corona di Arianna'); c.setAttribute('aria-label', tr('La corona di Arianna: la costellazione che Bacco mise in cielo')); };
    scritta();
    c.addEventListener('click', function () { apri('corona'); });
    A.quandoPronta(function () {
      var m = A.mappa();
      var guarda = function () { c.hidden = m.getZoom() > 2.1; };
      m.on('zoomend', guarda);
      m.on('zoom', guarda);
      guarda();
    });
    var prima = A.ganci.lingua;
    A.ganci.lingua = function () { if (prima) prima.apply(this, arguments); scritta(); };
  }
  return { apri: apri };
})();

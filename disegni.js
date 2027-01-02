/* I disegni dell'Atlante del Vino: tutti fatti a mano in SVG, senza immagini scaricate.
   Disegni.copertina(tipo, seme)  paesaggio per la testata di una scheda
   Disegni.grappolo(colore, seme) testata della scheda di un vitigno
   Disegni.icona(nome)            piccola icona a tratto (prende il colore del testo)
   Disegni.fregio()               tralcio ornamentale
   Sono solo illustrazioni di genere: non ritraggono la cantina vera. */
var Disegni = (function () {
  'use strict';
  var conto = 0;
  /* numeri «a caso» ma sempre uguali per lo stesso seme */
  function caso(seme) {
    var x = (Math.abs(Math.floor(seme || 1)) * 2654435761) % 4294967296 || 7;
    return function () { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; };
  }
  function t(n) { return Math.round(n * 10) / 10; }

  var CIELI = {
    alba: ['#f6d9a8', '#fbeed2', '#f2b65c'], tramonto: ['#8e3b4f', '#f0b27a', '#ffdf9e'], giorno: ['#bcd9dc', '#f4ecd6', '#fff2c4'],
    sera: ['#3b2447', '#b5596a', '#ffd79a'], notte: ['#141230', '#3d2c5e', '#f5ecc8'], cantina: ['#2a1318', '#4a2226', '#e0a24a']
  };

  /* una collina con i filari che corrono verso l'orizzonte */
  function collina(y, gobba, verde, filari, seme, u) {
    var r = caso(seme), cx = 80 + r() * 280, id = 'c' + u + '_' + y, d = 'M0 ' + y + 'C' + t(cx - 90) + ' ' + (y - gobba) + ' ' + t(cx + 60) + ' ' + (y - gobba * 0.7) + ' 440 ' + t(y - gobba * 0.2) + 'V180H0z', s = '';
    s += '<path d="' + d + '" fill="' + verde + '"/>';
    if (filari) {
      s += '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath><g clip-path="url(#' + id + ')" stroke="' + filari + '" stroke-linecap="round" fill="none">';
      for (var i = -9; i <= 9; i++) {
        s += '<path d="M' + t(cx + i * 9) + ' ' + (y - gobba) + 'Q' + t(cx + i * 26) + ' ' + (y + 10) + ' ' + t(cx + i * 66) + ' 184" stroke-width="' + t(3.4) + '" stroke-dasharray=".1 6"/>';
      }
      s += '</g>';
    }
    return s;
  }
  function cipresso(x, y, h) { return '<path d="M' + x + ' ' + y + 'c-' + t(h * 0.17) + ' 0-' + t(h * 0.15) + '-' + t(h * 0.5) + ' 0-' + h + 'c' + t(h * 0.15) + ' ' + t(h * 0.5) + ' ' + t(h * 0.17) + ' ' + h + ' 0 ' + h + 'z" fill="#31462b"/>'; }
  function finestre(l, colore) { return l.map(function (f) { return '<rect x="' + f[0] + '" y="' + f[1] + '" width="' + (f[2] || 5) + '" height="' + (f[3] || 8) + '" rx="' + (f[4] == null ? 2.5 : f[4]) + '" fill="' + (colore || '#5a3b2e') + '"/>'; }).join(''); }
  function archi(x, y, n, passo, l, h, colore) {
    var s = '';
    for (var i = 0; i < n; i++) s += '<path d="M' + (x + i * passo) + ' ' + y + 'v-' + (h - l / 2) + 'a' + l / 2 + ' ' + l / 2 + ' 0 0 1 ' + l + ' 0v' + (h - l / 2) + 'z" fill="' + colore + '"/>';
    return s;
  }
  function botte(x, y, r) {
    return '<g transform="translate(' + x + ' ' + y + ')"><circle r="' + r + '" fill="#6b3f22"/><circle r="' + t(r * 0.86) + '" fill="#a86c3a"/><path d="M0-' + t(r * 0.86) + 'V' + t(r * 0.86) + 'M-' + t(r * 0.4) + '-' + t(r * 0.76) + 'V' + t(r * 0.76) + 'M' + t(r * 0.4) + '-' + t(r * 0.76) + 'V' + t(r * 0.76) +
      '" stroke="#7c4a27" stroke-width="1.2"/><path d="M-' + t(r * 0.8) + ' ' + t(r * 0.22) + 'h' + t(r * 1.6) + '" stroke="#7c4a27" stroke-width="2.4"/><circle r="' + t(r * 0.12) + '" fill="#3a1d12"/><circle r="' + r + '" fill="none" stroke="#3a2218" stroke-width="1.6"/></g>';
  }

  /* gli edifici poggiano sulla linea y = 112, centrati su x = 0 */
  var EDIFICI = {
    castello: '<path d="M-58 0v-34h116V0z" fill="#cbb48f"/><path d="M-72 0v-56h24V0zM48 0v-56h24V0z" fill="#b99f78"/><path d="M-14 0v-76h28V0z" fill="#d8c39e"/>' +
      '<path d="M-74-56v-8h5v4h5v-4h8v4h5v-4h5v8zM46-56v-8h5v4h5v-4h8v4h5v-4h5v8zM-16-76v-8h6v4h6v-4h8v4h6v-4h6v8zM-48-34v-5h5v3h6v-3h6v3h6v-3h6v3h5v2zM14-34v-5h5v3h6v-3h6v3h6v-3h6v3h5v2z" fill="#a88d66"/>' +
      '<path d="M0-84v-18" stroke="#5a3b2e" stroke-width="1.6"/><path d="M0-102l16 5-16 5z" fill="#8e1b3a"/><path d="M-7 0v-13a7 7 0 0 1 14 0V0z" fill="#5a3b2e"/>' +
      finestre([[-62, -42, 4, 9], [58, -42, 4, 9], [-3, -62, 6, 11], [-34, -22], [-22, -22], [18, -22], [30, -22]]),
    abbazia: '<path d="M-70 0v-26h92V0z" fill="#d9c7a6"/><path d="M-74-26l8-14h84l8 14z" fill="#9a4f38"/><path d="M18 0v-46l19-19 19 19V0z" fill="#e6d7b8"/><path d="M14-44l23-24 23 24" fill="none" stroke="#9a4f38" stroke-width="5"/>' +
      '<path d="M56 0v-74h18V0z" fill="#cdb88f"/><path d="M53-74l12-26 12 26z" fill="#7d3f2e"/><path d="M65-100v-13M60-108h10" stroke="#5a3b2e" stroke-width="1.8"/><circle cx="37" cy="-38" r="6.5" fill="#7a5a78"/><path d="M37-44.500v13M30.500-38h13" stroke="#e6d7b8" stroke-width="1"/>' +
      '<path d="M31 0v-14a6 6 0 0 1 12 0V0z" fill="#5a3b2e"/>' + archi(-64, 0, 6, 13, 9, 17, '#8a6a52') + finestre([[62, -64, 6, 11]]),
    chateau: '<path d="M-62 0v-38H62V0z" fill="#e8dcc2"/><path d="M-64-38l10-20H54l10 20z" fill="#5d6675"/><path d="M-18 0v-44l18-12 18 12V0z" fill="#f2e8d2"/><path d="M-21-43L0-57l21 14" fill="none" stroke="#b9a683" stroke-width="3"/>' +
      '<path d="M-84 0v-46h22V0zM62 0v-46h22V0z" fill="#ddceb0"/><path d="M-87-46l14-32 14 32zM59-46l14-32 14 32z" fill="#4d5563"/><path d="M-73-78v-8M73-78v-8" stroke="#4d5563" stroke-width="1.6"/>' +
      '<path d="M-5 0v-15a5 5 0 0 1 10 0V0z" fill="#6b4632"/>' + finestre([[-54, -31, 7, 11, 1], [-40, -31, 7, 11, 1], [-27, -31, 7, 11, 1], [20, -31, 7, 11, 1], [33, -31, 7, 11, 1], [47, -31, 7, 11, 1], [-76, -36, 6, 12, 1], [70, -36, 6, 12, 1], [-3, -40, 6, 9, 3]], '#6e7f8d') +
      '<path d="M-46-50h7v-6h-7zM39-50h7v-6h-7z" fill="#e8dcc2"/>',
    cascina: '<path d="M-60 0v-30H22V0z" fill="#e2c9a0"/><path d="M-66-29l14-17h66l14 17z" fill="#b0563a"/><path d="M22 0v-46h26V0z" fill="#d6b98c"/><path d="M17-45l18-13 18 13z" fill="#9c4a32"/><path d="M48 0v-20h32V0z" fill="#cfae7e"/><path d="M46-19l5-9h28l5 9z" fill="#b0563a"/>' +
      '<path d="M-28 0v-13a7 7 0 0 1 14 0V0z" fill="#6b4632"/>' + finestre([[-52, -21, 7, 9, 1], [-39, -21, 7, 9, 1], [-7, -21, 7, 9, 1], [6, -21, 7, 9, 1], [31, -36, 8, 9, 4]], '#5c7a6b') + archi(53, 0, 2, 13, 9, 13, '#7b5336') + '<path d="M-36-46v-8h6v8z" fill="#9c4a32"/>',
    sociale: '<path d="M-70 0v-34H34V0z" fill="#dfc79f"/><path d="M-74-34l52-24 60 24z" fill="#a9583c"/>' + archi(-62, 0, 5, 19, 13, 22, '#6b4632') + '<path d="M42 0v-46h15V0zM60 0v-46h15V0zM78 0v-38h13V0z" fill="#aab4b8"/><path d="M42-46a7.500 7 0 0 1 15 0zM60-46a7.500 7 0 0 1 15 0zM78-38a6.500 6 0 0 1 13 0z" fill="#8d999e"/>' +
      '<path d="M42-30h15M42-16h15M60-30h15M60-16h15M78-24h13M78-12h13" stroke="#7d898e" stroke-width="1.2"/><circle cx="-22" cy="-43" r="5.500" fill="#f2e8d2"/><path d="M-22-46v3l2 1.500" stroke="#5a3b2e" stroke-width="1" fill="none"/>',
    moderna: '<path d="M-80 0v-20H70V0z" fill="#8b7a6b"/><path d="M-90-20q50-20 96-14t86 2v8H-90z" fill="#e8e0d2"/><path d="M-70 0v-15H50V0z" fill="#e7b866"/><path d="M-55 0v-15M-40 0v-15M-25 0v-15M-10 0v-15M5 0v-15M20 0v-15M35 0v-15" stroke="#5d4a3e" stroke-width="2"/><path d="M60 0v-50h10V0z" fill="#6f6054"/>',
    /* Sudafrica: casa bianca con il frontone curvo e il tetto di paglia */
    olandese: '<path d="M-80 0v-26H80V0z" fill="#f6f1e4"/><path d="M-86-25l13-22H73l13 22z" fill="#8a7352"/><path d="M-73-47H73" stroke="#f6f1e4" stroke-width="3"/>' +
      '<path d="M-21 0v-40c-7-1-7-9 0-10 1-11 8-12 11-17 3-8 17-8 20 0 3 5 10 6 11 17 7 1 7 9 0 10V0z" fill="#fffdf5" stroke="#cdc3ab" stroke-width="1.5"/>' +
      '<path d="M-92 0v-26c2-13 6-18 10-21 4 3 8 8 10 21V0zM72 0v-26c2-13 6-18 10-21 4 3 8 8 10 21V0z" fill="#fffdf5" stroke="#cdc3ab" stroke-width="1.2"/><path d="M-5 0v-16H5V0z" fill="#3f5a46"/>' +
      finestre([[-5, -46, 10, 12, 1], [-17, -17, 8, 12, 1], [9, -17, 8, 12, 1], [-62, -18, 9, 12, 1], [-44, -18, 9, 12, 1], [35, -18, 9, 12, 1], [53, -18, 9, 12, 1]], '#4c6b56'),
    /* Spagna e Portogallo: cantina bianca bordata d'ocra, con gli archi e la torretta */
    bodega: '<path d="M-84 0v-34H40V0z" fill="#faf5ea"/><path d="M-84 0v-5H40v5z" fill="#d9a441"/><path d="M-88-33l21-18 21 18zM-46-33l21-18 21 18zM-4-33l21-18 21 18z" fill="#b5653f"/><path d="M42 0v-70h26V0z" fill="#fffdf6"/><path d="M42 0v-5h26v5zM40-50h30v3H40z" fill="#d9a441"/><path d="M38-70l17-16 17 16z" fill="#b5653f"/>' +
      '<path d="M55-86v-9M51-92h8" stroke="#5a3b2e" stroke-width="1.6"/><path d="M68 0v-24h20V0z" fill="#f3ead6"/><path d="M66-24h24v-4H66z" fill="#b5653f"/>' + archi(-78, -5, 6, 19, 11, 19, '#7b4a32') + archi(50, -54, 1, 0, 10, 12, '#7b4a32') + archi(49, 0, 1, 0, 12, 20, '#7b4a32'),
    /* America Latina: portico coloniale con il campanile a vela */
    hacienda: '<path d="M-84 0v-30h62V0zM22 0v-30h62V0z" fill="#e0a56a"/><path d="M-88-29h68v-6h-68zM20-29h68v-6H20z" fill="#a44f33"/><path d="M-24 0v-46c8 0 10-6 12-14 4-9 20-9 24 0 2 8 4 14 12 14V0z" fill="#f1dcb4"/><path d="M-27-46c12 0 13-6 15-14 4-11 20-11 24 0 2 8 3 14 15 14" fill="none" stroke="#a44f33" stroke-width="2.500"/>' +
      '<path d="M-6-44v-8a6 6 0 0 1 12 0v8z" fill="#8a4a30"/><path d="M-4-44q0-7 4-7t4 7z" fill="#d9b04a"/><path d="M0-68v-11M-4-75h8" stroke="#5a3b2e" stroke-width="1.6"/><path d="M-8 0v-17a8 8 0 0 1 16 0V0z" fill="#6b3a26"/>' + archi(-80, 0, 4, 15, 10, 21, '#8a4a30') + archi(26, 0, 4, 15, 10, 21, '#8a4a30'),
    /* Germania, Alsazia, Svizzera: case a graticcio con i tetti ripidi */
    graticcio: '<path d="M-76 0v-40h44V0z" fill="#f4ead2"/><path d="M-80-39l26-34 26 34z" fill="#9a4f38"/><path d="M-68-40l14-19 14 19z" fill="#f4ead2"/><path d="M-76-20h44M-76-40h44M-65-40V0M-43-40V0M-76 0l11-20M-32 0l-11-20M-65-20l11-20 11 20M-54-59v19" stroke="#6b3f22" stroke-width="2.200" fill="none"/>' +
      '<path d="M-28 0v-28h58V0z" fill="#ecdcb8"/><path d="M-32-27l10-22h46l10 22z" fill="#8a4432"/><path d="M-28-14h58M-14-28V0M16-28V0M-28 0l14-14M30 0L16-14" stroke="#6b3f22" stroke-width="2" fill="none"/><path d="M-6 0v-15a7 7 0 0 1 14 0V0z" fill="#5a3b2e"/>' +
      '<path d="M36 0v-62h26V0z" fill="#dcc9a2"/><path d="M33-61l16-32 16 32z" fill="#7d3f2e"/><path d="M49-93v-8" stroke="#5a3b2e" stroke-width="1.500"/><circle cx="49" cy="-48" r="6" fill="#fffdf5" stroke="#6b3f22" stroke-width="1.500"/><path d="M49-48v-4M49-48h3" stroke="#3a1d12" stroke-width="1.200"/>' + finestre([[-59, -54, 9, 9, 1], [-59, -34, 9, 10, 1], [46, -32, 6, 10], [46, -14, 6, 10]], '#5c7a6b'),
    /* Austria, Ungheria, Boemia: palazzo barocco giallo con le cupole a cipolla */
    palazzo: '<path d="M-60 0v-38H60V0z" fill="#edc873"/><path d="M-63-37l9-14H54l9 14z" fill="#a5573d"/><path d="M-84 0v-48h24V0zM60 0v-48h24V0z" fill="#f3d58c"/><path d="M-86-48h28c0-6-9-5-9-12 0-4-3-5-5-10-2 5-5 6-5 10 0 7-9 6-9 12zM58-48h28c0-6-9-5-9-12 0-4-3-5-5-10-2 5-5 6-5 10 0 7-9 6-9 12z" fill="#5f7d6b"/><path d="M-72-70v-9M72-70v-9" stroke="#b8923a" stroke-width="1.800"/>' +
      '<path d="M-19 0v-46h38V0z" fill="#f7e3ac"/><path d="M-23-45L0-61l23 16z" fill="#fff4d2"/><circle cy="-51" r="3" fill="#b8923a"/><path d="M-60-19H60" stroke="#fff4d2" stroke-width="2"/><path d="M-6 0v-14a6 6 0 0 1 12 0V0z" fill="#6b4632"/>' +
      finestre([[-53, -33, 7, 10, 1], [-40, -33, 7, 10, 1], [-28, -33, 7, 10, 1], [21, -33, 7, 10, 1], [33, -33, 7, 10, 1], [46, -33, 7, 10, 1], [-53, -14, 7, 10, 1], [-40, -14, 7, 10, 1], [-28, -14, 7, 10, 1], [21, -14, 7, 10, 1], [33, -14, 7, 10, 1], [46, -14, 7, 10, 1], [-14, -36, 7, 12], [-3, -36, 7, 12], [8, -36, 7, 12], [-75, -38, 6, 11], [69, -38, 6, 11]], '#6f8f95'),
    /* Italia: villa di campagna con la torre colombaia */
    villa: '<path d="M-66 0v-36H36V0z" fill="#e9c795"/><path d="M-72-35l14-15h86l14 15z" fill="#b0563a"/><path d="M-30-50v-24h26v24z" fill="#e2bb84"/><path d="M-35-73l18-12 18 12z" fill="#9c4a32"/><path d="M36 0v-24h44V0z" fill="#dcb47c"/><path d="M33-23l6-10h42l6 10z" fill="#b0563a"/><path d="M-66-18H36" stroke="#f6e2bd" stroke-width="1.800"/>' +
      '<path d="M-22 0v-12a6 6 0 0 1 12 0V0z" fill="#6b4632"/>' + archi(41, 0, 3, 13, 9, 15, '#8a5a3a') + finestre([[-58, -31, 7, 9, 1], [-44, -31, 7, 9, 1], [-20, -31, 8, 10], [4, -31, 7, 9, 1], [19, -31, 7, 9, 1], [-58, -13, 7, 9, 1], [-44, -13, 7, 9, 1], [4, -13, 7, 9, 1], [19, -13, 7, 9, 1], [-25, -66, 5, 7], [-14, -66, 5, 7]], '#5c7a6b'),
    /* Stati Uniti e Australia: cantina di pietra e granaio dell'Ottocento */
    granaio: '<path d="M-78 0v-32h74V0z" fill="#b9aa94"/><path d="M-83-31l13-17h58l13 17z" fill="#6f665c"/><path d="M-70-8h12M-52-14h12M-30-7h12M-66-22h10M-22-20h12M-46-25h9" stroke="#998a75" stroke-width="2.500"/><path d="M6 0v-38l8-18 20-12 20 12 8 18V0z" fill="#8e3a2c"/><path d="M2-36l9-22 23-14 23 14 9 22" fill="none" stroke="#f0e6d2" stroke-width="4"/>' +
      '<path d="M22 0v-24h24V0zM22-24L46 0M46-24L22 0" fill="#7a2f24" stroke="#f0e6d2" stroke-width="2"/><path d="M28-40h12v10H28z" fill="#3a1d12" stroke="#f0e6d2" stroke-width="1.500"/><path d="M72 0l4-52h8l4 52M74-18h12M75-34h10" fill="none" stroke="#6b4a2e" stroke-width="2"/><circle cx="80" cy="-58" r="4" fill="#6b4a2e"/><path d="M80-58l11-9M80-58l-11-9M80-58l11 9M80-58l-11 9M80-58v-14M80-58v14" stroke="#d8cdb8" stroke-width="2.500"/>' + archi(-48, 0, 1, 0, 15, 21, '#5a3b2e') + finestre([[-70, -22, 7, 10], [-25, -22, 7, 10]]),
    /* Georgia, Grecia, Balcani: monastero con la cupola su tamburo */
    cupola: '<path d="M-84 0v-16H84V0z" fill="#c7ab80"/><path d="M-84-16h10v-4h-10zM-62-16h10v-4h-10zM52-16h10v-4H52zM74-16h10v-4H74z" fill="#b3966b"/><path d="M-40 0v-32h80V0z" fill="#dcc49a"/><path d="M-44-31l14-13h60l14 13z" fill="#8b6a4a"/><path d="M-19 0v-44L0-57l19 13V0z" fill="#e7d3ac"/><path d="M-22-43L0-59l22 16" fill="none" stroke="#8b6a4a" stroke-width="3"/>' +
      '<path d="M-13-52v-20h26v20z" fill="#e2cca2"/><path d="M-17-71L0-98l17 27z" fill="#7d5a42"/><path d="M0-98v-12M-4-106h8" stroke="#b8923a" stroke-width="2"/><path d="M-5 0v-13a5 5 0 0 1 10 0V0z" fill="#5a3b2e"/>' + finestre([[-9, -68, 4, 12], [-2, -68, 4, 12], [5, -68, 4, 12], [-3, -38, 6, 11], [-33, -23, 4, 11], [29, -23, 4, 11]]) + archi(-76, 0, 2, 17, 9, 12, '#8a6a52') + archi(50, 0, 2, 17, 9, 12, '#8a6a52'),
    museo: '<path d="M-62 0v-5H62V0zM-56-5v-4H56v4z" fill="#cbb891"/><path d="M-58-40h116v-7H-58z" fill="#d8c8a4"/><path d="M-62-47L0-72l62 25z" fill="#e6d8b8"/><path d="M-42-50L0-66l42 16z" fill="#cbb891"/>' +
      [-50, -31, -12, 5, 24, 43].map(function (x) { return '<path d="M' + x + '-9v-31h8v31z" fill="#eee2c6"/><path d="M' + (x - 1.5) + '-40h11v3h-11z" fill="#cbb891"/>'; }).join('') + '<circle cy="-56" r="4.500" fill="#8e1b3a"/>'
  };

  var TIPI = {
    storica: { cielo: 'tramonto', cieli: ['tramonto', 'alba', 'giorno'], edificio: 'castello', verdi: ['#7d8c4f', '#5f7a38', '#46602a'] },
    castello: { cielo: 'alba', cieli: ['alba', 'giorno'], edificio: 'castello', verdi: ['#93a05c', '#6f8a40', '#52702f'] },
    mon: { cielo: 'alba', cieli: ['alba', 'tramonto', 'giorno'], edificio: 'abbazia', verdi: ['#8fa06a', '#6b8547', '#4d6a32'] },
    chateau: { cielo: 'giorno', cieli: ['giorno', 'alba', 'tramonto'], edificio: 'chateau', verdi: ['#8fae74', '#6c9150', '#4e7337'] },
    fam: { cielo: 'giorno', cieli: ['giorno', 'alba'], edificio: 'cascina', verdi: ['#a3b36c', '#7c9a4a', '#5a7a33'] },
    olandese: { cielo: 'giorno', cieli: ['giorno', 'tramonto'], edificio: 'olandese', sfondo: 'tavola', verdi: ['#9cab66', '#74934a', '#547537'] },
    bodega: { cielo: 'alba', cieli: ['alba', 'giorno', 'tramonto'], edificio: 'bodega', sfondo: 'gobbe', verdi: ['#b9ab66', '#939a4a', '#6d7d35'] },
    hacienda: { cielo: 'tramonto', cieli: ['tramonto', 'giorno', 'alba'], edificio: 'hacienda', sfondo: 'cime', verdi: ['#b3a15f', '#8b9348', '#667934'] },
    graticcio: { cielo: 'giorno', cieli: ['giorno', 'alba'], edificio: 'graticcio', sfondo: 'ripido', verdi: ['#86a566', '#64894a', '#466b33'] },
    palazzo: { cielo: 'giorno', cieli: ['giorno', 'alba', 'tramonto'], edificio: 'palazzo', sfondo: 'gobbe', verdi: ['#93ad6c', '#6f924d', '#4f7338'] },
    villa: { cielo: 'alba', cieli: ['alba', 'tramonto', 'giorno'], edificio: 'villa', sfondo: 'gobbe', verdi: ['#a3a95f', '#7f9346', '#5d7633'] },
    granaio: { cielo: 'tramonto', cieli: ['tramonto', 'giorno'], edificio: 'granaio', sfondo: 'gobbe', verdi: ['#b5ab62', '#8f9a4a', '#697e36'] },
    cupola: { cielo: 'alba', cieli: ['alba', 'giorno', 'tramonto'], edificio: 'cupola', sfondo: 'cime', verdi: ['#8f9f62', '#6d8846', '#4e6c33'] },
    coop: { cielo: 'alba', edificio: 'sociale', verdi: ['#b0ac66', '#8a9647', '#667a33'] },
    gruppo: { cielo: 'tramonto', edificio: 'moderna', verdi: ['#8f9a58', '#6f8440', '#4f6a30'] },
    nuova: { cielo: 'giorno', edificio: 'moderna', verdi: ['#9cb878', '#739a52', '#527a39'] },
    reg: { cielo: 'tramonto', edificio: '', verdi: ['#8e9c55', '#69833c', '#4a682c'] },
    luoghi: { cielo: 'giorno', edificio: 'museo', verdi: ['#9db07a', '#7b9656', '#587a3e'] },
    leg: { cielo: 'notte', edificio: 'castello', verdi: ['#3a4a52', '#2b3b40', '#1e2c2f'] },
    eventi: { cielo: 'tramonto', edificio: 'moderna', verdi: ['#a8b56a', '#84994c', '#5f7c37'] }
  };

  function cornice(dentro, classe) {
    return '<svg class="' + (classe || 'copertina') + '" viewBox="0 0 440 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">' + dentro + '</svg>';
  }
  function sfondo(nome, u) {
    var c = CIELI[nome];
    return '<defs><linearGradient id="s' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".75" stop-color="' + c[1] + '"/></linearGradient></defs><rect width="440" height="180" fill="url(#s' + u + ')"/>';
  }
  /* che cosa si vede all'orizzonte */
  var ORIZZONTI = {
    cime: '<path d="M-5 120V84l52-42 30 24 44-46 48 44 30-22 46 40 40-34 48 38 30-26 82 46v34z" fill="#8c95a8" fill-opacity=".75"/><path d="M47 42l-15 12 9 2 7-4 8 5 4-4zM121 20l-17 18 9-2 8 6 9-5 10 2zM199 42l-13 9 9 1 5-3 9 1zM285 48l-12 10 8 0 5-4 9 3z" fill="#fff" fill-opacity=".85"/>',
    tavola: '<path d="M-5 120V96l40-12 34-42 20-6h170l14 8 26 40 40-16 26 10 80 20v30z" fill="#8f93a6" fill-opacity=".7"/><path d="M96 38q20-9 44-3t52-4 60 8q-30 7-70 4t-86-5z" fill="#fff" fill-opacity=".8"/>',
    gobbe: '<path d="M0 104q40-26 92-14t96-14 108 8 144-6v60H0z" fill="#a08a7c" fill-opacity=".35"/>',
    ripido: '<path d="M-5 120V58q60-6 110 18t120 22 130-40 90-14v76z" fill="#6f8f55" fill-opacity=".55"/><path d="M0 70q60-4 104 18M0 84q50-4 96 14M0 98q40-4 84 12M330 66q50-20 112-12M318 82q60-22 124-12M304 98q70-20 138-12" fill="none" stroke="#4d6e3a" stroke-opacity=".5" stroke-width="2.500" stroke-dasharray=".1 5" stroke-linecap="round"/>'
  };
  function uccelli(r) {
    var s = '', x = 60 + r() * 120, y = 26 + r() * 18;
    for (var i = 0; i < 4; i++) s += '<path d="M' + t(x + i * 15) + ' ' + t(y + (i % 2) * 7) + 'q4-5 7 0q4-5 7 0" fill="none" stroke="#5a3b2e" stroke-opacity=".55" stroke-width="1.3" stroke-linecap="round"/>';
    return s;
  }

  /* la cantina sotterranea delle bollicine: volte di gesso, botti e bottiglie a testa in giù */
  function sotterranea(seme, u) {
    var s = sfondo('cantina', u), i, j;
    s += '<path d="M0 180V70C40-10 400-10 440 70v110z" fill="#d9c9ab"/><path d="M40 180V84C80 20 360 20 400 84v96z" fill="#bfa987"/><path d="M96 180V98c30-44 218-44 248 0v82z" fill="#8f7458"/><path d="M158 180v-70c16-24 108-24 124 0v70z" fill="#4a2f26"/>';
    s += '<circle cx="220" cy="112" r="26" fill="#f2b65c" fill-opacity=".28"/><circle cx="220" cy="112" r="7" fill="#ffe2a0"/><path d="M220 60v42" stroke="#3a1d12" stroke-width="1.4"/><path d="M0 180l96-22h248l96 22z" fill="#6d5542"/>';
    [[-1, 100], [1, 340]].forEach(function (lato) {
      s += '<path d="M' + lato[1] + ' 78l' + lato[0] * 92 + ' 92h' + (-lato[0] * 22) + 'l' + (-lato[0] * 78) + '-78z" fill="#6b3f22"/>';
      for (i = 0; i < 5; i++) for (j = 0; j < 2; j++) {
        var x = lato[1] + lato[0] * (10 + i * 17 + j * 2), y = 92 + i * 16 - j * 12;
        s += '<g transform="translate(' + x + ' ' + y + ') rotate(' + lato[0] * 62 + ')"><path d="M-4-12h8v13q0 4-2.500 6v7h-3v-7q-2.500-2-2.500-6z" fill="#2f4a36"/><path d="M-1.700 12h3.400v5h-3.400z" fill="#d9b04a"/></g>';
      }
    });
    return cornice(s);
  }
  /* storia: anfore e qvevri nella terra */
  function antica(seme, u) {
    var r = caso(seme), s = sfondo('tramonto', u);
    s += '<circle cx="' + t(90 + r() * 250) + '" cy="72" r="24" fill="#ffdf9e"/><path d="M0 118l70-48 60 34 72-58 84 66 60-30 94 44v56H0z" fill="#8a5a55"/><path d="M0 132q120-24 220-8t220-6v62H0z" fill="#b98a5c"/><path d="M0 150q140-14 240-4t200-4v38H0z" fill="#94643f"/>';
    function anfora(x, y, k, colore) {
      return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path d="M-7-44h14v4l-3 3v8c14 4 20 14 18 28C20 14 8 26 3 36h-6C-8 26-20 14-22-1c-2-14 4-24 18-28v-8l-3-3z" fill="' + colore + '"/><path d="M-5-36c-14-2-17 6-13 15M5-36c14-2 17 6 13 15" fill="none" stroke="' + colore + '" stroke-width="4"/><path d="M-21-8h42M-21 0h42" stroke="#5a2a1a" stroke-width="2"/><path d="M-18-4l4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3" fill="none" stroke="#f2dcae" stroke-width="1.600"/></g>';
    }
    return cornice(s + anfora(132, 136, 1, '#b5541d') + anfora(312, 140, 0.9, '#a3491a') + anfora(222, 142, 1.25, '#c8642a'));
  }

  function copertina(tipo, seme) {
    var u = ++conto, r = caso(seme);
    if (tipo === 'spum') return sotterranea(seme, u);
    if (tipo === 'storia') return antica(seme, u);
    var p = TIPI[tipo] || TIPI.fam, cielo = p.cieli ? p.cieli[Math.abs(seme || 0) % p.cieli.length] : p.cielo, notte = cielo === 'notte', s = sfondo(cielo, u), x = 150 + r() * 150, i;
    var sole = x > 220 ? 70 + r() * 50 : 320 + r() * 60;
    if (notte) {
      for (i = 0; i < 34; i++) s += '<circle cx="' + t(r() * 440) + '" cy="' + t(r() * 90) + '" r="' + t(0.5 + r() * 1.1) + '" fill="#fff" fill-opacity="' + t(0.4 + r() * 0.6) + '"/>';
      s += '<path d="M' + t(sole) + ' 26a20 20 0 1 0 17 31a17 17 0 0 1-17-31z" fill="' + CIELI.notte[2] + '"/>';
    } else s += '<circle cx="' + t(sole) + '" cy="46" r="32" fill="' + CIELI[cielo][2] + '" fill-opacity=".35"/><circle cx="' + t(sole) + '" cy="46" r="19" fill="' + CIELI[cielo][2] + '"/>' + uccelli(r);
    s += ORIZZONTI[p.sfondo] || '';
    s += '<path d="M0 108q60-34 130-12t150-14 160 12v86H0z" fill="' + p.verdi[0] + '" fill-opacity=".45"/>' + collina(122, 18, p.verdi[0], '', seme + 1, u);
    if (p.edificio) {
      s += '<g transform="translate(' + t(x) + ' 114) scale(.86)"' + (notte ? ' opacity=".82"' : '') + '>' + EDIFICI[p.edificio] + '</g>';
      s += cipresso(t(x - 92), 120, 34) + cipresso(t(x - 102), 122, 26) + cipresso(t(x + 90), 120, 30);
    } else s += cipresso(t(x), 112, 30) + cipresso(t(x + 12), 113, 24) + cipresso(t(x - 11), 113, 22);
    s += collina(134, 16, p.verdi[1], p.verdi[2], seme + 2, u) + collina(164, 12, p.verdi[2], notte ? '#33484a' : '#86a552', seme + 3, u);
    return cornice(s);
  }

  var UVE = { b: ['#c9cf6b', '#a3ad3f', '#eef0b8'], r: ['#5b2350', '#3a1233', '#a86a9c'], g: ['#c77f86', '#a35a64', '#f0c3c4'] };
  function foglia(x, y, k, gira, colore) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + gira + ') scale(' + k + ')"><path d="M0 0C-6-10-22-8-30-18c4-4 4-8 1-13 8 1 11-2 12-9 6 5 11 4 17-4 6 8 11 9 17 4 1 7 4 10 12 9-3 5-3 9 1 13C22-8 6-10 0 0z" fill="' + colore + '"/><path d="M0 0v-36M0-12l-18-9M0-12l18-9M0-22l-9-10M0-22l9-10" stroke="#f4ecd6" stroke-opacity=".5" stroke-width="1.300" fill="none"/></g>';
  }
  function acini(x, y, r0, c, righe) {
    var s = '';
    righe.forEach(function (n, i) {
      for (var k = 0; k < n; k++) {
        var gx = x + (k - (n - 1) / 2) * r0 * 1.75 + (i % 2 ? 1 : -1), gy = y + i * r0 * 1.5;
        s += '<circle cx="' + t(gx) + '" cy="' + t(gy) + '" r="' + r0 + '" fill="' + ((k + i) % 3 ? c[0] : c[1]) + '"/><circle cx="' + t(gx - r0 * 0.32) + '" cy="' + t(gy - r0 * 0.34) + '" r="' + t(r0 * 0.24) + '" fill="' + c[2] + '" fill-opacity=".8"/>';
      }
    });
    return s;
  }
  function grappolo(colore, seme) {
    var u = ++conto, r = caso(seme), c = UVE[colore] || ['#a9a08e', '#8c8372', '#e0d9c9'], s = sfondo('alba', u);
    s += collina(150, 22, '#a9b56f', '#7c9a4a', seme + 1, u);
    s += '<path d="M-6 24C70 2 130 40 210 22s150-16 238 6" fill="none" stroke="#6b4a2e" stroke-width="6" stroke-linecap="round"/><path d="M286 20c22 22 4 38 20 46s16-10 6-12" fill="none" stroke="#7c8f3a" stroke-width="2"/>';
    var x = t(196 + r() * 40);
    s += foglia(x - 52, 22, 1.25, 168 + r() * 24, '#5b8c2a') + foglia(x + 58, 20, 1.15, 160 + r() * 30, '#6f9a35') + foglia(64, 24, 0.95, 170, '#6f9a35') + foglia(384, 24, 1, 190, '#5b8c2a');
    s += '<path d="M' + x + ' 20v22" stroke="#6b4a2e" stroke-width="4"/>' + acini(x, 48, 10.5, c, [4, 5, 6, 5, 4, 3, 2, 1]);
    s += '<path d="M112 22v12M336 18v12" stroke="#6b4a2e" stroke-width="2.500"/>' + acini(112, 38, 6.500, c, [3, 4, 4, 3, 2, 1]) + acini(336, 34, 6, c, [3, 4, 3, 2, 1]);
    return cornice(s);
  }

  /* icone a tratto 24x24 */
  var ICONE = {
    fam: '<path d="M3 20V10l6-5 6 5v10zM15 20v-8h6v8M7.500 20v-5h3v5"/>', coop: '<circle cx="7.500" cy="15.500" r="4.500"/><circle cx="16.500" cy="15.500" r="4.500"/><circle cx="12" cy="7.500" r="4"/>',
    spum: '<path d="M8.500 3h7l-1 9a2.500 2.500 0 0 1-5 0zM12 14.500V21M8.500 21h7M11.500 6v.1M13 8.500v.1"/>', gruppo: '<path d="M4 21V8l6-4v17M10 21V10h10v11zM13 13.500h1.500M17 13.500h.5M13 17h1.500M17 17h.5"/>',
    mon: '<path d="M12 2v5M10 4h4M6 21V12l6-5 6 5v9zM10 21v-4a2 2 0 0 1 4 0v4"/>', reg: '<path d="M2 18c4-9 8-9 11-3 2-4 5-5 9 3M5 21h14M16 5.500a2 2 0 1 0 .1 0"/>',
    storia: '<path d="M9.500 3h5M10.500 3v4C7 8.500 6 11 7 14c.8 2.500 3 4 3.500 7h3c.5-3 2.700-4.500 3.500-7 1-3 0-5.500-3.500-7V3M7 12h10"/>', luoghi: '<path d="M3 9l9-6 9 6zM4 21h16M6 9v9M10 9v9M14 9v9M18 9v9"/>',
    leg: '<path d="M14 3a9 9 0 1 0 7 13A8 8 0 0 1 14 3zM19 4v4M17 6h4"/>', eventi: '<path d="M4 21V9l8-6 8 6v12M4 9h16M9 21v-6h6v6M12 3v-1"/>', tempo: '<path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9"/>',
    botte: '<path d="M6 4h12c2.500 5 2.500 11 0 16H6C3.500 15 3.500 9 6 4zM4.500 9h15M4.500 15h15M12 4v16"/>', persona: '<circle cx="12" cy="8" r="4"/><path d="M4.500 21c.5-5 3.500-7.500 7.500-7.500s7 2.500 7.500 7.500"/>',
    documento: '<path d="M6 3h9l4 4v14H6zM15 3v4h4M9 11h7M9 14.500h7M9 18h4"/>', lente: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.300 15.300L21 21M7.600 10.700l2 2 3.800-4.200"/>', lampo: '<path d="M12 3a6 6 0 0 0-3.500 11c.8.700 1 1.500 1 2.500h5c0-1 .2-1.800 1-2.500A6 6 0 0 0 12 3zM10 20h4"/>', libro: '<path d="M12 6c-2-2-5-2.500-9-2v14c4-.5 7 0 9 2 2-2 5-2.500 9-2V4c-4-.5-7 0-9 2zM12 6v14"/>'
  };
  function icona(nome, colore) {
    return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"' + (colore ? ' style="color:' + colore + '"' : '') + '><g fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round">' + (ICONE[nome] || ICONE.fam) + '</g></svg>';
  }
  function fregio() {
    var s = '<path d="M4 20C60 2 90 34 150 18s90-12 150 2 90 14 136-4" fill="none" stroke="#8a6a3a" stroke-width="2.600" stroke-linecap="round"/>';
    [[46, 14, 170], [118, 22, 10], [196, 12, 170], [262, 13, 10], [330, 22, 175], [404, 22, 10]].forEach(function (f, i) { s += foglia(f[0], f[1], 0.42, f[2], i % 2 ? '#5b8c2a' : '#7c9a4a'); });
    s += acini(84, 24, 3, UVE.r, [3, 3, 2, 1]) + acini(230, 18, 3, UVE.b, [3, 3, 2, 1]) + acini(368, 26, 3, UVE.g, [3, 3, 2, 1]);
    return '<svg class="fregio" viewBox="0 0 440 44" aria-hidden="true" focusable="false">' + s + '</svg>';
  }
  function botti() {
    var s = ''; for (var i = 0; i < 7; i++) s += botte(34 + i * 62, 44, 27); for (i = 0; i < 6; i++) s += botte(65 + i * 62, -2, 27);
    return '<svg class="botti" viewBox="0 -32 440 104" aria-hidden="true" focusable="false">' + s + '</svg>';
  }
  /* quale paesaggio per una voce: categoria, profilo della scheda e anno di fondazione */
  var STILI = { ZA: 'olandese', NA: 'olandese', ES: 'bodega', PT: 'bodega', AR: 'hacienda', CL: 'hacienda', MX: 'hacienda', PE: 'hacienda', BO: 'hacienda', UY: 'hacienda', BR: 'hacienda', PY: 'hacienda',
    DE: 'graticcio', CH: 'graticcio', LI: 'graticcio', LU: 'graticcio', AT: 'palazzo', HU: 'palazzo', CZ: 'palazzo', SK: 'palazzo', SI: 'palazzo', HR: 'palazzo', PL: 'palazzo', RO: 'palazzo', IT: 'villa', MT: 'villa',
    US: 'granaio', CA: 'granaio', AU: 'granaio', NZ: 'granaio' };
  var CUPOLE = ' GE AM GR CY RS BG RO MD MK ME BA RU UA AL XK TR EG ';
  function tipoDi(cat, anno, profilo, iso) {
    if (cat === 'mon' && iso && CUPOLE.indexOf(' ' + iso + ' ') !== -1) return 'cupola';
    if (cat !== 'fam') return cat;
    var antica = typeof anno === 'number' && anno < 1900;
    if (antica && STILI[iso] && !(anno < 1500 && iso === 'IT')) return STILI[iso];
    if (antica) return anno < 1500 ? 'storica' : anno < 1700 ? 'castello' : 'chateau';
    return profilo === 'nuova' || (typeof anno === 'number' && anno >= 2000) ? 'nuova' : 'fam';
  }
  return { copertina: copertina, grappolo: grappolo, icona: icona, fregio: fregio, botti: botti, tipoDi: tipoDi, TIPI: Object.keys(TIPI).concat(['spum', 'storia']), ICONE: Object.keys(ICONE) };
})();
if (typeof module !== 'undefined') module.exports = Disegni;

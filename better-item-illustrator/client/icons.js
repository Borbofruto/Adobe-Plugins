/*
 * Better Item para Illustrator - ícones do painel.
 * Desenhados aqui, em SVG 16x16, no estilo dos painéis do Illustrator (formas chapadas,
 * traço de 1 px, cor do texto). Não são arquivos da Adobe: só seguem a mesma linguagem,
 * para que cada opção seja reconhecida por quem já usa o Illustrator.
 * Uso no HTML: <button data-icon="alignLeft" title="...">. O ícone entra antes do texto.
 */
var BIIcons = (function () {
  'use strict';
  var R = function (x, y, w, h, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (extra || '') + '/>'; };
  var DIM = ' opacity=".55"';
  var ANCHOR = function (x, y, filled) {
    return '<rect x="' + (x - 1.5) + '" y="' + (y - 1.5) + '" width="3" height="3"' +
      (filled ? '' : ' fill="none" stroke="currentColor" stroke-width="1"') + '/>';
  };
  var DOT = function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="1.4"/>'; };
  var LINE = function (d, w, extra) { return '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1) + '"' + (extra || '') + '/>'; };
  var ARROW = function (d) { return '<path d="' + d + '"/>'; };

  var I = {
    // ---- Alinhar (mesma leitura do painel Alinhar do Illustrator)
    alignLeft:    R(1, 1, 1, 14) + R(3, 3, 10, 4) + R(3, 9, 6, 4),
    alignHCenter: R(7, 1, 1, 14) + R(2, 3, 11, 4) + R(4, 9, 7, 4),
    alignRight:   R(14, 1, 1, 14) + R(3, 3, 10, 4) + R(7, 9, 6, 4),
    alignTop:     R(1, 1, 14, 1) + R(3, 3, 4, 10) + R(9, 3, 4, 6),
    alignVCenter: R(1, 7, 14, 1) + R(3, 2, 4, 11) + R(9, 4, 4, 7),
    alignBottom:  R(1, 14, 14, 1) + R(3, 3, 4, 10) + R(9, 7, 4, 6),
    // Centralizar nos dois eixos (o Illustrator recente também tem este botão)
    alignCenterBoth: R(7, 1, 1, 14) + R(1, 7, 14, 1) + R(4, 4, 7, 7),
    key: '<circle cx="5" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="1.4"/>' + R(8, 7.3, 7, 1.4) + R(12, 8, 1.4, 3) + R(14, 8, 1, 2.5),

    // ---- Alinhar a / extremos (seleção, prancheta, objeto-chave)
    toSelection: LINE('M2.5 2.5h11v11h-11z', 1, ' stroke-dasharray="2 1.5"') +
      R(1, 1, 3, 3) + R(12, 1, 3, 3) + R(1, 12, 3, 3) + R(12, 12, 3, 3),
    toArtboard: LINE('M1.5 1.5h13v13h-13z') + R(4, 4, 5, 5),
    toKey: LINE('M1.5 1.5h13v13h-13z', 1, ' stroke-dasharray="2 1.5"') + LINE('M5 5h6v6h-6z', 2),

    // ---- Alvo
    targetObjects: ARROW('M4 1.5v11.8l2.9-2.7 1.9 4.3 1.9-.8-1.9-4.2h3.9z'),
    targetPoints: LINE('M1.5 12.5 C4 3 12 3 14.5 12.5') + ANCHOR(2, 12.5) + ANCHOR(8, 5.4, true) + ANCHOR(14, 12.5),
    targetSegments: LINE('M1 13.5 3 11', 1, DIM) + LINE('M13 11 15 13.5', 1, DIM) +
      LINE('M3.5 10.5 C5 4 11 4 12.5 10.5', 2) + ANCHOR(3.5, 10.5) + ANCHOR(12.5, 10.5),

    // ---- Orientação
    orientGlobal: LINE('M3 13V2.5M3 13h10.5') + ARROW('M3 1l-2 3h4zM15 13l-3-2v4z'),
    orientAngle: LINE('M1.5 14h13M1.5 14 12 3.5') + LINE('M8.5 14a7 7 0 0 0-2-4.9', 1),
    orientKey: LINE('M3 13 13 3', 2.4) + ANCHOR(3, 13) + ANCHOR(13, 3) + LINE('M1 9.5 9.5 1', 1, DIM),

    // ---- Base de medida
    basisBounds: LINE('M3.5 3.5h9v9h-9z', 1, DIM) + R(2, 2, 3, 3) + R(11, 2, 3, 3) + R(2, 11, 3, 3) + R(11, 11, 3, 3),
    basisMass: '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.2"/>' +
      '<path d="M8 8V2a6 6 0 0 1 6 6zM8 8v6a6 6 0 0 1-6-6z"/>',
    // Distribuição (desenhados no eixo X; a página gira para Y)
    distCenters: R(1, 5, 3, 6, DIM) + R(6, 2, 3, 12, DIM) + R(12, 4, 3, 8, DIM) +
      R(2, 1, 1, 14) + R(7, 1, 1, 14) + R(13, 1, 1, 14),
    distGap: R(1, 3, 4, 10, DIM) + R(11, 3, 4, 10, DIM) + R(6, 7, 4, 1) + R(5.5, 5, 1, 6) + R(9.5, 5, 1, 6),
    distContact: '<circle cx="4.5" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="1.2"/>' +
      '<circle cx="11.5" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="1.2"/>' + R(7.5, 3, 1, 10),
    axisX: R(2, 7, 12, 1) + ARROW('M0.5 7.5 4 4.5v6zM15.5 7.5 12 4.5v6z'),
    axisY: R(7, 2, 1, 12) + ARROW('M7.5 0.5 4.5 4h6zM7.5 15.5 4.5 12h6z'),

    // ---- Transformar
    rotate: LINE('M2 14h12M2 14 11.5 4.5') + LINE('M9 14a7 7 0 0 0-2-5', 1) + ARROW('M13.5 2.5 10 3.5l2.5 2.5z'),
    angle: LINE('M1.5 14h13M1.5 14 12 3.5') + LINE('M8.5 14a7 7 0 0 0-2-4.9', 1),
    link: LINE('M6.5 9.5 9.5 6.5') + LINE('M7 4.5l1.6-1.6a2.5 2.5 0 0 1 3.5 3.5L10.5 8M9 11.5l-1.6 1.6a2.5 2.5 0 0 1-3.5-3.5L5.5 8', 1.4),
    refresh: LINE('M13 8a5 5 0 1 1-1.5-3.6', 1.4) + ARROW('M14 1.5v5h-5z'),

    // ---- Tipos de alça (ponto de canto e suave como no painel Controle; Vetor e Automática no mesmo traço)
    handleFree: LINE('M1.5 14 8 6 14.5 14') + LINE('M8 6 3 3M8 6l5.5-1', 1, DIM) + DOT(3, 3) + DOT(13.5, 5) + ANCHOR(8, 6, true),
    handleAligned: LINE('M1.5 14C2 7 5 6 8 6s6 1 6.5 8') + LINE('M2.5 6h11', 1, DIM) + DOT(2.5, 6) + DOT(13.5, 6) + ANCHOR(8, 6, true),
    handleVector: LINE('M1.5 14 8 4 14.5 14') + DOT(5.6, 7.7) + DOT(10.4, 7.7) + ANCHOR(8, 4, true),
    handleAuto: LINE('M1.5 14C2 7 5 6 8 6s6 1 6.5 8') + LINE('M2.5 6h11', 1, ' stroke-dasharray="1.5 1.2"') +
      '<circle cx="2.5" cy="6" r="1.3" fill="none" stroke="currentColor"/><circle cx="13.5" cy="6" r="1.3" fill="none" stroke="currentColor"/>' +
      ANCHOR(8, 6, true),

    // ---- Listas
    up: LINE('M4 10l4-4 4 4', 1.5),
    down: LINE('M4 6l4 4 4-4', 1.5),
    trash: LINE('M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.7 9h5.6l.7-9') + LINE('M7 7v4.5M9 7v4.5'),
    plus: R(7, 2, 2, 12) + R(2, 7, 12, 2)
  };

  function svg(name) {
    var body = I[name];
    if (!body) { return ''; }
    return '<svg class="ico" viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">' + body + '</svg>';
  }

  // Põe o ícone em todo elemento com data-icon (antes do texto, se houver).
  function apply(root) {
    var els = (root || document).querySelectorAll('[data-icon]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.getAttribute('data-icon-done')) { continue; }
      el.insertAdjacentHTML('afterbegin', svg(el.getAttribute('data-icon')));
      el.setAttribute('data-icon-done', '1');
      if (!el.getAttribute('aria-label') && el.title) { el.setAttribute('aria-label', el.title); }
    }
  }

  return { svg: svg, apply: apply, names: function () { return Object.keys(I); } };
}());

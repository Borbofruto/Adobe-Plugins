/*
 * Better Item para Illustrator - expressões nos campos numéricos.
 * Avalia contas como "272-50" ou "34 * ((14-50)/3)" sem usar eval.
 * Aceita números com ponto ou vírgula decimal, + - * / ^ (potência), parênteses
 * e sinais unários. Também aceita × e x para multiplicar, ÷ e : para dividir.
 * Devolve um número finito, ou null se a expressão for inválida.
 */
var BICalc = (function () {
  'use strict';

  function tokenize(src) {
    var out = [], i = 0, n = src.length, c, m, re = /^(\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?/i;
    while (i < n) {
      c = src.charAt(i);
      if (/\s/.test(c)) { i++; continue; }
      m = re.exec(src.slice(i));
      if (m) {
        out.push({ t: 'n', v: parseFloat(m[0].replace(',', '.')) });
        i += m[0].length; continue;
      }
      if (c === '×' || c === 'x' || c === 'X' || c === '*') { out.push({ t: '*' }); }
      else if (c === '÷' || c === ':' || c === '/') { out.push({ t: '/' }); }
      else if (c === '−' || c === '–') { out.push({ t: '-' }); }
      else if ('+-^()'.indexOf(c) >= 0) { out.push({ t: c }); }
      else { return null; }
      i++;
    }
    return out;
  }

  // Gramática:  soma := produto (('+'|'-') produto)*
  //             produto := unario (('*'|'/') unario)*
  //             unario := ('+'|'-') unario | potencia
  //             potencia := atomo ('^' unario)?
  //             atomo := numero | '(' soma ')'
  function evaluate(text) {
    if (text === null || text === undefined) { return null; }
    var toks = tokenize(String(text)), pos = 0;
    if (!toks || !toks.length) { return null; }
    function peek() { return pos < toks.length ? toks[pos].t : null; }
    function sum() {
      var v = product(), op;
      while ((op = peek()) === '+' || op === '-') { pos++; v = op === '+' ? v + product() : v - product(); }
      return v;
    }
    function product() {
      var v = unary(), op;
      while ((op = peek()) === '*' || op === '/') { pos++; v = op === '*' ? v * unary() : v / unary(); }
      return v;
    }
    function unary() {
      var op = peek();
      if (op === '+') { pos++; return unary(); }
      if (op === '-') { pos++; return -unary(); }
      return power();
    }
    function power() {
      var v = atom();
      if (peek() === '^') { pos++; v = Math.pow(v, unary()); }
      return v;
    }
    function atom() {
      var tk = toks[pos];
      if (!tk) { throw 0; }
      if (tk.t === 'n') { pos++; return tk.v; }
      if (tk.t === '(') {
        pos++;
        var v = sum();
        if (peek() !== ')') { throw 0; }
        pos++;
        return v;
      }
      throw 0;
    }
    var result;
    try { result = sum(); } catch (e) { return null; }
    if (pos !== toks.length || typeof result !== 'number' || !isFinite(result)) { return null; }
    return result;
  }

  // Texto que é só um número (com sinal opcional): pode ir para o documento enquanto se digita.
  function isPlainNumber(text) {
    return /^\s*[-+−]?(\d+(?:[.,]\d+)?|[.,]\d+)\s*$/.test(String(text));
  }

  return { evaluate: evaluate, isPlainNumber: isPlainNumber };
}());

if (typeof module !== 'undefined' && module.exports) { module.exports = BICalc; }

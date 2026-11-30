/* Testes das expressões nos campos numéricos (client/calc.js). */
var C = require('../client/calc.js');
var ok = 0, total = 0;
function near(a, b) { return a !== null && Math.abs(a - b) < 1e-9; }
function eq(txt, want) {
  total++;
  var got = C.evaluate(txt);
  if ((want === null && got === null) || (want !== null && near(got, want))) { ok++; }
  else { console.log('FALHOU: "' + txt + '" deu ' + got + ', esperado ' + want); }
}
eq('272-50', 222);
eq('34 * ((14-50)/3)', -408);
eq('10', 10); eq('-5', -5); eq('+5', 5); eq('1,5', 1.5); eq('.5', 0.5); eq('2.5*2', 5);
eq('2+3*4', 14); eq('(2+3)*4', 20); eq('10/4', 2.5); eq('2^3', 8); eq('-2^2', -4); eq('2^-1', 0.5);
eq('--3', 3); eq('3 - -2', 5); eq('6 × 7', 42); eq('6x7', 42); eq('9 ÷ 3', 3); eq('9:3', 3); eq('5 − 2', 3);
eq('100/3*3', 100); eq('  42  ', 42); eq('1e3', 1000);
eq('', null); eq('   ', null); eq('272-', null); eq('(1+2', null); eq('1+2)', null); eq('1/0', null);
eq('abc', null); eq('2(3)', null); eq('alert(1)', null); eq('1..2', null); eq('*3', null);
function plain(txt, want) { total++; if (C.isPlainNumber(txt) === want) { ok++; } else { console.log('FALHOU isPlainNumber "' + txt + '"'); } }
plain('12', true); plain('-12,5', true); plain('.5', true); plain('12-3', false); plain('1,', false); plain('-', false); plain('(3)', false);
console.log(ok + ' de ' + total + ' verificações passaram.');
if (ok !== total) { process.exit(1); }

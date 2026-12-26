import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const FB = load(['js/core/util.js', 'js/core/lang.js', 'js/core/text.js', 'js/core/expr.js']);
const { parse, evaluate, equivalent, toTex, constantRatio } = FB.expr;
const same = (a, b, vars) => equivalent(parse(a, vars), parse(b, vars), vars);

test('reads the ways students write the same thing', () => {
  const v = ['g', 'h', 'm', 'v0', 'theta', 'mu', 'k', 'x', 'M', 'R', 'm1', 'm2'];
  for (const [a, b] of [
    ['sqrt(2gh)', '(2*g*h)^0.5'], ['√(2gh)', 'sqrt(2 g h)'], ['mgh', 'm*g*h'], ['v_0^2/(2g)', 'v0^2/2/g'],
    ['m g sinθ', 'm*g*sin(theta)'], ['g(sinθ - μcosθ)', 'g*sin(theta)-mu*g*cos(theta)'], ['sin 2theta', '2 sin(theta) cos(theta)'],
    ['sin^2(theta)+cos^2(theta)', '1'], ['½'.replace('½', '1/2') + ' k x²', '0.5*k*x^2'], ['(m2-m1)g/(m1+m2)', '-(m1-m2)*g/(m2+m1)'],
    ['2^-1 m', 'm/2'], ['-x^2', '-(x^2)'], ['2x^2/4', 'x^2/2'], ['e'.replace('e', 'exp(-k x)'), '1/exp(k*x)'], ['|−x|'.replace('−', '-'), 'x'],
    ['mR^2(M/m)', 'M*R*R'], ['sin^-1(x/3)', 'asin(x/3)'],
  ]) assert.ok(same(a, b, v), `${a}  ==  ${b}`);
});

test('tells different things apart', () => {
  const v = ['g', 'h', 'theta', 'm'];
  for (const [a, b] of [['sqrt(gh)', 'sqrt(2gh)'], ['g sin(theta)', 'g cos(theta)'], ['m g h', 'm g'], ['2gh', '2g/h'], ['g h^2', 'g h']])
    assert.ok(!same(a, b, v), `${a}  !=  ${b}`);
});

test('minus binds and divides left to right like a calculator', () => {
  assert.equal(evaluate(parse('2-3-4')), -5);
  assert.equal(evaluate(parse('2/4/2')), 0.25);
  assert.equal(evaluate(parse('2^3^2')), 512);
  assert.equal(evaluate(parse('-2^2')), -4);
  assert.equal(evaluate(parse('3.2x10^-6')).toPrecision(4), '0.000003200');
  assert.equal(evaluate(parse('1.5e3+1')), 1501);
  assert.ok(Math.abs(evaluate(parse('sin(30)'), {}, true) - 0.5) < 1e-12);
  assert.ok(Math.abs(evaluate(parse('atan(1)'), {}, true) - 45) < 1e-12);
});

test('bad input gives a plain message, not a crash', () => {
  for (const s of ['', '2*', '(2+3', 'q', '2 # 3', ')', 'sin']) assert.throws(() => parse(s, ['m']), FB.expr.ExprError, s);
});

test('spots a constant-factor slip', () => {
  const v = ['m', 'v'];
  assert.equal(constantRatio(parse('m v^2', v), parse('1/2 m v^2', v), v), 2);
  assert.equal(constantRatio(parse('m v', v), parse('1/2 m v^2', v), v), null);
});

test('preview TeX renders', () => {
  const v = ['g', 'h', 'v0', 'theta', 'mu', 'm1', 'omega0'];
  for (const s of ['sqrt(2gh)', '(v0 sin(theta))^2/(2g)', '-g(sin(theta)-mu cos(theta))', 'm1/(m1+2)', 'exp(-g h)', 'omega0^2', '2*3', 'g-(h-2)'])
    assert.doesNotThrow(() => katex.renderToString(toTex(parse(s, v)), { throwOnError: true }), s);
  assert.equal(toTex(parse('g-(h-2)', v)), 'g-\\left(h-2\\right)');
  assert.equal(toTex(parse('(-g)*h/2', v)), '-\\frac{g\\,h}{2}');
  assert.equal(toTex(parse('(g/h)^(1/3)', v)), '{\\left(\\frac{g}{h}\\right)}^{\\frac{1}{3}}');
});

test('numbers print at the right precision', () => {
  assert.equal(FB.texNum(0.000321, 3), '3.21\\times 10^{-4}');
  assert.equal(FB.texNum(12.345, 3), '12.3');
  assert.equal(FB.texNum(99.96, 3), '100');
  assert.equal(FB.texNum(1234.5, 3), '1235');
  assert.equal(FB.texGiven(0.1 + 0.2), '0.3');
  assert.equal(FB.txtNum(-4.5e-7, 2), '−4.5 × 10⁻⁷');
});

test('markup escapes HTML and keeps math', () => {
  const out = FB.md('**Bold $x^2$** and <img src=x onerror=alert(1)>');
  assert.match(out, /<strong>/); assert.match(out, /katex/); assert.doesNotMatch(out, /<img/);
  assert.match(FB.md('\\[ x = 1 \\]'), /class="eq"/);
  assert.match(FB.md('- a\n- b'), /<ul><li>a<\/li><li>b<\/li><\/ul>/);
});

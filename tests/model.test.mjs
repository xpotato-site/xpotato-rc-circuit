import test from 'node:test';
import assert from 'node:assert/strict';
import { solve, voltageAt, gainAt, format } from '../src/model.mjs';

const fields = { 'r-value': '1', 'r-unit': 'kΩ', 'c-value': '100', 'c-unit': 'nF', 'v-initial': '0', 'v-target': '5' };
const model = changes => solve({ ...fields, ...changes });
function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) <= 2e-12 * Math.abs(expected), `${actual} ≠ ${expected}`);
}

test('1 kΩ・100 nF の充放電', () => {
  const charge = model();
  near(charge.tau, 1e-4);
  near(charge.cutoff, 1591.549430918953);
  assert.equal(voltageAt(charge, 0), 0);
  near(voltageAt(charge, charge.tau), 3.1606027941427883);
  near(voltageAt(charge, 5 * charge.tau), 5 * (1 - Math.exp(-5)));
  const discharge = model({ 'v-initial': '5', 'v-target': '0' });
  assert.equal(voltageAt(discharge, 0), 5);
  near(voltageAt(discharge, discharge.tau), 1.8393972058572117);
});

test('一定電圧と符号をまたぐ遷移', () => {
  const flat = model({ 'v-initial': '-3', 'v-target': '-3' });
  for (const k of [0, 0.1, 1, 5]) assert.equal(voltageAt(flat, k * flat.tau), -3);
  const signed = model({ 'v-initial': '-1000', 'v-target': '+1000' });
  for (const k of [0, 0.25, 1, 5]) near(voltageAt(signed, k * signed.tau), 1000 - 2000 * Math.exp(-k));
});

test('SI 接頭辞と指数表記', () => {
  for (const [r, unit] of [['1e3', 'Ω'], ['1.', 'kΩ'], ['.001', 'MΩ']]) {
    assert.equal(model({ 'r-value': r, 'r-unit': unit }).resistance, 1000);
  }
  for (const [c, unit] of [['100000', 'pF'], ['1e2', 'nF'], ['0.1', 'µF'], ['1E-4', 'mF'], ['+1e-7', 'F']]) {
    assert.equal(model({ 'c-value': c, 'c-unit': unit }).capacitance, 1e-7);
  }
});

test('空欄・非数・範囲外を拒否', () => {
  for (const field of ['r-value', 'c-value', 'v-initial', 'v-target']) {
    for (const bad of ['', '  ', 'Infinity', '-Infinity', 'NaN', '0x10', '1e', '1,2', '2 V', '1e999', '1e-999', null]) {
      assert.throws(() => model({ [field]: bad }), RangeError);
    }
  }
  for (const field of ['r-value', 'c-value']) {
    for (const bad of ['0', '-1', '1e-24', '1e24']) assert.throws(() => model({ [field]: bad }), RangeError);
  }
  for (const field of ['v-initial', 'v-target']) {
    for (const bad of ['1000.01', '-1000.01']) assert.throws(() => model({ [field]: bad }), RangeError);
  }
  for (const field of ['r-unit', 'c-unit']) assert.throws(() => model({ [field]: '?' }), RangeError);
});

test('換算後の両端で時定数と周波数が有限', () => {
  const small = model({ 'r-value': '1e-9', 'r-unit': 'MΩ', 'c-value': '.001', 'c-unit': 'pF' });
  const big = model({ 'r-value': '1e9', 'c-value': '1e12' });
  near(small.tau, 1e-18);
  near(big.tau, 1e15);
  for (const m of [small, big]) for (const n of [m.tau, m.cutoff]) assert.ok(Number.isFinite(n) && n > 0);
  assert.equal(format(-0, 'V'), '0 V');
});

test('遮断点と上下 1 桁の利得', () => {
  const m = model();
  const corner = gainAt(m, m.cutoff);
  near(corner.amplitude, 1 / Math.sqrt(2));
  near(corner.db, -3.01029995664);
  for (const ratio of [0.1, 10]) {
    const gain = gainAt(m, m.cutoff * ratio);
    near(gain.amplitude, 1 / Math.sqrt(1 + ratio ** 2));
    near(gain.db, -10 * Math.log10(1 + ratio ** 2));
  }
});

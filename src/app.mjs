import { solve, voltageAt, gainAt, format } from './model.mjs';

const el = id => document.getElementById(id);
const write = (id, value) => { el(id).textContent = value; };
const form = el('settings');
const results = el('results');
const slider = el('time-position');
const left = 99, right = 320, top = 12, bottom = 135;
let circuit;

function svgNode(tag, attrs, parent) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  parent.append(node);
  return node;
}
function line(group, x1, y1, x2, y2, guide = false) {
  svgNode('line', { x1, y1, x2, y2, class: guide ? 'guide' : '' }, group);
}
function xAt(fraction) { return left + fraction * (right - left); }
function yAt(fraction) { return bottom - fraction * (bottom - top); }
function xTick(group, fraction, label, guide = false) {
  const x = xAt(fraction);
  line(group, x, top, x, bottom, guide);
  svgNode('text', { x, y: bottom + 20, 'text-anchor': 'middle' }, group).textContent = label;
}
function yTick(group, fraction, label) {
  const y = yAt(fraction);
  line(group, left, y, right, y);
  svgNode('text', { x: left - 6, y: y + 4, 'text-anchor': 'end' }, group).textContent = label;
}
function curve(id, ordinate) {
  const points = [];
  for (let i = 0; i <= 200; i++) {
    const fraction = i / 200;
    points.push(`${i ? 'L' : 'M'}${xAt(fraction).toFixed(3)} ${ordinate(fraction).toFixed(3)}`);
  }
  el(id).setAttribute('d', points.join(' '));
}
function point(id, x, y) {
  el(id).setAttribute('cx', x);
  el(id).setAttribute('cy', y);
}
function timeY(k) {
  const { initial, target } = circuit;
  if (initial === target) return yAt(0.5);
  return yAt(initial < target ? -Math.expm1(-k) : Math.exp(-k));
}
function track() {
  if (!circuit) return;
  const k = slider.valueAsNumber;
  const seconds = k * circuit.tau;
  const time = format(seconds, 's');
  const reading = `${time}（${k}τ）　Vc = ${format(voltageAt(circuit, seconds), 'V')}`;
  slider.setAttribute('aria-valuetext', reading);
  el('tracked').value = reading;
  const x = xAt(k / 5);
  for (const [name, value] of Object.entries({ x1: x, x2: x, y1: top, y2: bottom })) el('cursor').setAttribute(name, value);
  point('time-point', x, timeY(k));
}
function timePlot(atTau) {
  const { initial, target, tau } = circuit;
  const grid = el('time-grid');
  grid.replaceChildren();
  for (let k = 0; k <= 5; k++) xTick(grid, k / 5, k, k === 1);
  if (initial === target) {
    yTick(grid, 0.5, format(initial, 'V'));
    write('progress', '初期電圧と目標電圧が等しいため、電圧は一定です。');
  } else {
    yTick(grid, 0, format(Math.min(initial, target), 'V'));
    yTick(grid, 1, format(Math.max(initial, target), 'V'));
    line(grid, left, timeY(1), xAt(0.2), timeY(1), true);
    write('progress', 'τ で全変化量の 63.2% 進みます。目標までの電圧差は初めの 36.8% です。');
  }
  curve('time-curve', fraction => timeY(fraction * 5));
  const one = `${format(tau, 's')} · ${format(atTau, 'V')}`;
  const five = `${format(5 * tau, 's')} · ${format(voltageAt(circuit, 5 * tau), 'V')}`;
  write('one-tau', one);
  write('five-tau', five);
  write('time-desc', `初期 ${format(initial, 'V')}、目標 ${format(target, 'V')}。τ で ${one}、5τ で ${five}。`);
  track();
}
function gainPlot() {
  const { cutoff } = circuit;
  const grid = el('gain-grid');
  grid.replaceChildren();
  for (let power = -2; power <= 2; power++) xTick(grid, (power + 2) / 4, 10 ** power, power === 0);
  const height = db => 1 + db / 44;
  for (const db of [0, -20, -40]) yTick(grid, height(db), db);
  const corner = gainAt(circuit, cutoff);
  const y = yAt(height(corner.db));
  line(grid, left, y, xAt(0.5), y, true);
  curve('gain-curve', fraction => yAt(height(gainAt(circuit, cutoff * 10 ** (4 * fraction - 2)).db)));
  point('gain-point', xAt(0.5), y);
  const band = `${format(0.01 * cutoff, 'Hz')} 〜 ${format(100 * cutoff, 'Hz')}`;
  write('band', band);
  write('corner', `${corner.amplitude.toPrecision(5)} 倍 · ${corner.db.toFixed(4)} dB`);
  write('gain-desc', `${band}。周波数が高いほど利得が下がり、${format(cutoff, 'Hz')} で −3.0103 dB になります。`);
}
function calculate() {
  for (const field of form.querySelectorAll('[aria-invalid]')) field.removeAttribute('aria-invalid');
  try {
    circuit = solve(Object.fromEntries(new FormData(form)));
  } catch (error) {
    if (!error.field) throw error;
    circuit = null;
    results.hidden = true;
    for (const key of ['tau', 'cutoff', 'atTau']) delete results.dataset[key];
    el(error.field).setAttribute('aria-invalid', 'true');
    write('problem', error.message);
    return;
  }
  write('problem', '');
  const atTau = voltageAt(circuit, circuit.tau);
  Object.assign(results.dataset, { tau: circuit.tau, cutoff: circuit.cutoff, atTau });
  write('tau', format(circuit.tau, 's'));
  write('cutoff', format(circuit.cutoff, 'Hz'));
  timePlot(atTau);
  gainPlot();
  results.hidden = false;
}
function preset(initial, target) {
  el('v-initial').value = initial;
  el('v-target').value = target;
  slider.value = '1';
  calculate();
}
el('charge').addEventListener('click', () => preset('0', '5'));
el('discharge').addEventListener('click', () => preset('5', '0'));
form.addEventListener('input', calculate);
form.addEventListener('change', calculate);
form.addEventListener('submit', event => { event.preventDefault(); calculate(); });
slider.addEventListener('input', track);
calculate();

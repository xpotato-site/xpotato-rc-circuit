const resistanceUnits = { 'Ω': 0, 'kΩ': 3, 'MΩ': 6 };
const capacitanceUnits = { pF: -12, nF: -9, 'µF': -6, mF: -3, F: 0 };
const decimal = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))(?:e([+-]?\d+))?$/i;

class InputError extends RangeError {
  constructor(field, message) {
    super(message);
    this.field = field;
  }
}

function unitExponent(fields, field, units) {
  const unit = fields[field];
  if (typeof unit !== 'string' || !Object.hasOwn(units, unit)) {
    throw new InputError(field, '一覧から単位を選んでください。');
  }
  return units[unit];
}

function quantity(fields, field, shift, min, max, label, range) {
  const raw = fields[field];
  const token = typeof raw === 'string' || typeof raw === 'number' ? String(raw).trim() : '';
  const match = decimal.exec(token);
  if (!match) throw new InputError(field, `${label}を小数または指数表記で入力してください。`);
  // Apply the SI prefix in decimal before rounding to binary floating point.
  const value = Number(`${match[1]}e${Number(match[2] ?? 0) + shift}`);
  if (!Number.isFinite(value) || value < min || value > max || (value === 0 && /[1-9]/.test(match[1]))) {
    throw new InputError(field, `${label}には ${range}の範囲で表せる値を入力してください。`);
  }
  return value === 0 ? 0 : value;
}

export function solve(fields) {
  const rShift = unitExponent(fields, 'r-unit', resistanceUnits);
  const cShift = unitExponent(fields, 'c-unit', capacitanceUnits);
  const resistance = quantity(fields, 'r-value', rShift, 1e-3, 1e12, '抵抗', '1 mΩ〜1 TΩ');
  const capacitance = quantity(fields, 'c-value', cShift, 1e-15, 1e3, '静電容量', '1 fF〜1 kF');
  const initial = quantity(fields, 'v-initial', 0, -1000, 1000, '初期電圧', '−1000〜1000 V');
  const target = quantity(fields, 'v-target', 0, -1000, 1000, '目標電圧', '−1000〜1000 V');
  const tau = resistance * capacitance;
  return { resistance, capacitance, initial, target, tau, cutoff: 1 / (2 * Math.PI * tau) };
}

export function voltageAt({ initial, target, tau }, seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError('時刻は 0 以上の有限値で指定してください。');
  if (seconds === 0 || initial === target) return initial;
  const k = seconds / tau;
  if (k < Math.LN2) return initial + (target - initial) * -Math.expm1(-k);
  return target + (initial - target) * Math.exp(-k);
}

export function gainAt({ cutoff }, frequency) {
  if (!Number.isFinite(frequency) || frequency < 0) throw new RangeError('周波数は 0 以上の有限値で指定してください。');
  const ratio = frequency / cutoff;
  const denominator = Math.hypot(1, ratio);
  return { amplitude: 1 / denominator, db: denominator === 1 ? 0 : -20 * Math.log10(denominator) };
}

const prefixes = ['a', 'f', 'p', 'n', 'µ', 'm', '', 'k', 'M', 'G', 'T', 'P', 'E'];
export function format(value, unit) {
  if (value === 0) return `0 ${unit}`;
  const exponent = Math.floor(Math.log10(Math.abs(value)) / 3) * 3;
  if (exponent < -18 || exponent > 18) return `${value.toExponential(4)} ${unit}`;
  return `${(value / 10 ** exponent).toPrecision(5)} ${prefixes[exponent / 3 + 6]}${unit}`;
}

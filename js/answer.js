// Разбор и сравнение ответов.

const UNITS = /(?:\s*(?:%|°|₽|руб\.?|рублей|см²?|кг|км\/ч|км|м|г|ч|мин|с|дней|градусов))$/i;

/** Строка → число или null. Понимает 0,5; .5; −3/4; 1 1/2; 1 990; x = 5. */
export function parseNumber(input) {
  let s = String(input).trim()
    .replace(/[−–—]/g, '-')
    .replace(/^[a-zа-я]\s*=\s*/i, '')
    .replace(UNITS, '')
    .replace(/\u00a0/g, ' ')
    .trim();
  if (/^\d{1,3}( \d{3})+$/.test(s)) s = s.replace(/ /g, '');
  s = s.replace(/(\d),(\d)/g, '$1.$2');
  const mixed = /^(-?)(\d+) +(\d+) ?\/ ?(\d+)$/.exec(s);
  if (mixed) {
    const den = Number(mixed[4]);
    if (!den) return null;
    return (mixed[1] ? -1 : 1) * (Number(mixed[2]) + Number(mixed[3]) / den);
  }
  const m = /^(-?\s?\d*\.?\d+)(?: ?[/:] ?(-?\d*\.?\d+))?$/.exec(s);
  if (!m) return null;
  const num = Number(m[1].replace(/\s/g, ''));
  const den = m[2] === undefined ? 1 : Number(m[2]);
  return den ? num / den : null;
}

const same = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

function parseSet(input, size) {
  const s = String(input).trim();
  const attempts = [s.split(/\s*(?:;|\sи\s)\s*/), s.split(/\s*[;,]\s+|\s*;\s*/), s.split(/\s*[;,]\s*/), s.split(/[;,\s]+/)];
  for (const parts of attempts) {
    const nums = parts.filter(Boolean).map(parseNumber);
    if (nums.length === size && nums.every((n) => n !== null)) return nums;
  }
  // Количество не совпало — но если это всё же числа, ответ засчитаем как неверный, а не как нечитаемый.
  const nums = attempts[3].filter(Boolean).map(parseNumber);
  return nums.length && nums.every((n) => n !== null) ? nums : null;
}

export const isChoice = (answer) => typeof answer === 'object' && !Array.isArray(answer);

/** @returns {'right'|'wrong'|'unreadable'} */
export function check(answer, input) {
  if (isChoice(answer)) return input === answer.right ? 'right' : 'wrong';
  if (Array.isArray(answer)) {
    const got = parseSet(input, answer.length);
    if (!got) return 'unreadable';
    if (got.length !== answer.length) return 'wrong';
    const rest = answer.map(parseNumber);
    for (const g of got) {
      const at = rest.findIndex((r) => same(r, g));
      if (at < 0) return 'wrong';
      rest.splice(at, 1);
    }
    return 'right';
  }
  const got = parseNumber(input);
  if (got === null) return 'unreadable';
  return same(got, parseNumber(answer)) ? 'right' : 'wrong';
}

const one = (v) => String(v).replace('-', '−').replace('.', ',');

/** Ответ в разметке markup.js — для показа ученику. */
export function answerText(answer) {
  if (isChoice(answer)) return answer.right;
  if (Array.isArray(answer)) return answer.map(answerText).join('; ');
  const frac = /^(-?)(\d+)\/(\d+)$/.exec(answer);
  if (frac) return `${frac[1] ? '−' : ''}[[${frac[2]}|${frac[3]}]]`;
  return one(answer);
}

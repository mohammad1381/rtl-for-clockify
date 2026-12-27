import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInThisContext } from 'node:vm';

const toJalali = runInThisContext(readFileSync(new URL('../extension/dates.js', import.meta.url), 'utf8') + ';toJalali');
const today = new Date('2026-12-27T12:00:00Z');
const check = (text, format, expected) => assert.equal(toJalali(text, format, today), expected, `${text} ${format}`);

test('numeric dates follow the account format', () => {
  check('27/12/2026', 'DD/MM/YYYY', '۱۴۰۵/۱۰/۰۶');
  check('05/06/2026', 'DD/MM/YYYY', '۱۴۰۵/۰۳/۱۵');
  check('05/06/2026', 'MM/DD/YYYY', '۱۴۰۵/۰۲/۱۶');
  check('2026.27.12', 'YYYY.DD.MM', '۱۴۰۵/۱۰/۰۶');
  check('27 12 2026', 'DD MM YYYY', '۱۴۰۵/۱۰/۰۶');
  check('2026-12-21 - 2026-12-27', 'YYYY-MM-DD', '۱۴۰۵/۰۹/۳۰ - ۱۴۰۵/۱۰/۰۶');
});
test('written dates', () => {
  check('Sun, Dec 27', undefined, 'یکشنبه ۶ دی');
  check('Su, Dec 27', undefined, 'یکشنبه ۶ دی');
  check('Dec 27, 2026', undefined, '۶ دی ۱۴۰۵');
  check('December 07, 2026', undefined, '۱۶ آذر ۱۴۰۵');
  check('Dec 21, 2026 - Dec 27, 2026', undefined, '۳۰ آذر ۱۴۰۵ - ۶ دی ۱۴۰۵');
});
test('the weekday gives the missing year', () => {
  check('Fri, Dec 27', undefined, 'جمعه ۷ دی'); // 2024, after a Jalali leap year
  check('Fri, Jan 1', undefined, 'جمعه ۱۱ دی'); // 2027, next week
});
test('relative days', () => {
  check('Today', undefined, 'امروز');
  check('Yesterday', undefined, 'دیروز');
});
test('Jalali new year and leap day', () => {
  check('20/03/2025', 'DD/MM/YYYY', '۱۴۰۳/۱۲/۳۰');
  check('21/03/2025', 'DD/MM/YYYY', '۱۴۰۴/۰۱/۰۱');
});
test('anything uncertain is left alone', () => {
  for (const t of ['Dec 27', 'Dec 21 - Dec 27', 'Today I worked', '01:30:00', 'Release Dec 27, 2026', 'Feb 30, 2026', 'December, 2026', 'constructor 5, 2026', '']) check(t, 'DD/MM/YYYY', null);
  check('27/12/2026', undefined, null);
  check('12/27/2026', 'DD/MM/YYYY', null);
  check('27-12-2026', 'DD/MM/YYYY', null);
});

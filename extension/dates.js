// Turns a text that is exactly one Gregorian date, or a range of two, into Jalali.
// Today and Yesterday become Persian words.
// Returns null when the text is anything else or its year cannot be known.
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const WEEKDAYS = ['su', 'mo', 'tu', 'we', 'th', 'fr', 'sa'];
const WRITTEN = /^(?:(su|mo|tu|we|th|fr|sa)[a-z]*, )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* (\d{1,2})(?:, (\d{4}))?$/i;

const RELATIVE = new Map([['Today', 'امروز'], ['Yesterday', 'دیروز']]);

const jalali = (options) => {
  const format = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { ...options, timeZone: 'UTC' });
  return (date) => format.format(date);
};
const asNumbers = jalali({ year: 'numeric', month: '2-digit', day: '2-digit' });
const asWords = jalali({ year: 'numeric', month: 'long', day: 'numeric' });
const asWeekday = jalali({ weekday: 'long', month: 'long', day: 'numeric' });

const utcDate = (year, month, day) => {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date : null;
};

const numericToJalali = (text, format) => {
  if (!format || text.length !== format.length || text.replace(/\d/g, '0') !== format.replace(/[YMD]/g, '0')) return null;
  const part = (token) => Number(text.substr(format.indexOf(token), token.length));
  const date = utcDate(part('YYYY'), part('MM'), part('DD'));
  return date && asNumbers(date);
};

const writtenToJalali = (text, today) => {
  const match = WRITTEN.exec(text);
  if (!match) return null;
  const [, weekday, monthName, day, year] = match;
  const month = MONTHS.indexOf(monthName.toLowerCase()) + 1;
  if (year) {
    const date = utcDate(Number(year), month, Number(day));
    return date && asWords(date);
  }
  if (!weekday) return null;
  // The same day and month falls on the same weekday only every 5 years or more.
  for (const offset of [0, -1, 1, -2, 2]) {
    const date = utcDate(today.getUTCFullYear() + offset, month, Number(day));
    if (date?.getUTCDay() === WEEKDAYS.indexOf(weekday.toLowerCase())) return asWeekday(date);
  }
  return null;
};

const toJalali = (text, format, today = new Date()) => {
  const parts = text.split(/ [-–] /);
  if (parts.length > 2) return null;
  const converted = parts.map((part) => RELATIVE.get(part) ?? numericToJalali(part, format) ?? writtenToJalali(part, today));
  return converted.includes(null) ? null : converted.join(' - ');
};

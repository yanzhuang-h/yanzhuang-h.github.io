'use strict';

const previous = 'https://huzhuangyan.com/guestbook/';
const slot = /<script id="visit-snapshot" type="application\/json">([\s\S]*?)<\/script>/;

const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s)
  && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const isCount = n => Number.isSafeInteger(n) && n >= 0;

// Only the two public aggregates may enter the page. Never copy arbitrary
// response fields, letters, or the individual locations hidden in "other".
function clean({since, days, regions}, period, asOf) {
  if (!isDate(since) || !Array.isArray(days) || !days.length || days.length > period ||
      !Array.isArray(regions) || regions.length > 300 ||
      !Number.isSafeInteger(asOf) || asOf < 1 || asOf > Date.now() + 300_000) {
    throw new Error('Invalid summary');
  }
  const daily = days.map(({date, count}, i) => {
    if (!isDate(date) || date < since || !isCount(count) ||
        (i && Date.parse(date) - Date.parse(days[i - 1].date) !== 86400000)) {
      throw new Error('Invalid daily counts');
    }
    return {date, count};
  });
  const areas = regions.map(({name, count}) => {
    if (typeof name !== 'string' || !isCount(count) ||
        !(/^(other|unknown)$/.test(name) || (/^[A-Z]{2}$/.test(name) && count >= 5))) {
      throw new Error('Invalid region');
    }
    return {name, count};
  });
  const total = rows => rows.reduce((sum, row) => sum + row.count, 0);
  if (total(daily) !== total(areas)) throw new Error('Inconsistent counts');
  return {since, days: daily, regions: areas, asOf};
}

module.exports = { previous, slot, clean };

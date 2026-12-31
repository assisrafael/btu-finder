import { expect, test } from 'vitest';
import rules from '../../docs/THERMAL_LOAD.md?raw';
import { CITIES, climateOf, type City } from './climate.ts';

const CAPITALS = [
  'Rio Branco AC',
  'Maceió AL',
  'Macapá AP',
  'Manaus AM',
  'Salvador BA',
  'Fortaleza CE',
  'Brasília DF',
  'Vitória ES',
  'Goiânia GO',
  'São Luís MA',
  'Cuiabá MT',
  'Campo Grande MS',
  'Belo Horizonte MG',
  'Belém PA',
  'João Pessoa PB',
  'Curitiba PR',
  'Recife PE',
  'Teresina PI',
  'Rio de Janeiro RJ',
  'Natal RN',
  'Porto Alegre RS',
  'Porto Velho RO',
  'Boa Vista RR',
  'Florianópolis SC',
  'São Paulo SP',
  'Aracaju SE',
  'Palmas TO',
];

// Bounds that any hot design day in Brazil falls within.
const PLAUSIBLE = {
  latitude: [-34, 6],
  pressure: [85000, 102000],
  month: [1, 12],
  range: [3, 18],
  dryBulb: [27, 42],
  wetBulb: [15, 29],
  taub: [0.25, 0.8],
  taud: [1.5, 3],
} as const;

/** The values of a city that are missing or implausible. */
function problems(city: Record<keyof City, unknown>): string[] {
  const found: string[] = Object.entries(PLAUSIBLE)
    .filter(([key, [min, max]]) => {
      const value = city[key as keyof City];
      return !(typeof value === 'number' && value >= min && value <= max);
    })
    .map(([key]) => key);
  if (!Number.isInteger(city.month)) found.push('month');
  if (!(Number(city.wetBulb) < Number(city.dryBulb))) found.push('wetBulb');
  if (!city.name) found.push('name');
  if (!/^\d{6}$/.test(String(city.station))) found.push('station');
  return found;
}

test('has every state capital and the Federal District', () => {
  const listed = CITIES.map((city) => `${city.name} ${city.state}`);
  expect(listed).toEqual(expect.arrayContaining(CAPITALS));
  expect(new Set(CITIES.map((city) => city.state))).toEqual(
    new Set(CAPITALS.map((capital) => capital.slice(-2))),
  );
  expect(new Set(listed).size).toBe(CITIES.length);
  expect(new Set(CITIES.map((city) => city.station)).size).toBe(CITIES.length);
});

test.each(CITIES)('$name has every value, all plausible', (city) => {
  expect(problems(city)).toEqual([]);
});

test('a missing or implausible value is reported', () => {
  const city = CITIES[0]!;
  expect(problems({ ...city, taud: undefined })).toEqual(['taud']);
  expect(problems({ ...city, dryBulb: 353 })).toEqual(['dryBulb']);
});

/** The cells of the table rows between two headings of the rules. */
function table(from: string, to: string) {
  return rules
    .slice(rules.indexOf(from), rules.indexOf(to))
    .split('\n')
    .filter((line) => line.startsWith('|'))
    .slice(2)
    .map((line) =>
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );
}

function find(name: string) {
  const city = CITIES.find((entry) => entry.name === name);
  if (!city) throw new Error(`no city ${name}`);
  return city;
}

// The worked examples take their values from these two tables.
test('has the design conditions written in the rules', () => {
  const rows = table('### 5.1', '### 5.2');
  expect(rows).toHaveLength(CAPITALS.length);
  for (const [label = '', station = '', ...values] of rows) {
    const city = find(label.replace(/ \(..\)$/, ''));
    const climate = climateOf(city);
    expect(station).toContain(`[${city.station}]`);
    expect([label, ...values.map(Number)]).toEqual([
      `${city.name} (${city.state})`,
      Math.round(city.latitude * 100) / 100,
      city.pressure,
      city.month,
      city.range,
      city.dryBulb,
      city.wetBulb,
      city.taub,
      city.taud,
      climate.outdoorHumidity,
      climate.indoorHumidity,
    ]);
  }
});

test('gives the temperature and sun by hour written in the rules', () => {
  const rows = table('### 5.2', '## 6.');
  expect(rows).toHaveLength(CAPITALS.length * 4);
  for (const [name = '', ...values] of rows) {
    const hour = climateOf(find(name)).hours.find((entry) => entry.hour === Number(values[0]));
    const sun = hour?.sun;
    expect([name, ...values.map(Number)]).toEqual([
      name,
      hour?.hour,
      hour?.temperature,
      sun?.N,
      sun?.NE,
      sun?.E,
      sun?.SE,
      sun?.S,
      sun?.SW,
      sun?.W,
      sun?.NW,
      sun?.horizontal,
    ]);
  }
});

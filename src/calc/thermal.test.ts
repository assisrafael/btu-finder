import { describe, expect, test } from 'vitest';
import rules from '../../docs/THERMAL_LOAD.md?raw';
import { CITIES } from './climate.ts';
import { type ThermalFactorId, type ThermalInput, thermalLoad } from './thermal.ts';

const PARTS: ThermalFactorId[] = [
  'windowSun',
  'windowGlass',
  'externalWalls',
  'internalWalls',
  'roof',
  'floor',
  'people',
  'lighting',
  'equipment',
  'airRenewal',
];

function ok(input: ThermalInput) {
  const result = thermalLoad(input);
  if (!result.ok) throw new Error(`refused: ${result.invalid.join(', ')}`);
  return result;
}

const part = (input: ThermalInput, id: ThermalFactorId) =>
  ok(input).factors.find((factor) => factor.id === id)?.btuh;

const bedroom: ThermalInput = { area: 12, city: 'São Paulo' };

// Section 6 of the rules.
const EXAMPLES: Record<string, ThermalInput> = {
  F1: { area: 12, people: 2, devices: 1, strongSun: false, city: 'São Paulo' },
  F2: {
    area: 20,
    people: 3,
    devices: 3,
    strongSun: true,
    city: 'Teresina',
    windows: [
      { area: 1.8, orientation: 'W', protection: 'internal' },
      { area: 1.8, orientation: 'W', protection: 'internal' },
    ],
    otherWall: 9,
    wallDirections: ['W', 'NW'],
    innerWall: 9,
    wallType: 'heavy',
    wallColour: 'dark',
    roof: 'exposedSlab',
    roofColour: 'clayOrGrey',
    floorType: 'ground',
    roomUse: 'office',
  },
  F3: {
    area: 24,
    people: 4,
    devices: 2,
    strongSun: false,
    city: 'Porto Alegre',
    windows: [{ area: 3, orientation: 'N', protection: 'external' }],
    southWall: 4,
    otherWall: 6,
    wallDirections: ['N'],
    innerWall: 8,
    wallType: 'light',
    wallColour: 'light',
    roof: 'anotherFloor',
    floorType: 'anotherFloor',
  },
  F4: {
    area: 9,
    people: 1,
    devices: 2,
    strongSun: false,
    city: 'Curitiba',
    windows: [{ area: 1.2, orientation: 'E', protection: 'none' }],
    otherWall: 3,
    wallDirections: ['E'],
    innerWall: 6,
    roof: 'insulatedRoof',
    floorType: 'ground',
    roomUse: 'office',
  },
};

/** What the rules write for an example: its hourly totals, design hour, rows and size. */
function written(name: string) {
  const start = rules.indexOf(`#### ${name},`);
  const end = rules.indexOf('Recommended size', start);
  const text = rules.slice(start, rules.indexOf('\n', end));
  const number = (value = '') => Number(value.replace(/[^\d]/g, ''));
  const [, hour, temperature] = /Design hour: (\d+) h\*\* \(([\d.]+) °C\)/.exec(text) ?? [];
  return {
    hour: Number(hour),
    temperature: Number(temperature),
    hourTotals: [...text.matchAll(/(\d+) h: ([\d,]+)/g)].map(([, at, total]) => ({
      hour: Number(at),
      total: number(total),
    })),
    factors: [...text.matchAll(/^\| `(\w+)` \|.*\| ([\d,]+) \|$/gm)].map(([, id, btuh]) => ({
      id,
      btuh: number(btuh),
    })),
    total: number(/\*\*Total\*\* \| \| \*\*([\d,]+)\*\*/.exec(text)?.[1]),
    size: number(/Recommended size: \*\*([\d,]+)/.exec(text)?.[1]),
  };
}

describe('worked examples of the rules', () => {
  test('are all tested', () => {
    const names = [...rules.matchAll(/^#### (F\d+),/gm)].map((match) => match[1]);
    expect(names).toEqual(Object.keys(EXAMPLES));
  });

  test.each(Object.entries(EXAMPLES))('%s', (name, input) => {
    const expected = written(name);
    expect(expected.factors.map((factor) => factor.id)).toEqual(PARTS);
    expect(expected.hourTotals).toHaveLength(4);
    expect(ok(input)).toEqual({ ok: true, ...expected });
  });
});

test('the parts add up to the total in every city, with every part present', () => {
  for (const city of CITIES) {
    const result = ok({ area: 17.3, people: 3, southWall: 4, city: city.name });
    expect(result.factors.map((factor) => factor.id)).toEqual(PARTS);
    expect(result.factors.every((factor) => Number.isInteger(factor.btuh))).toBe(true);
    expect(result.factors.reduce((total, factor) => total + factor.btuh, 0)).toBe(result.total);
    expect(result.total).toBe(Math.max(...result.hourTotals.map((entry) => entry.total)));
  }
});

test('recommends no size above the largest', () => {
  expect(ok({ area: 200, people: 30 }).size).toBeNull();
});

test.each([
  ['mild', 'Curitiba'],
  ['slightlyHot', 'São Paulo'],
  ['hot', 'Rio de Janeiro'],
  ['veryHot', 'Teresina'],
] as const)('a %s climate preselects %s', (climate, city) => {
  expect(ok({ area: 12, climate })).toEqual(ok({ area: 12, city }));
});

test('the city replaces the climate answer', () => {
  expect(ok({ ...bedroom, climate: 'veryHot' })).toEqual(ok(bedroom));
});

test('the walls face the first window, or follow the strong sun answer without one', () => {
  const north: ThermalInput = { ...bedroom, windows: [{ orientation: 'N' }] };
  expect(ok(north)).toEqual(ok({ ...north, wallDirections: ['N'] }));
  for (const [strongSun, direction] of [
    [true, 'W'],
    [false, 'SE'],
  ] as const) {
    const blind: ThermalInput = { ...bedroom, windows: [], strongSun };
    expect(ok(blind)).toEqual(ok({ ...blind, wallDirections: [direction] }));
  }
});

test('the wall type chooses the default material', () => {
  expect(ok({ ...bedroom, wallType: 'heavy' })).toEqual(
    ok({ ...bedroom, wallMaterial: 'ceramic14' }),
  );
});

test('what is under the tiles only matters for an uninsulated roof', () => {
  expect(part({ ...bedroom, underRoof: 'solidSlab' }, 'roof')).toBeGreaterThan(
    part(bedroom, 'roof')!,
  );
  const slab: ThermalInput = { ...bedroom, roof: 'exposedSlab' };
  expect(ok({ ...slab, underRoof: 'solidSlab' })).toEqual(ok(slab));
});

test('a draughty room takes in twice the air', () => {
  const usual = part(bedroom, 'airRenewal')!;
  expect(
    Math.abs(part({ ...bedroom, airRenewal: true }, 'airRenewal')! - 2 * usual),
  ).toBeLessThanOrEqual(1);
});

test.each<[string, object, string[]]>([
  ['no area', { area: undefined }, ['area']],
  ['an area too small', { area: 1 }, ['area']],
  ['a fraction of a person', { people: 1.5 }, ['people']],
  ['too many windows', { windows: [{}, {}, {}, {}, {}] }, ['windows']],
  ['a window with no size', { windows: [{ area: 0 }] }, ['windows.0.area']],
  ['a city not listed', { city: 'Atlantis' }, ['city']],
  ['an unknown climate', { climate: 'polar' }, ['climate']],
  ['no wall direction', { wallDirections: [] }, ['wallDirections']],
  ['four wall directions', { wallDirections: ['N', 'E', 'S', 'W'] }, ['wallDirections']],
  ['a repeated wall direction', { wallDirections: ['N', 'N'] }, ['wallDirections']],
  ['an unknown wall direction', { wallDirections: ['up'] }, ['wallDirections']],
  ['wall directions that are no list', { wallDirections: 'N' }, ['wallDirections']],
  ['an unknown wall material', { wallMaterial: 'straw' }, ['wallMaterial']],
  ['an unknown wall colour', { wallColour: 'pink' }, ['wallColour']],
  ['an unknown ceiling under the tiles', { underRoof: 'glass' }, ['underRoof']],
  ['an unknown roof colour', { roofColour: 'toString' }, ['roofColour']],
  ['a draught that is not yes or no', { airRenewal: 'yes' }, ['airRenewal']],
  ['several wrong answers', { area: NaN, city: '', devices: -1 }, ['area', 'devices', 'city']],
])('refuses %s', (_name, wrong, invalid) => {
  expect(thermalLoad({ ...bedroom, ...wrong } as ThermalInput)).toEqual({ ok: false, invalid });
});

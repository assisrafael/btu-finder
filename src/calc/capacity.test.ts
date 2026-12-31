import { describe, expect, test } from 'vitest';
import {
  type CapacityResult,
  type DetailedInput,
  detailedCapacity,
  type QuickInput,
  quickCapacity,
  SIZES,
} from './capacity.ts';

function ok<Id extends string>(result: CapacityResult<Id>) {
  if (!result.ok) throw new Error(`refused: ${result.invalid.join(', ')}`);
  return result;
}

/** Checks a worked example's factor rows, in order, its total and its size. */
function expectExample<Id extends string>(
  result: CapacityResult<Id>,
  rows: number[],
  total: number,
  size: number | null,
) {
  const { factors, ...rest } = ok(result);
  expect(factors.map((factor) => factor.btuh)).toEqual(rows);
  expect(factors.reduce((sum, factor) => sum + factor.btuh, 0)).toBe(total);
  expect(rest).toEqual({ ok: true, total, size });
}

describe('quick level worked examples', () => {
  // Rows: area, sun, people, devices.
  test.each<[string, QuickInput, number[], number, number | null]>([
    ['Q1', { area: 16.9, people: 2, devices: 2 }, [10140, 0, 600, 1200], 11940, 12000],
    ['Q2', { area: 17, people: 2, devices: 2 }, [10200, 0, 600, 1200], 12000, 12000],
    ['Q3', { area: 17.1, people: 2, devices: 2 }, [10260, 0, 600, 1200], 12060, 18000],
    [
      'Q4',
      { area: 20, people: 3, devices: 2, strongSun: true },
      [12000, 4000, 1200, 1200],
      18400,
      22000,
    ],
    [
      'Q5',
      { area: 80, people: 10, devices: 5, strongSun: true },
      [48000, 16000, 5400, 3000],
      72400,
      null,
    ],
  ])('%s', (_name, input, rows, total, size) => {
    expectExample(quickCapacity(input), rows, total, size);
  });
});

const curtainedWest: DetailedInput = {
  people: 2,
  devices: 1,
  strongSun: true,
  windows: [{ area: 1.5, orientation: 'W', protection: 'internal' }],
  otherWall: 3.7,
  innerWall: 7.4,
  lampPower: 150,
};

describe('detailed level worked examples', () => {
  // Rows: windowSun, windowGlass, externalWalls, internalWalls, roof, floor, people, lighting,
  // equipment, climate.
  test.each<[string, DetailedInput, number[], number, number | null]>([
    [
      'D1',
      { area: 12, people: 2, devices: 1, strongSun: false },
      [1190, 298, 631, 975, 2381, 619, 785, 487, 461, 783],
      8610,
      9000,
    ],
    [
      'D2',
      { ...curtainedWest, area: 14, equipmentPower: 807 },
      [1310, 298, 674, 1031, 2778, 722, 785, 512, 2754, 1086],
      11950,
      12000,
    ],
    [
      'D3',
      { ...curtainedWest, area: 15, equipmentPower: 747 },
      [1310, 298, 674, 1031, 2976, 774, 785, 512, 2549, 1091],
      12000,
      12000,
    ],
    [
      'D4',
      { ...curtainedWest, area: 14, equipmentPower: 821 },
      [1310, 298, 674, 1031, 2778, 722, 785, 512, 2801, 1091],
      12002,
      18000,
    ],
    [
      'D5',
      {
        area: 25,
        people: 4,
        devices: 3,
        strongSun: true,
        windows: [
          { area: 3, orientation: 'W', protection: 'external' },
          { area: 2, orientation: 'N', protection: 'none' },
        ],
        southWall: 5,
        otherWall: 5,
        innerWall: 5,
        roof: 'anotherFloor',
        floorType: 'anotherFloor',
        climate: 'veryHot',
      },
      [1905, 992, 1371, 696, 1290, 1290, 1570, 1015, 1382, 1727],
      13238,
      18000,
    ],
    [
      'D6',
      {
        area: 90,
        people: 20,
        devices: 15,
        strongSun: true,
        windows: [
          { area: 12, orientation: 'W', protection: 'none' },
          { area: 8, orientation: 'NW', protection: 'none' },
        ],
        otherWall: 20,
        innerWall: 10,
        roof: 'exposedSlab',
        floorType: 'ground',
        activity: 'standing',
        roomUse: 'office',
        climate: 'veryHot',
      },
      [23810, 3968, 2698, 1393, 26786, 0, 10919, 3224, 6910, 11956],
      91664,
      null,
    ],
  ])('%s', (_name, input, rows, total, size) => {
    expectExample(detailedCapacity(input), rows, total, size);
  });
});

test('names the factors so they can be labelled', () => {
  expect(ok(quickCapacity({ area: 12 })).factors.map((factor) => factor.id)).toEqual([
    'area',
    'sun',
    'people',
    'devices',
  ]);
  expect(ok(detailedCapacity({ area: 12 })).factors.map((factor) => factor.id)).toEqual([
    'windowSun',
    'windowGlass',
    'externalWalls',
    'internalWalls',
    'roof',
    'floor',
    'people',
    'lighting',
    'equipment',
    'climate',
  ]);
});

test('uses the defaults for untouched answers', () => {
  expect(quickCapacity({ area: 12 })).toEqual(
    quickCapacity({ area: 12, people: 2, devices: 1, strongSun: false }),
  );
});

function factor(input: DetailedInput, id: string) {
  return ok(detailedCapacity(input)).factors.find((row) => row.id === id)?.btuh;
}

test('faces the default window by the sun answer', () => {
  // 1.5 m² × 500 (west) or 200 (southeast) kcal/h.
  expect(factor({ area: 12, strongSun: true }, 'windowSun')).toBe(2976);
  expect(factor({ area: 12 }, 'windowSun')).toBe(1190);
});

test('adds up windows that face the same way', () => {
  const window = { area: 1, orientation: 'E' } as const;
  expect(factor({ area: 12, windows: [window, window] }, 'windowSun')).toBe(2143);
});

test('accepts a room without windows', () => {
  expect(factor({ area: 12, windows: [] }, 'windowSun')).toBe(0);
  expect(factor({ area: 12, windows: [] }, 'windowGlass')).toBe(0);
});

test('takes south windows from the south wall and never counts a wall below zero', () => {
  const windows = [{ area: 20, orientation: 'S' }] as const;
  // South wall is smaller than its window; the other wall keeps 5 × 2.7 m² × 20 kcal/h.
  expect(factor({ area: 12, windows, southWall: 2, otherWall: 5 }, 'externalWalls')).toBe(1071);
});

test('rounds an exact half up', () => {
  // 100 m² × 50 kcal/h × 3.9683 = 19,841.5 BTU/h.
  expect(factor({ area: 100 }, 'roof')).toBe(19842);
});

describe('size to buy', () => {
  test('lists the sizes of the rules', () => {
    expect(SIZES).toEqual([9000, 12000, 18000, 22000, 24000, 30000, 36000, 48000, 55000, 60000]);
  });

  test('takes the largest size exactly and none above it', () => {
    expect(ok(quickCapacity({ area: 100, people: 1, devices: 0 })).size).toBe(60000);
    expect(ok(quickCapacity({ area: 100, people: 1, devices: 1 })).size).toBeNull();
  });
});

describe('refused answers', () => {
  const quickCases: [string, unknown][] = [
    ['area', undefined],
    ['area', null],
    ['area', NaN],
    ['area', Infinity],
    ['area', '12'],
    ['area', 1.9],
    ['area', 200.1],
    ['area', 12.34],
    ['people', 0],
    ['people', 31],
    ['people', 1.5],
    ['people', null],
    ['devices', -1],
    ['devices', 21],
    ['devices', 0.5],
    ['strongSun', 'yes'],
    ['strongSun', null],
  ];

  test.each(quickCases)('%s = %s at both levels', (field, value) => {
    const input = { area: 12, [field]: value } as QuickInput;
    expect(quickCapacity(input)).toEqual({ ok: false, invalid: [field] });
    expect(detailedCapacity(input)).toEqual({ ok: false, invalid: [field] });
  });

  test.each<[string, unknown]>([
    ['ceilingHeight', 1.9],
    ['ceilingHeight', 6.1],
    ['windows', null],
    ['windows', [{}, {}, {}, {}, {}]],
    ['glass', 'mirror'],
    ['southWall', -1],
    ['otherWall', 101],
    ['innerWall', NaN],
    ['wallType', 'medium'],
    ['roof', 'toString'],
    ['floorType', null],
    ['activity', 'running'],
    ['roomUse', ['office']],
    ['lampPower', 5001],
    ['equipmentPower', -1],
    ['climate', ''],
  ])('%s = %j', (field, value) => {
    const input = { area: 12, [field]: value } as DetailedInput;
    expect(detailedCapacity(input)).toEqual({ ok: false, invalid: [field] });
  });

  test.each<[string, unknown]>([
    ['windows.0', null],
    ['windows.0.area', { area: 0 }],
    ['windows.0.area', { area: 50.1 }],
    ['windows.0.orientation', { orientation: 'up' }],
    ['windows.0.protection', { protection: 'film' }],
  ])('%s', (field, window) => {
    const input = { area: 12, windows: [window] } as DetailedInput;
    expect(detailedCapacity(input)).toEqual({ ok: false, invalid: [field] });
  });

  test('reports every refused answer', () => {
    expect(detailedCapacity({ people: 0, climate: undefined, ceilingHeight: 9 })).toEqual({
      ok: false,
      invalid: ['area', 'people', 'ceilingHeight'],
    });
  });
});

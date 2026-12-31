// Cooling capacity at the quick and detailed levels, as written in docs/CALCULATIONS.md (sections 2 to 4).

/** Nominal sizes sold, in BTU/h, smallest first. */
export const SIZES = [9000, 12000, 18000, 22000, 24000, 30000, 36000, 48000, 55000, 60000] as const;

export type Size = (typeof SIZES)[number];

// kcal/h per m² of window, by orientation and sun protection.
const WINDOW_SUN = {
  N: { none: 240, internal: 115, external: 70 },
  NE: { none: 240, internal: 95, external: 70 },
  E: { none: 270, internal: 130, external: 85 },
  SE: { none: 200, internal: 85, external: 70 },
  S: { none: 0, internal: 0, external: 0 },
  SW: { none: 400, internal: 160, external: 115 },
  W: { none: 500, internal: 220, external: 150 },
  NW: { none: 350, internal: 150, external: 95 },
};
// kcal/h per m².
const GLASS = { common: 50, block: 25 };
const WALL = { light: { south: 13, other: 20 }, heavy: { south: 10, other: 12 } };
const INNER_WALL = 13;
const ROOF = {
  exposedSlab: 75,
  insulatedSlab: 30,
  anotherFloor: 13,
  insulatedRoof: 18,
  uninsulatedRoof: 50,
};
const FLOOR = { anotherFloor: 13, ground: 0 };
// W per person.
const ACTIVITY = { seated: 115, moderate: 140, standing: 160 };
// W per m².
const ROOM_USE = { bedroomOrLiving: 11.9, office: 10.5 };
// Extra share over the other factors, in percent.
const CLIMATE = { mild: 0, slightlyHot: 5, hot: 10, veryHot: 15 };
const DEVICE_WATTS = 135;

export type Orientation = keyof typeof WINDOW_SUN;
export type Protection = keyof (typeof WINDOW_SUN)['N'];
export type Glass = keyof typeof GLASS;
export type WallType = keyof typeof WALL;
export type Roof = keyof typeof ROOF;
export type FloorType = keyof typeof FLOOR;
export type Activity = keyof typeof ACTIVITY;
export type RoomUse = keyof typeof ROOM_USE;
export type Climate = keyof typeof CLIMATE;

// An answer that is `undefined` was left untouched and takes its default, if it has one.
export interface QuickInput {
  /** m². Required. */
  area?: number | undefined;
  people?: number | undefined;
  devices?: number | undefined;
  strongSun?: boolean | undefined;
}

export interface WindowInput {
  /** m². */
  area?: number | undefined;
  orientation?: Orientation | undefined;
  protection?: Protection | undefined;
}

export interface DetailedInput extends QuickInput {
  ceilingHeight?: number | undefined;
  /** Untouched means one default window; an empty list means no windows. */
  windows?: readonly WindowInput[] | undefined;
  glass?: Glass | undefined;
  southWall?: number | undefined;
  otherWall?: number | undefined;
  innerWall?: number | undefined;
  wallType?: WallType | undefined;
  roof?: Roof | undefined;
  floorType?: FloorType | undefined;
  activity?: Activity | undefined;
  roomUse?: RoomUse | undefined;
  lampPower?: number | undefined;
  equipmentPower?: number | undefined;
  climate?: Climate | undefined;
}

export type QuickFactorId = 'area' | 'sun' | 'people' | 'devices';

export type DetailedFactorId =
  | 'windowSun'
  | 'windowGlass'
  | 'externalWalls'
  | 'internalWalls'
  | 'roof'
  | 'floor'
  | 'people'
  | 'lighting'
  | 'equipment'
  | 'climate';

export interface Factor<Id extends string> {
  id: Id;
  btuh: number;
}

export type CapacityResult<Id extends string> =
  | {
      ok: true;
      factors: Factor<Id>[];
      total: number;
      /** `null` when the total is above the largest size. */
      size: Size | null;
    }
  | {
      ok: false;
      /** The answers that are missing or impossible, such as `area` or `windows.1.area`. */
      invalid: string[];
    };

/** Half up. The tolerance keeps an exact half from falling short in floating point. */
export const round = (value: number) => Math.floor(value + 0.5 + 1e-7);

const fromKcal = (kcal: number) => kcal * 3.9683;
const fromWatts = (watts: number) => fromKcal(watts / 1.163);

/** The defaults that follow from other answers (4.1 and 4.2), for the form to show. */
export function detailedDefaults(
  area: number,
  devices: number,
  strongSun: boolean,
  roomUse: RoomUse,
) {
  const rootArea = Math.round(Math.sqrt(area) * 10) / 10;
  const orientation: Orientation = strongSun ? 'W' : 'SE';
  return {
    orientation,
    otherWall: rootArea,
    innerWall: 2 * rootArea,
    lampPower: area * ROOM_USE[roomUse],
    equipmentPower: devices * DEVICE_WATTS,
  };
}

/** Collects the refused answers while reading them. A refused answer reads as a placeholder. */
export function reader() {
  const invalid: string[] = [];

  function refuse<T>(field: string, placeholder: T): T {
    invalid.push(field);
    return placeholder;
  }

  return {
    invalid,
    refuse,
    number(field: string, value: unknown, min: number, max: number, fallback?: number): number {
      const answer = value === undefined ? fallback : value;
      return typeof answer === 'number' && answer >= min && answer <= max
        ? answer
        : refuse(field, min);
    },
    choice<K extends string>(
      field: string,
      value: unknown,
      table: Record<K, unknown>,
      fallback: NoInfer<K>,
    ): K {
      if (value === undefined) return fallback;
      return typeof value === 'string' && Object.hasOwn(table, value)
        ? (value as K)
        : refuse(field, fallback);
    },
  };
}

function readQuick(input: QuickInput, read: ReturnType<typeof reader>) {
  let area = read.number('area', input.area, 2, 200);
  if (Math.abs(area * 10 - Math.round(area * 10)) > 1e-9) area = read.refuse('area', area);

  const whole = (field: 'people' | 'devices', min: number, max: number, fallback: number) => {
    const value = read.number(field, input[field], min, max, fallback);
    return Number.isInteger(value) ? value : read.refuse(field, value);
  };
  const people = whole('people', 1, 30, 2);
  const devices = whole('devices', 0, 20, 1);

  const strongSun = input.strongSun === undefined ? false : input.strongSun;
  if (typeof strongSun !== 'boolean') read.refuse('strongSun', false);

  return { area, people, devices, strongSun };
}

function result<Id extends string>(factors: Factor<Id>[]): CapacityResult<Id> {
  const total = factors.reduce((sum, factor) => sum + factor.btuh, 0);
  return { ok: true, factors, total, size: SIZES.find((size) => size >= total) ?? null };
}

export function quickCapacity(input: QuickInput): CapacityResult<QuickFactorId> {
  const read = reader();
  const { area, people, devices, strongSun } = readQuick(input, read);
  if (read.invalid.length > 0) return { ok: false, invalid: read.invalid };

  return result<QuickFactorId>([
    { id: 'area', btuh: round(area * 600) },
    { id: 'sun', btuh: strongSun ? round(area * 200) : 0 },
    { id: 'people', btuh: (people - 1) * 600 },
    { id: 'devices', btuh: devices * 600 },
  ]);
}

/** The answers of the detailed level with their defaults, which the full level reuses. */
export function readDetailed(input: DetailedInput, read: ReturnType<typeof reader>) {
  const { area, people, devices, strongSun } = readQuick(input, read);
  const ceilingHeight = read.number('ceilingHeight', input.ceilingHeight, 2, 6, 2.7);

  let list: readonly unknown[] = input.windows === undefined ? [{}] : input.windows;
  if (!Array.isArray(list) || list.length > 4) list = read.refuse('windows', []);
  const roomUse = read.choice('roomUse', input.roomUse, ROOM_USE, 'bedroomOrLiving');
  const defaults = detailedDefaults(area, devices, strongSun, roomUse);
  const windows = Array.from(list, (entry, index) => {
    const field = `windows.${index}`;
    const window: WindowInput =
      typeof entry === 'object' && entry !== null ? entry : read.refuse(field, {});
    return {
      area: read.number(`${field}.area`, window.area, 0.1, 50, 1.5),
      orientation: read.choice(
        `${field}.orientation`,
        window.orientation,
        WINDOW_SUN,
        defaults.orientation,
      ),
      protection: read.choice(`${field}.protection`, window.protection, WINDOW_SUN.N, 'none'),
    };
  });

  const glass = read.choice('glass', input.glass, GLASS, 'common');
  const southWall = read.number('southWall', input.southWall, 0, 100, 0);
  const otherWall = read.number('otherWall', input.otherWall, 0, 100, defaults.otherWall);
  const innerWall = read.number('innerWall', input.innerWall, 0, 100, defaults.innerWall);
  const wallType = read.choice('wallType', input.wallType, WALL, 'light');
  const roof = read.choice('roof', input.roof, ROOF, 'uninsulatedRoof');
  const floorType = read.choice('floorType', input.floorType, FLOOR, 'anotherFloor');
  const activity = read.choice('activity', input.activity, ACTIVITY, 'seated');
  const lampPower = read.number('lampPower', input.lampPower, 0, 5000, defaults.lampPower);
  const equipmentPower = read.number(
    'equipmentPower',
    input.equipmentPower,
    0,
    20000,
    defaults.equipmentPower,
  );
  const climate = read.choice('climate', input.climate, CLIMATE, 'hot');

  return {
    area,
    people,
    devices,
    strongSun,
    ceilingHeight,
    roomUse,
    windows,
    glass,
    southWall,
    otherWall,
    innerWall,
    wallType,
    roof,
    floorType,
    activity,
    lampPower,
    equipmentPower,
    climate,
  };
}

export function detailedCapacity(input: DetailedInput): CapacityResult<DetailedFactorId> {
  const read = reader();
  const {
    area,
    people,
    ceilingHeight,
    windows,
    glass,
    southWall,
    otherWall,
    innerWall,
    wallType,
    roof,
    floorType,
    activity,
    lampPower,
    equipmentPower,
    climate,
  } = readDetailed(input, read);
  if (read.invalid.length > 0) return { ok: false, invalid: read.invalid };

  // Only the orientation that receives the most sun counts.
  const sunByOrientation = new Map<Orientation, number>();
  for (const window of windows) {
    const kcal = window.area * WINDOW_SUN[window.orientation][window.protection];
    sunByOrientation.set(
      window.orientation,
      (sunByOrientation.get(window.orientation) ?? 0) + kcal,
    );
  }

  let windowArea = 0;
  let southWindowArea = 0;
  for (const window of windows) {
    windowArea += window.area;
    if (window.orientation === 'S') southWindowArea += window.area;
  }
  const southArea = Math.max(0, southWall * ceilingHeight - southWindowArea);
  const otherArea = Math.max(0, otherWall * ceilingHeight - (windowArea - southWindowArea));

  const factors: Factor<DetailedFactorId>[] = (
    [
      ['windowSun', fromKcal(Math.max(0, ...sunByOrientation.values()))],
      ['windowGlass', fromKcal(windowArea * GLASS[glass])],
      [
        'externalWalls',
        fromKcal(southArea * WALL[wallType].south + otherArea * WALL[wallType].other),
      ],
      ['internalWalls', fromKcal(innerWall * ceilingHeight * INNER_WALL)],
      ['roof', fromKcal(area * ROOF[roof])],
      ['floor', fromKcal(area * FLOOR[floorType])],
      ['people', fromWatts(people * ACTIVITY[activity])],
      ['lighting', fromWatts(lampPower)],
      ['equipment', fromWatts(equipmentPower)],
    ] as const
  ).map(([id, btuh]) => ({ id, btuh: round(btuh) }));

  const subtotal = factors.reduce((sum, factor) => sum + factor.btuh, 0);
  factors.push({ id: 'climate', btuh: round((subtotal * CLIMATE[climate]) / 100) });

  return result(factors);
}

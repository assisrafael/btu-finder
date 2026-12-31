// The full thermal load, as written in docs/THERMAL_LOAD.md.
import {
  type CapacityResult,
  type Climate,
  type DetailedInput,
  type Factor,
  type Orientation,
  readDetailed,
  reader,
  round,
  type WallType,
} from './capacity.ts';
import { CITIES, type City, climateOf } from './climate.ts';
import { SIZES } from './sizes.ts';

// W/(m²·K). Inner walls use the same values as the outside walls (4.1).
const WALL_U = {
  ceramic9: 2.59,
  ceramic14: 1.98,
  concrete9: 2.86,
  concrete14: 2.76,
  solidBrick10: 3.7,
};
// What is under the tiles of an uninsulated roof.
const UNDER_ROOF_U = {
  precastSlab: 1.79,
  solidSlab: 2.05,
  pvc: 1.75,
  wood: 2.02,
  plaster: 1.93,
};
const ANOTHER_FLOOR_U = 2.95;
// An uninsulated roof takes its value from `UNDER_ROOF_U`.
const ROOF_U = { exposedSlab: 3.73, insulatedSlab: 1.12, insulatedRoof: 1.52 };
// Share of the sun that is absorbed (4.2).
const WALL_ALPHA = { light: 0.3, medium: 0.5, dark: 0.7 };
const ROOF_ALPHA = { light: 0.3, clayOrGrey: 0.75, dark: 0.9 };
const GLASS = { common: { u: 5.7, sf: 0.87 }, block: { u: 3, sf: 0.44 } };
const SHADE = { none: 1, internal: 0.43, external: 0.29 };
// BTU/h per person.
const ACTIVITY = {
  seated: { sensible: 215, latent: 185 },
  moderate: { sensible: 220, latent: 280 },
  standing: { sensible: 240, latent: 310 },
};
// Outdoor air per person, m³/h.
const AIR_FLOW = { usual: 27, draughty: 54 };
const OUTER_SURFACE_RESISTANCE = 0.04;
const INDOOR_TEMPERATURE = 24;
/** How much cooler than outdoors a space without air conditioning is, in K. */
const NEIGHBOUR_DROP = 3;
// The city that each `climate` answer preselects.
const CLIMATE_CITY = {
  mild: 'Curitiba',
  slightlyHot: 'São Paulo',
  hot: 'Rio de Janeiro',
  veryHot: 'Teresina',
};
const DIRECTIONS: Record<Orientation, true> = {
  N: true,
  NE: true,
  E: true,
  SE: true,
  S: true,
  SW: true,
  W: true,
  NW: true,
};

export type WallMaterial = keyof typeof WALL_U;
export type WallColour = keyof typeof WALL_ALPHA;
export type UnderRoof = keyof typeof UNDER_ROOF_U;
export type RoofColour = keyof typeof ROOF_ALPHA;

// As at the other levels, an answer that is `undefined` takes its default.
export interface ThermalInput extends DetailedInput {
  /** The name of a city in `CITIES`. Untouched, it follows from `climate`. */
  city?: string | undefined;
  /** Where the outside walls not facing south face: 1 to 3 different directions. */
  wallDirections?: readonly Orientation[] | undefined;
  wallMaterial?: WallMaterial | undefined;
  wallColour?: WallColour | undefined;
  /** Used for an uninsulated roof only. */
  underRoof?: UnderRoof | undefined;
  roofColour?: RoofColour | undefined;
  /** Whether the room is often opened or draughty. */
  airRenewal?: boolean | undefined;
}

export type ThermalFactorId =
  | 'windowSun'
  | 'windowGlass'
  | 'externalWalls'
  | 'internalWalls'
  | 'roof'
  | 'floor'
  | 'people'
  | 'lighting'
  | 'equipment'
  | 'airRenewal';

type Accepted = Extract<CapacityResult<ThermalFactorId>, { ok: true }>;

export type ThermalResult =
  | (Accepted & {
      /** The design hour, in solar time: the one with the largest total. */
      hour: number;
      /** Outdoor temperature at the design hour, °C. */
      temperature: number;
      /** The total at each hour computed. */
      hourTotals: { hour: number; total: number }[];
    })
  | Extract<CapacityResult<ThermalFactorId>, { ok: false }>;

const fromWatts = (watts: number) => (watts / 1.163) * 3.9683;

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** The defaults that follow from other answers (3.2), also shown by the form. */
export function thermalDefaults(
  climate: Climate,
  wallType: WallType,
  strongSun: boolean,
  firstWindow: Orientation | undefined,
) {
  // With no window, the direction the default window would have, which follows `strongSun`.
  const wallDirection: Orientation = firstWindow ?? (strongSun ? 'W' : 'SE');
  const wallMaterial: WallMaterial = wallType === 'heavy' ? 'ceramic14' : 'ceramic9';
  return { city: CLIMATE_CITY[climate], wallDirection, wallMaterial };
}

export function thermalLoad(input: ThermalInput): ThermalResult {
  const read = reader();
  const answers = readDetailed(input, read);
  const { area, people, ceilingHeight, windows, southWall, otherWall, innerWall } = answers;

  const defaults = thermalDefaults(
    answers.climate,
    answers.wallType,
    answers.strongSun,
    windows[0]?.orientation,
  );
  const defaultCity = defaults.city;
  const cityName = input.city === undefined ? defaultCity : input.city;
  // Every default is a listed city (tested).
  const city: City =
    CITIES.find((entry) => entry.name === cityName) ??
    read.refuse(
      'city',
      CITIES.find((entry) => entry.name === defaultCity)!,
    );

  const defaultDirection = defaults.wallDirection;
  let directions: readonly Orientation[] =
    input.wallDirections === undefined ? [defaultDirection] : input.wallDirections;
  if (
    !Array.isArray(directions) ||
    directions.length < 1 ||
    directions.length > 3 ||
    new Set(directions).size !== directions.length ||
    !Array.from(directions).every((entry) => Object.hasOwn(DIRECTIONS, String(entry)))
  ) {
    directions = read.refuse('wallDirections', [defaultDirection]);
  }

  const wallMaterial = read.choice(
    'wallMaterial',
    input.wallMaterial,
    WALL_U,
    defaults.wallMaterial,
  );
  const wallColour = read.choice('wallColour', input.wallColour, WALL_ALPHA, 'medium');
  const underRoof = read.choice('underRoof', input.underRoof, UNDER_ROOF_U, 'precastSlab');
  const roofColour = read.choice('roofColour', input.roofColour, ROOF_ALPHA, 'clayOrGrey');
  const draughty = input.airRenewal === undefined ? false : input.airRenewal;
  if (typeof draughty !== 'boolean') read.refuse('airRenewal', false);

  if (read.invalid.length > 0) return { ok: false, invalid: read.invalid };

  let windowArea = 0;
  let southWindowArea = 0;
  for (const window of windows) {
    windowArea += window.area;
    if (window.orientation === 'S') southWindowArea += window.area;
  }
  const southArea = Math.max(0, southWall * ceilingHeight - southWindowArea);
  const otherArea = Math.max(0, otherWall * ceilingHeight - (windowArea - southWindowArea));

  const glass = GLASS[answers.glass];
  const wallU = WALL_U[wallMaterial];
  const { sensible, latent } = ACTIVITY[answers.activity];
  const airVolume = people * (draughty ? AIR_FLOW.draughty : AIR_FLOW.usual);
  const climate = climateOf(city);
  const moisture = Math.max(0, climate.outdoorHumidity - climate.indoorHumidity);

  const hours = climate.hours.map(({ hour, temperature, sun }) => {
    const difference = temperature - INDOOR_TEMPERATURE;
    const gain = Math.max(0, difference);
    const neighbourGain = Math.max(0, difference - NEIGHBOUR_DROP);
    // A surface in the sun behaves as if the air outside it were warmer.
    const sunlitGain = (alpha: number, irradiance: number) =>
      Math.max(0, difference + alpha * irradiance * OUTER_SURFACE_RESISTANCE);
    const wall = (wallArea: number, direction: Orientation) =>
      wallArea * wallU * sunlitGain(WALL_ALPHA[wallColour], sun[direction]);

    const roof =
      answers.roof === 'anotherFloor'
        ? area * ANOTHER_FLOOR_U * neighbourGain
        : area *
          (answers.roof === 'uninsulatedRoof' ? UNDER_ROOF_U[underRoof] : ROOF_U[answers.roof]) *
          sunlitGain(ROOF_ALPHA[roofColour], sun.horizontal);

    const factors: Factor<ThermalFactorId>[] = (
      [
        [
          'windowSun',
          fromWatts(
            sum(
              windows.map(
                (window) =>
                  window.area * glass.sf * SHADE[window.protection] * sun[window.orientation],
              ),
            ),
          ),
        ],
        ['windowGlass', fromWatts(windowArea * glass.u * gain)],
        [
          'externalWalls',
          fromWatts(
            wall(southArea, 'S') +
              sum(directions.map((direction) => wall(otherArea / directions.length, direction))),
          ),
        ],
        ['internalWalls', fromWatts(innerWall * ceilingHeight * wallU * neighbourGain)],
        ['roof', fromWatts(roof)],
        [
          'floor',
          fromWatts(
            answers.floorType === 'anotherFloor' ? area * ANOTHER_FLOOR_U * neighbourGain : 0,
          ),
        ],
        ['people', people * (sensible + latent)],
        ['lighting', fromWatts(answers.lampPower)],
        ['equipment', fromWatts(answers.equipmentPower)],
        [
          'airRenewal',
          // Air at 1.2 kg/m³: the heat to cool it, and to condense its extra water.
          fromWatts(((1.2 * airVolume) / 3600) * (1000 * gain + 2501 * moisture)),
        ],
      ] as const
    ).map(([id, btuh]) => ({ id, btuh: round(btuh) }));

    return { hour, temperature, factors, total: sum(factors.map((factor) => factor.btuh)) };
  });

  // Only a larger total replaces the hour held, so the earliest wins a tie.
  const design = hours.reduce((best, entry) => (entry.total > best.total ? entry : best));

  return {
    ok: true,
    ...design,
    size: SIZES.find((size) => size >= design.total) ?? null,
    hourTotals: hours.map(({ hour, total }) => ({ hour, total })),
  };
}

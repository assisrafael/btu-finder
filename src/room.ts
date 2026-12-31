import {
  type Activity,
  type CapacityResult,
  type Climate,
  type DetailedFactorId,
  detailedCapacity,
  type FloorType,
  type Glass,
  type Orientation,
  type Protection,
  type QuickFactorId,
  quickCapacity,
  type Roof,
  type RoomUse,
  type WallType,
} from './calc/capacity.ts';
import {
  type RoofColour,
  type ThermalFactorId,
  thermalLoad,
  type UnderRoof,
  type WallColour,
  type WallMaterial,
} from './calc/thermal.ts';
import type { Voltage } from './calc/electrical.ts';
import type { Language } from './i18n.tsx';
import { parseNumber, translateNumber } from './numbers.ts';

export type Level = 'quick' | 'detailed' | 'full';

export type FactorId = QuickFactorId | DetailedFactorId | ThermalFactorId;

// As in the calculation, an answer that is `undefined` was left untouched and takes its default.
export interface RoomWindow {
  area?: string;
  orientation?: Orientation;
  protection?: Protection;
}

/** The room being described, as typed. All levels share it, so changing level loses nothing. */
export interface Room {
  level: Level;
  area: string;
  people: string;
  devices: string;
  strongSun: boolean;

  // Asked at the detailed and full levels.
  ceilingHeight?: string;
  /** Untouched means one default window; an empty list means no windows. */
  windows?: readonly RoomWindow[];
  glass?: Glass;
  southWall?: string;
  otherWall?: string;
  innerWall?: string;
  wallType?: WallType;
  roof?: Roof;
  floorType?: FloorType;
  activity?: Activity;
  roomUse?: RoomUse;
  lampPower?: string;
  equipmentPower?: string;
  climate?: Climate;

  // Asked at the full level only. There, `city` replaces `climate` and `wallMaterial` replaces
  // `wallType`, which only give their defaults.
  city?: string;
  wallDirections?: readonly Orientation[];
  wallMaterial?: WallMaterial;
  wallColour?: WallColour;
  underRoof?: UnderRoof;
  roofColour?: RoofColour;
  airRenewal?: boolean;

  // Asked on the result, for the running cost.
  hoursPerDay?: string;
  daysPerMonth?: string;

  // Asked on the result, for the breaker and wire.
  voltage?: Voltage;
}

// The defaults of docs/CALCULATIONS.md 3.1, shown filled in so they can be seen and changed.
export const NEW_ROOM: Room = {
  level: 'quick',
  area: '',
  people: '2',
  devices: '1',
  strongSun: false,
};

export function roomResult(room: Room, language: Language): CapacityResult<FactorId> {
  // An empty or unreadable field is refused: `undefined` would take the default instead.
  const read = (text: string) => parseNumber(text, language) ?? NaN;
  const optional = (text: string | undefined) => (text === undefined ? undefined : read(text));
  const quick = {
    area: read(room.area),
    people: read(room.people),
    devices: read(room.devices),
    strongSun: room.strongSun,
  };
  if (room.level === 'quick') return quickCapacity(quick);
  const detailed = {
    ...quick,
    ceilingHeight: optional(room.ceilingHeight),
    windows: room.windows?.map((window) => ({ ...window, area: optional(window.area) })),
    glass: room.glass,
    southWall: optional(room.southWall),
    otherWall: optional(room.otherWall),
    innerWall: optional(room.innerWall),
    wallType: room.wallType,
    roof: room.roof,
    floorType: room.floorType,
    activity: room.activity,
    roomUse: room.roomUse,
    lampPower: optional(room.lampPower),
    equipmentPower: optional(room.equipmentPower),
    climate: room.climate,
  };
  if (room.level === 'detailed') return detailedCapacity(detailed);
  return thermalLoad({
    ...detailed,
    city: room.city,
    wallDirections: room.wallDirections,
    wallMaterial: room.wallMaterial,
    wallColour: room.wallColour,
    underRoof: room.underRoof,
    roofColour: room.roofColour,
    airRenewal: room.airRenewal,
  });
}

/** Rewrites what was typed for another language, so it keeps meaning the same numbers. */
export function translateRoom(room: Room, from: Language, to: Language): Room {
  const translate = (text: string) => translateNumber(text, from, to);
  const next: Room = {
    ...room,
    area: translate(room.area),
    people: translate(room.people),
    devices: translate(room.devices),
  };
  for (const key of [
    'ceilingHeight',
    'southWall',
    'otherWall',
    'innerWall',
    'lampPower',
    'equipmentPower',
    'hoursPerDay',
    'daysPerMonth',
  ] as const) {
    const text = room[key];
    if (text !== undefined) next[key] = translate(text);
  }
  if (room.windows) {
    next.windows = room.windows.map((window) =>
      window.area === undefined ? window : { ...window, area: translate(window.area) },
    );
  }
  return next;
}

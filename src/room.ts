import { quickCapacity } from './calc/capacity.ts';
import type { Language } from './i18n.tsx';
import { parseNumber, translateNumber } from './numbers.ts';

/** The room being described, as typed. Later levels add their answers here. */
export interface Room {
  area: string;
  people: string;
  devices: string;
  strongSun: boolean;
}

// The defaults of docs/CALCULATIONS.md 3.1, shown filled in so they can be seen and changed.
export const NEW_ROOM: Room = { area: '', people: '2', devices: '1', strongSun: false };

export function quickResult(room: Room, language: Language) {
  // An empty or unreadable field is refused: `undefined` would take the default instead.
  const read = (text: string) => parseNumber(text, language) ?? NaN;
  return quickCapacity({
    area: read(room.area),
    people: read(room.people),
    devices: read(room.devices),
    strongSun: room.strongSun,
  });
}

/** Rewrites what was typed for another language, so it keeps meaning the same numbers. */
export function translateRoom(room: Room, from: Language, to: Language): Room {
  return {
    ...room,
    area: translateNumber(room.area, from, to),
    people: translateNumber(room.people, from, to),
    devices: translateNumber(room.devices, from, to),
  };
}

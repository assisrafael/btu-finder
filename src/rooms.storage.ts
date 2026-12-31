import { VOLTAGES } from './calc/electrical.ts';
import { languages, type Language } from './i18n.tsx';
import { roomMessages } from './room.messages.ts';
import type { Room } from './room.ts';

// The version is inside the value, as `{ version, rooms }`. A later format raises it and reads this
// one. A field or an entry that this version does not know is written back as it was found.
export const ROOMS_KEY = 'btu-finder:rooms';
const VERSION = 1;

/** A room as kept on the device: what was answered, never what was calculated from it. */
export interface SavedRoom {
  id: string;
  name: string;
  /** The language the answers were typed in, which their decimal marks depend on. */
  language: Language;
  room: Room;
}

type Data = Record<string, unknown>;

const isData = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown) => typeof value === 'string';
const optional = (value: unknown, check: (value: unknown) => boolean) =>
  value === undefined || check(value);
const oneOf = (labels: object) => (value: unknown) =>
  typeof value === 'string' && Object.hasOwn(labels, value);

// The choices a question offers are those it has a label for.
const choices = roomMessages.en;

const isWindow = (value: unknown) =>
  isData(value) &&
  optional(value.area, isText) &&
  optional(value.orientation, oneOf(choices.orientations)) &&
  optional(value.protection, oneOf(choices.protections));

function isRoom(value: unknown): boolean {
  if (!isData(value)) return false;
  return (
    (value.level === 'quick' || value.level === 'detailed') &&
    [value.area, value.people, value.devices].every(isText) &&
    typeof value.strongSun === 'boolean' &&
    [
      value.ceilingHeight,
      value.southWall,
      value.otherWall,
      value.innerWall,
      value.lampPower,
      value.equipmentPower,
      value.hoursPerDay,
      value.daysPerMonth,
    ].every((text) => optional(text, isText)) &&
    optional(value.windows, (windows) => Array.isArray(windows) && windows.every(isWindow)) &&
    optional(value.glass, oneOf(choices.glasses)) &&
    optional(value.wallType, oneOf(choices.wallTypes)) &&
    optional(value.roof, oneOf(choices.roofs)) &&
    optional(value.floorType, oneOf(choices.floorTypes)) &&
    optional(value.activity, oneOf(choices.activities)) &&
    optional(value.roomUse, oneOf(choices.roomUses)) &&
    optional(value.climate, oneOf(choices.climates)) &&
    optional(value.voltage, (voltage) => VOLTAGES.some((known) => known === voltage))
  );
}

const isSavedRoom = (value: unknown): value is Data & SavedRoom =>
  isData(value) &&
  isText(value.id) &&
  isText(value.name) &&
  languages.some((language) => language === value.language) &&
  isRoom(value.room);

/** `undefined` when storage is blocked or holds something this version cannot read. */
function read(): (Data & { rooms: unknown[] }) | undefined {
  try {
    const text = localStorage.getItem(ROOMS_KEY);
    if (text === null) return { version: VERSION, rooms: [] };
    const data: unknown = JSON.parse(text);
    if (isData(data) && data.version === VERSION && Array.isArray(data.rooms)) {
      return { ...data, rooms: data.rooms };
    }
  } catch {
    // Unreadable.
  }
  return undefined;
}

/**
 * Applies a change to what is stored now, so that another open window loses nothing. What cannot
 * be read is never written over. Returns whether the change was kept.
 */
function write(change: (entries: unknown[]) => unknown[] | undefined): boolean {
  const data = read();
  const rooms = data && change(data.rooms);
  if (!rooms) return false;
  try {
    localStorage.setItem(ROOMS_KEY, JSON.stringify({ ...data, rooms }));
    return true;
  } catch {
    return false;
  }
}

/** The rooms that can be read, and whether anything stored could not be. */
export function loadRooms(): { rooms: SavedRoom[]; unreadable: boolean } {
  const data = read();
  if (!data) return { rooms: [], unreadable: true };
  const rooms = data.rooms.filter(isSavedRoom);
  return { rooms, unreadable: rooms.length < data.rooms.length };
}

/** Returns the new room's id, or `undefined` when it could not be saved. */
export function addRoom(saved: Omit<SavedRoom, 'id'>): string | undefined {
  // `crypto.randomUUID` is missing when the app is served over plain HTTP.
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return write((entries) => [...entries, { id, ...saved }]) ? id : undefined;
}

/** Fails for a room that is no longer stored. */
export function updateRoom(id: string, change: Partial<Omit<SavedRoom, 'id'>>): boolean {
  return write((entries) => {
    const index = entries.findIndex((entry) => isSavedRoom(entry) && entry.id === id);
    if (index < 0) return undefined;
    return entries.with(index, { ...(entries[index] as Data), ...change });
  });
}

export function removeRoom(id: string): boolean {
  return write((entries) => entries.filter((entry) => !(isData(entry) && entry.id === id)));
}

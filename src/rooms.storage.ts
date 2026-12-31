import { VOLTAGES } from './calc/electrical.ts';
import { fullMessages } from './full.messages.ts';
import { languages, type Language } from './i18n.tsx';
import { roomMessages } from './room.messages.ts';
import type { Room } from './room.ts';

// The version is inside the value, as `{ version, rooms, jobs }`. A later format raises it and reads
// this one. A field or an entry that this version does not know is written back as it was found.
// `jobs` and a room's `jobId` were added without raising it: rooms saved before have neither.
export const ROOMS_KEY = 'btu-finder:rooms';
const VERSION = 1;

/** A room as kept on the device: what was answered, never what was calculated from it. */
export interface SavedRoom {
  id: string;
  name: string;
  /** The language the answers were typed in, which their decimal marks depend on. */
  language: Language;
  room: Room;
  /** The job the room belongs to. One that matches no job counts as none. */
  jobId?: string | undefined;
}

/** Rooms kept together, of one client or property. Its rooms point to it by `jobId`. */
export interface SavedJob {
  id: string;
  name: string;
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
const fullChoices = fullMessages.en;

const isWindow = (value: unknown) =>
  isData(value) &&
  optional(value.area, isText) &&
  optional(value.orientation, oneOf(choices.orientations)) &&
  optional(value.protection, oneOf(choices.protections));

function isRoom(value: unknown): boolean {
  if (!isData(value)) return false;
  return (
    (value.level === 'quick' || value.level === 'detailed' || value.level === 'full') &&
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
    // A city that is not listed is refused by the calculation, which leaves the room readable.
    optional(value.city, isText) &&
    optional(
      value.wallDirections,
      (list) => Array.isArray(list) && list.every(oneOf(choices.orientations)),
    ) &&
    optional(value.wallMaterial, oneOf(fullChoices.wallMaterials)) &&
    optional(value.wallColour, oneOf(fullChoices.wallColours)) &&
    optional(value.underRoof, oneOf(fullChoices.underRoofs)) &&
    optional(value.roofColour, oneOf(fullChoices.roofColours)) &&
    optional(value.airRenewal, (renewal) => typeof renewal === 'boolean') &&
    optional(value.voltage, (voltage) => VOLTAGES.some((known) => known === voltage))
  );
}

const isSavedRoom = (value: unknown): value is Data & SavedRoom =>
  isData(value) &&
  isText(value.id) &&
  isText(value.name) &&
  languages.some((language) => language === value.language) &&
  isRoom(value.room);

const isSavedJob = (value: unknown): value is Data & SavedJob =>
  isData(value) && isText(value.id) && isText(value.name);

type Stored = Data & { rooms: unknown[] };

/** `undefined` when storage is blocked or holds something this version cannot read. */
function read(): Stored | undefined {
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
function write(change: (data: Stored) => Stored | undefined): boolean {
  const data = read();
  const next = data && change(data);
  if (!next) return false;
  try {
    localStorage.setItem(ROOMS_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

/** The rooms and jobs that can be read, and whether anything stored could not be. */
export function loadRooms(): {
  rooms: SavedRoom[];
  unreadable: boolean;
  jobs: SavedJob[];
  jobsUnreadable: boolean;
} {
  const data = read();
  if (!data) return { rooms: [], unreadable: true, jobs: [], jobsUnreadable: true };
  const rooms = data.rooms.filter(isSavedRoom);
  const entries = data.jobs ?? [];
  const jobs = Array.isArray(entries) ? entries.filter(isSavedJob) : [];
  return {
    rooms,
    unreadable: rooms.length < data.rooms.length,
    jobs,
    jobsUnreadable: !Array.isArray(entries) || jobs.length < entries.length,
  };
}

// `crypto.randomUUID` is missing when the app is served over plain HTTP.
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** Returns the new room's id, or `undefined` when it could not be saved. */
export function addRoom(saved: Omit<SavedRoom, 'id'>): string | undefined {
  const id = newId();
  return write((data) => ({ ...data, rooms: [...data.rooms, { id, ...saved }] })) ? id : undefined;
}

/** Fails for a room that is no longer stored. */
export function updateRoom(id: string, change: Partial<Omit<SavedRoom, 'id'>>): boolean {
  return write((data) => {
    const index = data.rooms.findIndex((entry) => isSavedRoom(entry) && entry.id === id);
    if (index < 0) return undefined;
    const rooms = data.rooms.with(index, { ...(data.rooms[index] as Data), ...change });
    return { ...data, rooms };
  });
}

/** A deleted room as it was stored, and where, so that it can be put back. */
export interface RemovedRoom {
  id: string;
  entry: unknown;
  index: number;
}

/** `removed` is absent when there was no such room left to delete. */
export function removeRoom(id: string): { ok: boolean; removed?: RemovedRoom } {
  let removed: RemovedRoom | undefined;
  const ok = write((data) => {
    const index = data.rooms.findIndex((entry) => isData(entry) && entry.id === id);
    if (index < 0) return data;
    removed = { id, entry: data.rooms[index], index };
    return { ...data, rooms: data.rooms.toSpliced(index, 1) };
  });
  return ok && removed ? { ok, removed } : { ok };
}

/** Puts a deleted room back in its place, unless it is already there. */
export function restoreRoom({ id, entry, index }: RemovedRoom): boolean {
  return write((data) =>
    data.rooms.some((other) => isData(other) && other.id === id)
      ? data
      : { ...data, rooms: data.rooms.toSpliced(index, 0, entry) },
  );
}

/** Changes the stored jobs, unless what is there is not a list, which is never written over. */
function writeJobs(change: (jobs: unknown[], data: Stored) => Stored | undefined): boolean {
  return write((data) => {
    const jobs = data.jobs ?? [];
    return Array.isArray(jobs) ? change(jobs, data) : undefined;
  });
}

/** Returns the new job's id, or `undefined` when it could not be saved. */
export function addJob(name: string): string | undefined {
  const id = newId();
  return writeJobs((jobs, data) => ({ ...data, jobs: [...jobs, { id, name }] })) ? id : undefined;
}

/** Fails for a job that is no longer stored. */
export function renameJob(id: string, name: string): boolean {
  return writeJobs((jobs, data) => {
    const index = jobs.findIndex((entry) => isSavedJob(entry) && entry.id === id);
    if (index < 0) return undefined;
    return { ...data, jobs: jobs.with(index, { ...(jobs[index] as Data), name }) };
  });
}

/** A deleted job as it was stored, where, and the rooms that were in it. */
export interface RemovedJob extends RemovedRoom {
  roomIds: unknown[];
}

/**
 * Deletes the job and keeps its rooms, which then belong to none. `removed` is absent when there was
 * no such job left to delete.
 */
export function removeJob(id: string): { ok: boolean; removed?: RemovedJob } {
  let removed: RemovedJob | undefined;
  const ok = writeJobs((jobs, data) => {
    const index = jobs.findIndex((entry) => isData(entry) && entry.id === id);
    if (index < 0) return data;
    const roomIds: unknown[] = [];
    const rooms = data.rooms.map((entry) => {
      if (!isData(entry) || entry.jobId !== id) return entry;
      roomIds.push(entry.id);
      const { jobId: _, ...room } = entry;
      return room;
    });
    removed = { id, entry: jobs[index], index, roomIds };
    return { ...data, jobs: jobs.toSpliced(index, 1), rooms };
  });
  return ok && removed ? { ok, removed } : { ok };
}

/** Puts a deleted job back in its place, and in it those of its rooms that are still in none. */
export function restoreJob({ id, entry, index, roomIds }: RemovedJob): boolean {
  return writeJobs((jobs, data) =>
    jobs.some((other) => isData(other) && other.id === id)
      ? data
      : {
          ...data,
          jobs: jobs.toSpliced(index, 0, entry),
          rooms: data.rooms.map((room) =>
            isData(room) && room.jobId === undefined && roomIds.includes(room.id)
              ? { ...room, jobId: id }
              : room,
          ),
        },
  );
}

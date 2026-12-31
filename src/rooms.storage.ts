import { VOLTAGES } from './calc/electrical.ts';
import { fullMessages } from './full.messages.ts';
import { languages, type Language } from './i18n.tsx';
import { roomMessages } from './room.messages.ts';
import type { Room } from './room.ts';

// The version is inside the value, as `{ version, rooms, jobs }`. A later format raises it and reads
// this one. A field or an entry that this version does not know is written back as it was found.
// `jobs` and a room's `jobId` were added without raising it: rooms saved before have neither.
// A location is stored as a job, and a room's location as its `jobId`.
export const ROOMS_KEY = 'btu-finder:rooms';
export const LOCATION_KEY = 'btu-finder:location';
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

/** Where rooms are kept. Every room is in exactly one, named by the room's `jobId`. */
export interface Location {
  id: string;
  /** Absent for the first location until it is renamed: the screen names it in its language. */
  name?: string | undefined;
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

// The first location, or `home-2` and so on where an entry that cannot be read has its id.
const HOME_ID = 'home';
const isHomeId = (id: string) => /^home(-\d+)?$/.test(id);

/**
 * Turns jobs into locations: adds the first location when there is none, or when a room is in no
 * job, and puts those rooms in it. Changes nothing the second time. A `jobs` value that is not a
 * list, an entry that cannot be read and a room's link to such a job are left as they are.
 */
function toLocations(data: Stored): Stored {
  const entries = data.jobs ?? [];
  if (!Array.isArray(entries)) return data;
  const jobs = entries.filter(isSavedJob);
  const readable = new Set<unknown>(jobs.map((job) => job.id));
  const taken = new Set<unknown>(entries.map((entry) => (isData(entry) ? entry.id : undefined)));
  const homeless = (room: unknown) => isSavedRoom(room) && !readable.has(room.jobId);
  if (jobs.length > 0 && !data.rooms.some(homeless)) return data;

  let homeId = jobs.find((job) => isHomeId(job.id))?.id;
  const added = homeId === undefined;
  if (homeId === undefined) {
    homeId = HOME_ID;
    for (let n = 2; taken.has(homeId); n++) homeId = `${HOME_ID}-${n}`;
  }
  return {
    ...data,
    // An empty name is one not given yet.
    jobs: added ? [{ id: homeId, name: '' }, ...entries] : entries,
    rooms: data.rooms.map((room) =>
      isSavedRoom(room) && homeless(room) && !taken.has(room.jobId)
        ? { ...room, jobId: homeId }
        : room,
    ),
  };
}

/** The readable locations of converted data, and which of them a room is shown in. */
function locationsIn(data: Stored) {
  const entries = data.jobs ?? [];
  const jobs = Array.isArray(entries) ? entries.filter(isSavedJob) : [];
  // With a `jobs` value that is not a list there is still one location, which holds every room.
  const locations: Location[] = jobs.length
    ? jobs.map(({ id, name }) => ({ id, name: name === '' ? undefined : name }))
    : [{ id: HOME_ID }];
  const ids = new Set<unknown>(locations.map((location) => location.id));
  const home = locations.find((location) => isHomeId(location.id)) ?? locations[0]!;
  const locationOf = (room: SavedRoom) => (ids.has(room.jobId) ? room.jobId! : home.id);
  return { locations, locationOf };
}

function loadLastLocation(): string | undefined {
  try {
    return localStorage.getItem(LOCATION_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

/** Remembers the location last used. */
export function rememberLocation(id: string) {
  try {
    localStorage.setItem(LOCATION_KEY, id);
  } catch {
    // Not remembered.
  }
}

/**
 * The locations, at least one, and the rooms that can be read, each with the `jobId` of its
 * location. Stores nothing: the conversion is kept by the first change to a location.
 */
export function loadLocations(): {
  locations: Location[];
  rooms: SavedRoom[];
  lastLocationId: string;
  unreadable: boolean;
  locationsUnreadable: boolean;
} {
  const stored = read();
  const data = toLocations(stored ?? { rooms: [] });
  const { locations, locationOf } = locationsIn(data);
  const rooms = data.rooms.filter(isSavedRoom);
  const entries = data.jobs ?? [];
  const last = loadLastLocation();
  return {
    locations,
    rooms: rooms.map((room) => ({ ...room, jobId: locationOf(room) })),
    lastLocationId: locations.some((location) => location.id === last) ? last! : locations[0]!.id,
    unreadable: !stored || rooms.length < data.rooms.length,
    locationsUnreadable: !stored || !Array.isArray(entries) || !entries.every(isSavedJob),
  };
}

type Converted = Stored & { jobs: unknown[] };

/** Converts what is stored and changes its locations, in one write. */
function writeLocations(change: (data: Converted) => Stored | undefined): boolean {
  return writeJobs((_, data) => change(toLocations(data) as Converted));
}

const findLocation = (jobs: unknown[], id: string) =>
  jobs.findIndex((entry) => isSavedJob(entry) && entry.id === id);

/** Returns the new location's id, or `undefined` when it has no name or could not be saved. */
export function addLocation(name: string): string | undefined {
  if (name.trim() === '') return undefined;
  const id = newId();
  const ok = writeLocations((data) => ({ ...data, jobs: [...data.jobs, { id, name }] }));
  return ok ? id : undefined;
}

/** Fails for an empty name, and for a location that is no longer stored. */
export function renameLocation(id: string, name: string): boolean {
  if (name.trim() === '') return false;
  return writeLocations((data) => {
    const index = findLocation(data.jobs, id);
    if (index < 0) return undefined;
    const jobs = data.jobs.with(index, { ...(data.jobs[index] as Data), name });
    return { ...data, jobs };
  });
}

/** Fails for a room or a location that is no longer stored. */
export function moveRoom(roomId: string, locationId: string): boolean {
  return writeLocations((data) => {
    const index = data.rooms.findIndex((entry) => isSavedRoom(entry) && entry.id === roomId);
    if (index < 0 || findLocation(data.jobs, locationId) < 0) return undefined;
    const rooms = data.rooms.with(index, { ...(data.rooms[index] as Data), jobId: locationId });
    return { ...data, rooms };
  });
}

/** A deleted location and its rooms, as they were stored, and where. */
export interface RemovedLocation extends RemovedRoom {
  rooms: { entry: unknown; index: number }[];
}

/**
 * Deletes the location and its rooms. Fails for the last one. `removed` is absent when there was
 * no such location left to delete.
 */
export function removeLocation(id: string): { ok: boolean; removed?: RemovedLocation } {
  let removed: RemovedLocation | undefined;
  const ok = writeLocations((data) => {
    const index = findLocation(data.jobs, id);
    if (index < 0) return data;
    if (data.jobs.filter(isSavedJob).length === 1) return undefined;
    const { locationOf } = locationsIn(data);
    const inIt = (entry: unknown) => isSavedRoom(entry) && locationOf(entry) === id;
    removed = {
      id,
      entry: data.jobs[index],
      index,
      rooms: data.rooms.flatMap((entry, at) => (inIt(entry) ? [{ entry, index: at }] : [])),
    };
    return {
      ...data,
      jobs: data.jobs.toSpliced(index, 1),
      rooms: data.rooms.filter((entry) => !inIt(entry)),
    };
  });
  return ok && removed ? { ok, removed } : { ok };
}

/** Puts a deleted location and its rooms back in their places, those that are not there already. */
export function restoreLocation({ id, entry, index, rooms }: RemovedLocation): boolean {
  return writeLocations((data) => {
    const restored = [...data.rooms];
    for (const room of rooms) {
      const { id: roomId } = room.entry as SavedRoom;
      if (!restored.some((other) => isData(other) && other.id === roomId)) {
        restored.splice(room.index, 0, room.entry);
      }
    }
    const there = data.jobs.some((other) => isData(other) && other.id === id);
    const jobs = there ? data.jobs : data.jobs.toSpliced(index, 0, entry);
    return { ...data, jobs, rooms: restored };
  });
}

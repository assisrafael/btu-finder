import { expect, test } from 'vitest';
import { locationsMessages } from './locations.messages.ts';
import {
  addLocation,
  loadLocations,
  loadRooms,
  LOCATION_KEY,
  moveRoom,
  rememberLocation,
  removeLocation,
  renameLocation,
  restoreLocation,
  ROOMS_KEY,
} from './rooms.storage.ts';

const room = (id: string, jobId?: string) => ({
  id,
  name: id,
  language: 'pt-BR',
  room: { level: 'quick', area: '16', people: '2', devices: '1', strongSun: false },
  ...(jobId === undefined ? {} : { jobId }),
});

const save = (rooms: unknown[], jobs?: unknown) =>
  localStorage.setItem(ROOMS_KEY, JSON.stringify({ version: 1, rooms, jobs }));
const text = () => localStorage.getItem(ROOMS_KEY);
const stored = () => JSON.parse(text()!);
/** The ids of the rooms in each location. */
const contents = () => {
  const { locations, rooms } = loadLocations();
  return locations.map(({ id }) => [id, rooms.filter((r) => r.jobId === id).map((r) => r.id)]);
};

const jobs = [
  { id: 'a', name: 'Ana' },
  { id: 'b', name: 'Bia' },
];

test('turns jobs and rooms in no job into locations, each room in exactly one', () => {
  save([room('1', 'a'), room('2'), room('3', 'b'), room('4', 'gone'), room('5', 'a')], jobs);
  const before = text();

  expect(loadLocations().locations).toEqual([{ id: 'home' }, ...jobs]);
  expect(contents()).toEqual([
    ['home', ['2', '4']],
    ['a', ['1', '5']],
    ['b', ['3']],
  ]);
  // Reading stores nothing.
  expect(text()).toBe(before);
});

test('keeps the conversion with the first change, and converting again changes nothing', () => {
  save([room('1', 'a'), room('2')], jobs);
  expect(renameLocation('a', 'Ana Lima')).toBe(true);
  const converted = stored();
  expect(converted.jobs).toEqual([
    { id: 'home', name: '' },
    { id: 'a', name: 'Ana Lima' },
    jobs[1],
  ]);
  expect(converted.rooms.map((r: { jobId: string }) => r.jobId)).toEqual(['a', 'home']);

  expect(renameLocation('a', 'Ana Lima')).toBe(true);
  expect(stored()).toEqual(converted);
});

test('adds no first location when every room is in a job', () => {
  save([room('1', 'a'), room('2', 'b')], jobs);
  expect(loadLocations().locations).toEqual(jobs);
});

test('has one location on an empty device, which cannot be deleted', () => {
  expect(loadLocations()).toEqual({
    locations: [{ id: 'home' }],
    rooms: [],
    lastLocationId: 'home',
    unreadable: false,
    locationsUnreadable: false,
  });
  expect(removeLocation('home')).toEqual({ ok: false });
  expect(text()).toBeNull();
});

test('cannot delete the last location left', () => {
  save([room('1', 'a'), room('2', 'b')], jobs);
  expect(removeLocation('a').ok).toBe(true);
  expect(removeLocation('b')).toEqual({ ok: false });
  expect(contents()).toEqual([['b', ['2']]]);
});

test('deletes a location with its rooms and only those, and puts them back', () => {
  save([room('1', 'a'), room('2'), room('3', 'b'), room('4', 'a')], jobs);
  const { ok, removed } = removeLocation('a');
  expect(ok).toBe(true);
  expect(contents()).toEqual([
    ['home', ['2']],
    ['b', ['3']],
  ]);

  expect(restoreLocation(removed!)).toBe(true);
  expect(restoreLocation(removed!)).toBe(true);
  expect(loadLocations().rooms.map((r) => r.id)).toEqual(['1', '2', '3', '4']);
  expect(contents()).toEqual([
    ['home', ['2']],
    ['a', ['1', '4']],
    ['b', ['3']],
  ]);
});

test('adds and renames locations, never without a name, and moves a room', () => {
  save([room('1')]);
  const id = addLocation('Loja')!;
  expect(addLocation('  ')).toBeUndefined();
  expect(renameLocation(id, '')).toBe(false);
  expect(moveRoom('1', 'gone')).toBe(false);
  expect(moveRoom('1', id)).toBe(true);
  expect(contents()).toEqual([
    ['home', []],
    [id, ['1']],
  ]);
});

test('names the first location in the language until it is renamed', () => {
  expect(loadLocations().locations[0]!.name).toBeUndefined();
  expect([locationsMessages['pt-BR'].home, locationsMessages.en.home]).toEqual([
    'Minha casa',
    'My home',
  ]);
  expect(renameLocation('home', 'Apartamento')).toBe(true);
  expect(loadLocations().locations).toEqual([{ id: 'home', name: 'Apartamento' }]);
});

test('remembers the last location, or uses another when it is gone', () => {
  save([], jobs);
  rememberLocation('b');
  expect(localStorage.getItem(LOCATION_KEY)).toBe('b');
  expect(loadLocations().lastLocationId).toBe('b');
  removeLocation('b');
  expect(loadLocations().lastLocationId).toBe('a');
});

test('keeps entries that cannot be read, and the link of a room to such a job', () => {
  const badJob = { id: 'home', name: 5 };
  const badRoom = { id: 'x', jobId: 'a' };
  save([badRoom, room('1', 'home')], [badJob, jobs[0]]);
  expect(contents()).toEqual([
    ['home-2', ['1']],
    ['a', []],
  ]);
  expect(loadLocations()).toMatchObject({ unreadable: true, locationsUnreadable: true });

  expect(renameLocation('a', 'Ana')).toBe(true);
  expect(renameLocation('a', 'Ana')).toBe(true);
  expect(stored().jobs).toEqual([{ id: 'home-2', name: '' }, badJob, jobs[0]]);
  expect(stored().rooms).toEqual([badRoom, room('1', 'home')]);

  expect(removeLocation('a').ok).toBe(true);
  expect(stored().rooms).toEqual([badRoom, room('1', 'home')]);
});

test('never writes over jobs that are not a list, or a value that cannot be read', () => {
  save([room('1', 'a')], 'jobs');
  for (const value of [text()!, 'not json', JSON.stringify({ version: 2, rooms: [] })]) {
    localStorage.setItem(ROOMS_KEY, value);
    expect(loadLocations().locations).toEqual([{ id: 'home' }]);
    expect(loadLocations().locationsUnreadable).toBe(true);
    expect(addLocation('Loja')).toBeUndefined();
    expect(moveRoom('1', 'home')).toBe(false);
    expect(removeLocation('home').ok).toBe(false);
    expect(text()).toBe(value);
  }
});

test('leaves what the current screens read as it was', () => {
  save([room('1')], jobs);
  loadLocations();
  expect(loadRooms().jobs).toEqual(jobs);
  expect(loadRooms().rooms[0]!.jobId).toBeUndefined();
});

// The backup file: everything kept on the device, as one JSON text of the form
// `{ app, version, data: { rooms, location, language, price } }`. `rooms` is the stored value of
// `ROOMS_KEY`, with its own version; the others are absent when nothing is stored for them.
import { isPossiblePrice, PRICE_KEY } from './cost.tsx';
import { LANGUAGE_KEY, languages, type Language } from './i18n.tsx';
import {
  isData,
  isSavedRoom,
  isStoredLocation,
  LOCATION_KEY,
  readStored,
  ROOMS_KEY,
  ROOMS_VERSION,
  type Stored,
} from './rooms.storage.ts';

const APP = 'btu-finder';
/** Raise it when the file changes shape. */
const FILE_VERSION = 1;

export interface BackupData {
  rooms: Stored;
  location?: string | undefined;
  language?: Language | undefined;
  price?: number | undefined;
}

const isLanguage = (value: unknown): value is Language =>
  languages.some((language) => language === value);

/** The entries that pass the check, one for each id. */
function readable(entries: unknown[], check: (entry: unknown) => boolean): unknown[] {
  const ids = new Set<unknown>();
  return entries.filter((entry) => {
    if (!isData(entry) || !check(entry) || ids.has(entry.id)) return false;
    ids.add(entry.id);
    return true;
  });
}

const allReadable = (entries: unknown, check: (entry: unknown) => boolean) =>
  Array.isArray(entries) && readable(entries, check).length === entries.length;

const stored = (key: string) => localStorage.getItem(key) ?? undefined;

/**
 * The text of a backup of what is saved now, or `undefined` when the rooms cannot be read at all.
 * An entry that cannot be read is left out, as the file would be refused with it: `partial` says so.
 */
export function createBackup(): { text: string; partial: boolean } | undefined {
  const all = readStored();
  if (!all) return undefined;
  const { jobs, ...rest } = all;
  const rooms: Stored = { ...rest, rooms: readable(all.rooms, isSavedRoom) };
  if (Array.isArray(jobs)) rooms.jobs = readable(jobs, isStoredLocation);
  const partial =
    !allReadable(all.rooms, isSavedRoom) ||
    (jobs !== undefined && !allReadable(jobs, isStoredLocation));

  const price = Number(stored(PRICE_KEY) ?? NaN);
  const language = stored(LANGUAGE_KEY);
  // What is `undefined` is left out by `stringify`.
  const data: BackupData = {
    rooms,
    location: stored(LOCATION_KEY),
    language: isLanguage(language) ? language : undefined,
    price: isPossiblePrice(price) ? price : undefined,
  };
  return { text: JSON.stringify({ app: APP, version: FILE_VERSION, data }), partial };
}

/**
 * The data of a backup file, checked whole. `'invalid'` when the text is damaged or not from this
 * app, and `'version'` when it is from this app in a form that is not known.
 */
export function readBackup(text: string): BackupData | 'invalid' | 'version' {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return 'invalid';
  }
  if (!isData(file) || file.app !== APP) return 'invalid';
  if (file.version !== FILE_VERSION) return 'version';
  if (!isData(file.data)) return 'invalid';
  const { rooms, location, language, price, ...unknown } = file.data;
  if (Object.keys(unknown).length > 0 || !isData(rooms)) return 'invalid';
  if (rooms.version !== ROOMS_VERSION) return 'version';
  const valid =
    allReadable(rooms.rooms, isSavedRoom) &&
    (rooms.jobs === undefined || allReadable(rooms.jobs, isStoredLocation)) &&
    (location === undefined || typeof location === 'string') &&
    (language === undefined || isLanguage(language)) &&
    (price === undefined || (typeof price === 'number' && isPossiblePrice(price)));
  return valid ? ({ rooms, location, language, price } as BackupData) : 'invalid';
}

function put(key: string, value: string | undefined) {
  if (value === undefined) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
}

/**
 * Replaces everything saved with the data of a backup. Returns false when the device did not keep
 * it, having put back what was there.
 */
export function restoreBackup({ rooms, location, language, price }: BackupData): boolean {
  const next: [string, string | undefined][] = [
    [ROOMS_KEY, JSON.stringify(rooms)],
    [LOCATION_KEY, location],
    [LANGUAGE_KEY, language],
    [PRICE_KEY, price === undefined ? undefined : String(price)],
  ];
  let previous: [string, string | undefined][] | undefined;
  try {
    previous = next.map(([key]) => [key, stored(key)]);
    for (const [key, value] of next) put(key, value);
    return true;
  } catch {
    try {
      // Removed first, to make room for what is put back.
      for (const [key] of previous ?? []) localStorage.removeItem(key);
      for (const [key, value] of previous ?? []) put(key, value);
    } catch {
      // Storage is blocked: nothing more can be done.
    }
    return false;
  }
}

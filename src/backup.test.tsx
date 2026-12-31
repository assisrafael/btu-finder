import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { App } from './app.tsx';
import { createBackup, readBackup, restoreBackup } from './backup.storage.ts';
import { PRICE_KEY } from './cost.tsx';
import { LANGUAGE_KEY, LanguageProvider } from './i18n.tsx';
import { loadLocations, LOCATION_KEY, ROOMS_KEY } from './rooms.storage.ts';

afterEach(() => vi.restoreAllMocks());

const KEYS = [ROOMS_KEY, LOCATION_KEY, LANGUAGE_KEY, PRICE_KEY];
const snapshot = () => KEYS.map((key) => localStorage.getItem(key));

const room = (id: string, jobId: string) => ({
  id,
  name: id,
  language: 'pt-BR',
  room: { level: 'quick', area: '16,5', people: '2', devices: '1', strongSun: false },
  jobId,
});

const rooms = {
  version: 1,
  rooms: [room('Sala', 'home'), room('Quarto', 'b')],
  jobs: [
    { id: 'home', name: '' },
    { id: 'b', name: 'Praia' },
  ],
};

function fill() {
  localStorage.setItem(ROOMS_KEY, JSON.stringify(rooms));
  localStorage.setItem(LOCATION_KEY, 'b');
  localStorage.setItem(LANGUAGE_KEY, 'en');
  localStorage.setItem(PRICE_KEY, '1.23');
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

function openSettings() {
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: /^(Ajustes|Settings)$/ }));
}

function choose(text: string) {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
  const file = new File([text], 'copy.json', { type: 'application/json' });
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  fireEvent.change(input);
}

/** The text of the file that "Save to a file" downloads. */
async function saveFile(button: string) {
  const blobs: Blob[] = [];
  vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
    blobs.push(blob as Blob);
    return 'blob:copy';
  });
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  press(button);
  expect(click).toHaveBeenCalledOnce();
  return blobs[0]!.text();
}

test('brings back every location, room and setting on an empty browser', async () => {
  fill();
  const before = snapshot();
  openSettings();
  const file = await saveFile('Save to a file');
  expect(screen.getByText(/Copy created: btu-finder-\d{4}-\d\d-\d\d\.json/)).toBeTruthy();

  cleanup();
  localStorage.clear();
  const reload = vi.spyOn(window.location, 'reload').mockImplementation(() => {});
  openSettings();
  choose(file);
  await screen.findByRole('dialog');
  // Nothing is written before the answer.
  expect(localStorage.getItem(ROOMS_KEY)).toBeNull();
  press('Substituir');

  expect(reload).toHaveBeenCalledOnce();
  expect(snapshot()).toEqual(before);
  expect(loadLocations().rooms.map(({ name }) => name)).toEqual(['Sala', 'Quarto']);
});

test('changes nothing when the confirmation is cancelled', async () => {
  fill();
  const file = createBackup()!.text;
  localStorage.setItem(ROOMS_KEY, JSON.stringify({ version: 1, rooms: [] }));
  const before = snapshot();
  const reload = vi.spyOn(window.location, 'reload').mockImplementation(() => {});
  openSettings();
  choose(file);
  await screen.findByRole('dialog');
  press('Cancel');

  expect(screen.queryByRole('dialog')).toBeNull();
  expect(snapshot()).toEqual(before);
  expect(reload).not.toHaveBeenCalled();
});

const file = (data: object, over: object = {}) =>
  JSON.stringify({ app: 'btu-finder', version: 1, data, ...over });

describe('a bad file', () => {
  const bad = room('x', 'home');
  test.each([
    ['is not JSON', 'not a backup'],
    ['is cut short', file({ rooms }).slice(0, -5)],
    ['is from another app', file({ rooms }, { app: 'pool-care' })],
    ['has no rooms', file({})],
    ['has a damaged room', file({ rooms: { ...rooms, rooms: [{ ...bad, room: {} }] } })],
    ['repeats a room', file({ rooms: { ...rooms, rooms: [bad, bad] } })],
    ['has a damaged location', file({ rooms: { ...rooms, jobs: [{ id: 'a' }] } })],
    ['has an unknown setting', file({ rooms, theme: 'dark' })],
    ['has an unknown language', file({ rooms, language: 'es' })],
    ['has an impossible price', file({ rooms, price: -1 })],
  ])('that %s is invalid', (_, text) => {
    expect(readBackup(text)).toBe('invalid');
  });

  test('from another version is told apart', () => {
    expect(readBackup(file({ rooms }, { version: 2 }))).toBe('version');
    expect(readBackup(file({ rooms: { ...rooms, version: 2 } }))).toBe('version');
  });

  test('is refused with a message, and nothing changes', async () => {
    fill();
    const before = snapshot();
    openSettings();
    choose('{');
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('Nothing was changed'),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(snapshot()).toEqual(before);
  });
});

test('leaves out what cannot be read, and says so', () => {
  localStorage.setItem(
    ROOMS_KEY,
    JSON.stringify({ ...rooms, rooms: [...rooms.rooms, { id: 'broken' }] }),
  );
  const backup = createBackup()!;
  expect(backup.partial).toBe(true);
  expect(readBackup(backup.text)).toEqual({ rooms });
});

test('makes no copy of rooms that cannot be read at all', () => {
  localStorage.setItem(ROOMS_KEY, '{');
  openSettings();
  press('Salvar em arquivo');
  expect(screen.getByRole('alert').textContent).toContain('Nenhuma cópia foi criada');
});

test('removes a setting that the file does not have', () => {
  fill();
  expect(restoreBackup({ rooms })).toBe(true);
  expect(snapshot()).toEqual([JSON.stringify(rooms), null, null, null]);
});

test('puts back what was there when the device does not keep the copy', () => {
  fill();
  const before = snapshot();
  const set = Storage.prototype.setItem.bind(localStorage);
  vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
    if (key === PRICE_KEY && value === '2') throw new Error('full');
    set(key, value);
  });
  const empty = { version: 1, rooms: [] };
  expect(restoreBackup({ rooms: empty, language: 'pt-BR', price: 2 })).toBe(false);
  expect(snapshot()).toEqual(before);
});

import { fireEvent, render, screen } from '@testing-library/preact';
import { expect, test, vi } from 'vitest';
import { App } from './app.tsx';
import { LanguageProvider } from './i18n.tsx';
import { ROOMS_KEY } from './rooms.storage.ts';
import { chooseLanguage } from './test-language.ts';

const renderApp = () =>
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
const type = (label: string | RegExp, value: string) =>
  fireEvent.input(screen.getByLabelText(label), { target: { value } });
const value = (label: string | RegExp) => screen.getByLabelText<HTMLInputElement>(label).value;
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const choose = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const checked = (name: string | RegExp) =>
  screen.getByRole<HTMLInputElement>('radio', { name }).checked;
const listed = () => [...document.querySelectorAll('.room-details')].map((p) => p.textContent);
const stored = () => JSON.parse(localStorage.getItem(ROOMS_KEY)!);

// Example Q1 of docs/CALCULATIONS.md: 12,000 BTU/h.
function saveQ1(name = 'Quarto') {
  press('Novo ambiente');
  type('Área do ambiente (m²)', '16,9');
  type(/aparelhos/, '2');
  press('Ver o tamanho');
  type('Nome do ambiente', name);
  press('Salvar');
}

test('lists a saved room with area, level and capacity after reopening', () => {
  const first = renderApp();
  expect(screen.getByText('Nenhum ambiente salvo neste aparelho.')).toBeTruthy();
  saveQ1();
  first.unmount();
  renderApp();
  expect(screen.getByRole('heading', { name: 'Quarto' })).toBeTruthy();
  expect(listed()).toEqual(['16,9 m² · Rápido · 12.000 BTU/h']);

  chooseLanguage('English');
  expect(listed()).toEqual(['16.9 m² · Quick · 12,000 BTU/h']);
});

test('asks for a name before saving', () => {
  renderApp();
  press('Novo ambiente');
  type('Área do ambiente (m²)', '12');
  press('Ver o tamanho');
  press('Salvar');
  expect(screen.getByText('Dê um nome ao ambiente.')).toBeTruthy();
  expect(localStorage.getItem(ROOMS_KEY)).toBeNull();
});

test('restores every answer and the level, and keeps changes without a copy', () => {
  const first = renderApp();
  saveQ1();
  choose(/127/);
  type(/Horas/, '5');
  press('Refinar com mais detalhes');
  type(/Altura do teto/, '3');
  choose('Muito quente');
  choose('Sim');
  first.unmount();

  renderApp();
  chooseLanguage('English');
  press('Open Quarto');
  expect(checked('Detailed')).toBe(true);
  expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Detailed' }));
  expect(value('Room area (m²)')).toBe('16.9');
  expect(value(/devices/)).toBe('2');
  expect(value(/Ceiling height/)).toBe('3');
  expect(checked('Very hot')).toBe(true);
  expect(checked('Yes')).toBe(true);
  type('Room area (m²)', '20.5');
  press('See the size');
  expect(value(/Hours/)).toBe('5');
  expect(checked(/127/)).toBe(true);

  expect(stored().rooms).toHaveLength(1);
  expect(stored().rooms[0].room.area).toBe('20.5');
});

test('refines an opened quick room with no retyping', () => {
  renderApp();
  saveQ1();
  press('Voltar');
  press('Voltar');
  press('Abrir Quarto');
  press('Ver o tamanho');
  press('Refinar com mais detalhes');
  expect(value('Área do ambiente (m²)')).toBe('16,9');
  expect(stored().rooms[0].room.level).toBe('detailed');
});

test('starting another room leaves the saved one as it was', () => {
  renderApp();
  saveQ1();
  press('Voltar');
  press('Voltar');
  press('Novo ambiente');
  type('Área do ambiente (m²)', '30');
  press('Voltar');
  expect(listed()).toEqual(['16,9 m² · Rápido · 12.000 BTU/h']);
});

test('renames, and deletes only after confirmation', () => {
  renderApp();
  saveQ1();
  press('Voltar');
  press('Voltar');
  press('Renomear Quarto');
  type('Nome do ambiente', ' Sala ');
  press('Salvar nome');
  expect(stored().rooms[0].name).toBe('Sala');

  press('Apagar Sala');
  press('Cancelar');
  expect(stored().rooms).toHaveLength(1);
  press('Apagar Sala');
  press('Apagar');
  expect(stored().rooms).toEqual([]);
  expect(screen.getByText('Nenhum ambiente salvo neste aparelho.')).toBeTruthy();
});

test.each(['not json', '{"version":2,"rooms":[]}', '{"version":1}'])(
  'neither breaks nor writes over unreadable storage: %s',
  (text) => {
    localStorage.setItem(ROOMS_KEY, text);
    renderApp();
    expect(screen.getByText(/Não foi possível ler/)).toBeTruthy();
    saveQ1();
    expect(screen.getByRole('alert').textContent).toMatch(/Não foi possível salvar/);
    expect(localStorage.getItem(ROOMS_KEY)).toBe(text);
  },
);

test('skips an entry it cannot read and keeps it, and unknown data, when writing', () => {
  const broken = { id: 'x', name: 'Outro', language: 'pt-BR', room: { level: 'expert' } };
  localStorage.setItem(ROOMS_KEY, JSON.stringify({ version: 1, jobs: [1], rooms: [null, broken] }));
  renderApp();
  expect(screen.getByText(/Não foi possível ler/)).toBeTruthy();
  saveQ1();
  expect(stored().jobs).toEqual([1]);
  expect(stored().rooms.slice(0, 2)).toEqual([null, broken]);
  expect(stored().rooms).toHaveLength(3);
});

test('tells the person when the device refuses to save', () => {
  renderApp();
  saveQ1();
  vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
    throw new Error('full');
  });
  type(/Horas/, '4');
  expect(screen.getByRole('alert').textContent).toMatch(/Não foi possível salvar/);
  type(/Horas/, '6');
  expect(screen.queryByRole('alert')).toBeNull();
});

test('works, and says saving failed, when storage is unavailable', () => {
  const refuse = () => {
    throw new Error('refused');
  };
  vi.spyOn(localStorage, 'getItem').mockImplementation(refuse);
  vi.spyOn(localStorage, 'setItem').mockImplementation(refuse);
  renderApp();
  saveQ1();
  expect(screen.getByRole('alert')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Salvar' })).toBeTruthy();
  vi.restoreAllMocks();
});

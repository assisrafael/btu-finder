import { fireEvent, render, screen } from '@testing-library/preact';
import { expect, test, vi } from 'vitest';
import { App } from './app.tsx';
import { PRICE_KEY } from './cost.tsx';
import { LanguageProvider } from './i18n.tsx';
import { chooseLanguage } from './test-language.ts';

// "Save" on the questions, giving a name to a room that has none.
function save() {
  const name = screen.getByLabelText<HTMLInputElement>(/^(Nome do ambiente|Room name)$/);
  if (name.value === '') fireEvent.input(name, { target: { value: 'Sem nome' } });
  fireEvent.click(screen.getByRole('button', { name: /^(Salvar|Save)$/ }));
}

// The app opens on the saved rooms: go on to the questions.
const renderApp = () => {
  const view = render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: /^(Novo ambiente|New room)$/ }));
  return view;
};
const type = (label: string | RegExp, value: string) =>
  fireEvent.input(screen.getByLabelText(label), { target: { value } });
const value = (label: string | RegExp) => screen.getByLabelText<HTMLInputElement>(label).value;
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
// The table's rows as text, with the non-breaking space of the currency made plain.
const figures = () =>
  [...document.querySelectorAll('.cost-table tbody tr:last-child')].map((row) =>
    [...row.querySelectorAll('td')].map((cell) => cell.textContent!.replaceAll('\u00a0', ' ')),
  );

// Example Q1 of docs/CALCULATIONS.md: 12,000 BTU/h, the size of cost example C1.
function askQ1() {
  type('Área do ambiente (m²)', '16,9');
  type(/aparelhos/, '2');
  save();
}

test('shows the worked example C1 for both kinds, as estimates in both languages', () => {
  renderApp();
  askQ1();
  expect(value(/Preço/)).toBe('1');
  expect(value(/Horas/)).toBe('8');
  expect(value(/Dias/)).toBe('30');
  expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
    'Inverter',
    'Convencional',
  ]);
  expect(figures()).toEqual([
    ['58', '102'],
    ['R$ 58,21', 'R$ 102,31'],
  ]);
  expect(screen.getByText(/Estes valores são estimativas/)).toBeTruthy();

  press('Voltar');
  chooseLanguage('English');
  press('New room');
  type('Room area (m²)', '30');
  save();
  expect(screen.getByText(/These figures are estimates/)).toBeTruthy();
});

test('updates the figures as price, hours and days are typed', () => {
  renderApp();
  askQ1();
  type(/Preço/, '0,95');
  expect(figures()[1]).toEqual(['R$ 55,30', 'R$ 97,19']);
  type(/Horas/, '4');
  expect(figures()[0]).toEqual(['29', '51']);
  type(/Dias/, '15');
  expect(figures()[0]).toEqual(['15', '26']);
});

test('explains an impossible value and shows no figures until it is fixed', () => {
  renderApp();
  askQ1();
  type(/Horas/, '25');
  expect(screen.getByText('Use um número inteiro de 1 a 24.')).toBeTruthy();
  expect(figures()).toEqual([]);
  type(/Horas/, '8');
  type(/Preço/, '');
  expect(screen.getByText(/Use um preço de 0,01 a 10/)).toBeTruthy();
  expect(figures()).toEqual([]);
});

test('keeps the hours and days with the room, and clearing restores them', () => {
  renderApp();
  askQ1();
  type(/Horas/, '6');
  type(/Dias/, '20');
  press('Editar');
  save();
  expect(value(/Horas/)).toBe('6');
  expect(value(/Dias/)).toBe('20');

  press('Voltar');
  press('Novo ambiente');
  askQ1();
  expect(value(/Horas/)).toBe('8');
  expect(value(/Dias/)).toBe('30');
});

test('remembers the typed price after reopening, for every room and language', () => {
  const first = renderApp();
  askQ1();
  type(/Preço/, '0,95');
  // Not a possible price: the last possible one stays remembered.
  type(/Preço/, '0,955');
  press('Voltar');
  chooseLanguage('English');
  first.unmount();

  renderApp();
  type('Room area (m²)', '30');
  save();
  expect(value(/price/)).toBe('0.95');
});

test('leaving the price with an impossible value keeps the one from before', () => {
  const first = renderApp();
  askQ1();
  const leave = () => fireEvent.change(screen.getByLabelText(/Preço/));
  type(/Preço/, '0,95');
  leave();
  // 5 is possible on the way to 50.
  type(/Preço/, '5');
  type(/Preço/, '50');
  leave();
  first.unmount();

  renderApp();
  askQ1();
  expect(value(/Preço/)).toBe('0,95');
});

test.each(['abc', '0', '50'])('ignores a stored price of %s', (stored) => {
  localStorage.setItem(PRICE_KEY, stored);
  renderApp();
  askQ1();
  expect(value(/Preço/)).toBe('1');
});

test('shows no result to a room the device refuses to keep', () => {
  const refuse = () => {
    throw new Error('refused');
  };
  vi.spyOn(localStorage, 'getItem').mockImplementation(refuse);
  vi.spyOn(localStorage, 'setItem').mockImplementation(refuse);
  renderApp();
  askQ1();
  expect(screen.getByRole('alert').textContent).toMatch(/Não foi possível salvar/);
  expect(value('Área do ambiente (m²)')).toBe('16,9');
  vi.restoreAllMocks();
});

test('shows no cost when no size is recommended', () => {
  renderApp();
  type('Área do ambiente (m²)', '80');
  type(/pessoas/, '10');
  type(/aparelhos/, '5');
  fireEvent.click(screen.getByRole('radio', { name: 'Sim' }));
  save();
  expect(screen.queryByRole('heading', { name: 'Consumo e custo por mês' })).toBeNull();
});

import { fireEvent, render, screen } from '@testing-library/preact';
import { expect, test } from 'vitest';
import { App } from './app.tsx';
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
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
// The voltages are written with a non-breaking space, which a plain name does not match.
const radio = (name: string) =>
  screen.getByRole<HTMLInputElement>('radio', {
    name: new RegExp(`^${name.replace(' ', '\\s')}$`),
  });
const choose = (name: string) => fireEvent.click(radio(name));
const chosen = (name: string) => radio(name).checked;
const figures = () => [...document.querySelectorAll('.circuit dd')].map((cell) => cell.textContent);

// Example Q1 of docs/CALCULATIONS.md: 12,000 BTU/h.
function askQ1() {
  type('Área do ambiente (m²)', '16,9');
  type(/aparelhos/, '2');
  save();
}

test('starts at 220 V and follows the chosen voltage, with the warning always shown', () => {
  renderApp();
  askQ1();
  const warning = () => screen.getByText(/^Apenas valores típicos/);
  expect(chosen('220 V')).toBe(true);
  expect(figures()).toEqual(['13 A', '2,5 mm²']);
  // Inside its section, not in one of its own.
  expect(warning().closest('details')!.querySelector('h2')!.textContent).toBe(
    'Instalação elétrica',
  );

  choose('127 V');
  expect(figures()).toEqual(['16 A', '2,5 mm²']);
  expect(warning()).toBeTruthy();

  choose('380 V');
  expect(figures()).toEqual([]);
  expect(screen.getByText(/^Não há valor confiável para/)).toBeTruthy();
  expect(warning()).toBeTruthy();

  choose('220 V');
  expect(figures()).toEqual(['13 A', '2,5 mm²']);
  expect(screen.queryByText(/^Não há valor confiável para/)).toBeNull();
});

test('speaks English too, and keeps the voltage with the room until cleared', () => {
  renderApp();
  askQ1();
  choose('127 V');
  press('Voltar');
  chooseLanguage('English');
  press('Sem nome');
  expect(figures()).toEqual(['16 A', '2.5 mm²']);
  expect(screen.getByText(/^Typical values only/)).toBeTruthy();
  choose('380 V');
  expect(screen.getByText(/^No reliable figure for/)).toBeTruthy();

  press('Edit');
  save();
  expect(chosen('380 V')).toBe(true);

  press('Back');
  press('New room');
  type('Room area (m²)', '16.9');
  save();
  expect(chosen('220 V')).toBe(true);
});

test('shows no electrical guidance when no size is recommended', () => {
  renderApp();
  type('Área do ambiente (m²)', '80');
  type(/pessoas/, '10');
  type(/aparelhos/, '5');
  choose('Sim');
  save();
  expect(screen.queryByRole('heading', { name: 'Instalação elétrica' })).toBeNull();
  expect(screen.queryByRole('group', { name: 'Tensão' })).toBeNull();
});

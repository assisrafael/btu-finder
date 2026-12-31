import { act, fireEvent, render, screen, within } from '@testing-library/preact';
import { expect, test } from 'vitest';
import { App } from './app.tsx';
import { LanguageProvider } from './i18n.tsx';
import { LOCATION_KEY, ROOMS_KEY } from './rooms.storage.ts';
import { chooseLanguage } from './test-language.ts';

const renderApp = () =>
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
const type = (label: string | RegExp, value: string) =>
  fireEvent.input(screen.getByLabelText(label), { target: { value } });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const button = (name: string | RegExp) => screen.queryByRole('button', { name });
const stored = () => JSON.parse(localStorage.getItem(ROOMS_KEY)!);
const title = () => screen.getByRole('heading', { level: 1 }).textContent;
const text = (selector: string) =>
  [...document.querySelectorAll(selector)].map((node) =>
    node.textContent!.replaceAll('\u00a0', ' '),
  );
/** Number of rooms and total capacity. */
const summary = () => text('.summary dd');
/** Use of each kind, then cost of each kind. */
const monthly = () => text('.cost-table td');
const names = () => text('.room-name');
const menu = (name: string) => press(`Opções: ${name}`);

// Example Q1 of docs/CALCULATIONS.md: 12,000 BTU/h.
function saveQ1(name: string) {
  press('Novo ambiente');
  type('Área do ambiente (m²)', '16,9');
  type(/aparelhos/, '2');
  type('Nome do ambiente', name);
  press('Salvar');
  press('Voltar');
}

/** The location on screen is the heading's button. */
const openDrawer = () =>
  fireEvent.click(within(screen.getByRole('heading', { level: 1 })).getByRole('button'));
const drawer = () => text('.location-text');
/** A location in the list, whose name is followed by its figures. */
const listed = (location: string) =>
  within(screen.getByRole('dialog')).getByRole('button', { name: new RegExp(`^${location}`) });
const choose = (location: string) => {
  openDrawer();
  fireEvent.click(listed(location));
};
function addLocation(name: string) {
  openDrawer();
  press('Adicionar imóvel');
  type('Nome do imóvel', name);
  press('Adicionar');
}

const quick = { level: 'quick', area: '16,9', people: '2', devices: '2', strongSun: false };
const savedRoom = (name: string, jobId?: string, room = quick) => ({
  id: name,
  name,
  language: 'pt-BR',
  room,
  ...(jobId === undefined ? {} : { jobId }),
});
const save = (rooms: unknown[], jobs?: unknown) =>
  localStorage.setItem(ROOMS_KEY, JSON.stringify({ version: 1, jobs, rooms }));

test('a fresh install shows the first location, with no rooms, total or report', () => {
  renderApp();
  expect(title()).toBe('Minha casa');
  expect(screen.getByText('Este imóvel não tem ambientes.')).toBeTruthy();
  expect(summary()).toEqual([]);
  expect(button('Compartilhar relatório')).toBeNull();
  expect(button('Ambientes')).toBeNull();
  expect(button('Voltar')).toBeNull();

  chooseLanguage('English');
  expect(title()).toBe('My home');
  expect(button('Share report')).toBeNull();
});

test('shows jobs saved before as locations, with the other rooms in the first one', () => {
  save(
    [savedRoom('Sala', 'a'), savedRoom('Solto'), savedRoom('Loja 1', 'b')],
    [
      { id: 'a', name: 'Ana' },
      { id: 'b', name: 'Bia' },
    ],
  );
  renderApp();
  expect(title()).toBe('Minha casa');
  expect(names()).toEqual(['Solto']);
  openDrawer();
  expect(drawer()).toEqual([
    'Minha casa1 ambiente · 12.000 BTU/h',
    'Ana1 ambiente · 12.000 BTU/h',
    'Bia1 ambiente · 12.000 BTU/h',
  ]);
  expect(listed('Minha casa').getAttribute('aria-current')).toBe('true');
  fireEvent.click(listed('Ana'));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(title()).toBe('Ana');
  expect(names()).toEqual(['Sala']);
});

test('switches location, showing only its rooms and totals, and reopens on it', () => {
  const first = renderApp();
  for (const name of ['A', 'B', 'C']) saveQ1(name);
  expect(summary()).toEqual(['3', '36.000 BTU/h']);
  // Three times example C1: 58 and 102 kWh, R$ 58,21 and R$ 102,31.
  expect(monthly()).toEqual(['174', '306', 'R$ 174,63', 'R$ 306,93']);
  expect(text('.card-size')).toEqual(Array(3).fill('12.000 BTU/h'));

  addLocation('Loja');
  expect(title()).toBe('Loja');
  expect(names()).toEqual([]);
  expect(summary()).toEqual([]);
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Loja' }));
  saveQ1('D');
  expect(names()).toEqual(['D']);
  expect(summary()).toEqual(['1', '12.000 BTU/h']);

  first.unmount();
  const second = renderApp();
  expect(title()).toBe('Loja');
  expect(names()).toEqual(['D']);
  choose('Minha casa');
  expect(names()).toEqual(['A', 'B', 'C']);
  second.unmount();
  renderApp();
  expect(title()).toBe('Minha casa');
});

test('asks for the name of a new location', () => {
  renderApp();
  openDrawer();
  press('Adicionar imóvel');
  expect(document.activeElement).toBe(screen.getByLabelText('Nome do imóvel'));
  type('Nome do imóvel', '  ');
  press('Adicionar');
  expect(screen.getByText('Dê um nome ao imóvel.')).toBeTruthy();
  press('Fechar');
  expect(title()).toBe('Minha casa');
  expect(localStorage.getItem(ROOMS_KEY)).toBeNull();
});

test('moves a room to another location, where alone it then appears', () => {
  renderApp();
  saveQ1('Quarto');
  menu('Quarto');
  press('Mover para outro imóvel');
  expect(screen.getByText('Ainda não há outro imóvel.')).toBeTruthy();
  press('Fechar');

  addLocation('Loja');
  choose('Minha casa');
  menu('Quarto');
  press('Mover para outro imóvel');
  press('Loja');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(title()).toBe('Minha casa');
  expect(names()).toEqual([]);
  expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  choose('Loja');
  expect(names()).toEqual(['Quarto']);
});

test('renames a room and deletes it, with undo', () => {
  renderApp();
  saveQ1('Quarto');
  menu('Quarto');
  press('Renomear');
  type('Nome do ambiente', 'Sala');
  press('Salvar nome');
  expect(names()).toEqual(['Sala']);

  const before = stored();
  menu('Sala');
  press('Apagar');
  expect(names()).toEqual([]);
  press('Desfazer');
  expect(stored()).toEqual(before);
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Sala' }));
});

test('goes to the location of a room brought back from another one', () => {
  renderApp();
  saveQ1('Quarto');
  menu('Quarto');
  press('Apagar');
  addLocation('Loja');
  // Adding a location is a change, so the offer is gone.
  expect(button('Desfazer')).toBeNull();

  choose('Minha casa');
  saveQ1('Sala');
  menu('Sala');
  press('Apagar');
  choose('Loja');
  press('Desfazer');
  expect(title()).toBe('Minha casa');
  expect(names()).toEqual(['Sala']);
});

test('keeps the location of the last room in none when that room is deleted', () => {
  save([savedRoom('Solto'), savedRoom('Sala', 'a')], [{ id: 'a', name: 'Ana' }]);
  renderApp();
  menu('Solto');
  press('Apagar');
  expect(title()).toBe('Minha casa');
  expect(names()).toEqual([]);
});

test('leaves incomplete rooms out of the totals', () => {
  save([savedRoom('Antigo'), savedRoom('Vazio', undefined, { ...quick, area: '' })]);
  renderApp();
  expect(summary()).toEqual(['2', '12.000 BTU/h']);
  expect(screen.getByText(/fora dos totais.*: 1$/)).toBeTruthy();
  expect(screen.getByText('Respostas incompletas')).toBeTruthy();
});

test('says when a location cannot be read, keeping what it can', () => {
  save([savedRoom('Sala', 'a')], [{ id: 'a', name: 'Ana' }, 1]);
  renderApp();
  expect(screen.getByText(/Não foi possível ler todos os imóveis/)).toBeTruthy();
  expect(names()).toEqual(['Sala']);
});

test('switches location even when the device refuses to remember it', () => {
  renderApp();
  addLocation('Loja');
  localStorage.removeItem(LOCATION_KEY);
  choose('Minha casa');
  expect(title()).toBe('Minha casa');
});

test('returns from a new room with the back button of the device', () => {
  renderApp();
  const main = history.state;
  press('Novo ambiente');
  act(() => {
    history.replaceState(main, '');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  expect(title()).toBe('Minha casa');
});

test('draws an icon beside each action, without changing its name', () => {
  renderApp();
  const drawn = (name: string) =>
    screen.getByRole('button', { name }).querySelector('svg[aria-hidden="true"]') !== null;
  expect(drawn('Novo ambiente')).toBe(true);
  expect(drawn('Minha casa')).toBe(true);
  press('Novo ambiente');
  type('Área do ambiente (m²)', '16,9');
  type('Nome do ambiente', 'A');
  press('Salvar');
  expect(drawn('Editar')).toBe(true);
  expect(drawn('Compartilhar')).toBe(true);
  press('Voltar');
  expect(drawn('Compartilhar relatório')).toBe(true);
  menu('A');
  for (const name of ['Renomear', 'Mover para outro imóvel', 'Apagar']) {
    expect(drawn(name)).toBe(true);
  }
  press('Fechar');
  openDrawer();
  expect(drawn('Adicionar imóvel')).toBe(true);
});

/** The "⋯" menu of a location in the list, which is opened first. */
function manage(location: string) {
  openDrawer();
  press(`Opções: ${location}`);
}

test('renames a location in the list, on the main screen and in its report', () => {
  renderApp();
  saveQ1('Quarto');
  manage('Minha casa');
  press('Renomear');
  type('Nome do imóvel', ' ');
  press('Salvar nome');
  expect(screen.getByText('Dê um nome ao imóvel.')).toBeTruthy();
  type('Nome do imóvel', 'Praia');
  press('Salvar nome');

  expect(drawer()).toEqual(['Praia1 ambiente · 12.000 BTU/h']);
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Opções: Praia' }));
  press('Fechar');
  expect(title()).toBe('Praia');
  press('Compartilhar relatório');
  expect(title()).toBe('Praia');
  expect(document.querySelector('.report')!.textContent).toContain('Praia');
});

test('keeps the first location named in the language when its name is left as it was', () => {
  renderApp();
  manage('Minha casa');
  press('Renomear');
  press('Salvar nome');
  expect(localStorage.getItem(ROOMS_KEY)).toBeNull();
});

test('does not delete the only location', () => {
  renderApp();
  manage('Minha casa');
  expect(button('Apagar')).toBeNull();
  expect(screen.getByText(/único imóvel/)).toBeTruthy();
});

test('asks before deleting a location, then removes it and its rooms only', () => {
  save(
    [savedRoom('Sala', 'a'), savedRoom('Loja 1', 'b')],
    [
      { id: 'a', name: 'Ana' },
      { id: 'b', name: 'Bia' },
    ],
  );
  renderApp();
  const before = stored();
  manage('Ana');
  press('Apagar');
  expect(screen.getByText(/ambientes deste imóvel também são apagados/)).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancelar' }));
  press('Cancelar');
  expect(stored()).toEqual(before);
  expect(drawer()).toHaveLength(2);

  press('Opções: Ana');
  press('Apagar');
  press('Apagar');
  expect(stored().jobs).toEqual([{ id: 'b', name: 'Bia' }]);
  expect(stored().rooms).toEqual([savedRoom('Loja 1', 'b')]);
  expect(drawer()).toEqual(['Bia1 ambiente · 12.000 BTU/h']);
  expect(document.activeElement).toBe(listed('Bia'));
  press('Fechar');
  expect(title()).toBe('Bia');
  expect(names()).toEqual(['Loja 1']);
  expect(localStorage.getItem(LOCATION_KEY)).toBe('b');
});

test('stays on the location on screen when another is deleted, ending the offer to undo', () => {
  renderApp();
  addLocation('Loja');
  saveQ1('Quarto');
  menu('Quarto');
  press('Apagar');
  choose('Minha casa');
  expect(button('Desfazer')).toBeTruthy();
  manage('Loja');
  press('Apagar');
  press('Apagar');
  press('Fechar');
  expect(title()).toBe('Minha casa');
  expect(button('Desfazer')).toBeNull();
  expect(stored().rooms).toEqual([]);
});

const many = (count: number) =>
  ['São Paulo', 'Ana', 'Bia', 'Caio', 'Duda', 'Eva']
    .slice(0, count)
    .map((name) => ({ id: name, name }));

test('searches more than five locations, ignoring capitals and accents', () => {
  save([], many(6));
  renderApp();
  openDrawer();
  expect(document.activeElement).toBe(listed('São Paulo'));
  type('Buscar imóvel', 'sao');
  expect(drawer()).toEqual(['São Paulo0 ambientes · 0 BTU/h']);
  type('Buscar imóvel', ' ÁNA ');
  expect(drawer()).toEqual(['Ana0 ambientes · 0 BTU/h']);
  type('Buscar imóvel', 'xyz');
  expect(drawer()).toEqual([]);
  expect(screen.getByText('Nenhum imóvel com esse nome.')).toBeTruthy();
});

test('has no search field with five locations', () => {
  save([], many(5));
  renderApp();
  openDrawer();
  expect(screen.queryByLabelText('Buscar imóvel')).toBeNull();
});

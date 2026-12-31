import { fireEvent, render, screen, within } from '@testing-library/preact';
import { expect, test } from 'vitest';
import { App } from './app.tsx';
import { LanguageProvider } from './i18n.tsx';
import { ROOMS_KEY } from './rooms.storage.ts';
import { chooseLanguage } from './test-language.ts';

// "Save" on the questions, giving a name to a room that has none.
function save() {
  const name = screen.getByLabelText<HTMLInputElement>(/^(Nome do ambiente|Room name)$/);
  if (name.value === '') fireEvent.input(name, { target: { value: 'Sem nome' } });
  fireEvent.click(screen.getByRole('button', { name: /^(Salvar|Save)$/ }));
}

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
const group = (name: string | RegExp) => within(screen.getByRole('group', { name }));
const pick = (legend: string | RegExp, name: string | RegExp) =>
  fireEvent.click(group(legend).getByRole('radio', { name }));
const mark = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }));
const checked = (legend: string | RegExp) =>
  [...group(legend).queryAllByRole<HTMLInputElement>('radio')]
    .concat(group(legend).queryAllByRole<HTMLInputElement>('checkbox'))
    .filter((input) => input.checked)
    .map((input) => input.parentElement!.textContent);
const choose = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));
const city = () => screen.getByLabelText<HTMLSelectElement>(/Cidade|city/).value;
const chooseCity = (name: string) =>
  fireEvent.change(screen.getByLabelText(/Cidade|city/), { target: { value: name } });
const page = () => document.querySelector('main')!.textContent!.replaceAll('\u00a0', ' ');
const WALLS = /outras paredes externas\?|other outside walls face/;

// Example F2 of docs/THERMAL_LOAD.md, answered from a saved room up: 23,642 BTU/h, so 24,000.
function saveF2() {
  press('Novo ambiente');
  type('Área do ambiente (m²)', '20');
  type(/pessoas/, '3');
  type(/aparelhos/, '3');
  choose('Sim');
  type('Nome do ambiente', 'Escritório');
  press('Salvar');
  press('Deixar mais preciso');

  type(/Área da janela/, '1,8');
  pick('Proteção contra o sol', /Interna/);
  press('Adicionar janela');
  const second = within(screen.getByRole('group', { name: 'Janela 2' }));
  fireEvent.input(second.getByLabelText(/Área da janela/), { target: { value: '1,8' } });
  fireEvent.click(second.getByRole('radio', { name: /Interna/ }));
  type(/outras paredes externas \(m\)/, '9');
  type(/sem ar-condicionado/, '9');
  pick('Construção das paredes externas', /Pesada/);
  pick('O que há acima do ambiente?', /Laje exposta/);
  pick('O que há abaixo do ambiente?', 'O solo');
  pick('Uso do ambiente', 'Escritório');
  pick('Clima local', 'Muito quente');
  save();
  press('Deixar mais preciso');
}

function finishF2() {
  mark('Noroeste');
  pick('Cor das paredes externas', 'Escura');
  save();
}

test('refining shows the earlier answers and matches a worked example of the rules', () => {
  renderApp();
  saveF2();

  expect(checked('Nível de detalhe')).toEqual(['Completo']);
  expect(value('Área do ambiente (m²)')).toBe('20');
  expect(value(/outras paredes externas \(m\)/)).toBe('9');
  expect(checked('O que há acima do ambiente?')).toEqual(['Laje exposta, sem isolamento']);
  // Climate and wall construction give the city and the material, and are not asked again.
  expect(city()).toBe('Teresina');
  expect(checked(/De que são feitas/)).toEqual(['Bloco cerâmico de 14 cm']);
  expect(checked(WALLS)).toEqual(['Oeste']);
  expect(screen.queryByRole('group', { name: 'Clima local' })).toBeNull();
  expect(screen.queryByRole('group', { name: 'Construção das paredes externas' })).toBeNull();
  // Nothing is under tiles when the slab is exposed.
  expect(screen.queryByRole('group', { name: /embaixo das telhas/ })).toBeNull();

  finishF2();
  expect(page()).toContain('24.000 BTU/h');
  expect(page()).toContain('Necessidade calculada: 23.642 BTU/h');
  expect(page()).toContain('Renovação de ar1.631 BTU/h');
  screen.getByRole('heading', { name: /Custo|Consumo/ });
  screen.getByRole('group', { name: /Tensão/ });
  expect(screen.queryByRole('button', { name: 'Deixar mais preciso' })).toBeNull();

  press('Compartilhar');
  for (const row of [
    'Nível de detalheCompleto',
    'Cidade mais próximaTeresina',
    'Oeste, Noroeste',
    'Bloco cerâmico de 14 cm',
    'Cor das paredes externasEscura',
    'Cerâmica ou cinza',
  ]) {
    expect(page()).toContain(row);
  }
  expect(page()).not.toContain('Clima local');
});

test('keeps every answer on reopening and on going to a simpler level, in both languages', () => {
  const first = renderApp();
  saveF2();
  finishF2();
  first.unmount();

  renderApp();
  expect(page()).toContain('20 m² · Completo24.000 BTU/h');
  chooseLanguage('English');
  press('Escritório');
  press('Edit');
  choose('Quick');
  choose('Detailed');
  expect(checked('Local climate')).toEqual(['Very hot']);
  choose('Full');
  expect(city()).toBe('Teresina');
  expect(checked(WALLS)).toEqual(['West', 'Northwest']);
  expect(checked('Outside wall colour')).toEqual(['Dark']);
  save();
  expect(page()).toContain('Calculated need: 23,642 BTU/h');
});

test('keeps the answers only the full level asks', () => {
  const first = renderApp();
  press('Novo ambiente');
  type('Área do ambiente (m²)', '12');
  type('Nome do ambiente', 'Quarto');
  press('Salvar');
  press('Deixar mais preciso');
  save();
  press('Deixar mais preciso');
  chooseCity('Curitiba');
  pick(/De que são feitas/, /Tijolo/);
  pick(/embaixo das telhas/, 'Forro de gesso');
  pick(/Cor do telhado/, 'Clara');
  pick(/aberto com frequência/, 'Sim');
  save();
  first.unmount();

  renderApp();
  press('Quarto');
  press('Editar');
  expect(city()).toBe('Curitiba');
  expect(checked(/De que são feitas/)).toEqual(['Tijolo maciço de 10 cm']);
  expect(checked(/embaixo das telhas/)).toEqual(['Forro de gesso']);
  expect(checked(/Cor do telhado/)).toEqual(['Clara']);
  expect(checked(/aberto com frequência/)).toEqual(['Sim']);
});

test('asks for one to three wall directions', () => {
  renderApp();
  press('Novo ambiente');
  type('Área do ambiente (m²)', '12');
  choose('Completo');
  mark('Sudeste');
  save();
  expect(screen.getByText('Marque de 1 a 3 direções.')).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Norte' }));
});

test('opens a room saved before the full level unchanged', () => {
  const room = {
    level: 'detailed',
    area: '16,9',
    people: '2',
    devices: '2',
    strongSun: false,
    climate: 'mild',
  };
  const text = JSON.stringify({
    version: 1,
    rooms: [{ id: 'a', name: 'Sala', language: 'pt-BR', room }],
  });
  localStorage.setItem(ROOMS_KEY, text);
  renderApp();
  press('Sala');
  press('Editar');
  expect(checked('Nível de detalhe')).toEqual(['Detalhado']);
  expect(checked('Clima local')).toEqual([expect.stringContaining('Ameno')]);
  expect(localStorage.getItem(ROOMS_KEY)).toBe(text);
});

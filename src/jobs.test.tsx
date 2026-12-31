import { act, fireEvent, render, screen } from '@testing-library/preact';
import { expect, test } from 'vitest';
import { App } from './app.tsx';
import { LanguageProvider } from './i18n.tsx';
import { ROOMS_KEY } from './rooms.storage.ts';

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
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const stored = () => JSON.parse(localStorage.getItem(ROOMS_KEY)!);
const text = (selector: string) =>
  [...document.querySelectorAll(selector)].map((node) =>
    node.textContent!.replaceAll('\u00a0', ' '),
  );
/** Number of rooms and total capacity. */
const summary = () => text('.summary dd');
/** Use of each kind, then cost of each kind. */
const monthly = () => text('.cost-table td');

function createJob(name = 'Casa') {
  press('Obras');
  newJob(name);
}

function newJob(name: string) {
  press('Nova obra');
  type('Nome da obra', name);
  press('Criar obra');
}

// Example Q1 of docs/CALCULATIONS.md (12,000 BTU/h), from a job or from the list.
function saveQ1(name: string, button: string) {
  press(button);
  type('Área do ambiente (m²)', '16,9');
  type(/aparelhos/, '2');
  type('Nome do ambiente', name);
  press('Salvar');
}

const addRoomToJob = (name: string) => {
  press('Adicionar ambiente');
  saveQ1(name, 'Novo ambiente');
  press('Voltar');
};

test('totals three rooms, follows a change and persists after reopening', () => {
  const first = renderApp();
  createJob();
  for (const name of ['A', 'B', 'C']) addRoomToJob(name);
  expect(summary()).toEqual(['3', '36.000 BTU/h']);
  // Three times example C1: 58 and 102 kWh, R$ 58,21 and R$ 102,31.
  expect(monthly()).toEqual(['174', '306', 'R$ 174,63', 'R$ 306,93']);
  expect(text('.job-room-size')).toEqual(Array(3).fill('12.000 BTU/h'));

  press('A');
  press('Editar');
  type('Área do ambiente (m²)', '30');
  save();
  press('Voltar');
  expect(summary()).toEqual(['3', '46.000 BTU/h']);

  first.unmount();
  renderApp();
  press('Obras');
  press('Casa');
  expect(summary()).toEqual(['3', '46.000 BTU/h']);
});

const addSaved = (name: string) => {
  press('Adicionar ambiente');
  press(`Adicionar ${name}`);
};
const menu = (name: string) => press(`Opções: ${name}`);
const names = () => text('.room-name');

function jobWithSavedRoom() {
  saveQ1('Quarto', 'Novo ambiente');
  press('Voltar');
  createJob();
  addSaved('Quarto');
}

test('adds a saved room to one job only, and takes it out from its menu', () => {
  renderApp();
  jobWithSavedRoom();
  expect(summary()).toEqual(['1', '12.000 BTU/h']);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Adicionar ambiente' }));

  press('Voltar');
  newJob('Loja');
  press('Adicionar ambiente');
  expect(screen.getByText('Não há ambiente salvo fora de uma obra.')).toBeTruthy();
  press('Fechar');
  press('Voltar');
  press('Casa');

  menu('Quarto');
  press('Tirar da obra');
  expect(summary()).toEqual(['0', '0 BTU/h']);
  expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  expect(stored().rooms[0]).not.toHaveProperty('jobId');
});

test('renames a room and deletes it from the job, with undo', () => {
  renderApp();
  jobWithSavedRoom();
  menu('Quarto');
  press('Renomear');
  type('Nome do ambiente', 'Sala');
  press('Salvar nome');
  expect(names()).toEqual(['Sala']);

  const before = stored();
  menu('Sala');
  press('Apagar');
  expect(summary()).toEqual(['0', '0 BTU/h']);
  press('Desfazer');
  expect(stored()).toEqual(before);
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Sala' }));
});

test('renames the job from its screen and from the list', () => {
  renderApp();
  createJob();
  menu('Casa');
  press('Renomear obra');
  type('Nome da obra', 'Apartamento');
  press('Salvar nome');
  expect(screen.getByRole('heading', { level: 1, name: 'Apartamento' })).toBeTruthy();

  press('Voltar');
  menu('Apartamento');
  press('Renomear obra');
  type('Nome da obra', 'Loja');
  press('Salvar nome');
  expect(names()).toEqual(['Loja']);
});

test('asks for the name of a new job, and keeps what was typed if the sheet is closed', () => {
  renderApp();
  press('Obras');
  press('Nova obra');
  press('Criar obra');
  expect(screen.getByText('Dê um nome à obra.')).toBeTruthy();
  type('Nome da obra', 'Casa');
  press('Fechar');
  press('Nova obra');
  press('Criar obra');
  expect(screen.getByRole('heading', { level: 1, name: 'Casa' })).toBeTruthy();
});

test.each(['its screen', 'the list'])('deletes a job from %s and undoes it', (where) => {
  renderApp();
  jobWithSavedRoom();
  press('Voltar');
  newJob('Loja');
  press('Voltar');
  if (where === 'its screen') press('Casa');
  const before = stored();

  menu('Casa');
  press('Apagar obra');
  expect(names()).toEqual(['Loja']);
  expect(stored().rooms).toHaveLength(1);
  expect(stored().rooms[0]).not.toHaveProperty('jobId');
  expect(screen.getByRole('status').textContent).toContain('Obra apagada: Casa');
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Desfazer' }));

  press('Desfazer');
  expect(stored()).toEqual(before);
  expect(names()).toEqual(['Casa', 'Loja']);
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Casa' }));
  press('Casa');
  expect(summary()).toEqual(['1', '12.000 BTU/h']);
});

test('keeps rooms saved before jobs existed, and leaves incomplete ones out of totals', () => {
  const room = { level: 'quick', area: '16,9', people: '2', devices: '2', strongSun: false };
  const old = { id: 'a', name: 'Antigo', language: 'pt-BR', room };
  const empty = { ...old, id: 'b', name: 'Vazio', room: { ...room, area: '' } };
  localStorage.setItem(ROOMS_KEY, JSON.stringify({ version: 1, rooms: [old, empty] }));
  renderApp();
  expect(text('.room-name')).toEqual(['Antigo', 'Vazio']);
  createJob();
  addSaved('Antigo');
  addSaved('Vazio');
  expect(summary()).toEqual(['2', '12.000 BTU/h']);
  expect(screen.getByText(/fora dos totais.*: 1$/)).toBeTruthy();
  expect(stored().rooms.map((saved: { name: string }) => saved.name)).toEqual(['Antigo', 'Vazio']);
});

test('returns to the job with the back button of the device', () => {
  renderApp();
  createJob();
  const job = history.state;
  press('Adicionar ambiente');
  press('Novo ambiente');
  act(() => {
    history.replaceState(job, '');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  expect(screen.getByRole('heading', { name: 'Casa' })).toBeTruthy();
});

test('opens a job saved before this change with its rooms and totals', () => {
  const room = { level: 'quick', area: '16,9', people: '2', devices: '2', strongSun: false };
  const saved = { id: 'a', name: 'Antigo', language: 'pt-BR', jobId: 'j', room };
  const jobs = [{ id: 'j', name: 'Casa' }];
  localStorage.setItem(ROOMS_KEY, JSON.stringify({ version: 1, jobs, rooms: [saved] }));
  renderApp();
  press('Obras');
  press('Casa');
  expect(summary()).toEqual(['1', '12.000 BTU/h']);
  expect(names()).toEqual(['Antigo']);
});

test('draws an icon beside each action, without changing its name', () => {
  renderApp();
  const drawn = (name: string) =>
    screen.getByRole('button', { name }).querySelector('svg[aria-hidden="true"]') !== null;
  createJob();
  expect(drawn('Adicionar ambiente')).toBe(true);
  press('Adicionar ambiente');
  expect(drawn('Novo ambiente')).toBe(true);
  saveQ1('A', 'Novo ambiente');
  expect(drawn('Editar')).toBe(true);
  expect(drawn('Compartilhar')).toBe(true);
  press('Voltar');
  expect(drawn('Compartilhar ou imprimir')).toBe(true);
  menu('A');
  for (const name of ['Renomear', 'Tirar da obra', 'Apagar']) expect(drawn(name)).toBe(true);
  press('Tirar da obra');
  menu('Casa');
  expect(drawn('Renomear obra')).toBe(true);
  expect(drawn('Apagar obra')).toBe(true);
  press('Fechar');
  press('Voltar');
  expect(drawn('Nova obra')).toBe(true);
  press('Ambientes');
  expect(drawn('Novo ambiente')).toBe(true);
  menu('A');
  expect(drawn('Adicionar a uma obra')).toBe(true);
});

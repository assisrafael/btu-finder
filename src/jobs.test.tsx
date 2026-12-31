import { act, fireEvent, render, screen } from '@testing-library/preact';
import { expect, test } from 'vitest';
import { App } from './app.tsx';
import { LanguageProvider } from './i18n.tsx';
import { ROOMS_KEY } from './rooms.storage.ts';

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
  type('Nome da obra', name);
  press('Criar obra');
}

// Example Q1 of docs/CALCULATIONS.md (12,000 BTU/h), from a job or from the list.
function saveQ1(name: string, button: string) {
  press(button);
  type('Área do ambiente (m²)', '16,9');
  type(/aparelhos/, '2');
  press('Calcular');
  type('Nome do ambiente', name);
  press('Salvar');
}

const addRoomToJob = (name: string) => {
  saveQ1(name, 'Novo ambiente nesta obra');
  press('Voltar');
  press('Voltar à obra');
};

test('totals three rooms, follows a change and persists after reopening', () => {
  const first = renderApp();
  createJob();
  for (const name of ['A', 'B', 'C']) addRoomToJob(name);
  expect(summary()).toEqual(['3', '36.000 BTU/h']);
  // Three times example C1: 58 and 102 kWh, R$ 58,21 and R$ 102,31.
  expect(monthly()).toEqual(['174', '306', 'R$ 174,63', 'R$ 306,93']);
  expect(text('.job-room-size')).toEqual(Array(3).fill('12.000 BTU/h'));

  press('Abrir A');
  type('Área do ambiente (m²)', '30');
  press('Voltar à obra');
  expect(summary()).toEqual(['3', '46.000 BTU/h']);

  first.unmount();
  renderApp();
  press('Obras');
  press('Abrir Casa');
  expect(summary()).toEqual(['3', '46.000 BTU/h']);
});

test('adds a saved room to one job only, takes it out, renames and deletes the job', () => {
  renderApp();
  saveQ1('Quarto', 'Novo ambiente');
  press('Voltar');
  press('Meus ambientes');
  createJob();
  press('Adicionar ambiente salvo');
  press('Adicionar Quarto');
  press('Concluir');
  expect(summary()).toEqual(['1', '12.000 BTU/h']);

  press('Obras');
  type('Nome da obra', 'Loja');
  press('Criar obra');
  press('Adicionar ambiente salvo');
  expect(screen.getByText('Não há ambiente salvo fora de uma obra.')).toBeTruthy();
  press('Concluir');
  press('Obras');
  press('Abrir Casa');

  press('Tirar da obra: Quarto');
  expect(summary()).toEqual(['0', '0 BTU/h']);
  press('Adicionar ambiente salvo');
  press('Adicionar Quarto');
  press('Concluir');

  press('Renomear obra');
  type('Nome da obra', 'Apartamento');
  press('Salvar nome');
  expect(screen.getByRole('heading', { name: 'Apartamento' })).toBeTruthy();

  press('Apagar obra');
  press('Apagar obra');
  expect(screen.queryByRole('heading', { name: 'Apartamento' })).toBeNull();
  expect(stored().jobs.map((job: { name: string }) => job.name)).toEqual(['Loja']);
  expect(stored().rooms).toHaveLength(1);
  expect(stored().rooms[0]).not.toHaveProperty('jobId');
});

test('keeps rooms saved before jobs existed, and leaves incomplete ones out of totals', () => {
  const room = { level: 'quick', area: '16,9', people: '2', devices: '2', strongSun: false };
  const old = { id: 'a', name: 'Antigo', language: 'pt-BR', room };
  const empty = { ...old, id: 'b', name: 'Vazio', room: { ...room, area: '' } };
  localStorage.setItem(ROOMS_KEY, JSON.stringify({ version: 1, rooms: [old, empty] }));
  renderApp();
  expect(text('.room-name')).toEqual(['Antigo', 'Vazio']);
  createJob();
  press('Adicionar ambiente salvo');
  press('Adicionar Antigo');
  press('Adicionar Vazio');
  expect(summary()).toEqual(['2', '12.000 BTU/h']);
  expect(screen.getByText(/fora dos totais.*: 1$/)).toBeTruthy();
  expect(stored().rooms.map((saved: { name: string }) => saved.name)).toEqual(['Antigo', 'Vazio']);
});

test('returns to the job with the back button of the device', () => {
  renderApp();
  createJob();
  const job = history.state;
  press('Novo ambiente nesta obra');
  act(() => {
    history.replaceState(job, '');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  expect(screen.getByRole('heading', { name: 'Casa' })).toBeTruthy();
});

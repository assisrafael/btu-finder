import { act, fireEvent, render, screen } from '@testing-library/preact';
import { expect, test, vi } from 'vitest';
import { App } from './app.tsx';
import { LANGUAGE_KEY, LanguageProvider } from './i18n.tsx';
import { ROOMS_KEY } from './rooms.storage.ts';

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
const title = () => screen.getByRole('heading', { level: 1 }).textContent;
const estimate = () => document.querySelector('.estimate')!.textContent;
const stored = () => JSON.parse(localStorage.getItem(ROOMS_KEY)!);
const asked = () => screen.queryByRole('dialog', { name: 'Descartar o que não foi salvo?' });

// The device's own back button: wait for the browser to restore the entry before.
const deviceBack = () =>
  act(async () => {
    const popped = new Promise((done) => window.addEventListener('popstate', done, { once: true }));
    history.back();
    await popped;
  });
const arrowBack = () => press('Voltar');

function newRoom() {
  renderApp();
  press('Novo ambiente');
}

// Example Q1 of docs/CALCULATIONS.md: 12,000 BTU/h.
function saveQ1() {
  newRoom();
  type('Nome do ambiente', 'Sala');
  type('Área do ambiente (m²)', '16,9');
  type(/aparelhos/, '2');
  press('Salvar');
}

test('shows the size as answers change, and what is needed while some are missing', () => {
  newRoom();
  expect(estimate()).toBe('Para ver o tamanho, preencha ou corrija: área do ambiente');
  type('Área do ambiente (m²)', '16,9');
  expect(estimate()).toContain('Tamanho estimado: 12.000 BTU/h');
  expect(estimate()).toContain('é uma estimativa');
  type('Área do ambiente (m²)', '30');
  expect(estimate()).toContain('22.000 BTU/h');
  type(/pessoas/, '');
  expect(estimate()).toBe('Para ver o tamanho, preencha ou corrija: número de pessoas');
  type(/pessoas/, '10');
  type(/aparelhos/, '5');
  type('Área do ambiente (m²)', '80');
  fireEvent.click(screen.getByRole('radio', { name: 'Sim' }));
  expect(estimate()).toContain('Acima do maior tamanho');
  expect(estimate()).toContain('é uma estimativa');
  expect(screen.queryByRole('button', { name: 'Ver o tamanho' })).toBeNull();
});

test('shows what is needed in English', () => {
  localStorage.setItem(LANGUAGE_KEY, 'en');
  renderApp();
  press('New room');
  expect(estimate()).toBe('To see the size, fill in or correct: room area');
});

describeBack('the arrow', arrowBack);
describeBack("the device's back button", deviceBack);

function describeBack(way: string, back: () => unknown) {
  test(`asks before unsaved typing is left by ${way}`, async () => {
    saveQ1();
    press('Editar');
    type('Nome do ambiente', 'Quarto');
    type('Área do ambiente (m²)', '30');
    await back();
    expect(asked()).toBeTruthy();
    press('Continuar editando');
    expect(asked()).toBeNull();
    expect(value('Nome do ambiente')).toBe('Quarto');
    expect(value('Área do ambiente (m²)')).toBe('30');

    await back();
    press('Descartar');
    await vi.waitFor(() => expect(history.state?.view).toBe('result'));
    expect(title()).toBe('Sala');
    expect(stored().rooms[0].room.area).toBe('16,9');
    await back();
    expect(title()).toBe('Minha casa');
  });

  test(`asks nothing when an untouched form is left by ${way}`, async () => {
    saveQ1();
    press('Editar');
    await back();
    expect(asked()).toBeNull();
    press('Deixar mais preciso');
    await back();
    expect(asked()).toBeNull();
    expect(stored().rooms[0].room.level).toBe('quick');
    await back();
    expect(title()).toBe('Minha casa');
  });
}

test('saves a new name and answers from "Edit", and returns to the details', async () => {
  saveQ1();
  press('Editar');
  type('Nome do ambiente', ' Quarto ');
  type('Área do ambiente (m²)', '30');
  expect(stored().rooms[0].name).toBe('Sala');
  press('Salvar');
  expect(title()).toBe('Quarto');
  expect(stored().rooms).toHaveLength(1);
  expect(stored().rooms[0].room.area).toBe('30');
  await vi.waitFor(() => expect(history.state?.view).toBe('result'));
  await deviceBack();
  expect(title()).toBe('Minha casa');
});

test('leaves a new room in one step back, or keeps none when it is discarded', async () => {
  saveQ1();
  await deviceBack();
  expect(title()).toBe('Minha casa');

  press('Novo ambiente');
  type('Nome do ambiente', 'Outro');
  arrowBack();
  press('Descartar');
  expect(title()).toBe('Minha casa');
  expect(stored().rooms).toHaveLength(1);
});

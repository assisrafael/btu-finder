import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/preact';
import { describe, expect, test, vi } from 'vitest';
import { App } from './app.tsx';
import { LANGUAGE_KEY, LanguageProvider } from './i18n.tsx';
import { ROOMS_KEY } from './rooms.storage.ts';
import { chooseLanguage } from './test-language.ts';

// "Save" on the questions, giving a name to a room that has none.
function save() {
  const name = screen.getByLabelText<HTMLInputElement>(/^(Nome do ambiente|Room name)$/);
  if (name.value === '') fireEvent.input(name, { target: { value: 'Sem nome' } });
  fireEvent.click(screen.getByRole('button', { name: /^(Salvar|Save)$/ }));
}

// The app opens on a location: go on to the questions.
const renderApp = () => {
  const view = render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: /^(Novo ambiente|New room)$/ }));
  return view;
};

const title = () => screen.getByRole('heading', { level: 1 }).textContent;
const button = (name: string) => screen.queryByRole('button', { name });

test('opens on the location, with no tabs and no arrow', () => {
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
  expect(title()).toBe('Minha casa');
  expect(button('Voltar')).toBeNull();
  expect(screen.queryByRole('navigation')).toBeNull();
});

test('names a new room, with an arrow and no gear', () => {
  renderApp();
  expect(title()).toBe('Novo ambiente');
  expect(button('Ajustes')).toBeNull();
  press('Voltar');
  expect(title()).toBe('Minha casa');
});

const type = (label: string | RegExp, value: string) =>
  fireEvent.input(screen.getByLabelText(label), { target: { value } });
const value = (label: string | RegExp) => screen.getByLabelText<HTMLInputElement>(label).value;
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
// The result's first heading is the answer; the sections follow it.
const answer = () => screen.getAllByRole('heading', { level: 2 })[0]!;
const card = () => answer().parentElement!.textContent;
// The header of the "why" section, which holds the calculated need.
const need = () =>
  document.querySelector('.disclosure-answer')!.textContent!.replaceAll('\u00a0', ' ');

// Example Q1 of docs/CALCULATIONS.md: 11,940 BTU/h, so 12,000.
function describeQ1() {
  type('Área do ambiente (m²)', '16,9');
  type(/aparelhos/, '2');
}

test('answers a worked example with the size to buy and the need', () => {
  renderApp();
  describeQ1();
  type('Nome do ambiente', 'Sala');
  save();

  expect(answer().textContent).toBe('Compre este tamanho');
  expect(document.activeElement).toBe(answer());
  expect(card()).toContain('12.000 BTU/h');
  expect(need()).toBe('Necessidade calculada: 11.940 BTU/h');
  expect(card()).toContain('é uma estimativa');

  press('Voltar');
  chooseLanguage('English');
  press('Sala');
  expect(card()).toContain('Buy this size12,000 BTU/h');
  expect(need()).toBe('Calculated need: 11,940 BTU/h');
  expect(card()).toContain('is an estimate');
});

test('counts strong sun', () => {
  renderApp();
  type('Área do ambiente (m²)', '20');
  type(/pessoas/, '3');
  type(/aparelhos/, '2');
  fireEvent.click(screen.getByRole('radio', { name: 'Sim' }));
  save();
  expect(card()).toContain('22.000 BTU/h');
  expect(need()).toContain('18.400 BTU/h');
});

test('explains empty and invalid fields next to them, in both languages', () => {
  renderApp();
  type(/pessoas/, '1,5');
  type(/aparelhos/, '');
  save();

  const explanation = (label: RegExp) =>
    document.getElementById(screen.getByLabelText(label).getAttribute('aria-describedby') ?? '')
      ?.textContent;
  expect(explanation(/Área/)).toBe('Informe a área do ambiente.');
  expect(explanation(/pessoas/)).toBe('Use um número inteiro de 1 a 30.');
  expect(explanation(/aparelhos/)).toBe('Informe o número de aparelhos (pode ser 0).');
  expect(document.activeElement).toBe(screen.getByLabelText(/Área/));
  expect(screen.queryByRole('heading', { level: 2 })).toBeNull();

  type(/Área/, '16,95');
  expect(explanation(/Área/)).toBe('Use um número de 2 a 200, com no máximo uma casa decimal.');

  cleanup();
  localStorage.setItem(LANGUAGE_KEY, 'en');
  renderApp();
  type(/area/, '16.95');
  save();
  expect(explanation(/area/)).toBe('Use a number from 2 to 200, with at most one decimal.');
  type(/area/, '16.9');
  expect(screen.getByLabelText(/area/).getAttribute('aria-invalid')).toBeNull();
});

test('explains a need above the largest size instead of recommending one', () => {
  renderApp();
  type('Área do ambiente (m²)', '80');
  type(/pessoas/, '10');
  type(/aparelhos/, '5');
  fireEvent.click(screen.getByRole('radio', { name: 'Sim' }));
  save();

  expect(answer().textContent).toBe('Acima do maior tamanho');
  expect(card()).toContain('72.400 BTU/h');
  expect(card()).toContain('profissional qualificado');
  expect(card()).not.toContain('Compre');
});

test('a new room starts from the defaults', () => {
  renderApp();
  describeQ1();
  press('Voltar');
  press('Descartar');
  press('Novo ambiente');
  expect(value('Área do ambiente (m²)')).toBe('');
  expect(value(/pessoas/)).toBe('2');
  expect(value(/aparelhos/)).toBe('1');
});

test.each([
  ['en-US', 'en', 'My home'],
  ['pt-BR', 'pt-BR', 'Minha casa'],
  ['pt-PT', 'pt-BR', 'Minha casa'],
  ['es-ES', 'pt-BR', 'Minha casa'],
])('with no earlier choice, a phone set to %s opens in %s', (phone, language, heading) => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(phone);
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
  expect(title()).toBe(heading);
  expect(document.documentElement.lang).toBe(language);
  // Following the phone is not a choice: nothing is saved.
  expect(localStorage.getItem(LANGUAGE_KEY)).toBeNull();
});

test('a language already chosen is kept, whatever the phone is set to', () => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-US');
  localStorage.setItem(LANGUAGE_KEY, 'pt-BR');
  renderApp();
  expect(title()).toBe('Novo ambiente');
});

test('the gear on the main screen opens Settings, which alone has the choice', () => {
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
  expect(screen.queryByRole('radio')).toBeNull();
  press('Ajustes');
  expect(title()).toBe('Ajustes');
  expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  expect(button('Ajustes')).toBeNull();
  expect(screen.getAllByRole('radio')).toHaveLength(2);
  press('Voltar');
  expect(title()).toBe('Minha casa');
  press('Novo ambiente');
  expect(screen.queryByRole('radio', { name: 'English' })).toBeNull();
});

test('switching to English changes all text at once and stays after reopening', () => {
  const first = renderApp();
  press('Voltar');
  press('Ajustes');
  fireEvent.click(screen.getByRole('radio', { name: 'English' }));

  expect(document.documentElement.lang).toBe('en');
  expect(title()).toBe('Settings');
  screen.getByRole('group', { name: 'Language' });
  press('Back');
  expect(title()).toBe('My home');
  press('New room');
  screen.getByLabelText('Room area (m²)');
  for (const name of ['Save', 'Back']) screen.getByRole('button', { name });
  screen.getByRole('group', {
    name: 'Does strong sun reach the room, typically in the afternoon?',
  });
  for (const name of ['No', 'Yes']) screen.getByRole('radio', { name });

  first.unmount();
  renderApp();
  expect(screen.getByLabelText('Room area (m²)')).toBeTruthy();
});

test('works, without remembering, when the device refuses storage', () => {
  const refuse = () => {
    throw new Error('refused');
  };
  // Replaced whole: a spy on a method of happy-dom's storage outlives its restoring.
  const storage = { getItem: vi.fn(refuse), setItem: vi.fn(refuse) };
  vi.stubGlobal('localStorage', storage);
  renderApp();
  press('Voltar');
  chooseLanguage('English');
  press('New room');
  expect(screen.getByLabelText('Room area (m²)')).toBeTruthy();
  expect(storage.getItem).toHaveBeenCalledWith(LANGUAGE_KEY);
  vi.unstubAllGlobals();
});

// The "why" card's rows, as [label, BTU/h].
const rows = () =>
  [...document.querySelectorAll('.factor')].map((row) => [
    row.firstElementChild!.textContent,
    Number(row.lastElementChild!.textContent!.replace(/\D/g, '')),
  ]);
const sum = () => rows().reduce((total, row) => total + (row[1] as number), 0);
const choose = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));

test('explains a quick result, one row per factor adding up to the need', () => {
  renderApp();
  describeQ1();
  save();

  expect(screen.getByRole('heading', { name: 'Por que este número' })).toBeTruthy();
  expect(rows()).toEqual([
    ['Área do ambiente', 10140],
    ['Sol forte', 0],
    ['Pessoas', 600],
    ['Aparelhos eletrônicos', 1200],
  ]);
  expect(sum()).toBe(11940);
  const bars = document.querySelectorAll<HTMLElement>('.bar div');
  expect(parseFloat(bars[0]!.style.width)).toBeCloseTo((10140 / 11940) * 100);
  expect(bars[1]!.style.width).toBe('0%');
});

test('refines a quick result, keeping the answers and using the detailed defaults', () => {
  renderApp();
  // Example D1 of docs/CALCULATIONS.md: 8,610 BTU/h, so 9,000.
  type('Área do ambiente (m²)', '12');
  save();
  press('Deixar mais preciso');

  expect(value('Área do ambiente (m²)')).toBe('12');
  expect(value(/pessoas/)).toBe('2');
  expect(value(/aparelhos/)).toBe('1');
  expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Detalhado' }));
  expect(value(/outras paredes/)).toBe('3,5');
  expect(value(/sem ar-condicionado/)).toBe('7');
  expect(value(/lâmpadas/)).toBe('142,8');
  expect(value(/equipamentos/)).toBe('135');
  expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Sudeste' }).checked).toBe(true);

  save();
  expect(card()).toContain('9.000 BTU/h');
  expect(need()).toContain('8.610 BTU/h');
  expect(rows().map((row) => row[1])).toEqual([1190, 298, 631, 975, 2381, 619, 785, 487, 461, 783]);
  expect(sum()).toBe(8610);
  // The full level is still to be offered.
  screen.getByRole('button', { name: 'Deixar mais preciso' });
});

test('matches a worked example with every detailed answer, and keeps it across levels', () => {
  renderApp();
  // Example D5 of docs/CALCULATIONS.md: 13,238 BTU/h, so 18,000.
  choose('Detalhado');
  type('Área do ambiente (m²)', '25');
  type(/pessoas/, '4');
  type(/aparelhos/, '3');
  choose('Sim');
  type(/Área da janela/, '3');
  choose(/^Externa/);
  press('Adicionar janela');
  const second = () => within(screen.getByRole('group', { name: 'Janela 2' }));
  fireEvent.input(second().getByLabelText(/Área da janela/), { target: { value: '2' } });
  fireEvent.click(second().getByRole('radio', { name: 'Norte' }));
  type(/voltadas para o sul/, '5');
  type(/outras paredes/, '5');
  type(/sem ar-condicionado/, '5');
  fireEvent.click(screen.getAllByRole('radio', { name: 'Outro andar' })[0]!);
  choose('Muito quente');
  save();

  const expected = () => {
    expect(card()).toContain('18.000 BTU/h');
    expect(need()).toContain('13.238 BTU/h');
    expect(sum()).toBe(13238);
  };
  expected();

  press('Editar');
  choose('Rápido');
  expect(screen.queryByLabelText(/Área da janela/)).toBeNull();
  save();
  expect(rows()).toHaveLength(4);
  press('Editar');
  choose('Detalhado');
  save();
  expected();

  // Another language reads the same numbers.
  press('Editar');
  type(/Área do ambiente/, '25,0');
  type('Nome do ambiente', 'Sala');
  press('Salvar');
  press('Voltar');
  chooseLanguage('English');
  press('Sala');
  expect(sum()).toBe(13238);
});

test('explains refused detailed answers, which the quick level does not ask', () => {
  renderApp();
  describeQ1();
  choose('Detalhado');
  type(/Área da janela/, '0');
  type(/Altura do teto/, '');
  save();
  expect(screen.getByText('Use um número de 0,1 a 50.')).toBeTruthy();
  expect(screen.getByText('Informe um número.')).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByLabelText(/Área da janela/));

  press('Remover janela 1');
  expect(screen.queryByLabelText(/Área da janela/)).toBeNull();
  choose('Rápido');
  save();
  expect(card()).toContain('12.000 BTU/h');
});

// A room saved on this device, in the location "Casa".
function storeRoom(area: string) {
  const room = { level: 'quick', area, people: '2', devices: '2', strongSun: false };
  localStorage.setItem(
    ROOMS_KEY,
    JSON.stringify({
      version: 1,
      jobs: [{ id: 'j', name: 'Casa' }],
      rooms: [{ id: 'a', name: 'Sala', language: 'pt-BR', jobId: 'j', room }],
    }),
  );
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
}

// The device's own back button: wait for the browser to restore the entry before.
const deviceBack = () =>
  act(async () => {
    const popped = new Promise((done) => window.addEventListener('popstate', done, { once: true }));
    history.back();
    await popped;
  });
const arrowBack = () => press('Voltar');

describe.each([
  ['the arrow', arrowBack],
  ["the device's back button", deviceBack],
])('with %s', (_, back) => {
  test('leaves a saved room in one step', async () => {
    storeRoom('16,9');
    press('Sala');
    expect(answer().textContent).toBe('Compre este tamanho');
    expect(document.activeElement).toBe(answer());
    await back();
    expect(title()).toBe('Casa');
  });

  test('edits a saved room', async () => {
    storeRoom('16,9');
    press('Sala');
    press('Editar');
    await back();
    expect(card()).toContain('12.000 BTU/h');

    press('Editar');
    type('Área do ambiente (m²)', '30');
    save();
    expect(card()).toContain('22.000 BTU/h');
    press('Compartilhar');
    await back();
    press('Deixar mais preciso');
    await back();
    expect(card()).toContain('BTU/h');
    await back();
    expect(title()).toBe('Casa');
  });

  test('leaves after discarding an edit that leaves no result', async () => {
    storeRoom('16,9');
    press('Sala');
    press('Editar');
    type('Área do ambiente (m²)', '');
    await back();
    press('Descartar');
    await vi.waitFor(() => expect(answer().textContent).toBe('Compre este tamanho'));
    await back();
    // The history ends there too, not only the screen.
    await vi.waitFor(() => expect(history.state?.view ?? 'main').toBe('main'));
    expect(title()).toBe('Casa');
  });

  test('opens an incomplete room on the questions', async () => {
    storeRoom('');
    press('Sala');
    expect(value('Área do ambiente (m²)')).toBe('');
    type('Área do ambiente (m²)', '16,9');
    save();
    expect(card()).toContain('12.000 BTU/h');
    await back();
    expect(title()).toBe('Casa');
  });
});

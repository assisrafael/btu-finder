import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/preact';
import { describe, expect, test, vi } from 'vitest';
import { App } from './app.tsx';
import { LANGUAGE_KEY, LanguageProvider } from './i18n.tsx';
import { ROOMS_KEY } from './rooms.storage.ts';
import { chooseLanguage } from './test-language.ts';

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

const title = () => screen.getByRole('heading', { level: 1 }).textContent;
const tab = (name: string) => screen.queryByRole('button', { name });

test('opens on the rooms, with a tab for each list and no arrow', () => {
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
  expect(title()).toBe('Ambientes');
  expect(tab('Ambientes')!.getAttribute('aria-current')).toBe('page');
  expect(tab('Voltar')).toBeNull();
  // The icons are decorative: each tab is still named by its label alone.
  for (const name of ['Ambientes', 'Obras']) {
    expect(tab(name)!.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
  }

  const { length } = history;
  press('Obras');
  expect(title()).toBe('Obras');
  expect(tab('Obras')!.getAttribute('aria-current')).toBe('page');
  expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  press('Obras');
  expect(history.length).toBe(length + 1);
  press('Ambientes');
  expect(title()).toBe('Ambientes');
});

test('names each screen below the tabs, with an arrow and no tabs', () => {
  renderApp();
  expect(title()).toBe('Novo ambiente');
  expect(tab('Obras')).toBeNull();
  press('Voltar');
  expect(title()).toBe('Ambientes');
});

test('keeps a name being typed when the report is visited', () => {
  renderApp();
  describeQ1();
  press('Ver o tamanho');
  press('Salvar');
  type('Nome do ambiente', 'Sala');
  press('Fechar');
  press('Compartilhar');
  press('Voltar');
  press('Salvar');
  expect(value('Nome do ambiente')).toBe('Sala');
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
  press('Ver o tamanho');

  expect(answer().textContent).toBe('Compre este tamanho');
  expect(document.activeElement).toBe(answer());
  expect(card()).toContain('12.000 BTU/h');
  expect(need()).toBe('Necessidade calculada: 11.940 BTU/h');
  expect(card()).toContain('é uma estimativa');

  press('Salvar');
  type('Nome do ambiente', 'Sala');
  press('Salvar ambiente');
  press('Voltar');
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
  press('Ver o tamanho');
  expect(card()).toContain('22.000 BTU/h');
  expect(need()).toContain('18.400 BTU/h');
});

test('going back, by either button, keeps what was typed', () => {
  renderApp();
  describeQ1();
  fireEvent.click(screen.getByRole('radio', { name: 'Sim' }));
  press('Ver o tamanho');
  press('Voltar');
  expect(value('Área do ambiente (m²)')).toBe('16,9');
  expect(value(/aparelhos/)).toBe('2');
  expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Sim' }).checked).toBe(true);

  press('Ver o tamanho');
  // What the browser does on its own back button: restore the entry of the questions.
  act(() => {
    history.replaceState({ view: 'form' }, '');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  expect(value('Área do ambiente (m²)')).toBe('16,9');
});

test('explains empty and invalid fields next to them, in both languages', () => {
  renderApp();
  type(/pessoas/, '1,5');
  type(/aparelhos/, '');
  press('Ver o tamanho');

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
  press('See the size');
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
  press('Ver o tamanho');

  expect(answer().textContent).toBe('Acima do maior tamanho');
  expect(card()).toContain('72.400 BTU/h');
  expect(card()).toContain('profissional qualificado');
  expect(card()).not.toContain('Compre');
});

test('a new room starts from the defaults', () => {
  renderApp();
  describeQ1();
  press('Voltar');
  press('Novo ambiente');
  expect(value('Área do ambiente (m²)')).toBe('');
  expect(value(/pessoas/)).toBe('2');
  expect(value(/aparelhos/)).toBe('1');
});

test.each([
  ['en-US', 'en', 'Rooms'],
  ['pt-BR', 'pt-BR', 'Ambientes'],
  ['pt-PT', 'pt-BR', 'Ambientes'],
  ['es-ES', 'pt-BR', 'Ambientes'],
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

test('the gear on the rooms and on the jobs opens Settings, which alone has the choice', () => {
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
  for (const list of ['Ambientes', 'Obras']) {
    press(list);
    expect(screen.queryByRole('radio')).toBeNull();
    press('Ajustes');
    expect(title()).toBe('Ajustes');
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
    expect(tab('Ajustes')).toBeNull();
    expect(tab('Obras')).toBeNull();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    press('Voltar');
    expect(title()).toBe(list);
  }
  press('Ambientes');
  press('Novo ambiente');
  expect(tab('Ajustes')).toBeNull();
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
  expect(title()).toBe('Rooms');
  press('New room');
  screen.getByLabelText('Room area (m²)');
  for (const name of ['See the size', 'Back']) screen.getByRole('button', { name });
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
  press('Ver o tamanho');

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
  press('Ver o tamanho');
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

  press('Ver o tamanho');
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
  press('Ver o tamanho');

  const expected = () => {
    expect(card()).toContain('18.000 BTU/h');
    expect(need()).toContain('13.238 BTU/h');
    expect(sum()).toBe(13238);
  };
  expected();

  press('Voltar');
  choose('Rápido');
  expect(screen.queryByLabelText(/Área da janela/)).toBeNull();
  press('Ver o tamanho');
  expect(rows()).toHaveLength(4);
  press('Voltar');
  choose('Detalhado');
  press('Ver o tamanho');
  expected();

  // Another language reads the same numbers.
  press('Voltar');
  type(/Área do ambiente/, '25,0');
  press('Ver o tamanho');
  press('Salvar');
  type('Nome do ambiente', 'Sala');
  press('Salvar ambiente');
  press('Voltar');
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
  press('Ver o tamanho');
  expect(screen.getByText('Use um número de 0,1 a 50.')).toBeTruthy();
  expect(screen.getByText('Informe um número.')).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByLabelText(/Área da janela/));

  press('Remover janela 1');
  expect(screen.queryByLabelText(/Área da janela/)).toBeNull();
  choose('Rápido');
  press('Ver o tamanho');
  expect(card()).toContain('12.000 BTU/h');
});

// A room saved on this device, in the job "Casa".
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

const origins = [
  ['Rooms', () => {}, 'Ambientes'],
  [
    'a job',
    () => {
      press('Obras');
      press('Casa');
    },
    'Casa',
  ],
] as const;

describe.each([
  ['the arrow', arrowBack],
  ["the device's back button", deviceBack],
])('with %s', (_, back) => {
  test.each(origins)('a saved room opened from %s is left in one step', async (_, go, origin) => {
    storeRoom('16,9');
    go();
    press('Sala');
    expect(answer().textContent).toBe('Compre este tamanho');
    expect(document.activeElement).toBe(answer());
    await back();
    expect(title()).toBe(origin);
  });

  test.each(origins)('edits a saved room opened from %s', async (_, go, origin) => {
    storeRoom('16,9');
    go();
    press('Sala');
    press('Editar');
    await back();
    expect(card()).toContain('12.000 BTU/h');

    press('Editar');
    type('Área do ambiente (m²)', '30');
    press('Ver o tamanho');
    expect(card()).toContain('22.000 BTU/h');
    press('Compartilhar');
    await back();
    press('Deixar mais preciso');
    await back();
    expect(card()).toContain('BTU/h');
    await back();
    expect(title()).toBe(origin);
  });

  test.each(origins)('leaves for %s when an edit leaves no result', async (_, go, origin) => {
    storeRoom('16,9');
    go();
    press('Sala');
    press('Editar');
    type('Área do ambiente (m²)', '');
    await back();
    // The history ends there too, not only the screen.
    await vi.waitFor(() => expect(history.state?.view ?? 'list').toMatch(/^(list|job)$/));
    expect(title()).toBe(origin);
  });

  test.each(origins)('opens an incomplete room from %s on the questions', async (_, go, origin) => {
    storeRoom('');
    go();
    press('Sala');
    expect(value('Área do ambiente (m²)')).toBe('');
    type('Área do ambiente (m²)', '16,9');
    press('Ver o tamanho');
    expect(card()).toContain('12.000 BTU/h');
    await back();
    expect(title()).toBe(origin);
  });
});

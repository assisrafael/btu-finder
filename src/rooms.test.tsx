import { fireEvent, render, screen } from '@testing-library/preact';
import { expect, test, vi } from 'vitest';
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
  expect(listed()).toEqual(['16,9 m² · 12.000 BTU/h']);

  chooseLanguage('English');
  expect(listed()).toEqual(['16.9 m² · 12,000 BTU/h']);
});

test('asks for a name before saving', () => {
  renderApp();
  press('Novo ambiente');
  type('Área do ambiente (m²)', '12');
  press('Salvar');
  expect(screen.getByText('Dê um nome ao ambiente.')).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByLabelText('Nome do ambiente'));
  expect(localStorage.getItem(ROOMS_KEY)).toBeNull();
});

test('restores every answer and the level, and keeps changes without a copy', () => {
  const first = renderApp();
  saveQ1();
  choose(/127/);
  type(/Horas/, '5');
  press('Deixar mais preciso');
  type(/Altura do teto/, '3');
  choose('Muito quente');
  choose('Sim');
  save();
  first.unmount();

  renderApp();
  chooseLanguage('English');
  press('Quarto');
  press('Edit');
  expect(checked('Detailed')).toBe(true);
  expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  expect(value('Room area (m²)')).toBe('16.9');
  expect(value(/devices/)).toBe('2');
  expect(value(/Ceiling height/)).toBe('3');
  expect(checked('Very hot')).toBe(true);
  expect(checked('Yes')).toBe(true);
  type('Room area (m²)', '20.5');
  save();
  expect(value(/Hours/)).toBe('5');
  expect(checked(/127/)).toBe(true);

  expect(stored().rooms).toHaveLength(1);
  expect(stored().rooms[0].room.area).toBe('20.5');
});

test('refines an opened quick room with no retyping', () => {
  renderApp();
  saveQ1();
  press('Voltar');
  press('Quarto');
  press('Deixar mais preciso');
  expect(value('Área do ambiente (m²)')).toBe('16,9');
  expect(stored().rooms[0].room.level).toBe('quick');
  save();
  expect(stored().rooms[0].room.level).toBe('detailed');
});

test('starting another room leaves the saved one as it was', () => {
  renderApp();
  saveQ1();
  press('Voltar');
  press('Novo ambiente');
  type('Área do ambiente (m²)', '30');
  press('Voltar');
  press('Descartar');
  expect(listed()).toEqual(['16,9 m² · 12.000 BTU/h']);
});

const backToList = () => {
  press('Voltar');
};
const menu = (name: string) => press(`Opções: ${name}`);
const names = () => [...document.querySelectorAll('.room-name')].map((node) => node.textContent);

function saveThree() {
  for (const name of ['A', 'B', 'C']) {
    saveQ1(name);
    backToList();
  }
}

test('renames from the menu', () => {
  renderApp();
  saveQ1();
  backToList();
  menu('Quarto');
  press('Renomear');
  expect(document.activeElement).toBe(screen.getByLabelText('Nome do ambiente'));
  type('Nome do ambiente', ' ');
  press('Salvar nome');
  expect(screen.getByText('Dê um nome ao ambiente.')).toBeTruthy();
  type('Nome do ambiente', ' Sala ');
  press('Salvar nome');
  expect(stored().rooms[0].name).toBe('Sala');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Opções: Sala' }));
});

test('closes the menu without doing anything, by its button or Escape', () => {
  renderApp();
  saveQ1();
  backToList();
  const before = localStorage.getItem(ROOMS_KEY);
  const button = screen.getByRole('button', { name: 'Opções: Quarto' });
  for (const close of [
    () => press('Fechar'),
    // What a browser sends a modal dialog on Escape.
    () => fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true })),
    () => fireEvent.click(screen.getByRole('dialog')),
  ]) {
    menu('Quarto');
    expect(screen.getByRole('dialog', { name: 'Quarto' })).toBeTruthy();
    close();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(button);
  }
  expect(localStorage.getItem(ROOMS_KEY)).toBe(before);
});

test('says there is no job yet', () => {
  renderApp();
  saveQ1();
  backToList();
  menu('Quarto');
  expect(screen.getByText(/Nenhuma obra ainda/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Adicionar a uma obra' })).toBeNull();
});

test('puts a room into one of the jobs and takes it out', () => {
  renderApp();
  saveQ1();
  backToList();
  press('Obras');
  press('Nova obra');
  type('Nome da obra', 'Casa');
  press('Criar obra');
  press('Voltar');
  press('Ambientes');

  menu('Quarto');
  press('Adicionar a uma obra');
  press('Casa');
  expect(stored().rooms[0].jobId).toBe(stored().jobs[0].id);

  menu('Quarto');
  expect(screen.getByText('Obra: Casa')).toBeTruthy();
  press('Tirar da obra');
  expect(stored().rooms[0]).not.toHaveProperty('jobId');
});

test('deletes at once, and undo restores the room as it was, in its place', () => {
  renderApp();
  saveThree();
  const data = stored();
  data.jobs = [{ id: 'j', name: 'Casa' }];
  Object.assign(data.rooms[1], { jobId: 'j', extra: 'kept' });
  localStorage.setItem(ROOMS_KEY, JSON.stringify(data));

  menu('B');
  press('Apagar');
  expect(names()).toEqual(['A', 'C']);
  const undo = screen.getByRole('button', { name: 'Desfazer' });
  expect(document.activeElement).toBe(undo);
  expect(screen.getByRole('status').textContent).toContain('Ambiente apagado: B');

  fireEvent.click(undo);
  expect(stored()).toEqual(data);
  expect(names()).toEqual(['A', 'B', 'C']);
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'B' }));
  expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull();
});

test('keeps the undo offer on other screens, until the next change', () => {
  renderApp();
  saveThree();
  menu('A');
  press('Apagar');
  press('Obras');
  expect(screen.getByRole('button', { name: 'Desfazer' })).toBeTruthy();
  press('Ambientes');
  press('B');
  expect(screen.getByRole('button', { name: 'Desfazer' })).toBeTruthy();
  press('Editar');
  type('Área do ambiente (m²)', '20');
  expect(screen.getByRole('button', { name: 'Desfazer' })).toBeTruthy();
  save();
  expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull();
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

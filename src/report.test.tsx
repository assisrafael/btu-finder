import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, expect, test, vi } from 'vitest';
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

afterEach(() => {
  vi.unstubAllGlobals();
});

const type = (label: string | RegExp, value: string) =>
  fireEvent.input(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const report = () => document.querySelector('.report')!.textContent;
const value = (label: string | RegExp) =>
  [...document.querySelectorAll('.report-rows div')].find((row) => {
    const text = row.querySelector('dt')!.textContent;
    return typeof label === 'string' ? text === label : label.test(text);
  })?.lastElementChild?.textContent;

// Example Q1 of docs/CALCULATIONS.md: 12,000 BTU/h.
function askQ1() {
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
  press('Novo ambiente');
  type('Área do ambiente (m²)', '16,9');
  type(/aparelhos/, '2');
  save();
}

test('reports a saved room with its answers, figures, warning and estimate note', () => {
  askQ1();
  press('Compartilhar');

  expect(screen.getByRole('heading', { level: 2, name: 'Sem nome' })).toBeTruthy();
  expect(value('Nível de detalhe')).toBe('Rápido');
  expect(value('Área do ambiente (m²)')).toBe('16,9');
  expect(value('Tamanho recomendado')).toBe('12.000 BTU/h');
  expect(value('Área do ambiente')).toBe('10.140 BTU/h');
  expect(value('Horas de uso por dia')).toBe('8');
  expect(value('Disjuntor')).toBe('13 A');
  expect(report()).toContain('Apenas valores típicos');
  expect(report()).toContain('Este resultado é uma estimativa');
  expect(value('Altura do teto (m)')).toBeUndefined();
});

test('lists the defaults used at the detailed level, in the chosen language', () => {
  askQ1();
  press('Deixar mais preciso');
  type('Nome do ambiente', 'Sala');
  press('Salvar');
  press('Voltar');
  chooseLanguage('English');
  press('Sala');
  press('Share');

  expect(value('Level of detail')).toBe('Detailed');
  expect(value('Ceiling height (m)')).toBe('2.7');
  expect(value(/^Window 1: Window area/)).toBe('1.5');
  expect(value(/^Window 1: Which direction/)).toBe('Southeast');
  expect(value('Total lamp power, if known (W)')).toBe('201.1');
  expect(value('Local climate')).toBe('Hot');
});

test('prints, and sends the report as text where the device can share', async () => {
  const print = vi.fn();
  const share = vi.fn().mockRejectedValue(new DOMException('', 'AbortError'));
  vi.stubGlobal('print', print);
  vi.stubGlobal('navigator', { share });
  askQ1();
  press('Compartilhar');

  press('Imprimir ou salvar em PDF');
  expect(print).toHaveBeenCalledOnce();

  press('Compartilhar');
  const { text } = share.mock.calls[0]![0] as { text: string };
  expect(text).toContain('Sem nome');
  expect(text).toContain('Tamanho recomendado: 12.000 BTU/h');
  expect(text).toContain('Apenas valores típicos');
  await Promise.resolve();
  expect(screen.queryByRole('alert')).toBeNull();

  share.mockRejectedValue(new DOMException('', 'NotAllowedError'));
  press('Compartilhar');
  await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
});

test('offers printing alone where the device cannot share', () => {
  vi.stubGlobal('navigator', {});
  askQ1();
  press('Compartilhar');
  expect(screen.queryByRole('button', { name: 'Compartilhar' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Imprimir ou salvar em PDF' })).toBeTruthy();
});

function saveInJob(name: string) {
  press('Adicionar ambiente');
  press('Novo ambiente');
  type('Área do ambiente (m²)', '16,9');
  type(/aparelhos/, '2');
  type('Nome do ambiente', name);
  press('Salvar');
  press('Voltar');
}

test('reports a job: date, the totals of the screen and each room, in both languages', () => {
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { share });
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
  press('Obras');
  press('Nova obra');
  type('Nome da obra', 'Casa');
  press('Criar obra');
  expect(screen.queryByRole('button', { name: 'Compartilhar ou imprimir' })).toBeNull();
  for (const name of ['A', 'B', 'C']) saveInJob(name);
  press('Compartilhar ou imprimir');

  expect(screen.getByRole('heading', { level: 2, name: 'Casa' })).toBeTruthy();
  expect(value('Data')).toBeTruthy();
  expect(value('Ambientes')).toBe('3');
  expect(value('Capacidade total a comprar')).toBe('36.000 BTU/h');
  // The totals come first: these are the figures the job screen shows.
  expect(value('Inverter: Consumo (kWh)')).toBe('174');
  expect(value('Convencional: Custo')?.replaceAll('\u00a0', ' ')).toBe('R$ 306,93');
  const rooms = [...document.querySelectorAll('.report-room')];
  expect(rooms.map((room) => room.querySelector('h3')!.textContent)).toEqual(['A', 'B', 'C']);
  for (const room of rooms) {
    expect([...room.querySelectorAll('h4')].map((node) => node.textContent)).toEqual([
      'Recomendação',
      'Dados informados',
      'Por que este número',
      'Consumo e custo por mês',
      expect.any(String),
    ]);
  }

  press('Compartilhar');
  const { text } = share.mock.calls[0]![0] as { text: string };
  expect(text).toContain('Relatório da obra\nCasa');
  expect(text).toContain('Capacidade total a comprar: 36.000 BTU/h');
  expect(text).toContain('\n\nC\nNível de detalhe: Rápido');

  press('Voltar');
  press('Voltar');
  chooseLanguage('English');
  press('Casa');
  press('Share or print');
  expect(report()).toContain('Job report');
  expect(value('Total capacity to buy')).toBe('36,000 BTU/h');
  expect(value('Room area (m²)')).toBe('16.9');

  press('Back');
  expect(screen.getByRole('button', { name: 'Share or print' })).toBeTruthy();
});

test('marks a room with incomplete answers, giving it no figures', () => {
  localStorage.setItem(
    ROOMS_KEY,
    JSON.stringify({
      version: 1,
      jobs: [{ id: 'j', name: 'Loja' }],
      rooms: [
        {
          id: 'r',
          name: 'Depósito',
          jobId: 'j',
          language: 'pt-BR',
          room: { level: 'quick', area: '', people: '1', devices: '0', strongSun: false },
        },
      ],
    }),
  );
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
  press('Obras');
  press('Loja');
  press('Compartilhar ou imprimir');

  const room = document.querySelector('.report-room')!;
  expect(room.textContent).toContain('Respostas incompletas');
  expect(room.querySelector('h4')).toBeNull();
  expect(report()).toContain('Ambientes fora dos totais, por falta de um tamanho a comprar: 1');
});

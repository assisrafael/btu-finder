import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from './app.tsx';
import { LanguageProvider } from './i18n.tsx';

afterEach(() => {
  vi.unstubAllGlobals();
});

const type = (label: string | RegExp, value: string) =>
  fireEvent.input(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const choose = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));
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
  press('Calcular');
}

test('reports a saved room with its answers, figures, warning and estimate note', () => {
  askQ1();
  type('Nome do ambiente', 'Sala');
  press('Salvar');
  press('Compartilhar ou imprimir');

  expect(screen.getByRole('heading', { level: 2, name: 'Sala' })).toBeTruthy();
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
  press('Refinar com mais detalhes');
  press('Calcular');
  press('Compartilhar ou imprimir');
  choose('English');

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
  press('Compartilhar ou imprimir');

  press('Imprimir ou salvar em PDF');
  expect(print).toHaveBeenCalledOnce();

  press('Compartilhar');
  const { text } = share.mock.calls[0]![0] as { text: string };
  expect(text).toContain('Ambiente sem nome');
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
  press('Compartilhar ou imprimir');
  expect(screen.queryByRole('button', { name: 'Compartilhar' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Imprimir ou salvar em PDF' })).toBeTruthy();
});

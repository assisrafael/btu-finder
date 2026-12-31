import { fireEvent, render, screen } from '@testing-library/preact';
import { expect, test } from 'vitest';
import { App } from './app.tsx';
import { LanguageProvider } from './i18n.tsx';

const type = (label: string | RegExp, value: string) =>
  fireEvent.input(screen.getByLabelText(label), { target: { value } });
const value = (label: string | RegExp) => screen.getByLabelText<HTMLInputElement>(label).value;
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const button = (name: string) => screen.queryByRole('button', { name });
const sections = () => [...document.querySelectorAll('details')];
const headers = () =>
  [...document.querySelectorAll('.disclosure-answer')].map((node) =>
    node.textContent!.replaceAll('\u00a0', ' '),
  );

// Example Q1 of docs/CALCULATIONS.md: 11,940 BTU/h, so 12,000.
function askQ1() {
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
  press('Novo ambiente');
  type('Área do ambiente (m²)', '16,9');
  type(/aparelhos/, '2');
  press('Ver o tamanho');
}

test('starts with every section closed, each with its short answer', () => {
  askQ1();
  expect(sections().map((section) => section.open)).toEqual([false, false, false]);
  expect(headers()).toEqual([
    'Necessidade calculada: 11.940 BTU/h',
    'a partir de R$ 58 por mês',
    '220 V · 13 A · 2,5 mm²',
  ]);
});

test('updates the headers as the inputs change, keeping the section open', () => {
  askQ1();
  const [, cost, electrical] = sections();
  cost!.open = true;
  type(/Preço/, '2');
  expect(headers()[1]).toBe('a partir de R$ 116 por mês');
  type(/Horas/, '4');
  expect(headers()[1]).toBe('a partir de R$ 58 por mês');
  type(/Dias/, '15');
  expect(headers()[1]).toBe('a partir de R$ 29 por mês');
  type(/Preço/, '0,01');
  expect(headers()[1]).toBe('a partir de R$ 0,15 por mês');
  type(/Horas/, '25');
  expect(headers()[1]).toBe('Confira os valores informados');
  expect(cost!.open).toBe(true);

  fireEvent.click(screen.getByRole('radio', { name: /^127/ }));
  expect(headers()[2]).toBe('127 V · 16 A · 2,5 mm²');
  fireEvent.click(screen.getByRole('radio', { name: /^380/ }));
  expect(headers()[2]).toBe('Sem valor confiável');
  expect(electrical!.open).toBe(false);
});

test('saves from the result, after which there is no button to save', () => {
  askQ1();
  press('Salvar');
  expect(screen.getByRole('dialog', { name: 'Salvar ambiente' })).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByLabelText('Nome do ambiente'));
  type('Nome do ambiente', 'Sala');
  press('Salvar ambiente');

  expect(screen.queryByRole('dialog')).toBeNull();
  expect(button('Salvar')).toBeNull();
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Sala');
  expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  expect(button('Compartilhar')).toBeTruthy();
});

test('edits the answers from the top bar, keeping them', () => {
  askQ1();
  press('Editar');
  expect(value('Área do ambiente (m²)')).toBe('16,9');
  expect(value(/aparelhos/)).toBe('2');
  expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Rápido' }));
  expect(button('Editar')).toBeNull();
});

test('makes a result more precise up to the full level, without retyping', () => {
  askQ1();
  for (const level of ['Detalhado', 'Completo']) {
    press('Deixar mais preciso');
    expect(screen.getByRole<HTMLInputElement>('radio', { name: level }).checked).toBe(true);
    expect(value('Área do ambiente (m²)')).toBe('16,9');
    press('Ver o tamanho');
  }
  expect(button('Deixar mais preciso')).toBeNull();
});

import { act, fireEvent, render, screen } from '@testing-library/preact';
import { expect, test, vi } from 'vitest';
import { App } from './app.tsx';
import { LANGUAGE_KEY, LanguageProvider } from './i18n.tsx';

const renderApp = () =>
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );

test('shows the app name and what it does', () => {
  renderApp();
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('BTU Finder');
  expect(screen.getByText(/ar-condicionado, em BTU\/h/)).toBeTruthy();
});

const type = (label: string | RegExp, value: string) =>
  fireEvent.input(screen.getByLabelText(label), { target: { value } });
const value = (label: string | RegExp) => screen.getByLabelText<HTMLInputElement>(label).value;
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const card = () => screen.getByRole('heading', { level: 2 }).parentElement!.textContent;

// Example Q1 of docs/CALCULATIONS.md: 11,940 BTU/h, so 12,000.
function describeQ1() {
  type('Área do ambiente (m²)', '16,9');
  type(/aparelhos/, '2');
}

test('answers a worked example with the size to buy and the need', () => {
  renderApp();
  describeQ1();
  press('Calcular');

  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Compre este tamanho');
  expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2 }));
  expect(card()).toContain('12.000 BTU/h');
  expect(card()).toContain('Necessidade calculada: 11.940 BTU/h');
  expect(card()).toContain('é uma estimativa');

  fireEvent.click(screen.getByRole('radio', { name: 'English' }));
  expect(card()).toContain('Buy this size12,000 BTU/hCalculated need: 11,940 BTU/h');
  expect(card()).toContain('is an estimate');
});

test('counts strong sun', () => {
  renderApp();
  type('Área do ambiente (m²)', '20');
  type(/pessoas/, '3');
  type(/aparelhos/, '2');
  fireEvent.click(screen.getByRole('radio', { name: 'Sim' }));
  press('Calcular');
  expect(card()).toContain('22.000 BTU/h');
  expect(card()).toContain('18.400 BTU/h');
});

test('going back, by either button, keeps what was typed', () => {
  renderApp();
  describeQ1();
  fireEvent.click(screen.getByRole('radio', { name: 'Sim' }));
  press('Calcular');
  press('Voltar');
  expect(value('Área do ambiente (m²)')).toBe('16,9');
  expect(value(/aparelhos/)).toBe('2');
  expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Sim' }).checked).toBe(true);

  press('Calcular');
  // What the browser does on its own back button.
  act(() => {
    history.replaceState(null, '');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  expect(value('Área do ambiente (m²)')).toBe('16,9');
});

test('explains empty and invalid fields next to them, in both languages', () => {
  renderApp();
  type(/pessoas/, '1,5');
  type(/aparelhos/, '');
  press('Calcular');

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
  fireEvent.click(screen.getByRole('radio', { name: 'English' }));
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
  press('Calcular');

  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Acima do maior tamanho');
  expect(card()).toContain('72.400 BTU/h');
  expect(card()).toContain('profissional qualificado');
  expect(card()).not.toContain('Compre');
});

test('clearing restores the defaults', () => {
  renderApp();
  describeQ1();
  press('Limpar');
  expect(value('Área do ambiente (m²)')).toBe('');
  expect(value(/pessoas/)).toBe('2');
  expect(value(/aparelhos/)).toBe('1');
});

test('a first visit is in Portuguese', () => {
  renderApp();
  expect(document.documentElement.lang).toBe('pt-BR');
  expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Português' }).checked).toBe(true);
});

test('switching to English changes all text at once and stays after reopening', () => {
  const first = renderApp();
  type('Área do ambiente (m²)', '2,5');
  fireEvent.click(screen.getByRole('radio', { name: 'English' }));

  expect(document.documentElement.lang).toBe('en');
  expect(screen.getByLabelText<HTMLInputElement>('Room area (m²)').value).toBe('2.5');
  for (const name of ['Calculate', 'Clear']) screen.getByRole('button', { name });
  for (const name of ['Language', 'Does strong sun reach the room, typically in the afternoon?']) {
    screen.getByRole('group', { name });
  }
  for (const name of ['No', 'Yes']) screen.getByRole('radio', { name });
  expect(screen.getByText(/Find the air conditioner capacity/)).toBeTruthy();

  first.unmount();
  renderApp();
  expect(screen.getByLabelText('Room area (m²)')).toBeTruthy();
});

test('works, without remembering, when the device refuses storage', () => {
  const refuse = () => {
    throw new Error('refused');
  };
  vi.spyOn(localStorage, 'getItem').mockImplementation(refuse);
  vi.spyOn(localStorage, 'setItem').mockImplementation(refuse);
  renderApp();
  fireEvent.click(screen.getByRole('radio', { name: 'English' }));
  expect(screen.getByLabelText('Room area (m²)')).toBeTruthy();
  expect(localStorage.getItem).toHaveBeenCalledWith(LANGUAGE_KEY);
  vi.restoreAllMocks();
});

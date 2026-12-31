import { fireEvent, render, screen } from '@testing-library/preact';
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

test('says the calculation is not available yet, and clears what was typed', () => {
  renderApp();
  const area = screen.getByLabelText<HTMLInputElement>('Área do ambiente (m²)');
  const yes = screen.getByRole<HTMLInputElement>('radio', { name: 'Sim' });

  fireEvent.input(area, { target: { value: '12,5' } });
  fireEvent.click(yes);
  fireEvent.click(screen.getByRole('button', { name: 'Calcular' }));
  expect(screen.getByRole('status').textContent).toBe('O cálculo ainda não está disponível.');
  expect(yes.checked).toBe(true);

  fireEvent.click(screen.getByRole('button', { name: 'Limpar' }));
  expect(area.value).toBe('');
  expect(yes.checked).toBe(false);
  expect(screen.getByRole('status').textContent).toBe('');
});

test('a first visit is in Portuguese', () => {
  renderApp();
  expect(document.documentElement.lang).toBe('pt-BR');
  expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Português' }).checked).toBe(true);
});

test('switching to English changes all text at once and stays after reopening', () => {
  const first = renderApp();
  fireEvent.input(screen.getByLabelText('Área do ambiente (m²)'), { target: { value: '2,5' } });
  fireEvent.click(screen.getByRole('button', { name: 'Calcular' }));
  fireEvent.click(screen.getByRole('radio', { name: 'English' }));

  expect(document.documentElement.lang).toBe('en');
  expect(screen.getByLabelText<HTMLInputElement>('Room area (m²)').value).toBe('2.5');
  expect(screen.getByRole('status').textContent).toBe('The calculation is not available yet.');
  for (const name of ['Calculate', 'Clear']) screen.getByRole('button', { name });
  for (const name of ['Language', 'Does strong sun hit the room?']) {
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

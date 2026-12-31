import { fireEvent, render, screen } from '@testing-library/preact';
import { expect, test } from 'vitest';
import { App } from './app.tsx';

test('shows the app name and what it does', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('BTU Finder');
  expect(screen.getByText(/ar-condicionado, em BTU\/h/)).toBeTruthy();
});

test('says the calculation is not available yet, and clears what was typed', () => {
  render(<App />);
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

import { render, screen } from '@testing-library/preact';
import { expect, test } from 'vitest';
import { App } from './app.tsx';

test('shows the app name and what it does', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('BTU Finder');
  expect(screen.getByText(/ar-condicionado, em BTU\/h/)).toBeTruthy();
});

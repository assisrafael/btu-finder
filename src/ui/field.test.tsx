import { render, screen } from '@testing-library/preact';
import { expect, test } from 'vitest';
import { Field } from './field.tsx';

test('explains an error next to the invalid input', () => {
  render(<Field label="Área" value="" onInput={() => {}} error="Informe a área." />);
  const input = screen.getByLabelText('Área');
  expect(input.getAttribute('aria-invalid')).toBe('true');
  const described = document.getElementById(input.getAttribute('aria-describedby')!);
  expect(described?.textContent).toBe('Informe a área.');
});

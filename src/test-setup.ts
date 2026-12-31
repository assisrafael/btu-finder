import { cleanup } from '@testing-library/preact';
import { afterEach, beforeEach, vi } from 'vitest';

// The test environment reports English: the tests are written for a phone set to Portuguese.
beforeEach(() => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('pt-BR');
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

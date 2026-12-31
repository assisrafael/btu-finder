import { fireEvent, screen } from '@testing-library/preact';

const press = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));

/** Changes the language through Settings, from the main screen, and comes back. */
export function chooseLanguage(name: 'Português' | 'English') {
  press(/^(Ajustes|Settings)$/);
  fireEvent.click(screen.getByRole('radio', { name }));
  press(/^(Voltar|Back)$/);
}

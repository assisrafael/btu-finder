import { render } from 'preact';
import { App } from './app.tsx';
import { LanguageProvider } from './i18n.tsx';
import './app.css';

render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
  document.getElementById('app')!,
);

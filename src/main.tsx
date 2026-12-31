import { render } from 'preact';
import { App } from './app.tsx';
import { LanguageProvider } from './i18n.tsx';
import { startInstall } from './install.ts';
import './app.css';
import { startUpdates } from './update.ts';

startInstall();

render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
  document.getElementById('app')!,
);

// Only the built app works offline: in development a saved copy would hide changes.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  startUpdates(navigator.serviceWorker, import.meta.env.BASE_URL);
}

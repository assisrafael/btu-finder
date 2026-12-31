import { act, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from './app.tsx';
import { LANGUAGE_KEY, LanguageProvider } from './i18n.tsx';
import { INSTALL_DISMISSED_KEY, startInstall } from './install.ts';
import { startUpdates } from './update.ts';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15';
const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15';

const renderApp = () =>
  render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );

function device(userAgent: string, maxTouchPoints = 5) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
  vi.spyOn(navigator, 'maxTouchPoints', 'get').mockReturnValue(maxTouchPoints);
}

/** What Chrome does when the app can be installed. */
function offer() {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn(async () => {}),
  });
  act(() => {
    window.dispatchEvent(event);
  });
  return event;
}

const banner = () => screen.queryByRole('heading', { name: /^(Instalar o app|Install the app)$/ });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const installButton = () => screen.queryByRole('button', { name: /^(Instalar|Install)$/ });

afterEach(() => {
  vi.restoreAllMocks();
});

test('a browser with no way to install shows no banner', () => {
  startInstall();
  renderApp();
  expect(banner()).toBeNull();
});

test('where the browser offers, the button opens its dialog, once', () => {
  startInstall();
  renderApp();
  const event = offer();
  expect(event.defaultPrevented).toBe(true);
  expect(banner()).toBeTruthy();
  expect(screen.queryByText(/Compartilhar/)).toBeNull();

  press('Instalar');
  expect(event.prompt).toHaveBeenCalledOnce();
  expect(banner()).toBeNull();
  // Closing the browser's dialog is not dismissing the banner.
  expect(localStorage.getItem(INSTALL_DISMISSED_KEY)).toBeNull();
});

test('an offer made before the screen is shown is kept', () => {
  startInstall();
  offer();
  renderApp();
  expect(installButton()).toBeTruthy();
});

test('the banner goes once the app is installed', () => {
  startInstall();
  renderApp();
  offer();
  act(() => {
    window.dispatchEvent(new Event('appinstalled'));
  });
  expect(banner()).toBeNull();
});

test.each([
  ['an iPhone', IPHONE],
  ['an iPad', IPAD],
])('%s is told to use Share, with no install button', (_, userAgent) => {
  device(userAgent);
  startInstall();
  renderApp();
  expect(banner()).toBeTruthy();
  screen.getByText('Toque em Compartilhar e depois em “Adicionar à Tela de Início”.');
  expect(installButton()).toBeNull();
});

test('a Mac shows no banner', () => {
  device(IPAD, 0);
  startInstall();
  renderApp();
  expect(banner()).toBeNull();
});

test('the texts are in English when that language is chosen', () => {
  localStorage.setItem(LANGUAGE_KEY, 'en');
  device(IPHONE);
  startInstall();
  renderApp();
  screen.getByRole('heading', { name: 'Install the app' });
  screen.getByText('Tap Share, then “Add to Home Screen”.');
  screen.getByRole('button', { name: 'Dismiss' });
});

test('a dismissed banner stays dismissed when the app is opened again', () => {
  startInstall();
  const view = renderApp();
  offer();
  press('Dispensar');
  expect(banner()).toBeNull();

  view.unmount();
  startInstall();
  renderApp();
  offer();
  expect(banner()).toBeNull();
});

test('the installed app shows no banner', () => {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) => ({ matches: query === '(display-mode: standalone)' }) as MediaQueryList,
  );
  startInstall();
  renderApp();
  offer();
  expect(banner()).toBeNull();
});

test('the app on an iPhone home screen shows no banner', () => {
  device(IPHONE);
  Object.defineProperty(navigator, 'standalone', { configurable: true, value: true });
  try {
    startInstall();
    renderApp();
    expect(banner()).toBeNull();
  } finally {
    Reflect.deleteProperty(navigator, 'standalone');
  }
});

test('the banner is on the main screen only', () => {
  startInstall();
  renderApp();
  offer();
  press('Novo ambiente');
  expect(banner()).toBeNull();
});

test('the new version notice takes the banner’s place', async () => {
  const container = Object.assign(new EventTarget(), {
    controller: {},
    register: async () => Object.assign(new EventTarget(), { installing: null, waiting: null }),
  });
  await act(async () => {
    startUpdates(container as unknown as ServiceWorkerContainer, '/btu-finder/');
  });
  startInstall();
  renderApp();
  offer();
  expect(banner()).toBeTruthy();

  act(() => {
    container.dispatchEvent(new Event('controllerchange'));
  });
  screen.getByText('Há uma nova versão do app.');
  expect(banner()).toBeNull();
});

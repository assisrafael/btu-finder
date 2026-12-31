import { act, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from './app.tsx';
import { LANGUAGE_KEY, LanguageProvider } from './i18n.tsx';
import { startUpdates } from './update.ts';

class FakeWorker extends EventTarget {
  state = 'installing';
  become(state: string) {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}

class FakeRegistration extends EventTarget {
  installing: FakeWorker | null = null;
  waiting: FakeWorker | null = null;
  active: FakeWorker | null = null;
  update = vi.fn(async () => {});
}

class FakeContainer extends EventTarget {
  controller: FakeWorker | null = null;
  registration = new FakeRegistration();
  register = vi.fn(async () => this.registration);
}

/** A page opened after an earlier visit, which the saved copy's worker serves. */
function installed() {
  const container = new FakeContainer();
  const worker = new FakeWorker();
  worker.state = 'activated';
  container.controller = worker;
  container.registration.active = worker;
  return container;
}

async function start(container: FakeContainer) {
  await act(async () => {
    startUpdates(container as unknown as ServiceWorkerContainer, '/btu-finder/');
  });
}

/** What the browser does on finding a newer version, up to the given state. */
function publish({ registration }: FakeContainer, state = 'activated') {
  const worker = new FakeWorker();
  act(() => {
    registration.installing = worker;
    registration.dispatchEvent(new Event('updatefound'));
    worker.become(state);
  });
  return worker;
}

function bringToFront(visibility: DocumentVisibilityState = 'visible') {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(visibility);
  document.dispatchEvent(new Event('visibilitychange'));
}

// The app opens on the saved rooms: go on to the questions.
const renderApp = () => {
  const view = render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: /^(Novo ambiente|New room)$/ }));
  return view;
};

const notice = () => screen.queryByText('Há uma nova versão do app.');

let reload: ReturnType<typeof vi.fn>;

beforeEach(() => {
  reload = vi.spyOn(window.location, 'reload').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

test('a new version shows a notice, and the page reloads only from its button', async () => {
  const container = installed();
  await start(container);
  renderApp();
  expect(container.register).toHaveBeenCalledWith('/btu-finder/sw.js', { scope: '/btu-finder/' });
  expect(notice()).toBeNull();

  publish(container);
  expect(notice()).toBeTruthy();
  expect(reload).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Carregar nova versão' }));
  expect(reload).toHaveBeenCalledOnce();
});

test('the notice is in English when that language is chosen', async () => {
  localStorage.setItem(LANGUAGE_KEY, 'en');
  const container = installed();
  await start(container);
  renderApp();
  publish(container);
  expect(screen.getByText('A new version of the app is available.')).toBeTruthy();
  screen.getByRole('button', { name: 'Load new version' });
});

test('the first install shows no notice', async () => {
  const container = new FakeContainer();
  await start(container);
  renderApp();
  const worker = publish(container, 'installed');
  act(() => {
    container.registration.installing = null;
    container.registration.active = worker;
    worker.become('activated');
  });
  expect(notice()).toBeNull();
});

test('a new version is noticed on a page from the first visit', async () => {
  const container = installed();
  container.controller = null;
  await start(container);
  renderApp();
  publish(container);
  expect(notice()).toBeTruthy();
});

test('a version already downloading when the app starts is noticed', async () => {
  const container = installed();
  const worker = new FakeWorker();
  container.registration.installing = worker;
  await start(container);
  renderApp();
  act(() => worker.become('activated'));
  expect(notice()).toBeTruthy();
});

test('a version that took over before the registration was done is noticed', async () => {
  const container = installed();
  await start(container);
  act(() => {
    container.dispatchEvent(new Event('controllerchange'));
  });
  renderApp();
  expect(notice()).toBeTruthy();
});

test('a download that fails shows no notice', async () => {
  const container = installed();
  await start(container);
  renderApp();
  publish(container, 'redundant');
  expect(notice()).toBeNull();
});

test('coming back to the front looks for a new version, and failing offline is silent', async () => {
  const warn = vi.spyOn(console, 'warn');
  const container = installed();
  await start(container);
  const { update } = container.registration;
  update.mockRejectedValue(new TypeError('offline'));

  bringToFront('hidden');
  expect(update).not.toHaveBeenCalled();
  bringToFront();
  expect(update).toHaveBeenCalled();
  await act(async () => {});
  expect(warn).not.toHaveBeenCalled();
  expect(reload).not.toHaveBeenCalled();
});

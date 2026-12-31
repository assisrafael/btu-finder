// Works out whether, and how, the app can be offered for installation, and remembers a refusal.
import { useLayoutEffect, useState } from 'preact/hooks';

// Named after the app, like the other keys: GitHub Pages shares one origin between repositories.
export const INSTALL_DISMISSED_KEY = 'btu-finder:install-dismissed';

/** `button` opens the browser's dialog; `share` is done by hand, from the Share menu. */
export type InstallWay = 'button' | 'share';

/** Chrome's event, which holds its install dialog until asked for. */
type InstallPrompt = Event & { prompt: () => Promise<unknown> };

// Kept here and not in a screen: the browser may offer before the banner is on the page.
let offer: InstallPrompt | undefined;
let installed = false;
let dismissed = false;
const listeners = new Set<() => void>();

const changed = () => listeners.forEach((listener) => listener());

function keepOffer(event: Event) {
  // Keeps the browser from showing its own bar besides the banner.
  event.preventDefault();
  offer = event as InstallPrompt;
  changed();
}

function markInstalled() {
  installed = true;
  changed();
}

function loadDismissed() {
  try {
    return localStorage.getItem(INSTALL_DISMISSED_KEY) !== null;
  } catch {
    return false;
  }
}

/** Call once, when the app starts, before the browser has a chance to offer. */
export function startInstall() {
  offer = undefined;
  installed = false;
  dismissed = loadDismissed();
  window.addEventListener('beforeinstallprompt', keepOffer);
  window.addEventListener('appinstalled', markInstalled);
}

// iPadOS says it is a Mac, which has no touch screen.
function isAppleMobile() {
  const { userAgent, maxTouchPoints } = navigator;
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

// Safari on iPhone says so with `standalone`, the others with the display mode.
function isInstalledApp() {
  return (
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches
  );
}

function currentWay(): InstallWay | undefined {
  if (installed || dismissed || isInstalledApp()) return undefined;
  if (offer) return 'button';
  return isAppleMobile() ? 'share' : undefined;
}

function install() {
  const current = offer;
  // The browser lets each offer be used once. It makes another if the person may still install.
  offer = undefined;
  changed();
  current?.prompt().catch(() => {});
}

function dismiss() {
  dismissed = true;
  try {
    localStorage.setItem(INSTALL_DISMISSED_KEY, 'yes');
  } catch {
    // Dismissed until the app is opened again.
  }
  changed();
}

/** How to offer the installation, if at all, and what the banner's buttons do. */
export function useInstall() {
  const [way, setWay] = useState(currentWay);
  useLayoutEffect(() => {
    const listener = () => setWay(currentWay());
    listeners.add(listener);
    // The offer may have arrived between the first render and now.
    listener();
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return { way, install, dismiss };
}

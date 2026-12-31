import type { ComponentChildren, Ref } from 'preact';
import { Icon } from './icon.tsx';

type Props = {
  title: string;
  /** Set where the name is a button that opens a sheet. */
  onTitle?: (() => void) | undefined;
  titleRef?: Ref<HTMLButtonElement>;
  /** Read for the arrow. */
  backLabel: string;
  /** Absent on the top-level screens, which have no arrow. */
  onBack?: (() => void) | undefined;
  /** Read for the pencil. */
  editLabel?: string | undefined;
  /** Absent on the screens that have no pencil. */
  onEdit?: (() => void) | undefined;
  /** Read for the gear. */
  settingsLabel: string;
  /** Absent on the screens that have no gear. */
  onSettings?: (() => void) | undefined;
  /** A control for what the screen is about, at the far end. */
  action?: ComponentChildren;
};

export function TopBar({ title, backLabel, onBack, settingsLabel, onSettings, ...props }: Props) {
  return (
    <header class="top-bar">
      {onBack && (
        <button type="button" class="icon-button back" aria-label={backLabel} onClick={onBack}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path d="M20 12H5m6-7-7 7 7 7" />
          </svg>
        </button>
      )}
      <h1 tabIndex={-1}>
        {props.onTitle ? (
          <button
            ref={props.titleRef}
            type="button"
            class="title-button"
            aria-haspopup="dialog"
            onClick={props.onTitle}
          >
            <span>{title}</span>
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        ) : (
          title
        )}
      </h1>
      {props.onEdit && (
        <button
          type="button"
          class="icon-button edit-title"
          aria-label={props.editLabel}
          onClick={props.onEdit}
        >
          <Icon name="edit" />
        </button>
      )}
      {onSettings && (
        <button
          type="button"
          class="icon-button settings"
          aria-label={settingsLabel}
          onClick={onSettings}
        >
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path d="M10.1 4.8 10.6 2.1 13.4 2.1 13.9 4.8 15.8 5.5 18 4 20 6 18.5 8.2 19.2 10.1 21.9 10.6 21.9 13.4 19.2 13.9 18.5 15.7 20 18 18 20 15.8 18.5 13.9 19.2 13.4 21.9 10.6 21.9 10.1 19.2 8.2 18.5 6 20 4 18 5.5 15.8 4.8 13.9 2.1 13.4 2.1 10.6 4.8 10.1 5.5 8.2 4 6 6 4 8.2 5.5z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>
      )}
      {props.action}
    </header>
  );
}

/** Takes a screen reader, and the view, to the name of the screen. */
export function focusTitle() {
  document.querySelector<HTMLElement>('.top-bar h1')?.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

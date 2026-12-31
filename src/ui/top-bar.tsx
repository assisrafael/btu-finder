type Props = {
  title: string;
  /** Read for the arrow. */
  backLabel: string;
  /** Absent on the top-level screens, which have no arrow. */
  onBack?: (() => void) | undefined;
};

export function TopBar({ title, backLabel, onBack }: Props) {
  return (
    <header class="top-bar">
      {onBack && (
        <button type="button" class="back" aria-label={backLabel} onClick={onBack}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path d="M20 12H5m6-7-7 7 7 7" />
          </svg>
        </button>
      )}
      <h1 tabIndex={-1}>{title}</h1>
    </header>
  );
}

/** Takes a screen reader, and the view, to the name of the screen. */
export function focusTitle() {
  document.querySelector<HTMLElement>('.top-bar h1')?.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

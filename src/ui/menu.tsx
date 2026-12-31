import type { ComponentChildren, Ref } from 'preact';
import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';

type ButtonProps = {
  /** Read for the three dots. */
  label: string;
  onClick: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
};

/** The "⋯" button that opens an item's menu. */
export function MenuButton({ label, onClick, buttonRef }: ButtonProps) {
  return (
    <button
      ref={buttonRef}
      type="button"
      class="icon-button menu-button"
      aria-label={label}
      aria-haspopup="dialog"
      onClick={onClick}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path d="M5 12h.01M12 12h.01M19 12h.01" />
      </svg>
    </button>
  );
}

/** Whether a menu is shown, and the button that opens it, which takes the focus back on closing. */
export function useMenu() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(open);

  useLayoutEffect(() => {
    if (wasOpen.current && !open) button.current?.focus();
    wasOpen.current = open;
  }, [open]);

  return { open, button, show: () => setOpen(true), close: () => setOpen(false) };
}

type Props = {
  title: string;
  closeLabel: string;
  /** Called by the close button, Escape and a tap outside. */
  onClose: () => void;
  /** Changes when the contents are replaced, to move the focus to the new ones. */
  step?: string;
  children: ComponentChildren;
};

/** A sheet at the bottom of the screen, over an inert page. It is shown while it is rendered. */
export function Menu({ title, closeLabel, onClose, step, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  useLayoutEffect(() => {
    dialog.current!.querySelector<HTMLElement>('.menu-body :is(input, button)')?.focus();
  }, [step]);

  return (
    <dialog
      ref={dialog}
      class="menu"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={onClose}
      // The panel fills the dialog: a click on the dialog itself is one outside it.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div class="menu-panel">
        <h2 id={titleId} class="card-title">
          {title}
        </h2>
        <div class="menu-body">
          {children}
          <button type="button" class="button button-secondary" onClick={onClose}>
            {closeLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}

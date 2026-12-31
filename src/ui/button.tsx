import type { ComponentChildren } from 'preact';

type Props = {
  /** `primary` is the screen's main action (filled); `secondary` is outlined. */
  variant?: 'primary' | 'secondary';
  /** `submit` sends the form the button is in. */
  type?: 'button' | 'submit';
  onClick?: () => void;
  /** Read instead of the text, to tell apart buttons with the same one. */
  label?: string;
  children: ComponentChildren;
};

export function Button({ variant = 'primary', type = 'button', onClick, label, children }: Props) {
  return (
    <button type={type} class={`button button-${variant}`} onClick={onClick} aria-label={label}>
      {children}
    </button>
  );
}

/** Holds a screen's buttons at the bottom of the screen. */
export function Actions({ children }: { children: ComponentChildren }) {
  return <div class="actions">{children}</div>;
}

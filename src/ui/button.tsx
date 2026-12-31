import type { ComponentChildren } from 'preact';

type Props = {
  /** `primary` is the screen's main action (filled); `secondary` is outlined. */
  variant?: 'primary' | 'secondary';
  onClick?: () => void;
  children: ComponentChildren;
};

export function Button({ variant = 'primary', onClick, children }: Props) {
  return (
    <button type="button" class={`button button-${variant}`} onClick={onClick}>
      {children}
    </button>
  );
}

/** Holds a screen's buttons at the bottom of the screen. */
export function Actions({ children }: { children: ComponentChildren }) {
  return <div class="actions">{children}</div>;
}

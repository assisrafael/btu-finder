import type { ComponentChildren, Ref } from 'preact';
import { Icon, type IconName } from './icon.tsx';

type Props = {
  /** `primary` is the screen's main action (filled); `secondary` is outlined. */
  variant?: 'primary' | 'secondary';
  /** Drawn before the text. */
  icon?: IconName;
  /** Set on an action that deletes, shown in the error colour. */
  danger?: boolean;
  /** `submit` sends the form the button is in. */
  type?: 'button' | 'submit';
  onClick?: () => void;
  /** Read instead of the text, to tell apart buttons with the same one. */
  label?: string;
  /** The id of the form a `submit` button sends, when it stands outside it. */
  form?: string;
  /** The id of what says more about the button. */
  describedBy?: string;
  buttonRef?: Ref<HTMLButtonElement>;
  children: ComponentChildren;
};

export function Button({
  variant = 'primary',
  icon,
  danger,
  type = 'button',
  onClick,
  label,
  form,
  describedBy,
  buttonRef,
  children,
}: Props) {
  return (
    <button
      ref={buttonRef}
      type={type}
      class={`button button-${variant}${danger ? ' button-danger' : ''}`}
      onClick={onClick}
      aria-label={label}
      form={form}
      aria-describedby={describedBy}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

/** Holds a screen's buttons at the bottom of the screen. */
export function Actions({ children }: { children: ComponentChildren }) {
  return <div class="actions">{children}</div>;
}

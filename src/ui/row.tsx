import type { ComponentChildren } from 'preact';
import { Icon, type IconName } from './icon.tsx';

type Props = {
  /** Drawn before the text. */
  icon: IconName;
  onClick: () => void;
  /** Added to the row's own class. */
  class?: string;
  /** Marks the row of what is already on screen. */
  current?: boolean;
  /** Where the focus goes when the sheet the row is in opens. */
  focus?: boolean;
  /** Shown between the text and the arrow. */
  trailing?: ComponentChildren;
  children: ComponentChildren;
};

/** A row that opens something: a drawing, what it is and an arrow, inside an outline. */
export function Row({ icon, onClick, current, focus, trailing, children, ...props }: Props) {
  return (
    <button
      type="button"
      class={props.class ? `row ${props.class}` : 'row'}
      aria-current={current ? 'true' : undefined}
      data-focus={focus || undefined}
      onClick={onClick}
    >
      <Icon name={icon} />
      <span class="row-text">{children}</span>
      {trailing}
      <Icon name="next" />
    </button>
  );
}

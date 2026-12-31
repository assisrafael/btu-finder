import type { ComponentChildren } from 'preact';

type Props = {
  /** `soft` for summaries, `hero` for the gradient result card. */
  tone?: 'surface' | 'soft' | 'hero';
  children: ComponentChildren;
};

export function Card({ tone = 'surface', children }: Props) {
  return <section class={`card card-${tone}`}>{children}</section>;
}

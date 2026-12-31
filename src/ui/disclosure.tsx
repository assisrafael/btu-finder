import type { ComponentChildren } from 'preact';

type Props = {
  title: string;
  /** The short answer, read in the header while the section is closed. */
  answer: string;
  children: ComponentChildren;
};

/**
 * A section that starts closed. The browser keeps whether it is open, so it stays open while what
 * is inside changes, and what is inside is kept while it is closed.
 */
export function Disclosure({ title, answer, children }: Props) {
  return (
    <details class="card card-surface disclosure">
      <summary>
        <span class="disclosure-head">
          <h2 class="card-title">{title}</h2>
          <span class="disclosure-answer">{answer}</span>
        </span>
      </summary>
      <div class="disclosure-body">{children}</div>
    </details>
  );
}

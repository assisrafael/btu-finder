import type { ComponentChildren } from 'preact';

type Props<Id extends string> = {
  label: string;
  tabs: readonly { id: Id; name: string; icon: ComponentChildren }[];
  current: Id;
  onSelect: (id: Id) => void;
};

/** Moves between the top-level screens. */
export function Tabs<Id extends string>({ label, tabs, current, onSelect }: Props<Id>) {
  return (
    <nav class="tabs" aria-label={label}>
      {tabs.map(({ id, name, icon }) => (
        <button
          key={id}
          type="button"
          class="tab"
          aria-current={id === current ? 'page' : undefined}
          onClick={() => onSelect(id)}
        >
          <span class="tab-icon">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              {icon}
            </svg>
          </span>
          {name}
        </button>
      ))}
    </nav>
  );
}

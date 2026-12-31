type Props<Id extends string> = {
  label: string;
  tabs: readonly { id: Id; name: string }[];
  current: Id;
  onSelect: (id: Id) => void;
};

/** Moves between the top-level screens. */
export function Tabs<Id extends string>({ label, tabs, current, onSelect }: Props<Id>) {
  return (
    <nav class="tabs" aria-label={label}>
      {tabs.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          class="tab"
          aria-current={id === current ? 'page' : undefined}
          onClick={() => onSelect(id)}
        >
          {name}
        </button>
      ))}
    </nav>
  );
}

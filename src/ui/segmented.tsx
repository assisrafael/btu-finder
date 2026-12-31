import { useId } from 'preact/hooks';

type Props<T extends string> = {
  legend: string;
  options: readonly { value: T; label: string; lang?: string }[];
  value: T;
  onChange: (value: T) => void;
  /** `column` for long labels, `grid` for many short ones. */
  layout?: 'row' | 'column' | 'grid';
};

/** One choice out of a few, as a row of pills. Radio buttons underneath, so arrow keys work. */
export function Segmented<T extends string>({
  legend,
  options,
  value,
  onChange,
  layout = 'row',
}: Props<T>) {
  const name = useId();
  return (
    <fieldset class="segmented">
      <legend>{legend}</legend>
      <div class={`segments segments-${layout}`}>
        {options.map((option) => (
          <label key={option.value} class="segment">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span lang={option.lang}>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

import { useId } from 'preact/hooks';

type Props<T extends string> = {
  legend: string;
  hint: string;
  options: readonly { value: T; label: string }[];
  values: readonly T[];
  /** The chosen values, in the order of the options. */
  onChange: (values: T[]) => void;
  /** Shown under the pills, which are then marked invalid. */
  error?: string | undefined;
};

/** Any number of choices, as a grid of pills. Checkboxes underneath. */
export function Checks<T extends string>({
  legend,
  hint,
  options,
  values,
  onChange,
  error,
}: Props<T>) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  return (
    <fieldset class="segmented" aria-describedby={error ? `${hintId} ${errorId}` : hintId}>
      <legend>{legend}</legend>
      <p class="result-note" id={hintId}>
        {hint}
      </p>
      <div class="segments segments-grid">
        {options.map((option) => (
          <label key={option.value} class="segment">
            <input
              type="checkbox"
              value={option.value}
              checked={values.includes(option.value)}
              aria-invalid={error ? 'true' : undefined}
              onChange={(event) => {
                const { checked } = event.currentTarget;
                onChange(
                  options
                    .map(({ value }) => value)
                    .filter((value) => (value === option.value ? checked : values.includes(value))),
                );
              }}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      {error && (
        <p class="field-error" id={errorId}>
          {error}
        </p>
      )}
    </fieldset>
  );
}

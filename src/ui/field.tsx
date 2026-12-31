import { useId } from 'preact/hooks';

type Props = {
  label: string;
  value: string;
  onInput: (value: string) => void;
  /** Called when an edited input is left or submitted. */
  onCommit?: (value: string) => void;
  inputMode?: 'text' | 'numeric' | 'decimal';
  /** Shown under the input, which is then marked invalid. */
  error?: string;
};

export function Field({ label, value, onInput, onCommit, inputMode = 'text', error }: Props) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div class="field">
      <label for={id}>{label}</label>
      <input
        id={id}
        type="text"
        inputMode={inputMode}
        value={value}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        onInput={(event) => onInput(event.currentTarget.value)}
        onChange={(event) => onCommit?.(event.currentTarget.value)}
      />
      {error && (
        <p class="field-error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

import { useRef, useState } from 'preact/hooks';
import { DEFAULT_COST_INPUTS, type CostInputs, estimateRunningCost } from './calc/cost.ts';
import type { Size } from './calc/sizes.ts';
import { costMessages } from './cost.messages.ts';
import { useLanguage, useMessages } from './i18n.tsx';
import { formatNumber, parseNumber, toInputText, translateNumber } from './numbers.ts';
import type { Room } from './room.ts';
import { Disclosure } from './ui/disclosure.tsx';
import { Field } from './ui/field.tsx';

// One price for the device, whatever the room. Stored as a plain number, so it reads the same in
// both languages; the version is for a later change of what is stored.
export const PRICE_KEY = 'btu-finder:price:v1';

// The calculation decides what a possible price is.
export const isPossiblePrice = (price: number) =>
  estimateRunningCost(9000, { price }).status === 'estimated';

// Storage may be blocked or full: the app then works and forgets the price.
export function loadPrice(): number {
  try {
    const price = Number(localStorage.getItem(PRICE_KEY) ?? NaN);
    if (isPossiblePrice(price)) return price;
  } catch {
    // Nothing remembered.
  }
  return DEFAULT_COST_INPUTS.price;
}

function savePrice(price: number) {
  try {
    localStorage.setItem(PRICE_KEY, String(price));
  } catch {
    // Not remembered.
  }
}

type Props = {
  size: Size;
  /** Holds the hours and days of use, which belong to the room. */
  room: Room;
  onChange: (room: Room) => void;
};

/** Monthly electricity use and cost, inverter against conventional. */
export function Cost({ size, room, onChange }: Props) {
  const { language } = useLanguage();
  const text = useMessages(costMessages);
  // As typed, with the language it was typed in, so that it keeps its meaning in the other one.
  const [typed, setTyped] = useState(() => ({
    text: toInputText(loadPrice(), language),
    language,
  }));
  // The price the field held when it was last left.
  const committed = useRef<number | undefined>(undefined);
  committed.current ??= loadPrice();

  const price = translateNumber(typed.text, typed.language, language);
  const hoursPerDay = room.hoursPerDay ?? toInputText(DEFAULT_COST_INPUTS.hoursPerDay, language);
  const daysPerMonth = room.daysPerMonth ?? toInputText(DEFAULT_COST_INPUTS.daysPerMonth, language);

  // An empty or unreadable field is refused: `undefined` would take the default instead.
  const read = (value: string) => parseNumber(value, language) ?? NaN;
  const result = estimateRunningCost(size, {
    price: read(price),
    hoursPerDay: read(hoursPerDay),
    daysPerMonth: read(daysPerMonth),
  });
  const error = (field: keyof CostInputs) =>
    result.status === 'refused' && result.fields.includes(field)
      ? text[`${field}Invalid`]
      : undefined;

  function typePrice(next: string) {
    setTyped({ text: next, language });
    // Saved while typing, as the app may be closed with the field still focused.
    const value = read(next);
    if (isPossiblePrice(value)) savePrice(value);
  }

  // On leaving the field, an impossible entry gives back the price from before the editing:
  // its first characters may have been saved, as 5 is on the way to 50.
  function commitPrice(next: string) {
    const value = read(next);
    if (isPossiblePrice(value)) committed.current = value;
    savePrice(committed.current!);
  }

  const money = new Intl.NumberFormat(language, { style: 'currency', currency: 'BRL' });

  // The header rounds to whole reais; under one real, cents keep it from reading as zero.
  function answer() {
    if (result.status !== 'estimated') return text.checkEntries;
    const lowest = Math.min(result.inverter.cost, result.conventional.cost);
    const rounded =
      lowest < 1
        ? money
        : new Intl.NumberFormat(language, {
            style: 'currency',
            currency: 'BRL',
            maximumFractionDigits: 0,
          });
    return text.from.replace('{cost}', rounded.format(lowest));
  }

  return (
    <Disclosure title={text.title} answer={answer()}>
      <Field
        label={text.price}
        value={price}
        onInput={typePrice}
        onCommit={commitPrice}
        inputMode="decimal"
        error={error('price')}
      />
      <Field
        label={text.hoursPerDay}
        value={hoursPerDay}
        onInput={(next) => onChange({ ...room, hoursPerDay: next })}
        inputMode="numeric"
        error={error('hoursPerDay')}
      />
      <Field
        label={text.daysPerMonth}
        value={daysPerMonth}
        onInput={(next) => onChange({ ...room, daysPerMonth: next })}
        inputMode="numeric"
        error={error('daysPerMonth')}
      />
      {result.status === 'estimated' && (
        <table class="cost-table">
          <thead>
            <tr>
              <th scope="col">{text.inverter}</th>
              <th scope="col">{text.conventional}</th>
            </tr>
          </thead>
          {/* Each measure's name has a line of its own, so that the two kinds get the whole width. */}
          <tbody>
            <tr>
              <th scope="rowgroup" colSpan={2}>
                {text.use}
              </th>
            </tr>
            <tr>
              <td>{formatNumber(result.inverter.useKwh, language)}</td>
              <td>{formatNumber(result.conventional.useKwh, language)}</td>
            </tr>
          </tbody>
          <tbody>
            <tr>
              <th scope="rowgroup" colSpan={2}>
                {text.cost}
              </th>
            </tr>
            <tr>
              <td>{money.format(result.inverter.cost)}</td>
              <td>{money.format(result.conventional.cost)}</td>
            </tr>
          </tbody>
        </table>
      )}
      <p class="result-note">{text.estimate}</p>
    </Disclosure>
  );
}

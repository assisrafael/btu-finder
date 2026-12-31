import { DEFAULT_VOLTAGE, suggestCircuit, VOLTAGES } from './calc/electrical.ts';
import type { Size } from './calc/sizes.ts';
import { electricalMessages } from './electrical.messages.ts';
import { useLanguage, useMessages } from './i18n.tsx';
import { formatNumber } from './numbers.ts';
import type { Room } from './room.ts';
import { Disclosure } from './ui/disclosure.tsx';
import { Segmented } from './ui/segmented.tsx';

const OPTIONS = VOLTAGES.map((voltage) => ({
  value: `${voltage}` as const,
  // A non-breaking space: the unit stays with its number on a narrow phone.
  label: `${voltage}\u00a0V`,
}));

type Props = {
  size: Size;
  /** Holds the chosen voltage. */
  room: Room;
  onChange: (room: Room) => void;
};

/** Typical breaker and wire for the recommended size, at the chosen voltage. */
export function Electrical({ size, room, onChange }: Props) {
  const { language } = useLanguage();
  const text = useMessages(electricalMessages);
  const voltage = room.voltage ?? DEFAULT_VOLTAGE;
  const guidance = suggestCircuit(size, voltage);

  // Non-breaking spaces keep each unit with its number.
  const answer =
    guidance.status === 'suggested'
      ? [
          `${voltage}\u00a0V`,
          `${formatNumber(guidance.breakerAmps, language)}\u00a0A`,
          `${formatNumber(guidance.wireMm2, language)}\u00a0mm²`,
        ].join(' · ')
      : text.noFigure;

  return (
    <Disclosure title={text.title} answer={answer}>
      <div class="voltage">
        <Segmented
          legend={text.voltage}
          options={OPTIONS}
          value={`${voltage}`}
          onChange={(next) =>
            onChange({ ...room, voltage: VOLTAGES.find((option) => `${option}` === next) })
          }
        />
      </div>
      <p class="result-note">{text.phases[voltage]}</p>
      {guidance.status === 'suggested' ? (
        <>
          <dl class="circuit">
            <div>
              <dt>{text.breaker}</dt>
              <dd>{formatNumber(guidance.breakerAmps, language)} A</dd>
            </div>
            <div>
              <dt>{text.wire}</dt>
              <dd>{formatNumber(guidance.wireMm2, language)} mm²</dd>
            </div>
          </dl>
          <p class="result-note">{text.ownCircuit}</p>
        </>
      ) : (
        <p class="circuit-missing">{text.notAvailable}</p>
      )}
      <p class="circuit-warning">{text.warning}</p>
    </Disclosure>
  );
}

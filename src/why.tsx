import { useLanguage, useMessages } from './i18n.tsx';
import { formatNumber } from './numbers.ts';
import { resultMessages } from './result.messages.ts';
import type { FactorId } from './room.ts';
import { Disclosure } from './ui/disclosure.tsx';

type Props = {
  factors: readonly { id: FactorId; btuh: number }[];
  /** The sum of the factors. */
  total: number;
};

/** One row per factor: its amount, and a bar as long as its share of the need. */
export function Why({ factors, total }: Props) {
  const { language } = useLanguage();
  const text = useMessages(resultMessages);

  return (
    <Disclosure
      title={text.why}
      answer={`${text.need}: ${formatNumber(total, language)}\u00a0BTU/h`}
    >
      <ul class="factors">
        {factors.map(({ id, btuh }) => (
          <li key={id}>
            <div class="factor">
              <span>{text.factors[id]}</span>
              <span class="factor-amount">{formatNumber(btuh, language)} BTU/h</span>
            </div>
            <div class="bar" aria-hidden="true">
              <div style={{ width: `${(btuh / total) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Disclosure>
  );
}

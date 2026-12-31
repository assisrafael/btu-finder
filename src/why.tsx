import { useLanguage, useMessages } from './i18n.tsx';
import { formatNumber } from './numbers.ts';
import { resultMessages } from './result.messages.ts';
import type { FactorId } from './room.ts';
import { Card } from './ui/card.tsx';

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
    <Card>
      <h2 class="card-title">{text.why}</h2>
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
    </Card>
  );
}

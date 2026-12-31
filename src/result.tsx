import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Size } from './calc/sizes.ts';
import { Cost } from './cost.tsx';
import { Electrical } from './electrical.tsx';
import { useLanguage, useMessages } from './i18n.tsx';
import { formatNumber } from './numbers.ts';
import { reportMessages } from './report.messages.ts';
import { resultMessages } from './result.messages.ts';
import type { FactorId, Room } from './room.ts';
import { Actions, Button } from './ui/button.tsx';
import { Card } from './ui/card.tsx';
import { Why } from './why.tsx';

type Props = {
  total: number;
  /** `null` when the total is above the largest size. */
  size: Size | null;
  factors: readonly { id: FactorId; btuh: number }[];
  room: Room;
  onRoomChange: (room: Room) => void;
  onBack: () => void;
  onReport: () => void;
  /** Absent when the room is already at the detailed level. */
  onRefine?: (() => void) | undefined;
  /** Shown after the figures, above the buttons. */
  children?: ComponentChildren;
};

export function Result({
  total,
  size,
  factors,
  room,
  onRoomChange,
  onBack,
  onReport,
  onRefine,
  children,
}: Props) {
  const { language } = useLanguage();
  const text = useMessages(resultMessages);
  const reportText = useMessages(reportMessages);
  const heading = useRef<HTMLHeadingElement>(null);
  const need = `${text.need}: ${formatNumber(total, language)} BTU/h`;

  // The form is gone: take a screen reader, and the view, to the answer.
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <Card tone="hero">
        <h2 ref={heading} tabIndex={-1} class="result-title">
          {size === null ? text.tooLarge : text.buy}
        </h2>
        {size === null ? (
          <>
            <p class="result-need">{need}</p>
            <p class="result-note">{text.tooLargeExplanation}</p>
          </>
        ) : (
          <>
            <p class="result-size">
              <strong>{formatNumber(size, language)}</strong> BTU/h
            </p>
            <p class="result-need">{need}</p>
          </>
        )}
        <p class="result-note">{text.estimate}</p>
      </Card>
      <Why factors={factors} total={total} />
      {size !== null && (
        <>
          <Cost size={size} room={room} onChange={onRoomChange} />
          <Electrical size={size} room={room} onChange={onRoomChange} />
        </>
      )}
      {children}
      <Actions>
        {onRefine && <Button onClick={onRefine}>{text.refine}</Button>}
        <Button variant="secondary" onClick={onReport}>
          {reportText.open}
        </Button>
        <Button variant="secondary" onClick={onBack}>
          {text.back}
        </Button>
      </Actions>
    </>
  );
}

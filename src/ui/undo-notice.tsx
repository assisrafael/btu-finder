import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import { Button } from './button.tsx';

export type UndoOffer = {
  /** What was done. */
  message: string;
  onUndo: () => void;
};

/**
 * Offers to take back the last change. It stays in the page while there is nothing to offer, so
 * that a screen reader announces the message when it appears.
 */
export function UndoNotice({ offer, undoLabel }: { offer?: UndoOffer; undoLabel: string }) {
  const messageId = useId();
  const region = useRef<HTMLDivElement>(null);

  // What was pressed is often gone with what it removed: the way back takes the focus.
  useLayoutEffect(() => {
    region.current?.querySelector('button')?.focus({ preventScroll: true });
  }, [offer?.onUndo]);

  return (
    <div ref={region} class="undo-region" role="status">
      {offer && (
        <div class="notice undo-offer">
          <p id={messageId}>{offer.message}</p>
          <Button variant="secondary" describedBy={messageId} onClick={offer.onUndo}>
            {undoLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

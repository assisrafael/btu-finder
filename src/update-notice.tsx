import { useMessages } from './i18n.tsx';
import { Button } from './ui/button.tsx';
import { Card } from './ui/card.tsx';
import { updateMessages } from './update.messages.ts';
import { useNewVersion } from './update.ts';

/** Offers to load a newer version of the app; nothing reloads until the button is pressed. */
export function UpdateNotice() {
  const text = useMessages(updateMessages);
  const newVersion = useNewVersion();
  return (
    <div class="update-region" aria-live="polite">
      {newVersion && (
        <Card tone="soft">
          <p>{text.newVersion}</p>
          <Button variant="secondary" onClick={() => window.location.reload()}>
            {text.load}
          </Button>
        </Card>
      )}
    </div>
  );
}

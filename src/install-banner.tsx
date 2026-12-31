import { useMessages } from './i18n.tsx';
import { installMessages } from './install.messages.ts';
import { useInstall } from './install.ts';
import { Button } from './ui/button.tsx';
import { Card } from './ui/card.tsx';
import { focusTitle } from './ui/top-bar.tsx';
import { useNewVersion } from './update.ts';

/** Says the app can be installed. It gives way to the notice of a new version. */
export function InstallBanner() {
  const text = useMessages(installMessages);
  const { way, install, dismiss } = useInstall();
  const newVersion = useNewVersion();
  if (!way || newVersion) return null;

  // The button pressed goes away with the banner.
  const leave = (action: () => void) => () => {
    action();
    focusTitle();
  };

  return (
    <Card tone="soft">
      <h2 class="card-title">{text.title}</h2>
      {way === 'share' && <p class="install-how">{text.share}</p>}
      <div class="install-actions">
        {way === 'button' && <Button onClick={leave(install)}>{text.install}</Button>}
        <Button variant="secondary" onClick={leave(dismiss)}>
          {text.dismiss}
        </Button>
      </div>
    </Card>
  );
}

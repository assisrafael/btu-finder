// Saving what is kept on the device to a file, and bringing it back. Nothing is sent anywhere.
import { useId, useRef, useState } from 'preact/hooks';
import { backupMessages } from './backup.messages.ts';
import { createBackup, readBackup, restoreBackup, type BackupData } from './backup.storage.ts';
import { useMessages } from './i18n.tsx';
import { roomsMessages } from './rooms.messages.ts';
import { Button } from './ui/button.tsx';
import { Card } from './ui/card.tsx';
import { Menu, useMenu } from './ui/menu.tsx';

/** Far more than the app can store, so a larger file is something else and is not read. */
const LARGEST = 10_000_000;

function fileName(): string {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, '0');
  return `btu-finder-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.json`;
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Not at once: some browsers read the file only after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

type Message =
  | { saved: string; partial: boolean }
  | { error: 'unsaved' | 'invalid' | 'version' | 'failed' };

export function BackupCard() {
  const text = useMessages(backupMessages);
  const { cancel } = useMessages(roomsMessages);
  const input = useRef<HTMLInputElement>(null);
  const confirmation = useMenu();
  const warningId = useId();
  const [message, setMessage] = useState<Message>();
  // The data of the chosen file, while waiting for the answer.
  const [chosen, setChosen] = useState<BackupData>();

  function save() {
    let backup: ReturnType<typeof createBackup>;
    try {
      backup = createBackup();
    } catch {
      // Storage is blocked.
    }
    if (!backup) {
      setMessage({ error: 'unsaved' });
      return;
    }
    const name = fileName();
    download(name, backup.text);
    setMessage({ saved: name, partial: backup.partial });
  }

  async function choose(field: HTMLInputElement) {
    const file = field.files?.[0];
    // Emptied, so that choosing the same file again is noticed.
    field.value = '';
    if (!file) return;
    setMessage(undefined);
    let result: ReturnType<typeof readBackup> = 'invalid';
    try {
      if (file.size <= LARGEST) result = readBackup(await file.text());
    } catch {
      // A file that cannot be read is refused like a damaged one.
    }
    if (typeof result === 'string') setMessage({ error: result });
    else {
      setChosen(result);
      confirmation.show();
    }
  }

  function restore(data: BackupData) {
    confirmation.close();
    // Loading the page again is what makes every screen read the restored data.
    if (restoreBackup(data)) window.location.reload();
    else setMessage({ error: 'failed' });
  }

  return (
    <Card>
      <h2 class="card-title">{text.title}</h2>
      <p class="notice">{text.about}</p>
      <Button variant="secondary" icon="download" onClick={save}>
        {text.save}
      </Button>
      <Button
        variant="secondary"
        icon="upload"
        buttonRef={confirmation.button}
        onClick={() => input.current!.click()}
      >
        {text.restore}
      </Button>
      {/* No `accept`: some Android file pickers would then grey out the backup itself. */}
      <input
        ref={input}
        type="file"
        hidden
        onChange={(event) => void choose(event.currentTarget)}
      />
      {/* Stays while empty, so that a screen reader announces the message. */}
      <div role="status">
        {message && 'saved' in message && (
          <>
            <p class="result-note">{text.saved(message.saved)}</p>
            {message.partial && <p class="result-note">{text.partial}</p>}
          </>
        )}
      </div>
      {message && 'error' in message && (
        <p class="notice save-failed" role="alert">
          {text[message.error]}
        </p>
      )}
      {confirmation.open && chosen && (
        <Menu title={text.question} closeLabel={cancel} onClose={confirmation.close} focusClose>
          <p id={warningId} class="notice">
            {text.warning}
          </p>
          <Button
            variant="secondary"
            icon="upload"
            danger
            describedBy={warningId}
            onClick={() => restore(chosen)}
          >
            {text.replace}
          </Button>
        </Menu>
      )}
    </Card>
  );
}

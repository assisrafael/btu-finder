import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useLanguage, useMessages } from './i18n.tsx';
import { formatNumber, parseNumber } from './numbers.ts';
import { roomResult } from './room.ts';
import { roomsMessages } from './rooms.messages.ts';
import type { SavedJob, SavedRoom } from './rooms.storage.ts';
import { Button } from './ui/button.tsx';
import { Card } from './ui/card.tsx';
import { Field } from './ui/field.tsx';
import { Menu, MenuButton } from './ui/menu.tsx';
import { focusTitle } from './ui/top-bar.tsx';

type ListProps = {
  rooms: readonly SavedRoom[];
  jobs: readonly SavedJob[];
  unreadable: boolean;
  /** Set when coming back to the list, to take a screen reader and the view to it. */
  focus: boolean;
  onOpen: (saved: SavedRoom) => void;
  onRename: (id: string, name: string) => void;
  /** `undefined` takes the room out of its job. */
  onMove: (id: string, jobId: string | undefined) => void;
  onRemove: (saved: SavedRoom) => void;
};

/** The first screen: the rooms saved on this device. */
export function RoomList({ rooms, unreadable, focus, ...actions }: ListProps) {
  const text = useMessages(roomsMessages);

  useLayoutEffect(() => {
    if (focus) focusTitle();
  }, []);

  return (
    <>
      {unreadable && <p class="notice">{text.unreadable}</p>}
      {rooms.length === 0 && !unreadable && <p class="list-empty">{text.empty}</p>}
      {rooms.length > 0 && (
        <ul class="rooms">
          {rooms.map((saved) => (
            <li key={saved.id}>
              <RoomItem saved={saved} {...actions} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

type ItemProps = Omit<ListProps, 'rooms' | 'unreadable' | 'focus'> & { saved: SavedRoom };

/** A room as a card that opens it, with a menu of what else can be done with it. */
function RoomItem({ saved, onOpen, ...actions }: ItemProps) {
  const { language } = useLanguage();
  const text = useMessages(roomsMessages);
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(open);

  // The menu is gone: back to the button that opened it.
  useLayoutEffect(() => {
    if (wasOpen.current && !open) button.current?.focus();
    wasOpen.current = open;
  }, [open]);

  const result = roomResult(saved.room, saved.language);
  const area = parseNumber(saved.room.area, saved.language);
  const capacity = !result.ok
    ? text.incomplete
    : result.size === null
      ? text.tooLarge
      : `${formatNumber(result.size, language)} BTU/h`;
  const details = [
    area === undefined ? undefined : `${formatNumber(area, language)} m²`,
    capacity,
  ].filter(Boolean);

  return (
    <>
      <section class="card card-surface room-card">
        <div class="room-card-text">
          <h3 class="room-name">
            <button
              type="button"
              class="room-open"
              data-room={saved.id}
              onClick={() => onOpen(saved)}
            >
              {saved.name}
            </button>
          </h3>
          <p class="room-details">{details.join(' · ')}</p>
        </div>
        <MenuButton
          buttonRef={button}
          label={`${text.options}: ${saved.name}`}
          onClick={() => setOpen(true)}
        />
      </section>
      {open && <RoomMenu saved={saved} {...actions} onClose={() => setOpen(false)} />}
    </>
  );
}

type MenuProps = Omit<ItemProps, 'onOpen'> & { onClose: () => void };

function RoomMenu({ saved, jobs, onRename, onMove, onRemove, onClose }: MenuProps) {
  const text = useMessages(roomsMessages);
  const [step, setStep] = useState<'actions' | 'rename' | 'job'>('actions');
  const [name, setName] = useState(saved.name);
  const [missing, setMissing] = useState(false);
  const job = jobs.find((other) => other.id === saved.jobId);

  function move(jobId: string | undefined) {
    onMove(saved.id, jobId);
    onClose();
  }

  return (
    <Menu title={saved.name} closeLabel={text.close} onClose={onClose} step={step}>
      {step === 'actions' && (
        <>
          {job && (
            <p class="room-details">
              {text.inJob}: {job.name}
            </p>
          )}
          <Button variant="secondary" onClick={() => setStep('rename')}>
            {text.rename}
          </Button>
          {job ? (
            <Button variant="secondary" onClick={() => move(undefined)}>
              {text.takeOut}
            </Button>
          ) : jobs.length > 0 ? (
            <Button variant="secondary" onClick={() => setStep('job')}>
              {text.addToJob}
            </Button>
          ) : (
            <p class="notice">{text.noJobs}</p>
          )}
          <Button variant="secondary" onClick={() => onRemove(saved)}>
            {text.remove}
          </Button>
        </>
      )}
      {step === 'rename' && (
        <form
          class="room-item"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim() === '') {
              setMissing(true);
              return;
            }
            onRename(saved.id, name.trim());
            onClose();
          }}
        >
          <Field
            label={text.name}
            value={name}
            onInput={setName}
            error={missing && name.trim() === '' ? text.nameMissing : undefined}
          />
          <Button type="submit">{text.saveName}</Button>
        </form>
      )}
      {step === 'job' &&
        jobs.map((other) => (
          <Button key={other.id} variant="secondary" onClick={() => move(other.id)}>
            {other.name}
          </Button>
        ))}
    </Menu>
  );
}

type SaveProps = {
  /** The name the room is saved under, absent while it is not saved. */
  name: string | undefined;
  /** The name being typed, kept by the app while other screens are visited. */
  draft: string;
  onDraft: (name: string) => void;
  onSave: (name: string) => void;
};

/** Names and saves the room on the result. */
export function SaveRoom({ name: savedName, draft, onDraft, onSave }: SaveProps) {
  const text = useMessages(roomsMessages);
  const [missing, setMissing] = useState(false);

  return (
    <Card>
      <h2 class="card-title">{savedName ?? text.saveTitle}</h2>
      {savedName === undefined ? (
        <form
          class="room-item"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (draft.trim() === '') setMissing(true);
            else onSave(draft.trim());
          }}
        >
          <Field
            label={text.name}
            value={draft}
            onInput={onDraft}
            error={missing && draft.trim() === '' ? text.nameMissing : undefined}
          />
          <p class="result-note">{text.deviceOnly}</p>
          <Button type="submit" variant="secondary">
            {text.save}
          </Button>
        </form>
      ) : (
        <p class="result-note">{text.autosaved}</p>
      )}
    </Card>
  );
}

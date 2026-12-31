import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useLanguage, useMessages } from './i18n.tsx';
import { formatNumber, parseNumber } from './numbers.ts';
import { roomResult } from './room.ts';
import { roomsMessages } from './rooms.messages.ts';
import type { SavedJob, SavedRoom } from './rooms.storage.ts';
import { Button } from './ui/button.tsx';
import { Field } from './ui/field.tsx';
import { Menu, MenuButton, useMenu } from './ui/menu.tsx';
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

/** A room in the list of all rooms. */
function RoomItem({ saved, ...actions }: ItemProps) {
  const { language } = useLanguage();
  const text = useMessages(roomsMessages);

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

  return <RoomCard saved={saved} details={details.join(' · ')} {...actions} />;
}

type CardProps = ItemProps & {
  /** The line under the name. */
  details: string;
  /** Shown between the name and the menu button. */
  children?: ComponentChildren;
};

/** A room as a card that opens it, with a menu of what else can be done with it. */
export function RoomCard({ saved, details, children, onOpen, ...actions }: CardProps) {
  const text = useMessages(roomsMessages);
  const menu = useMenu();

  return (
    <>
      <section class="card card-surface room-card">
        <div class="room-card-text">
          <h3 class="room-name">
            <button
              type="button"
              class="room-open"
              data-card={saved.id}
              onClick={() => onOpen(saved)}
            >
              {saved.name}
            </button>
          </h3>
          <p class="room-details">{details}</p>
        </div>
        {children}
        <MenuButton
          buttonRef={menu.button}
          label={`${text.options}: ${saved.name}`}
          onClick={menu.show}
        />
      </section>
      {menu.open && <RoomMenu saved={saved} {...actions} onClose={menu.close} />}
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
          <Button variant="secondary" icon="edit" onClick={() => setStep('rename')}>
            {text.rename}
          </Button>
          {job ? (
            <Button variant="secondary" icon="takeOut" onClick={() => move(undefined)}>
              {text.takeOut}
            </Button>
          ) : jobs.length > 0 ? (
            <Button variant="secondary" icon="addToJob" onClick={() => setStep('job')}>
              {text.addToJob}
            </Button>
          ) : (
            <p class="notice">{text.noJobs}</p>
          )}
          <Button variant="secondary" icon="remove" danger onClick={() => onRemove(saved)}>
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

/** The button that saves the room on the result, asking for its name. Gone once it is saved. */
export function SaveRoom({ name: savedName, draft, onDraft, onSave }: SaveProps) {
  const text = useMessages(roomsMessages);
  const menu = useMenu();
  const [missing, setMissing] = useState(false);
  const wasSaved = useRef(savedName !== undefined);

  // The button is gone once saved: go to the top bar, which now has the room's name.
  useLayoutEffect(() => {
    if (!wasSaved.current && savedName !== undefined) focusTitle();
    wasSaved.current = savedName !== undefined;
  }, [savedName]);

  if (savedName !== undefined) return null;

  return (
    <>
      <Button icon="save" buttonRef={menu.button} onClick={menu.show}>
        {text.save}
      </Button>
      {menu.open && (
        <Menu title={text.saveTitle} closeLabel={text.close} onClose={menu.close}>
          <form
            class="room-item"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (draft.trim() === '') {
                setMissing(true);
                return;
              }
              // Closed even if saving fails, so that the app's warning is in view.
              menu.close();
              onSave(draft.trim());
            }}
          >
            <Field
              label={text.name}
              value={draft}
              onInput={onDraft}
              error={missing && draft.trim() === '' ? text.nameMissing : undefined}
            />
            <p class="result-note">{text.deviceOnly}</p>
            <Button type="submit">{text.saveTitle}</Button>
          </form>
        </Menu>
      )}
    </>
  );
}

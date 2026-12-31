import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useLanguage, useMessages } from './i18n.tsx';
import { formatNumber, parseNumber } from './numbers.ts';
import { roomMessages } from './room.messages.ts';
import { roomResult } from './room.ts';
import { roomsMessages } from './rooms.messages.ts';
import type { SavedRoom } from './rooms.storage.ts';
import { Actions, Button } from './ui/button.tsx';
import { Card } from './ui/card.tsx';
import { Field } from './ui/field.tsx';
import { focusTitle } from './ui/top-bar.tsx';

type ListProps = {
  rooms: readonly SavedRoom[];
  unreadable: boolean;
  /** Set when coming back to the list, to take a screen reader and the view to it. */
  focus: boolean;
  onNew: () => void;
  onOpen: (saved: SavedRoom) => void;
  onRename: (id: string, name: string) => void;
  onRemove: (id: string) => void;
};

/** The first screen: the rooms saved on this device. */
export function RoomList({ rooms, unreadable, focus, onNew, ...actions }: ListProps) {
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
              <RoomItem
                saved={saved}
                {...actions}
                onRemove={(id) => {
                  actions.onRemove(id);
                  focusTitle();
                }}
              />
            </li>
          ))}
        </ul>
      )}
      <Actions>
        <Button onClick={onNew}>{text.newRoom}</Button>
      </Actions>
    </>
  );
}

type ItemProps = Pick<ListProps, 'onOpen' | 'onRename' | 'onRemove'> & { saved: SavedRoom };

function RoomItem({ saved, onOpen, onRename, onRemove }: ItemProps) {
  const { language } = useLanguage();
  const text = useMessages(roomsMessages);
  const roomText = useMessages(roomMessages);
  const [mode, setMode] = useState<'view' | 'rename' | 'remove'>('view');
  const [name, setName] = useState('');
  const [missing, setMissing] = useState(false);
  const item = useRef<HTMLDivElement>(null);
  const previous = useRef(mode);

  // The button pressed is gone: focus the name field, the way out, or the button to open.
  useLayoutEffect(() => {
    if (previous.current === mode) return;
    previous.current = mode;
    const target = { view: 'button', rename: 'input', remove: 'button:last-of-type' }[mode];
    item.current?.querySelector<HTMLElement>(target)?.focus();
  }, [mode]);

  const result = roomResult(saved.room, saved.language);
  const area = parseNumber(saved.room.area, saved.language);
  const capacity = !result.ok
    ? text.incomplete
    : result.size === null
      ? text.tooLarge
      : `${formatNumber(result.size, language)} BTU/h`;
  const details = [
    area === undefined ? undefined : `${formatNumber(area, language)} m²`,
    roomText[saved.room.level],
    capacity,
  ].filter(Boolean);

  function rename() {
    if (name.trim() === '') {
      setMissing(true);
      return;
    }
    onRename(saved.id, name.trim());
    setMode('view');
  }

  return (
    <Card>
      <div ref={item} class="room-item">
        <h3 class="room-name">{saved.name}</h3>
        <p class="room-details">{details.join(' · ')}</p>
        {mode === 'view' && (
          <>
            <Button label={`${text.open} ${saved.name}`} onClick={() => onOpen(saved)}>
              {text.open}
            </Button>
            <Button
              variant="secondary"
              label={`${text.rename} ${saved.name}`}
              onClick={() => {
                setName(saved.name);
                setMissing(false);
                setMode('rename');
              }}
            >
              {text.rename}
            </Button>
            <Button
              variant="secondary"
              label={`${text.remove} ${saved.name}`}
              onClick={() => setMode('remove')}
            >
              {text.remove}
            </Button>
          </>
        )}
        {mode === 'rename' && (
          <form
            class="room-item"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              rename();
            }}
          >
            <Field
              label={text.name}
              value={name}
              onInput={setName}
              error={missing && name.trim() === '' ? text.nameMissing : undefined}
            />
            <Button type="submit">{text.saveName}</Button>
            <Button variant="secondary" onClick={() => setMode('view')}>
              {text.cancel}
            </Button>
          </form>
        )}
        {mode === 'remove' && (
          <>
            <p class="room-confirm">{text.confirmRemove}</p>
            <Button onClick={() => onRemove(saved.id)}>{text.remove}</Button>
            <Button variant="secondary" onClick={() => setMode('view')}>
              {text.cancel}
            </Button>
          </>
        )}
      </div>
    </Card>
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

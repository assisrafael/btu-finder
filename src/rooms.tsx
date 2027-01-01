import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { useMessages } from './i18n.tsx';
import { roomsMessages } from './rooms.messages.ts';
import type { SavedRoom } from './rooms.storage.ts';
import { Button } from './ui/button.tsx';
import { Field } from './ui/field.tsx';
import { Icon } from './ui/icon.tsx';
import { Menu, MenuButton, useMenu } from './ui/menu.tsx';

/** A location with the name it is shown by. */
export type NamedLocation = { id: string; name: string };

type ItemProps = {
  saved: SavedRoom;
  locations: readonly NamedLocation[];
  onOpen: (saved: SavedRoom) => void;
  onRename: (id: string, name: string) => void;
  onMove: (id: string, locationId: string) => void;
  onRemove: (saved: SavedRoom) => void;
};

type CardProps = ItemProps & {
  /** The line under the name. */
  details: string;
  /** Shown beside the name, or under it where they do not fit side by side. */
  children?: ComponentChildren;
};

/** A room as a card that opens it, with a menu of what else can be done with it. */
export function RoomCard({ saved, details, children, onOpen, ...actions }: CardProps) {
  const text = useMessages(roomsMessages);
  const menu = useMenu();

  return (
    <>
      <section class="card card-surface room-card">
        <Icon name="room" />
        <div class="room-card-main">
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
        </div>
        <MenuButton
          buttonRef={menu.button}
          label={`${text.options}: ${saved.name}`}
          onClick={menu.show}
        />
        <Icon name="next" />
      </section>
      {menu.open && <RoomMenu saved={saved} {...actions} onClose={menu.close} />}
    </>
  );
}

type MenuProps = Omit<ItemProps, 'onOpen'> & { onClose: () => void };

function RoomMenu({ saved, locations, onRename, onMove, onRemove, onClose }: MenuProps) {
  const text = useMessages(roomsMessages);
  const [step, setStep] = useState<'actions' | 'rename' | 'move'>('actions');
  const [name, setName] = useState(saved.name);
  const [missing, setMissing] = useState(false);
  const others = locations.filter((location) => location.id !== saved.jobId);

  return (
    <Menu title={saved.name} closeLabel={text.close} onClose={onClose} step={step}>
      {step === 'actions' && (
        <>
          <Button variant="secondary" icon="edit" onClick={() => setStep('rename')}>
            {text.rename}
          </Button>
          <Button variant="secondary" icon="move" onClick={() => setStep('move')}>
            {text.move}
          </Button>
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
      {step === 'move' && others.length === 0 && <p class="notice">{text.noOtherLocation}</p>}
      {step === 'move' &&
        others.map((location) => (
          <Button
            key={location.id}
            variant="secondary"
            onClick={() => {
              onMove(saved.id, location.id);
              onClose();
            }}
          >
            {location.name}
          </Button>
        ))}
    </Menu>
  );
}

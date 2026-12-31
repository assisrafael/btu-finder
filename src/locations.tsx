import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { estimateRunningCost } from './calc/cost.ts';
import { locationTotals, type LocationTotals } from './calc/totals.ts';
import { costMessages } from './cost.messages.ts';
import { loadPrice } from './cost.tsx';
import { useLanguage, useMessages } from './i18n.tsx';
import { locationsMessages } from './locations.messages.ts';
import { formatNumber, parseNumber } from './numbers.ts';
import { roomMessages } from './room.messages.ts';
import { roomResult } from './room.ts';
import { roomsMessages } from './rooms.messages.ts';
import { RoomCard, type NamedLocation } from './rooms.tsx';
import type { SavedRoom } from './rooms.storage.ts';
import { Button } from './ui/button.tsx';
import { Card } from './ui/card.tsx';
import { Field } from './ui/field.tsx';
import { Icon } from './ui/icon.tsx';
import { Menu, MenuButton, useMenu } from './ui/menu.tsx';
import { focusTitle } from './ui/top-bar.tsx';

/** What a saved room adds to its location, worked from its answers each time: nothing is stored. */
export function roomFigures(saved: SavedRoom, price: number) {
  const result = roomResult(saved.room, saved.language);
  // Untouched takes the default; an empty or unreadable entry is refused.
  const read = (value: string | undefined) =>
    value === undefined ? undefined : (parseNumber(value, saved.language) ?? NaN);
  const size = result.ok ? result.size : null;
  const cost = estimateRunningCost(size, {
    price,
    hoursPerDay: read(saved.room.hoursPerDay),
    daysPerMonth: read(saved.room.daysPerMonth),
  });
  return { complete: result.ok, size, cost };
}

function Summary({ count, totals }: { count: number; totals: LocationTotals }) {
  const { language } = useLanguage();
  const text = useMessages(locationsMessages);
  const cost = useMessages(costMessages);
  const money = new Intl.NumberFormat(language, { style: 'currency', currency: 'BRL' });
  const { monthly } = totals;

  return (
    <Card tone="soft">
      <dl class="summary">
        <div>
          <dt>{text.rooms}</dt>
          <dd>{count}</dd>
        </div>
        <div>
          <dt>{text.capacity}</dt>
          <dd>{formatNumber(totals.capacity, language)} BTU/h</dd>
        </div>
      </dl>
      {monthly && (
        <table class="cost-table">
          <caption>{text.monthly}</caption>
          <thead>
            <tr>
              <th scope="col">{cost.inverter}</th>
              <th scope="col">{cost.conventional}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="rowgroup" colSpan={2}>
                {cost.use}
              </th>
            </tr>
            <tr>
              <td>{formatNumber(monthly.inverter.useKwh, language)}</td>
              <td>{formatNumber(monthly.conventional.useKwh, language)}</td>
            </tr>
          </tbody>
          <tbody>
            <tr>
              <th scope="rowgroup" colSpan={2}>
                {cost.cost}
              </th>
            </tr>
            <tr>
              <td>{money.format(monthly.inverter.cost)}</td>
              <td>{money.format(monthly.conventional.cost)}</td>
            </tr>
          </tbody>
        </table>
      )}
      {totals.unsized > 0 && (
        <p class="result-note">
          {text.unsized}: {totals.unsized}
        </p>
      )}
      {totals.uncosted > 0 && (
        <p class="result-note">
          {text.uncosted}: {totals.uncosted}
        </p>
      )}
      {monthly && <p class="result-note">{text.estimate}</p>}
    </Card>
  );
}

type DrawerProps = {
  locations: readonly NamedLocation[];
  rooms: readonly SavedRoom[];
  currentId: string;
  onSelect: (id: string) => void;
  onAdd: (name: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
};

/** Above this many locations, they can be searched. */
const UNSEARCHED = 5;

/** A text as searched for: without capitals or accents. */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

type LocationMenuProps = {
  location: NamedLocation;
  /** Unset for the last location, which stays. */
  deletable: boolean;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
};

/** What can be done with a location: a second sheet, over the list. */
function LocationMenu({ location, deletable, onClose, ...actions }: LocationMenuProps) {
  const text = useMessages(locationsMessages);
  const roomsText = useMessages(roomsMessages);
  const [step, setStep] = useState<'actions' | 'rename' | 'delete'>('actions');
  const [name, setName] = useState(location.name);
  const [missing, setMissing] = useState(false);
  const warningId = useId();

  return (
    <Menu
      title={step === 'delete' ? text.deleteTitle(location.name) : location.name}
      closeLabel={step === 'delete' ? roomsText.cancel : roomsText.close}
      onClose={onClose}
      step={step}
      focusClose={step === 'delete'}
    >
      {step === 'actions' && (
        <>
          <Button variant="secondary" icon="edit" onClick={() => setStep('rename')}>
            {roomsText.rename}
          </Button>
          {deletable ? (
            <Button variant="secondary" icon="remove" danger onClick={() => setStep('delete')}>
              {roomsText.remove}
            </Button>
          ) : (
            <p class="notice">{text.onlyLocation}</p>
          )}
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
            // An unchanged name is not stored: the first location's still follows the language.
            if (name.trim() !== location.name) actions.onRename(location.id, name.trim());
            onClose();
          }}
        >
          <Field
            label={text.name}
            value={name}
            onInput={setName}
            error={missing && name.trim() === '' ? text.nameMissing : undefined}
          />
          <Button type="submit">{roomsText.saveName}</Button>
        </form>
      )}
      {step === 'delete' && (
        <>
          <p id={warningId} class="notice">
            {text.deleteWarning}
          </p>
          <Button
            variant="secondary"
            icon="remove"
            danger
            describedBy={warningId}
            onClick={() => {
              onClose();
              actions.onDelete(location.id);
            }}
          >
            {roomsText.remove}
          </Button>
        </>
      )}
    </Menu>
  );
}

/** Every location, to switch between them, rename or delete them, and the way to add one. */
export function LocationDrawer({ locations, rooms, currentId, ...actions }: DrawerProps) {
  const { language } = useLanguage();
  const text = useMessages(locationsMessages);
  const roomsText = useMessages(roomsMessages);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [missing, setMissing] = useState(false);
  const [query, setQuery] = useState('');
  // The location whose menu was opened last.
  const [managedId, setManagedId] = useState<string>();
  const menu = useMenu();
  const managed = locations.find((location) => location.id === managedId);
  // Set on deleting a location: its menu button is gone, so the focus goes to the one on screen.
  const deleted = useRef(false);
  const list = useRef<HTMLUListElement>(null);
  const searchable = locations.length > UNSEARCHED;
  const wanted = searchable ? plain(query.trim()) : '';
  const found = locations.filter((location) => plain(location.name).includes(wanted));
  const price = loadPrice();

  useLayoutEffect(() => {
    if (!deleted.current) return;
    deleted.current = false;
    const current = list.current?.querySelector<HTMLElement>('[aria-current]');
    (current ?? list.current?.querySelector('button'))?.focus();
  });

  const drawer = (
    <Menu
      title={adding ? text.add : text.title}
      closeLabel={roomsText.close}
      onClose={actions.onClose}
      step={adding ? 'add' : 'list'}
    >
      {adding ? (
        <form
          class="room-item"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim() === '') setMissing(true);
            else actions.onAdd(name.trim());
          }}
        >
          <Field
            label={text.name}
            value={name}
            onInput={setName}
            error={missing && name.trim() === '' ? text.nameMissing : undefined}
          />
          <Button type="submit">{text.create}</Button>
        </form>
      ) : (
        <>
          {searchable && (
            <>
              <Field label={text.search} value={query} onInput={setQuery} />
              {/* Stays while empty, so that a screen reader announces the message. */}
              <div class="search-status" role="status">
                {found.length === 0 && <p class="notice">{text.noMatch}</p>}
              </div>
            </>
          )}
          <ul ref={list} class="locations">
            {found.map((location) => {
              const members = rooms
                .filter((saved) => saved.jobId === location.id)
                .map((saved) => roomFigures(saved, price));
              const { capacity } = locationTotals(members);
              return (
                <li key={location.id}>
                  <button
                    type="button"
                    class="location"
                    aria-current={location.id === currentId ? 'true' : undefined}
                    // Rather than the search field, which would bring up the keyboard.
                    data-focus={location.id === currentId || undefined}
                    onClick={() => actions.onSelect(location.id)}
                  >
                    <span class="location-text">
                      <span class="location-name">{location.name}</span>
                      <span class="location-figures">
                        {text.roomCount(members.length)} · {formatNumber(capacity, language)} BTU/h
                      </span>
                    </span>
                    {location.id === currentId && <Icon name="check" />}
                  </button>
                  <MenuButton
                    buttonRef={location.id === managedId ? menu.button : undefined}
                    label={`${roomsText.options}: ${location.name}`}
                    onClick={() => {
                      setManagedId(location.id);
                      menu.show();
                    }}
                  />
                </li>
              );
            })}
          </ul>
          <Button variant="secondary" icon="add" onClick={() => setAdding(true)}>
            {text.add}
          </Button>
        </>
      )}
    </Menu>
  );

  return (
    <>
      {drawer}
      {menu.open && managed && (
        <LocationMenu
          location={managed}
          deletable={locations.length > 1}
          onRename={actions.onRename}
          onDelete={(id) => {
            deleted.current = true;
            actions.onDelete(id);
          }}
          onClose={menu.close}
        />
      )}
    </>
  );
}

type ScreenProps = {
  locations: readonly NamedLocation[];
  /** The rooms of the location on screen. */
  rooms: readonly SavedRoom[];
  unreadable: boolean;
  locationsUnreadable: boolean;
  /** Set when coming back to this screen, to take a screen reader and the view to it. */
  focus: boolean;
  onOpenRoom: (saved: SavedRoom) => void;
  onRenameRoom: (id: string, name: string) => void;
  onMoveRoom: (id: string, locationId: string) => void;
  onRemoveRoom: (saved: SavedRoom) => void;
  onReport: () => void;
};

/** The main screen: one location, with its totals and its rooms. */
export function LocationScreen({ locations, rooms, focus, ...props }: ScreenProps) {
  const { language } = useLanguage();
  const text = useMessages(locationsMessages);
  const roomsText = useMessages(roomsMessages);
  const roomText = useMessages(roomMessages);
  // Set when a room is moved away: its card and menu are gone, so go back to the top.
  const movedAway = useRef(false);

  useLayoutEffect(() => {
    if (focus) focusTitle();
  }, []);

  useLayoutEffect(() => {
    if (!movedAway.current) return;
    movedAway.current = false;
    focusTitle();
  });

  const price = loadPrice();
  const members = rooms.map((saved) => ({ saved, ...roomFigures(saved, price) }));

  return (
    <>
      {props.unreadable && <p class="notice">{roomsText.unreadable}</p>}
      {props.locationsUnreadable && !props.unreadable && <p class="notice">{text.unreadable}</p>}
      {members.length === 0 && !props.unreadable && <p class="list-empty">{text.noRooms}</p>}
      {members.length > 0 && (
        <>
          <Summary count={members.length} totals={locationTotals(members)} />
          <ul class="rooms">
            {members.map(({ saved, complete, size }) => {
              const area = parseNumber(saved.room.area, saved.language);
              const details = [
                area === undefined ? undefined : `${formatNumber(area, language)} m²`,
                roomText[saved.room.level],
              ].filter(Boolean);
              return (
                <li key={saved.id}>
                  <RoomCard
                    saved={saved}
                    details={details.join(' · ')}
                    locations={locations}
                    onOpen={props.onOpenRoom}
                    onRename={props.onRenameRoom}
                    onMove={(id, locationId) => {
                      movedAway.current = true;
                      props.onMoveRoom(id, locationId);
                    }}
                    onRemove={props.onRemoveRoom}
                  >
                    {size === null ? (
                      <p class="card-missing">
                        {complete ? roomsText.tooLarge : roomsText.incomplete}
                      </p>
                    ) : (
                      <p class="card-size">
                        <strong>{formatNumber(size, language)}</strong> BTU/h
                      </p>
                    )}
                  </RoomCard>
                </li>
              );
            })}
          </ul>
          <Button variant="secondary" icon="share" onClick={props.onReport}>
            {text.share}
          </Button>
        </>
      )}
    </>
  );
}

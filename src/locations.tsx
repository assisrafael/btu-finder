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
import { Menu, useMenu } from './ui/menu.tsx';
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
  onClose: () => void;
};

/** Above this many locations, they can be searched. */
const UNSEARCHED = 5;

/** A text as searched for: without capitals or accents. */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const FORM_ID = 'location-form';

/** The edit screen's main button, which stands outside its form to stay at the bottom. */
export function SaveLocation() {
  const { save } = useMessages(roomsMessages);
  return (
    <Button type="submit" form={FORM_ID} icon="save">
      {save}
    </Button>
  );
}

type FormProps = {
  /** The name as it is shown, whatever is typed. */
  location: NamedLocation;
  name: string;
  onName: (name: string) => void;
  nameError: string | undefined;
  /** Unset for the last location, which stays. */
  deletable: boolean;
  onSubmit: () => void;
  onDelete: () => void;
};

/** Renames the location on screen, or deletes it. */
export function LocationForm({ location, name, deletable, ...props }: FormProps) {
  const text = useMessages(locationsMessages);
  const roomsText = useMessages(roomsMessages);
  const confirmation = useMenu();
  const warningId = useId();

  useLayoutEffect(focusTitle, []);

  return (
    <>
      <form
        id={FORM_ID}
        class="room-item"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          props.onSubmit();
        }}
      >
        <Field label={text.name} value={name} onInput={props.onName} error={props.nameError} />
      </form>
      {deletable ? (
        <Button
          variant="secondary"
          icon="remove"
          danger
          buttonRef={confirmation.button}
          onClick={confirmation.show}
        >
          {roomsText.remove}
        </Button>
      ) : (
        <p class="notice">{text.onlyLocation}</p>
      )}
      {confirmation.open && (
        <Menu
          title={text.deleteTitle(location.name)}
          closeLabel={roomsText.cancel}
          onClose={confirmation.close}
          focusClose
        >
          <p id={warningId} class="notice">
            {text.deleteWarning}
          </p>
          <Button
            variant="secondary"
            icon="remove"
            danger
            describedBy={warningId}
            onClick={() => {
              confirmation.close();
              props.onDelete();
            }}
          >
            {roomsText.remove}
          </Button>
        </Menu>
      )}
    </>
  );
}

/** Every location, to switch between them, and the way to add one. */
export function LocationDrawer({ locations, rooms, currentId, ...actions }: DrawerProps) {
  const { language } = useLanguage();
  const text = useMessages(locationsMessages);
  const roomsText = useMessages(roomsMessages);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [missing, setMissing] = useState(false);
  const [query, setQuery] = useState('');
  const searchable = locations.length > UNSEARCHED;
  const wanted = searchable ? plain(query.trim()) : '';
  const found = locations.filter((location) => plain(location.name).includes(wanted));
  const price = loadPrice();

  return (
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
          <ul class="locations">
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

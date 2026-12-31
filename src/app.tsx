import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { appMessages } from './app.messages.ts';
import { useLanguage, useMessages, type Language } from './i18n.tsx';
import { InstallBanner } from './install-banner.tsx';
import { locationsMessages } from './locations.messages.ts';
import { LocationDrawer, LocationForm, LocationScreen, SaveLocation } from './locations.tsx';
import { LocationReport, Report } from './report.tsx';
import { Result } from './result.tsx';
import { NEW_ROOM, roomResult, translateRoom, type Room } from './room.ts';
import { Estimate, RoomForm, SaveRoom } from './room.tsx';
import { roomsMessages } from './rooms.messages.ts';
import {
  addLocation,
  addRoom,
  loadLocations,
  moveRoom,
  rememberLocation,
  removeLocation,
  removeRoom,
  renameLocation,
  restoreRoom,
  updateRoom,
  type RemovedRoom,
  type SavedRoom,
} from './rooms.storage.ts';
import { Settings } from './settings.tsx';
import { Button } from './ui/button.tsx';
import { Icon } from './ui/icon.tsx';
import { Menu, useMenu } from './ui/menu.tsx';
import { focusTitle, TopBar } from './ui/top-bar.tsx';
import { UndoNotice, type UndoOffer } from './ui/undo-notice.tsx';
import { UpdateNotice } from './update-notice.tsx';

type View = 'main' | 'form' | 'result' | 'report' | 'location' | 'locationReport' | 'settings';
/**
 * A saved room's result stands right on the main screen. `editing` marks questions opened from it,
 * which stand on it; other questions stand on the main screen, and saving puts the result there.
 */
type Entry = { view: View; editing?: boolean | undefined };

/** What was changed on the questions and not saved, and how it all was before the change. */
type Draft = { room: Room; name: string; start: string };

const snapshot = (room: Room, name: string) => JSON.stringify([room, name]);

// Each screen but the main one has a history entry, so the device's back button returns from it.
const currentEntry = (): Entry => (history.state as Entry | null) ?? { view: 'main' };

export function App() {
  const { language, setLanguage } = useLanguage();
  const text = useMessages(appMessages);
  const roomsText = useMessages(roomsMessages);
  const locationsText = useMessages(locationsMessages);
  // The room on the result, kept as it is changed there once it is saved.
  const [room, setRoom] = useState(NEW_ROOM);
  const [draft, setDraft] = useState<Draft>();
  // Set by a press of "Save", after which refused fields are explained.
  const [asked, setAsked] = useState(false);
  const [entry, setScreen] = useState<Entry>({ view: 'main' });
  const { view, editing } = entry;
  const [stored, setStored] = useState(loadLocations);
  // The location on screen, which new rooms are created in.
  const [locationId, setLocationId] = useState(stored.lastLocationId);
  const drawer = useMenu();
  // What was typed on the location's edit screen, and for which location.
  const [locationDraft, setLocationDraft] = useState<{ id: string; name: string }>();
  // The saved room being worked on.
  const [openId, setOpenId] = useState<string>();
  const [failed, setFailed] = useState(false);
  // Offered until the next change to what is saved, on whatever screen.
  const [undo, setUndo] = useState<UndoOffer>();
  // The room just brought back, which takes the focus.
  const [restored, setRestored] = useState<string>();
  // Set after leaving the main screen, so that coming back to it moves the focus.
  const [left, setLeft] = useState(false);
  // Counts refused presses of "Save", to move to the first refused field on each.
  const [refusals, setRefusals] = useState(0);
  // Where the focus goes on reaching the questions.
  const [entering, setEntering] = useState<'title' | 'level'>();
  // Set while asking whether to throw away what was typed.
  const [leaving, setLeaving] = useState(false);
  const result = roomResult(room, language);
  const name = stored.rooms.find((saved) => saved.id === openId)?.name;
  const locations = stored.locations.map(({ id, name }) => ({
    id,
    name: name ?? locationsText.home,
  }));
  // Another window may have removed the one that was on screen.
  const location =
    locations.find((other) => other.id === locationId) ??
    locations.find((other) => other.id === stored.lastLocationId)!;
  const locationRooms = stored.rooms.filter((saved) => saved.jobId === location.id);
  // What the questions show.
  const form = draft ?? { room, name: name ?? '' };
  const answers = roomResult(form.room, language);
  // What the location's edit screen shows.
  const locationName = locationDraft?.id === location.id ? locationDraft.name : location.name;
  const unsaved =
    view === 'form'
      ? draft !== undefined && snapshot(draft.room, draft.name) !== draft.start
      : view === 'location' && locationName.trim() !== location.name;
  // The entry of a form with unsaved changes, read when the browser goes back from them.
  const guard = useRef<Entry | undefined>(undefined);
  guard.current = unsaved ? entry : undefined;

  useEffect(() => {
    // A reload empties the form, so an entry left from before no longer has its screen.
    history.replaceState(null, '');
    const follow = () => {
      // The browser has already left: return to the form, and ask.
      if (guard.current) {
        history.pushState(guard.current, '');
        setLeaving(true);
        return;
      }
      setDraft(undefined);
      setLocationDraft(undefined);
      setLeaving(false);
      setScreen(currentEntry());
    };
    window.addEventListener('popstate', follow);
    return () => window.removeEventListener('popstate', follow);
  }, []);

  useLayoutEffect(() => {
    document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [refusals]);

  // The button pressed is gone with its screen. A more precise level is where the focus stays.
  useLayoutEffect(() => {
    if (!entering || view !== 'form') return;
    if (entering === 'title') focusTitle();
    else {
      document
        .querySelector<HTMLInputElement>(`input[type="radio"][value="${form.room.level}"]`)
        ?.focus();
    }
    setEntering(undefined);
  }, [entering, view]);

  useLayoutEffect(() => {
    if (restored === undefined) return;
    const card = [...document.querySelectorAll<HTMLElement>('[data-card]')].find(
      (element) => element.dataset.card === restored,
    );
    if (card) card.focus();
    else focusTitle();
    setRestored(undefined);
  }, [restored]);

  function kept(ok: boolean) {
    if (ok) setUndo(undefined);
    setFailed(!ok);
    setStored(loadLocations());
  }

  function changeRoom(next: Room, typedIn = language) {
    setRoom(next);
    if (name !== undefined) kept(updateRoom(openId!, { room: next, language: typedIn }));
  }

  function changeLanguage(next: Language) {
    changeRoom(translateRoom(room, language, next), next);
    setLanguage(next);
  }

  function show(entry: Entry) {
    history.pushState(entry, '');
    setScreen(entry);
    setFailed(false);
    setLeft(true);
    window.scrollTo(0, 0);
  }

  // Returns to the screen before this one, which is `entry`.
  function goBack(entry: Entry) {
    const from = currentEntry().view;
    guard.current = undefined;
    setDraft(undefined);
    setLocationDraft(undefined);
    setScreen(entry);
    if (from === view) history.back();
  }

  // Shows the questions, with nothing typed and nothing yet refused.
  function showForm(entry: Omit<Entry, 'view'>, focus: 'title' | 'level' = 'title') {
    setDraft(undefined);
    setAsked(false);
    setEntering(focus);
    show({ view: 'form', ...entry });
  }

  // Takes up a room and shows its first screen, from the main screen.
  function enter(next: Room, id?: string) {
    setRoom(next);
    setOpenId(id);
    if (id !== undefined && roomResult(next, language).ok) show({ view: 'result' });
    else showForm({});
  }

  function open(saved: SavedRoom) {
    enter(translateRoom(saved.room, saved.language, language), saved.id);
  }

  function type(next: Room, newName: string) {
    setDraft({ room: next, name: newName, start: draft?.start ?? snapshot(form.room, form.name) });
  }

  function save() {
    setAsked(true);
    const newName = form.name.trim();
    if (!answers.ok || newName === '') {
      setRefusals(refusals + 1);
      return;
    }
    let id = openId;
    let next = form.room;
    let ok: boolean;
    if (id === undefined) {
      id = addRoom({ name: newName, language, room: next, jobId: location.id });
      ok = id !== undefined;
    } else {
      // These are answered on the result, not here: keep what it has.
      const { hoursPerDay, daysPerMonth, voltage } = room;
      next = { ...next, hoursPerDay, daysPerMonth, voltage };
      ok = updateRoom(id, { name: newName, language, room: next });
    }
    kept(ok);
    // Left on the questions, with what was typed, when the device did not keep it.
    if (!ok) return;
    setOpenId(id);
    setRoom(next);
    // Questions opened from a result go back to it.
    if (editing) goBack({ view: 'result' });
    else {
      // The result takes the place of the questions, so that back leaves the room.
      const entry: Entry = { view: 'result' };
      history.replaceState(entry, '');
      setDraft(undefined);
      setScreen(entry);
    }
  }

  function switchTo(id: string) {
    setLocationId(id);
    rememberLocation(id);
    window.scrollTo(0, 0);
  }

  function createLocation(newName: string) {
    const id = addLocation(newName);
    kept(id !== undefined);
    drawer.close();
    if (id !== undefined) switchTo(id);
  }

  function editLocation() {
    setLocationDraft(undefined);
    setAsked(false);
    show({ view: 'location' });
  }

  function saveLocation() {
    setAsked(true);
    const newName = locationName.trim();
    if (newName === '') {
      setRefusals(refusals + 1);
      return;
    }
    // An unchanged name is not stored: the first location's still follows the language.
    if (newName !== location.name) {
      const ok = renameLocation(location.id, newName);
      kept(ok);
      if (!ok) return;
    }
    goBack({ view: 'main' });
  }

  // Also ends a pending offer to undo, which could bring a room back into the deleted location.
  function deleteLocation() {
    const { id } = location;
    const { ok } = removeLocation(id);
    kept(ok);
    if (!ok) return;
    if (stored.rooms.some((saved) => saved.id === openId && saved.jobId === id)) clear();
    switchTo(locations.find((other) => other.id !== id)!.id);
    goBack({ view: 'main' });
  }

  function remove({ id, name, jobId }: SavedRoom) {
    const { ok, removed } = removeRoom(id);
    if (ok && id === openId) clear();
    kept(ok);
    if (removed) {
      const onUndo = () => restore(removed, jobId!);
      setUndo({ message: `${roomsText.removed}: ${name}`, onUndo });
    }
  }

  function restore(removed: RemovedRoom, from: string) {
    const ok = restoreRoom(removed);
    kept(ok);
    if (!ok) return;
    // On the main screen, go to where the room is back.
    if (currentEntry().view === 'main') switchTo(from);
    setRestored(removed.id);
  }

  const renameARoom = (id: string, newName: string) => kept(updateRoom(id, { name: newName }));
  const moveARoom = (id: string, to: string) => kept(moveRoom(id, to));

  // The questions, from the result.
  const ask = () => showForm({ editing: true });

  function refine() {
    const next: Room = { ...room, level: room.level === 'quick' ? 'detailed' : 'full' };
    showForm({ editing: true }, 'level');
    // Not a change the person typed: leaving it as it is asks nothing.
    setDraft({ room: next, name: name ?? '', start: snapshot(next, name ?? '') });
  }

  // Empties what is open: a saved room is left as it is.
  function clear() {
    setOpenId(undefined);
    setRoom(NEW_ROOM);
  }

  // What is on screen, which is not `view` when its result is gone.
  const screen = (view === 'result' || view === 'report') && !result.ok ? 'form' : view;
  const title =
    screen === 'main' || screen === 'location' || screen === 'locationReport'
      ? location.name
      : screen === 'settings'
        ? text.settings
        : (name ?? roomsText.newRoom);

  // The arrow goes to the screen this one was reached from.
  const previous: Entry | undefined =
    screen === 'main'
      ? undefined
      : screen === 'report' || (view === 'form' && editing)
        ? { view: 'result' }
        : { view: 'main' };

  return (
    <main class="screen">
      <TopBar
        key={screen}
        title={title}
        onTitle={screen === 'main' ? drawer.show : undefined}
        titleRef={drawer.button}
        backLabel={text.back}
        onBack={previous && (() => (unsaved ? setLeaving(true) : goBack(previous)))}
        editLabel={locationsText.edit(location.name)}
        onEdit={screen === 'main' ? editLocation : undefined}
        settingsLabel={text.settings}
        onSettings={screen === 'main' ? () => show({ view: 'settings' }) : undefined}
        action={
          screen === 'result' && (
            <button type="button" class="top-action" onClick={ask}>
              <Icon name="edit" />
              {text.edit}
            </button>
          )
        }
      />
      <UpdateNotice />
      {screen === 'main' && <InstallBanner />}
      {screen === 'main' ? (
        <LocationScreen
          key={location.id}
          locations={locations}
          rooms={locationRooms}
          unreadable={stored.unreadable}
          locationsUnreadable={stored.locationsUnreadable}
          focus={left}
          onOpenRoom={open}
          onRenameRoom={renameARoom}
          onMoveRoom={moveARoom}
          onRemoveRoom={remove}
          onReport={() => show({ view: 'locationReport' })}
        />
      ) : screen === 'settings' ? (
        <Settings onLanguage={changeLanguage} />
      ) : screen === 'location' ? (
        <LocationForm
          location={location}
          name={locationName}
          onName={(name) => setLocationDraft({ id: location.id, name })}
          nameError={asked && locationName.trim() === '' ? locationsText.nameMissing : undefined}
          deletable={locations.length > 1}
          onSubmit={saveLocation}
          onDelete={deleteLocation}
        />
      ) : screen === 'locationReport' ? (
        <LocationReport name={location.name} rooms={locationRooms} />
      ) : screen === 'result' && result.ok ? (
        <Result
          total={result.total}
          size={result.size}
          factors={result.factors}
          room={room}
          onRoomChange={changeRoom}
          onReport={() => show({ view: 'report' })}
          onRefine={room.level === 'full' ? undefined : refine}
        />
      ) : screen === 'report' && result.ok ? (
        <Report
          name={name}
          total={result.total}
          size={result.size}
          factors={result.factors}
          room={room}
        />
      ) : (
        <RoomForm
          name={form.name}
          onName={(next) => type(form.room, next)}
          nameError={asked && form.name.trim() === '' ? roomsText.nameMissing : undefined}
          room={form.room}
          onChange={(next) => type(next, form.name)}
          invalid={asked && !answers.ok ? answers.invalid : []}
          onSubmit={save}
        />
      )}
      {(screen === 'main' || screen === 'form' || screen === 'location' || failed || undo) && (
        <div class="bottom-bar">
          {failed && (
            <p class="notice save-failed" role="alert">
              {roomsText.saveFailed}
            </p>
          )}
          <UndoNotice offer={undo} undoLabel={roomsText.undo} />
          {screen === 'form' && (
            <>
              <Estimate result={answers} />
              <SaveRoom />
            </>
          )}
          {screen === 'location' && <SaveLocation />}
          {screen === 'main' && (
            <Button icon="add" onClick={() => enter(NEW_ROOM)}>
              {roomsText.newRoom}
            </Button>
          )}
        </div>
      )}
      {screen === 'main' && drawer.open && (
        <LocationDrawer
          locations={locations}
          rooms={stored.rooms}
          currentId={location.id}
          onSelect={(id) => {
            switchTo(id);
            drawer.close();
          }}
          onAdd={createLocation}
          onClose={drawer.close}
        />
      )}
      {leaving && previous && (
        <Menu
          title={roomsText.discardTitle}
          closeLabel={roomsText.keepEditing}
          onClose={() => setLeaving(false)}
        >
          <Button
            icon="remove"
            danger
            variant="secondary"
            onClick={() => {
              setLeaving(false);
              goBack(previous);
            }}
          >
            {roomsText.discard}
          </Button>
        </Menu>
      )}
    </main>
  );
}

import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { appMessages } from './app.messages.ts';
import { useLanguage, useMessages, type Language } from './i18n.tsx';
import { LanguageSwitch } from './language-switch.tsx';
import { Result } from './result.tsx';
import { NEW_ROOM, roomResult, translateRoom, type Room } from './room.ts';
import { RoomForm } from './room.tsx';
import { roomsMessages } from './rooms.messages.ts';
import { addRoom, loadRooms, removeRoom, updateRoom, type SavedRoom } from './rooms.storage.ts';
import { RoomList, SaveRoom } from './rooms.tsx';
import { Header } from './ui/header.tsx';
import { UpdateNotice } from './update-notice.tsx';

type View = 'list' | 'form' | 'result';

// Each screen after the list has a history entry, so the device's back button returns from it.
const entryView = (): View => (history.state as { view?: View } | null)?.view ?? 'list';

export function App() {
  const { language, setLanguage } = useLanguage();
  const text = useMessages(appMessages);
  const roomsText = useMessages(roomsMessages);
  const [room, setRoom] = useState(NEW_ROOM);
  const [asked, setAsked] = useState(false);
  const [view, setView] = useState<View>('list');
  const [stored, setStored] = useState(loadRooms);
  // The saved room being worked on, whose changes are kept as they are made.
  const [openId, setOpenId] = useState<string>();
  const [failed, setFailed] = useState(false);
  // Set after leaving the list, so that coming back to it moves the focus.
  const [left, setLeft] = useState(false);
  // Counts presses of the main button, to move to the first refused field on each.
  const [refusals, setRefusals] = useState(0);
  // Set while going to the questions from a button that is then gone.
  const [entering, setEntering] = useState(false);
  const result = roomResult(room, language);
  const name = stored.rooms.find((saved) => saved.id === openId)?.name;

  useEffect(() => {
    // A reload empties the form, so an entry left from before no longer has its screen.
    history.replaceState(null, '');
    const follow = () => setView(entryView());
    window.addEventListener('popstate', follow);
    return () => window.removeEventListener('popstate', follow);
  }, []);

  useLayoutEffect(() => {
    document.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus();
  }, [refusals]);

  // The button pressed is gone with its screen: leave the focus on the level that is chosen.
  useLayoutEffect(() => {
    if (!entering || view !== 'form') return;
    document.querySelector<HTMLInputElement>(`input[value="${room.level}"]`)?.focus();
    setEntering(false);
  }, [entering, view]);

  function kept(ok: boolean) {
    setFailed(!ok);
    setStored(loadRooms());
  }

  function changeRoom(next: Room, typedIn = language) {
    setRoom(next);
    if (name !== undefined) kept(updateRoom(openId!, { room: next, language: typedIn }));
  }

  function changeLanguage(next: Language) {
    changeRoom(translateRoom(room, language, next), next);
    setLanguage(next);
  }

  function enter(next: Room, id?: string) {
    setRoom(next);
    setOpenId(id);
    setAsked(false);
    setFailed(false);
    setLeft(true);
    setEntering(true);
    history.pushState({ view: 'form' }, '');
    setView('form');
    window.scrollTo(0, 0);
  }

  function open(saved: SavedRoom) {
    enter(translateRoom(saved.room, saved.language, language), saved.id);
  }

  function list() {
    setView('list');
    if (entryView() !== 'list') history.back();
  }

  function save(newName: string) {
    const id = addRoom({ name: newName, language, room });
    setOpenId(id);
    kept(id !== undefined);
  }

  function remove(id: string) {
    const ok = removeRoom(id);
    if (ok && id === openId) clear();
    kept(ok);
  }

  function submit() {
    setAsked(true);
    if (!result.ok) {
      setRefusals(refusals + 1);
      return;
    }
    history.pushState({ view: 'result' }, '');
    setView('result');
  }

  function back() {
    setView('form');
    if (entryView() === 'result') history.back();
  }

  function refine() {
    changeRoom({ ...room, level: 'detailed' });
    setEntering(true);
    back();
  }

  // Empties the form for another room: a saved one is left as it is.
  function clear() {
    setOpenId(undefined);
    setRoom(NEW_ROOM);
    setAsked(false);
  }

  return (
    <main class="screen">
      <UpdateNotice />
      <LanguageSwitch legend={text.language} onChange={changeLanguage} />
      <Header kicker={text.kicker} title="BTU Finder" />
      {view === 'list' ? (
        <RoomList
          rooms={stored.rooms}
          unreadable={stored.unreadable}
          focus={left}
          onNew={() => enter(NEW_ROOM)}
          onOpen={open}
          onRename={(id, newName) => kept(updateRoom(id, { name: newName }))}
          onRemove={remove}
        />
      ) : view === 'result' && result.ok ? (
        <Result
          total={result.total}
          size={result.size}
          factors={result.factors}
          room={room}
          onRoomChange={changeRoom}
          onBack={back}
          onRefine={room.level === 'quick' ? refine : undefined}
        >
          <SaveRoom name={name} onSave={save} />
        </Result>
      ) : (
        <>
          {name !== undefined && (
            <div>
              <h2 class="list-title">{name}</h2>
              <p class="result-note">{roomsText.autosaved}</p>
            </div>
          )}
          <RoomForm
            room={room}
            onChange={changeRoom}
            invalid={asked && !result.ok ? result.invalid : []}
            onSubmit={submit}
            onClear={clear}
            onList={list}
          />
        </>
      )}
      {failed && (
        <p class="notice save-failed" role="alert">
          {roomsText.saveFailed}
        </p>
      )}
    </main>
  );
}

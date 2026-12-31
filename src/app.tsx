import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { appMessages } from './app.messages.ts';
import { useLanguage, useMessages, type Language } from './i18n.tsx';
import { jobsMessages } from './jobs.messages.ts';
import { AddRoom, JobList, JobOptions, JobScreen, NewJob } from './jobs.tsx';
import { JobReport, Report } from './report.tsx';
import { Result } from './result.tsx';
import { NEW_ROOM, roomResult, translateRoom, type Room } from './room.ts';
import { Estimate, RoomForm, SaveRoom } from './room.tsx';
import { roomsMessages } from './rooms.messages.ts';
import {
  addJob,
  addRoom,
  loadRooms,
  removeJob,
  removeRoom,
  renameJob,
  restoreJob,
  restoreRoom,
  updateRoom,
  type RemovedJob,
  type RemovedRoom,
  type SavedJob,
  type SavedRoom,
} from './rooms.storage.ts';
import { RoomList } from './rooms.tsx';
import { Settings } from './settings.tsx';
import { Button } from './ui/button.tsx';
import { Icon } from './ui/icon.tsx';
import { Menu } from './ui/menu.tsx';
import { Tabs } from './ui/tabs.tsx';
import { focusTitle, TopBar } from './ui/top-bar.tsx';
import { UndoNotice, type UndoOffer } from './ui/undo-notice.tsx';
import { UpdateNotice } from './update-notice.tsx';

type TabView = 'list' | 'jobs';
type View = TabView | 'job' | 'form' | 'result' | 'report' | 'jobReport' | 'settings';
/**
 * `jobId` is the job being looked at, or the one the room was reached from. `from` is the list the
 * settings were opened on.
 *
 * A saved room's result stands right on the list or job. `editing` marks questions opened from it,
 * which stand on it; other questions stand on the list or job, and saving puts the result there.
 */
type Entry = {
  view: View;
  jobId?: string | undefined;
  from?: TabView | undefined;
  editing?: boolean | undefined;
};

/** What was changed on the questions and not saved, and how it all was before the change. */
type Draft = { room: Room; name: string; start: string };

const snapshot = (room: Room, name: string) => JSON.stringify([room, name]);

const floorPlan = (
  <>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M12 3v7M12 14v7M12 14h9M3 12h4" />
  </>
);
const buildings = (
  <>
    <path d="M2 11l6-5 6 5M4 10v10h8V10" />
    <path d="M12 7l4-3 6 5M20 8v12h-6" />
  </>
);

// Each screen but the rooms list has a history entry, so the device's back button returns from it.
const currentEntry = (): Entry => (history.state as Entry | null) ?? { view: 'list' };

export function App() {
  const { language, setLanguage } = useLanguage();
  const text = useMessages(appMessages);
  const roomsText = useMessages(roomsMessages);
  const jobsText = useMessages(jobsMessages);
  // The room on the result, kept as it is changed there once it is saved.
  const [room, setRoom] = useState(NEW_ROOM);
  const [draft, setDraft] = useState<Draft>();
  // Set by a press of "Save", after which refused fields are explained.
  const [asked, setAsked] = useState(false);
  const [entry, setScreen] = useState<Entry>({ view: 'list' });
  const { view, jobId, from, editing } = entry;
  const [stored, setStored] = useState(loadRooms);
  // The saved room being worked on.
  const [openId, setOpenId] = useState<string>();
  const [failed, setFailed] = useState(false);
  // Offered until the next change to what is saved, on whatever screen.
  const [undo, setUndo] = useState<UndoOffer>();
  // The room or job just brought back, which takes the focus.
  const [restored, setRestored] = useState<string>();
  // A job's name typed and not yet saved, kept while other screens are visited.
  const [jobDraft, setJobDraft] = useState('');
  // Set after leaving the list, so that coming back to it moves the focus.
  const [left, setLeft] = useState(false);
  // Counts refused presses of "Save", to move to the first refused field on each.
  const [refusals, setRefusals] = useState(0);
  // Where the focus goes on reaching the questions.
  const [entering, setEntering] = useState<'title' | 'level'>();
  // Set while asking whether to throw away what was typed.
  const [leaving, setLeaving] = useState(false);
  const result = roomResult(room, language);
  const name = stored.rooms.find((saved) => saved.id === openId)?.name;
  const job = stored.jobs.find((saved) => saved.id === jobId);
  // What the questions show.
  const form = draft ?? { room, name: name ?? '' };
  const answers = roomResult(form.room, language);
  const unsaved =
    view === 'form' && draft !== undefined && snapshot(draft.room, draft.name) !== draft.start;
  // The entry of questions with unsaved changes, read when the browser goes back from them.
  const guard = useRef<Entry | undefined>(undefined);
  guard.current = unsaved ? entry : undefined;

  useEffect(() => {
    // A reload empties the form, so an entry left from before no longer has its screen.
    history.replaceState(null, '');
    const follow = () => {
      // The browser has already left: return to the questions, and ask.
      if (guard.current) {
        history.pushState(guard.current, '');
        setLeaving(true);
        return;
      }
      setDraft(undefined);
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

  // Takes up a room and shows its first screen, from the list or job on screen.
  function enter(next: Room, id?: string) {
    setRoom(next);
    setOpenId(id);
    const origin = view === 'job' ? jobId : undefined;
    if (id !== undefined && roomResult(next, language).ok) {
      show({ view: 'result', jobId: origin });
    } else showForm({ jobId: origin });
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
      id = addRoom({ name: newName, language, room: next, jobId: job?.id });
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
    if (editing) goBack({ view: 'result', jobId });
    else {
      // The result takes the place of the questions, so that back leaves the room.
      const entry: Entry = { view: 'result', jobId };
      history.replaceState(entry, '');
      setDraft(undefined);
      setScreen(entry);
    }
  }

  function remove({ id, name }: SavedRoom) {
    const { ok, removed } = removeRoom(id);
    if (ok && id === openId) clear();
    kept(ok);
    if (removed) {
      setUndo({ message: `${roomsText.removed}: ${name}`, onUndo: () => restore(removed) });
    }
  }

  function restore(removed: RemovedRoom) {
    const ok = restoreRoom(removed);
    kept(ok);
    if (ok) setRestored(removed.id);
  }

  function createJob(newName: string) {
    const id = addJob(newName);
    kept(id !== undefined);
    if (id === undefined) return;
    setJobDraft('');
    show({ view: 'job', jobId: id });
  }

  function deleteJob({ id, name }: SavedJob) {
    const { ok, removed } = removeJob(id);
    kept(ok);
    if (removed) {
      setUndo({ message: `${jobsText.removed}: ${name}`, onUndo: () => bringBack(removed) });
    }
    if (ok && view === 'job') goBack({ view: 'jobs' });
  }

  function bringBack(removed: RemovedJob) {
    const ok = restoreJob(removed);
    kept(ok);
    if (ok) setRestored(removed.id);
  }

  const renameAJob = (id: string, newName: string) => kept(renameJob(id, newName));
  const renameARoom = (id: string, newName: string) => kept(updateRoom(id, { name: newName }));
  const moveRoom = (id: string, to: string | undefined) => kept(updateRoom(id, { jobId: to }));

  // The questions, from the result.
  const ask = () => showForm({ jobId, editing: true });

  function refine() {
    const next: Room = { ...room, level: room.level === 'quick' ? 'detailed' : 'full' };
    showForm({ jobId, editing: true }, 'level');
    // Not a change the person typed: leaving it as it is asks nothing.
    setDraft({ room: next, name: name ?? '', start: snapshot(next, name ?? '') });
  }

  // Empties what is open: a saved room is left as it is.
  function clear() {
    setOpenId(undefined);
    setRoom(NEW_ROOM);
  }

  // What is on screen, which is not `view` when its job or result is gone.
  const screen =
    view === 'list' || view === 'jobs' || view === 'settings'
      ? view
      : view === 'job' || view === 'jobReport'
        ? job
          ? view
          : 'jobs'
        : (view === 'result' || view === 'report') && !result.ok
          ? 'form'
          : view;
  const tab = screen === 'list' || screen === 'jobs' ? screen : undefined;
  const title =
    screen === 'list'
      ? roomsText.title
      : screen === 'jobs'
        ? jobsText.title
        : screen === 'settings'
          ? text.settings
          : screen === 'job' || screen === 'jobReport'
            ? job!.name
            : (name ?? roomsText.newRoom);

  const origin: Entry = job ? { view: 'job', jobId } : { view: 'list' };

  // The arrow goes to the screen this one was reached from.
  const previous: Entry | undefined = tab
    ? undefined
    : screen === 'settings'
      ? { view: from ?? 'list' }
      : screen === 'job'
        ? { view: 'jobs' }
        : screen === 'jobReport'
          ? { view: 'job', jobId }
          : screen === 'report' || (view === 'form' && editing)
            ? { view: 'result', jobId }
            : origin;

  // Rooms is home: its tab goes back to it, so that switching tabs never piles up history.
  function selectTab(next: TabView) {
    if (next === tab) return;
    if (next === 'jobs') show({ view: 'jobs' });
    else {
      setFailed(false);
      setLeft(true);
      goBack({ view: 'list' });
    }
  }

  return (
    <main class="screen">
      <TopBar
        key={`${screen}:${jobId}`}
        title={title}
        backLabel={text.back}
        onBack={previous && (() => (unsaved ? setLeaving(true) : goBack(previous)))}
        settingsLabel={text.settings}
        onSettings={tab && (() => show({ view: 'settings', from: tab }))}
        action={
          screen === 'job' ? (
            <JobOptions job={job!} onRename={renameAJob} onRemove={deleteJob} />
          ) : (
            screen === 'result' && (
              <button type="button" class="top-action" onClick={ask}>
                <Icon name="edit" />
                {text.edit}
              </button>
            )
          )
        }
      />
      <UpdateNotice />
      {screen === 'list' ? (
        <RoomList
          rooms={stored.rooms}
          jobs={stored.jobs}
          unreadable={stored.unreadable}
          focus={left}
          onOpen={open}
          onRename={renameARoom}
          onMove={moveRoom}
          onRemove={remove}
        />
      ) : screen === 'jobs' ? (
        <JobList
          jobs={stored.jobs}
          rooms={stored.rooms}
          unreadable={stored.jobsUnreadable}
          onRename={renameAJob}
          onRemove={deleteJob}
          onOpen={(id) => show({ view: 'job', jobId: id })}
        />
      ) : screen === 'settings' ? (
        <Settings onLanguage={changeLanguage} />
      ) : screen === 'job' && job ? (
        <JobScreen
          key={job.id}
          job={job}
          jobs={stored.jobs}
          rooms={stored.rooms}
          onOpenRoom={open}
          onRenameRoom={renameARoom}
          onMoveRoom={moveRoom}
          onRemoveRoom={remove}
          onReport={() => show({ view: 'jobReport', jobId: job.id })}
        />
      ) : screen === 'jobReport' && job ? (
        <JobReport job={job} rooms={stored.rooms} />
      ) : screen === 'result' && result.ok ? (
        <Result
          total={result.total}
          size={result.size}
          factors={result.factors}
          room={room}
          onRoomChange={changeRoom}
          onReport={() => show({ view: 'report', jobId })}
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
      {(tab || screen === 'job' || screen === 'form' || failed || undo) && (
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
          {screen === 'list' && (
            <Button icon="add" onClick={() => enter(NEW_ROOM)}>
              {roomsText.newRoom}
            </Button>
          )}
          {screen === 'jobs' && (
            <NewJob draft={jobDraft} onDraft={setJobDraft} onCreate={createJob} />
          )}
          {screen === 'job' && job && (
            <AddRoom
              key={job.id}
              jobs={stored.jobs}
              rooms={stored.rooms}
              onNewRoom={() => enter(NEW_ROOM)}
              onAdd={(id) => moveRoom(id, job.id)}
            />
          )}
          {tab && (
            <Tabs
              label={text.sections}
              tabs={[
                { id: 'list', name: roomsText.title, icon: floorPlan },
                { id: 'jobs', name: jobsText.title, icon: buildings },
              ]}
              current={tab}
              onSelect={selectTab}
            />
          )}
        </div>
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

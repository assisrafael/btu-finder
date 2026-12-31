import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { appMessages } from './app.messages.ts';
import { useLanguage, useMessages, type Language } from './i18n.tsx';
import { jobsMessages } from './jobs.messages.ts';
import { AddRoom, JobList, JobOptions, JobScreen, NewJob } from './jobs.tsx';
import { JobReport, Report } from './report.tsx';
import { Result } from './result.tsx';
import { NEW_ROOM, roomResult, translateRoom, type Room } from './room.ts';
import { RoomForm, SeeSize } from './room.tsx';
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
import { RoomList, SaveRoom } from './rooms.tsx';
import { Settings } from './settings.tsx';
import { Button } from './ui/button.tsx';
import { Icon } from './ui/icon.tsx';
import { Tabs } from './ui/tabs.tsx';
import { focusTitle, TopBar } from './ui/top-bar.tsx';
import { UndoNotice, type UndoOffer } from './ui/undo-notice.tsx';
import { UpdateNotice } from './update-notice.tsx';

type TabView = 'list' | 'jobs';
type View = TabView | 'job' | 'form' | 'result' | 'report' | 'jobReport' | 'settings';
/**
 * `jobId` is the job being looked at, or the one the questions were reached from. `from` is the
 * list the settings were opened on.
 *
 * `onResult` marks the screens of a saved room opened on its result: the result stands right on the
 * list or job, and questions opened from it stand on the result. `incomplete` marks the questions of
 * a saved room that had no result to open on.
 */
type Entry = {
  view: View;
  jobId?: string | undefined;
  from?: TabView | undefined;
  onResult?: boolean | undefined;
  incomplete?: boolean | undefined;
};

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
  const [room, setRoom] = useState(NEW_ROOM);
  const [asked, setAsked] = useState(false);
  const [{ view, jobId, from, onResult, incomplete }, setScreen] = useState<Entry>({
    view: 'list',
  });
  const [stored, setStored] = useState(loadRooms);
  // The saved room being worked on, whose changes are kept as they are made.
  const [openId, setOpenId] = useState<string>();
  const [failed, setFailed] = useState(false);
  // Offered until the next change to what is saved, on whatever screen.
  const [undo, setUndo] = useState<UndoOffer>();
  // The room or job just brought back, which takes the focus.
  const [restored, setRestored] = useState<string>();
  // Names typed and not yet saved, kept while other screens are visited.
  const [roomDraft, setRoomDraft] = useState('');
  const [jobDraft, setJobDraft] = useState('');
  // Set after leaving the list, so that coming back to it moves the focus.
  const [left, setLeft] = useState(false);
  // Counts presses of the main button, to move to the first refused field on each.
  const [refusals, setRefusals] = useState(0);
  // Set while going to the questions from a button that is then gone.
  const [entering, setEntering] = useState(false);
  const result = roomResult(room, language);
  const name = stored.rooms.find((saved) => saved.id === openId)?.name;
  const job = stored.jobs.find((saved) => saved.id === jobId);

  useEffect(() => {
    // A reload empties the form, so an entry left from before no longer has its screen.
    history.replaceState(null, '');
    const follow = () => setScreen(currentEntry());
    window.addEventListener('popstate', follow);
    return () => window.removeEventListener('popstate', follow);
  }, []);

  useLayoutEffect(() => {
    document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [refusals]);

  // The button pressed is gone with its screen: leave the focus on the level that is chosen.
  useLayoutEffect(() => {
    if (!entering || view !== 'form') return;
    document.querySelector<HTMLInputElement>(`input[value="${room.level}"]`)?.focus();
    setEntering(false);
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

  // Answers refused after "Edit" leave no result to return to: go on to the list or job.
  useLayoutEffect(() => {
    if (view === 'result' && onResult && !result.ok) {
      goBack(job ? { view: 'job', jobId } : { view: 'list' });
    }
  }, [view, onResult, result.ok]);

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
    setScreen(entry);
    if (from === view) history.back();
  }

  // Takes up a room and shows its first screen, from the list or job on screen.
  function enter(next: Room, id?: string) {
    setRoom(next);
    setOpenId(id);
    setAsked(false);
    setRoomDraft('');
    const origin = view === 'job' ? jobId : undefined;
    if (id !== undefined && roomResult(next, language).ok) {
      show({ view: 'result', jobId: origin, onResult: true });
    } else {
      setEntering(true);
      show({ view: 'form', jobId: origin, incomplete: id !== undefined });
    }
  }

  function open(saved: SavedRoom) {
    enter(translateRoom(saved.room, saved.language, language), saved.id);
  }

  function save(newName: string) {
    const id = addRoom({ name: newName, language, room, jobId: job?.id });
    setOpenId(id);
    kept(id !== undefined);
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

  function submit() {
    setAsked(true);
    if (!result.ok) {
      setRefusals(refusals + 1);
      return;
    }
    // Questions opened from a result go back to it.
    if (onResult) {
      goBack({ view: 'result', jobId, onResult });
      return;
    }
    // A saved room's result takes the place of its questions, so that back leaves the room.
    const entry: Entry = { view: 'result', jobId, onResult: incomplete };
    if (incomplete) history.replaceState(entry, '');
    else history.pushState(entry, '');
    setScreen(entry);
  }

  // The questions, from the result: below it, or on top when the room was opened on the result.
  function ask() {
    setEntering(true);
    if (onResult) show({ view: 'form', jobId, onResult });
    else goBack({ view: 'form', jobId });
  }

  function refine() {
    changeRoom({ ...room, level: room.level === 'quick' ? 'detailed' : 'full' });
    ask();
  }

  // Empties the form for another room: a saved one is left as it is.
  function clear() {
    setOpenId(undefined);
    setRoom(NEW_ROOM);
    setAsked(false);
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
          : screen === 'result'
            ? onResult
              ? origin
              : { view: 'form', jobId }
            : screen === 'report' || (view === 'form' && onResult)
              ? { view: 'result', jobId, onResult }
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
        onBack={previous && (() => goBack(previous))}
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
          onReport={() => show({ view: 'report', jobId, onResult })}
          onRefine={room.level === 'full' ? undefined : refine}
        >
          <SaveRoom name={name} draft={roomDraft} onDraft={setRoomDraft} onSave={save} />
        </Result>
      ) : screen === 'report' && result.ok ? (
        <Report
          name={name}
          total={result.total}
          size={result.size}
          factors={result.factors}
          room={room}
        />
      ) : (
        <>
          {name !== undefined && <p class="result-note">{roomsText.autosaved}</p>}
          <RoomForm
            room={room}
            onChange={changeRoom}
            invalid={asked && !result.ok ? result.invalid : []}
            onSubmit={submit}
          />
        </>
      )}
      {(tab || screen === 'job' || screen === 'form' || failed || undo) && (
        <div class="bottom-bar">
          {failed && (
            <p class="notice save-failed" role="alert">
              {roomsText.saveFailed}
            </p>
          )}
          <UndoNotice offer={undo} undoLabel={roomsText.undo} />
          {screen === 'form' && <SeeSize />}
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
    </main>
  );
}

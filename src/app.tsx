import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { appMessages } from './app.messages.ts';
import { useLanguage, useMessages, type Language } from './i18n.tsx';
import { jobsMessages } from './jobs.messages.ts';
import { JobList, JobScreen } from './jobs.tsx';
import { LanguageSwitch } from './language-switch.tsx';
import { JobReport, Report } from './report.tsx';
import { Result } from './result.tsx';
import { NEW_ROOM, roomResult, translateRoom, type Room } from './room.ts';
import { RoomForm } from './room.tsx';
import { roomsMessages } from './rooms.messages.ts';
import {
  addJob,
  addRoom,
  loadRooms,
  removeJob,
  removeRoom,
  renameJob,
  updateRoom,
  type SavedRoom,
} from './rooms.storage.ts';
import { RoomList, SaveRoom } from './rooms.tsx';
import { Header } from './ui/header.tsx';
import { UpdateNotice } from './update-notice.tsx';

type View = 'list' | 'jobs' | 'job' | 'form' | 'result' | 'report' | 'jobReport';
/** `jobId` is the job being looked at, or the one the questions were reached from. */
type Entry = { view: View; jobId?: string | undefined };

// Each screen after the list has a history entry, so the device's back button returns from it.
const currentEntry = (): Entry => (history.state as Entry | null) ?? { view: 'list' };

export function App() {
  const { language, setLanguage } = useLanguage();
  const text = useMessages(appMessages);
  const roomsText = useMessages(roomsMessages);
  const jobsText = useMessages(jobsMessages);
  const [room, setRoom] = useState(NEW_ROOM);
  const [asked, setAsked] = useState(false);
  const [{ view, jobId }, setScreen] = useState<Entry>({ view: 'list' });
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

  function enter(next: Room, id?: string) {
    setRoom(next);
    setOpenId(id);
    setAsked(false);
    setEntering(true);
    show({ view: 'form', jobId: view === 'job' ? jobId : undefined });
  }

  function open(saved: SavedRoom) {
    enter(translateRoom(saved.room, saved.language, language), saved.id);
  }

  function save(newName: string) {
    const id = addRoom({ name: newName, language, room, jobId: job?.id });
    setOpenId(id);
    kept(id !== undefined);
  }

  function remove(id: string) {
    const ok = removeRoom(id);
    if (ok && id === openId) clear();
    kept(ok);
  }

  function createJob(newName: string) {
    const id = addJob(newName);
    kept(id !== undefined);
    if (id !== undefined) show({ view: 'job', jobId: id });
  }

  function deleteJob(id: string) {
    const ok = removeJob(id);
    kept(ok);
    if (ok) goBack({ view: 'jobs' });
  }

  function submit() {
    setAsked(true);
    if (!result.ok) {
      setRefusals(refusals + 1);
      return;
    }
    history.pushState({ view: 'result', jobId }, '');
    setScreen({ view: 'result', jobId });
  }

  function back() {
    goBack({ view: 'form', jobId });
  }

  function refine() {
    changeRoom({ ...room, level: room.level === 'quick' ? 'detailed' : 'full' });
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
          onJobs={() => show({ view: 'jobs' })}
          onNew={() => enter(NEW_ROOM)}
          onOpen={open}
          onRename={(id, newName) => kept(updateRoom(id, { name: newName }))}
          onRemove={remove}
        />
      ) : view === 'jobs' || ((view === 'job' || view === 'jobReport') && !job) ? (
        <JobList
          jobs={stored.jobs}
          rooms={stored.rooms}
          unreadable={stored.jobsUnreadable}
          onCreate={createJob}
          onOpen={(id) => show({ view: 'job', jobId: id })}
          onBack={() => goBack({ view: 'list' })}
        />
      ) : view === 'job' && job ? (
        <JobScreen
          key={job.id}
          job={job}
          jobs={stored.jobs}
          rooms={stored.rooms}
          onNewRoom={() => enter(NEW_ROOM)}
          onOpenRoom={open}
          onAdd={(id) => kept(updateRoom(id, { jobId: job.id }))}
          onTakeOut={(id) => kept(updateRoom(id, { jobId: undefined }))}
          onRename={(newName) => kept(renameJob(job.id, newName))}
          onRemove={() => deleteJob(job.id)}
          onReport={() => show({ view: 'jobReport', jobId: job.id })}
          onBack={() => goBack({ view: 'jobs' })}
        />
      ) : view === 'jobReport' && job ? (
        <JobReport
          job={job}
          rooms={stored.rooms}
          onBack={() => goBack({ view: 'job', jobId: job.id })}
        />
      ) : view === 'result' && result.ok ? (
        <Result
          total={result.total}
          size={result.size}
          factors={result.factors}
          room={room}
          onRoomChange={changeRoom}
          onBack={back}
          onReport={() => show({ view: 'report', jobId })}
          onRefine={room.level === 'full' ? undefined : refine}
        >
          <SaveRoom name={name} onSave={save} />
        </Result>
      ) : view === 'report' && result.ok ? (
        <Report
          name={name}
          total={result.total}
          size={result.size}
          factors={result.factors}
          room={room}
          onBack={() => goBack({ view: 'result', jobId })}
        />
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
            onList={() => goBack(job ? { view: 'job', jobId } : { view: 'list' })}
            listLabel={job && jobsText.backToJob}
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

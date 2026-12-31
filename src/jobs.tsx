import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { estimateRunningCost } from './calc/cost.ts';
import { jobTotals, type JobTotals } from './calc/totals.ts';
import { costMessages } from './cost.messages.ts';
import { loadPrice } from './cost.tsx';
import { useLanguage, useMessages } from './i18n.tsx';
import { jobsMessages } from './jobs.messages.ts';
import { formatNumber, parseNumber } from './numbers.ts';
import { reportMessages } from './report.messages.ts';
import { roomMessages } from './room.messages.ts';
import { roomResult } from './room.ts';
import { roomsMessages } from './rooms.messages.ts';
import { RoomCard } from './rooms.tsx';
import type { SavedJob, SavedRoom } from './rooms.storage.ts';
import { Button } from './ui/button.tsx';
import { Card } from './ui/card.tsx';
import { Field } from './ui/field.tsx';
import { Menu, MenuButton, useMenu } from './ui/menu.tsx';
import { focusTitle } from './ui/top-bar.tsx';

type NameFormProps = {
  name: string;
  onName: (name: string) => void;
  submit: string;
  onSave: (name: string) => void;
};

function NameForm({ name, onName, submit, onSave }: NameFormProps) {
  const text = useMessages(jobsMessages);
  const [missing, setMissing] = useState(false);
  return (
    <form
      class="room-item"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim() === '') setMissing(true);
        else onSave(name.trim());
      }}
    >
      <Field
        label={text.name}
        value={name}
        onInput={onName}
        error={missing && name.trim() === '' ? text.nameMissing : undefined}
      />
      <Button type="submit">{submit}</Button>
    </form>
  );
}

type NewJobProps = {
  /** The name being typed, kept by the app so that closing the sheet does not lose it. */
  draft: string;
  onDraft: (name: string) => void;
  onCreate: (name: string) => void;
};

/** The main button of the jobs list, which asks for the new job's name. */
export function NewJob({ draft, onDraft, onCreate }: NewJobProps) {
  const text = useMessages(jobsMessages);
  const roomsText = useMessages(roomsMessages);
  const menu = useMenu();

  return (
    <>
      <Button icon="add" buttonRef={menu.button} onClick={menu.show}>
        {text.newJob}
      </Button>
      {menu.open && (
        <Menu title={text.newJob} closeLabel={roomsText.close} onClose={menu.close}>
          <NameForm
            name={draft}
            onName={onDraft}
            submit={text.create}
            onSave={(name) => {
              menu.close();
              onCreate(name);
            }}
          />
        </Menu>
      )}
    </>
  );
}

type JobActions = {
  onRename: (id: string, name: string) => void;
  onRemove: (job: SavedJob) => void;
};

/** The "⋯" button of a job and the menu it opens. */
export function JobOptions({ job, onRename, onRemove }: JobActions & { job: SavedJob }) {
  const roomsText = useMessages(roomsMessages);
  const menu = useMenu();

  return (
    <>
      <MenuButton
        buttonRef={menu.button}
        label={`${roomsText.options}: ${job.name}`}
        onClick={menu.show}
      />
      {menu.open && (
        <JobMenu job={job} onRename={onRename} onRemove={onRemove} onClose={menu.close} />
      )}
    </>
  );
}

type JobMenuProps = JobActions & { job: SavedJob; onClose: () => void };

function JobMenu({ job, onRename, onRemove, onClose }: JobMenuProps) {
  const text = useMessages(jobsMessages);
  const roomsText = useMessages(roomsMessages);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(job.name);

  return (
    <Menu
      title={job.name}
      closeLabel={roomsText.close}
      onClose={onClose}
      step={renaming ? 'rename' : 'actions'}
    >
      {renaming ? (
        <NameForm
          name={name}
          onName={setName}
          submit={text.saveName}
          onSave={(next) => {
            onRename(job.id, next);
            onClose();
          }}
        />
      ) : (
        <>
          <Button variant="secondary" icon="edit" onClick={() => setRenaming(true)}>
            {text.rename}
          </Button>
          <Button
            variant="secondary"
            icon="remove"
            danger
            onClick={() => {
              onClose();
              onRemove(job);
            }}
          >
            {text.remove}
          </Button>
        </>
      )}
    </Menu>
  );
}

type ListProps = JobActions & {
  jobs: readonly SavedJob[];
  rooms: readonly SavedRoom[];
  unreadable: boolean;
  onOpen: (id: string) => void;
};

/** The jobs saved on this device. */
export function JobList({ jobs, rooms, unreadable, onOpen, ...actions }: ListProps) {
  const text = useMessages(jobsMessages);
  useLayoutEffect(focusTitle, []);

  return (
    <>
      {unreadable && <p class="notice">{text.unreadable}</p>}
      {jobs.length === 0 && !unreadable && <p class="list-empty">{text.empty}</p>}
      {jobs.length > 0 && (
        <ul class="rooms">
          {jobs.map((job) => (
            <li key={job.id}>
              <section class="card card-surface room-card">
                <div class="room-card-text">
                  <h3 class="room-name">
                    <button
                      type="button"
                      class="room-open"
                      data-card={job.id}
                      onClick={() => onOpen(job.id)}
                    >
                      {job.name}
                    </button>
                  </h3>
                  <p class="room-details">
                    {text.rooms}: {rooms.filter((saved) => saved.jobId === job.id).length}
                  </p>
                </div>
                <JobOptions job={job} {...actions} />
              </section>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** What a saved room adds to its job, worked from its answers each time: nothing is stored. */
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

function Summary({ count, totals }: { count: number; totals: JobTotals }) {
  const { language } = useLanguage();
  const text = useMessages(jobsMessages);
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

type AddRoomProps = {
  jobs: readonly SavedJob[];
  rooms: readonly SavedRoom[];
  onNewRoom: () => void;
  onAdd: (roomId: string) => void;
};

/** The main button of a job, which offers a new room or a saved one. */
export function AddRoom({ jobs, rooms, onNewRoom, onAdd }: AddRoomProps) {
  const text = useMessages(jobsMessages);
  const roomsText = useMessages(roomsMessages);
  const menu = useMenu();
  // A room belongs to at most one job: only those in none are offered.
  const free = rooms.filter((saved) => !jobs.some((job) => job.id === saved.jobId));

  return (
    <>
      <Button icon="add" buttonRef={menu.button} onClick={menu.show}>
        {text.addRoom}
      </Button>
      {menu.open && (
        <Menu title={text.addRoom} closeLabel={roomsText.close} onClose={menu.close}>
          <Button icon="add" onClick={onNewRoom}>
            {text.newRoom}
          </Button>
          {free.length === 0 && <p class="list-empty">{text.noneToAdd}</p>}
          {free.map((saved) => (
            <Button
              key={saved.id}
              variant="secondary"
              onClick={() => {
                menu.close();
                onAdd(saved.id);
              }}
            >
              {`${text.add} ${saved.name}`}
            </Button>
          ))}
        </Menu>
      )}
    </>
  );
}

type ScreenProps = {
  job: SavedJob;
  jobs: readonly SavedJob[];
  rooms: readonly SavedRoom[];
  onOpenRoom: (saved: SavedRoom) => void;
  onRenameRoom: (id: string, name: string) => void;
  onMoveRoom: (id: string, jobId: string | undefined) => void;
  onRemoveRoom: (saved: SavedRoom) => void;
  onReport: () => void;
};

/** One job: its totals and its rooms. */
export function JobScreen({ job, jobs, rooms, ...actions }: ScreenProps) {
  const { language } = useLanguage();
  const text = useMessages(jobsMessages);
  const roomsText = useMessages(roomsMessages);
  const roomText = useMessages(roomMessages);
  const reportText = useMessages(reportMessages);
  // Set when a room is taken out: its card and menu are gone, so go back to the top.
  const takenOut = useRef(false);

  useLayoutEffect(focusTitle, []);

  useLayoutEffect(() => {
    if (!takenOut.current) return;
    takenOut.current = false;
    focusTitle();
  });

  const price = loadPrice();
  const members = rooms
    .filter((saved) => saved.jobId === job.id)
    .map((saved) => ({ saved, ...roomFigures(saved, price) }));

  return (
    <>
      <Summary count={members.length} totals={jobTotals(members)} />
      {members.length === 0 && <p class="list-empty">{text.noRooms}</p>}
      {members.length > 0 && (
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
                  jobs={jobs}
                  onOpen={actions.onOpenRoom}
                  onRename={actions.onRenameRoom}
                  onMove={(id, jobId) => {
                    takenOut.current = true;
                    actions.onMoveRoom(id, jobId);
                  }}
                  onRemove={actions.onRemoveRoom}
                >
                  {size === null ? (
                    <p class="job-room-missing">
                      {complete ? roomsText.tooLarge : roomsText.incomplete}
                    </p>
                  ) : (
                    <p class="job-room-size">
                      <strong>{formatNumber(size, language)}</strong> BTU/h
                    </p>
                  )}
                </RoomCard>
              </li>
            );
          })}
        </ul>
      )}
      {members.length > 0 && (
        <Button variant="secondary" icon="share" onClick={actions.onReport}>
          {reportText.open}
        </Button>
      )}
    </>
  );
}

import type { ComponentChildren } from 'preact';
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
import type { SavedJob, SavedRoom } from './rooms.storage.ts';
import { Button } from './ui/button.tsx';
import { Card } from './ui/card.tsx';
import { Field } from './ui/field.tsx';
import { focusTitle } from './ui/top-bar.tsx';

type NameFormProps = {
  name: string;
  onName: (name: string) => void;
  submit: string;
  onSave: (name: string) => void;
  children?: ComponentChildren;
};

function NameForm({ name, onName, submit, onSave, children }: NameFormProps) {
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
      {children}
    </form>
  );
}

type ListProps = {
  jobs: readonly SavedJob[];
  rooms: readonly SavedRoom[];
  unreadable: boolean;
  /** The name being typed for a new job, kept by the app while other screens are visited. */
  draft: string;
  onDraft: (name: string) => void;
  onCreate: (name: string) => void;
  onOpen: (id: string) => void;
};

/** The jobs saved on this device. */
export function JobList({ jobs, rooms, unreadable, draft, onDraft, ...actions }: ListProps) {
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
              <Card>
                <h3 class="room-name">{job.name}</h3>
                <p class="room-details">
                  {text.rooms}: {rooms.filter((saved) => saved.jobId === job.id).length}
                </p>
                <Button label={`${text.open} ${job.name}`} onClick={() => actions.onOpen(job.id)}>
                  {text.open}
                </Button>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Card>
        <NameForm name={draft} onName={onDraft} submit={text.create} onSave={actions.onCreate} />
      </Card>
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

type ScreenProps = {
  job: SavedJob;
  jobs: readonly SavedJob[];
  rooms: readonly SavedRoom[];
  onNewRoom: () => void;
  onOpenRoom: (saved: SavedRoom) => void;
  onAdd: (roomId: string) => void;
  onTakeOut: (roomId: string) => void;
  onRename: (name: string) => void;
  onRemove: () => void;
  onReport: () => void;
};

/** One job: its totals and its rooms. */
export function JobScreen({ job, jobs, rooms, ...actions }: ScreenProps) {
  const { language } = useLanguage();
  const text = useMessages(jobsMessages);
  const roomsText = useMessages(roomsMessages);
  const roomText = useMessages(roomMessages);
  const reportText = useMessages(reportMessages);
  const [mode, setMode] = useState<'view' | 'add' | 'rename' | 'remove'>('view');
  const [newName, setNewName] = useState(job.name);
  const previous = useRef(mode);

  useLayoutEffect(focusTitle, []);

  // The button pressed is gone: go back to the top.
  useLayoutEffect(() => {
    if (previous.current === mode) return;
    previous.current = mode;
    if (mode === 'view') focusTitle();
  }, [mode]);

  const price = loadPrice();
  const members = rooms
    .filter((saved) => saved.jobId === job.id)
    .map((saved) => ({ saved, ...roomFigures(saved, price) }));
  // A room belongs to at most one job: only those in none are offered.
  const free = rooms.filter((saved) => !jobs.some((other) => other.id === saved.jobId));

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
                <Card>
                  <div class="job-room">
                    <div>
                      <h3 class="room-name">{saved.name}</h3>
                      <p class="room-details">{details.join(' · ')}</p>
                    </div>
                    {size === null ? (
                      <p class="job-room-missing">
                        {complete ? roomsText.tooLarge : roomsText.incomplete}
                      </p>
                    ) : (
                      <p class="job-room-size">
                        <strong>{formatNumber(size, language)}</strong> BTU/h
                      </p>
                    )}
                  </div>
                  <Button
                    label={`${text.open} ${saved.name}`}
                    onClick={() => actions.onOpenRoom(saved)}
                  >
                    {text.open}
                  </Button>
                  <Button
                    variant="secondary"
                    label={`${text.takeOut}: ${saved.name}`}
                    onClick={() => {
                      actions.onTakeOut(saved.id);
                      focusTitle();
                    }}
                  >
                    {text.takeOut}
                  </Button>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      {mode === 'view' && (
        <>
          <Button onClick={actions.onNewRoom}>{text.newRoom}</Button>
          {members.length > 0 && (
            <Button variant="secondary" onClick={actions.onReport}>
              {reportText.open}
            </Button>
          )}
          <Button variant="secondary" onClick={() => setMode('add')}>
            {text.addSaved}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setNewName(job.name);
              setMode('rename');
            }}
          >
            {text.rename}
          </Button>
          <Button variant="secondary" onClick={() => setMode('remove')}>
            {text.remove}
          </Button>
        </>
      )}
      {mode === 'add' && (
        <Card>
          {free.length === 0 && <p class="list-empty">{text.noneToAdd}</p>}
          {free.map((saved) => (
            <Button
              key={saved.id}
              variant="secondary"
              onClick={() => {
                actions.onAdd(saved.id);
                focusTitle();
              }}
            >
              {`${text.add} ${saved.name}`}
            </Button>
          ))}
          <Button onClick={() => setMode('view')}>{text.done}</Button>
        </Card>
      )}
      {mode === 'rename' && (
        <Card>
          <NameForm
            name={newName}
            onName={setNewName}
            submit={text.saveName}
            onSave={(name) => {
              actions.onRename(name);
              setMode('view');
            }}
          >
            <Button variant="secondary" onClick={() => setMode('view')}>
              {text.cancel}
            </Button>
          </NameForm>
        </Card>
      )}
      {mode === 'remove' && (
        <Card>
          <p class="room-confirm">{text.confirmRemove}</p>
          <Button onClick={actions.onRemove}>{text.remove}</Button>
          <Button variant="secondary" onClick={() => setMode('view')}>
            {text.cancel}
          </Button>
        </Card>
      )}
    </>
  );
}

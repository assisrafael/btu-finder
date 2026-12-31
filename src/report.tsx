import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { detailedDefaults } from './calc/capacity.ts';
import { estimateRunningCost, DEFAULT_COST_INPUTS } from './calc/cost.ts';
import { DEFAULT_VOLTAGE, suggestCircuit } from './calc/electrical.ts';
import type { Size } from './calc/sizes.ts';
import { thermalDefaults } from './calc/thermal.ts';
import { jobTotals, type JobTotals } from './calc/totals.ts';
import { costMessages } from './cost.messages.ts';
import { loadPrice } from './cost.tsx';
import { electricalMessages } from './electrical.messages.ts';
import { fullMessages } from './full.messages.ts';
import { useLanguage, useMessages, type Language } from './i18n.tsx';
import { jobsMessages } from './jobs.messages.ts';
import { roomFigures } from './jobs.tsx';
import { formatNumber, parseNumber } from './numbers.ts';
import { reportMessages } from './report.messages.ts';
import { resultMessages } from './result.messages.ts';
import { roomMessages } from './room.messages.ts';
import { roomResult, translateRoom, type FactorId, type Level, type Room } from './room.ts';
import { roomsMessages } from './rooms.messages.ts';
import type { SavedJob, SavedRoom } from './rooms.storage.ts';
import { Actions, Button } from './ui/button.tsx';

type Row = readonly [label: string, value: string];
interface Section {
  heading: string;
  rows: readonly Row[];
  notes: readonly string[];
}
type RoomTexts = (typeof roomMessages)[Language];

/** What was answered, or the default the calculation used for a question left untouched. */
type InputList = (room: Room, text: RoomTexts, language: Language) => Row[];

// The report is only reached from a result, so what was typed is readable.
const amount = (typed: string | undefined, fallback: number, language: Language) =>
  formatNumber(
    typed === undefined ? fallback : (parseNumber(typed, language) ?? fallback),
    language,
    // Defaults are shown to one decimal, as the form shows them.
    typed === undefined ? 1 : 2,
  );

const quickInputs: InputList = (room, text, language) => [
  [text.area, amount(room.area, 0, language)],
  [text.people, amount(room.people, 0, language)],
  [text.devices, amount(room.devices, 0, language)],
  [text.strongSun, room.strongSun ? text.yes : text.no],
];

const detailedInputs: InputList = (room, text, language) => {
  const report = reportMessages[language];
  const read = (typed: string) => parseNumber(typed, language) ?? NaN;
  const roomUse = room.roomUse ?? 'bedroomOrLiving';
  const defaults = detailedDefaults(read(room.area), read(room.devices), room.strongSun, roomUse);
  const windows = room.windows ?? [{}];
  const windowRows = windows.flatMap((window, index): Row[] => {
    const name = `${text.window} ${index + 1}`;
    return [
      [`${name}: ${text.windowArea}`, amount(window.area, 1.5, language)],
      [
        `${name}: ${text.orientation}`,
        text.orientations[window.orientation ?? defaults.orientation],
      ],
      [`${name}: ${text.protection}`, text.protections[window.protection ?? 'none']],
    ];
  });

  return [
    ...quickInputs(room, text, language),
    ...(windows.length === 0
      ? [[text.windowsTitle, report.noWindows] as const]
      : [...windowRows, [text.glass, text.glasses[room.glass ?? 'common']] as const]),
    [text.ceilingHeight, amount(room.ceilingHeight, 2.7, language)],
    [text.southWall, amount(room.southWall, 0, language)],
    [text.otherWall, amount(room.otherWall, defaults.otherWall, language)],
    [text.innerWall, amount(room.innerWall, defaults.innerWall, language)],
    // The full level replaces wall construction and climate with the material and the city.
    ...(room.level === 'full'
      ? []
      : [[text.wallType, text.wallTypes[room.wallType ?? 'light']] as const]),
    [text.roof, text.roofs[room.roof ?? 'uninsulatedRoof']],
    [text.floorType, text.floorTypes[room.floorType ?? 'anotherFloor']],
    [text.activity, text.activities[room.activity ?? 'seated']],
    [text.roomUse, text.roomUses[roomUse]],
    [text.lampPower, amount(room.lampPower, defaults.lampPower, language)],
    [text.equipmentPower, amount(room.equipmentPower, defaults.equipmentPower, language)],
    ...(room.level === 'full'
      ? []
      : [[text.climate, text.climates[room.climate ?? 'hot']] as const]),
  ];
};

const fullInputs: InputList = (room, text, language) => {
  const full = fullMessages[language];
  const defaults = thermalDefaults(
    room.climate ?? 'hot',
    room.wallType ?? 'light',
    room.strongSun,
    room.windows?.[0]?.orientation,
  );
  const roof = room.roof ?? 'uninsulatedRoof';
  const directions = room.wallDirections ?? [defaults.wallDirection];

  return [
    ...detailedInputs(room, text, language),
    [full.city, room.city ?? defaults.city],
    [full.wallDirections, directions.map((direction) => text.orientations[direction]).join(', ')],
    [full.wallMaterial, full.wallMaterials[room.wallMaterial ?? defaults.wallMaterial]],
    [full.wallColour, full.wallColours[room.wallColour ?? 'medium']],
    ...(roof === 'uninsulatedRoof'
      ? [[full.underRoof, full.underRoofs[room.underRoof ?? 'precastSlab']] as const]
      : []),
    ...(roof === 'anotherFloor'
      ? []
      : [[full.roofColour, full.roofColours[room.roofColour ?? 'clayOrGrey']] as const]),
    [full.airRenewal, room.airRenewal ? text.yes : text.no],
  ];
};

// A new level adds its list here and its labels to the messages.
const INPUTS: Record<Level, InputList> = {
  quick: quickInputs,
  detailed: detailedInputs,
  full: fullInputs,
};

type Result = {
  total: number;
  /** `null` when the total is above the largest size. */
  size: Size | null;
  factors: readonly { id: FactorId; btuh: number }[];
};

const btuh = (value: number, language: Language) => `${formatNumber(value, language)} BTU/h`;
const money = (value: number, language: Language) =>
  new Intl.NumberFormat(language, { style: 'currency', currency: 'BRL' }).format(value);
const today = (language: Language): Row => [
  reportMessages[language].date,
  new Intl.DateTimeFormat(language, { dateStyle: 'long' }).format(new Date()),
];

/** A room's recommendation, inputs, breakdown, running cost and electrical guidance. */
function roomSections(room: Room, { total, size, factors }: Result, language: Language): Section[] {
  const text = reportMessages[language];
  const resultText = resultMessages[language];
  const costText = costMessages[language];
  const electricalText = electricalMessages[language];

  const sections: Section[] = [
    {
      heading: text.result,
      rows: [
        [text.size, size === null ? resultText.tooLarge : btuh(size, language)],
        [resultText.need, btuh(total, language)],
      ],
      notes: size === null ? [resultText.tooLargeExplanation] : [],
    },
    {
      heading: text.inputs,
      rows: INPUTS[room.level](room, roomMessages[language], language),
      notes: [],
    },
    {
      heading: resultText.why,
      rows: factors.map(({ id, btuh: value }): Row => [
        resultText.factors[id],
        btuh(value, language),
      ]),
      notes: [],
    },
  ];

  if (size !== null) {
    const price = loadPrice();
    const read = (typed: string | undefined, fallback: number) =>
      typed === undefined ? fallback : (parseNumber(typed, language) ?? NaN);
    const hoursPerDay = read(room.hoursPerDay, DEFAULT_COST_INPUTS.hoursPerDay);
    const daysPerMonth = read(room.daysPerMonth, DEFAULT_COST_INPUTS.daysPerMonth);
    const cost = estimateRunningCost(size, { price, hoursPerDay, daysPerMonth });
    // Hours or days refused on the result give no figures there, and none here.
    if (cost.status === 'estimated') {
      sections.push({
        heading: costText.title,
        rows: [
          [costText.price, money(price, language)],
          [costText.hoursPerDay, formatNumber(hoursPerDay, language)],
          [costText.daysPerMonth, formatNumber(daysPerMonth, language)],
          ...(['inverter', 'conventional'] as const).flatMap((kind): Row[] => [
            [`${costText[kind]}: ${costText.use}`, formatNumber(cost[kind].useKwh, language)],
            [`${costText[kind]}: ${costText.cost}`, money(cost[kind].cost, language)],
          ]),
        ],
        notes: [costText.estimate],
      });
    }

    const voltage = room.voltage ?? DEFAULT_VOLTAGE;
    const circuit = suggestCircuit(size, voltage);
    const suggested = circuit.status === 'suggested';
    sections.push({
      heading: electricalText.title,
      rows: [
        [electricalText.voltage, `${voltage} V`],
        ...(suggested
          ? ([
              [electricalText.breaker, `${formatNumber(circuit.breakerAmps, language)} A`],
              [electricalText.wire, `${formatNumber(circuit.wireMm2, language)} mm²`],
            ] as const)
          : []),
      ],
      notes: [
        electricalText.phases[voltage],
        suggested ? electricalText.ownCircuit : electricalText.notAvailable,
        electricalText.warning,
      ],
    });
  }

  return sections;
}

const line = ([label, value]: Row) => `${label}: ${value}`;
const sectionText = (section: Section) =>
  [section.heading, ...section.rows.map(line), ...section.notes].join('\n');

const list = (rows: readonly Row[]) => (
  <dl class="report-rows">
    {rows.map(([label, value]) => (
      <div key={label}>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
);

const sectionView = (section: Section, Heading: 'h3' | 'h4' = 'h3') => (
  <section key={section.heading}>
    <Heading>{section.heading}</Heading>
    {list(section.rows)}
    {section.notes.map((note) => (
      <p key={note} class="result-note">
        {note}
      </p>
    ))}
  </section>
);

type DocumentProps = {
  kind: string;
  title: string;
  /** What is sent as text, between the title and the estimate note. */
  blocks: readonly string[];
  back: string;
  onBack: () => void;
  children: ComponentChildren;
};

/** A report on screen, with the ways to print it or send it as text. */
function ReportDocument({ kind, title, blocks, back, onBack, children }: DocumentProps) {
  const text = useMessages(reportMessages);
  const { estimate } = useMessages(resultMessages);
  const heading = useRef<HTMLHeadingElement>(null);
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);

  async function share() {
    setFailed(false);
    try {
      await navigator.share({
        title: `${kind}: ${title}`,
        text: [`${kind}\n${title}`, ...blocks, estimate].join('\n\n'),
      });
    } catch (error) {
      // Closing the share sheet is not a failure.
      if ((error as Error).name !== 'AbortError') setFailed(true);
    }
  }

  return (
    <>
      <article class="report card card-surface">
        <p class="kicker">BTU Finder · {kind}</p>
        <h2 ref={heading} tabIndex={-1} class="list-title">
          {title}
        </h2>
        {children}
        <p class="report-estimate">{estimate}</p>
      </article>
      <Actions>
        <Button onClick={() => window.print()}>{text.print}</Button>
        {typeof navigator.share === 'function' && (
          <Button variant="secondary" onClick={share}>
            {text.share}
          </Button>
        )}
        <Button variant="secondary" onClick={onBack}>
          {back}
        </Button>
      </Actions>
      {failed && (
        <p class="notice" role="alert">
          {text.shareFailed}
        </p>
      )}
    </>
  );
}

type Props = Result & {
  /** Absent while the room is not saved. */
  name: string | undefined;
  room: Room;
  onBack: () => void;
};

/** The room's recommendation as one document. */
export function Report({ name, room, onBack, ...result }: Props) {
  const { language } = useLanguage();
  const text = useMessages(reportMessages);
  const roomText = useMessages(roomMessages);
  const { back } = useMessages(resultMessages);
  const title = name ?? text.unnamed;
  const facts: Row[] = [today(language), [text.level, roomText[room.level]]];
  const sections = roomSections(room, result, language);

  return (
    <ReportDocument
      kind={text.title}
      title={title}
      // The facts follow the title with no blank line.
      blocks={[facts.map(line).join('\n'), ...sections.map(sectionText)]}
      back={back}
      onBack={onBack}
    >
      {list(facts)}
      {sections.map((section) => sectionView(section))}
    </ReportDocument>
  );
}

/** The figures of the job screen, as rows. */
function totalsSection(count: number, totals: JobTotals, language: Language): Section {
  const text = jobsMessages[language];
  const costText = costMessages[language];
  const { monthly } = totals;
  return {
    heading: reportMessages[language].totals,
    rows: [
      [text.rooms, formatNumber(count, language)],
      [text.capacity, btuh(totals.capacity, language)],
      ...(monthly
        ? (['inverter', 'conventional'] as const).flatMap((kind): Row[] => [
            [`${costText[kind]}: ${costText.use}`, formatNumber(monthly[kind].useKwh, language)],
            [`${costText[kind]}: ${costText.cost}`, money(monthly[kind].cost, language)],
          ])
        : []),
    ],
    notes: [
      ...(totals.unsized > 0 ? [`${text.unsized}: ${totals.unsized}`] : []),
      ...(totals.uncosted > 0 ? [`${text.uncosted}: ${totals.uncosted}`] : []),
      ...(monthly ? [text.estimate] : []),
    ],
  };
}

type JobProps = {
  job: SavedJob;
  rooms: readonly SavedRoom[];
  onBack: () => void;
};

/** The job's totals and each of its rooms as one document. */
export function JobReport({ job, rooms, onBack }: JobProps) {
  const { language } = useLanguage();
  const text = useMessages(reportMessages);
  const roomText = useMessages(roomMessages);
  const { incomplete } = useMessages(roomsMessages);
  const { backToJob } = useMessages(jobsMessages);
  const price = loadPrice();

  const members = rooms
    .filter((saved) => saved.jobId === job.id)
    .map((saved) => ({ saved, ...roomFigures(saved, price) }));
  const date = today(language);
  const totals = totalsSection(members.length, jobTotals(members), language);
  const reports = members.map(({ saved }) => {
    const room = translateRoom(saved.room, saved.language, language);
    const result = roomResult(room, language);
    const facts: Row[] = [[text.level, roomText[room.level]]];
    // Refused answers have no figures, and listing them with defaults would mislead.
    const sections = result.ok ? roomSections(room, result, language) : [];
    return { id: saved.id, name: saved.name, facts, sections, missing: !result.ok };
  });

  return (
    <ReportDocument
      kind={text.jobTitle}
      title={job.name}
      blocks={[
        line(date),
        sectionText(totals),
        ...reports.flatMap(({ name, facts, sections, missing }) => [
          [name, ...facts.map(line), ...(missing ? [incomplete] : [])].join('\n'),
          ...sections.map(sectionText),
        ]),
      ]}
      back={backToJob}
      onBack={onBack}
    >
      {list([date])}
      {sectionView(totals)}
      {reports.map(({ id, name, facts, sections, missing }) => (
        <section key={id} class="report-room">
          <h3>{name}</h3>
          {list(facts)}
          {missing && <p class="result-note">{incomplete}</p>}
          {sections.map((section) => sectionView(section, 'h4'))}
        </section>
      ))}
    </ReportDocument>
  );
}

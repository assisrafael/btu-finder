import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { detailedDefaults } from './calc/capacity.ts';
import { estimateRunningCost, DEFAULT_COST_INPUTS } from './calc/cost.ts';
import { DEFAULT_VOLTAGE, suggestCircuit } from './calc/electrical.ts';
import type { Size } from './calc/sizes.ts';
import { costMessages } from './cost.messages.ts';
import { loadPrice } from './cost.tsx';
import { electricalMessages } from './electrical.messages.ts';
import { useLanguage, useMessages, type Language } from './i18n.tsx';
import { formatNumber, parseNumber } from './numbers.ts';
import { reportMessages } from './report.messages.ts';
import { resultMessages } from './result.messages.ts';
import { roomMessages } from './room.messages.ts';
import type { FactorId, Level, Room } from './room.ts';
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
    [text.wallType, text.wallTypes[room.wallType ?? 'light']],
    [text.roof, text.roofs[room.roof ?? 'uninsulatedRoof']],
    [text.floorType, text.floorTypes[room.floorType ?? 'anotherFloor']],
    [text.activity, text.activities[room.activity ?? 'seated']],
    [text.roomUse, text.roomUses[roomUse]],
    [text.lampPower, amount(room.lampPower, defaults.lampPower, language)],
    [text.equipmentPower, amount(room.equipmentPower, defaults.equipmentPower, language)],
    [text.climate, text.climates[room.climate ?? 'hot']],
  ];
};

// A new level adds its list here and its labels to the messages.
const INPUTS: Record<Level, InputList> = { quick: quickInputs, detailed: detailedInputs };

type Props = {
  /** Absent while the room is not saved. */
  name: string | undefined;
  total: number;
  /** `null` when the total is above the largest size. */
  size: Size | null;
  factors: readonly { id: FactorId; btuh: number }[];
  room: Room;
  onBack: () => void;
};

/** The room's recommendation as one document, to print or to send as text. */
export function Report({ name, total, size, factors, room, onBack }: Props) {
  const { language } = useLanguage();
  const text = useMessages(reportMessages);
  const roomText = useMessages(roomMessages);
  const resultText = useMessages(resultMessages);
  const costText = useMessages(costMessages);
  const electricalText = useMessages(electricalMessages);
  const heading = useRef<HTMLHeadingElement>(null);
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);

  const btuh = (value: number) => `${formatNumber(value, language)} BTU/h`;
  const title = name ?? text.unnamed;
  const facts: Row[] = [
    [text.date, new Intl.DateTimeFormat(language, { dateStyle: 'long' }).format(new Date())],
    [text.level, roomText[room.level]],
  ];

  const sections: Section[] = [
    {
      heading: text.result,
      rows: [
        [text.size, size === null ? resultText.tooLarge : btuh(size)],
        [resultText.need, btuh(total)],
      ],
      notes: size === null ? [resultText.tooLargeExplanation] : [],
    },
    { heading: text.inputs, rows: INPUTS[room.level](room, roomText, language), notes: [] },
    {
      heading: resultText.why,
      rows: factors.map(({ id, btuh: value }): Row => [resultText.factors[id], btuh(value)]),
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
      const money = new Intl.NumberFormat(language, { style: 'currency', currency: 'BRL' });
      sections.push({
        heading: costText.title,
        rows: [
          [costText.price, money.format(price)],
          [costText.hoursPerDay, formatNumber(hoursPerDay, language)],
          [costText.daysPerMonth, formatNumber(daysPerMonth, language)],
          ...(['inverter', 'conventional'] as const).flatMap((kind): Row[] => [
            [`${costText[kind]}: ${costText.use}`, formatNumber(cost[kind].useKwh, language)],
            [`${costText[kind]}: ${costText.cost}`, money.format(cost[kind].cost)],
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

  const line = ([label, value]: Row) => `${label}: ${value}`;
  const asText = [
    [text.title, title, ...facts.map(line)],
    ...sections.map((section) => [section.heading, ...section.rows.map(line), ...section.notes]),
    [resultText.estimate],
  ]
    .map((block) => block.join('\n'))
    .join('\n\n');

  async function share() {
    setFailed(false);
    try {
      await navigator.share({ title: `${text.title}: ${title}`, text: asText });
    } catch (error) {
      // Closing the share sheet is not a failure.
      if ((error as Error).name !== 'AbortError') setFailed(true);
    }
  }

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

  return (
    <>
      <article class="report card card-surface">
        <p class="kicker">BTU Finder · {text.title}</p>
        <h2 ref={heading} tabIndex={-1} class="list-title">
          {title}
        </h2>
        {list(facts)}
        {sections.map((section) => (
          <section key={section.heading}>
            <h3>{section.heading}</h3>
            {list(section.rows)}
            {section.notes.map((note) => (
              <p key={note} class="result-note">
                {note}
              </p>
            ))}
          </section>
        ))}
        <p class="report-estimate">{resultText.estimate}</p>
      </article>
      <Actions>
        <Button onClick={() => window.print()}>{text.print}</Button>
        {typeof navigator.share === 'function' && (
          <Button variant="secondary" onClick={share}>
            {text.share}
          </Button>
        )}
        <Button variant="secondary" onClick={onBack}>
          {resultText.back}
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

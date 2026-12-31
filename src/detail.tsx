import { detailedDefaults } from './calc/capacity.ts';
import { useLanguage, useMessages } from './i18n.tsx';
import { parseNumber, toInputText } from './numbers.ts';
import { roomMessages } from './room.messages.ts';
import type { Room, RoomWindow } from './room.ts';
import { Button } from './ui/button.tsx';
import { Card } from './ui/card.tsx';
import { Field } from './ui/field.tsx';
import { Segmented } from './ui/segmented.tsx';

type Props = {
  room: Room;
  onChange: (room: Room) => void;
  /** The refused answers, explained next to their fields. */
  invalid: readonly string[];
};

type NumberKey =
  | 'ceilingHeight'
  | 'southWall'
  | 'otherWall'
  | 'innerWall'
  | 'lampPower'
  | 'equipmentPower';

const MAX_WINDOWS = 4;

/** Lists an answer's choices with their labels, in the order the labels are written. */
export function options<T extends string>(labels: Record<T, string>) {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

/**
 * The questions the detailed level adds to the quick ones (docs/CALCULATIONS.md 4.2). The full level
 * asks them too, except the two it replaces with closer ones: wall construction and climate.
 */
export function DetailQuestions({ room, onChange, invalid }: Props) {
  const { language } = useLanguage();
  const text = useMessages(roomMessages);
  const full = room.level === 'full';

  // What an untouched question shows: its default, or nothing while it cannot be worked out.
  const number = (value: string) => parseNumber(value, language) ?? NaN;
  const defaults = detailedDefaults(
    number(room.area),
    number(room.devices),
    room.strongSun,
    room.roomUse ?? 'bedroomOrLiving',
  );
  const shown = (value: number) =>
    Number.isFinite(value) ? toInputText(Math.round(value * 10) / 10, language) : '';

  function numberField(key: NumberKey, fallback: number) {
    const value = room[key];
    const error = invalid.includes(key)
      ? text[value?.trim() === '' ? 'numberMissing' : (`${key}Invalid` as const)]
      : undefined;
    return (
      <Field
        label={text[key]}
        value={value ?? shown(fallback)}
        onInput={(next) => onChange({ ...room, [key]: next })}
        inputMode="decimal"
        error={error}
      />
    );
  }

  const windows: readonly RoomWindow[] = room.windows ?? [{}];
  const changeWindow = (index: number, change: RoomWindow) =>
    onChange({
      ...room,
      windows: windows.map((window, i) => (i === index ? { ...window, ...change } : window)),
    });

  return (
    <>
      <Card>
        <h2 class="card-title">{text.windowsTitle}</h2>
        {windows.map((window, index) => (
          <fieldset key={index} class="group">
            <legend>
              {text.window} {index + 1}
            </legend>
            <Field
              label={text.windowArea}
              value={window.area ?? shown(1.5)}
              onInput={(area) => changeWindow(index, { area })}
              inputMode="decimal"
              error={
                invalid.includes(`windows.${index}.area`)
                  ? text[window.area?.trim() === '' ? 'numberMissing' : 'windowAreaInvalid']
                  : undefined
              }
            />
            <Segmented
              legend={text.orientation}
              layout="grid"
              options={options(text.orientations)}
              value={window.orientation ?? defaults.orientation}
              onChange={(orientation) => changeWindow(index, { orientation })}
            />
            <Segmented
              legend={text.protection}
              layout="column"
              options={options(text.protections)}
              value={window.protection ?? 'none'}
              onChange={(protection) => changeWindow(index, { protection })}
            />
            <Button
              variant="secondary"
              onClick={() => onChange({ ...room, windows: windows.filter((_, i) => i !== index) })}
            >
              {text.removeWindow} {index + 1}
            </Button>
          </fieldset>
        ))}
        {windows.length < MAX_WINDOWS && (
          <Button
            variant="secondary"
            onClick={() => onChange({ ...room, windows: [...windows, {}] })}
          >
            {text.addWindow}
          </Button>
        )}
        <Segmented
          legend={text.glass}
          options={options(text.glasses)}
          value={room.glass ?? 'common'}
          onChange={(glass) => onChange({ ...room, glass })}
        />
      </Card>
      <Card>
        <h2 class="card-title">{text.buildingTitle}</h2>
        {numberField('ceilingHeight', 2.7)}
        {numberField('southWall', 0)}
        {numberField('otherWall', defaults.otherWall)}
        {numberField('innerWall', defaults.innerWall)}
        {!full && (
          <Segmented
            legend={text.wallType}
            layout="column"
            options={options(text.wallTypes)}
            value={room.wallType ?? 'light'}
            onChange={(wallType) => onChange({ ...room, wallType })}
          />
        )}
        <Segmented
          legend={text.roof}
          layout="column"
          options={options(text.roofs)}
          value={room.roof ?? 'uninsulatedRoof'}
          onChange={(roof) => onChange({ ...room, roof })}
        />
        <Segmented
          legend={text.floorType}
          options={options(text.floorTypes)}
          value={room.floorType ?? 'anotherFloor'}
          onChange={(floorType) => onChange({ ...room, floorType })}
        />
      </Card>
      <Card>
        <h2 class="card-title">{full ? text.useOnlyTitle : text.useTitle}</h2>
        <Segmented
          legend={text.activity}
          layout="column"
          options={options(text.activities)}
          value={room.activity ?? 'seated'}
          onChange={(activity) => onChange({ ...room, activity })}
        />
        <Segmented
          legend={text.roomUse}
          layout="column"
          options={options(text.roomUses)}
          value={room.roomUse ?? 'bedroomOrLiving'}
          onChange={(roomUse) => onChange({ ...room, roomUse })}
        />
        {numberField('lampPower', defaults.lampPower)}
        {numberField('equipmentPower', defaults.equipmentPower)}
        {!full && (
          <Segmented
            legend={text.climate}
            layout="column"
            options={options(text.climates)}
            value={room.climate ?? 'hot'}
            onChange={(climate) => onChange({ ...room, climate })}
          />
        )}
      </Card>
    </>
  );
}

import { DetailQuestions } from './detail.tsx';
import { FullQuestions } from './full.tsx';
import type { CapacityResult } from './calc/capacity.ts';
import { useLanguage, useMessages } from './i18n.tsx';
import { formatNumber } from './numbers.ts';
import { resultMessages } from './result.messages.ts';
import { roomMessages } from './room.messages.ts';
import { roomsMessages } from './rooms.messages.ts';
import type { FactorId, Room } from './room.ts';
import { Button } from './ui/button.tsx';
import { Card } from './ui/card.tsx';
import { Field } from './ui/field.tsx';
import { Segmented } from './ui/segmented.tsx';

type Props = {
  name: string;
  onName: (name: string) => void;
  nameError: string | undefined;
  room: Room;
  onChange: (room: Room) => void;
  /** The refused answers, explained next to their fields. */
  invalid: readonly string[];
  onSubmit: () => void;
};

const FORM_ID = 'room-form';

type Needed = keyof (typeof roomMessages)['en']['needed'];

/** The questions' main button, which stands outside their form to stay at the bottom. */
export function SaveRoom() {
  const { save } = useMessages(roomsMessages);
  return (
    <Button type="submit" form={FORM_ID} icon="save">
      {save}
    </Button>
  );
}

/** The size for the answers so far, or what is still needed to give one. */
export function Estimate({ result }: { result: CapacityResult<FactorId> }) {
  const { language } = useLanguage();
  const text = useMessages(roomMessages);
  const resultText = useMessages(resultMessages);

  function needed(invalid: readonly string[]) {
    // Every window's area is called the same.
    const names = invalid.map(
      (field) => text.needed[field.replace(/^windows\.\d+\.area$/, 'windowArea') as Needed],
    );
    return [...new Set(names)].join(', ');
  }

  return (
    <div class="estimate">
      <div aria-live="polite">
        {!result.ok ? (
          <p class="estimate-needed">
            {text.stillNeeded}: {needed(result.invalid)}
          </p>
        ) : result.size === null ? (
          <>
            <p class="estimate-title">{resultText.tooLarge}</p>
            <p class="estimate-note">
              {resultText.need}: {formatNumber(result.total, language)} BTU/h
            </p>
            <p class="estimate-note">{resultText.tooLargeExplanation}</p>
          </>
        ) : (
          <p class="estimate-size">
            {text.estimatedSize}: <strong>{formatNumber(result.size, language)} BTU/h</strong>
          </p>
        )}
      </div>
      {result.ok && <p class="estimate-note">{resultText.estimate}</p>}
    </div>
  );
}

export function RoomForm({ name, onName, nameError, room, onChange, invalid, onSubmit }: Props) {
  const text = useMessages(roomMessages);
  const roomsText = useMessages(roomsMessages);

  function error(field: 'area' | 'people' | 'devices') {
    if (!invalid.includes(field)) return undefined;
    const kind = room[field].trim() === '' ? 'Missing' : 'Invalid';
    return text[`${field}${kind}`];
  }

  return (
    <form
      id={FORM_ID}
      class="form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <Card>
        <Field label={roomsText.name} value={name} onInput={onName} error={nameError} />
      </Card>
      <Segmented
        legend={text.level}
        options={[
          { value: 'quick', label: text.quick },
          { value: 'detailed', label: text.detailed },
          { value: 'full', label: text.full },
        ]}
        value={room.level}
        onChange={(level) => onChange({ ...room, level })}
      />
      <Card>
        <Field
          label={text.area}
          value={room.area}
          onInput={(area) => onChange({ ...room, area })}
          inputMode="decimal"
          error={error('area')}
        />
        <Field
          label={text.people}
          value={room.people}
          onInput={(people) => onChange({ ...room, people })}
          inputMode="numeric"
          error={error('people')}
        />
        <Field
          label={text.devices}
          value={room.devices}
          onInput={(devices) => onChange({ ...room, devices })}
          inputMode="numeric"
          error={error('devices')}
        />
        <Segmented
          legend={text.strongSun}
          options={[
            { value: 'no', label: text.no },
            { value: 'yes', label: text.yes },
          ]}
          value={room.strongSun ? 'yes' : 'no'}
          onChange={(value) => onChange({ ...room, strongSun: value === 'yes' })}
        />
      </Card>
      {room.level !== 'quick' && (
        <DetailQuestions room={room} onChange={onChange} invalid={invalid} />
      )}
      {room.level === 'full' && <FullQuestions room={room} onChange={onChange} invalid={invalid} />}
    </form>
  );
}

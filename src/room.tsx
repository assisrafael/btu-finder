import { DetailQuestions } from './detail.tsx';
import { FullQuestions } from './full.tsx';
import { useMessages } from './i18n.tsx';
import { roomMessages } from './room.messages.ts';
import type { Room } from './room.ts';
import { roomsMessages } from './rooms.messages.ts';
import { Actions, Button } from './ui/button.tsx';
import { Card } from './ui/card.tsx';
import { Field } from './ui/field.tsx';
import { Segmented } from './ui/segmented.tsx';

type Props = {
  room: Room;
  onChange: (room: Room) => void;
  /** The refused answers, explained next to their fields. */
  invalid: readonly string[];
  onSubmit: () => void;
  onClear: () => void;
  onList: () => void;
  /** Says where `onList` goes, when that is not the saved rooms. */
  listLabel?: string | undefined;
};

export function RoomForm({ room, onChange, invalid, onSubmit, onClear, onList, listLabel }: Props) {
  const text = useMessages(roomMessages);
  const { myRooms } = useMessages(roomsMessages);

  function error(field: 'area' | 'people' | 'devices') {
    if (!invalid.includes(field)) return undefined;
    const kind = room[field].trim() === '' ? 'Missing' : 'Invalid';
    return text[`${field}${kind}`];
  }

  return (
    <form
      class="form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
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
      <Actions>
        <Button type="submit">{text.calculate}</Button>
        <Button variant="secondary" onClick={onClear}>
          {text.clear}
        </Button>
        <Button variant="secondary" onClick={onList}>
          {listLabel ?? myRooms}
        </Button>
      </Actions>
    </form>
  );
}

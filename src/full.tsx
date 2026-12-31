import { CITIES } from './calc/climate.ts';
import { thermalDefaults } from './calc/thermal.ts';
import { options } from './detail.tsx';
import { fullMessages } from './full.messages.ts';
import { useMessages } from './i18n.tsx';
import { roomMessages } from './room.messages.ts';
import type { Room } from './room.ts';
import { Card } from './ui/card.tsx';
import { Checks } from './ui/checks.tsx';
import { Segmented } from './ui/segmented.tsx';
import { Select } from './ui/select.tsx';

type Props = {
  room: Room;
  onChange: (room: Room) => void;
  /** The refused answers, explained next to their fields. */
  invalid: readonly string[];
};

const cities = CITIES.map(({ name, state }) => ({ value: name, label: `${name} (${state})` })).sort(
  (a, b) => a.value.localeCompare(b.value, 'pt-BR'),
);

/** The questions the full level adds to the detailed ones (docs/THERMAL_LOAD.md 3.2). */
export function FullQuestions({ room, onChange, invalid }: Props) {
  const text = useMessages(fullMessages);
  const { orientations, no, yes } = useMessages(roomMessages);

  // What an untouched question shows.
  const defaults = thermalDefaults(
    room.climate ?? 'hot',
    room.wallType ?? 'light',
    room.strongSun,
    room.windows?.[0]?.orientation,
  );
  const roof = room.roof ?? 'uninsulatedRoof';

  return (
    <>
      <Card>
        <h2 class="card-title">{text.locationTitle}</h2>
        <Select
          label={text.city}
          options={cities}
          value={room.city ?? defaults.city}
          onChange={(city) => onChange({ ...room, city })}
          error={invalid.includes('city') ? text.cityInvalid : undefined}
        />
      </Card>
      <Card>
        <h2 class="card-title">{text.constructionTitle}</h2>
        <Checks
          legend={text.wallDirections}
          hint={text.wallDirectionsHint}
          options={options(orientations)}
          values={room.wallDirections ?? [defaults.wallDirection]}
          onChange={(wallDirections) => onChange({ ...room, wallDirections })}
          error={invalid.includes('wallDirections') ? text.wallDirectionsInvalid : undefined}
        />
        <Segmented
          legend={text.wallMaterial}
          layout="column"
          options={options(text.wallMaterials)}
          value={room.wallMaterial ?? defaults.wallMaterial}
          onChange={(wallMaterial) => onChange({ ...room, wallMaterial })}
        />
        <Segmented
          legend={text.wallColour}
          options={options(text.wallColours)}
          value={room.wallColour ?? 'medium'}
          onChange={(wallColour) => onChange({ ...room, wallColour })}
        />
        {roof === 'uninsulatedRoof' && (
          <Segmented
            legend={text.underRoof}
            layout="column"
            options={options(text.underRoofs)}
            value={room.underRoof ?? 'precastSlab'}
            onChange={(underRoof) => onChange({ ...room, underRoof })}
          />
        )}
        {roof !== 'anotherFloor' && (
          <Segmented
            legend={text.roofColour}
            layout="column"
            options={options(text.roofColours)}
            value={room.roofColour ?? 'clayOrGrey'}
            onChange={(roofColour) => onChange({ ...room, roofColour })}
          />
        )}
      </Card>
      <Card>
        <h2 class="card-title">{text.airTitle}</h2>
        <Segmented
          legend={text.airRenewal}
          options={[
            { value: 'no', label: no },
            { value: 'yes', label: yes },
          ]}
          value={room.airRenewal ? 'yes' : 'no'}
          onChange={(value) => onChange({ ...room, airRenewal: value === 'yes' })}
        />
      </Card>
    </>
  );
}

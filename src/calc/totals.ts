/** The totals of the rooms of a location: the sums of each room's own figures. */
import type { MonthlyEstimate, RunningCost } from './cost.ts';
import type { Size } from './sizes.ts';

export interface RoomFigures {
  /** `null` when no size is recommended: answers are incomplete, or the need is too large. */
  size: Size | null;
  cost: RunningCost;
}

export interface LocationTotals {
  /** BTU/h to buy. */
  capacity: number;
  /** Rooms with no size, which are in no total. */
  unsized: number;
  /** Rooms with a size whose use cannot be estimated: they are in the capacity only. */
  uncosted: number;
  /** Absent when no room has an estimate. */
  monthly: { inverter: MonthlyEstimate; conventional: MonthlyEstimate } | undefined;
}

// Added in cents, so that the total is exactly the sum of what each room shows.
const add = (values: readonly MonthlyEstimate[]): MonthlyEstimate => ({
  useKwh: values.reduce((sum, value) => sum + value.useKwh, 0),
  cost: values.reduce((sum, value) => sum + Math.round(value.cost * 100), 0) / 100,
});

export function locationTotals(rooms: readonly RoomFigures[]): LocationTotals {
  const sized = rooms.filter((room) => room.size !== null);
  const estimates = sized.flatMap((room) => (room.cost.status === 'estimated' ? [room.cost] : []));
  return {
    capacity: sized.reduce((sum, room) => sum + room.size!, 0),
    unsized: rooms.length - sized.length,
    uncosted: sized.length - estimates.length,
    monthly:
      estimates.length === 0
        ? undefined
        : {
            inverter: add(estimates.map((estimate) => estimate.inverter)),
            conventional: add(estimates.map((estimate) => estimate.conventional)),
          },
  };
}

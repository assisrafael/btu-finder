import { expect, test } from 'vitest';
import { estimateRunningCost } from './cost.ts';
import { locationTotals } from './totals.ts';

test('adds the figures each room shows, to the cent', () => {
  const room = { size: 12000, cost: estimateRunningCost(12000) } as const;
  expect(locationTotals([room, room, room])).toEqual({
    capacity: 36000,
    unsized: 0,
    uncosted: 0,
    monthly: {
      inverter: { useKwh: 174, cost: 174.63 },
      conventional: { useKwh: 306, cost: 306.93 },
    },
  });
});

test('counts the rooms it leaves out', () => {
  expect(
    locationTotals([
      { size: null, cost: estimateRunningCost(null) },
      { size: 9000, cost: estimateRunningCost(9000, { hoursPerDay: 25 }) },
    ]),
  ).toEqual({ capacity: 9000, unsized: 1, uncosted: 1, monthly: undefined });
});

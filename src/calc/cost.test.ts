import { describe, expect, test } from 'vitest';
import { estimateRunningCost, type CostInputs } from './cost.ts';

describe('worked examples (docs/CALCULATIONS.md 5.4)', () => {
  test('C1, defaults', () => {
    expect(estimateRunningCost(12000)).toEqual({
      status: 'estimated',
      inverter: { useKwh: 58, cost: 58.21 },
      conventional: { useKwh: 102, cost: 102.31 },
    });
  });

  test('C2, typed values', () => {
    expect(estimateRunningCost(22000, { hoursPerDay: 6, daysPerMonth: 20, price: 0.95 })).toEqual({
      status: 'estimated',
      inverter: { useKwh: 53, cost: 50.69 },
      conventional: { useKwh: 94, cost: 89.09 },
    });
  });

  test('C3, large unit, long hours', () => {
    expect(estimateRunningCost(60000, { hoursPerDay: 10, daysPerMonth: 22, price: 1.2 })).toEqual({
      status: 'estimated',
      inverter: { useKwh: 267, cost: 320.16 },
      conventional: { useKwh: 469, cost: 562.7 },
    });
  });
});

test('shows nothing when no size is recommended', () => {
  expect(estimateRunningCost(null)).toEqual({ status: 'no-size' });
});

test.each<Partial<CostInputs>>([
  { hoursPerDay: 1, daysPerMonth: 1, price: 0.01 },
  { hoursPerDay: 24, daysPerMonth: 31, price: 10 },
  { price: 0.29 },
])('accepts %o', (inputs) => {
  expect(estimateRunningCost(9000, inputs).status).toBe('estimated');
});

test.each<[keyof CostInputs, number]>([
  ['hoursPerDay', 0],
  ['hoursPerDay', 25],
  ['hoursPerDay', 1.5],
  ['hoursPerDay', Number.NaN],
  ['daysPerMonth', 0],
  ['daysPerMonth', 32],
  ['daysPerMonth', 2.5],
  ['price', 0],
  ['price', 10.01],
  ['price', 0.855],
  ['price', Number.NaN],
  ['price', Number.POSITIVE_INFINITY],
])('refuses %s = %s', (field, value) => {
  expect(estimateRunningCost(9000, { [field]: value })).toEqual({
    status: 'refused',
    fields: [field],
  });
});

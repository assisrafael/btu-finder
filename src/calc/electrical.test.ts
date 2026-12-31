import { describe, expect, test } from 'vitest';
import { suggestCircuit, VOLTAGES } from './electrical.ts';
import { SIZES } from './sizes.ts';

const suggested = (breakerAmps: number, wireMm2: number) => ({
  status: 'suggested',
  breakerAmps,
  wireMm2,
});
const notAvailable = { status: 'not-available' };

describe('worked examples (docs/CALCULATIONS.md 6.5)', () => {
  test('E1', () => expect(suggestCircuit(9000, 220)).toEqual(suggested(10, 2.5)));
  test('E2', () => expect(suggestCircuit(12000, 127)).toEqual(suggested(16, 2.5)));
  test('E3', () => expect(suggestCircuit(30000, 220)).toEqual(suggested(25, 4)));
  test('E4', () => expect(suggestCircuit(9000, 127)).toEqual(notAvailable));
  test('E5', () => expect(suggestCircuit(55000, 220)).toEqual(notAvailable));
  test('E6', () => expect(suggestCircuit(48000, 380)).toEqual(notAvailable));
  test('E7', () => {
    for (const voltage of VOLTAGES) {
      expect(suggestCircuit(null, voltage)).toEqual({ status: 'no-size' });
    }
  });
});

test('every size at every voltage matches the table in 6.3', () => {
  const table = SIZES.map((size) => [
    size,
    ...VOLTAGES.map((voltage) => {
      const result = suggestCircuit(size, voltage);
      if (result.status !== 'suggested') return result.status;
      return `${result.breakerAmps} A, ${result.wireMm2} mm²`;
    }),
  ]);
  const no = 'not-available';
  expect(table).toEqual([
    [9000, no, '10 A, 2.5 mm²', no],
    [12000, '16 A, 2.5 mm²', '13 A, 2.5 mm²', no],
    [18000, no, '20 A, 2.5 mm²', no],
    [22000, no, '20 A, 4 mm²', no],
    [24000, no, '20 A, 2.5 mm²', no],
    [30000, no, '25 A, 4 mm²', no],
    [36000, no, '25 A, 4 mm²', no],
    [48000, no, '25 A, 6 mm²', no],
    [55000, no, no, no],
    [60000, no, '32 A, 6 mm²', no],
  ]);
});

test('uses 220 V when no voltage is chosen', () => {
  expect(suggestCircuit(9000)).toEqual(suggested(10, 2.5));
});

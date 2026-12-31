/** Monthly electricity use and cost (docs/CALCULATIONS.md section 5). */
import type { Size } from './sizes.ts';

export interface CostInputs {
  hoursPerDay: number;
  daysPerMonth: number;
  /** R$/kWh, with taxes. */
  price: number;
}

export const DEFAULT_COST_INPUTS: Readonly<CostInputs> = {
  hoursPerDay: 8,
  daysPerMonth: 30,
  price: 1,
};

/** Assumed seasonal cooling index (IDRS), in Wh of cooling per Wh of electricity. */
const IDRS = { inverter: 5.8, conventional: 3.3 } as const;
const LOAD_FACTOR = 0.4;
const BTU_PER_WATT_HOUR = 3.4121;

export interface MonthlyEstimate {
  /** Whole kWh. */
  useKwh: number;
  /** Reais, to cents, worked from the unrounded use. */
  cost: number;
}

export type RunningCost =
  | { status: 'estimated'; inverter: MonthlyEstimate; conventional: MonthlyEstimate }
  /** No size is recommended, so there is nothing to estimate. */
  | { status: 'no-size' }
  /** Some answers are missing or impossible; `fields` names them. */
  | { status: 'refused'; fields: (keyof CostInputs)[] };

function isWholeBetween(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}

function isPrice(value: number): boolean {
  // Number.isFinite also rejects values that are not numbers at all, such as null.
  if (!Number.isFinite(value) || value < 0.01 || value > 10) return false;
  // Up to two decimals: the value survives a round trip through cents.
  return Math.round(value * 100) / 100 === value;
}

/**
 * Estimates a month of use for a unit of the recommended size (`null` when none is).
 * An input left `undefined` takes its default; any other impossible value is refused.
 */
export function estimateRunningCost(
  size: Size | null,
  inputs: Partial<CostInputs> = {},
): RunningCost {
  if (size === null) return { status: 'no-size' };

  const {
    hoursPerDay = DEFAULT_COST_INPUTS.hoursPerDay,
    daysPerMonth = DEFAULT_COST_INPUTS.daysPerMonth,
    price = DEFAULT_COST_INPUTS.price,
  } = inputs;

  const fields: (keyof CostInputs)[] = [];
  if (!isWholeBetween(hoursPerDay, 1, 24)) fields.push('hoursPerDay');
  if (!isWholeBetween(daysPerMonth, 1, 31)) fields.push('daysPerMonth');
  if (!isPrice(price)) fields.push('price');
  if (fields.length > 0) return { status: 'refused', fields };

  const monthly = (idrs: number): MonthlyEstimate => {
    const watts = size / BTU_PER_WATT_HOUR;
    const kwh = ((watts / idrs) * LOAD_FACTOR * hoursPerDay * daysPerMonth) / 1000;
    return { useKwh: Math.round(kwh), cost: Math.round(kwh * price * 100) / 100 };
  };

  return {
    status: 'estimated',
    inverter: monthly(IDRS.inverter),
    conventional: monthly(IDRS.conventional),
  };
}

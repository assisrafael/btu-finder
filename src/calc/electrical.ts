/** Breaker and wire suggestions (docs/CALCULATIONS.md section 6). */
import type { Size } from './sizes.ts';

export const VOLTAGES = [127, 220, 380] as const;
export type Voltage = (typeof VOLTAGES)[number];
export const DEFAULT_VOLTAGE: Voltage = 220;

export interface Circuit {
  breakerAmps: number;
  wireMm2: number;
}

const circuit = (breakerAmps: number, wireMm2: number): Circuit => ({ breakerAmps, wireMm2 });

/**
 * The table of 6.3. `null` means no sourced figure was found: never fill one in from a
 * neighbouring size or another voltage.
 */
const SUGGESTIONS: Record<Size, Record<Voltage, Circuit | null>> = {
  9000: { 127: null, 220: circuit(10, 2.5), 380: null },
  12000: { 127: circuit(16, 2.5), 220: circuit(13, 2.5), 380: null },
  18000: { 127: null, 220: circuit(20, 2.5), 380: null },
  22000: { 127: null, 220: circuit(20, 4), 380: null },
  24000: { 127: null, 220: circuit(20, 2.5), 380: null },
  30000: { 127: null, 220: circuit(25, 4), 380: null },
  36000: { 127: null, 220: circuit(25, 4), 380: null },
  48000: { 127: null, 220: circuit(25, 6), 380: null },
  55000: { 127: null, 220: null, 380: null },
  60000: { 127: null, 220: circuit(32, 6), 380: null },
};

export type ElectricalGuidance =
  | ({ status: 'suggested' } & Circuit)
  | { status: 'not-available' }
  /** No size is recommended, so no guidance is shown. */
  | { status: 'no-size' };

export function suggestCircuit(
  size: Size | null,
  voltage: Voltage = DEFAULT_VOLTAGE,
): ElectricalGuidance {
  if (size === null) return { status: 'no-size' };
  const found = SUGGESTIONS[size][voltage];
  return found ? { status: 'suggested', ...found } : { status: 'not-available' };
}

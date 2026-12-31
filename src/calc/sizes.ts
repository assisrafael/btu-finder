/** Sizes sold, in BTU/h, smallest first (docs/CALCULATIONS.md 2.2). */
export const SIZES = [9000, 12000, 18000, 22000, 24000, 30000, 36000, 48000, 55000, 60000] as const;

export type Size = (typeof SIZES)[number];

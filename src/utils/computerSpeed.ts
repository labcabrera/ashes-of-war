/**
 * How long each order of the computer is seen, in milliseconds.
 */
export const COMPUTER_PAUSES = { slow: 2200, normal: 1100, fast: 250 };
export type ComputerSpeed = keyof typeof COMPUTER_PAUSES;
export const COMPUTER_SPEEDS = Object.keys(COMPUTER_PAUSES) as ComputerSpeed[];

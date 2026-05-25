/**
 * Hint contract used by every level.
 *
 * tier 1 → vague: tells the player WHAT TO LOOK AT.
 * tier 2 → narrow: shows COMPUTED VALUES for this device.
 * tier 3 → direct: gives EXACT ACTION + reasoning.
 *
 * `html` is rendered inside the action log. `highlight` (optional) is a CSS
 * selector that the level component can target to flash the relevant UI.
 */
export interface Hint {
  tier: 1 | 2 | 3;
  html: string;
  highlight?: string;
}

/** Each level component implements this to expose its hints to the GameService. */
export interface LevelComponent {
  getHints(): Hint[];
}

export interface LogEntry {
  text: string;
  kind: 'info' | 'ok' | 'bad' | 'hint';
}

export type ModalKind = 'win' | 'lose' | 'intro';
export interface ModalState {
  kind: ModalKind;
  title: string;
  body: string;
  actions: { label: string; primary?: boolean; onClick: () => void }[];
}

/** Difficulty tiers — 5 levels each, 50 total. */
export interface TierInfo {
  name: string;
  color: string;
  /** Default timer in seconds applied when a level begins (0 = no timer). */
  timerSec: number;
  /** Mistakes allowed before the device deactivates. */
  maxMistakes: number;
  /**
   * Generic complexity factor used by levels to scale their own
   * parameter ranges: more wires, more choices, more decoys, narrower
   * tolerances, additional puzzle phases, etc. 1 = trivial → 10 = brutal.
   */
  complexity: number;
  /** How many independent puzzle phases a level should run, if it supports phases. */
  phases: number;
}
export const TIERS: TierInfo[] = [
  { name: 'TOO EASY',     color: '#00ff88', timerSec:   0, maxMistakes: 3, complexity:  1, phases: 1 },
  { name: 'EASY',         color: '#9bff5a', timerSec: 120, maxMistakes: 3, complexity:  2, phases: 1 },
  { name: 'INTERMEDIATE', color: '#00f0ff', timerSec: 180, maxMistakes: 3, complexity:  3, phases: 2 },
  { name: 'MEDIUM',       color: '#ffd400', timerSec: 210, maxMistakes: 3, complexity:  4, phases: 2 },
  { name: 'HARD',         color: '#ff8a2a', timerSec: 210, maxMistakes: 2, complexity:  5, phases: 3 },
  { name: 'VERY HARD',    color: '#ff3344', timerSec: 240, maxMistakes: 2, complexity:  6, phases: 3 },
  { name: 'LEGEND',       color: '#b265ff', timerSec: 240, maxMistakes: 2, complexity:  7, phases: 4 },
  { name: 'ULTRA LEGEND', color: '#ff2ea8', timerSec: 240, maxMistakes: 1, complexity:  8, phases: 4 },
  { name: 'MYTHIC',       color: '#00e1ff', timerSec: 270, maxMistakes: 1, complexity:  9, phases: 5 },
  { name: 'IMPOSSIBLE',   color: '#ff0044', timerSec: 360, maxMistakes: 1, complexity: 10, phases: 6 },
];
export const TOTAL_LEVELS = 50;
export function tierIndex(level: number): number {
  return Math.min(TIERS.length - 1, Math.max(0, Math.floor((level - 1) / 5)));
}
export function tierOf(level: number): TierInfo {
  return TIERS[tierIndex(level)];
}

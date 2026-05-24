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
}
export const TIERS: TierInfo[] = [
  { name: 'TOO EASY',     color: '#00ff88' },
  { name: 'EASY',         color: '#9bff5a' },
  { name: 'INTERMEDIATE', color: '#00f0ff' },
  { name: 'MEDIUM',       color: '#ffd400' },
  { name: 'HARD',         color: '#ff8a2a' },
  { name: 'VERY HARD',    color: '#ff3344' },
  { name: 'LEGEND',       color: '#b265ff' },
  { name: 'ULTRA LEGEND', color: '#ff2ea8' },
  { name: 'MYTHIC',       color: '#00e1ff' },
  { name: 'IMPOSSIBLE',   color: '#ff0044' },
];
export const TOTAL_LEVELS = 50;
export function tierOf(level: number): TierInfo {
  const i = Math.min(TIERS.length - 1, Math.max(0, Math.floor((level - 1) / 5)));
  return TIERS[i];
}

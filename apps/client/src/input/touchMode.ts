import type Phaser from 'phaser';

/**
 * Whether to show on-screen controls.
 * `?touch=1` / `?touch=0` in the URL forces it (handy for testing on desktop).
 * Otherwise: a touch screen whose primary pointer is coarse (phones/tablets, not touch laptops).
 */
export function isTouchMode(game: Phaser.Game): boolean {
  const forced = new URLSearchParams(window.location.search).get('touch');
  if (forced === '1') return true;
  if (forced === '0') return false;
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return game.device.input.touch && coarse;
}

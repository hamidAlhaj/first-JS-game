/**
 * A telegraphed mark on the floor (pyramid bosses). It shows for `delay` s, then goes off once
 * (`damage` / `root` to players inside), then, if `life` > 0, stays as a zone that slows (`slow`)
 * or burns (`dot` every 0.25 s) whoever stands in it.
 * Serpent lanes: after the delay the head runs from (x, y) to (x2, y2) during `life`, hitting what it touches.
 */
export type MarkStyle = 'glyph' | 'star' | 'arrows' | 'net' | 'water' | 'time' | 'venom' | 'serpent' | 'portal' | 'shadow';

export interface MarkState {
  id: string;
  ownerId: string;
  style: MarkStyle;
  x: number;
  y: number;
  /** Serpent lane end point. */
  x2: number;
  y2: number;
  radius: number;
  /** Seconds left before it goes off (telegraph). */
  delay: number;
  /** Full telegraph time (renderers show progress). */
  delayTotal: number;
  /** Seconds the zone stays after going off (0 = gone at once). */
  life: number;
  lifeTotal: number;
  damage: number;
  /** 0..1 slower while inside. */
  slow: number;
  /** Damage every 0.25 s while inside (no invulnerability frames). */
  dot: number;
  /** Seconds a player hit is rooted (Neith's net). */
  root: number;
  /** Players already hit by this mark's strike / serpent (once each). */
  hitIds: string[];
  dotTimer: number;
}

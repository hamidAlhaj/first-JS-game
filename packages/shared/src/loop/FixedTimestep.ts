import { LOGIC_HZ, MAX_FRAME_DELTA_MS, MAX_STEPS_PER_FRAME } from '../config/game';

export type FixedStepFn = (dtSeconds: number, tick: number) => void;

/**
 * Accumulator-based fixed-timestep driver.
 * Feed it the real frame delta; it calls `step` 0..N times at exactly 1/hz seconds.
 * The returned alpha (0..1) can be used by the renderer to interpolate.
 */
export class FixedTimestep {
  readonly stepMs: number;
  readonly stepSeconds: number;
  private accumulator = 0;
  private currentTick = 0;

  constructor(
    hz: number = LOGIC_HZ,
    private readonly maxStepsPerFrame: number = MAX_STEPS_PER_FRAME,
  ) {
    this.stepMs = 1000 / hz;
    this.stepSeconds = 1 / hz;
  }

  /** Total logic ticks run so far. */
  get tick(): number {
    return this.currentTick;
  }

  advance(frameDeltaMs: number, step: FixedStepFn): number {
    this.accumulator += Math.min(Math.max(frameDeltaMs, 0), MAX_FRAME_DELTA_MS);
    let steps = 0;
    while (this.accumulator >= this.stepMs && steps < this.maxStepsPerFrame) {
      step(this.stepSeconds, this.currentTick);
      this.currentTick++;
      this.accumulator -= this.stepMs;
      steps++;
    }
    if (steps === this.maxStepsPerFrame && this.accumulator >= this.stepMs) {
      // Too far behind: drop the backlog instead of trying to catch up forever.
      this.accumulator %= this.stepMs;
    }
    return this.accumulator / this.stepMs;
  }

  reset(): void {
    this.accumulator = 0;
    this.currentTick = 0;
  }
}

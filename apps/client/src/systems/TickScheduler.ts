import { LOGIC_HZ } from '@alaa/shared';

interface Scheduled {
  atTick: number;
  fn: () => void;
}

/**
 * Runs callbacks after a delay measured in logic ticks (not render time),
 * so game-flow timers (death screen, respawns) stay in step with the simulation.
 */
export class TickScheduler {
  private readonly items: Scheduled[] = [];

  /** Schedule `fn` to run `seconds` of logic time after `nowTick`. */
  after(nowTick: number, seconds: number, fn: () => void): void {
    this.items.push({ atTick: nowTick + Math.round(seconds * LOGIC_HZ), fn });
  }

  /** Call once per logic tick. */
  run(tick: number): void {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      if (item && tick >= item.atTick) {
        this.items.splice(i, 1);
        item.fn();
      }
    }
  }

  clear(): void {
    this.items.length = 0;
  }
}

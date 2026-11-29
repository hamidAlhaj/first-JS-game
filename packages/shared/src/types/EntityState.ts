/** Base shape of every simulated entity: plain, serializable data only. */
export interface EntityState {
  readonly id: string;
  x: number;
  y: number;
}

/**
 * Enemy definitions. Step 3 only has the training dummy (a debug target);
 * the six real enemies from GAME_DESIGN.md are added in step 4.
 */
export interface EnemyConfig {
  readonly id: string;
  readonly name: string;
  readonly hp: number;
  /** Body radius in px (used for hits, knockback and auto-aim). */
  readonly radius: number;
}

export const TRAINING_DUMMY: EnemyConfig = {
  id: 'training_dummy',
  name: 'Training Dummy',
  hp: 40,
  radius: 6,
};

export const ENEMIES: Readonly<Record<string, EnemyConfig>> = {
  [TRAINING_DUMMY.id]: TRAINING_DUMMY,
};

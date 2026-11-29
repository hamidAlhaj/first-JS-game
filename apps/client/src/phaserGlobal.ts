import Phaser from 'phaser';

/**
 * rexrainbow plugins read the global `Phaser` when they are imported, but Phaser's
 * ESM build does not set it. main.ts imports this module first.
 */
(globalThis as { Phaser?: typeof Phaser }).Phaser = Phaser;

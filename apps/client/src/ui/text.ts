import type Phaser from 'phaser';
import { Theme } from '../config/theme';

export interface LabelOptions {
  size?: number;
  color?: string;
  bold?: boolean;
  stroke?: boolean;
  align?: 'left' | 'center' | 'right';
}

/** Crisp pixel-UI text with the game's font. Origin defaults to centre. */
export function label(scene: Phaser.Scene, x: number, y: number, text: string, o: LabelOptions = {}): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, text, {
      fontFamily: Theme.fontFamily,
      fontSize: `${o.size ?? 10}px`,
      color: o.color ?? Theme.text,
      fontStyle: o.bold ? 'bold' : 'normal',
      stroke: '#000000',
      strokeThickness: o.stroke ? 3 : 0,
      align: o.align ?? 'center',
    })
    .setOrigin(0.5)
    .setResolution(4);
}

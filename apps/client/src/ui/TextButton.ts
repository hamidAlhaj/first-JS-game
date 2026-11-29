import Phaser from 'phaser';
import { AudioSystem } from '../audio/AudioSystem';
import { SoundKeys } from '../audio/soundBank';
import { Theme } from '../config/theme';

export interface TextButtonOptions {
  width?: number;
  height?: number;
  fontSize?: number;
}

/** Simple pixel-style button (rectangle + label) that works with mouse and touch. */
export class TextButton extends Phaser.GameObjects.Container {
  private readonly bg: Phaser.GameObjects.Rectangle;
  private readonly text: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    label: string,
    onClick: () => void,
    options: TextButtonOptions = {},
  ) {
    super(scene, x, y);
    const width = options.width ?? 96;
    const height = options.height ?? 22;

    this.bg = scene.add.rectangle(0, 0, width, height, Theme.buttonFill).setStrokeStyle(1, Theme.buttonStroke);
    this.text = scene.add
      .text(0, 0, label, {
        fontFamily: Theme.fontFamily,
        fontSize: `${options.fontSize ?? 12}px`,
        color: Theme.text,
      })
      .setOrigin(0.5)
      .setResolution(4);

    this.add([this.bg, this.text]);
    this.setSize(width, height);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerover', () => this.bg.setFillStyle(Theme.buttonFillHover));
    this.on('pointerout', () => this.bg.setFillStyle(Theme.buttonFill));
    this.on('pointerup', () => {
      AudioSystem.play(SoundKeys.UiClick);
      onClick();
    });

    scene.add.existing(this);
  }

  setText(value: string): this {
    this.text.setText(value);
    return this;
  }
}

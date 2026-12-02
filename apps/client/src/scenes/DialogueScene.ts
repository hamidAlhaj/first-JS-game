import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, localize } from '@alaa/shared';
import type { Localized, StoryLine } from '@alaa/shared';
import { fitCamera } from '../config/display';
import { STORY_FONT, Theme } from '../config/theme';
import { SaveManager } from '../save/SaveManager';
import { SceneKeys } from './SceneKeys';

export interface DialogueSceneData {
  lines: readonly StoryLine[];
  onDone: () => void;
  /** Buttons after the last line (the level 11 choice); the box closes only through them. */
  choices?: readonly Localized[];
  onChoice?: (index: number) => void;
}

const BOX = { h: 74, margin: 10, pad: 10 } as const;
/** Unicode right-to-left embedding: Phaser's own `rtl` style draws nothing at resolution > 1. */
const RLE = '\u202B';
const PDF = '\u202C';
/** Typewriter speed, characters per second. */
const CHARS_PER_SECOND = 38;

/**
 * Story dialogue box at the bottom (speaker name, typewriter text, tap / click / Space to continue).
 * The game below is paused while it shows (locally — see docs/PHASE2_REVIEW.md for co-op).
 * Arabic (default) is drawn right-to-left with the bundled Cairo font.
 */
export class DialogueScene extends Phaser.Scene {
  private dialog!: DialogueSceneData;
  private index = 0;
  private choosing = false;
  private shown = 0;
  private full = '';
  /** The full text already word-wrapped into lines (typewriter reveals across them). */
  private lines: string[] = [];
  private rtl = false;
  private body!: Phaser.GameObjects.Text;
  private name!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;

  constructor() {
    super(SceneKeys.Dialogue);
  }

  init(data: DialogueSceneData): void {
    this.dialog = data;
    this.index = 0;
    this.choosing = false;
  }

  create(): void {
    fitCamera(this);
    const rtl = SaveManager.settings.language === 'ar';
    this.rtl = rtl;
    const x0 = BOX.margin;
    const y0 = GAME_HEIGHT - BOX.h - BOX.margin;
    const w = GAME_WIDTH - BOX.margin * 2;
    // dim the game a little, catch taps anywhere
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.35).setOrigin(0).setInteractive().on('pointerup', () => this.advance());
    const g = this.add.graphics();
    g.fillStyle(0x0d1420, 0.94).fillRoundedRect(x0, y0, w, BOX.h, 6);
    g.lineStyle(1, 0xffd54a, 0.9).strokeRoundedRect(x0, y0, w, BOX.h, 6);

    const textX = rtl ? x0 + w - BOX.pad : x0 + BOX.pad;
    const style = { fontFamily: STORY_FONT, color: Theme.text };
    this.name = this.add
      .text(textX, y0 - 2, '', { ...style, fontSize: '11px', fontStyle: 'bold', color: Theme.accent, backgroundColor: '#0d1420', padding: { x: 6, y: 1 } })
      .setOrigin(rtl ? 1 : 0, 0.5);
    this.body = this.add
      .text(textX, y0 + 14, '', { ...style, fontSize: '10px', align: rtl ? 'right' : 'left', wordWrap: { width: w - BOX.pad * 2 }, lineSpacing: 2 })
      .setOrigin(rtl ? 1 : 0, 0);
    this.hint = this.add
      .text(rtl ? x0 + BOX.pad : x0 + w - BOX.pad, y0 + BOX.h - 8, this.dir(rtl ? '◀ اضغط للمتابعة' : 'tap to continue ▶'), { ...style, fontSize: '7px', color: Theme.textDim })
      .setOrigin(rtl ? 0 : 1, 0.5)
      .setAlpha(0);

    this.input.keyboard?.on('keydown-SPACE', () => this.advance());
    this.input.keyboard?.on('keydown-ENTER', () => this.advance());
    this.showLine();
  }

  override update(_time: number, delta: number): void {
    if (this.shown >= this.full.length) return;
    this.shown = Math.min(this.full.length, this.shown + (delta / 1000) * CHARS_PER_SECOND);
    this.body.setText(this.reveal(Math.floor(this.shown)));
    if (this.shown >= this.full.length) this.hint.setAlpha(1);
  }

  private showLine(): void {
    const lang = SaveManager.settings.language;
    const line = this.dialog.lines[this.index];
    if (!line) return;
    this.name.setText(this.dir(localize(line.speaker, lang)));
    this.full = localize(line.text, lang);
    this.lines = this.body.getWrappedText(this.full);
    this.shown = 0;
    this.body.setText('');
    this.hint.setAlpha(0);
  }

  /** Right-to-left embedding for Arabic (so "..." and "!" land on the correct side). */
  private dir(text: string): string {
    return this.rtl ? `${RLE}${text}${PDF}` : text;
  }

  /** The first `count` characters of the wrapped lines, each line in its own direction run. */
  private reveal(count: number): string {
    const out: string[] = [];
    let left = count;
    for (const l of this.lines) {
      if (left <= 0) break;
      out.push(this.dir(l.slice(0, left)));
      left -= l.length + 1; // +1: the space the wrap removed
    }
    return out.join('\n');
  }

  /** First tap finishes the typing, the next one goes on (or closes). */
  private advance(): void {
    if (this.shown < this.full.length) {
      this.shown = this.full.length;
      this.body.setText(this.reveal(this.full.length));
      this.hint.setAlpha(1);
      return;
    }
    this.index++;
    if (this.index < this.dialog.lines.length) {
      this.showLine();
      return;
    }
    const choices = this.dialog.choices;
    if (choices?.length) {
      this.index--;
      this.showChoices(choices);
      return;
    }
    const done = this.dialog.onDone;
    this.scene.stop();
    done();
  }

  /** Big buttons above the box (Arabic order: first choice on the right). */
  private showChoices(choices: readonly Localized[]): void {
    if (this.choosing) return;
    this.choosing = true;
    this.hint.setAlpha(0);
    const lang = SaveManager.settings.language;
    const y = GAME_HEIGHT - BOX.h - BOX.margin - 26;
    const n = choices.length;
    choices.forEach((c, i) => {
      const slot = this.rtl ? n - 1 - i : i;
      const x = GAME_WIDTH / 2 + (slot - (n - 1) / 2) * 110;
      const bg = this.add.rectangle(x, y, 96, 26, 0x2a1a08, 0.96).setStrokeStyle(1.5, 0xffd54a).setInteractive({ useHandCursor: true });
      this.add.text(x, y, this.dir(localize(c, lang)), { fontFamily: STORY_FONT, fontSize: '12px', fontStyle: 'bold', color: Theme.accent }).setOrigin(0.5);
      bg.on('pointerover', () => bg.setFillStyle(0x4a2e10));
      bg.on('pointerout', () => bg.setFillStyle(0x2a1a08));
      bg.on('pointerup', () => {
        const pick = this.dialog.onChoice;
        this.scene.stop();
        pick?.(i);
      });
    });
    // keyboard: 1 / 2
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      const i = Number(e.key) - 1;
      if (i >= 0 && i < n) {
        const pick = this.dialog.onChoice;
        this.scene.stop();
        pick?.(i);
      }
    });
  }
}

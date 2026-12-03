import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SHOP, localize } from '@alaa/shared';
import { TextureKeys, textureDisplayScale } from '../assets/manifest';
import { fitCamera } from '../config/display';
import { STORY_FONT, Theme } from '../config/theme';
import { SaveManager } from '../save/SaveManager';
import { TextButton } from '../ui/TextButton';
import { SceneKeys } from './SceneKeys';

const RLE = '‫';
const PDF = '‬';

/** Main-menu shop: spend the gold kept from every run on permanent upgrades (config/shop.ts). */
export class ShopScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Shop);
  }

  create(): void {
    fitCamera(this);
    const lang = SaveManager.settings.language;
    const ar = lang === 'ar';
    const dir = (t: string): string => (ar ? `${RLE}${t}${PDF}` : t);
    const text = (x: number, y: number, t: string, size: number, color: string = Theme.text): Phaser.GameObjects.Text =>
      this.add.text(x, y, dir(t), { fontFamily: STORY_FONT, fontSize: `${size}px`, color }).setOrigin(0.5);

    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0d1420, 1).setOrigin(0);
    text(GAME_WIDTH / 2, 22, ar ? 'المتجر' : 'SHOP', 18, Theme.accent);
    this.add.image(GAME_WIDTH / 2 - 26, 44, TextureKeys.Coin).setScale(1.4 * textureDisplayScale(TextureKeys.Coin));
    const gold = text(GAME_WIDTH / 2 + 4, 44, '', 12, Theme.accent);

    const rows: { refresh: () => void }[] = [];
    SHOP.forEach((item, i) => {
      const y = 76 + i * 40;
      this.add.rectangle(GAME_WIDTH / 2, y, 380, 34, 0x221f2e, 1).setStrokeStyle(1, 0x4a4858);
      text(GAME_WIDTH / 2 - 80, y - 6, localize(item.name, lang), 10);
      const lvl = text(GAME_WIDTH / 2 - 80, y + 9, '', 8, Theme.textDim);
      const btn = new TextButton(this, GAME_WIDTH / 2 + 120, y, '', () => {
        if (SaveManager.buy(item.id)) refreshAll();
        else this.cameras.main.shake(80, 0.004);
      }, { width: 110, height: 24, fontSize: 9 });
      rows.push({
        refresh: () => {
          const level = SaveManager.get().upgrades[item.id] ?? 0;
          const price = item.prices[level];
          lvl.setText(`${level} / ${item.prices.length}`);
          btn.setText(price === undefined ? (ar ? 'مكتمل' : 'MAXED') : `${ar ? 'شراء' : 'BUY'}  ${price}`);
          btn.setAlpha(price !== undefined && SaveManager.get().totalCoins >= price ? 1 : 0.5);
        },
      });
    });
    const refreshAll = (): void => {
      gold.setText(`${SaveManager.get().totalCoins}`);
      for (const r of rows) r.refresh();
    };
    refreshAll();

    new TextButton(this, GAME_WIDTH / 2, GAME_HEIGHT - 20, ar ? 'رجوع' : 'BACK', () => this.scene.start(SceneKeys.Menu), { width: 90 });
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start(SceneKeys.Menu));
  }
}

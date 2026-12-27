/**
 * TileInfoUI - 左下のタイル情報パネル
 * カーソルの下のタイル（神の力が ON のときは選んだタイル）の資源を、バー付きで表示する。
 */

import type Phaser from "phaser";
import type { Tile } from "../../game-systems/world/map";
import { createTextStyle, drawPanel, FONT_SIZE, UI_COLORS } from "./theme";

type ResourceKey = "food" | "wood" | "ore";

const RESOURCE_ROWS: Array<{
  key: ResourceKey;
  name: string;
  color: string;
  barColor: number;
}> = [
  { key: "food", name: "食料", color: UI_COLORS.food, barColor: 0xa8e063 },
  { key: "wood", name: "木材", color: UI_COLORS.wood, barColor: 0xd9a066 },
  { key: "ore", name: "鉱石", color: UI_COLORS.ore, barColor: 0xc8d0da },
];

/** 地形の日本語名 */
const TILE_TYPE_NAMES: Record<string, string> = {
  water: "水",
  land: "平地",
  forest: "森",
  mountain: "山",
  road: "道",
};

const BAR_X = 64;
const BAR_WIDTH = 120;
const BAR_HEIGHT = 10;
const ROW_TOP = 50;
const ROW_HEIGHT = 30;
const FOOTER_TOP = ROW_TOP + 3 * ROW_HEIGHT + 4;

/** パネルに出す1タイル分の情報 */
export interface TileInfoView {
  x: number;
  y: number;
  tile: Tile;
  /** 0-1。1 で完全に回復している */
  recoveryProgress: number;
  /** 神の力で選んで固定しているか */
  pinned: boolean;
}

export class TileInfoUI {
  static readonly WIDTH = 300;
  static readonly HEIGHT = 170;

  private panel: Phaser.GameObjects.Container;
  private titleText: Phaser.GameObjects.Text;
  private bars: Phaser.GameObjects.Graphics;
  private valueTexts: Phaser.GameObjects.Text[] = [];
  private footerText: Phaser.GameObjects.Text;
  private rowObjects: Phaser.GameObjects.GameObject[] = [];

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.panel = scene.add.container(x, y);
    this.panel.setDepth(1002);
    this.panel.setScrollFactor(0);

    const background = scene.add.graphics();
    drawPanel(background, TileInfoUI.WIDTH, TileInfoUI.HEIGHT);
    this.panel.add(background);

    this.titleText = scene.add.text(
      16,
      12,
      "",
      createTextStyle(FONT_SIZE.title, UI_COLORS.accent, { bold: true }),
    );
    this.panel.add(this.titleText);

    this.bars = scene.add.graphics();
    this.panel.add(this.bars);
    this.rowObjects.push(this.bars);

    RESOURCE_ROWS.forEach((row, index) => {
      const rowY = ROW_TOP + index * ROW_HEIGHT;
      const name = scene.add.text(
        16,
        rowY,
        row.name,
        createTextStyle(FONT_SIZE.normal, row.color, { bold: true }),
      );
      const value = scene.add.text(
        BAR_X + BAR_WIDTH + 12,
        rowY,
        "",
        createTextStyle(FONT_SIZE.small),
      );
      this.valueTexts.push(value);
      this.rowObjects.push(name, value);
      this.panel.add([name, value]);
    });

    this.footerText = scene.add.text(
      16,
      FOOTER_TOP,
      "",
      createTextStyle(FONT_SIZE.small, UI_COLORS.textDim),
    );
    this.panel.add(this.footerText);

    this.panel.setVisible(false);
  }

  /** パネルを出す / 隠す */
  setVisible(visible: boolean): void {
    this.panel.setVisible(visible);
  }

  /** パネルが画面に出ているか */
  isVisible(): boolean {
    return this.panel.visible;
  }

  /** パネルの位置を変える */
  setPosition(x: number, y: number): void {
    this.panel.setPosition(x, y);
  }

  /** パネルの上端（画面座標） */
  getTop(): number {
    return this.panel.y;
  }

  /** 画面上の点がパネルの中にあるか */
  contains(screenX: number, screenY: number): boolean {
    if (!this.panel.visible) return false;
    return (
      screenX >= this.panel.x &&
      screenX <= this.panel.x + TileInfoUI.WIDTH &&
      screenY >= this.panel.y &&
      screenY <= this.panel.y + TileInfoUI.HEIGHT
    );
  }

  /** タイルの情報を表示する。null ならタイルが無いことを示す */
  update(view: TileInfoView | null): void {
    if (!view) {
      this.titleText.setText("タイル");
      for (const obj of this.rowObjects) {
        (obj as unknown as { setVisible(v: boolean): void }).setVisible(false);
      }
      this.footerText.setY(ROW_TOP);
      this.footerText.setText("マップにカーソルを合わせてください");
      return;
    }

    for (const obj of this.rowObjects) {
      (obj as unknown as { setVisible(v: boolean): void }).setVisible(true);
    }
    this.footerText.setY(FOOTER_TOP);

    const { x, y, tile } = view;
    const typeName = TILE_TYPE_NAMES[tile.type] ?? tile.type;
    this.titleText.setText(
      `${view.pinned ? "選択中 " : ""}タイル (${x}, ${y}) ${typeName}`,
    );

    this.bars.clear();
    RESOURCE_ROWS.forEach((row, index) => {
      const amount = tile.resources[row.key];
      const max = tile.maxResources[row.key];
      const ratio = max > 0 ? Math.max(0, Math.min(1, amount / max)) : 0;
      const barY = ROW_TOP + index * ROW_HEIGHT + 6;

      this.bars.fillStyle(0x1a1109, 1);
      this.bars.fillRoundedRect(BAR_X, barY, BAR_WIDTH, BAR_HEIGHT, 4);
      if (ratio > 0) {
        this.bars.fillStyle(row.barColor, 1);
        this.bars.fillRoundedRect(
          BAR_X,
          barY,
          BAR_WIDTH * ratio,
          BAR_HEIGHT,
          4,
        );
      }

      this.valueTexts[index].setText(`${amount.toFixed(1)} / ${max}`);
    });

    const depletion = ((1 - view.recoveryProgress) * 100).toFixed(0);
    this.footerText.setText(
      `枯渇 ${depletion}%   高さ ${tile.height.toFixed(2)}`,
    );
  }
}

/**
 * VillageDetailUI - 村をクリックしたときに出る詳細パネル
 * 人口、3資源の蓄え（バー）、需給の状態を表示する。
 */

import type Phaser from "phaser";
import type { Village } from "../../game-systems/world/village";
import { createTextStyle, drawPanel, FONT_SIZE, UI_COLORS } from "./theme";
import { getSettlementLabel, getSettlementTier } from "./village-visuals";

type ResourceKey = "food" | "wood" | "ore";

interface ResourceRow {
  key: ResourceKey;
  name: string;
  color: string;
  barColor: number;
}

const RESOURCE_ROWS: ResourceRow[] = [
  { key: "food", name: "食料", color: UI_COLORS.food, barColor: 0xa8e063 },
  { key: "wood", name: "木材", color: UI_COLORS.wood, barColor: 0xd9a066 },
  { key: "ore", name: "鉱石", color: UI_COLORS.ore, barColor: 0xc8d0da },
];

/** 需給レベルの日本語と色 */
const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  surplus: { label: "余裕", color: UI_COLORS.good },
  balanced: { label: "安定", color: UI_COLORS.text },
  shortage: { label: "不足", color: UI_COLORS.warn },
  critical: { label: "危機", color: UI_COLORS.danger },
};

const BAR_WIDTH = 100;
const BAR_HEIGHT = 10;

export class VillageDetailUI {
  static readonly WIDTH = 300;
  static readonly HEIGHT = 190;

  private panel: Phaser.GameObjects.Container;
  private titleText: Phaser.GameObjects.Text;
  private populationText: Phaser.GameObjects.Text;
  private bars: Phaser.GameObjects.Graphics;
  private valueTexts: Phaser.GameObjects.Text[] = [];
  private statusTexts: Phaser.GameObjects.Text[] = [];

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.panel = scene.add.container(x, y);
    this.panel.setDepth(1003);
    this.panel.setScrollFactor(0);

    const background = scene.add.graphics();
    drawPanel(background, VillageDetailUI.WIDTH, VillageDetailUI.HEIGHT);
    this.panel.add(background);

    this.titleText = scene.add.text(
      16,
      12,
      "",
      createTextStyle(FONT_SIZE.title, UI_COLORS.accent, { bold: true }),
    );
    this.populationText = scene.add.text(
      16,
      44,
      "",
      createTextStyle(FONT_SIZE.normal),
    );
    this.panel.add([this.titleText, this.populationText]);

    this.bars = scene.add.graphics();
    this.panel.add(this.bars);

    RESOURCE_ROWS.forEach((row, index) => {
      const rowY = 82 + index * 34;
      const name = scene.add.text(
        16,
        rowY,
        row.name,
        createTextStyle(FONT_SIZE.normal, row.color, { bold: true }),
      );
      const value = scene.add.text(
        168,
        rowY,
        "",
        createTextStyle(FONT_SIZE.small),
      );
      const status = scene.add.text(
        246,
        rowY,
        "",
        createTextStyle(FONT_SIZE.normal, UI_COLORS.text, { bold: true }),
      );
      this.valueTexts.push(value);
      this.statusTexts.push(status);
      this.panel.add([name, value, status]);
    });

    this.panel.setVisible(false);
  }

  /** パネルが画面に出ているか */
  isVisible(): boolean {
    return this.panel.visible;
  }

  /** パネルの位置を変える */
  setPosition(x: number, y: number): void {
    this.panel.setPosition(x, y);
  }

  /** 画面上の点がパネルの中にあるか */
  contains(screenX: number, screenY: number): boolean {
    if (!this.panel.visible) return false;
    return (
      screenX >= this.panel.x &&
      screenX <= this.panel.x + VillageDetailUI.WIDTH &&
      screenY >= this.panel.y &&
      screenY <= this.panel.y + VillageDetailUI.HEIGHT
    );
  }

  /** 村の情報を表示する。null なら閉じる */
  show(village: Village | null): void {
    if (!village) {
      this.panel.setVisible(false);
      return;
    }
    this.panel.setVisible(true);
    this.update(village);
  }

  /** 表示中の村の数値を更新する */
  update(village: Village): void {
    const tier = getSettlementTier(village.population);
    this.titleText.setText(
      `${getSettlementLabel(tier)} (${village.x}, ${village.y})`,
    );
    this.populationText.setText(`人口 ${village.population}`);

    const capacity =
      village.economy?.stock?.capacity > 0
        ? village.economy.stock.capacity
        : 100;

    this.bars.clear();
    RESOURCE_ROWS.forEach((row, index) => {
      const amount = village.storage[row.key];
      const ratio = Math.max(0, Math.min(1, amount / capacity));
      const barX = 60;
      const barY = 88 + index * 34;

      this.bars.fillStyle(0x1a1109, 1);
      this.bars.fillRoundedRect(barX, barY, BAR_WIDTH, BAR_HEIGHT, 4);
      if (ratio > 0) {
        this.bars.fillStyle(row.barColor, 1);
        this.bars.fillRoundedRect(barX, barY, BAR_WIDTH * ratio, BAR_HEIGHT, 4);
      }

      this.valueTexts[index].setText(
        `${Math.floor(amount)}/${Math.floor(capacity)}`,
      );

      const level = village.economy?.supplyDemandStatus?.[row.key];
      const status = STATUS_LABELS[level] ?? {
        label: "-",
        color: UI_COLORS.text,
      };
      this.statusTexts[index].setText(status.label);
      this.statusTexts[index].setColor(status.color);
    });
  }
}

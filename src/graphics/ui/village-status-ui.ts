/**
 * VillageStatusUI - 資源不足表示UIシステム
 * 要件 4.1, 4.2, 4.3, 4.4 に対応
 */

import type Phaser from "phaser";
import type {
  ResourceType,
  SupplyDemandBalancer,
} from "../../game-systems/economy/supply-demand-balancer";
import type { SupplyDemandLevel } from "../../game-systems/economy/village-economy";
import type { Village } from "../../game-systems/world/village";
import { createTextStyle, drawPanel, FONT_SIZE, UI_COLORS } from "./theme";
import { getSettlementLabel, getSettlementTier } from "./village-visuals";

/** 一覧の1行の高さ（px、文字14pxと行間2px） */
const LINE_HEIGHT = 21;
/** パネル上部（タイトル）と下の余白の合計（px） */
const PANEL_CHROME_HEIGHT = 58;

/**
 * 村の資源不足情報を表示するインターフェース
 */
export interface VillageShortageInfo {
  village: Village;
  shortageResources: Array<{
    resourceType: ResourceType;
    level: SupplyDemandLevel;
    stockDays: number;
    production: number;
    consumption: number;
  }>;
  criticalLevel: "none" | "minor" | "major" | "critical";
}

/**
 * 村の資源不足表示UIクラス
 * 要件 4.1: プレイヤーがUIを確認する時にシステムは各村の資源不足情報を表示する
 * 要件 4.2: 村で資源が不足する時にシステムは不足している資源タイプを明示する
 * 要件 4.3: 複数の村で資源不足が発生している時にシステムは全ての不足情報を整理して表示する
 * 要件 4.4: 資源状況が改善される時にシステムはリアルタイムで表示を更新する
 */
export class VillageStatusUI {
  private scene: Phaser.Scene;
  private supplyDemandBalancer: SupplyDemandBalancer;

  // UI要素
  private statusPanel?: Phaser.GameObjects.Container;
  private statusBackground?: Phaser.GameObjects.Graphics;
  private statusTitle?: Phaser.GameObjects.Text;
  private statusText?: Phaser.GameObjects.Text;
  private scrollContainer?: Phaser.GameObjects.Container;

  // 表示状態
  private isVisible: boolean = false;
  private lastShortageInfo: VillageShortageInfo[] | null = null;
  private lastUpdateTime: number = 0;
  private updateInterval: number = 1000; // 1秒間隔で更新

  // 画面サイズ
  private panelWidth: number = 340;
  private panelHeight: number = 320;
  private panelX: number = 10;
  private panelY: number = 250;

  constructor(scene: Phaser.Scene, supplyDemandBalancer: SupplyDemandBalancer) {
    this.scene = scene;
    this.supplyDemandBalancer = supplyDemandBalancer;
    this.createUI();
  }

  /**
   * UIを作成
   */
  private createUI(): void {
    // メインコンテナを作成
    this.statusPanel = this.scene.add.container(this.panelX, this.panelY);
    this.statusPanel.setDepth(1003);
    this.statusPanel.setScrollFactor(0); // カメラの影響を受けない

    // 背景を作成
    this.statusBackground = this.scene.add.graphics();
    drawPanel(this.statusBackground, this.panelWidth, this.panelHeight);
    this.statusPanel.add(this.statusBackground);

    // タイトルを作成
    this.statusTitle = this.scene.add.text(
      16,
      12,
      "資源が足りない村",
      createTextStyle(FONT_SIZE.title, UI_COLORS.accent, { bold: true }),
    );
    this.statusPanel.add(this.statusTitle);

    // スクロール可能なコンテナを作成
    this.scrollContainer = this.scene.add.container(16, 46);
    this.statusPanel.add(this.scrollContainer);

    // 状態表示テキストを作成
    this.statusText = this.scene.add.text(0, 0, "読み込み中...", {
      ...createTextStyle(FONT_SIZE.small, UI_COLORS.text, {
        wrapWidth: this.panelWidth - 32,
      }),
      lineSpacing: 2,
    });
    this.scrollContainer.add(this.statusText);

    // 初期状態では非表示
    this.statusPanel.setVisible(false);
  }

  /**
   * UIの表示/非表示を切り替え
   * @param visible 表示するかどうか
   */
  setVisible(visible: boolean): void {
    this.isVisible = visible;
    if (this.statusPanel) {
      this.statusPanel.setVisible(visible);
    }
  }

  /**
   * 画面上の点がパネルの中にあるか
   */
  contains(screenX: number, screenY: number): boolean {
    if (!this.isVisible) return false;
    return (
      screenX >= this.panelX &&
      screenX <= this.panelX + this.panelWidth &&
      screenY >= this.panelY &&
      screenY <= this.panelY + this.panelHeight
    );
  }

  /**
   * UIの表示状態を取得
   * @returns 現在の表示状態
   */
  getVisible(): boolean {
    return this.isVisible;
  }

  /**
   * 表示/非表示を切り替え
   */
  toggle(): void {
    this.setVisible(!this.isVisible);
  }

  /**
   * 村の資源不足情報を更新
   * 要件 4.4: 資源状況が改善される時にシステムはリアルタイムで表示を更新する
   * @param villages 全ての村のリスト
   * @param forceUpdate 強制更新フラグ
   */
  updateVillageStatus(villages: Village[], forceUpdate: boolean = false): void {
    if (!this.isVisible && !forceUpdate) {
      return; // 非表示時は更新をスキップ（パフォーマンス向上）
    }

    const currentTime = Date.now();
    if (
      !forceUpdate &&
      currentTime - this.lastUpdateTime < this.updateInterval
    ) {
      return; // 更新間隔チェック
    }

    this.lastUpdateTime = currentTime;

    try {
      // 村の資源不足情報を分析
      const shortageInfo = this.analyzeVillageShortages(villages);

      // UI表示を更新
      this.updateStatusDisplay(shortageInfo);
    } catch (error) {
      console.error("村の資源状況更新でエラー:", error);
      if (this.statusText) {
        this.statusText.setText("村の状態を更新できませんでした");
      }
    }
  }

  /**
   * 村の資源不足情報を分析
   * 要件 4.2: 村で資源が不足する時にシステムは不足している資源タイプを明示する
   * 要件 4.3: 複数の村で資源不足が発生している時にシステムは全ての不足情報を整理して表示する
   * @param villages 全ての村のリスト
   * @returns 村の不足情報リスト
   */
  private analyzeVillageShortages(villages: Village[]): VillageShortageInfo[] {
    const shortageInfoList: VillageShortageInfo[] = [];

    for (const village of villages) {
      // 村データの妥当性チェック
      if (!village || !village.economy || !village.economy.supplyDemandStatus) {
        continue; // 無効な村データはスキップ
      }
      const shortageResources: VillageShortageInfo["shortageResources"] = [];
      let criticalCount = 0;
      let shortageCount = 0;

      // 各資源タイプをチェック
      const resourceTypes: ResourceType[] = ["food", "wood", "ore"];

      for (const resourceType of resourceTypes) {
        const level = village.economy.supplyDemandStatus[resourceType];

        if (level === "shortage" || level === "critical") {
          const production = village.economy.production[resourceType];
          const consumption = village.economy.consumption[resourceType];
          const stock = village.economy.stock[resourceType];
          const stockDays =
            consumption > 0 ? stock / consumption : stock > 0 ? Infinity : 0;

          shortageResources.push({
            resourceType,
            level,
            stockDays,
            production,
            consumption,
          });

          if (level === "critical") {
            criticalCount++;
          } else {
            shortageCount++;
          }
        }
      }

      // 不足がある村のみリストに追加
      if (shortageResources.length > 0) {
        let criticalLevel: VillageShortageInfo["criticalLevel"] = "none";

        if (criticalCount >= 2) {
          criticalLevel = "critical";
        } else if (criticalCount >= 1) {
          criticalLevel = "major";
        } else if (shortageCount >= 2) {
          criticalLevel = "major";
        } else {
          criticalLevel = "minor";
        }

        shortageInfoList.push({
          village,
          shortageResources,
          criticalLevel,
        });
      }
    }

    // 危機レベル順でソート（critical > major > minor）
    shortageInfoList.sort((a, b) => {
      const levelOrder = { critical: 3, major: 2, minor: 1, none: 0 };
      return levelOrder[b.criticalLevel] - levelOrder[a.criticalLevel];
    });

    return shortageInfoList;
  }

  /**
   * 状態表示を更新
   * 要件 4.1: プレイヤーがUIを確認する時にシステムは各村の資源不足情報を表示する
   * @param shortageInfoList 村の不足情報リスト
   */
  private updateStatusDisplay(shortageInfoList: VillageShortageInfo[]): void {
    if (!this.statusText) return;
    this.lastShortageInfo = shortageInfoList;

    if (shortageInfoList.length === 0) {
      // 不足がない場合
      this.statusText.setText("すべての村で資源が足りています。");
      this.statusText.setColor(UI_COLORS.good);
      return;
    }

    // 不足情報を整理して表示
    const displayLines: string[] = [];

    // サマリー情報
    const criticalVillages = shortageInfoList.filter(
      (info) => info.criticalLevel === "critical",
    ).length;
    const majorVillages = shortageInfoList.filter(
      (info) => info.criticalLevel === "major",
    ).length;
    const minorVillages = shortageInfoList.filter(
      (info) => info.criticalLevel === "minor",
    ).length;

    displayLines.push(
      `危機 ${criticalVillages} / 重大 ${majorVillages} / 軽微 ${minorVillages}`,
    );
    displayLines.push("");

    // 各村の詳細情報（パネルの高さに入る数だけ）
    const maxVillages = this.getMaxVillages();
    for (let i = 0; i < Math.min(shortageInfoList.length, maxVillages); i++) {
      const info = shortageInfoList[i];
      const village = info.village;
      const tierName = getSettlementLabel(
        getSettlementTier(village.population),
      );

      displayLines.push(
        `${this.getCriticalLevelIcon(info.criticalLevel)} ${tierName} (${village.x}, ${village.y}) 人口 ${village.population}`,
      );

      // 不足資源は1行にまとめる
      const parts = info.shortageResources.map((shortage) => {
        const name = this.getResourceName(shortage.resourceType);
        const level = this.getLevelIndicator(shortage.level);
        return shortage.stockDays === Infinity
          ? `${name} ${level}`
          : `${name} ${level}(あと${shortage.stockDays.toFixed(1)}日)`;
      });
      displayLines.push(`  ${parts.join(" / ")}`);
      displayLines.push("");
    }

    // 表示しきれない村がある場合
    if (shortageInfoList.length > maxVillages) {
      displayLines.push(
        maxVillages === 0
          ? `${shortageInfoList.length} か所で不足`
          : `ほか ${shortageInfoList.length - maxVillages} か所で不足`,
      );
    }

    // テキストを設定
    this.statusText.setText(displayLines.join("\n"));

    // 全体の危機レベルに応じて色を設定
    if (criticalVillages > 0) {
      this.statusText.setColor(UI_COLORS.danger);
    } else if (majorVillages > 0) {
      this.statusText.setColor(UI_COLORS.warn);
    } else {
      this.statusText.setColor(UI_COLORS.accent);
    }
  }

  /**
   * パネルの高さに入る村の数（見出し2行と「ほか」1行を除き、1村3行）
   */
  private getMaxVillages(): number {
    const lines = Math.floor(
      (this.panelHeight - PANEL_CHROME_HEIGHT) / LINE_HEIGHT,
    );
    return Math.max(0, Math.floor((lines - 3) / 3));
  }

  /**
   * 危機レベルの印を取得（絵文字は環境によって表示できないので文字にする）
   * @param level 危機レベル
   * @returns 印の文字列
   */
  private getCriticalLevelIcon(
    level: VillageShortageInfo["criticalLevel"],
  ): string {
    switch (level) {
      case "critical":
        return "【危機】";
      case "major":
        return "【重大】";
      case "minor":
        return "【軽微】";
      default:
        return "【安定】";
    }
  }

  /**
   * 資源タイプの日本語名を取得
   * @param resourceType 資源タイプ
   * @returns 日本語名
   */
  private getResourceName(resourceType: ResourceType): string {
    switch (resourceType) {
      case "food":
        return "食料";
      case "wood":
        return "木材";
      case "ore":
        return "鉱石";
      default:
        return "不明";
    }
  }

  /**
   * レベル表示を取得
   * @param level 需給レベル
   * @returns レベル表示文字列
   */
  private getLevelIndicator(level: SupplyDemandLevel): string {
    switch (level) {
      case "critical":
        return "危機";
      case "shortage":
        return "不足";
      case "balanced":
        return "安定";
      case "surplus":
        return "余裕";
      default:
        return "不明";
    }
  }

  /**
   * UIの位置を更新
   * @param x X座標
   * @param y Y座標
   */
  updatePosition(x: number, y: number): void {
    this.panelX = x;
    this.panelY = y;
    if (this.statusPanel) {
      this.statusPanel.setPosition(x, y);
    }
  }

  /**
   * UIのサイズを更新
   * @param width 幅
   * @param height 高さ
   */
  updateSize(width: number, height: number): void {
    this.panelWidth = width;
    this.panelHeight = height;

    if (this.statusBackground) {
      drawPanel(this.statusBackground, width, height);
    }

    if (this.statusText) {
      this.statusText.setWordWrapWidth(width - 32);
    }

    // 高さが変わったら、入る数で表示し直す
    if (this.lastShortageInfo) {
      this.updateStatusDisplay(this.lastShortageInfo);
    }
  }

  /**
   * リソースを解放
   */
  destroy(): void {
    if (this.statusPanel) {
      this.statusPanel.destroy();
    }
  }
}

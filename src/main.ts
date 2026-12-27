import Phaser from "phaser";
import { getFinalIntegrationSystem } from "./game-systems/world/village";
import { MapScene } from "./graphics/scenes/map-scene";
import { UIScene } from "./graphics/scenes/ui-scene";
import { type GameSettings, getGlobalSettingsManager } from "./settings";

/**
 * メインエントリーポイント
 * 要件 1.3, 4.2, 5.2: 新しいフォルダ構造と設定システムに対応
 */

// グローバル設定マネージャーを初期化
const settingsManager = getGlobalSettingsManager();
const gameSettings: GameSettings = settingsManager.getSettings();

// Phaser3ゲームインスタンスを作成
const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: window.innerWidth,
  height: window.innerHeight,
  scene: [MapScene, UIScene],
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  backgroundColor: gameSettings.graphics.uiSettings.showDebugInfo
    ? "#1a1a1a"
    : "#2c3e50",
  fps: {
    target: 60,
    forceSetTimeOut: true,
  },
});

// グローバルアクセス用（デバッグ目的）
if (gameSettings.graphics.uiSettings.showDebugInfo) {
  (window as unknown as { gameDebug: unknown }).gameDebug = {
    settings: settingsManager,
    getIntegrationSystem: getFinalIntegrationSystem,
    phaserGame: game,
  };
}

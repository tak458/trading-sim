/**
 * 統合設定システムのテスト
 * 要件 2.1, 2.2, 2.3 の検証
 */

import { beforeEach, describe, expect, it } from "vitest";
import {
  applySettingsPreset,
  DEFAULT_GAME_SETTINGS,
  getGlobalSettings,
  SETTINGS_PRESETS,
  SettingsManager,
  updateGlobalSettings,
} from "../settings";

describe("統合設定システム", () => {
  let settingsManager: SettingsManager;

  beforeEach(() => {
    // 各テスト前に新しいインスタンスを作成
    settingsManager = SettingsManager.getInstance();
    settingsManager.resetToDefaults();
  });

  describe("基本機能", () => {
    it("デフォルト設定を正しく取得できる", () => {
      const settings = settingsManager.getSettings();

      expect(settings.resources.depletionRate).toBe(
        DEFAULT_GAME_SETTINGS.resources.depletionRate,
      );
      expect(settings.supplyDemand.foodConsumptionPerPerson).toBe(
        DEFAULT_GAME_SETTINGS.supplyDemand.foodConsumptionPerPerson,
      );
      expect(settings.time.gameSpeed).toBe(
        DEFAULT_GAME_SETTINGS.time.gameSpeed,
      );
      expect(settings.graphics.tileSize).toBe(
        DEFAULT_GAME_SETTINGS.graphics.tileSize,
      );
      expect(settings.gameplay.difficulty).toBe(
        DEFAULT_GAME_SETTINGS.gameplay.difficulty,
      );
    });

    it("設定を部分的に更新できる", () => {
      const updateResult = settingsManager.updateSettings({
        resources: {
          depletionRate: 0.15,
        },
        supplyDemand: {
          foodConsumptionPerPerson: 0.25,
        },
      });

      expect(updateResult.isValid).toBe(true);

      const settings = settingsManager.getSettings();
      expect(settings.resources.depletionRate).toBe(0.15);
      expect(settings.supplyDemand.foodConsumptionPerPerson).toBe(0.25);

      // 他の設定は変更されていないことを確認
      expect(settings.resources.recoveryRate).toBe(
        DEFAULT_GAME_SETTINGS.resources.recoveryRate,
      );
      expect(settings.supplyDemand.populationGrowthRate).toBe(
        DEFAULT_GAME_SETTINGS.supplyDemand.populationGrowthRate,
      );
    });
  });

  describe("設定検証機能", () => {
    it("無効な設定値を検出して修正する", () => {
      const updateResult = settingsManager.updateSettings({
        resources: {
          depletionRate: -0.1, // 無効: 負の値
          recoveryRate: 2.0, // 無効: 1.0を超える
        },
      });

      expect(updateResult.isValid).toBe(false);
      expect(updateResult.errors.length).toBeGreaterThan(0);
      expect(updateResult.correctedSettings).toBeDefined();

      const settings = settingsManager.getSettings();
      expect(settings.resources.depletionRate).toBeGreaterThanOrEqual(0);
      expect(settings.resources.recoveryRate).toBeLessThanOrEqual(1);
    });

    it("論理的整合性をチェックする", () => {
      const updateResult = settingsManager.updateSettings({
        supplyDemand: {
          criticalThreshold: 0.8,
          shortageThreshold: 0.7,
          surplusThreshold: 0.6, // 無効: 閾値の順序が逆
        },
      });

      expect(updateResult.isValid).toBe(false);
      expect(
        updateResult.errors.some((e) => e.field.includes("Threshold")),
      ).toBe(true);
    });

    it("推奨範囲外の値に警告を出す", () => {
      const updateResult = settingsManager.updateSettings({
        resources: {
          depletionRate: 0.4, // 有効だが推奨範囲外
        },
      });

      expect(updateResult.warnings.length).toBeGreaterThan(0);
      expect(
        updateResult.warnings.some((w) => w.field === "depletionRate"),
      ).toBe(true);
    });
  });

  describe("プリセット機能", () => {
    it("利用可能なプリセットを取得できる", () => {
      expect(SETTINGS_PRESETS.length).toBeGreaterThan(0);
      expect(SETTINGS_PRESETS.some((p) => p.name === "normal")).toBe(true);
    });

    it("プリセットを適用できる", () => {
      const result = applySettingsPreset("normal");
      expect(result).toBeDefined();
      expect(result!.isValid).toBe(true);

      const settings = getGlobalSettings();
      expect(settings.gameplay.difficulty).toBe("normal");
    });

    it("存在しないプリセットはnullを返す", () => {
      const result = applySettingsPreset("nonexistent");
      expect(result).toBeNull();
    });
  });

  describe("グローバル便利関数", () => {
    it("グローバル設定を取得できる", () => {
      const settings = getGlobalSettings();
      expect(settings).toBeDefined();
      expect(settings.resources).toBeDefined();
    });

    it("グローバル設定を更新できる", () => {
      const updateResult = updateGlobalSettings({
        resources: { depletionRate: 0.3 },
      });

      expect(updateResult.isValid).toBe(true);

      const settings = getGlobalSettings();
      expect(settings.resources.depletionRate).toBe(0.3);
    });
  });
});

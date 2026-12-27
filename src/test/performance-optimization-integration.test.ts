/**
 * パフォーマンス最適化と最終統合のテスト
 * タスク11の実装を検証
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { SupplyDemandBalancer } from "../game-systems/economy/supply-demand-balancer";
import { FinalIntegrationSystem } from "../game-systems/integration/final-integration-system";
import {
  DEFAULT_OPTIMIZATION_CONFIG,
  PerformanceOptimizer,
} from "../game-systems/integration/performance-optimizer";
import { VillageEconomyManager } from "../game-systems/integration/village-economy-manager";
import { BuildingManager } from "../game-systems/population/building-manager";
import { PopulationManager } from "../game-systems/population/population-manager";
import type { GameTime } from "../game-systems/shared-types";
import type { Tile } from "../game-systems/world/map";
import type { Village } from "../game-systems/world/village";
import { DEFAULT_SUPPLY_DEMAND_CONFIG } from "../settings";

// Helper function to create proper GameTime objects
function createGameTime(
  currentTime: number = 1000,
  deltaTime: number = 1.0,
): GameTime {
  return {
    currentTime,
    deltaTime,
    totalTicks: Math.floor(currentTime / 16.67), // Assuming 60 FPS
    totalSeconds: Math.floor(currentTime / 1000),
    totalMinutes: Math.floor(currentTime / 60000),
    currentTick: Math.floor((currentTime % 1000) / 16.67),
  };
}

describe("Performance Optimization Integration Tests", () => {
  let performanceOptimizer: PerformanceOptimizer;
  let finalIntegrationSystem: FinalIntegrationSystem;
  let testVillages: Village[];
  let testMap: Tile[][];

  beforeEach(() => {
    // テスト用のシステムコンポーネントを作成
    const economyManager = new VillageEconomyManager(
      DEFAULT_SUPPLY_DEMAND_CONFIG,
    );
    const populationManager = new PopulationManager(
      DEFAULT_SUPPLY_DEMAND_CONFIG,
    );
    const buildingManager = new BuildingManager(DEFAULT_SUPPLY_DEMAND_CONFIG);
    const supplyDemandBalancer = new SupplyDemandBalancer(
      DEFAULT_SUPPLY_DEMAND_CONFIG,
    );

    performanceOptimizer = new PerformanceOptimizer(
      DEFAULT_OPTIMIZATION_CONFIG,
      economyManager,
      populationManager,
      buildingManager,
      supplyDemandBalancer,
    );

    finalIntegrationSystem = new FinalIntegrationSystem(
      DEFAULT_SUPPLY_DEMAND_CONFIG,
      DEFAULT_OPTIMIZATION_CONFIG,
    );

    // テスト用の村を作成
    testVillages = createTestVillages(20); // 大量の村でテスト

    // テスト用のマップを作成
    testMap = createTestMap(50, 50);
  });

  describe("PerformanceOptimizer", () => {
    it("should handle large number of villages efficiently", async () => {
      const startTime = performance.now();
      const gameTime = createGameTime();

      // 大量の村を処理
      const wasUpdated = performanceOptimizer.optimizedUpdate(
        testVillages,
        gameTime,
        testMap,
      );

      const endTime = performance.now();
      const executionTime = endTime - startTime;

      expect(wasUpdated).toBe(true);
      expect(executionTime).toBeLessThan(100); // 100ms以内で完了
    });

    it("should provide accurate performance metrics", () => {
      const gameTime = createGameTime();

      // 複数回更新を実行
      for (let i = 0; i < 5; i++) {
        performanceOptimizer.optimizedUpdate(testVillages, gameTime, testMap);
      }

      const metrics = performanceOptimizer.getPerformanceMetrics();

      expect(metrics.frameTime).toBeGreaterThan(0);
      expect(metrics.updateTime).toBeGreaterThan(0);
      expect(metrics.villageCount).toBe(testVillages.length);
      expect(metrics.averageFPS).toBeGreaterThan(0);
      expect(metrics.batchProcessingEfficiency).toBeGreaterThan(0);
    });

    it("should control UI update frequency correctly", () => {
      // UI更新頻度のテスト
      expect(performanceOptimizer.shouldUpdateUI("general")).toBe(true); // 初回は更新

      performanceOptimizer.markUIUpdated("general");
      expect(performanceOptimizer.shouldUpdateUI("general")).toBe(false); // 直後は更新しない

      // 時間経過をシミュレート
      vi.useFakeTimers();
      vi.advanceTimersByTime(1000); // 1秒経過

      expect(performanceOptimizer.shouldUpdateUI("general")).toBe(true); // 時間経過後は更新

      vi.useRealTimers();
    });
  });

  describe("Memory Optimization", () => {
    it("should limit history data to prevent memory leaks", async () => {
      await finalIntegrationSystem.initialize();

      const gameTime = createGameTime();
      const roads: any[] = [];

      // 大量の更新を実行してメモリ使用量をテスト
      for (let i = 0; i < 100; i++) {
        finalIntegrationSystem.update(testVillages, gameTime, testMap, roads);
        gameTime.currentTime += 1000;
      }

      // 村の履歴データが制限されていることを確認
      testVillages.forEach((village) => {
        if (village.populationHistory) {
          expect(village.populationHistory.length).toBeLessThanOrEqual(50); // 最大履歴長
        }
      });

      // パフォーマンス履歴も制限されていることを確認
      const performanceHistory = finalIntegrationSystem.getPerformanceMetrics();
      expect(performanceHistory).toBeDefined();
    });
  });

  describe("Batch Processing Efficiency", () => {
    it("should process villages in batches for better performance", async () => {
      const gameTime = createGameTime();

      // 大量の村でバッチ処理をテスト
      const largeVillageSet = createTestVillages(50);

      const startTime = performance.now();

      // バッチ処理で更新
      for (let i = 0; i < 10; i++) {
        performanceOptimizer.optimizedUpdate(
          largeVillageSet,
          gameTime,
          testMap,
        );
      }

      const endTime = performance.now();
      const batchProcessingTime = endTime - startTime;

      // バッチ処理効率を確認
      const metrics = performanceOptimizer.getPerformanceMetrics();
      expect(metrics.batchProcessingEfficiency).toBeGreaterThan(0.5); // 50%以上の効率

      // 処理時間が合理的な範囲内であることを確認
      expect(batchProcessingTime).toBeLessThan(1000); // 1秒以内
    });
  });
});

// テストヘルパー関数
function createTestVillages(count: number): Village[] {
  const villages: Village[] = [];

  for (let i = 0; i < count; i++) {
    villages.push({
      x: Math.floor(Math.random() * 50),
      y: Math.floor(Math.random() * 50),
      population: 10 + Math.floor(Math.random() * 20),
      storage: {
        food: Math.floor(Math.random() * 50),
        wood: Math.floor(Math.random() * 30),
        ore: Math.floor(Math.random() * 20),
      },
      collectionRadius: 1 + Math.floor(Math.random() * 3),
      nextFoodConsumptionTime: 0,
      economy: {
        production: { food: 0, wood: 0, ore: 0 },
        consumption: { food: 0, wood: 0, ore: 0 },
        stock: { food: 0, wood: 0, ore: 0, capacity: 100 },
        buildings: { count: 1, targetCount: 1, constructionQueue: 0 },
        supplyDemandStatus: {
          food: "balanced",
          wood: "balanced",
          ore: "balanced",
        },
      },
      lastUpdateTime: 0,
      populationHistory: [10],
    });
  }

  return villages;
}

function createTestMap(width: number, height: number): Tile[][] {
  const map: Tile[][] = [];

  for (let y = 0; y < height; y++) {
    map[y] = [];
    for (let x = 0; x < width; x++) {
      map[y][x] = {
        type: "land" as const,
        height: 0.5,
        resources: {
          food: 5 + Math.random() * 15,
          wood: 3 + Math.random() * 12,
          ore: 1 + Math.random() * 9,
        },
        maxResources: { food: 20, wood: 15, ore: 10 },
        depletionState: { food: 0, wood: 0, ore: 0 },
        recoveryTimer: { food: 0, wood: 0, ore: 0 },
        lastHarvestTime: 0,
      };
    }
  }

  return map;
}

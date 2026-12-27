/**
 * SupplyDemandBalancer のユニットテスト
 * 要件 6.1, 6.2, 6.3, 6.4 の検証
 */

import { beforeEach, describe, expect, it } from "vitest";
import { SupplyDemandBalancer } from "../game-systems/economy/supply-demand-balancer";
import type { Village } from "../game-systems/world/village";
import type { SupplyDemandConfig } from "../settings";

describe("SupplyDemandBalancer", () => {
  let balancer: SupplyDemandBalancer;
  let testConfig: SupplyDemandConfig;
  let testVillages: Village[];

  beforeEach(() => {
    testConfig = {
      foodConsumptionPerPerson: 0.5,
      populationGrowthRate: 0.02,
      populationDeclineRate: 0.05,
      foodConsumptionInterval: 5,
      foodConsumptionRandomFactor: 0.3,
      buildingsPerPopulation: 0.1,
      buildingWoodCost: 10,
      buildingOreCost: 5,
      surplusThreshold: 1.5,
      shortageThreshold: 0.8,
      criticalThreshold: 0.3,
      baseStorageCapacity: 100,
      townStorageCapacity: 300,
      cityStorageCapacity: 800,
      harvestPerPerson: 0.3,
      spoilageStartRatio: 0.5,
      spoilageRate: 0.05,
      storageCapacityPerBuilding: 20,
    };

    balancer = new SupplyDemandBalancer(testConfig);

    // テスト用の村を作成
    testVillages = [
      // 余剰村（食料豊富、木材余剰）
      {
        x: 0,
        y: 0,
        population: 10,
        storage: { food: 100, wood: 50, ore: 30 },
        collectionRadius: 2,
        nextFoodConsumptionTime: 0,
        economy: {
          production: { food: 20, wood: 15, ore: 5 },
          consumption: { food: 5, wood: 6, ore: 3 },
          stock: { food: 100, wood: 50, ore: 30, capacity: 200 },
          buildings: { count: 2, targetCount: 2, constructionQueue: 0 },
          supplyDemandStatus: {
            food: "surplus",
            wood: "surplus",
            ore: "balanced",
          },
        },
        lastUpdateTime: 0,
        populationHistory: [10],
      },
      // 不足村（木材不足）
      {
        x: 5,
        y: 5,
        population: 15,
        storage: { food: 30, wood: 15, ore: 20 },
        collectionRadius: 2,
        nextFoodConsumptionTime: 0,
        economy: {
          production: { food: 8, wood: 3, ore: 6 },
          consumption: { food: 7, wood: 10, ore: 5 },
          stock: { food: 30, wood: 15, ore: 20, capacity: 150 },
          buildings: { count: 1, targetCount: 2, constructionQueue: 1 },
          supplyDemandStatus: {
            food: "balanced",
            wood: "shortage",
            ore: "balanced",
          },
        },
        lastUpdateTime: 0,
        populationHistory: [15],
      },
      // 危機村（全資源危機）
      {
        x: 10,
        y: 10,
        population: 20,
        storage: { food: 2, wood: 1, ore: 1 },
        collectionRadius: 1,
        nextFoodConsumptionTime: 0,
        economy: {
          production: { food: 2, wood: 1, ore: 1 },
          consumption: { food: 10, wood: 8, ore: 6 },
          stock: { food: 2, wood: 1, ore: 1, capacity: 120 },
          buildings: { count: 1, targetCount: 3, constructionQueue: 0 },
          supplyDemandStatus: {
            food: "critical",
            wood: "critical",
            ore: "critical",
          },
        },
        lastUpdateTime: 0,
        populationHistory: [20],
      },
    ];
  });

  describe("calculateResourceBalance", () => {
    it("should categorize villages by resource balance - 要件 6.1", () => {
      const foodBalance = balancer.calculateResourceBalance(
        testVillages,
        "food",
      );

      expect(foodBalance.surplusVillages).toHaveLength(1);
      expect(foodBalance.surplusVillages[0].village).toBe(testVillages[0]);

      expect(foodBalance.balancedVillages).toHaveLength(1);
      expect(foodBalance.balancedVillages[0].village).toBe(testVillages[1]);

      expect(foodBalance.criticalVillages).toHaveLength(1);
      expect(foodBalance.criticalVillages[0].village).toBe(testVillages[2]);
    });

    it("should calculate correct net balance and stock days", () => {
      const woodBalance = balancer.calculateResourceBalance(
        testVillages,
        "wood",
      );

      const surplusVillage = woodBalance.surplusVillages.find(
        (v) => v.village === testVillages[0],
      );
      if (surplusVillage) {
        expect(surplusVillage.netBalance).toBe(9); // 15 - 6
        expect(surplusVillage.stockDays).toBeCloseTo(8.33); // 50 / 6
      }

      const shortageVillage = woodBalance.shortageVillages.find(
        (v) => v.village === testVillages[1],
      );
      if (shortageVillage) {
        expect(shortageVillage.netBalance).toBe(-7); // 3 - 10
        expect(shortageVillage.stockDays).toBeCloseTo(1.5); // 15 / 10
      }
    });
  });

  describe("compareVillageBalances", () => {
    it("should compare balances across all resource types - 要件 6.4", () => {
      const comparison = balancer.compareVillageBalances(testVillages);

      expect(comparison).toHaveProperty("food");
      expect(comparison).toHaveProperty("wood");
      expect(comparison).toHaveProperty("ore");

      // 食料の余剰村が1つ
      expect(comparison.food.surplusVillages).toHaveLength(1);
      // 木材の不足村が1つ
      expect(comparison.wood.shortageVillages).toHaveLength(1);
      // 鉱石の危機村が1つ
      expect(comparison.ore.criticalVillages).toHaveLength(1);
    });
  });

  describe("identifySupplyDemandVillages", () => {
    it("should identify surplus and shortage villages - 要件 6.2, 6.3", () => {
      const result = balancer.identifySupplyDemandVillages(testVillages);

      // 余剰村の識別（要件 6.2）
      expect(result.surplusVillages).toHaveLength(1);
      expect(result.surplusVillages[0]).toBe(testVillages[0]);

      // 不足村の識別（要件 6.3）
      expect(result.shortageVillages).toHaveLength(1);
      expect(result.shortageVillages[0]).toBe(testVillages[1]);

      // 危機村の識別
      expect(result.criticalVillages).toHaveLength(1);
      expect(result.criticalVillages[0]).toBe(testVillages[2]);

      // 資源別詳細バランス
      expect(result.resourceSpecificBalances).toHaveProperty("food");
      expect(result.resourceSpecificBalances).toHaveProperty("wood");
      expect(result.resourceSpecificBalances).toHaveProperty("ore");
    });
  });

  describe("edge cases and error handling", () => {
    it("should handle empty village list", () => {
      const comparison = balancer.compareVillageBalances([]);

      expect(comparison.food.surplusVillages).toHaveLength(0);
      expect(comparison.food.shortageVillages).toHaveLength(0);
      expect(comparison.food.balancedVillages).toHaveLength(0);
      expect(comparison.food.criticalVillages).toHaveLength(0);
    });

    it("should handle single village scenario", () => {
      const singleVillage = [testVillages[0]];
      const result = balancer.identifySupplyDemandVillages(singleVillage);

      expect(result.surplusVillages).toHaveLength(1);
      expect(result.shortageVillages).toHaveLength(0);
      expect(result.criticalVillages).toHaveLength(0);
    });
  });
});

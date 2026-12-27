import { describe, expect, it } from "vitest";
import {
  getHarvestBudget,
  getStorageCapacity,
  spoilStock,
} from "@/game-systems/economy/storage-capacity";
import { DEFAULT_SUPPLY_DEMAND_CONFIG } from "@/settings";

describe("ストック容量", () => {
  const config = DEFAULT_SUPPLY_DEMAND_CONFIG;

  it("規模が大きいほど基本容量が大きい", () => {
    expect(getStorageCapacity(9, 0, config)).toBe(100);
    expect(getStorageCapacity(10, 0, config)).toBe(300);
    expect(getStorageCapacity(29, 0, config)).toBe(300);
    expect(getStorageCapacity(30, 0, config)).toBe(800);
  });

  it("建物1つごとに容量が増える", () => {
    expect(getStorageCapacity(5, 3, config)).toBe(
      100 + 3 * config.storageCapacityPerBuilding,
    );
  });
});

describe("採取量と腐る量", () => {
  const config = DEFAULT_SUPPLY_DEMAND_CONFIG;

  it("採取量は人口に比例する", () => {
    expect(getHarvestBudget(10, config)).toBeCloseTo(3);
    expect(getHarvestBudget(100, config)).toBeCloseTo(30);
  });

  it("上限の5割までは腐らない", () => {
    expect(spoilStock(50, 100, config)).toBe(0);
  });

  it("5割を超えた分の5%が腐る", () => {
    expect(spoilStock(100, 100, config)).toBeCloseTo(2.5);
  });
});

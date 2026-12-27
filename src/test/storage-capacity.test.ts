import { describe, expect, it } from "vitest";
import { getStorageCapacity } from "@/game-systems/economy/storage-capacity";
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

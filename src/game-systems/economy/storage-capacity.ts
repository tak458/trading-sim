import type { SupplyDemandConfig } from "../../settings";
import { getSettlementTier } from "../world/settlement";

/**
 * 村のストック容量（資源1種類あたりの上限）を返す
 * 規模ごとの基本容量に、建物数ぶんを足す。
 */
export function getStorageCapacity(
  population: number,
  buildingCount: number,
  config: SupplyDemandConfig,
): number {
  const tier = getSettlementTier(population);
  const base =
    tier === "city"
      ? config.cityStorageCapacity
      : tier === "town"
        ? config.townStorageCapacity
        : config.baseStorageCapacity;
  return base + buildingCount * config.storageCapacityPerBuilding;
}

/** 1ティックに、村が資源1種類あたり採取できる量（人口に比例） */
export function getHarvestBudget(
  population: number,
  config: SupplyDemandConfig,
): number {
  return population * config.harvestPerPerson;
}

/**
 * 上限に近いストックを腐らせる
 * 上限の spoilageStartRatio 倍を超えた分の spoilageRate が、1ティックで減る。
 * @returns 腐った量
 */
export function spoilStock(
  amount: number,
  capacity: number,
  config: SupplyDemandConfig,
): number {
  const threshold = capacity * config.spoilageStartRatio;
  if (amount <= threshold) return 0;
  return (amount - threshold) * config.spoilageRate;
}

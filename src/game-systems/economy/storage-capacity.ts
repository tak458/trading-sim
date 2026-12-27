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

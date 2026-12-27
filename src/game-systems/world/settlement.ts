/**
 * 集落の規模（村・町・都市）を人口から決める純粋関数
 * 描画にも経済（ストック容量）にも使うため、ゲームロジック側に置く。
 */

/** 町になる人口 */
export const TOWN_POPULATION = 10;
/** 都市になる人口 */
export const CITY_POPULATION = 30;

/** 集落の規模 */
export type SettlementTier = "village" | "town" | "city";

/** 人口から集落の規模を決める */
export function getSettlementTier(population: number): SettlementTier {
  if (population >= CITY_POPULATION) return "city";
  if (population >= TOWN_POPULATION) return "town";
  return "village";
}

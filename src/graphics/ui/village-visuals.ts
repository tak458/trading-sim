/**
 * 村と道の見た目を決める純粋関数
 * 人口や交通量から、描き方の種類を返す。描画は呼び出し側で行う。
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

/** 規模の日本語名 */
export function getSettlementLabel(tier: SettlementTier): string {
  switch (tier) {
    case "city":
      return "都市";
    case "town":
      return "町";
    default:
      return "村";
  }
}

/** 道の線の見た目 */
export interface RoadStyle {
  width: number;
  color: number;
}

/** 交通量から道の太さと色を決める（土色 → 石色 → 金色） */
export function getRoadStyle(usage: number): RoadStyle {
  if (usage > 100) return { width: 4, color: 0xffd700 };
  if (usage > 30) return { width: 3, color: 0xb8b8b8 };
  return { width: 2, color: 0x9c7a4d };
}

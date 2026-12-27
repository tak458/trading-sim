/**
 * 村と道の見た目を決める純粋関数
 * 人口や交通量から、描き方の種類を返す。描画は呼び出し側で行う。
 */

import type { SettlementTier } from "../../game-systems/world/settlement";

export type { SettlementTier } from "../../game-systems/world/settlement";
export {
  CITY_POPULATION,
  getSettlementTier,
  TOWN_POPULATION,
} from "../../game-systems/world/settlement";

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

/** 交易で動く資源の見た目（点の色と、村の上に出す文字） */
export const TRADE_STYLE = {
  food: { color: 0xa8e063, label: "食料" },
  wood: { color: 0xd9a066, label: "木" },
  ore: { color: 0xc8d0da, label: "鉱石" },
} as const;

/**
 * 道の上の位置を返す（progress は 0〜1。0 が道の始点、1 が終点）
 * 道は隣り合うタイルの並びなので、区間ごとに線で結んで補間する。
 */
export function getPointOnPath(
  path: { x: number; y: number }[],
  progress: number,
): { x: number; y: number } {
  if (path.length === 0) return { x: 0, y: 0 };
  if (path.length === 1) return { x: path[0].x, y: path[0].y };
  const clamped = Math.max(0, Math.min(1, progress));
  const position = clamped * (path.length - 1);
  const index = Math.min(Math.floor(position), path.length - 2);
  const t = position - index;
  const from = path[index];
  const to = path[index + 1];
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}

/** 道の長さ（タイル数）。隣り合う点の間の距離を足す */
export function getPathLength(path: { x: number; y: number }[]): number {
  let length = 0;
  for (let i = 1; i < path.length; i++) {
    length += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
  }
  return length;
}

/** 荷物が道を進む速さ（1秒に何タイル。ゲーム速度 ×1.0 のとき） */
export const TRADE_DOT_TILES_PER_SECOND = 6;

/**
 * 荷物が道を進むのにかける時間（ミリ秒）
 * 速さは一定なので、道が長いほど時間がかかる。ゲーム速度が上がると速くなる。
 */
export function getTradeTravelMs(
  pathLength: number,
  gameSpeed: number,
): number {
  const ms = (pathLength / (TRADE_DOT_TILES_PER_SECOND * gameSpeed)) * 1000;
  return Math.max(200, ms);
}

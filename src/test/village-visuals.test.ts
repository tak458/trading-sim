/**
 * 村と道の見た目を決める関数のテスト
 */

import { describe, expect, it } from "vitest";
import {
  CITY_POPULATION,
  getPathLength,
  getPointOnPath,
  getRoadStyle,
  getSettlementLabel,
  getSettlementTier,
  getTradeTravelMs,
  TOWN_POPULATION,
} from "../graphics/ui/village-visuals";

describe("getSettlementTier", () => {
  it("人口10人未満は村", () => {
    expect(getSettlementTier(0)).toBe("village");
    expect(getSettlementTier(TOWN_POPULATION - 1)).toBe("village");
  });

  it("人口10人以上30人未満は町", () => {
    expect(getSettlementTier(TOWN_POPULATION)).toBe("town");
    expect(getSettlementTier(CITY_POPULATION - 1)).toBe("town");
  });

  it("人口30人以上は都市", () => {
    expect(getSettlementTier(CITY_POPULATION)).toBe("city");
    expect(getSettlementTier(500)).toBe("city");
  });

  it("境目は10人と30人", () => {
    expect(TOWN_POPULATION).toBe(10);
    expect(CITY_POPULATION).toBe(30);
  });
});

describe("getSettlementLabel", () => {
  it("規模を日本語で返す", () => {
    expect(getSettlementLabel("village")).toBe("村");
    expect(getSettlementLabel("town")).toBe("町");
    expect(getSettlementLabel("city")).toBe("都市");
  });
});

describe("getRoadStyle", () => {
  it("交通量が増えるほど太くなる", () => {
    const low = getRoadStyle(0);
    const mid = getRoadStyle(31);
    const high = getRoadStyle(101);
    expect(low.width).toBeLessThan(mid.width);
    expect(mid.width).toBeLessThan(high.width);
  });

  it("土色、石色、金色の順に変わる", () => {
    expect(getRoadStyle(0).color).toBe(0x9c7a4d);
    expect(getRoadStyle(31).color).toBe(0xb8b8b8);
    expect(getRoadStyle(101).color).toBe(0xffd700);
  });

  it("境目の値は下の段に含める", () => {
    expect(getRoadStyle(30).width).toBe(2);
    expect(getRoadStyle(100).width).toBe(3);
  });
});

describe("道の上の位置", () => {
  const path = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 2, y: 0 },
    { x: 2, y: 1 },
  ];

  it("0 で始点、1 で終点を返す", () => {
    expect(getPointOnPath(path, 0)).toEqual({ x: 0, y: 0 });
    expect(getPointOnPath(path, 1)).toEqual({ x: 2, y: 1 });
  });

  it("途中は隣り合う点の間を補間する", () => {
    // 3区間のうち、1.5 区間ぶん進んだ位置
    expect(getPointOnPath(path, 0.5)).toEqual({ x: 1.5, y: 0 });
  });

  it("範囲外の値は端に丸める", () => {
    expect(getPointOnPath(path, -1)).toEqual({ x: 0, y: 0 });
    expect(getPointOnPath(path, 2)).toEqual({ x: 2, y: 1 });
  });
});

describe("荷物が道を進む時間", () => {
  it("道が長いほど時間がかかる（速さは一定）", () => {
    const short = getTradeTravelMs(6, 1);
    const long = getTradeTravelMs(12, 1);
    expect(long).toBeCloseTo(short * 2);
  });

  it("ゲーム速度が上がると速くなる", () => {
    expect(getTradeTravelMs(12, 2)).toBeCloseTo(getTradeTravelMs(12, 1) / 2);
  });

  it("道の長さは隣り合う点の距離の合計", () => {
    expect(
      getPathLength([
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 3 },
      ]),
    ).toBe(4);
  });
});

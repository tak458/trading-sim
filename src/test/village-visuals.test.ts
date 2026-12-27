/**
 * 村と道の見た目を決める関数のテスト
 */

import { describe, expect, it } from "vitest";
import {
  CITY_POPULATION,
  getRoadStyle,
  getSettlementLabel,
  getSettlementTier,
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

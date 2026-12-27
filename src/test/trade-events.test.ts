import { describe, expect, it } from "vitest";
import { ResourceManager } from "@/game-systems/economy/resource-manager";
import type { Tile } from "@/game-systems/world/map";
import { drainTradeEvents, type Road } from "@/game-systems/world/trade";
import {
  createVillages,
  updateVillages,
  type Village,
} from "@/game-systems/world/village";

function createMap(): Tile[][] {
  return Array.from({ length: 5 }, () =>
    Array.from({ length: 5 }, () => ({
      height: 0.5,
      type: "land" as const,
      resources: { food: 5, wood: 3, ore: 2 },
      maxResources: { food: 5, wood: 3, ore: 2 },
      depletionState: { food: 1, wood: 1, ore: 1 },
      recoveryTimer: { food: 0, wood: 0, ore: 0 },
      lastHarvestTime: 0,
    })),
  );
}

describe("交易の記録", () => {
  it("食料が動くと、道に交易が記録され、取り出すと空になる", async () => {
    const map = createMap();
    const villages = createVillages(map, 2);
    villages[0].storage.food = 50;
    villages[1].storage.food = 0;
    const road: Road = {
      a: villages[0],
      b: villages[1],
      path: [
        { x: villages[0].x, y: villages[0].y },
        { x: villages[1].x, y: villages[1].y },
      ],
      usage: 0,
      decay: 0,
      pendingTrades: [],
    };

    await updateVillages(map, villages, [road], new ResourceManager());

    const trades = drainTradeEvents([road]);
    const food = trades.find((t) => t.event.resource === "food");
    expect(food).toBeDefined();
    expect(food?.event.forward).toBe(true);
    expect(food?.event.to).toBe(villages[1]);
    expect(road.pendingTrades).toHaveLength(0);
  });
});

describe("3資源の交易", () => {
  async function tradeOnce(setup: (a: Village, b: Village) => void) {
    const map = createMap();
    const villages = createVillages(map, 2);
    setup(villages[0], villages[1]);
    const road: Road = {
      a: villages[0],
      b: villages[1],
      path: [
        { x: villages[0].x, y: villages[0].y },
        { x: villages[1].x, y: villages[1].y },
      ],
      usage: 0,
      decay: 0,
      pendingTrades: [],
    };
    await updateVillages(map, villages, [road], new ResourceManager());
    return { villages, trades: drainTradeEvents([road]) };
  }

  it("鉱石も交易される", async () => {
    const { trades } = await tradeOnce((a, b) => {
      a.storage.ore = 100;
      b.storage.ore = 0;
    });
    expect(trades.some((t) => t.event.resource === "ore")).toBe(true);
  });

  it("多いほうから少ないほうへ、どちら向きでも運ぶ", async () => {
    const { villages, trades } = await tradeOnce((a, b) => {
      a.storage.wood = 0;
      b.storage.wood = 100;
    });
    const wood = trades.find((t) => t.event.resource === "wood");
    expect(wood?.event.forward).toBe(false); // b から a へ
    expect(wood?.event.to).toBe(villages[0]);
  });
});

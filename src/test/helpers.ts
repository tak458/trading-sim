import type { ResourceManager } from "@/game-systems/economy/resource-manager";

const tickCounters = new WeakMap<ResourceManager, number>();

/** ResourceManager の tick を1つ進める（テスト用） */
export function advanceTick(resourceManager: ResourceManager): void {
  const next = (tickCounters.get(resourceManager) ?? 0) + 1;
  tickCounters.set(resourceManager, next);
  resourceManager.updateTick(next);
}

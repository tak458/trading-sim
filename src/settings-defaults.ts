import type {
  GameplayConfig,
  GameSettings,
  GraphicsConfig,
  ResourceConfig,
  SupplyDemandConfig,
  TimeConfig,
} from "./settings-types";

/**
 * デフォルト設定値
 */
export const DEFAULT_RESOURCE_CONFIG: ResourceConfig = {
  depletionRate: 0.08, // 8%の消耗率（10%から減少）
  recoveryRate: 0.025, // ティックあたり2.5%回復（2%から増加）
  recoveryDelay: 4, // 4ティック（4秒）の遅延（5秒から短縮）
  minRecoveryThreshold: 0.1, // 10%以下で回復開始
  typeMultipliers: {
    water: { food: 0.0, wood: 0.0, ore: 0.0 }, // 水域は資源なし
    land: { food: 2.0, wood: 0.5, ore: 0.3 }, // 食料生産を1.5→2.0に増加
    forest: { food: 1.2, wood: 2.0, ore: 0.2 }, // 食料生産を0.8→1.2に増加
    mountain: { food: 0.5, wood: 0.5, ore: 2.5 }, // 食料生産を0.3→0.5に増加
    road: { food: 0.1, wood: 0.1, ore: 0.1 }, // 道路は資源が少ない
  },
};

export const DEFAULT_SUPPLY_DEMAND_CONFIG: SupplyDemandConfig = {
  // 人口関連
  foodConsumptionPerPerson: 1.0, // 1人当たり1食料/消費タイミング
  populationGrowthRate: 0.015, // 1.5%の成長率（2%から減少）
  populationDeclineRate: 0.05, // 5%の減少率

  // 食料消費タイミング設定
  foodConsumptionInterval: 5, // 5ティックごとに食料消費
  foodConsumptionRandomFactor: 0.3, // ±30%のランダム要素

  // 建物関連
  buildingsPerPopulation: 0.1, // 人口10人につき1建物
  buildingWoodCost: 10, // 建物1つにつき木材10
  buildingOreCost: 5, // 建物1つにつき鉱石5

  // 需給バランス閾値
  surplusThreshold: 1.5, // 消費量の1.5倍以上で余剰
  shortageThreshold: 0.8, // 消費量の0.8倍以下で不足
  criticalThreshold: 0.3, // 消費量の0.3倍以下で危機

  // ストック関連
  baseStorageCapacity: 100, // 村の基本容量100
  townStorageCapacity: 300, // 町の基本容量300
  cityStorageCapacity: 800, // 都市の基本容量800
  storageCapacityPerBuilding: 20, // 建物1つにつき+20容量

  // 採取と保管
  harvestPerPerson: 0.3, // 1人1ティックに0.3（食料の消費0.2の1.5倍）
  spoilageStartRatio: 0.5, // 上限の5割を超えた分が腐る
  spoilageRate: 0.05, // 超えた分の5%が1ティックに腐る
};

export const DEFAULT_TIME_CONFIG: TimeConfig = {
  gameSpeed: 1.0, // 通常速度
  ticksPerSecond: 1, // 1秒に1ティック
  updateIntervals: {
    resources: 1, // 毎ティック資源更新
    villages: 1, // 毎ティック村更新
    trade: 2, // 2ティックごとに交易
    visuals: 1, // 毎ティック視覚更新
  },
};

export const DEFAULT_GRAPHICS_CONFIG: GraphicsConfig = {
  tileSize: 32, // 32ピクセル
  mapSize: 50, // 50x50タイル
  cameraSettings: {
    zoomMin: 0.5,
    zoomMax: 3.0,
    zoomDefault: 1.0,
    panSpeed: 200,
  },
  uiSettings: {
    fontSize: 14,
    panelOpacity: 0.8,
    animationSpeed: 1.0,
    showDebugInfo: false,
  },
};

export const DEFAULT_GAMEPLAY_CONFIG: GameplayConfig = {
  difficulty: "normal",
  villageCount: 5,
  initialResources: {
    food: 80, // 50→80に増加
    wood: 40, // 30→40に増加
    ore: 25, // 20→25に増加
  },
  autoSave: true,
  autoSaveInterval: 300, // 5分
};

/**
 * デフォルトゲーム設定
 */
export const DEFAULT_GAME_SETTINGS: GameSettings = {
  resources: DEFAULT_RESOURCE_CONFIG,
  supplyDemand: DEFAULT_SUPPLY_DEMAND_CONFIG,
  time: DEFAULT_TIME_CONFIG,
  graphics: DEFAULT_GRAPHICS_CONFIG,
  gameplay: DEFAULT_GAMEPLAY_CONFIG,
};

/**
 * 設定の型定義
 */

/**
 * 資源管理設定インターフェース
 */
export interface ResourceConfig {
  depletionRate: number; // 採取時の消耗率 (0.1 = 10%減少)
  recoveryRate: number; // 回復率 (フレームあたり)
  recoveryDelay: number; // 枯渇後の回復開始遅延（フレーム数）
  minRecoveryThreshold: number; // 回復開始の最小閾値
  typeMultipliers: TileTypeMultipliers;
}

/**
 * タイルタイプ別の資源回復倍率
 */
export interface TileTypeMultipliers {
  water: { food: number; wood: number; ore: number };
  land: { food: number; wood: number; ore: number };
  forest: { food: number; wood: number; ore: number };
  mountain: { food: number; wood: number; ore: number };
  road: { food: number; wood: number; ore: number };
}

/**
 * 需給システム設定インターフェース
 */
export interface SupplyDemandConfig {
  // 人口関連設定
  foodConsumptionPerPerson: number; // 1人当たりの食料消費量
  populationGrowthRate: number; // 人口増加率
  populationDeclineRate: number; // 人口減少率

  // 食料消費タイミング設定
  foodConsumptionInterval: number; // 食料消費の基本間隔（ティック）
  foodConsumptionRandomFactor: number; // 消費間隔のランダム要素（0.0-1.0）

  // 建物関連設定
  buildingsPerPopulation: number; // 人口当たりの建物数
  buildingWoodCost: number; // 建物1つの木材コスト
  buildingOreCost: number; // 建物1つの鉱石コスト

  // 需給バランス判定閾値
  surplusThreshold: number; // 余剰判定閾値
  shortageThreshold: number; // 不足判定閾値
  criticalThreshold: number; // 危機判定閾値

  // ストック関連設定
  baseStorageCapacity: number; // 村の基本ストック容量（資源ごと）
  townStorageCapacity: number; // 町の基本ストック容量（資源ごと）
  cityStorageCapacity: number; // 都市の基本ストック容量（資源ごと）
  storageCapacityPerBuilding: number; // 建物1つあたりの追加容量

  // 採取と保管
  harvestPerPerson: number; // 1人が1ティックに採取できる量（資源ごと）
  spoilageStartRatio: number; // この割合（上限に対して）を超えた分が腐り始める
  spoilageRate: number; // 超えた分が1ティックに腐る割合
}

/**
 * 時間システム設定インターフェース
 */
export interface TimeConfig {
  gameSpeed: number; // ゲーム速度倍率
  ticksPerSecond: number; // 1秒あたりのティック数
  updateIntervals: {
    resources: number; // 資源更新間隔（ティック）
    villages: number; // 村更新間隔（ティック）
    trade: number; // 交易更新間隔（ティック）
    visuals: number; // 視覚更新間隔（ティック）
  };
}

/**
 * グラフィックス設定インターフェース
 */
export interface GraphicsConfig {
  tileSize: number; // タイルサイズ（ピクセル）
  mapSize: number; // マップサイズ（タイル数）
  cameraSettings: CameraConfig;
  uiSettings: UIConfig;
}

/**
 * カメラ設定インターフェース
 */
export interface CameraConfig {
  zoomMin: number; // 最小ズーム
  zoomMax: number; // 最大ズーム
  zoomDefault: number; // デフォルトズーム
  panSpeed: number; // パン速度
}

/**
 * UI設定インターフェース
 */
export interface UIConfig {
  fontSize: number; // フォントサイズ
  panelOpacity: number; // パネル透明度
  animationSpeed: number; // アニメーション速度
  showDebugInfo: boolean; // デバッグ情報表示
}

/**
 * ゲームプレイ設定インターフェース
 */
export interface GameplayConfig {
  difficulty: "normal";
  villageCount: number; // 村の数
  initialResources: ResourceAmounts;
  autoSave: boolean; // 自動保存
  autoSaveInterval: number; // 自動保存間隔（秒）
}

/**
 * 資源量インターフェース
 */
export interface ResourceAmounts {
  food: number;
  wood: number;
  ore: number;
}

/**
 * 統合ゲーム設定インターフェース
 */
export interface GameSettings {
  resources: ResourceConfig;
  supplyDemand: SupplyDemandConfig;
  time: TimeConfig;
  graphics: GraphicsConfig;
  gameplay: GameplayConfig;
}

/**
 * 部分的なゲーム設定インターフェース（更新用）
 */
export interface PartialGameSettings {
  resources?: Partial<ResourceConfig>;
  supplyDemand?: Partial<SupplyDemandConfig>;
  time?: Partial<TimeConfig>;
  graphics?: Partial<GraphicsConfig>;
  gameplay?: Partial<GameplayConfig>;
}

/**
 * 設定検証エラーインターフェース
 */
export interface SettingsValidationError {
  category: keyof GameSettings;
  field: string;
  value: unknown;
  message: string;
  suggestedValue?: unknown;
}

/**
 * 設定検証結果インターフェース
 */
export interface SettingsValidationResult {
  isValid: boolean;
  errors: SettingsValidationError[];
  warnings: SettingsValidationError[];
  correctedSettings?: GameSettings;
}

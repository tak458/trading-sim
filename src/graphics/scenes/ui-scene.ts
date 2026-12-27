// src/ui-scene.ts
import Phaser from "phaser";
import { SupplyDemandBalancer } from "../../game-systems/economy/supply-demand-balancer";
import type { Tile } from "../../game-systems/world/map";
import { getEconomyManagers } from "../../game-systems/world/village";
import { createTextStyle, drawPanel, FONT_SIZE, UI_COLORS } from "../ui/theme";
import { createButton, type UIButton } from "../ui/ui-widgets";
import { VillageDetailUI } from "../ui/village-detail-ui";
import { VillageStatusUI } from "../ui/village-status-ui";
import type { MapScene } from "./map-scene";

// Divine Intervention UI State Interface
interface DivineUIState {
  selectedTile: { x: number; y: number } | null;
  isActive: boolean;
  adjustmentMode: "increase" | "decrease" | "set";
  selectedResource: keyof Tile["resources"] | "all";
}

/** 上バーの高さ */
const TOP_BAR_HEIGHT = 48;
/** 下バーの高さ */
const BOTTOM_BAR_HEIGHT = 56;
/** 上バーの下に置くパネルの上端 */
const PANEL_TOP = TOP_BAR_HEIGHT + 8;
/** パネル同士のすき間 */
const PANEL_GAP = 8;
/** 神の力パネルの大きさ */
const DIVINE_WIDTH = 240;
const DIVINE_HEIGHT = 400;
/** 操作説明パネルの大きさ */
const HELP_WIDTH = 480;
/** 選べるゲーム速度 */
const SPEED_STEPS = [0.5, 1, 2, 5, 10];
/** 上バーの数値を更新する間隔（ミリ秒） */
const TOP_BAR_UPDATE_INTERVAL = 250;
/** 村の詳細を更新する間隔（ミリ秒） */
const VILLAGE_DETAIL_UPDATE_INTERVAL = 500;

/** 操作説明の内容 */
const HELP_LINES = [
  "村をクリック: 村の詳細",
  "R: 資源を集める範囲の表示",
  "D: 神の力（資源を増減）",
  "I: 資源の詳細パネル",
  "V: 資源が足りない村の一覧",
  "T: 時間の詳細",
  "P: 動作の重さ（FPSなど）",
  "下バーの ボタン: キー操作をボタンでもできる",
  "速度 - +: ゲーム速度（下バー）",
  "マウスホイール: ズーム",
  "= / Shift + -: ズームイン / アウト",
  "中ボタンのドラッグ: 画面の移動",
  "Z: 視点をもとに戻す",
  "H: この説明の表示 / 非表示",
];

export class UIScene extends Phaser.Scene {
  // Screen dimensions
  screenWidth: number = 0;
  screenHeight: number = 0;

  // Divine Intervention State
  divineState: DivineUIState = {
    selectedTile: null,
    isActive: false,
    adjustmentMode: "increase",
    selectedResource: "all",
  };

  // Resource Information Display State
  resourceInfoState: {
    isDetailedMode: boolean;
  } = {
    isDetailedMode: false,
  };

  // 上バー
  topBar?: Phaser.GameObjects.Container;
  topBarBackground?: Phaser.GameObjects.Graphics;
  bottomBar?: Phaser.GameObjects.Container;
  bottomBarBackground?: Phaser.GameObjects.Graphics;
  bottomBarButtons?: Phaser.GameObjects.Container;
  bottomBarButtonsWidth: number = 0;
  timeText?: Phaser.GameObjects.Text;
  speedText?: Phaser.GameObjects.Text;
  resourceTexts: Phaser.GameObjects.Text[] = [];
  divineButton?: UIButton;
  rangeButton?: UIButton;
  resourceButton?: UIButton;
  timeButton?: UIButton;
  performanceButton?: UIButton;
  statusButton?: UIButton;
  helpButton?: UIButton;
  lastTopBarUpdateTime: number = 0;

  // 操作説明
  helpPanel?: Phaser.GameObjects.Container;

  // 村の詳細
  villageDetailUI?: VillageDetailUI;
  selectedVillage: { x: number; y: number } | null = null;
  lastVillageDetailUpdateTime: number = 0;

  // UI Elements
  divineUI?: Phaser.GameObjects.Container;
  divineStatusText?: Phaser.GameObjects.Text;
  tileInfoText?: Phaser.GameObjects.Text;
  divineModeButtons: Partial<
    Record<DivineUIState["adjustmentMode"], UIButton>
  > = {};
  divineResourceButtons: Partial<
    Record<DivineUIState["selectedResource"], UIButton>
  > = {};

  // Resource Information UI Elements
  resourceInfoPanel?: Phaser.GameObjects.Container;
  resourceInfoText?: Phaser.GameObjects.Text;
  resourceInfoModeText?: Phaser.GameObjects.Text;

  // Performance Monitoring
  performanceMonitor?: Phaser.GameObjects.Container;
  performanceText?: Phaser.GameObjects.Text;
  showPerformanceMonitor: boolean = false;
  performanceStats = {
    frameCount: 0,
    lastFPSUpdate: 0,
    currentFPS: 60,
    updateTimes: [] as number[],
    averageUpdateTime: 0,
  };

  // Time Display
  timeDisplay?: Phaser.GameObjects.Container;
  timeDisplayText?: Phaser.GameObjects.Text;
  showTimeDisplay: boolean = false;

  // Village Status UI
  villageStatusUI?: VillageStatusUI;
  showVillageStatus: boolean = false;
  lastStatusUIUpdateTime: number = 0;

  constructor() {
    super({ key: "UIScene" });
  }

  create() {
    // 画面サイズを取得
    this.screenWidth = this.cameras.main.width;
    this.screenHeight = this.cameras.main.height;

    // UI作成
    this.createTopBar();
    this.createBottomBar();
    this.createHelpPanel();
    this.createDivineUI();
    this.createResourceInfoUI();
    this.createPerformanceMonitorUI();
    this.createTimeDisplayUI();
    this.createVillageStatusUI();
    this.villageDetailUI = new VillageDetailUI(this, 10, PANEL_TOP);

    // 入力設定
    this.setupInput();

    // リサイズイベントを設定
    this.scale.on("resize", this.handleResize, this);
  }

  update() {
    const updateStartTime = performance.now();

    try {
      // 上バーの数値を更新
      if (
        updateStartTime - this.lastTopBarUpdateTime >
        TOP_BAR_UPDATE_INTERVAL
      ) {
        this.lastTopBarUpdateTime = updateStartTime;
        this.updateTopBar();
      }

      // 村の詳細を更新
      if (
        this.selectedVillage &&
        updateStartTime - this.lastVillageDetailUpdateTime >
          VILLAGE_DETAIL_UPDATE_INTERVAL
      ) {
        this.lastVillageDetailUpdateTime = updateStartTime;
        this.refreshVillageDetail();
      }

      // UI更新
      if (this.showTimeDisplay) {
        this.updateTimeDisplayUI();
      }

      // Village Status UI更新（最適化された更新頻度制御）
      if (this.showVillageStatus && this.villageStatusUI) {
        const mapScene = this.scene.get("MapScene") as MapScene;
        if (mapScene) {
          const villages = mapScene.getVillages();

          // 最終統合システムが利用可能な場合は最適化された更新を使用
          const economyManagers = getEconomyManagers();
          if (economyManagers.economyManager) {
            // 統合システムのUI更新制御を使用（実装は簡略化）
            const shouldUpdate =
              Date.now() - this.lastStatusUIUpdateTime > 2000; // 2秒間隔
            if (shouldUpdate) {
              this.villageStatusUI.updateVillageStatus(villages);
              this.lastStatusUIUpdateTime = Date.now();
            }
          } else {
            // フォールバック: 従来の更新
            this.villageStatusUI.updateVillageStatus(villages);
          }
        }
      }

      // パフォーマンス統計の更新
      this.updatePerformanceStats(updateStartTime);
    } catch (error) {
      console.error("UI scene update loop error:", error);
    }
  }

  /**
   * 画面上の点がUIパネルの上にあるか（マップへのクリックと区別するため）
   */
  isPointerOverUI(x: number, y: number): boolean {
    if (y < TOP_BAR_HEIGHT) return true;
    if (y >= this.screenHeight - BOTTOM_BAR_HEIGHT) return true;
    if (this.villageDetailUI?.contains(x, y)) return true;
    if (this.divineUI?.visible) {
      const left = this.screenWidth - DIVINE_WIDTH - 10;
      if (
        x >= left &&
        x <= left + DIVINE_WIDTH &&
        y >= PANEL_TOP &&
        y <= PANEL_TOP + DIVINE_HEIGHT
      ) {
        return true;
      }
    }
    if (this.helpPanel?.visible) return true;
    return false;
  }

  /**
   * 上バーを作る（見るだけの表示: 経過時間、速度、資源の合計）
   */
  createTopBar(): void {
    this.topBar = this.add.container(0, 0);
    this.topBar.setDepth(1000);
    this.topBar.setScrollFactor(0);

    this.topBarBackground = this.add.graphics();
    this.drawTopBarBackground();
    this.topBar.add(this.topBarBackground);

    // 経過時間
    this.timeText = this.add.text(
      14,
      12,
      "経過 00:00",
      createTextStyle(FONT_SIZE.normal, UI_COLORS.accent, { bold: true }),
    );
    this.topBar.add(this.timeText);

    // 速度
    this.speedText = this.add.text(
      160,
      12,
      "速度 ×1.0",
      createTextStyle(FONT_SIZE.normal, UI_COLORS.text, { bold: true }),
    );
    this.topBar.add(this.speedText);

    // 資源の合計
    const resourceNames = [
      { name: "食料", color: UI_COLORS.food },
      { name: "木材", color: UI_COLORS.wood },
      { name: "鉱石", color: UI_COLORS.ore },
    ];
    resourceNames.forEach((resource, index) => {
      const text = this.add.text(
        300 + index * 130,
        12,
        `${resource.name} 0`,
        createTextStyle(FONT_SIZE.normal, resource.color, { bold: true }),
      );
      this.resourceTexts.push(text);
      this.topBar?.add(text);
    });
  }

  /**
   * 下バーを作る（操作: キーでできる操作をすべてボタンにする）
   */
  createBottomBar(): void {
    this.bottomBar = this.add.container(
      0,
      this.screenHeight - BOTTOM_BAR_HEIGHT,
    );
    this.bottomBar.setDepth(1000);
    this.bottomBar.setScrollFactor(0);

    this.bottomBarBackground = this.add.graphics();
    this.drawBottomBarBackground();
    this.bottomBar.add(this.bottomBarBackground);

    // ボタンは横に並べ、あとで画面の中央にそろえる
    this.bottomBarButtons = this.add.container(0, 10);
    this.bottomBar.add(this.bottomBarButtons);

    const buttonHeight = 36;
    let x = 0;
    const addLabel = (label: string) => {
      const text = this.add
        .text(
          x,
          buttonHeight / 2,
          label,
          createTextStyle(FONT_SIZE.normal, UI_COLORS.textDim),
        )
        .setOrigin(0, 0.5);
      this.bottomBarButtons?.add(text);
      x += text.width + 8;
    };
    const addButton = (
      label: string,
      width: number,
      onClick: () => void,
    ): UIButton => {
      const button = createButton(
        this,
        x,
        0,
        width,
        buttonHeight,
        label,
        onClick,
      );
      this.bottomBarButtons?.add(button.container);
      x += width + 6;
      return button;
    };
    const addGap = () => {
      x += 14;
    };

    // ゲーム速度
    addLabel("速度");
    addButton("-", 36, () => this.changeSpeed(-1));
    addButton("+", 36, () => this.changeSpeed(1));
    addGap();

    // 表示の切り替え（キー: R I T P V D）
    this.rangeButton = addButton("範囲", 64, () =>
      this.toggleCollectionRanges(),
    );
    this.resourceButton = addButton("資源", 64, () =>
      this.toggleResourceInfo(),
    );
    this.timeButton = addButton("時間", 64, () => this.toggleTimeDisplay());
    this.performanceButton = addButton("重さ", 64, () =>
      this.togglePerformanceMonitor(),
    );
    this.statusButton = addButton("不足", 64, () => this.toggleVillageStatus());
    this.divineButton = addButton("神の力", 88, () => this.toggleDivineMode());
    addGap();

    // 視点（キー: = Shift+- Z）
    addLabel("ズーム");
    addButton("-", 36, () => this.zoomMap(-1));
    addButton("+", 36, () => this.zoomMap(1));
    addButton("戻す", 64, () => this.resetMapCamera());
    addGap();

    // 操作説明（キー: H）
    this.helpButton = addButton("?", 40, () => this.toggleInstructions());

    this.bottomBarButtonsWidth = x - 6;
    this.positionBottomBar();
  }

  /** 上バーの背景を描く */
  private drawTopBarBackground(): void {
    if (!this.topBarBackground) return;
    this.topBarBackground.clear();
    this.topBarBackground.fillStyle(UI_COLORS.barFill, 0.95);
    this.topBarBackground.fillRect(0, 0, this.screenWidth, TOP_BAR_HEIGHT);
    this.topBarBackground.lineStyle(3, UI_COLORS.panelBorder, 1);
    this.topBarBackground.lineBetween(
      0,
      TOP_BAR_HEIGHT,
      this.screenWidth,
      TOP_BAR_HEIGHT,
    );
  }

  /** 下バーの背景を描く */
  private drawBottomBarBackground(): void {
    if (!this.bottomBarBackground) return;
    this.bottomBarBackground.clear();
    this.bottomBarBackground.fillStyle(UI_COLORS.barFill, 0.95);
    this.bottomBarBackground.fillRect(
      0,
      0,
      this.screenWidth,
      BOTTOM_BAR_HEIGHT,
    );
    this.bottomBarBackground.lineStyle(3, UI_COLORS.panelBorder, 1);
    this.bottomBarBackground.lineBetween(0, 0, this.screenWidth, 0);
  }

  /** 下バーを画面の下にそろえ、ボタンを中央に置く */
  private positionBottomBar(): void {
    this.bottomBar?.setPosition(0, this.screenHeight - BOTTOM_BAR_HEIGHT);
    this.drawBottomBarBackground();
    this.bottomBarButtons?.setX(
      Math.max(8, (this.screenWidth - this.bottomBarButtonsWidth) / 2),
    );
  }

  /** 資源を集める範囲の表示を切り替える */
  toggleCollectionRanges(): void {
    const mapScene = this.scene.get("MapScene") as MapScene;
    if (!mapScene) return;
    this.rangeButton?.setActive(mapScene.toggleCollectionRanges());
  }

  /** 資源の詳細パネルを切り替える */
  toggleResourceInfo(): void {
    this.resourceInfoState.isDetailedMode =
      !this.resourceInfoState.isDetailedMode;
    const mapScene = this.scene.get("MapScene") as MapScene;
    if (mapScene) {
      mapScene.setResourceInfoState({
        isDetailedMode: this.resourceInfoState.isDetailedMode,
      });
    }
    this.updateResourceInfoUI();
  }

  /** 時間の詳細パネルを切り替える */
  toggleTimeDisplay(): void {
    this.showTimeDisplay = !this.showTimeDisplay;
    this.updateTimeDisplayUI();
  }

  /** 動作の重さパネルを切り替える */
  togglePerformanceMonitor(): void {
    this.showPerformanceMonitor = !this.showPerformanceMonitor;
    this.updatePerformanceMonitorUI();
  }

  /** マップをズームする（1 でズームイン、-1 でズームアウト） */
  zoomMap(direction: 1 | -1): void {
    const mapScene = this.scene.get("MapScene") as MapScene;
    if (!mapScene) return;
    if (direction === 1) {
      mapScene.zoomIn();
    } else {
      mapScene.zoomOut();
    }
  }

  /** マップの視点をもとに戻す */
  resetMapCamera(): void {
    const mapScene = this.scene.get("MapScene") as MapScene;
    mapScene?.resetCamera();
  }

  /** ゲーム速度を1段階変える */
  changeSpeed(direction: 1 | -1): void {
    const mapScene = this.scene.get("MapScene") as MapScene;
    const timeManager = mapScene?.getTimeManager();
    if (!timeManager) return;

    const current = timeManager.getConfig().gameSpeed;
    // いまの速度にいちばん近い段を探してから動かす
    let index = 0;
    SPEED_STEPS.forEach((step, i) => {
      if (Math.abs(step - current) < Math.abs(SPEED_STEPS[index] - current)) {
        index = i;
      }
    });
    const next = Math.max(
      0,
      Math.min(SPEED_STEPS.length - 1, index + direction),
    );
    timeManager.setGameSpeed(SPEED_STEPS[next]);
    this.updateTopBar();
  }

  /** 上バーの経過時間、速度、資源の合計を更新する */
  updateTopBar(): void {
    const mapScene = this.scene.get("MapScene") as MapScene;
    if (!mapScene) return;

    this.rangeButton?.setActive(mapScene.isCollectionRangesVisible());
    const timeManager = mapScene.getTimeManager();
    this.timeText?.setText(`経過 ${timeManager.getTimeString().split(".")[0]}`);
    this.speedText?.setText(
      `速度 ×${timeManager.getConfig().gameSpeed.toFixed(1)}`,
    );

    const totals = { food: 0, wood: 0, ore: 0 };
    for (const village of mapScene.getVillages()) {
      totals.food += village.storage.food;
      totals.wood += village.storage.wood;
      totals.ore += village.storage.ore;
    }
    const names = ["食料", "木材", "鉱石"] as const;
    const keys = ["food", "wood", "ore"] as const;
    keys.forEach((key, index) => {
      this.resourceTexts[index]?.setText(
        `${names[index]} ${Math.floor(totals[key])}`,
      );
    });
  }

  /**
   * 村の詳細パネルを開く / 閉じる（MapScene から呼ばれる）
   */
  showVillageDetail(selected: { x: number; y: number } | null): void {
    this.selectedVillage = selected;
    this.refreshVillageDetail();
  }

  /** 選択中の村の最新の値をパネルに反映する */
  private refreshVillageDetail(): void {
    if (!this.villageDetailUI) return;
    if (!this.selectedVillage) {
      this.villageDetailUI.show(null);
      return;
    }
    const mapScene = this.scene.get("MapScene") as MapScene;
    const village = mapScene
      ?.getVillages()
      .find(
        (v) =>
          v.x === this.selectedVillage?.x && v.y === this.selectedVillage?.y,
      );
    if (village) {
      this.villageDetailUI.show(village);
    } else {
      this.selectedVillage = null;
      this.villageDetailUI.show(null);
    }
  }

  /**
   * 操作説明パネルを作る（?ボタンか H キーで開く）
   */
  createHelpPanel(): void {
    const lineHeight = 24;
    const height = 56 + HELP_LINES.length * lineHeight;

    this.helpPanel = this.add.container(
      (this.screenWidth - HELP_WIDTH) / 2,
      (this.screenHeight - height) / 2,
    );
    this.helpPanel.setDepth(1010);
    this.helpPanel.setScrollFactor(0);

    const background = this.add.graphics();
    drawPanel(background, HELP_WIDTH, height);
    this.helpPanel.add(background);

    this.helpPanel.add(
      this.add.text(
        20,
        14,
        "操作説明",
        createTextStyle(FONT_SIZE.title, UI_COLORS.accent, { bold: true }),
      ),
    );

    HELP_LINES.forEach((line, index) => {
      this.helpPanel?.add(
        this.add.text(
          20,
          48 + index * lineHeight,
          line,
          createTextStyle(FONT_SIZE.normal),
        ),
      );
    });

    this.helpPanel.setVisible(false);
  }

  /**
   * 操作説明の表示/非表示を切り替え
   */
  toggleInstructions(): void {
    this.showInstructions(!(this.helpPanel?.visible ?? false));
  }

  /**
   * 操作説明の表示/非表示を設定
   */
  showInstructions(show: boolean): void {
    this.helpPanel?.setVisible(show);
    this.helpButton?.setActive(show);
  }

  /**
   * ウィンドウリサイズ処理
   */
  handleResize(gameSize: Phaser.Structs.Size): void {
    this.screenWidth = gameSize.width;
    this.screenHeight = gameSize.height;

    // UI位置を更新
    this.updateUIPositions();
  }

  /** 神の力モードの ON/OFF を切り替える */
  toggleDivineMode(): void {
    this.divineState.isActive = !this.divineState.isActive;
    const mapScene = this.scene.get("MapScene") as MapScene;
    if (mapScene) {
      mapScene.setDivineState({ isActive: this.divineState.isActive });
    }
    this.updateDivineUI();
  }

  /** 資源が足りない村の一覧を切り替える */
  toggleVillageStatus(): void {
    this.showVillageStatus = !this.showVillageStatus;
    this.updateVillageStatusUI();
  }

  /**
   * 入力設定
   */
  setupInput(): void {
    // Divine Intervention関連
    this.input.keyboard?.on("keydown-D", () => {
      this.toggleDivineMode();
    });

    // Resource Information関連
    this.input.keyboard?.on("keydown-I", () => {
      this.toggleResourceInfo();
    });

    // Performance Monitor関連
    this.input.keyboard?.on("keydown-P", () => {
      this.togglePerformanceMonitor();
    });

    // Time Display関連
    this.input.keyboard?.on("keydown-T", () => {
      this.toggleTimeDisplay();
    });

    // Village Status関連
    this.input.keyboard?.on("keydown-V", () => {
      this.toggleVillageStatus();
    });

    // 'H'キーでヘルプの表示/非表示を切り替え
    this.input.keyboard?.on("keydown-H", () => {
      this.toggleInstructions();
    });
  }

  /**
   * 神の力モードの設定を変えて、MapScene にも伝える
   */
  private setDivineOption(state: Partial<DivineUIState>): void {
    Object.assign(this.divineState, state);
    const mapScene = this.scene.get("MapScene") as MapScene;
    if (mapScene) {
      mapScene.setDivineState(state);
    }
    this.updateDivineUI();
  }

  /**
   * Divine Intervention UI作成
   */
  createDivineUI() {
    // 神の力パネルを画面右側に配置
    this.divineUI = this.add.container(
      this.screenWidth - DIVINE_WIDTH - 10,
      PANEL_TOP,
    );
    this.divineUI.setDepth(1001);
    this.divineUI.setScrollFactor(0); // カメラの影響を受けない

    const background = this.add.graphics();
    drawPanel(background, DIVINE_WIDTH, DIVINE_HEIGHT);
    this.divineUI.add(background);

    // タイトルと状態
    this.divineUI.add(
      this.add.text(
        16,
        12,
        "神の力",
        createTextStyle(FONT_SIZE.title, UI_COLORS.accent, { bold: true }),
      ),
    );
    this.divineStatusText = this.add.text(
      DIVINE_WIDTH - 16,
      14,
      "OFF",
      createTextStyle(FONT_SIZE.normal, UI_COLORS.good, { bold: true }),
    );
    this.divineStatusText.setOrigin(1, 0);
    this.divineUI.add(this.divineStatusText);

    // 調整方法
    this.divineUI.add(
      this.add.text(
        16,
        44,
        "調整のしかた",
        createTextStyle(FONT_SIZE.small, UI_COLORS.textDim),
      ),
    );
    const modes: Array<[DivineUIState["adjustmentMode"], string]> = [
      ["increase", "増やす"],
      ["decrease", "減らす"],
      ["set", "設定"],
    ];
    modes.forEach(([mode, label], index) => {
      const button = createButton(
        this,
        16 + index * 70,
        66,
        66,
        30,
        label,
        () => this.setDivineOption({ adjustmentMode: mode }),
      );
      this.divineModeButtons[mode] = button;
      this.divineUI?.add(button.container);
    });

    // 資源の種類
    this.divineUI.add(
      this.add.text(
        16,
        108,
        "資源",
        createTextStyle(FONT_SIZE.small, UI_COLORS.textDim),
      ),
    );
    const resources: Array<[DivineUIState["selectedResource"], string]> = [
      ["all", "全部"],
      ["food", "食料"],
      ["wood", "木材"],
      ["ore", "鉱石"],
    ];
    resources.forEach(([resource, label], index) => {
      const button = createButton(
        this,
        16 + index * 52,
        130,
        48,
        30,
        label,
        () => this.setDivineOption({ selectedResource: resource }),
      );
      this.divineResourceButtons[resource] = button;
      this.divineUI?.add(button.container);
    });

    // タイル情報表示
    this.tileInfoText = this.add.text(
      16,
      174,
      "タイルを選ぶと情報が出ます",
      createTextStyle(FONT_SIZE.small, UI_COLORS.text, {
        wrapWidth: DIVINE_WIDTH - 32,
      }),
    );
    this.divineUI.add(this.tileInfoText);

    // 初期状態でUIを非表示
    this.divineUI.setVisible(false);
  }

  /**
   * Divine Intervention UI更新
   */
  updateDivineUI() {
    if (!this.divineUI) return;

    // UIの表示/非表示を切り替え
    this.divineUI.setVisible(this.divineState.isActive);
    this.divineButton?.setActive(this.divineState.isActive);

    if (!this.divineState.isActive) {
      this.divineState.selectedTile = null;
      const mapScene = this.scene.get("MapScene") as MapScene;
      if (mapScene) {
        mapScene.setDivineState({ isActive: false, selectedTile: null });
      }
      return;
    }

    // 状態表示を更新
    this.divineStatusText?.setText("ON");

    // 選択中のボタンを明るくする
    (
      Object.keys(this.divineModeButtons) as DivineUIState["adjustmentMode"][]
    ).forEach((mode) => {
      this.divineModeButtons[mode]?.setActive(
        mode === this.divineState.adjustmentMode,
      );
    });
    (
      Object.keys(
        this.divineResourceButtons,
      ) as DivineUIState["selectedResource"][]
    ).forEach((resource) => {
      this.divineResourceButtons[resource]?.setActive(
        resource === this.divineState.selectedResource,
      );
    });

    // タイル情報を更新
    this.updateTileInfo();
  }

  /**
   * タイル情報更新
   */
  updateTileInfo() {
    if (!this.tileInfoText) return;

    const mapScene = this.scene.get("MapScene") as MapScene;
    if (!mapScene) return;

    const selectedTileInfo = mapScene.getSelectedTileInfo();
    if (!selectedTileInfo) {
      this.tileInfoText.setText("タイルを選ぶと情報が出ます");
      return;
    }

    const { x, y, tile } = selectedTileInfo;

    const info = [
      `タイル (${x}, ${y})  ${tile.type}`,
      `高さ ${tile.height.toFixed(2)}`,
      "",
      `食料 ${tile.resources.food.toFixed(1)} / ${tile.maxResources.food}`,
      `木材 ${tile.resources.wood.toFixed(1)} / ${tile.maxResources.wood}`,
      `鉱石 ${tile.resources.ore.toFixed(1)} / ${tile.maxResources.ore}`,
      "",
      `枯渇 食料 ${(tile.depletionState.food * 100).toFixed(0)}%`,
      `    木材 ${(tile.depletionState.wood * 100).toFixed(0)}%`,
      `    鉱石 ${(tile.depletionState.ore * 100).toFixed(0)}%`,
      "",
      "右クリックか Shift+クリックで調整",
    ];

    this.tileInfoText.setText(info.join("\n"));
  }

  /**
   * Resource Information UI作成
   */
  createResourceInfoUI() {
    // Resource Information UIコンテナを作成（画面左下に配置）
    this.resourceInfoPanel = this.add.container(
      10,
      this.screenHeight - BOTTOM_BAR_HEIGHT - 190,
    );
    this.resourceInfoPanel.setDepth(1002);
    this.resourceInfoPanel.setScrollFactor(0); // カメラの影響を受けない

    // 背景を作成
    const background = this.add.graphics();
    drawPanel(background, 320, 180);
    this.resourceInfoPanel.add(background);

    // タイトル
    this.resourceInfoPanel.add(
      this.add.text(
        16,
        12,
        "資源の詳細",
        createTextStyle(FONT_SIZE.title, UI_COLORS.accent, { bold: true }),
      ),
    );

    // モード表示
    this.resourceInfoModeText = this.add.text(
      16,
      42,
      "I キーで切り替え",
      createTextStyle(FONT_SIZE.small, UI_COLORS.textDim),
    );
    this.resourceInfoPanel.add(this.resourceInfoModeText);

    // 資源情報表示テキスト
    this.resourceInfoText = this.add.text(
      16,
      68,
      "タイルにカーソルを合わせると資源が出ます",
      createTextStyle(FONT_SIZE.small, UI_COLORS.text, { wrapWidth: 288 }),
    );
    this.resourceInfoPanel.add(this.resourceInfoText);

    // 初期状態では非表示
    this.resourceInfoPanel.setVisible(false);
  }

  /**
   * Resource Information UI更新
   */
  updateResourceInfoUI() {
    if (!this.resourceInfoPanel) return;
    this.resourceButton?.setActive(this.resourceInfoState.isDetailedMode);

    // モード表示を更新
    this.resourceInfoModeText?.setText(
      this.resourceInfoState.isDetailedMode
        ? "詳細モード（I キーで閉じる）"
        : "I キーで切り替え",
    );

    // パネルの表示/非表示を切り替え
    this.resourceInfoPanel.setVisible(this.resourceInfoState.isDetailedMode);
  }

  /**
   * Performance Monitor UI作成
   */
  createPerformanceMonitorUI(): void {
    // Performance Monitor UIコンテナを作成（神の力パネルの左に配置）
    this.performanceMonitor = this.add.container(
      this.screenWidth - 340 - PANEL_GAP - 260,
      PANEL_TOP,
    );
    this.performanceMonitor.setDepth(1004);
    this.performanceMonitor.setScrollFactor(0); // カメラの影響を受けない

    // 背景を作成
    const background = this.add.graphics();
    drawPanel(background, 260, 320);
    this.performanceMonitor.add(background);

    // タイトル
    this.performanceMonitor.add(
      this.add.text(
        16,
        12,
        "動作の重さ",
        createTextStyle(FONT_SIZE.title, UI_COLORS.accent, { bold: true }),
      ),
    );

    // パフォーマンス情報表示テキスト
    this.performanceText = this.add.text(
      16,
      44,
      "",
      createTextStyle(FONT_SIZE.small, UI_COLORS.text, { wrapWidth: 228 }),
    );
    this.performanceMonitor.add(this.performanceText);

    // 初期状態では非表示
    this.performanceMonitor.setVisible(false);
  }

  /**
   * Performance Monitor UI更新
   */
  updatePerformanceMonitorUI(): void {
    if (!this.performanceMonitor) return;
    this.performanceButton?.setActive(this.showPerformanceMonitor);
    this.performanceMonitor.setVisible(this.showPerformanceMonitor);
  }

  /**
   * Village Status UI作成
   */
  createVillageStatusUI() {
    // SupplyDemandBalancerのインスタンスを作成
    const supplyDemandBalancer = new SupplyDemandBalancer();

    // VillageStatusUIを作成
    this.villageStatusUI = new VillageStatusUI(this, supplyDemandBalancer);

    // 村の詳細パネルの下に置く
    this.villageStatusUI.updatePosition(
      10,
      PANEL_TOP + VillageDetailUI.HEIGHT + PANEL_GAP,
    );
  }

  /**
   * Village Status UI更新
   */
  updateVillageStatusUI() {
    this.statusButton?.setActive(this.showVillageStatus);
    if (!this.villageStatusUI) return;

    this.villageStatusUI.setVisible(this.showVillageStatus);

    // 表示状態が変わった時に即座に更新
    if (this.showVillageStatus) {
      const mapScene = this.scene.get("MapScene") as MapScene;
      if (mapScene) {
        const villages = mapScene.getVillages();
        this.villageStatusUI.updateVillageStatus(villages, true); // 強制更新
      }
    }
  }

  /**
   * Time Display UI作成
   */
  createTimeDisplayUI() {
    // Time Display UIコンテナを作成（画面右下に配置）
    this.timeDisplay = this.add.container(
      this.screenWidth - 340,
      this.screenHeight - BOTTOM_BAR_HEIGHT - 340,
    );
    this.timeDisplay.setDepth(1005);
    this.timeDisplay.setScrollFactor(0); // カメラの影響を受けない

    // 背景を作成
    const background = this.add.graphics();
    drawPanel(background, 320, 330);
    this.timeDisplay.add(background);

    // タイトル
    this.timeDisplay.add(
      this.add.text(
        16,
        12,
        "時間の詳細",
        createTextStyle(FONT_SIZE.title, UI_COLORS.accent, { bold: true }),
      ),
    );

    // 時間情報表示テキスト
    this.timeDisplayText = this.add.text(
      16,
      44,
      "",
      createTextStyle(FONT_SIZE.small, UI_COLORS.text, { wrapWidth: 288 }),
    );
    this.timeDisplay.add(this.timeDisplayText);

    // 初期状態では非表示
    this.timeDisplay.setVisible(false);
  }

  /**
   * Time Display UI更新
   */
  updateTimeDisplayUI() {
    if (!this.timeDisplay || !this.timeDisplayText) return;
    this.timeButton?.setActive(this.showTimeDisplay);

    this.timeDisplay.setVisible(this.showTimeDisplay);

    if (this.showTimeDisplay) {
      const mapScene = this.scene.get("MapScene") as MapScene;
      if (!mapScene) return;

      const gameTime = mapScene.getTimeManager().getGameTime();
      const config = mapScene.getTimeManager().getConfig();
      const perfStats = mapScene.getTimeManager().getPerformanceStats();
      const cameraInfo = mapScene.getCameraInfo();

      const timeInfo = [
        `経過時間 ${mapScene.getTimeManager().getTimeString()}`,
        `ティック合計 ${gameTime.totalTicks}`,
        `秒合計 ${gameTime.totalSeconds}`,
        `分合計 ${gameTime.totalMinutes}`,
        "",
        `ゲーム速度 ${config.gameSpeed.toFixed(1)}倍`,
        `毎秒ティック数 ${config.ticksPerSecond}`,
        `実際のティック数 ${perfStats.actualTPS.toFixed(1)}`,
        "",
        `ズーム ${cameraInfo.zoom.toFixed(2)}倍 (${mapScene.minZoom} - ${mapScene.maxZoom})`,
        `視点の中心 (${Math.round(cameraInfo.centerX)}, ${Math.round(cameraInfo.centerY)})`,
        "",
        `予定イベント ${perfStats.scheduledEvents}`,
        `定期イベント ${perfStats.intervalEvents}`,
      ];

      this.timeDisplayText.setText(timeInfo.join("\n"));
    }
  }

  /**
   * UI位置を画面サイズに合わせて更新
   */
  updateUIPositions(): void {
    // 上バー
    this.drawTopBarBackground();
    this.positionBottomBar();

    // 操作説明
    if (this.helpPanel) {
      const height = 56 + HELP_LINES.length * 24;
      this.helpPanel.setPosition(
        (this.screenWidth - HELP_WIDTH) / 2,
        (this.screenHeight - height) / 2,
      );
    }

    // Divine Intervention UI
    if (this.divineUI) {
      this.divineUI.setPosition(
        this.screenWidth - DIVINE_WIDTH - 10,
        PANEL_TOP,
      );
    }

    // Resource Information UI
    if (this.resourceInfoPanel) {
      this.resourceInfoPanel.setPosition(
        10,
        this.screenHeight - BOTTOM_BAR_HEIGHT - 190,
      );
    }

    // Performance Monitor UI
    if (this.performanceMonitor) {
      this.performanceMonitor.setPosition(
        this.screenWidth - 340 - PANEL_GAP - 260,
        PANEL_TOP,
      );
    }

    // Time Display UI
    if (this.timeDisplay) {
      this.timeDisplay.setPosition(
        this.screenWidth - 340,
        this.screenHeight - BOTTOM_BAR_HEIGHT - 340,
      );
    }
  }

  /**
   * パフォーマンス統計の更新
   */
  updatePerformanceStats(updateStartTime: number): void {
    const updateEndTime = performance.now();
    const updateTime = updateEndTime - updateStartTime;

    // 更新時間の履歴を管理
    this.performanceStats.updateTimes.push(updateTime);
    if (this.performanceStats.updateTimes.length > 60) {
      this.performanceStats.updateTimes.shift();
    }

    // 平均更新時間を計算
    this.performanceStats.averageUpdateTime =
      this.performanceStats.updateTimes.reduce((sum, time) => sum + time, 0) /
      this.performanceStats.updateTimes.length;

    // FPS計算
    this.performanceStats.frameCount++;
    const now = updateEndTime;
    if (now - this.performanceStats.lastFPSUpdate >= 1000) {
      this.performanceStats.currentFPS =
        (this.performanceStats.frameCount * 1000) /
        (now - this.performanceStats.lastFPSUpdate);
      this.performanceStats.frameCount = 0;
      this.performanceStats.lastFPSUpdate = now;
    }

    // パフォーマンスモニターの更新
    if (this.showPerformanceMonitor && this.performanceText) {
      const mapScene = this.scene.get("MapScene") as MapScene;
      const villageCount = mapScene ? mapScene.getVillages().length : 0;
      const roadCount = mapScene ? mapScene.getRoads().length : 0;

      const perfInfo = [
        `FPS ${this.performanceStats.currentFPS.toFixed(1)}`,
        `更新時間 ${this.performanceStats.averageUpdateTime.toFixed(2)}ms`,
        `村の数 ${villageCount}`,
        `道の数 ${roadCount}`,
        "",
        `テクスチャ ${Object.keys(this.textures.list).length}`,
        `再生中の音 ${this.sound.getAllPlaying ? this.sound.getAllPlaying().length : 0}`,
        "",
        `動作中のシーン ${this.scene.manager.scenes.length}`,
        `マップ ${this.scene.isActive("MapScene") ? "動作中" : "停止中"}`,
        `UI 動作中`,
      ];

      this.performanceText.setText(perfInfo.join("\n"));
    }
  }
}

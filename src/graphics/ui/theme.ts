/**
 * UIテーマ（色・フォント・パネル描画）
 * UI全体の見た目をここに集める。ゲームロジックには依存しない。
 */

import type Phaser from "phaser";

/** 日本語を表示できるフォント指定 */
export const UI_FONT =
  '"Noto Sans JP", "Hiragino Sans", "Yu Gothic UI", "Meiryo", sans-serif';

/** 文字サイズ（px） */
export const FONT_SIZE = {
  small: "14px",
  normal: "16px",
  title: "18px",
} as const;

/** 色（数値は Graphics 用、文字列は Text 用） */
export const UI_COLORS = {
  panelFill: 0x3b2a1a,
  panelFillAlpha: 0.92,
  panelBorder: 0xc9a66b,
  panelInner: 0x6b4c2a,
  barFill: 0x2a1d12,
  buttonFill: 0x7a5530,
  buttonHover: 0x956a3c,
  buttonActive: 0xe0b44a,
  buttonShadow: 0x1a1109,
  text: "#fff6e0",
  textDim: "#d8c8a8",
  textDark: "#2a1d12",
  accent: "#ffd966",
  good: "#8fe388",
  warn: "#ffb347",
  danger: "#ff7b6b",
  food: "#a8e063",
  wood: "#d9a066",
  ore: "#c8d0da",
} as const;

/** 文字スタイルを作る（白地に黒の縁取りで、どの背景でも読める） */
export function createTextStyle(
  size: string = FONT_SIZE.normal,
  color: string = UI_COLORS.text,
  options: { bold?: boolean; wrapWidth?: number } = {},
): Phaser.Types.GameObjects.Text.TextStyle {
  const style: Phaser.Types.GameObjects.Text.TextStyle = {
    fontSize: size,
    fontFamily: UI_FONT,
    color,
    stroke: "#000000",
    strokeThickness: 3,
  };
  if (options.bold) {
    style.fontStyle = "bold";
  }
  if (options.wrapWidth) {
    style.wordWrap = { width: options.wrapWidth };
  }
  return style;
}

/** 木枠のパネルを描く */
export function drawPanel(
  graphics: Phaser.GameObjects.Graphics,
  width: number,
  height: number,
): void {
  graphics.clear();
  graphics.fillStyle(UI_COLORS.panelFill, UI_COLORS.panelFillAlpha);
  graphics.fillRoundedRect(0, 0, width, height, 10);
  graphics.lineStyle(3, UI_COLORS.panelBorder, 1);
  graphics.strokeRoundedRect(0, 0, width, height, 10);
  graphics.lineStyle(1, UI_COLORS.panelInner, 1);
  graphics.strokeRoundedRect(5, 5, width - 10, height - 10, 7);
}

/** ボタンの状態 */
export type ButtonState = "normal" | "hover" | "active" | "pressed";

/** ボタンを描く。押すと沈み、選択中は明るくなる */
export function drawButton(
  graphics: Phaser.GameObjects.Graphics,
  width: number,
  height: number,
  state: ButtonState,
): void {
  graphics.clear();
  const pressed = state === "pressed";
  const offset = pressed ? 2 : 0;
  if (!pressed) {
    graphics.fillStyle(UI_COLORS.buttonShadow, 1);
    graphics.fillRoundedRect(0, 3, width, height, 8);
  }
  const fill =
    state === "active"
      ? UI_COLORS.buttonActive
      : state === "hover"
        ? UI_COLORS.buttonHover
        : UI_COLORS.buttonFill;
  graphics.fillStyle(fill, 1);
  graphics.fillRoundedRect(0, offset, width, height, 8);
  graphics.lineStyle(2, UI_COLORS.panelBorder, 1);
  graphics.strokeRoundedRect(0, offset, width, height, 8);
}

/**
 * 共通UI部品（ボタン）
 */

import type Phaser from "phaser";
import {
  type ButtonState,
  createTextStyle,
  drawButton,
  FONT_SIZE,
  UI_COLORS,
} from "./theme";

/** ボタンの操作ハンドル */
export interface UIButton {
  container: Phaser.GameObjects.Container;
  setActive(active: boolean): void;
  setLabel(label: string): void;
}

/**
 * 角丸のボタンを作る。押すと沈み、選択中は明るくなる。
 * 当たり判定は Zone で持つ（Container の当たり判定は原点が中央になるため）。
 */
export function createButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  label: string,
  onClick: () => void,
): UIButton {
  const container = scene.add.container(x, y);
  const background = scene.add.graphics();
  const text = scene.add
    .text(
      width / 2,
      height / 2,
      label,
      createTextStyle(FONT_SIZE.normal, UI_COLORS.text, { bold: true }),
    )
    .setOrigin(0.5);
  const zone = scene.add
    .zone(0, 0, width, height)
    .setOrigin(0, 0)
    .setInteractive({ useHandCursor: true });

  container.add([background, text, zone]);

  let active = false;
  let hovered = false;
  const redraw = (pressed = false): void => {
    const state: ButtonState = pressed
      ? "pressed"
      : active
        ? "active"
        : hovered
          ? "hover"
          : "normal";
    drawButton(background, width, height, state);
    text.setColor(active ? UI_COLORS.textDark : UI_COLORS.text);
    text.setStroke(active ? "#ffffff" : "#000000", active ? 0 : 3);
  };
  redraw();

  zone.on("pointerover", () => {
    hovered = true;
    redraw();
  });
  zone.on("pointerout", () => {
    hovered = false;
    redraw();
  });
  zone.on("pointerdown", () => {
    redraw(true);
    onClick();
  });
  zone.on("pointerup", () => redraw());

  return {
    container,
    setActive(value: boolean) {
      if (active === value) return;
      active = value;
      redraw();
    },
    setLabel(value: string) {
      text.setText(value);
    },
  };
}

// input.js — mouse and keyboard. Clicks land in panel space and are checked
// against the hiding differences; buttons come from hud.js; the keyboard
// drives a crosshair mirrored on both panels (arrows + Enter), H asks Pip
// for a hint, L toggles the loupe, M mutes, Esc returns to the level list.

import { PANEL_LEFT, PANEL_RIGHT, PANEL_W, PANEL_H, hudButtons } from "./hud.js";
import { clamp } from "./paint-kit.js";

/** Convert a browser mouse event to logical 1280×800 canvas coordinates. */
export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

/** Which panel a point is in, and where inside it; null outside both. */
export function panelPoint(point) {
  for (const [name, origin] of [["left", PANEL_LEFT], ["right", PANEL_RIGHT]]) {
    const x = point.x - origin.x;
    const y = point.y - origin.y;
    if (x >= 0 && x <= PANEL_W && y >= 0 && y <= PANEL_H) return { name, origin, x, y };
  }
  return null;
}

/** The HUD button under a point on the current screen, if any. */
export function buttonAt(state, point) {
  return hudButtons(state).find((b) =>
    point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) || null;
}

/**
 * Wire all input to the game callbacks:
 * onPanelClick(panel, x, y, screenPoint), onButton(id), onHint, onLoupe,
 * onMute, onEscape, onCrosshairMark(x, y).
 */
export function attachInput(canvas, state, callbacks) {
  canvas.addEventListener("pointermove", (event) => {
    const point = canvasPoint(canvas, event);
    state.pointer = { ...point, inside: true };
    const button = buttonAt(state, point);
    state.hoverId = button ? button.id : null;
    canvas.style.cursor = button ? "pointer" : "crosshair";
  });
  canvas.addEventListener("pointerleave", () => {
    state.pointer.inside = false;
    state.hoverId = null;
  });
  canvas.addEventListener("pointerdown", (event) => {
    canvas.focus();
    const point = canvasPoint(canvas, event);
    const button = buttonAt(state, point);
    if (button) { callbacks.onButton(button.id); return; }
    if (state.screen !== "play") return;
    const panel = panelPoint(point);
    if (panel) callbacks.onPanelClick(panel, point);
  });

  canvas.addEventListener("keydown", (event) => {
    const step = event.shiftKey ? 42 : 16;
    const crosshair = state.crosshair;
    switch (event.key) {
      case "ArrowLeft": crosshair.x = clamp(crosshair.x - step, 8, PANEL_W - 8); break;
      case "ArrowRight": crosshair.x = clamp(crosshair.x + step, 8, PANEL_W - 8); break;
      case "ArrowUp": crosshair.y = clamp(crosshair.y - step, 8, PANEL_H - 8); break;
      case "ArrowDown": crosshair.y = clamp(crosshair.y + step, 8, PANEL_H - 8); break;
      case "Enter":
      case " ":
        if (state.screen === "play") callbacks.onCrosshairMark(crosshair.x, crosshair.y);
        break;
      case "h": case "H": callbacks.onHint(); break;
      case "l": case "L": callbacks.onLoupe(); break;
      case "m": case "M": callbacks.onMute(); break;
      case "Escape": callbacks.onEscape(); break;
      default: return;
    }
    if (event.key.startsWith("Arrow")) crosshair.visible = true;
    event.preventDefault();
  });
}

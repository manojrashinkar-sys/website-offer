/* A laptop and a phone. Screens are real screenshots of client websites. */

import {
  chain, createStage, METAL, move, paint, plate, PRINTED, SCREEN, slab, turnX, turnY, type V3,
} from './kit';

interface Picture { now: WebGLTexture; next: WebGLTexture }

export interface View {
  yaw: number;
  pitch: number;
  /** 0 closed, 1 fully open. */
  lid: number;
  /** How far the incoming screenshot has wiped across, 0 to 1. */
  wipe: number;
  metal: V3;
  time: number;
}

/** The keyboard and trackpad. */
const keyboard = () => paint(1280, 840, (ctx) => {
  const key = (x: number, y: number, w: number, h: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  };
  key(0, 0, 1280, 840, '#8b909b');
  key(112, 62, 1056, 392, '#14161b');
  [[14, 1], [13, 1.5], [12, 1.9], [11, 2.4]].forEach(([count, last], row) => {
    const unit = 1032 / (count - 1 + last);
    for (let i = 0; i < count; i += 1) key(124 + i * unit, 74 + row * 76, (i === count - 1 ? last : 1) * unit - 8, 66, '#2a2d35');
  });
  [[0, 1.2], [1.2, 1.2], [2.4, 1.4], [3.8, 5.6], [9.4, 1.4], [10.8, 1.4], [12.2, 1.4]].forEach(([x, w]) => key(124 + x * 75.9, 378, w * 75.9 - 8, 66, '#2a2d35'));
  key(430, 500, 420, 290, '#7c818d');
});

export function createDeviceScene(canvas: HTMLCanvasElement) {
  const stage = createStage(canvas);
  if (!stage) return null;
  const { mesh, put } = stage;
  const shapes = {
    base: mesh(slab(3.2, 2.14, 0.1, 0.12, 0.028)),
    lid: mesh(slab(3.2, 2.08, 0.056, 0.12, 0.022)),
    keys: mesh(plate(3.08, 2.02, 0.07)),
    bezel: mesh(plate(3.14, 2.02, 0.09)),
    screen: mesh(plate(3.02, 1.8875, 0.04)),
    phone: mesh(slab(0.82, 1.68, 0.09, 0.13, 0.032)),
    phoneBezel: mesh(plate(0.775, 1.635, 0.11)),
    phoneScreen: mesh(plate(0.735, 1.59, 0.09)),
  };
  const keys = stage.print(keyboard());
  const wide: Picture = { now: stage.blank(), next: stage.blank() };
  const tall: Picture = { now: stage.blank(), next: stage.blank() };
  const glass: V3 = [0.025, 0.027, 0.035];

  return {
    /** Loads the incoming pair; draw() wipes to it while `wipe` runs to 1. */
    load(desktop: HTMLImageElement, phone: HTMLImageElement) {
      stage.fill(wide.next, desktop);
      stage.fill(tall.next, phone);
    },
    /** Call once the wipe is over. */
    settle() {
      [wide, tall].forEach((pair) => { [pair.now, pair.next] = [pair.next, pair.now]; });
    },
    draw(view: View) {
      const on = Math.min(1, Math.max(0, view.lid * 2.2 - 0.5));
      if (!stage.begin({ yaw: view.yaw, pitch: view.pitch, target: [0.18, 0.86, 0], half: [2.72, 1.66] }, view.wipe, on)) return;
      const metal = { mode: METAL, color: view.metal };
      const dark = { mode: METAL, color: glass };

      const base = chain(move(0, 0.05, 0), turnX(-Math.PI / 2));
      put(shapes.base, base, metal);
      put(shapes.keys, chain(base, move(0, 0, 0.0515)), { mode: PRINTED, color: view.metal, map: keys, tint: 0.25 });

      const angle = Math.PI / 2 - view.lid * (Math.PI / 2 + 0.26);
      const lid = chain(move(0, 0.135, -1.05), turnX(angle), move(0, 1.04, 0));
      put(shapes.lid, lid, metal);
      put(shapes.bezel, chain(lid, move(0, 0, 0.0295)), dark);
      put(shapes.screen, chain(lid, move(0, 0.012, 0.032)), { mode: SCREEN, map: wide.now, next: wide.next });

      const phone = chain(move(1.72, 0.95 + Math.sin(view.time * 1.3) * 0.035, 1.02), turnY(-0.3), turnX(-0.1));
      put(shapes.phone, phone, metal);
      put(shapes.phoneBezel, chain(phone, move(0, 0, 0.0465)), dark);
      put(shapes.phoneScreen, chain(phone, move(0, 0, 0.049)), { mode: SCREEN, map: tall.now, next: tall.next });

      stage.floor([[0, 0, 1.5, 1], [1.72, 1.02, 0.34, 0.06]]);
    },
  };
}

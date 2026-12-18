/* Three sample products a visitor can turn, recolour and take apart. All are
   built from code, so a client's catalogue would need no heavy 3D files for
   simple shapes like these. */

import {
  ball, chain, createStage, GLOW, lathe, MATTE, METAL, move, outline, paint, plate, PRINTED, ring, SCREEN, size, slab, sweep, turnX, turnY, turnZ,
  type M4, type Stage, type V3,
} from './kit';
import { ease, type Scene } from './useScene';

type Draw = (at: M4, color: V3, open: number, time: number) => void;

const BLACK: V3 = [0.03, 0.032, 0.04];
const STEEL: V3 = [0.6, 0.62, 0.68];
const RUBBER: V3 = [0.09, 0.095, 0.115];
const GOLD: V3 = [0.78, 0.58, 0.25];
const BOARD: V3 = [0.07, 0.3, 0.2];
const RED: V3 = [0.93, 0.16, 0.27];
const curve = (count: number, at: (t: number) => V3) => Array.from({ length: count + 1 }, (_, i) => at(i / count));

const dial = () => paint(440, 530, (c) => {
  c.fillStyle = '#08090c'; c.fillRect(0, 0, 440, 530);
  c.lineCap = 'round'; c.lineWidth = 20;
  [['#d41f38', 150, 0.78], ['#58c38a', 122, 0.56], ['#5b9be8', 94, 0.9]].forEach(([tone, r, part]) => {
    c.globalAlpha = 0.22; c.strokeStyle = String(tone); c.beginPath(); c.arc(220, 208, Number(r), 0, 7); c.stroke();
    c.globalAlpha = 1; c.beginPath(); c.arc(220, 208, Number(r), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Number(part)); c.stroke();
  });
  c.fillStyle = '#fff'; c.textAlign = 'center';
  c.font = '600 54px "Funnel Display", sans-serif'; c.fillText('10:09', 220, 226);
  c.font = '600 46px "Funnel Sans", sans-serif'; c.fillText('6,240', 220, 446);
  c.fillRect(150, 476, 140, 8);
});
const cloth = () => paint(512, 256, (c) => {
  c.fillStyle = '#8d8d90'; c.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 6) {
    for (let x = (y / 6) % 2 ? 0 : 4; x < 512; x += 8) { c.fillStyle = (x + y) % 3 ? '#c9c9cd' : '#b4b4b9'; c.fillRect(x, y, 5, 4); }
  }
});

function watch({ mesh, put, print }: Stage): Draw {
  const strap = outline(0.8, 0.075, 0.037);
  const shapes = {
    body: mesh(slab(1.14, 1.36, 0.3, 0.3, 0.1)),
    glass: mesh(slab(1.04, 1.26, 0.05, 0.26, 0.024)),
    face: mesh(plate(0.94, 1.14, 0.2)),
    crown: mesh(lathe([[0, 0.1], [0.07, 0.1], [0.085, 0.085], [0.085, 0], [0, 0]], 28)),
    // Both halves of the strap bend round towards the back, like a real one.
    top: mesh(sweep(curve(26, (t) => [0, 0.6 + Math.sin(t * 2.3) * 0.72, -0.05 - (1 - Math.cos(t * 2.3)) * 0.72]), [1, 0, 0], strap)),
    low: mesh(sweep(curve(26, (t) => [0, -0.6 - Math.sin(t * 2.3) * 0.72, -0.05 - (1 - Math.cos(t * 2.3)) * 0.72]), [1, 0, 0], strap)),
    battery: mesh(slab(0.74, 0.84, 0.1, 0.1, 0.03)),
    board: mesh(slab(0.8, 0.96, 0.04, 0.14, 0.012)),
    chip: mesh(slab(0.24, 0.24, 0.05, 0.02, 0.01)),
    sensor: mesh(lathe([[0, 0.05], [0.28, 0.05], [0.32, 0.02], [0.32, 0], [0, 0]])),
  };
  const map = print(dial());
  return (at, color, open, time) => {
    const layer = (z: number) => chain(at, move(0, 0, z * open));
    put(shapes.top, at, { mode: MATTE, color: RUBBER });
    put(shapes.low, at, { mode: MATTE, color: RUBBER });
    put(shapes.body, at, { mode: METAL, color });
    put(shapes.crown, chain(at, move(0.56, 0.2, 0), turnZ(-Math.PI / 2)), { color });
    if (open > 0.02) {
      put(shapes.battery, layer(0.5), { color: STEEL });
      put(shapes.board, layer(0.85), { mode: MATTE, color: BOARD });
      [[-0.18, 0.2], [0.18, 0.2], [0, -0.2]].forEach(([x, y]) => put(shapes.chip, chain(layer(0.85), move(x, y, 0.035)), { color: BLACK }));
      put(shapes.sensor, chain(layer(-0.75), turnX(-Math.PI / 2)), { color: BLACK });
      put(shapes.sensor, chain(layer(-0.75), turnX(-Math.PI / 2), move(0, -0.01, 0), size(0.4, 1, 0.4)), { mode: GLOW, color: [0.2, 0.75 + Math.sin(time * 4) * 0.2, 0.45] });
    }
    const front = chain(at, move(0, 0, 0.15 + open * 1.15));
    put(shapes.glass, front, { color: BLACK });
    put(shapes.face, chain(front, move(0, 0, 0.027)), { mode: SCREEN, map });
  };
}

function speaker({ mesh, put, print }: Stage): Draw {
  const shapes = {
    cloth: mesh(lathe([[0.62, -0.86], [0.66, -0.8], [0.68, -0.4], [0.68, 0.4], [0.66, 0.8], [0.62, 0.86]])),
    cap: mesh(lathe([[0, 0.09], [0.5, 0.09], [0.58, 0.06], [0.62, 0], [0, 0]])),
    foot: mesh(lathe([[0, 0.1], [0.6, 0.1], [0.62, 0.08], [0.6, 0], [0, 0]])),
    light: mesh(ring(0.5, 0.018)),
    button: mesh(slab(0.16, 0.03, 0.02, 0.014, 0.006)),
    cone: mesh(lathe([[0, 0.02], [0.13, 0.07], [0.16, 0.03], [0.42, 0.2], [0.5, 0.22], [0.55, 0.2], [0.55, 0.12], [0.34, -0.12], [0.34, -0.26], [0, -0.26]])),
    core: mesh(lathe([[0, 0.32], [0.3, 0.32], [0.34, 0.28], [0.34, -0.28], [0.3, -0.32], [0, -0.32]])),
  };
  const map = print(cloth());
  return (at, color, open, time) => {
    const beat = 1 + Math.max(0, Math.sin(time * 5)) * 0.03;
    // The outer sleeve lifts away and leaves the working parts standing.
    const sleeve = chain(at, move(0, open * 1.5, 0), size(1 - open * 0.12));
    put(shapes.foot, chain(at, move(0, -0.95 - open * 0.1, 0)), { mode: MATTE, color: RUBBER });
    if (open > 0.02) {
      put(shapes.core, chain(at, move(0, -0.5, 0)), { color: STEEL });
      put(shapes.cone, chain(at, move(0, 0.16, 0), size(beat)), { color: GOLD });
    }
    put(shapes.cloth, sleeve, { mode: PRINTED, map, color, tint: 1 });
    const top = chain(sleeve, move(0, 0.86, 0));
    put(shapes.cap, top, { color });
    put(shapes.light, chain(top, move(0, 0.085, 0)), { mode: GLOW, color: RED });
    [-0.2, 0.2].forEach((x) => put(shapes.button, chain(top, move(x, 0.095, 0), turnX(-Math.PI / 2)), { mode: MATTE, color: BLACK }));
    put(shapes.button, chain(top, move(0.2, 0.095, 0), turnX(-Math.PI / 2), turnZ(Math.PI / 2)), { mode: MATTE, color: BLACK });
  };
}

function headphones({ mesh, put }: Stage): Draw {
  const arc = (r: number, from: number, to: number) => curve(40, (t) => {
    const a = from + (to - from) * t;
    return [Math.cos(a) * r, Math.sin(a) * r * 1.06, 0];
  });
  const shapes = {
    band: mesh(sweep(arc(0.98, 0.16, Math.PI - 0.16), [0, 0, 1], outline(0.2, 0.05, 0.024))),
    pad: mesh(sweep(arc(0.93, 0.6, Math.PI - 0.6), [0, 0, 1], outline(0.23, 0.1, 0.05))),
    arm: mesh(sweep(curve(4, (t) => [0, t * 0.5, 0]), [0, 0, 1], outline(0.09, 0.05, 0.024))),
    cup: mesh(lathe([[0, 0.17], [0.28, 0.165], [0.38, 0.12], [0.42, 0.04], [0.42, -0.05], [0, -0.05]])),
    trim: mesh(ring(0.3, 0.012)),
    cushion: mesh(ring(0.31, 0.12, 48)),
    driver: mesh(lathe([[0, 0.03], [0.1, 0.05], [0.25, 0.05], [0.29, 0.02], [0.29, -0.03], [0, -0.03]])),
    dot: mesh(ball(0.035, 14)),
  };
  return (at, color, open, time) => {
    put(shapes.band, at, { color });
    put(shapes.pad, at, { mode: MATTE, color: RUBBER });
    [-1, 1].forEach((s) => {
      const hang = chain(at, move(s * 1.0, -0.34, 0));
      put(shapes.arm, hang, { color: STEEL });
      // Local y points away from the head, so parts slide along it.
      const side = chain(hang, turnZ(-s * (Math.PI / 2)));
      const out = (y: number) => chain(side, move(0, y, 0), size(1, 1, 1.18));
      put(shapes.cup, out(0.04 + open * 0.62), { color });
      put(shapes.trim, out(0.2 + open * 0.62), { mode: GLOW, color: RED });
      if (open > 0.02) {
        put(shapes.driver, out(open * 0.3), { color: GOLD });
        put(shapes.dot, chain(side, move(0.2, 0.06 + open * 0.3, 0)), { mode: GLOW, color: Math.sin(time * 4) > 0 ? [0.35, 0.85, 0.55] : [0.2, 0.3, 0.26] });
      }
      put(shapes.cushion, out(-0.1 - open * 0.08), { mode: MATTE, color: RUBBER });
    });
  };
}

export async function createProductScene(canvas: HTMLCanvasElement, state: { product: number; color: V3; open: boolean }): Promise<Scene | null> {
  const stage = createStage(canvas);
  if (!stage) return null;
  await document.fonts?.load('600 54px "Funnel Display"').catch(() => undefined);
  const items = [watch(stage), speaker(stage), headphones(stage)];
  let showing = state.product;
  let swap = 1;
  let open = 0;
  const tone: V3 = [...state.color];

  return {
    draw({ yaw, pitch, time, step }) {
      // Turns away, changes, and turns back.
      if (showing !== state.product) {
        swap = ease(swap, 0, step, 14);
        if (swap < 0.06) { showing = state.product; open = 0; }
      } else swap = ease(swap, 1, step, 7);
      open = ease(open, state.open ? 1 : 0, step, 5);
      state.color.forEach((value, i) => { tone[i] = ease(tone[i], value, step, 8); });
      const lift = showing === 1 ? open * 0.55 : 0;
      if (!stage.begin({ yaw, pitch, target: [0, 1.22 + lift, 0], half: [1.75 + open * 0.3, 1.45 + lift] })) return;
      const bob = Math.sin(time * 1.4) * 0.03;
      const tilt = showing === 0 ? turnX(-0.12) : turnX(0);
      items[showing](chain(move(0, [1.3, 1.1, 1.1][showing] + bob, 0), turnY((1 - swap) * 2.4), tilt, size(0.35 + swap * 0.65)), tone, open, time);
      stage.floor([[0, showing === 0 ? -0.5 : 0, [0.3, 0.45, 0.85][showing], [0.5, 0.45, 0.2][showing]]], 4.4);
    },
  };
}

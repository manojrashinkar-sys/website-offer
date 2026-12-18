/* The visitor's own website plan as pages standing on a table. Home is in
   front; every page chosen drops into place behind it, and an application
   brings its server and database. */

import { tr } from '../../i18n/core';
import {
  chain, createStage, GLOW, lathe, METAL, move, paint, plate, ring, SCREEN, size, slab, turnX, turnY, type V3,
} from './kit';
import { ease, type Scene } from './useScene';

interface Sheet { name: string; map: WebGLTexture; spot: V3; turn: number; grown: number; leaving: boolean }

const TONES = ['#d41f38', '#2c4a7c', '#2f6b57', '#8a5a1f', '#5a3f7d', '#39414f'];

/** A small drawing of a page with its real name at the top. */
const draw = (name: string, tone: string, home: boolean) => paint(420, 560, (c) => {
  const box = (x: number, y: number, w: number, h: number, fill: string) => { c.fillStyle = fill; c.fillRect(x, y, w, h); };
  box(0, 0, 420, 560, '#f5f6f8');
  box(0, 0, 420, 188, tone);
  c.fillStyle = '#fff';
  c.textBaseline = 'middle';
  const words = tr(name).split(' ');
  let font = 54;
  const face = () => { c.font = `600 ${font}px "Funnel Display", "Poppins Marathi", "Segoe UI", sans-serif`; };
  const lines = () => words.reduce<string[]>((all, word) => {
    const longer = all.length ? `${all[all.length - 1]} ${word}` : word;
    if (all.length && c.measureText(longer).width <= 368) return [...all.slice(0, -1), longer];
    return [...all, word];
  }, []);
  face();
  while (font > 30 && (lines().length > 2 || lines().some((line) => c.measureText(line).width > 368))) { font -= 3; face(); }
  lines().forEach((line, i, all) => c.fillText(line, 26, 94 + (i - (all.length - 1) / 2) * font * 1.15));
  if (home) {
    [26, 152, 278].forEach((x) => { box(x, 216, 116, 110, '#cfd4de'); box(x, 338, 80, 12, '#8b92a3'); });
    box(26, 384, 368, 12, '#c3c8d3'); box(26, 410, 290, 12, '#c3c8d3'); box(26, 462, 150, 54, '#d41f38');
  } else {
    box(26, 216, 178, 148, '#cfd4de'); [228, 254, 280, 306].forEach((y, i) => box(226, y, i === 3 ? 100 : 168, 12, '#c3c8d3'));
    [400, 426, 452].forEach((y, i) => box(26, y, i === 2 ? 220 : 368, 12, '#c3c8d3')); box(26, 488, 120, 40, tone);
  }
});

/** Pages stand in two curved rows behind Home, the back one raised so its names can be read. */
const place = (i: number, count: number): { spot: V3; turn: number } => {
  const back = Math.ceil(count / 2);
  const rear = i < back;
  const inRow = rear ? back : count - back;
  const at = rear ? i : i - back;
  const a = (at - (inRow - 1) / 2) * (rear ? 0.36 : 0.44);
  const far = rear ? 4.1 : 2.75;
  return { spot: [Math.sin(a) * far, rear ? 0.72 : 0, 1.9 - Math.cos(a) * far], turn: -a };
};

export async function createPlanScene(canvas: HTMLCanvasElement, state: { pages: string[]; app: boolean; stamp: string }): Promise<Scene | null> {
  const stage = createStage(canvas);
  if (!stage) return null;
  await Promise.all(['Funnel Display', 'Poppins Marathi'].map((face) => document.fonts?.load(`600 54px "${face}"`, 'Home मराठी'))).catch(() => undefined);
  const { mesh, put } = stage;
  const shapes = {
    card: mesh(slab(1.05, 1.4, 0.05, 0.05, 0.016)),
    face: mesh(plate(1.01, 1.36, 0.04)),
    foot: mesh(slab(0.7, 0.3, 0.05, 0.05, 0.016)),
    drum: mesh(lathe([[0, 0.2], [0.34, 0.2], [0.38, 0.17], [0.38, 0.02], [0.35, 0], [0, 0]])),
    tower: mesh(slab(0.56, 0.95, 0.5, 0.05, 0.022)),
    light: mesh(slab(0.34, 0.035, 0.02, 0.016, 0.006)),
    halo: mesh(ring(0.6, 0.016)),
  };
  let sheets: Sheet[] = [];
  let stamp = '';
  let app = 0;
  let reach = 2.3;

  const arrange = () => {
    stamp = state.stamp;
    const names = ['Home', ...state.pages];
    sheets = [
      ...names.map((name, i): Sheet => {
        const old = sheets.find((sheet) => sheet.name === name && !sheet.leaving);
        const { spot, turn } = i ? place(i - 1, names.length - 1) : { spot: [0, 0, 1.15] as V3, turn: 0 };
        if (old) stage.forget(old.map);
        const map = stage.print(draw(name, i ? TONES[1 + ((i - 1) % 5)] : TONES[0], !i));
        return { name, map, spot: old ? old.spot : spot, turn, grown: old?.grown ?? 0, leaving: false };
      }),
      ...sheets.filter((sheet) => sheet.leaving || !names.includes(sheet.name)).map((sheet) => ({ ...sheet, leaving: true })),
    ];
  };

  return {
    draw({ yaw, pitch, time, step }) {
      if (stamp !== state.stamp) arrange();
      const here = sheets.filter((sheet) => !sheet.leaving);
      app = ease(app, state.app ? 1 : 0, step, 5);
      const widest = Math.max(...here.map((sheet) => Math.abs(sheet.spot[0]))) + 0.75;
      reach = ease(reach, Math.max(2.2, widest + 0.3 + app * 0.9), step, 5);
      if (!stage.begin({ yaw, pitch, target: [0, 0.86, 0], half: [reach, 1.75] })) return;

      let waiting = 0;
      sheets.forEach((sheet) => {
        const i = here.indexOf(sheet);
        // New pages arrive one after another, not all together.
        if (sheet.leaving) sheet.grown = ease(sheet.grown, 0, step, 9);
        else if (waiting < 2) sheet.grown = ease(sheet.grown, 1, step, 5);
        if (!sheet.leaving && sheet.grown < 0.6) waiting += 1;
        if (i > 0) {
          const { spot } = place(i - 1, here.length - 1);
          sheet.spot = sheet.spot.map((v, k) => ease(v, spot[k], step, 5)) as V3;
        }
        if (sheet.grown < 0.02) return;
        const [x, y, z] = sheet.spot;
        const stand = chain(move(x, y + (1 - sheet.grown) * 1.3, z), turnY(sheet.turn), size(0.4 + sheet.grown * 0.6));
        const tall = i === 0 ? 1 : 0.94;
        put(shapes.foot, chain(stand, move(0, 0.03, 0), turnX(-Math.PI / 2)), { color: [0.22, 0.24, 0.3] });
        const card = chain(stand, move(0, 0.06 + 0.7 * tall, 0), turnX(-0.06), size(tall));
        put(shapes.card, card, { mode: METAL, color: [0.78, 0.8, 0.85] });
        put(shapes.face, chain(card, move(0, 0, 0.0265)), { mode: SCREEN, map: sheet.map });
      });

      const shadows = sheets.filter((sheet) => sheet.grown > 0.4).map((sheet): [number, number, number, number] => [sheet.spot[0], sheet.spot[2], 0.4, 0.08]);
      if (app > 0.02) {
        const side = reach - 1.15;
        const tower = chain(move(-side, 0.5 * app, 1.0), turnY(0.3), size(app));
        put(shapes.tower, tower, { color: [0.16, 0.17, 0.22] });
        [0, 1, 2, 3].forEach((k) => put(shapes.light, chain(tower, move(0, 0.3 - k * 0.19, 0.253)), { mode: GLOW, color: Math.sin(time * 4 + k * 1.7) > 0 ? [0.35, 0.85, 0.55] : [0.34, 0.37, 0.45] }));
        [0, 1, 2].forEach((k) => put(shapes.drum, chain(move(side, 0.02 + k * 0.235 * app, 1.0), size(app)), { color: k === 2 ? [0.72, 0.2, 0.28] : [0.5, 0.53, 0.6] }));
        [-side, side].forEach((x) => put(shapes.halo, chain(move(x, 0.03, 1.0), size(app)), { mode: GLOW, color: [0.93, 0.16, 0.27] }));
        shadows.unshift([-side, 1.0, 0.28, 0.25], [side, 1.0, 0.3, 0.3]);
      }
      stage.floor(shadows, reach + 1.6);
    },
  };
}

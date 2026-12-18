/* The journey of one page view: phone, domain, hosting, code and, for an
   application, a server and its database, joined by lines that carry the
   request out and the answer back. */

import {
  ball, chain, createStage, GLOW, lathe, MATTE, METAL, move, outline, paint, plate, ring, SCREEN, size, slab, sweep, turnX, turnY, turnZ, type V3,
} from './kit';
import { ease, type Scene } from './useScene';

const RED: V3 = [0.93, 0.16, 0.27];
const STEEL: V3 = [0.5, 0.53, 0.6];
const DARK: V3 = [0.13, 0.14, 0.18];
const DIM: V3 = [0.34, 0.37, 0.45];
const GAP = 1.62;
const spots = (count: number): V3[] => Array.from({ length: count }, (_, i) => [(i - (count - 1) / 2) * GAP, 0, i % 2 ? -0.42 : 0.42]);

const page = () => paint(220, 440, (c) => {
  const box = (x: number, y: number, w: number, h: number, fill: string) => { c.fillStyle = fill; c.fillRect(x, y, w, h); };
  box(0, 0, 220, 440, '#f5f6f8'); box(0, 0, 220, 40, '#ffffff'); box(16, 14, 60, 12, '#14161d');
  box(0, 40, 220, 160, '#d41f38'); box(16, 80, 150, 18, '#fff'); box(16, 106, 110, 18, '#fff'); box(16, 146, 80, 28, '#14161d');
  [[16, 222], [116, 222], [16, 326], [116, 326]].forEach(([x, y]) => { box(x, y, 88, 70, '#cdd2dc'); box(x, y + 78, 60, 8, '#8b92a3'); });
});
const code = () => paint(512, 360, (c) => {
  c.fillStyle = '#14161d'; c.fillRect(0, 0, 512, 360);
  ['#f05a6e', '#f2b84b', '#58c38a'].forEach((dot, i) => { c.fillStyle = dot; c.beginPath(); c.arc(28 + i * 26, 26, 8, 0, 7); c.fill(); });
  [[0, 90, 1], [1, 170, 2], [2, 220, 0], [2, 150, 3], [2, 260, 2], [1, 110, 1], [1, 200, 3], [0, 90, 1]].forEach(([step, w, tone], i) => {
    c.fillStyle = ['#8fa4cf', '#f05a6e', '#e7e9ef', '#58c38a'][tone];
    c.fillRect(28 + step * 34, 66 + i * 35, w, 13);
  });
});

export async function createNetworkScene(canvas: HTMLCanvasElement, state: { count: number; at: number }, choose: (i: number) => void): Promise<Scene | null> {
  const stage = createStage(canvas);
  if (!stage) return null;
  const { mesh, put } = stage;
  const round = outline(0.052, 0.052, 0.026);
  const shapes = {
    foot: mesh(lathe([[0, 0.1], [0.5, 0.1], [0.54, 0.08], [0.56, 0.05], [0.56, 0], [0, 0]])),
    halo: mesh(ring(0.57, 0.022)),
    pipe: mesh(sweep([[0, 0, 0], [0.5, 0, 0], [1, 0, 0]], [0, 0, 1], round)),
    bead: mesh(ball(0.075, 20)),
    phone: mesh(slab(0.52, 1.06, 0.07, 0.08, 0.022)),
    phoneFace: mesh(plate(0.47, 1.01, 0.06)),
    globe: mesh(ball(0.42)),
    hoop: mesh(ring(0.425, 0.013)),
    deck: mesh(slab(0.82, 0.82, 0.2, 0.2, 0.05)),
    light: mesh(slab(0.3, 0.035, 0.02, 0.016, 0.006)),
    window: mesh(slab(1.02, 0.74, 0.06, 0.06, 0.02)),
    windowFace: mesh(plate(0.97, 0.69, 0.045)),
    tower: mesh(slab(0.62, 1.14, 0.56, 0.05, 0.025)),
    drawer: mesh(slab(0.52, 0.15, 0.03, 0.02, 0.008)),
    drum: mesh(lathe([[0, 0.24], [0.36, 0.24], [0.4, 0.2], [0.4, 0.03], [0.36, 0], [0, 0]])),
  };
  const pagePrint = stage.print(page());
  const codePrint = stage.print(code());
  const lift = [0, 0, 0, 0, 0, 0];
  const grown = [1, 1, 1, 1, 0, 0];
  let wide = 4;
  let centre = 0;
  let places = spots(4);

  return {
    tap(x, y) {
      const near = places.slice(0, state.count)
        .map(([px, , pz], i) => { const [sx, sy] = stage.spot([px, 0.6, pz]); return { i, far: Math.hypot(sx - x, sy - y) }; })
        .sort((a, b) => a.far - b.far)[0];
      if (near && near.far < 110) choose(near.i);
    },
    draw({ yaw, pitch, time, step }) {
      wide = ease(wide, state.count, step, 5);
      // Moves between the four-stop and six-stop layouts rather than jumping.
      places = [0, 1, 2, 3, 4, 5].map((i): V3 => [(i - (wide - 1) / 2) * GAP, 0, i % 2 ? -0.42 : 0.42]);
      // On a narrow screen the camera follows the chosen stop instead of shrinking everything.
      const narrow = canvas.clientWidth < 640;
      centre = ease(centre, narrow ? places[Math.min(state.at, state.count - 1)][0] : 0, step, 5);
      const half: [number, number] = [narrow ? 1.75 : wide * GAP * 0.5 + 0.7, 1.5];
      if (!stage.begin({ yaw, pitch, target: [centre, 0.55, 0], half })) return;

      places.forEach(([x, , z], i) => {
        const on = i === state.at;
        lift[i] = ease(lift[i], on ? 1 : 0, step, 8);
        grown[i] = ease(grown[i], i < state.count ? 1 : 0, step, 6);
        if (grown[i] < 0.02) return;
        const here = chain(move(x, 0, z), size(grown[i]));
        put(shapes.foot, here, { mode: METAL, color: DARK });
        put(shapes.halo, chain(here, move(0, 0.05, 0)), { mode: GLOW, color: RED.map((c, k) => DIM[k] + (c - DIM[k]) * lift[i]) as V3 });
        const up = chain(here, move(0, 0.12 + lift[i] * (0.12 + Math.sin(time * 2) * 0.025), 0));

        if (i === 0) {
          const body = chain(up, move(0, 0.56, 0), turnY(0.25), turnX(-0.12));
          put(shapes.phone, body, { color: STEEL });
          put(shapes.phoneFace, chain(body, move(0, 0, 0.037)), { mode: SCREEN, map: pagePrint });
        } else if (i === 1) {
          const body = chain(up, move(0, 0.48, 0), turnZ(0.3), turnY(time * 0.5));
          put(shapes.globe, body, { color: [0.1, 0.17, 0.32] });
          [0, 1, 2].forEach((k) => put(shapes.hoop, chain(body, turnY((k * Math.PI) / 3), turnX(Math.PI / 2)), { mode: GLOW, color: [0.55, 0.68, 0.95] }));
          put(shapes.hoop, body, { mode: GLOW, color: [0.55, 0.68, 0.95] });
        } else if (i === 2) {
          [0, 1, 2].forEach((k) => {
            const body = chain(up, move(0, 0.13 + k * (0.27 + lift[i] * 0.07), 0));
            put(shapes.deck, chain(body, turnX(-Math.PI / 2)), { color: k === 1 ? [0.66, 0.69, 0.76] : STEEL });
            put(shapes.light, chain(body, move(0.12, 0, 0.412)), { mode: GLOW, color: Math.sin(time * 3 + k * 2) > -0.4 ? [0.35, 0.85, 0.55] : DIM });
          });
        } else if (i === 3) {
          const body = chain(up, move(0, 0.48, 0), turnY(-0.2), turnX(-0.1));
          put(shapes.window, body, { color: STEEL });
          put(shapes.windowFace, chain(body, move(0, 0, 0.032)), { mode: SCREEN, map: codePrint });
        } else if (i === 4) {
          const body = chain(up, move(0, 0.58, 0), turnY(-0.2));
          put(shapes.tower, body, { color: DARK });
          [0, 1, 2, 3, 4].forEach((k) => {
            const row = chain(body, move(0, 0.42 - k * 0.21, 0.285));
            put(shapes.drawer, row, { mode: MATTE, color: [0.3, 0.33, 0.4] });
            put(shapes.light, chain(row, move(0.14, 0, 0.02), size(0.45, 1, 1)), { mode: GLOW, color: Math.sin(time * 4 + k * 1.7) > 0 ? [0.35, 0.85, 0.55] : DIM });
          });
        } else {
          [0, 1, 2].forEach((k) => put(shapes.drum, chain(up, move(0, k * (0.29 + lift[i] * 0.06), 0)), { color: k === 2 ? [0.72, 0.2, 0.28] : STEEL }));
        }
      });

      // The request travels out to the far end, and the page comes back.
      const last = state.count - 1;
      const trip = (time * 0.22) % 1;
      const beads = [0, 0.035, 0.07].map((lag) => {
        const t = Math.max(0, trip - lag) * 2;
        return (t < 1 ? t : 2 - t) * last;
      });
      places.slice(0, -1).forEach(([x, , z], i) => {
        if (grown[i + 1] < 0.5) return;
        const [nx, , nz] = places[i + 1];
        const long = Math.hypot(nx - x, nz - z);
        const way = chain(move(x, 0.07, z), turnY(-Math.atan2(nz - z, nx - x)));
        put(shapes.pipe, chain(way, move(0.56, 0, 0), size(long - 1.12, 1, 1)), { mode: MATTE, color: DIM });
        beads.forEach((bead, k) => {
          const along = bead - i;
          if (along <= 0.3 || along >= 0.7) return;
          put(shapes.bead, chain(way, move(along * long, 0, 0), size(1 - k * 0.22)), { mode: GLOW, color: trip < 0.5 ? RED : [0.35, 0.85, 0.55] });
        });
      });
      stage.floor(places.slice(0, state.count).map(([x, , z]) => [x, z, 0.4, 0.4]), wide * GAP * 0.8 + 1);
    },
  };
}

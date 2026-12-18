/* A small 3D toolkit on WebGL2, shared by every scene on the site and written
   directly rather than with a library, so all of them together cost a few
   kilobytes. Shapes are built in code; metal, glow and shadow come from one
   shader. */

export type V3 = [number, number, number];
export type M4 = Float32Array;
export interface Mesh { vao: WebGLVertexArrayObject; count: number }

/** How a surface is drawn. */
export const METAL = 0;
export const SCREEN = 1;
export const PRINTED = 2;
const FLOOR = 3;
export const GLOW = 4;
export const MATTE = 5;

const VERT = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t;
uniform mat4 uView, uModel; out vec3 vP, vN; out vec2 vT;
void main(){ vec4 w = uModel * vec4(p, 1.); vP = w.xyz; vN = mat3(uModel) * n; vT = t; gl_Position = uView * w; }`;

const FRAG = `#version 300 es
precision highp float;
in vec3 vP, vN; in vec2 vT; out vec4 o;
uniform int uMode, uShades; uniform vec3 uEye, uColor; uniform vec4 uShade[12]; uniform float uWipe, uOn, uLift; uniform sampler2D uA, uB;
float box(vec2 p, vec2 h){ vec2 d = abs(p) - h; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
void main(){
  if (uMode == 3) {
    float d = length(vP.xz) / uOn;
    vec2 g = abs(fract(vP.xz * 1.4 - .5) - .5) / (fwidth(vP.xz * 1.4) + 1e-4);
    float line = (1. - min(min(g.x, g.y), 1.)) * smoothstep(1., .22, d) * .3;
    float dark = 0.;
    for (int i = 0; i < uShades; i++) {
      float soft = min(uShade[i].z, uShade[i].w);
      dark = max(dark, exp(-max(box(vP.xz - uShade[i].xy, uShade[i].zw), 0.) * (soft > .5 ? 3.4 : 6.)));
    }
    dark *= .72;
    o = vec4(vec3(.56, .6, .7) * line * (1. - dark), max(dark, line));
    return;
  }
  if (uMode == 4) { o = vec4(uColor, 1.); return; }
  vec3 n = normalize(vN), v = normalize(uEye - vP);
  if (dot(n, v) < 0.) n = -n;
  vec3 r = reflect(-v, n), l = normalize(vec3(-.5, .85, .75));
  float fres = pow(1. - max(dot(n, v), 0.), 4.);
  float softbox = smoothstep(.34, .05, abs(r.x + .35)) * smoothstep(.1, .55, r.y);
  if (uMode == 1) {
    float edge = uWipe * 1.1 - .05;
    vec3 s = mix(texture(uB, vT).rgb, texture(uA, vT).rgb, smoothstep(edge - .002, edge + .002, vT.x));
    float beam = uWipe > 0. && uWipe < 1. ? smoothstep(.035, 0., abs(vT.x - edge)) : 0.;
    o = vec4(s * uOn + vec3(.83, .12, .22) * beam + vec3(.5, .55, .65) * (fres * .35 + softbox * .05), 1.);
    return;
  }
  vec3 base = uMode == 2 ? texture(uA, vT).rgb * mix(vec3(1.), uColor, uLift) : uColor;
  float diff = max(dot(n, l), 0.), spec = pow(max(dot(r, l), 0.), 42.);
  float sky = smoothstep(-.3, .9, r.y);
  float shine = uMode == 0 ? 1. : .18;
  o = vec4(base * (.3 + diff * .62 + sky * .34 * shine) + (spec * .34 + softbox * .16 + fres * .22) * shine * mix(vec3(1.), base, .35), 1.);
}`;

/* ---------------- Placing things ---------------- */

const mul = (a: M4, b: M4): M4 => {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 4; r += 1) {
      for (let k = 0; k < 4; k += 1) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    }
  }
  return out;
};
export const move = (x: number, y: number, z: number): M4 => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
export const size = (x: number, y = x, z = x): M4 => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
export const turnX = (a: number): M4 => new Float32Array([1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1]);
export const turnY = (a: number): M4 => new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1]);
export const turnZ = (a: number): M4 => new Float32Array([Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export const chain = (...list: M4[]) => list.reduce(mul);

/* ---------------- Making shapes ---------------- */

interface Edge { x: number; y: number; nx: number; ny: number }

/** Points round a rounded rectangle, each with the direction it faces. */
export function outline(w: number, h: number, r: number, inset = 0): Edge[] {
  const points: Edge[] = [];
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], corner) => {
    for (let i = 0; i <= 8; i += 1) {
      const a = ((corner + i / 8) * Math.PI) / 2;
      const [nx, ny] = [Math.cos(a), Math.sin(a)];
      const round = Math.max(0.001, r - inset);
      points.push({ x: sx * (w / 2 - r) + nx * round, y: sy * (h / 2 - r) + ny * round, nx, ny });
    }
  });
  return points;
}

/** A flat rounded plate facing +z, textured edge to edge. */
export function plate(w: number, h: number, r: number, z = 0, facing = 1, inset = 0): number[] {
  const ring = outline(w, h, r, inset);
  const at = (x: number, y: number) => [x, y, z, 0, 0, facing, x / w + 0.5, 0.5 - y / h];
  return ring.flatMap((point, i) => {
    const after = ring[(i + 1) % ring.length];
    return [...at(0, 0), ...at(point.x, point.y), ...at(after.x, after.y)];
  });
}

/** A solid rounded slab with softened edges, so the metal catches light. */
export function slab(w: number, h: number, d: number, r: number, bevel: number): number[] {
  const rings = [0, 1, 2, 3].map((k) => {
    const a = (k / 3) * (Math.PI / 2);
    return { z: d / 2 - bevel * (1 - Math.cos(a)), side: Math.sin(a), face: Math.cos(a), points: outline(w, h, r, bevel * (1 - Math.sin(a))) };
  });
  const all = [...rings, ...rings.slice().reverse().map((ring) => ({ ...ring, z: -ring.z, face: -ring.face }))];
  const data = [...plate(w, h, r, d / 2, 1, bevel), ...plate(w, h, r, -d / 2, -1, bevel)];
  for (let k = 0; k < all.length - 1; k += 1) {
    const [a, b] = [all[k], all[k + 1]];
    const at = (ring: typeof a, i: number) => {
      const point = ring.points[i % ring.points.length];
      return [point.x, point.y, ring.z, point.nx * ring.side, point.ny * ring.side, ring.face, 0, 0];
    };
    for (let i = 0; i < a.points.length; i += 1) {
      data.push(...at(a, i), ...at(b, i), ...at(b, i + 1), ...at(a, i), ...at(b, i + 1), ...at(a, i + 1));
    }
  }
  return data;
}

/** A shape turned on a lathe round the y axis. The profile runs [radius, height]. */
export function lathe(profile: [number, number][], around = 56): number[] {
  const facing = profile.slice(1).map(([r, y], i) => {
    const [dr, dy] = [r - profile[i][0], y - profile[i][1]];
    const long = Math.hypot(dr, dy) || 1;
    return [dy / long, -dr / long];
  });
  // Gentle bends are smoothed; real corners stay crisp.
  const normal = (segment: number, end: number) => {
    const own = facing[segment];
    const next = facing[segment + (end ? 1 : -1)];
    if (!next || own[0] * next[0] + own[1] * next[1] < 0.6) return own;
    const sum = [own[0] + next[0], own[1] + next[1]];
    const long = Math.hypot(sum[0], sum[1]);
    return [sum[0] / long, sum[1] / long];
  };
  const data: number[] = [];
  facing.forEach((_, s) => {
    const at = (end: number, i: number) => {
      const [r, y] = profile[s + end];
      const [nr, ny] = normal(s, end);
      const a = (i / around) * Math.PI * 2;
      return [r * Math.cos(a), y, r * Math.sin(a), nr * Math.cos(a), ny, nr * Math.sin(a), i / around, (s + end) / facing.length];
    };
    for (let i = 0; i < around; i += 1) {
      data.push(...at(0, i), ...at(1, i), ...at(1, i + 1), ...at(0, i), ...at(1, i + 1), ...at(0, i + 1));
    }
  });
  return data;
}

export const ball = (r: number, around = 40) =>
  lathe(Array.from({ length: 17 }, (_, i): [number, number] => {
    const a = (i / 16) * Math.PI;
    return [r * Math.sin(a), -r * Math.cos(a)];
  }), around);

export const ring = (radius: number, thick: number, around = 64) =>
  lathe(Array.from({ length: 13 }, (_, i): [number, number] => {
    const a = (i / 12) * Math.PI * 2;
    return [radius + thick * Math.cos(a), thick * Math.sin(a)];
  }), around);

/** Draws a cross-section along a path that stays in one plane; `side` is the
    direction straight out of that plane. */
export function sweep(path: V3[], side: V3, section: Edge[]): number[] {
  const frames = path.map((point, i) => {
    const [a, b] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]];
    const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const up = [t[1] * side[2] - t[2] * side[1], t[2] * side[0] - t[0] * side[2], t[0] * side[1] - t[1] * side[0]];
    const long = Math.hypot(up[0], up[1], up[2]) || 1;
    return { point, up: up.map((n) => n / long) };
  });
  const data: number[] = [];
  const at = (k: number, i: number) => {
    const { point, up } = frames[k];
    const edge = section[i % section.length];
    const spot = [0, 1, 2].map((c) => point[c] + side[c] * edge.x + up[c] * edge.y);
    const out = [0, 1, 2].map((c) => side[c] * edge.nx + up[c] * edge.ny);
    return [...spot, ...out, i / section.length, k / (path.length - 1)];
  };
  for (let k = 0; k < frames.length - 1; k += 1) {
    for (let i = 0; i < section.length; i += 1) {
      data.push(...at(k, i), ...at(k + 1, i), ...at(k + 1, i + 1), ...at(k, i), ...at(k + 1, i + 1), ...at(k, i + 1));
    }
  }
  [0, frames.length - 1].forEach((k) => {
    const { point, up } = frames[k];
    const face = [side[1] * up[2] - side[2] * up[1], side[2] * up[0] - side[0] * up[2], side[0] * up[1] - side[1] * up[0]];
    const flat = (i: number) => [...at(k, i).slice(0, 3), ...face, 0, 0];
    for (let i = 0; i < section.length; i += 1) data.push(...point, ...face, 0, 0, ...flat(i), ...flat(i + 1));
  });
  return data;
}

/** Draws on a small canvas, for use as a texture. */
export function paint(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const node = document.createElement('canvas');
  node.width = w;
  node.height = h;
  const ctx = node.getContext('2d');
  if (ctx) draw(ctx);
  return node;
}

type Artwork = HTMLImageElement | HTMLCanvasElement;

/** The artwork as plain pixels. Safari on iPhones can misread the length of a row
    when it is handed an image directly, which scrambles the picture. Screenshots
    are also drawn at a width that is a multiple of 64, which every chip reads
    the same way; the surface stretches it back, so nothing looks narrower. */
function pixels(source: Artwork): ImageData | null {
  const photo = source instanceof HTMLImageElement;
  const [w, h] = photo ? [source.naturalWidth, source.naturalHeight] : [source.width, source.height];
  const node = document.createElement('canvas');
  node.width = photo ? Math.max(64, Math.floor(w / 64) * 64) : w;
  node.height = h;
  const ctx = node.getContext('2d', { willReadFrequently: true });
  if (!ctx || !w || !h) return null;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, node.width, h);
  return ctx.getImageData(0, 0, node.width, h);
}

/* ---------------- The stage ---------------- */

export interface Camera {
  yaw: number;
  pitch: number;
  target: V3;
  /** Half the width and height that must always fit in view. */
  half: [number, number];
}
export interface Look { mode?: number; color?: V3; map?: WebGLTexture; next?: WebGLTexture; tint?: number }

export function createStage(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
  const made = context?.createProgram();
  if (!context || !made) return null;
  const gl = context;
  const program = made;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as [number, string][]) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const spot = {
    view: at('uView'), model: at('uModel'), mode: at('uMode'), eye: at('uEye'), color: at('uColor'), lift: at('uLift'),
    wipe: at('uWipe'), on: at('uOn'), a: at('uA'), b: at('uB'), shade: at('uShade'), shades: at('uShades'),
  };
  gl.uniform1i(spot.a, 0);
  gl.uniform1i(spot.b, 1);
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  let seen: M4 = move(0, 0, 0);

  const mesh = (data: number[]): Mesh => {
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    [[3, 0], [3, 12], [2, 24]].forEach(([count, offset], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, count, gl.FLOAT, false, 32, offset);
    });
    return { vao, count: data.length / 8 };
  };
  const blank = (): WebGLTexture => {
    const texture = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([12, 13, 18, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    return texture;
  };
  const fill = (texture: WebGLTexture, source: Artwork) => {
    const art = pixels(source);
    if (!art) return texture;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, art.width, art.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(art.data.buffer));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return texture;
  };
  const put = (shape: Mesh, model: M4, look: Look = {}) => {
    gl.uniformMatrix4fv(spot.model, false, model);
    gl.uniform1i(spot.mode, look.mode ?? METAL);
    gl.uniform3fv(spot.color, look.color ?? [1, 1, 1]);
    if (look.map) {
      gl.uniform1f(spot.lift, look.tint ?? 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, look.next ?? look.map);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, look.map);
    }
    gl.bindVertexArray(shape.vao);
    gl.drawArrays(gl.TRIANGLES, 0, shape.count);
  };
  const ground = mesh(plate(40, 40, 0.1));

  return {
    mesh, blank, fill, put,
    print: (source: Artwork) => fill(blank(), source),
    forget: (texture: WebGLTexture) => gl.deleteTexture(texture),

    /** Clears the picture and sets the camera. False while the canvas has no size. */
    begin({ yaw, pitch, target, half }: Camera, wipe = 0, on = 1) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const [w, h] = [Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio)];
      if (!w || !h) return false;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const aspect = w / h;
      const lens = Math.tan(0.26);
      const far = Math.max(half[0] / (lens * aspect), half[1] / lens);
      const [near, deep] = [1, 60];
      const project = new Float32Array([
        1 / (lens * aspect), 0, 0, 0, 0, 1 / lens, 0, 0,
        0, 0, (near + deep) / (near - deep), -1, 0, 0, (2 * near * deep) / (near - deep), 0,
      ]);
      seen = chain(project, move(0, 0, -far), turnX(pitch), turnY(-yaw), move(-target[0], -target[1], -target[2]));
      gl.uniformMatrix4fv(spot.view, false, seen);
      gl.uniform3fv(spot.eye, [
        target[0] + Math.sin(yaw) * Math.cos(pitch) * far,
        target[1] + Math.sin(pitch) * far,
        target[2] + Math.cos(yaw) * Math.cos(pitch) * far,
      ]);
      gl.uniform1f(spot.wipe, wipe);
      gl.uniform1f(spot.on, on);
      return true;
    },

    /** The lit grid and soft shadows. Drawn last. Shadows are [x, z, half width, half depth]. */
    floor(shadows: [number, number, number, number][], reach = 6.2) {
      const list = shadows.slice(0, 12);
      gl.uniform4fv(spot.shade, new Float32Array(48).map((_, i) => list[i >> 2]?.[i % 4] ?? 0));
      gl.uniform1i(spot.shades, list.length);
      gl.uniform1f(spot.on, reach);
      gl.enable(gl.BLEND);
      put(ground, turnX(-Math.PI / 2), { mode: FLOOR });
      gl.disable(gl.BLEND);
    },

    /** Where a point in the scene lands on the canvas, in page pixels. */
    spot([x, y, z]: V3): [number, number] {
      const v = [0, 1, 3].map((r) => seen[r] * x + seen[4 + r] * y + seen[8 + r] * z + seen[12 + r]);
      return [(v[0] / v[2] / 2 + 0.5) * canvas.clientWidth, (0.5 - v[1] / v[2] / 2) * canvas.clientHeight];
    },
  };
}
export type Stage = NonNullable<ReturnType<typeof createStage>>;

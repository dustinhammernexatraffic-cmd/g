// Gem cuts as sets of flat planes: a point is inside the stone when dot(n, p) <= d for every plane.
// z points up through the table of the stone.
export type Plane = [nx: number, ny: number, nz: number, d: number];
export type Stone = { planes: Plane[]; absorb: [number, number, number]; ior: number; spread: number };

const D = Math.PI / 180;
type Outline = (c: number, s: number) => [number, number];
const oval: Outline = (c, s) => [1.18 * c, 0.9 * s];
const cushion: Outline = (c, s) => {
  const p = 2 / 3.1;
  return [1.04 * Math.sign(c) * Math.abs(c) ** p, 0.95 * Math.sign(s) * Math.abs(s) ** p];
};

// Distance from the centre to the edge of the outline when measured along an angle.
function support(shape: Outline) {
  const pts = Array.from({ length: 360 }, (_, i) => shape(Math.cos(i * D), Math.sin(i * D)));
  return (a: number) => Math.max(...pts.map(([x, y]) => x * Math.cos(a) + y * Math.sin(a)));
}

function brilliant(shape: Outline, { table = 0.56, crown = 0.34, pavilion = 0.86, g = 0.035 } = {}) {
  const h = support(shape);
  const out: Plane[] = [];
  const top = g + crown * 0.95;
  const up = (t: number, a: number, off: number, z: number) => out.push([Math.cos(t) * Math.sin(a), Math.sin(t) * Math.sin(a), Math.cos(a), off * Math.sin(a) + z * Math.cos(a)]);
  const down = (t: number, a: number, off: number, z: number) => out.push([Math.cos(t) * Math.sin(a), Math.sin(t) * Math.sin(a), -Math.cos(a), off * Math.sin(a) - z * Math.cos(a)]);
  for (let i = 0; i < 24; i++) {
    const t = ((i + 0.5) / 24) * 2 * Math.PI;
    out.push([Math.cos(t), Math.sin(t), 0, h(t)]);
  }
  out.push([0, 0, 1, top]);
  for (let k = 0; k < 8; k++) {
    const t = k * 45 * D, s = t + 22.5 * D;
    up(t, Math.atan2(top - g, h(t) * (1 - table)), h(t), g);
    up(s, 20 * D, h(s) * table * 0.925, top);
    down(t, Math.atan2(pavilion, h(t)), h(t), -g);
  }
  for (let k = 0; k < 16; k++) {
    const t = (11.25 + 22.5 * k) * D;
    up(t, Math.atan2(top - g, h(t) * (1 - table)) + 6.5 * D, h(t) * 0.982, g);
    down(t, Math.atan2(pavilion, h(t)) + 1.9 * D, h(t) * 0.982, -g);
  }
  return out;
}

function stepCut(lx = 1.22, ly = 0.88, corner = 0.3, g = 0.035) {
  const out: Plane[] = [];
  const sides = [0, 1, 2, 3].flatMap((k) => [[k * 90 * D, k % 2 ? ly : lx], [(45 + 90 * k) * D, (lx + ly - corner) / Math.SQRT2]]);
  for (const [t, h] of sides) out.push([Math.cos(t), Math.sin(t), 0, h]);
  let z = g, off = 0;
  for (const [w, a] of [[0.1, 50], [0.1, 38], [0.1, 26]]) {
    for (const [t, h] of sides) out.push([Math.cos(t) * Math.sin(a * D), Math.sin(t) * Math.sin(a * D), Math.cos(a * D), (h - off) * Math.sin(a * D) + z * Math.cos(a * D)]);
    off += w;
    z += w * Math.tan(a * D);
  }
  out.push([0, 0, 1, z]);
  z = -g;
  off = 0;
  for (const [w, a] of [[0.2, 58], [0.26, 46], [1, 38]]) {
    for (const [t, h] of sides) out.push([Math.cos(t) * Math.sin(a * D), Math.sin(t) * Math.sin(a * D), -Math.cos(a * D), (h - off) * Math.sin(a * D) - z * Math.cos(a * D)]);
    off += w;
    z -= w * Math.tan(a * D);
  }
  return out;
}

// `absorb` is how quickly red, green and blue light fade inside the stone.
export const STONES: Record<string, () => Stone> = {
  sapphire: () => ({ planes: brilliant(cushion, { table: 0.55 }), absorb: [1.75, 1.05, 0.1], ior: 1.77, spread: 0.006 }),
  emerald: () => ({ planes: stepCut(), absorb: [2.1, 0.4, 0.85], ior: 1.58, spread: 0.005 }),
  ruby: () => ({ planes: brilliant(oval), absorb: [0.1, 1.85, 1.35], ior: 1.77, spread: 0.006 }),
  ysapphire: () => ({ planes: brilliant(oval, { table: 0.58 }), absorb: [0.03, 0.34, 1.7], ior: 1.77, spread: 0.006 }),
};
export const MAX_PLANES = 84;

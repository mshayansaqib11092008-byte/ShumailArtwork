import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const TRACED = {
  bird: [
    [-1.1364, 0.7727], [-1.2045, 0.7159], [-1.2585, 0.6307], [-1.375, 0.5909],
    [-1.4972, 0.4886], [-1.483, 0.4773], [-1.3665, 0.4773], [-1.3466, 0.4659],
    [-1.2983, 0.4659], [-1.2358, 0.4403], [-1.1534, 0.358], [-1.1051, 0.2614],
    [-1.1051, 0.2244], [-1.0938, 0.2045], [-1.0938, 0.0312], [-1.0824, 0.0114],
    [-1.0824, -0.071], [-1.071, -0.0909], [-1.0597, -0.1733], [-1.0028, -0.321],
    [-0.9545, -0.4176], [-0.9034, -0.4773], [-0.8835, -0.4801], [-0.8693, -0.4943],
    [-0.8636, -0.5199], [-0.7841, -0.5994], [-0.6591, -0.679], [-0.4602, -0.7727],
    [-0.3011, -0.8182], [-0.267, -0.8182], [-0.3494, -0.7415], [-0.3551, -0.7159],
    [-0.4517, -0.6051], [-0.5142, -0.446], [-0.5227, -0.446], [-0.5142, -0.4631],
    [-0.5142, -0.5057], [-0.5227, -0.517], [-0.5568, -0.5199], [-0.5881, -0.4915],
    [-0.6364, -0.3835], [-0.6705, -0.2699], [-0.6705, -0.1136], [-0.6591, -0.0938],
    [-0.6477, -0.0114], [-0.5994, 0.108], [-0.554, 0.1761], [-0.4659, 0.2699],
    [-0.4773, 0.3352], [-0.5227, 0.4489], [-0.5938, 0.5909], [-0.6392, 0.6591],
    [-0.6847, 0.7074], [-0.7528, 0.7614], [-0.804, 0.7869], [-0.8722, 0.8097],
    [-0.9091, 0.8097], [-0.929, 0.821], [-0.9943, 0.821],
  ],
  wing: [
    [1.5852, 1.4432], [1.5227, 1.3523], [1.517, 1.3267], [1.4034, 1.179],
    [1.3722, 1.1506], [1.3523, 1.1506], [1.3239, 1.1705], [1.3267, 1.1165],
    [1.2699, 1.0426], [1.196, 0.9716], [1.0028, 0.8352], [0.7131, 0.6847],
    [0.642, 0.6619], [0.5767, 0.6278], [0.3381, 0.5483], [0.3125, 0.5483],
    [0.2585, 0.5256], [0.1534, 0.5028], [-0.0398, 0.4347], [-0.2273, 0.3295],
    [-0.2955, 0.2756], [-0.375, 0.1932], [-0.4545, 0.0795], [-0.5028, -0.0284],
    [-0.5028, -0.054], [-0.5256, -0.108], [-0.5256, -0.1449], [-0.5369, -0.1648],
    [-0.5369, -0.2244], [-0.5483, -0.2443], [-0.5483, -0.3438], [-0.5369, -0.3636],
    [-0.5369, -0.4006], [-0.4943, -0.4375], [-0.4801, -0.4915], [-0.4318, -0.5994],
    [-0.3466, -0.6989], [-0.3409, -0.7244], [-0.2841, -0.7812], [-0.2528, -0.7955],
    [-0.2358, -0.8267], [-0.1875, -0.8409], [-0.1506, -0.8409], [-0.1307, -0.8523],
    [-0.0938, -0.8494], [-0.1534, -0.804], [-0.2585, -0.6847], [-0.3182, -0.5653],
    [-0.3409, -0.4972], [-0.3409, -0.4602], [-0.3523, -0.4403], [-0.3523, -0.2955],
    [-0.3409, -0.2756], [-0.3295, -0.1932], [-0.2812, -0.0852], [-0.2017, 0.0284],
    [-0.142, 0.0881], [-0.0398, 0.1676], [0.1818, 0.2841], [0.25, 0.3068],
    [0.2756, 0.3068], [0.3636, 0.3409], [0.3892, 0.3409], [0.4773, 0.375],
    [0.5028, 0.375], [0.7386, 0.4545], [0.8097, 0.4659], [1.0824, 0.5682],
    [1.2926, 0.6847], [1.4545, 0.8182], [1.4801, 0.8153], [1.5028, 0.7756],
    [1.5256, 0.7841], [1.5312, 0.7955], [1.5114, 0.8324], [1.5114, 0.8494],
    [1.5256, 0.8636], [1.5426, 0.8636], [1.6222, 0.8153], [1.5568, 0.9233],
    [1.5568, 0.9659], [1.5909, 1.054], [1.5909, 1.0795], [1.6023, 1.0994],
    [1.6023, 1.1591], [1.6136, 1.179], [1.6136, 1.4034],
  ],
  f_orange: [
    [0.6335, 0.2898], [0.1989, 0.1619], [0.0909, 0.1136], [-0.0568, 0.0227],
    [-0.1477, -0.0682], [-0.1932, -0.1364], [-0.2074, -0.1761], [-0.2074, -0.2131],
    [-0.2301, -0.267], [-0.2273, -0.3097], [-0.196, -0.2926], [-0.0625, -0.1733],
    [0.0682, -0.0909], [0.2045, -0.0455], [0.3665, -0.0114], [0.4744, 0.0369],
    [0.554, 0.1051],
  ],
  f_blue: [
    [1.5256, 0.7386], [1.5114, 0.7443], [1.3551, 0.608], [1.2756, 0.5511],
    [1.25, 0.5455], [1.2188, 0.517], [0.9176, 0.3778], [0.75, 0.3182],
    [0.7017, 0.233], [0.6875, 0.1676], [0.642, 0.0994], [0.5852, 0.0369],
    [0.6506, 0.0341], [0.6705, 0.0455], [0.7415, 0.0455], [0.8182, 0.0682],
    [0.8778, 0.0682], [0.9545, 0.1023], [1.0256, 0.1136], [1.0568, 0.1364],
    [1.0824, 0.1364], [1.2812, 0.2415], [1.3835, 0.3324], [1.4176, 0.3778],
    [1.4773, 0.4972], [1.4773, 0.5227], [1.5, 0.5767], [1.5, 0.6477],
    [1.5227, 0.7017],
  ],
  f_violet1: [
    [0.4915, -0.0682], [0.392, -0.0881], [0.2926, -0.1222], [0.267, -0.1222],
    [0.1307, -0.1676], [-0.0341, -0.2472], [0.0028, -0.25], [0.0341, -0.2273],
    [0.0824, -0.2273], [0.2273, -0.1818], [0.3409, -0.1818], [0.3636, -0.1477],
    [0.4489, -0.0938], [0.4744, -0.0881],
  ],
  f_violet2: [
    [0.3494, -0.2415], [0.3011, -0.2358], [0.2812, -0.2472], [0.2102, -0.2472],
    [0.1903, -0.2585], [0.142, -0.2585], [0.0881, -0.2812], [0.0682, -0.2812],
    [0.0142, -0.2585], [-0.017, -0.2585], [-0.0682, -0.2841], [-0.1278, -0.3693],
    [-0.1392, -0.4034], [-0.1392, -0.4744], [-0.1562, -0.5341], [-0.1477, -0.5398],
    [-0.108, -0.5028], [0.0, -0.4432], [0.0256, -0.4432], [0.0455, -0.4318],
    [0.1449, -0.4318], [0.1676, -0.4403], [0.1875, -0.4233], [0.2358, -0.4062],
    [0.3267, -0.3267], [0.3523, -0.2642],
  ],
  f_pink: [
    [1.3295, 0.1619], [1.3182, 0.1733], [1.3068, 0.1705], [1.2528, 0.1193],
    [1.1335, 0.0483], [0.858, -0.0341], [0.8722, -0.0483], [0.8722, -0.0625],
    [0.858, -0.0767], [0.679, -0.1335], [0.5199, -0.1676], [0.5085, -0.179],
    [0.5, -0.2216], [0.696, -0.2159], [0.7159, -0.2045], [0.7642, -0.2045],
    [0.7841, -0.1932], [0.8438, -0.1932], [0.9205, -0.1705], [0.9688, -0.1705],
    [0.9886, -0.1591], [1.0256, -0.1591], [1.1023, -0.1364], [1.1733, -0.1364],
    [1.2159, -0.1051], [1.2301, -0.0739], [1.2614, -0.0483], [1.304, 0.0142],
    [1.3381, 0.1278],
  ],
  f_yellow: [
    [1.1676, -0.1619], [1.108, -0.1562], [1.0881, -0.1676], [1.0511, -0.1676],
    [0.9744, -0.1903], [0.9261, -0.1903], [0.9062, -0.2017], [0.8693, -0.2017],
    [0.8494, -0.2131], [0.7898, -0.2131], [0.7699, -0.2244], [0.7216, -0.2244],
    [0.7017, -0.2358], [0.4943, -0.2358], [0.446, -0.25], [0.4375, -0.2869],
    [0.3864, -0.3352], [0.4375, -0.3523], [0.5312, -0.3523], [0.5511, -0.3636],
    [0.6165, -0.3636], [0.7386, -0.3295], [0.7869, -0.3295], [0.8636, -0.2955],
    [0.9744, -0.2955], [0.9972, -0.304], [1.0511, -0.2415], [1.1562, -0.179],
  ],
  f_green: [
    [0.9688, -0.3182], [0.8693, -0.3153], [0.7926, -0.3494], [0.7443, -0.3494],
    [0.6222, -0.3835], [0.4318, -0.3722], [0.3722, -0.3551], [0.3324, -0.392],
    [0.3068, -0.3977], [0.2784, -0.429], [0.3239, -0.4432], [0.3608, -0.4432],
    [0.4261, -0.4659], [0.571, -0.4773], [0.5909, -0.4659], [0.6392, -0.4659],
    [0.7727, -0.4205], [0.7983, -0.4205], [0.8295, -0.3977], [0.8608, -0.3949],
    [0.9517, -0.3381],
  ],
  f_bottom: [
    [0.9886, -0.4972], [0.9716, -0.4858], [0.8778, -0.5511], [0.8352, -0.5653],
    [0.804, -0.5881], [0.6903, -0.6222], [0.642, -0.6222], [0.6222, -0.6335],
    [0.4432, -0.6222], [0.4233, -0.6108], [0.3977, -0.6108], [0.3324, -0.5881],
    [0.2955, -0.5881], [0.2756, -0.5767], [0.1591, -0.5767], [0.0824, -0.554],
    [0.0398, -0.554], [0.0199, -0.5653], [-0.0511, -0.5653], [-0.1023, -0.6023],
    [-0.1051, -0.625], [0.0227, -0.7358], [0.233, -0.8523], [0.3381, -0.8636],
    [0.358, -0.875], [0.4915, -0.875], [0.5114, -0.8636], [0.5824, -0.8523],
    [0.7131, -0.7926], [0.7812, -0.7472], [0.9062, -0.6335],
  ],
};

function chaikinSmoothClosed(pts, passes = 2) {
  let curr = pts.slice();
  for (let p = 0; p < passes; p++) {
    const next = [];
    const n = curr.length;
    for (let i = 0; i < n; i++) {
      const a = curr[i];
      const b = curr[(i + 1) % n];
      next.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
      next.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    curr = next;
  }
  return curr;
}

function signedPolygonArea(vecs) {
  let area = 0;
  for (let i = 0; i < vecs.length; i++) {
    const a = vecs[i];
    const b = vecs[(i + 1) % vecs.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area * 0.5;
}

function offsetVectorLoop(vecs, offset) {
  const n = vecs.length;
  const ccwSign = signedPolygonArea(vecs) >= 0 ? 1 : -1;
  const out = [];
  for (let i = 0; i < n; i++) {
    const prev = vecs[(i - 1 + n) % n];
    const curr = vecs[i];
    const next = vecs[(i + 1) % n];

    const e1x = curr.x - prev.x;
    const e1y = curr.y - prev.y;
    const l1 = Math.hypot(e1x, e1y) || 1e-5;
    const n1x = (e1y / l1) * ccwSign;
    const n1y = (-e1x / l1) * ccwSign;

    const e2x = next.x - curr.x;
    const e2y = next.y - curr.y;
    const l2 = Math.hypot(e2x, e2y) || 1e-5;
    const n2x = (e2y / l2) * ccwSign;
    const n2y = (-e2x / l2) * ccwSign;

    let mx = n1x + n2x;
    let my = n1y + n2y;
    const ml = Math.hypot(mx, my);
    if (ml < 1e-4) {
      out.push(new THREE.Vector2(curr.x + n1x * offset, curr.y + n1y * offset));
    } else {
      mx /= ml;
      my /= ml;
      const dot = Math.max(0.45, mx * n1x + my * n1y);
      const scale = Math.min(offset * 1.45, offset / dot);
      out.push(new THREE.Vector2(curr.x + mx * scale, curr.y + my * scale));
    }
  }
  return out;
}

function buildCrystalTriGrid(W, H, cols, rows, seedStart = 1337) {
  let seed = seedStart;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pts = [];
  for (let j = 0; j <= rows; j++) {
    pts[j] = [];
    for (let i = 0; i <= cols; i++) {
      const jx = i > 0 && i < cols ? (rnd() - 0.5) * (W / cols) * 0.72 : 0;
      const jy = j > 0 && j < rows ? (rnd() - 0.5) * (H / rows) * 0.72 : 0;
      pts[j][i] = [(i / cols) * W + jx, (j / rows) * H + jy];
    }
  }
  const triangles = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = pts[j][i];
      const b = pts[j][i + 1];
      const c = pts[j + 1][i];
      const d = pts[j + 1][i + 1];
      triangles.push({ a, b, c, r: rnd(), rx: rnd(), ry: rnd() });
      triangles.push({ a: b, b: d, c, r: rnd(), rx: rnd(), ry: rnd() });
    }
  }
  return triangles;
}

/**
 * Tangent-space crystal facet + feather filament normal map (linear NoColorSpace).
 * Makes every crystal plane on the obsidian dove and rainbow plumes catch sharp 4K directional reflections.
 */
function makeCrystalNormalMap({
  cols = 16,
  rows = 12,
  seed = 1337,
  tiltStrength = 0.42,
  ridgeLines = true,
  maxAnisotropy = 8,
} = {}) {
  const W = 1024;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // Neutral tangent normal rgb(128, 128, 255)
  ctx.fillStyle = 'rgb(128,128,255)';
  ctx.fillRect(0, 0, W, H);

  const tris = buildCrystalTriGrid(W, H, cols, rows, seed);
  for (const t of tris) {
    const nx = (t.rx - 0.5) * 2 * tiltStrength;
    const ny = (t.ry - 0.5) * 2 * tiltStrength;
    const nz = Math.sqrt(Math.max(0.2, 1 - nx * nx - ny * ny));
    const R = Math.round((nx * 0.5 + 0.5) * 255);
    const G = Math.round((ny * 0.5 + 0.5) * 255);
    const B = Math.round((nz * 0.5 + 0.5) * 255);

    ctx.fillStyle = `rgb(${R},${G},${B})`;
    ctx.beginPath();
    ctx.moveTo(t.a[0], t.a[1]);
    ctx.lineTo(t.b[0], t.b[1]);
    ctx.lineTo(t.c[0], t.c[1]);
    ctx.closePath();
    ctx.fill();

    // Crisp chamfered crystal facet edge groove
    ctx.strokeStyle = 'rgba(128,128,255,0.55)';
    ctx.lineWidth = 2.0;
    ctx.stroke();
  }

  if (ridgeLines) {
    // Subtle curved crystalline feather striations in normal space
    ctx.strokeStyle = 'rgba(128,170,255,0.22)';
    ctx.lineWidth = 2.2;
    for (let y = 48; y < H - 40; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(W * 0.32, y - 16, W * 0.68, y + 12, W, y - 6);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  // Tangent normal data stays linear (NoColorSpace)
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeMetallicSatinWhiteDiscTexture(maxAnisotropy = 8) {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');

  // Luminous Metallic Satin White Pearl base with subtle silver-pearl depth toward the outer bezel
  const rad = ctx.createRadialGradient(S * 0.44, S * 0.38, S * 0.05, S * 0.5, S * 0.5, S * 0.52);
  rad.addColorStop(0.0, '#ffffff');
  rad.addColorStop(0.45, '#f6f8fc');
  rad.addColorStop(0.82, '#e6ebf2');
  rad.addColorStop(1.0, '#cfd7e3');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, S, S);

  // Diagonal draped satin silk fold waves matching the satin-white studio backdrop
  ctx.save();
  for (let i = -2; i < 8; i++) {
    const offset = i * 165;
    const wave = ctx.createLinearGradient(offset, 0, offset + 220, S);
    wave.addColorStop(0.0, 'rgba(203, 213, 225, 0)');
    wave.addColorStop(0.28, 'rgba(186, 198, 214, 0.24)');
    wave.addColorStop(0.5, 'rgba(255, 255, 255, 0.72)');
    wave.addColorStop(0.74, 'rgba(196, 207, 222, 0.18)');
    wave.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = wave;
    ctx.beginPath();
    ctx.moveTo(offset - 180, 0);
    ctx.bezierCurveTo(offset + 120, S * 0.32, offset - 40, S * 0.68, offset + 260, S);
    ctx.lineTo(offset + 440, S);
    ctx.bezierCurveTo(offset + 140, S * 0.68, offset + 300, S * 0.32, offset + 20, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Micro metallic pearl grain sheen lines across silk weave
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 1.25;
  for (let y = 12; y < S; y += 10) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(S * 0.34, y - 16, S * 0.68, y + 14, S, y - 4);
    ctx.stroke();
  }

  // Soft interior recessed bezel shadow
  const innerShadow = ctx.createRadialGradient(S * 0.5, S * 0.5, S * 0.41, S * 0.5, S * 0.5, S * 0.5);
  innerShadow.addColorStop(0.0, 'rgba(15, 23, 42, 0)');
  innerShadow.addColorStop(0.72, 'rgba(15, 23, 42, 0.06)');
  innerShadow.addColorStop(1.0, 'rgba(15, 23, 42, 0.28)');
  ctx.fillStyle = innerShadow;
  ctx.fillRect(0, 0, S, S);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeIridescentRingTexture(maxAnisotropy = 8) {
  const W = 2048;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // Deep saturated jewel prism matching the iridescent border (zero washed-out white midtones)
  const uGrad = ctx.createLinearGradient(0, 0, W, 0);
  uGrad.addColorStop(0.0, '#00e5ff');
  uGrad.addColorStop(0.11, '#0284c7');
  uGrad.addColorStop(0.22, '#2563eb');
  uGrad.addColorStop(0.31, '#7c3aed');
  uGrad.addColorStop(0.41, '#e600c8');
  uGrad.addColorStop(0.5, '#ea580c');
  uGrad.addColorStop(0.58, '#f59e0b');
  uGrad.addColorStop(0.66, '#0b0e18');
  uGrad.addColorStop(0.75, '#06b6d4');
  uGrad.addColorStop(0.84, '#d946ef');
  uGrad.addColorStop(0.92, '#f59e0b');
  uGrad.addColorStop(1.0, '#00e5ff');

  ctx.fillStyle = uGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle crystalline prism facet notches around ring circumference
  let seed = 4099;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let x = 0; x < W; x += 28) {
    const shade = rnd();
    ctx.fillStyle = shade > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(2,4,10,0.16)';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 28, H * 0.45);
    ctx.lineTo(x + 14, H);
    ctx.closePath();
    ctx.fill();
  }

  // Cylindrical chrome sheen — keeps rich jewel chroma intact while sculpting 3D highlight band
  const vGrad = ctx.createLinearGradient(0, 0, 0, H);
  vGrad.addColorStop(0.0, 'rgba(3,4,8,0.82)');
  vGrad.addColorStop(0.32, 'rgba(255,255,255,0.18)');
  vGrad.addColorStop(0.45, 'rgba(255,255,255,0.42)');
  vGrad.addColorStop(0.58, 'rgba(0,0,0,0.06)');
  vGrad.addColorStop(0.84, 'rgba(3,4,8,0.68)');
  vGrad.addColorStop(1.0, 'rgba(3,4,8,0.9)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, W, H);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Crystallic jewel-cut albedo texture: preserves exact current colors/stops while overlaying
 * faceted crystal triangles, beveled gem edge hairlines, diagonal light streaks & crown shimmer.
 */
function makeRichJewelTexture(stops, angleDeg = 10, maxAnisotropy = 8, isObsidian = false, crystalSeed = 1337) {
  const W = 2048;
  const H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const rad = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * W * 0.5;
  const dy = Math.sin(rad) * H * 0.5;
  const grad = ctx.createLinearGradient(W * 0.5 - dx, H * 0.5 - dy, W * 0.5 + dx, H * 0.5 + dy);
  for (const [t, col] of stops) grad.addColorStop(t, col);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Faceted crystal micro-planes (seeded jittered triangle grid matching golden crystal sculpture)
  const tris = buildCrystalTriGrid(W, H, isObsidian ? 14 : 18, isObsidian ? 10 : 12, crystalSeed);
  for (const t of tris) {
    if (isObsidian) {
      ctx.fillStyle =
        t.r > 0.48
          ? `rgba(186,200,220,${0.12 + t.r * 0.22})`
          : `rgba(2,3,7,${0.24 + (1 - t.r) * 0.34})`;
      ctx.strokeStyle = 'rgba(241,245,249,0.22)';
    } else {
      ctx.fillStyle =
        t.r > 0.5
          ? `rgba(255,255,255,${0.02 + t.r * 0.09})`
          : `rgba(6,8,20,${0.04 + (1 - t.r) * 0.16})`;
      ctx.strokeStyle = 'rgba(255,255,255,0.11)';
    }
    ctx.beginPath();
    ctx.moveTo(t.a[0], t.a[1]);
    ctx.lineTo(t.b[0], t.b[1]);
    ctx.lineTo(t.c[0], t.c[1]);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = isObsidian ? 1.8 : 1.3;
    ctx.stroke();
  }

  // Diagonal crystal specular light streaks across faceted surface
  const drawStreak = (x0, w, alpha) => {
    const sg = ctx.createLinearGradient(x0, 0, x0 + w, H);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.5, isObsidian ? `rgba(241,245,249,${alpha * 1.45})` : `rgba(255,255,255,${alpha})`);
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);
  };
  drawStreak(240, 360, 0.18);
  drawStreak(1080, 260, 0.12);

  // Subtle curved metallic filament shimmer
  ctx.strokeStyle = isObsidian ? 'rgba(203,213,225,0.14)' : 'rgba(255,255,255,0.11)';
  ctx.lineWidth = 2.2;
  for (let y = 90; y < H - 80; y += 30) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(W * 0.3, y - 22, W * 0.7, y + 18, W, y - 8);
    ctx.stroke();
  }

  if (isObsidian) {
    // High-contrast obsidian chrome crown glint (forehead/cheek) + crisp obsidian depth
    const rg = ctx.createRadialGradient(W * 0.28, H * 0.22, 0, W * 0.28, H * 0.22, W * 0.3);
    rg.addColorStop(0, 'rgba(241,245,249,0.28)');
    rg.addColorStop(1, 'rgba(241,245,249,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    const slash = ctx.createLinearGradient(0, 0, W * 0.88, H);
    slash.addColorStop(0.0, 'rgba(255,255,255,0.20)');
    slash.addColorStop(0.24, 'rgba(203,213,225,0.06)');
    slash.addColorStop(0.58, 'rgba(4,6,12,0.22)');
    slash.addColorStop(1.0, 'rgba(2,3,7,0.44)');
    ctx.fillStyle = slash;
    ctx.fillRect(0, 0, W, H);
  } else {
    // Deep saturated cabochon depth shading (dark edges enhance vivid jewel chroma)
    const spec = ctx.createLinearGradient(0, 0, 0, H);
    spec.addColorStop(0.0, 'rgba(255,255,255,0.14)');
    spec.addColorStop(0.32, 'rgba(255,255,255,0.0)');
    spec.addColorStop(0.75, 'rgba(4,4,12,0.18)');
    spec.addColorStop(1.0, 'rgba(2,2,8,0.44)');
    ctx.fillStyle = spec;
    ctx.fillRect(0, 0, W, H);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Restrained Royal-Violet -> Cobalt -> Electric-Cyan volumetric fire aura shader (no milky white washout)
 */
function createPrismFireShaderMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 p = vUv;
        float y = p.y;
        float sway = sin(y * 5.2 - uTime * 4.4) * 0.042 * y;
        float x = (p.x - 0.5) - sway;

        vec2 nUv = vec2(x * 4.8, y * 3.6 - uTime * 2.2);
        float turb = fbm(nUv);
        float fineTurb = fbm(vec2(x * 9.5 + 1.7, y * 6.5 - uTime * 3.5));

        float halfW = mix(0.32, 0.02, pow(y, 0.78)) * sin(clamp(y * 1.06, 0.0, 1.0) * 3.14159);
        float dist = abs(x + (turb - 0.5) * 0.14 * (0.35 + y));
        float shape = smoothstep(halfW + 0.10, max(0.0, halfW - 0.04), dist);
        float verticalMask = smoothstep(0.0, 0.16, y) * smoothstep(1.0, 0.22, y);

        float heat = shape * verticalMask * (0.55 + 0.58 * turb + 0.25 * fineTurb);
        heat = clamp(heat * 1.18 * uIntensity, 0.0, 1.25);

        // Deep Royal Violet -> Electric Magenta -> Sapphire Cobalt -> Electric Cyan tip
        vec3 col = mix(vec3(0.45, 0.10, 0.85), vec3(0.88, 0.16, 0.82), smoothstep(0.05, 0.42, heat));
        col = mix(col, vec3(0.16, 0.44, 0.98), smoothstep(0.38, 0.76, heat));
        col = mix(col, vec3(0.0, 0.90, 1.0), smoothstep(0.74, 1.15, heat));

        float alpha = smoothstep(0.14, 0.65, heat) * 0.42;
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function makeCraftIconTexture(kind, maxAnisotropy = 8) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);

  // High-chroma vivid jewel gradient per icon matching logo artwork
  const g = ctx.createLinearGradient(70, 60, S - 70, S - 60);
  if (kind === 'candle') {
    g.addColorStop(0.0, '#f43f8e');
    g.addColorStop(0.5, '#a855f7');
    g.addColorStop(1.0, '#00e5ff');
  } else if (kind === 'palette') {
    g.addColorStop(0.0, '#00e5ff');
    g.addColorStop(0.45, '#3b82f6');
    g.addColorStop(1.0, '#e879f9');
  } else if (kind === 'sticker') {
    g.addColorStop(0.0, '#06b6d4');
    g.addColorStop(0.52, '#f59e0b');
    g.addColorStop(1.0, '#ec4899');
  } else {
    g.addColorStop(0.0, '#00e5ff');
    g.addColorStop(0.5, '#6366f1');
    g.addColorStop(1.0, '#d946ef');
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const strokeCrispJewel = (drawFn, width = 22) => {
    ctx.strokeStyle = 'rgba(226,232,240,0.45)';
    ctx.lineWidth = width + 7;
    drawFn();
    ctx.stroke();

    ctx.strokeStyle = '#07090f';
    ctx.lineWidth = width + 4;
    drawFn();
    ctx.stroke();

    ctx.strokeStyle = g;
    ctx.lineWidth = width;
    drawFn();
    ctx.stroke();
  };

  if (kind === 'candle') {
    strokeCrispJewel(() => {
      ctx.beginPath();
      ctx.moveTo(138, 392);
      ctx.quadraticCurveTo(256, 420, 374, 392);
    }, 20);
    strokeCrispJewel(() => {
      ctx.beginPath();
      ctx.roundRect(184, 214, 144, 174, 16);
      ctx.moveTo(184, 250);
      ctx.quadraticCurveTo(220, 272, 246, 246);
      ctx.quadraticCurveTo(278, 280, 328, 252);
    }, 20);
    strokeCrispJewel(() => {
      ctx.beginPath();
      ctx.moveTo(256, 86);
      ctx.bezierCurveTo(306, 134, 302, 192, 256, 196);
      ctx.bezierCurveTo(210, 192, 206, 134, 256, 86);
    }, 18);
  } else if (kind === 'palette') {
    strokeCrispJewel(() => {
      ctx.beginPath();
      ctx.moveTo(256, 128);
      ctx.bezierCurveTo(372, 128, 418, 198, 404, 286);
      ctx.bezierCurveTo(392, 358, 330, 386, 266, 374);
      ctx.bezierCurveTo(222, 366, 224, 324, 188, 314);
      ctx.bezierCurveTo(136, 300, 108, 254, 124, 198);
      ctx.bezierCurveTo(142, 142, 194, 128, 256, 128);
    }, 20);
    strokeCrispJewel(() => {
      ctx.beginPath();
      ctx.arc(328, 296, 24, 0, Math.PI * 2);
    }, 16);
    [
      [188, 206],
      [252, 180],
      [322, 198],
      [174, 264],
    ].forEach(([x, y]) => {
      strokeCrispJewel(() => {
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
      }, 14);
    });
    strokeCrispJewel(() => {
      ctx.beginPath();
      ctx.moveTo(216, 398);
      ctx.lineTo(392, 118);
    }, 17);
  } else if (kind === 'sticker') {
    strokeCrispJewel(() => {
      ctx.beginPath();
      ctx.arc(256, 256, 124, Math.PI * 0.44, Math.PI * 2.02);
      ctx.quadraticCurveTo(298, 304, 380, 266);
      ctx.quadraticCurveTo(342, 356, 268, 380);
    }, 20);
    strokeCrispJewel(() => {
      ctx.beginPath();
      ctx.moveTo(272, 378);
      ctx.quadraticCurveTo(286, 304, 378, 270);
    }, 17);
  } else {
    strokeCrispJewel(() => {
      ctx.beginPath();
      ctx.moveTo(176, 118);
      ctx.bezierCurveTo(108, 174, 134, 292, 256, 296);
      ctx.bezierCurveTo(378, 292, 404, 174, 336, 118);
    }, 20);
    [
      [154, 174],
      [158, 224],
      [194, 268],
      [318, 268],
      [354, 224],
      [358, 174],
    ].forEach(([x, y]) => {
      strokeCrispJewel(() => {
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
      }, 12);
    });
    strokeCrispJewel(() => {
      ctx.beginPath();
      ctx.moveTo(256, 302);
      ctx.lineTo(298, 354);
      ctx.lineTo(256, 412);
      ctx.lineTo(214, 354);
      ctx.closePath();
    }, 18);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeEmberSparkTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const rad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  rad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  rad.addColorStop(0.28, 'rgba(56,189,248,0.85)');
  rad.addColorStop(0.65, 'rgba(168,85,247,0.45)');
  rad.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCabochonRibGeometry(topPts, botPts, uSegs = 64, vSegs = 22, maxDepth = 0.14, profile = 'dome') {
  const topCurve = new THREE.SplineCurve(topPts.map((p) => new THREE.Vector2(p[0], p[1])));
  const botCurve = new THREE.SplineCurve(botPts.map((p) => new THREE.Vector2(p[0], p[1])));

  const rows = uSegs + 1;
  const cols = vSegs + 1;
  const halfVerts = rows * cols;
  const totalVerts = halfVerts * 2;

  const positions = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  for (let i = 0; i < rows; i++) {
    const u = i / uSegs;
    const T = topCurve.getPoint(u);
    const B = botCurve.getPoint(u);
    const width = Math.hypot(T.x - B.x, T.y - B.y);
    const taper = Math.sin(Math.PI * THREE.MathUtils.clamp(u * 0.94 + 0.03, 0.02, 0.98));
    const localDepth = maxDepth * Math.pow(taper, 0.35) * THREE.MathUtils.clamp(width / 0.16, 0.25, 1.25);

    for (let j = 0; j < cols; j++) {
      const s = j / vSegs;
      const v = s * 2 - 1;
      const x = THREE.MathUtils.lerp(B.x, T.x, s);
      const y = THREE.MathUtils.lerp(B.y, T.y, s);

      const zFront =
        profile === 'ridge'
          ? localDepth * Math.pow(Math.max(0, 1 - Math.abs(v)), 0.62)
          : localDepth * Math.sqrt(Math.max(0, 1 - v * v));
      const zBack = -0.022 * Math.pow(Math.max(0, 1 - v * v), 0.5);

      const fIdx = i * cols + j;
      positions[fIdx * 3] = x;
      positions[fIdx * 3 + 1] = y;
      positions[fIdx * 3 + 2] = zFront;
      uvs[fIdx * 2] = u;
      uvs[fIdx * 2 + 1] = 1 - s;

      const bIdx = halfVerts + fIdx;
      positions[bIdx * 3] = x;
      positions[bIdx * 3 + 1] = y;
      positions[bIdx * 3 + 2] = zBack;
      uvs[bIdx * 2] = u;
      uvs[bIdx * 2 + 1] = 1 - s;
    }
  }

  const indices = [];
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, c, a, c, d);

      const ba = halfVerts + a;
      const bb = halfVerts + b;
      const bc = halfVerts + c;
      const bd = halfVerts + d;
      indices.push(ba, bc, bb, ba, bd, bc);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  if (geo.index && geo.attributes.position && geo.attributes.normal && geo.attributes.uv) {
    geo.computeTangents();
  }
  return geo;
}

/**
 * Chaikin-smoothed traced polygon + true 3D crystal relief + optional dove neck-fold crease & crown swell
 * + clean zero-Z-fighting gunmetal-platinum cloisonne under-bezel rim plate
 */
function buildSculptedPieceWithRim(
  pts,
  {
    depth = 0.05,
    bevelThickness = 0.032,
    bevelSize = 0.011,
    bevelSegments = 10,
    domeScale = 0.095,
    sampleCount = 128,
    rimExpand = 0.017,
    smoothPasses = 2,
    isDove = false,
  } = {}
) {
  const smoothed = chaikinSmoothClosed(pts, smoothPasses);
  const vecs = smoothed.map((p) => new THREE.Vector2(p[0], p[1]));
  const spline = new THREE.SplineCurve([...vecs, vecs[0]]);
  const uniformPts = spline.getPoints(sampleCount).slice(0, sampleCount);

  const shape = new THREE.Shape(uniformPts);
  const rawGeo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelOffset: 0,
    bevelSegments,
    curveSegments: 24,
  });

  const pos = rawGeo.attributes.position;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const spanX = Math.max(0.001, maxX - minX);
  const spanY = Math.max(0.001, maxY - minY);

  const outline = shape.getPoints(sampleCount);
  const uv = rawGeo.attributes.uv;

  let creasePts = null;
  if (isDove) {
    const creaseCurve = new THREE.SplineCurve([
      new THREE.Vector2(-0.92, 0.72),
      new THREE.Vector2(-0.75, 0.36),
      new THREE.Vector2(-0.74, 0.02),
      new THREE.Vector2(-0.76, -0.32),
      new THREE.Vector2(-0.56, -0.56),
    ]);
    creasePts = creaseCurve.getPoints(24);
  }

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    uv.setXY(i, (x - minX) / spanX, 1 - (y - minY) / spanY);

    if (z > depth * 0.5) {
      let minD2 = Infinity;
      for (let k = 0; k < outline.length; k++) {
        const dx = x - outline[k].x;
        const dy = y - outline[k].y;
        const d2 = dx * dx + dy * dy;
        if (d2 < minD2) minD2 = d2;
      }
      const dist = Math.sqrt(minD2);
      let dome = Math.min(domeScale, Math.pow(dist * 2.4, 0.72) * domeScale);

      if (isDove) {
        // Chiseled crown swell on forehead/cheek for razor-sharp black crystal specular reflections
        const headDist = Math.hypot(x + 0.96, y - 0.62);
        dome += Math.max(0, 1 - headDist / 0.42) * 0.052;

        // Graceful sunken neck-fold groove sweeping along the dove breast
        for (let k = 0; k < creasePts.length; k++) {
          const cd = Math.hypot(x - creasePts[k].x, y - creasePts[k].y);
          if (cd < 0.092) {
            dome -= (1 - cd / 0.092) * 0.068;
          }
        }
      }

      pos.setZ(i, z + dome);
    }
  }

  pos.needsUpdate = true;
  uv.needsUpdate = true;
  rawGeo.computeVertexNormals();
  const geo = rawGeo.index ? rawGeo : mergeVertices(rawGeo, 1e-4);
  if (geo !== rawGeo) rawGeo.dispose();
  if (geo.index && geo.attributes.position && geo.attributes.normal && geo.attributes.uv) {
    geo.computeTangents();
  }

  // Offset outer metallic backing silhouette (clean, zero Z-fighting edge!)
  const rimPts = offsetVectorLoop(uniformPts, rimExpand);
  const rimShape = new THREE.Shape(rimPts);
  const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
    depth: depth * 0.85,
    bevelEnabled: true,
    bevelThickness: bevelThickness * 0.8,
    bevelSize: bevelSize * 0.75,
    bevelOffset: 0,
    bevelSegments: 8,
    curveSegments: 24,
  });

  return { geo, rimGeo };
}

export function createShumailCrest(renderer) {
  const maxAniso = renderer?.capabilities?.getMaxAnisotropy?.() || 8;
  const disposables = [];
  const track = (item) => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  const layers = [];

  const sparkTex = track(makeEmberSparkTexture());
  const discTex = track(makeMetallicSatinWhiteDiscTexture(maxAniso));
  const ringTex = track(makeIridescentRingTexture(maxAniso));

  // Crystallic tangent-space normal maps (linear NoColorSpace)
  const obsidianCrystalNrm = track(
    makeCrystalNormalMap({ cols: 14, rows: 10, seed: 2027, tiltStrength: 0.56, ridgeLines: false, maxAnisotropy: maxAniso })
  );
  const jewelCrystalNrm = track(
    makeCrystalNormalMap({ cols: 18, rows: 13, seed: 3037, tiltStrength: 0.44, ridgeLines: true, maxAnisotropy: maxAniso })
  );

  // 1. Luminous Metallic Satin White Pearl Disc (PRESERVED COLOR SCHEME)
  const discMat = track(
    new THREE.MeshPhysicalMaterial({
      map: discTex,
      color: 0xffffff,
      emissiveMap: discTex,
      emissive: 0xf8fafc,
      emissiveIntensity: 0.34,
      roughness: 0.32,
      metalness: 0.16,
      sheen: 0.9,
      sheenRoughness: 0.25,
      sheenColor: new THREE.Color(0xffffff),
      clearcoat: 0.25,
      clearcoatRoughness: 0.24,
      envMapIntensity: 0.72,
    })
  );

  const obsidianVoidMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x05060a,
      roughness: 0.32,
      metalness: 0.25,
      envMapIntensity: 0.5,
    })
  );

  // Vivid Saturated Liquid Holographic Chrome Ring
  const prismRingMat = track(
    new THREE.MeshPhysicalMaterial({
      map: ringTex,
      emissiveMap: ringTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.26,
      metalness: 0.68,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      iridescence: 0.85,
      iridescenceIOR: 1.4,
      envMapIntensity: 1.45,
    })
  );

  // Crisp Titanium-Graphite Chrome Under-Bezel Rim (sharp silver-gunmetal contour framing obsidian against satin white)
  const platinumChromeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x64748b,
      emissive: 0x1e293b,
      emissiveIntensity: 0.16,
      metalness: 0.92,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      iridescence: 0.45,
      envMapIntensity: 1.75,
    })
  );

  // Crisp Cut-Crystal Black Obsidian Mirror Chrome (high-definition crystal facet visibility while staying true black obsidian)
  const obsidianChromeTex = track(
    makeRichJewelTexture(
      [
        [0.0, '#1e293b'],
        [0.28, '#080b12'],
        [0.62, '#293548'],
        [1.0, '#090c14'],
      ],
      32,
      maxAniso,
      true,
      1337
    )
  );
  const obsidianChromeMat = track(
    new THREE.MeshPhysicalMaterial({
      map: obsidianChromeTex,
      color: 0xffffff,
      emissiveMap: obsidianChromeTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.24,
      normalMap: obsidianCrystalNrm,
      normalScale: new THREE.Vector2(1.42, 1.42),
      metalness: 0.72,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      iridescence: 0.42,
      iridescenceIOR: 1.38,
      envMapIntensity: 1.75,
    })
  );

  // Upper Wing Spine: Crisp Cut-Crystal Black Obsidian seamlessly electrifying into Deep Cobalt -> Electric Cyan tip
  const wingPrismTex = track(
    makeRichJewelTexture(
      [
        [0.0, '#1e293b'],
        [0.24, '#080b12'],
        [0.48, '#172033'],
        [0.68, '#1d4ed8'],
        [0.85, '#0284c7'],
        [1.0, '#00e5ff'],
      ],
      -12,
      maxAniso,
      false,
      1777
    )
  );
  const wingPrismMat = track(
    new THREE.MeshPhysicalMaterial({
      map: wingPrismTex,
      emissiveMap: wingPrismTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.24,
      normalMap: obsidianCrystalNrm,
      normalScale: new THREE.Vector2(1.25, 1.25),
      metalness: 0.44,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      iridescence: 0.58,
      iridescenceIOR: 1.4,
      envMapIntensity: 1.55,
    })
  );

  // High-Chroma Faceted Dichroic Crystal Plumes (PRESERVED COLOR PALETTE + CRYSTAL FACET NORMAL RELIEF)
  const makeJewelPlumeMat = (stops, angleDeg = -8, seed = 2111) => {
    const tex = track(makeRichJewelTexture(stops, angleDeg, maxAniso, false, seed));
    return track(
      new THREE.MeshPhysicalMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: 0xffffff,
        emissiveIntensity: 0.24,
        normalMap: jewelCrystalNrm,
        normalScale: new THREE.Vector2(0.95, 0.95),
        metalness: 0.2,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        iridescence: 0.52,
        iridescenceIOR: 1.38,
        envMapIntensity: 1.15,
      })
    );
  };

  const plumeMats = {
    f_orange: makeJewelPlumeMat(
      [
        [0.0, '#a21caf'],
        [0.36, '#e600c8'],
        [0.72, '#6d28d9'],
        [1.0, '#1d4ed8'],
      ],
      -8,
      2101
    ),
    f_blue: makeJewelPlumeMat(
      [
        [0.0, '#1e3a8a'],
        [0.38, '#2563eb'],
        [0.74, '#0ea5e9'],
        [1.0, '#00e5ff'],
      ],
      -12,
      2203
    ),
    f_violet1: makeJewelPlumeMat(
      [
        [0.0, '#db2777'],
        [0.5, '#c026d3'],
        [1.0, '#4f46e5'],
      ],
      -6,
      2309
    ),
    f_pink: makeJewelPlumeMat(
      [
        [0.0, '#d900ff'],
        [0.32, '#9333ea'],
        [0.68, '#2563eb'],
        [1.0, '#00e5ff'],
      ],
      -10,
      2411
    ),
    f_violet2: makeJewelPlumeMat(
      [
        [0.0, '#be185d'],
        [0.48, '#e600c8'],
        [1.0, '#f43f5e'],
      ],
      -6,
      2521
    ),
    f_yellow: makeJewelPlumeMat(
      [
        [0.0, '#e11d48'],
        [0.38, '#f97316'],
        [0.74, '#f59e0b'],
        [1.0, '#fbbf24'],
      ],
      -8,
      2633
    ),
    f_green: makeJewelPlumeMat(
      [
        [0.0, '#ec4899'],
        [0.45, '#fb7185'],
        [0.8, '#f59e0b'],
        [1.0, '#facc15'],
      ],
      -6,
      2741
    ),
    f_bottom: makeJewelPlumeMat(
      [
        [0.0, '#040509'],
        [0.4, '#0c0f18'],
        [0.7, '#c26d52'],
        [1.0, '#f0b882'],
      ],
      6,
      2851
    ),
  };

  // 1. Metallic Satin White Pearl Medallion Disc
  const discGeo = track(new THREE.CircleGeometry(1.815, 128));
  const discFront = new THREE.Mesh(discGeo, discMat);
  discFront.position.z = -0.055;
  const discBack = new THREE.Mesh(discGeo, obsidianVoidMat);
  discBack.rotation.y = Math.PI;
  discBack.position.z = -0.072;
  const backRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.862, 0.072, 24, 192)), obsidianVoidMat);
  backRing.position.z = -0.068;

  const discGroup = new THREE.Group();
  discGroup.add(discFront, discBack, backRing);
  root.add(discGroup);
  layers.push({ obj: discGroup, basePos: discGroup.position.clone(), explodeZ: -0.58, explodeScale: 1 });

  // 2. Triple-Layer Concentric Holographic Bezel Frame (outer prism ring + obsidian channel + inner prism wire)
  const ringGroup = new THREE.Group();
  const outerRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.86, 0.032, 48, 256)), prismRingMat);
  const darkChannel = new THREE.Mesh(track(new THREE.TorusGeometry(1.815, 0.015, 20, 256)), obsidianVoidMat);
  darkChannel.position.z = 0.004;
  const innerWire = new THREE.Mesh(track(new THREE.TorusGeometry(1.778, 0.013, 32, 256)), prismRingMat);
  innerWire.position.z = 0.016;
  ringGroup.add(outerRing, darkChannel, innerWire);
  root.add(ringGroup);
  layers.push({ obj: ringGroup, basePos: ringGroup.position.clone(), explodeZ: 0.14, explodeScale: 1.03 });

  // 3. Sculpted Obsidian Cut-Crystal Dove Head & Chest (with neck-fold groove + crown swell + platinum under-rim)
  const birdGroup = new THREE.Group();
  const { geo: birdGeo, rimGeo: birdRimGeo } = buildSculptedPieceWithRim(TRACED.bird, {
    depth: 0.055,
    bevelThickness: 0.034,
    bevelSize: 0.012,
    bevelSegments: 12,
    domeScale: 0.132,
    sampleCount: 156,
    rimExpand: 0.018,
    smoothPasses: 2,
    isDove: true,
  });
  track(birdGeo);
  track(birdRimGeo);

  const birdRimMesh = new THREE.Mesh(birdRimGeo, platinumChromeMat);
  birdRimMesh.position.z = -0.008;
  const birdMesh = new THREE.Mesh(birdGeo, obsidianChromeMat);
  birdMesh.position.z = 0.012;
  birdGroup.add(birdRimMesh, birdMesh);

  // Metallic Satin White Pearl Eye dynamically seated cleanly on top of the sculpted cheek relief
  const satinEyeMat = track(
    new THREE.MeshPhysicalMaterial({
      map: discTex,
      color: 0xffffff,
      emissiveMap: discTex,
      emissive: 0xf8fafc,
      emissiveIntensity: 0.48,
      roughness: 0.16,
      metalness: 0.22,
      sheen: 0.95,
      sheenRoughness: 0.2,
      sheenColor: new THREE.Color(0xffffff),
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.25,
    })
  );
  {
    const ex = -1.045;
    const ey = 0.612;
    const bPos = birdGeo.attributes.position;
    let zTop = 0.18;
    for (let n = 0; n < bPos.count; n++) {
      if (Math.hypot(bPos.getX(n) - ex, bPos.getY(n) - ey) < 0.07) {
        zTop = Math.max(zTop, bPos.getZ(n));
      }
    }
    const eyeCollar = new THREE.Mesh(track(new THREE.TorusGeometry(0.054, 0.009, 14, 36)), platinumChromeMat);
    eyeCollar.position.set(ex, ey, 0.012 + zTop + 0.004);

    const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.052, 28, 28)), satinEyeMat);
    eye.scale.set(1.0, 0.92, 0.42);
    eye.position.set(ex, ey, 0.012 + zTop + 0.006);

    birdGroup.add(eyeCollar, eye);
  }

  root.add(birdGroup);
  layers.push({ obj: birdGroup, basePos: birdGroup.position.clone(), explodeZ: 0.48, explodeScale: 1 });

  // 4. Sweeping Obsidian-to-Cyan Cut-Crystal Upper Wing Arch
  const wingGroup = new THREE.Group();
  const { geo: wingGeo, rimGeo: wingRimGeo } = buildSculptedPieceWithRim(TRACED.wing, {
    depth: 0.054,
    bevelThickness: 0.034,
    bevelSize: 0.011,
    bevelSegments: 12,
    domeScale: 0.108,
    sampleCount: 168,
    rimExpand: 0.016,
    smoothPasses: 2,
  });
  track(wingGeo);
  track(wingRimGeo);
  const wingRimMesh = new THREE.Mesh(wingRimGeo, platinumChromeMat);
  wingRimMesh.position.z = -0.012;
  const wingMesh = new THREE.Mesh(wingGeo, wingPrismMat);
  wingMesh.position.z = 0.006;
  wingGroup.add(wingRimMesh, wingMesh);
  wingGroup.position.z = 0.044;
  root.add(wingGroup);
  layers.push({ obj: wingGroup, basePos: wingGroup.position.clone(), explodeZ: 0.86, explodeScale: 1 });

  // 5. High-Chroma Faceted Dichroic Crystal Plumes with Clean Gunmetal-Platinum Cloisonne Borders
  [
    ['f_blue', 0.04, 0.76],
    ['f_orange', 0.034, 0.7],
    ['f_violet1', 0.03, 0.6],
    ['f_pink', 0.036, 0.66],
    ['f_violet2', 0.033, 0.62],
    ['f_yellow', 0.031, 0.64],
    ['f_green', 0.032, 0.62],
    ['f_bottom', 0.026, 0.46],
  ].forEach(([key, z, ez]) => {
    const { geo, rimGeo } = buildSculptedPieceWithRim(TRACED[key], {
      depth: 0.044,
      bevelThickness: 0.03,
      bevelSize: 0.009,
      bevelSegments: 10,
      domeScale: 0.092,
      sampleCount: 104,
      rimExpand: 0.014,
      smoothPasses: 2,
    });
    track(geo);
    track(rimGeo);

    const g = new THREE.Group();
    const rimMesh = new THREE.Mesh(rimGeo, platinumChromeMat);
    rimMesh.position.z = -0.01;
    const faceMesh = new THREE.Mesh(geo, plumeMats[key]);
    faceMesh.position.z = 0.005;
    g.add(rimMesh, faceMesh);
    g.position.z = z;
    root.add(g);
    layers.push({ obj: g, basePos: g.position.clone(), explodeZ: ez, explodeScale: 1 });
  });

  // 6. Hyper-Detailed Multi-Layered Sculpted Crystallic Flame + Volumetrics (Obsidian + Violet + Cobalt + Electric Cyan)
  const flameGroup = new THREE.Group();

  // Outer sculpted obsidian-chrome crystal teardrop shell
  const outerFlameTop = [
    [1.28, 1.24],
    [1.06, 1.56],
    [1.15, 1.88],
    [1.36, 2.22],
  ];
  const outerFlameBot = [
    [1.28, 1.24],
    [1.58, 1.48],
    [1.60, 1.80],
    [1.36, 2.22],
  ];
  const bladeGeo = track(buildCabochonRibGeometry(outerFlameTop, outerFlameBot, 64, 22, 0.14, 'dome'));
  flameGroup.add(new THREE.Mesh(bladeGeo, obsidianChromeMat));

  // Fine platinum-chrome rim wire tracing the outer flame silhouette
  const flameSplineTop = new THREE.SplineCurve(outerFlameTop.map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(42);
  const flameSplineBot = new THREE.SplineCurve(outerFlameBot.map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(42);
  const flameRimPts = [
    ...flameSplineTop.map((p) => new THREE.Vector3(p.x, p.y, 0.008)),
    ...flameSplineBot.reverse().slice(1).map((p) => new THREE.Vector3(p.x, p.y, 0.008)),
  ];
  const flameRimGeo = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(flameRimPts, true), 84, 0.012, 12, true));
  flameGroup.add(new THREE.Mesh(flameRimGeo, platinumChromeMat));

  // Soft royal-violet to cyan halo behind the flame (restrained opacity so disc stays bright & obsidian stays crisp)
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 128;
  haloCanvas.height = 128;
  {
    const hc = haloCanvas.getContext('2d');
    const hg = hc.createRadialGradient(64, 64, 0, 64, 64, 64);
    hg.addColorStop(0.0, 'rgba(139, 92, 246, 0.65)');
    hg.addColorStop(0.38, 'rgba(0, 229, 255, 0.28)');
    hg.addColorStop(1.0, 'rgba(37, 99, 235, 0)');
    hc.fillStyle = hg;
    hc.fillRect(0, 0, 128, 128);
  }
  const haloTex = track(new THREE.CanvasTexture(haloCanvas));
  haloTex.colorSpace = THREE.SRGBColorSpace;
  const haloMat = track(
    new THREE.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const halo = new THREE.Mesh(track(new THREE.PlaneGeometry(1.9, 2.5)), haloMat);
  halo.position.set(1.36, 1.72, -0.03);
  flameGroup.add(halo);

  // Middle faceted sapphire-violet crystal flame cabochon layer between outer obsidian shell and bright inner core
  const midFlameTex = track(
    makeRichJewelTexture(
      [
        [0.0, '#1e3a8a'],
        [0.35, '#4f46e5'],
        [0.72, '#7c3aed'],
        [1.0, '#0284c7'],
      ],
      35,
      maxAniso,
      false,
      3407
    )
  );
  const midFlameMat = track(
    new THREE.MeshPhysicalMaterial({
      map: midFlameTex,
      emissiveMap: midFlameTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.28,
      normalMap: jewelCrystalNrm,
      normalScale: new THREE.Vector2(0.95, 0.95),
      metalness: 0.32,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      iridescence: 0.65,
    })
  );
  const midFlameGeo = track(
    buildCabochonRibGeometry(
      [
        [1.29, 1.30],
        [1.13, 1.55],
        [1.20, 1.80],
        [1.36, 2.08],
      ],
      [
        [1.29, 1.30],
        [1.50, 1.50],
        [1.52, 1.78],
        [1.36, 2.08],
      ],
      48,
      18,
      0.11,
      'dome'
    )
  );
  const midFlame = new THREE.Mesh(midFlameGeo, midFlameMat);
  midFlame.position.z = 0.048;
  flameGroup.add(midFlame);

  // Vivid Faceted Violet -> Cobalt -> Electric Cyan inner jewel flame heart
  const innerCoreTex = track(
    makeRichJewelTexture(
      [
        [0.0, '#7c3aed'],
        [0.35, '#a855f7'],
        [0.68, '#2563eb'],
        [1.0, '#00e5ff'],
      ],
      55,
      maxAniso,
      false,
      3517
    )
  );
  const innerCoreMat = track(
    new THREE.MeshPhysicalMaterial({
      map: innerCoreTex,
      emissiveMap: innerCoreTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.44,
      normalMap: jewelCrystalNrm,
      normalScale: new THREE.Vector2(1.0, 1.0),
      metalness: 0.25,
      roughness: 0.11,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 0.78,
    })
  );
  const innerCoreGeo = track(
    buildCabochonRibGeometry(
      [
        [1.31, 1.36],
        [1.20, 1.58],
        [1.25, 1.78],
        [1.36, 1.98],
      ],
      [
        [1.31, 1.36],
        [1.47, 1.53],
        [1.48, 1.74],
        [1.36, 1.98],
      ],
      44,
      16,
      0.088,
      'dome'
    )
  );
  innerCoreGeo.translate(-1.31, -1.36, 0);
  const innerCoreMesh = new THREE.Mesh(innerCoreGeo, innerCoreMat);
  innerCoreMesh.position.set(1.31, 1.36, 0.095);
  flameGroup.add(innerCoreMesh);

  // Fine holographic-prism chrome wire tracing the inner heart flame perimeter
  {
    const cTop = new THREE.SplineCurve(
      [
        [1.31, 1.36],
        [1.20, 1.58],
        [1.25, 1.78],
        [1.36, 1.98],
      ].map((p) => new THREE.Vector2(p[0], p[1]))
    ).getPoints(28);
    const cBot = new THREE.SplineCurve(
      [
        [1.31, 1.36],
        [1.47, 1.53],
        [1.48, 1.74],
        [1.36, 1.98],
      ].map((p) => new THREE.Vector2(p[0], p[1]))
    ).getPoints(28);
    const coreRimPts = [
      ...cTop.map((p) => new THREE.Vector3(p.x, p.y, 0.104)),
      ...cBot.reverse().slice(1).map((p) => new THREE.Vector3(p.x, p.y, 0.104)),
    ];
    const coreRim = new THREE.Mesh(
      track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coreRimPts, true), 56, 0.007, 10, true)),
      prismRingMat
    );
    flameGroup.add(coreRim);
  }

  // Twin curled faceted crystal side fire lick tongues flanking the main flame (Royal Magenta-Violet & Electric Cyan)
  const sideFlameTex = track(
    makeRichJewelTexture(
      [
        [0.0, '#6d28d9'],
        [0.45, '#e600c8'],
        [0.8, '#2563eb'],
        [1.0, '#00e5ff'],
      ],
      28,
      maxAniso,
      false,
      3613
    )
  );
  const sideFlameMat = track(
    new THREE.MeshPhysicalMaterial({
      map: sideFlameTex,
      emissiveMap: sideFlameTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.34,
      normalMap: jewelCrystalNrm,
      normalScale: new THREE.Vector2(0.95, 0.95),
      metalness: 0.35,
      roughness: 0.14,
      clearcoat: 0.95,
      iridescence: 0.7,
    })
  );
  const leftTongueGeo = track(
    buildCabochonRibGeometry(
      [
        [1.24, 1.30],
        [1.06, 1.48],
        [1.02, 1.66],
        [1.09, 1.84],
      ],
      [
        [1.24, 1.30],
        [1.18, 1.46],
        [1.14, 1.64],
        [1.09, 1.84],
      ],
      28,
      12,
      0.068,
      'ridge'
    )
  );
  leftTongueGeo.translate(-1.24, -1.30, 0);
  const leftTongue = new THREE.Mesh(leftTongueGeo, sideFlameMat);
  leftTongue.position.set(1.24, 1.30, 0.032);
  flameGroup.add(leftTongue);

  const rightTongueGeo = track(
    buildCabochonRibGeometry(
      [
        [1.38, 1.28],
        [1.50, 1.42],
        [1.58, 1.60],
        [1.62, 1.80],
      ],
      [
        [1.38, 1.28],
        [1.60, 1.40],
        [1.67, 1.58],
        [1.62, 1.80],
      ],
      28,
      12,
      0.068,
      'ridge'
    )
  );
  rightTongueGeo.translate(-1.38, -1.28, 0);
  const rightTongue = new THREE.Mesh(rightTongueGeo, sideFlameMat);
  rightTongue.position.set(1.38, 1.28, 0.032);
  flameGroup.add(rightTongue);

  // Dual restrained GLSL volumetric violet-cobalt-cyan fire aura planes for depth without washing out obsidian
  const fireShaderMat = track(createPrismFireShaderMaterial());
  const fireAuraMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.92, 1.3)), fireShaderMat);
  fireAuraMesh.position.set(1.36, 1.78, 0.165);
  flameGroup.add(fireAuraMesh);

  const fireShaderMat2 = track(createPrismFireShaderMaterial());
  const fireAura2 = new THREE.Mesh(track(new THREE.PlaneGeometry(1.18, 1.7)), fireShaderMat2);
  fireAura2.position.set(1.36, 1.8, 0.118);
  flameGroup.add(fireAura2);

  // Small detached faceted crystal wisps that rise smoothly off the flame tip and fade out
  const wisps = [];
  [
    { x: 1.30, y: 2.12, phase: 0.0, s: 1.0, col: 0x00e5ff },
    { x: 1.43, y: 2.06, phase: 0.37, s: 0.8, col: 0xa855f7 },
    { x: 1.36, y: 2.2, phase: 0.68, s: 0.65, col: 0x38bdf8 },
  ].forEach((w) => {
    const wGeo = track(
      buildCabochonRibGeometry(
        [
          [0, 0],
          [-0.048, 0.1],
          [-0.032, 0.2],
          [0, 0.28],
        ],
        [
          [0, 0],
          [0.056, 0.1],
          [0.048, 0.2],
          [0, 0.28],
        ],
        20,
        8,
        0.04,
        'dome'
      )
    );
    const wMat = track(
      new THREE.MeshBasicMaterial({
        color: w.col,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const wMesh = new THREE.Mesh(wGeo, wMat);
    wMesh.position.set(w.x, w.y, 0.12);
    flameGroup.add(wMesh);
    wisps.push({ mesh: wMesh, mat: wMat, x: w.x, y: w.y, phase: w.phase, s: w.s });
  });

  flameGroup.position.z = 0.06;
  root.add(flameGroup);
  layers.push({ obj: flameGroup, basePos: flameGroup.position.clone(), explodeZ: 0.98, explodeY: 0.14 });

  const flameLight = new THREE.PointLight(0x8b5cf6, 1.75, 6.8, 1.6);
  flameLight.position.set(1.36, 1.68, 1.05);
  root.add(flameLight);

  // 7. Four High-Chroma Faceted-Finish Craft Emblems & Prism Chrome Dividers Along Lower Arc
  const craftSpecs = [
    { kind: 'candle', activeColor: 0xf43f8e, baseX: -0.78, baseY: -1.24, orbitAngle: -2.42 },
    { kind: 'palette', activeColor: 0x00e5ff, baseX: -0.26, baseY: -1.24, orbitAngle: -1.92 },
    { kind: 'sticker', activeColor: 0xf59e0b, baseX: 0.26, baseY: -1.24, orbitAngle: -1.22 },
    { kind: 'jewelry', activeColor: 0xa855f7, baseX: 0.78, baseY: -1.24, orbitAngle: -0.72 },
  ];

  const charms = [];
  craftSpecs.forEach((spec) => {
    const iconTex = track(makeCraftIconTexture(spec.kind, maxAniso));
    const accentMat = track(
      new THREE.MeshPhysicalMaterial({
        map: iconTex,
        color: 0xffffff,
        emissiveMap: iconTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.45,
        metalness: 0.35,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        alphaTest: 0.05,
        side: THREE.DoubleSide,
        envMapIntensity: 1.35,
      })
    );
    const charmGroup = new THREE.Group();
    charmGroup.add(new THREE.Mesh(track(new THREE.PlaneGeometry(0.42, 0.42)), accentMat));
    charmGroup.position.set(spec.baseX, spec.baseY, 0.06);
    root.add(charmGroup);
    charms.push({
      kind: spec.kind,
      activeColor: spec.activeColor,
      group: charmGroup,
      accentMat,
      baseX: spec.baseX,
      baseY: spec.baseY,
      baseAngle: Math.atan2(spec.baseY, spec.baseX),
      orbitAngle: spec.orbitAngle,
      baseRadius: Math.hypot(spec.baseX, spec.baseY),
    });
  });

  // 3 Vertical Prism-Chrome Divider Bars
  [-0.52, 0, 0.52].forEach((dx) => {
    const bar = new THREE.Mesh(track(new THREE.BoxGeometry(0.015, 0.34, 0.018)), prismRingMat);
    bar.position.set(dx, -1.24, 0.062);
    discGroup.add(bar);
  });

  // 8. 44 Delicate Iridescent Crystal Sparks Rising From Flame Tip
  const particleCount = 44;
  const pPos = new Float32Array(particleCount * 3);
  const pCol = new Float32Array(particleCount * 3);
  const pSpeed = new Float32Array(particleCount);
  const emberPalette = [
    new THREE.Color(0x00e5ff),
    new THREE.Color(0xa855f7),
    new THREE.Color(0xf43f8e),
    new THREE.Color(0x38bdf8),
  ];

  const resetFireSpark = (i, randomOffset = false) => {
    const t = randomOffset ? Math.random() : 0;
    pPos[i * 3] = 1.35 + (Math.random() - 0.5) * 0.16;
    pPos[i * 3 + 1] = 1.88 + t * 0.58;
    pPos[i * 3 + 2] = 0.16 + (Math.random() - 0.5) * 0.14;
    const c = emberPalette[i % emberPalette.length];
    pCol[i * 3] = c.r;
    pCol[i * 3 + 1] = c.g;
    pCol[i * 3 + 2] = c.b;
    pSpeed[i] = 0.22 + Math.random() * 0.26;
  };
  for (let i = 0; i < particleCount; i++) resetFireSpark(i, true);

  const pGeo = track(new THREE.BufferGeometry());
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));

  const pMat = track(
    new THREE.PointsMaterial({
      size: 0.048,
      map: sparkTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    })
  );
  root.add(new THREE.Points(pGeo, pMat));

  const _whiteColor = new THREE.Color(0xffffff);
  const _activeColor = new THREE.Color();

  function update(elapsed, explodeAmount, activeCraftIndex = -1, magicIntensity = 0) {
    for (const layer of layers) {
      layer.obj.position.z = layer.basePos.z + (layer.explodeZ || 0) * explodeAmount;
      if (layer.explodeY) {
        layer.obj.position.y = layer.basePos.y + layer.explodeY * explodeAmount;
      }
      if (layer.explodeScale && layer.explodeScale !== 1) {
        const s = 1 + (layer.explodeScale - 1) * explodeAmount;
        layer.obj.scale.setScalar(s);
      }
    }

    charms.forEach((c, idx) => {
      const orbitX = Math.cos(c.orbitAngle) * 2.38;
      const orbitY = Math.sin(c.orbitAngle) * 2.38 + Math.sin(elapsed * 1.4 + idx * 1.3) * 0.06;
      c.group.position.x = THREE.MathUtils.lerp(c.baseX, orbitX, explodeAmount);
      c.group.position.y = THREE.MathUtils.lerp(c.baseY, orbitY, explodeAmount);
      c.group.position.z = 0.06 + explodeAmount * (0.48 + (idx % 2) * 0.18);
      c.group.rotation.y = explodeAmount * Math.sin(elapsed * 0.9 + idx) * 0.55;
      const isFocused = activeCraftIndex === idx;
      const targetScale = isFocused ? 1.38 : THREE.MathUtils.lerp(1.0, 1.24, explodeAmount);
      c.group.scale.setScalar(targetScale);

      if (isFocused) {
        _activeColor.setHex(c.activeColor);
        c.accentMat.color.copy(_activeColor);
        c.accentMat.emissive.copy(_activeColor);
        c.accentMat.emissiveIntensity = 0.95;
      } else {
        c.accentMat.color.copy(_whiteColor);
        c.accentMat.emissive.copy(_whiteColor);
        c.accentMat.emissiveIntensity = 0.45 + explodeAmount * 0.2 + magicIntensity * 0.45;
      }
    });

    const lick = 1 + Math.sin(elapsed * 7.2) * 0.042 + Math.cos(elapsed * 12.6) * 0.022;
    const sway = Math.sin(elapsed * 4.5) * 0.024;
    flameLight.intensity = 1.65 + Math.sin(elapsed * 7.5) * 0.32 + explodeAmount * 0.42 + magicIntensity * 1.35;
    midFlameMat.emissiveIntensity = 0.28 + Math.sin(elapsed * 7.7 + 0.8) * 0.08 + magicIntensity * 0.22;
    innerCoreMat.emissiveIntensity = 0.46 + Math.cos(elapsed * 9.2) * 0.12 + magicIntensity * 0.28;
    sideFlameMat.emissiveIntensity = 0.34 + Math.sin(elapsed * 8.1) * 0.1 + magicIntensity * 0.22;
    prismRingMat.emissiveIntensity = 0.26 + magicIntensity * 0.32;
    pMat.size = 0.048 + magicIntensity * 0.038;
    pMat.opacity = Math.min(1, 0.78 + magicIntensity * 0.22);

    fireShaderMat.uniforms.uTime.value = elapsed;
    fireShaderMat.uniforms.uIntensity.value = 0.92 + Math.sin(elapsed * 6.4) * 0.1 + magicIntensity * 0.55;
    fireShaderMat2.uniforms.uTime.value = elapsed * 1.35 + 3.1;
    fireShaderMat2.uniforms.uIntensity.value = 0.68 + Math.sin(elapsed * 5.1 + 1.2) * 0.1 + magicIntensity * 0.45;
    haloMat.opacity = 0.32 + Math.sin(elapsed * 5.5) * 0.08 + magicIntensity * 0.24;

    midFlame.scale.set(1 + sway * 0.4, 1 + (lick - 1) * 0.7, 1);
    innerCoreMesh.scale.set(1 + sway * 0.5, lick, 1);
    leftTongue.rotation.z = sway * 1.4;
    rightTongue.rotation.z = -sway * 1.4;

    wisps.forEach((w, i) => {
      const t = (elapsed * 0.32 + w.phase) % 1;
      w.mesh.position.set(w.x + Math.sin(elapsed * 3 + i * 2) * 0.032 * t, w.y + t * 0.56, 0.12);
      const s = (1 - t * 0.75) * w.s;
      w.mesh.scale.set(s, s, 1);
      w.mat.opacity = Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.65;
    });

    const fireY = 0.14 * explodeAmount;
    const fireZ = 0.98 * explodeAmount;

    const attr = pGeo.attributes.position;
    const sparkBoost = 1 + magicIntensity * 1.1;
    for (let i = 0; i < particleCount; i++) {
      const y = attr.getY(i) + pSpeed[i] * 0.01 * sparkBoost;
      const x = attr.getX(i) + Math.sin(elapsed * 4.2 + i * 1.7) * 0.0022;
      if (y > 2.52 + fireY) {
        resetFireSpark(i, false);
        attr.setXYZ(i, pPos[i * 3], pPos[i * 3 + 1] + fireY, pPos[i * 3 + 2] + fireZ);
      } else {
        attr.setXY(i, x, y);
      }
    }
    attr.needsUpdate = true;
  }

  function dispose() {
    for (const d of disposables) {
      if (typeof d.dispose === 'function') d.dispose();
    }
  }

  return { root, update, dispose, flameLight, charms };
}

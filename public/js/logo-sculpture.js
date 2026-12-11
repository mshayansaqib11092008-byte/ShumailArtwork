import * as THREE from 'three';

function makeJewelEnamelTexture(stops, maxAnisotropy = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Rich deeply saturated jewel gradient along feather length (no chalky white washout)
  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle curved feather filament striations
  ctx.strokeStyle = 'rgba(255,245,220,0.14)';
  ctx.lineWidth = 1.8;
  for (let y = 70; y < 440; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(320, y - 16, 680, y + 12, 1024, y - 6);
    ctx.stroke();
  }

  // Soft translucent contour shading so feather colors glow brightly without heavy black contrast
  const contour = ctx.createLinearGradient(0, 0, 0, 512);
  contour.addColorStop(0.0, 'rgba(255,255,255,0.34)');
  contour.addColorStop(0.18, 'rgba(255,255,255,0.12)');
  contour.addColorStop(0.62, 'rgba(0,0,0,0.0)');
  contour.addColorStop(0.86, 'rgba(18,6,28,0.18)');
  contour.addColorStop(1.0, 'rgba(12,4,20,0.34)');
  ctx.fillStyle = contour;
  ctx.fillRect(0, 0, 1024, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createVolumetricFireMaterial() {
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
        // Subtle S-curve sway along height
        float sway = sin(y * 5.2 - uTime * 4.4) * 0.045 * y;
        float x = (p.x - 0.5) - sway;

        // Rising turbulent FBM wisps
        vec2 nUv = vec2(x * 4.8, y * 3.6 - uTime * 2.2);
        float turb = fbm(nUv);
        float fineTurb = fbm(vec2(x * 9.5 + 1.7, y * 6.5 - uTime * 3.5));

        // Sculpted teardrop envelope
        float halfW = mix(0.36, 0.02, pow(y, 0.78)) * sin(clamp(y * 1.06, 0.0, 1.0) * 3.14159);
        float dist = abs(x + (turb - 0.5) * 0.16 * (0.35 + y));
        float shape = smoothstep(halfW + 0.12, max(0.0, halfW - 0.05), dist);
        float verticalMask = smoothstep(0.0, 0.16, y) * smoothstep(1.0, 0.22, y);

        float heat = shape * verticalMask * (0.58 + 0.62 * turb + 0.28 * fineTurb);
        heat = clamp(heat * 1.35 * uIntensity, 0.0, 1.4);

        // Thermal blackbody fire palette: ruby ember -> fiery orange -> solar gold -> white-hot heart
        vec3 col = mix(vec3(0.75, 0.10, 0.01), vec3(1.0, 0.38, 0.02), smoothstep(0.05, 0.42, heat));
        col = mix(col, vec3(1.0, 0.78, 0.18), smoothstep(0.38, 0.82, heat));
        col = mix(col, vec3(1.0, 0.98, 0.86), smoothstep(0.78, 1.25, heat));

        float alpha = smoothstep(0.08, 0.55, heat) * 0.92;
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function makeEmberSparkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const rad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  rad.addColorStop(0.0, 'rgba(255,252,230,1.0)');
  rad.addColorStop(0.35, 'rgba(255,190,70,0.8)');
  rad.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a true 3D domed / chiseled closed BufferGeometry lofted between two 2D curves.
 * Ensures every vertex has curved organic normals so gold & enamel catch razor-sharp specular reflections.
 */
function buildCabochonRibGeometry(topPts, botPts, uSegs = 44, vSegs = 16, maxDepth = 0.14, profile = 'dome') {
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
      const s = j / vSegs; // 0 = bottom edge, 1 = top edge
      const v = s * 2 - 1; // -1 .. +1
      const x = THREE.MathUtils.lerp(B.x, T.x, s);
      const y = THREE.MathUtils.lerp(B.y, T.y, s);

      let zFront;
      if (profile === 'ridge') {
        zFront = localDepth * Math.pow(Math.max(0, 1 - Math.abs(v)), 0.62);
      } else {
        zFront = localDepth * Math.sqrt(Math.max(0, 1 - v * v));
      }
      const zBack = -0.025 * Math.pow(Math.max(0, 1 - v * v), 0.5);

      const fIdx = i * cols + j;
      positions[fIdx * 3] = x;
      positions[fIdx * 3 + 1] = y;
      positions[fIdx * 3 + 2] = zFront;
      uvs[fIdx * 2] = u;
      uvs[fIdx * 2 + 1] = 1 - s; // top edge -> UV y = 0 (highlight ridge), bottom -> 1 (dark shadow)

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
      // Front faces (+Z normal when u increases +X and s increases +Y)
      indices.push(a, b, c, a, c, d);

      const ba = halfVerts + a;
      const bb = halfVerts + b;
      const bc = halfVerts + c;
      const bd = halfVerts + d;
      // Back faces (-Z normal)
      indices.push(ba, bc, bb, ba, bd, bc);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts smooth edge-distance 3D relief dome + neck-fold crease into the extruded dove geometry
 */
function sculptDoveRelief(geo, shape, creaseCurve) {
  const outline = shape.getPoints(160);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (z <= 0.04) continue;

    // Distance to nearest silhouette border for pillow/relief curvature
    let minD2 = Infinity;
    for (let k = 0; k < outline.length; k++) {
      const dx = x - outline[k].x;
      const dy = y - outline[k].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < minD2) minD2 = d2;
    }
    const dist = Math.sqrt(minD2);
    let dome = Math.min(0.15, Math.pow(dist * 2.2, 0.72) * 0.11);

    // Chiseled specular crown swell on forehead/cheek & chest
    const headDist = Math.hypot(x + 0.96, y - 0.62);
    dome += Math.max(0, 1 - headDist / 0.42) * 0.055;

    // Graceful sunken neck fold groove matching Picture 2
    for (let t = 0; t <= 1; t += 0.05) {
      const cp = creaseCurve.getPoint(t);
      const cd = Math.hypot(x - cp.x, y - cp.y);
      if (cd < 0.09) {
        dome -= (1 - cd / 0.09) * 0.075;
      }
    }

    pos.setZ(i, z + dome);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

// Delicate fine etched pure 24K gold filigree bottom craft emblems matching Picture 2 (no thick solid circles)
function buildFiligreeCharm(kind, goldMat, accentMat) {
  const g = new THREE.Group();

  if (kind === 'palette') {
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.0055, 8, 28, Math.PI * 1.75), goldMat);
    frame.rotation.z = 0.35;
    const innerSwirl = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.005, 8, 20), goldMat);
    const stylus = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.007, 0.14, 8), goldMat);
    stylus.rotation.z = -0.68;
    stylus.position.set(0.04, 0.035, 0.01);
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), accentMat);
    g.add(frame, innerSwirl, stylus, center);
  } else if (kind === 'candle') {
    const dome = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.0055, 8, 20, Math.PI), goldMat);
    dome.position.y = -0.025;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.011, 0.012), goldMat);
    base.position.y = -0.042;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.055, 12), goldMat);
    pillar.position.y = -0.01;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.042, 10), accentMat);
    flame.position.y = 0.068;
    g.add(dome, base, pillar, flame);
  } else if (kind === 'sticker') {
    const badge = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.0055, 8, 4), goldMat);
    badge.rotation.z = Math.PI / 4;
    const crestArc = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.005, 8, 18, Math.PI), goldMat);
    crestArc.rotation.z = Math.PI;
    crestArc.position.y = 0.02;
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.007, 0.01), accentMat);
    bar1.position.y = -0.012;
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.007, 0.01), accentMat);
    bar2.position.y = -0.032;
    g.add(badge, crestArc, bar1, bar2);
  } else {
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.0055, 8, 8), goldMat);
    outer.rotation.z = Math.PI / 8;
    const leftScroll = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.005, 8, 16, Math.PI), goldMat);
    leftScroll.rotation.z = -0.3;
    leftScroll.position.set(-0.024, -0.006, 0);
    const rightScroll = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.005, 8, 16, Math.PI), goldMat);
    rightScroll.rotation.z = 0.3;
    rightScroll.position.set(0.024, -0.006, 0);
    const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.02, 0), accentMat);
    jewel.position.y = 0.014;
    g.add(outer, leftScroll, rightScroll, jewel);
  }

  return g;
}

export function createShumailCrest(renderer) {
  const maxAniso = renderer?.capabilities?.getMaxAnisotropy?.() || 4;
  const disposables = [];
  const track = (item) => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  const layers = [];

  const sparkTex = track(makeEmberSparkTexture());

  // 5 High-Saturation Cloisonne Enamel Feathers matching Picture 2 exact bright colors
  const plumeSpecs = [
    {
      // Feather 1 (Inner-Upper): Burnt Copper -> Bright Tangerine -> Warm Peach Gold
      stops: [
        [0.0, '#c2410c'],
        [0.36, '#f97316'],
        [0.72, '#fb923c'],
        [1.0, '#fed7aa'],
      ],
    },
    {
      // Feather 2 (Outer-Upper): Electric Aqua Cyan -> Bright Cobalt Blue -> Royal Indigo -> Violet
      stops: [
        [0.0, '#06b6d4'],
        [0.34, '#0ea5e9'],
        [0.68, '#4f46e5'],
        [1.0, '#7c3aed'],
      ],
    },
    {
      // Feather 3 (Inner-Middle): Deep Royal Violet -> Vivid Amethyst -> Bright Magenta
      stops: [
        [0.0, '#581c87'],
        [0.38, '#9333ea'],
        [0.74, '#d946ef'],
        [1.0, '#f472b6'],
      ],
    },
    {
      // Feather 4 (Outer-Middle): Ruby Crimson -> Hot Pink -> Coral Gold -> Luminous Mint Seafoam
      stops: [
        [0.0, '#be123c'],
        [0.32, '#f43f5e'],
        [0.64, '#fb923c'],
        [0.84, '#fde047'],
        [1.0, '#34d399'],
      ],
    },
    {
      // Feather 5 (Bottom Crescent): Deep Ruby Rose -> Glowing Coral Pink -> Warm Champagne Pearl
      stops: [
        [0.0, '#9f1239'],
        [0.34, '#e11d48'],
        [0.7, '#fb7185'],
        [1.0, '#fde68a'],
      ],
    },
  ];

  const plumeMats = plumeSpecs.map((spec) => {
    const tex = track(makeJewelEnamelTexture(spec.stops, maxAniso));
    return track(
      new THREE.MeshPhysicalMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: 0xffffff,
        emissiveIntensity: 0.44,
        roughness: 0.16,
        metalness: 0.04,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.2,
      })
    );
  });

  // Bright warm 24K liquid champagne gold (soft glowing shadows, no harsh black patches)
  const doveGoldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfad97f,
      emissive: 0x734a0c,
      emissiveIntensity: 0.28,
      metalness: 0.86,
      roughness: 0.2,
      clearcoat: 0.65,
      clearcoatRoughness: 0.1,
      envMapIntensity: 2.35,
    })
  );

  // High-polish radiant bright gold for wing spine, concentric bezel rims, and filigree
  const brightGoldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffeaa8,
      emissive: 0x7a4f0e,
      emissiveIntensity: 0.28,
      metalness: 0.88,
      roughness: 0.16,
      clearcoat: 0.78,
      clearcoatRoughness: 0.08,
      envMapIntensity: 2.5,
    })
  );

  // Absolute zero-reflection pitch-black velvet void inside emblem (prevents gray outer rim glow)
  const voidBlackMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x020203,
    })
  );

  const obsidianEyeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x020204,
      roughness: 0.04,
      metalness: 0.0,
      clearcoat: 1.0,
      envMapIntensity: 2.2,
    })
  );

  const flameMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffe48f,
      emissive: 0xf97316,
      emissiveIntensity: 0.48,
      metalness: 0.72,
      roughness: 0.14,
      clearcoat: 0.9,
      envMapIntensity: 2.6,
    })
  );

  // 1. Pitch-Black Recessed Medallion Core (inset slightly inside inner ring so NO cylinder edge leaks outward)
  const discGeo = track(new THREE.CircleGeometry(1.81, 96));
  const discFront = new THREE.Mesh(discGeo, voidBlackMat);
  discFront.position.z = -0.06;
  const discBack = new THREE.Mesh(discGeo, voidBlackMat);
  discBack.rotation.y = Math.PI;
  discBack.position.z = -0.07;
  const discGroup = new THREE.Group();
  discGroup.add(discFront, discBack);
  root.add(discGroup);
  layers.push({ obj: discGroup, basePos: discGroup.position.clone(), explodeZ: -0.58, explodeScale: 1 });

  // 2. Crisp Double-Concentric Polished 24K Gold Bezel Frame (Matches Picture 2 sleek glowing rims)
  const ringGroup = new THREE.Group();
  const outerRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.86, 0.028, 28, 128)), brightGoldMat);
  const darkChannel = new THREE.Mesh(track(new THREE.TorusGeometry(1.815, 0.016, 12, 128)), voidBlackMat);
  darkChannel.position.z = 0.004;
  const innerWire = new THREE.Mesh(track(new THREE.TorusGeometry(1.778, 0.016, 24, 128)), brightGoldMat);
  innerWire.position.z = 0.018;
  ringGroup.add(outerRing, darkChannel, innerWire);
  root.add(ringGroup);
  layers.push({ obj: ringGroup, basePos: ringGroup.position.clone(), explodeZ: 0.14, explodeScale: 1.03 });

  // 3. Sculpted 3D Relief Dove Head & Breast (Graceful downward-hooked beak + deep neck fold + glossy eye)
  const birdGroup = new THREE.Group();
  const birdShape = new THREE.Shape();
  birdShape.moveTo(-1.48, 0.44);
  birdShape.bezierCurveTo(-1.32, 0.56, -1.24, 0.62, -1.16, 0.70);
  birdShape.bezierCurveTo(-0.98, 0.88, -0.68, 0.88, -0.54, 0.66);
  birdShape.bezierCurveTo(-0.44, 0.48, -0.44, 0.22, -0.34, 0.04);
  birdShape.bezierCurveTo(-0.54, -0.26, -0.38, -0.68, -0.08, -0.80);
  birdShape.bezierCurveTo(-0.58, -0.74, -0.96, -0.34, -1.04, 0.16);
  birdShape.bezierCurveTo(-1.10, 0.36, -1.24, 0.38, -1.48, 0.44);

  const neckCreaseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.78, 0.36, 0.18),
    new THREE.Vector3(-0.62, 0.02, 0.18),
    new THREE.Vector3(-0.48, -0.34, 0.16),
  ]);

  const birdGeo = track(
    new THREE.ExtrudeGeometry(birdShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.065,
      bevelSize: 0.028,
      bevelSegments: 10,
      curveSegments: 64,
    })
  );
  sculptDoveRelief(birdGeo, birdShape, neckCreaseCurve);
  const birdMesh = new THREE.Mesh(birdGeo, doveGoldMat);
  birdMesh.position.z = 0.01;
  birdGroup.add(birdMesh);

  // Dark carved crevice accentuating the neck fold shadow
  const neckShadowTube = new THREE.Mesh(
    track(new THREE.TubeGeometry(neckCreaseCurve, 24, 0.01, 8, false)),
    voidBlackMat
  );
  neckShadowTube.position.z = -0.012;
  birdGroup.add(neckShadowTube);

  // Glossy obsidian eye with tiny bright pinpoint glint
  const eyePupil = new THREE.Mesh(track(new THREE.SphereGeometry(0.056, 24, 24)), obsidianEyeMat);
  eyePupil.scale.set(1.0, 0.94, 0.42);
  eyePupil.position.set(-1.08, 0.57, 0.215);
  birdGroup.add(eyePupil);

  root.add(birdGroup);
  layers.push({ obj: birdGroup, basePos: birdGroup.position.clone(), explodeZ: 0.48, explodeScale: 1 });

  // 4. Sweeping Chiseled 24K Gold Upper Wing Spine Extending Gracefully Past Upper-Right Rim
  const wingGeo = track(
    buildCabochonRibGeometry(
      [
        [-0.08, -0.76],
        [-0.44, -0.18],
        [-0.12, 0.42],
        [0.56, 0.72],
        [1.26, 1.02],
        [1.72, 1.48],
      ],
      [
        [-0.08, -0.76],
        [-0.32, -0.22],
        [-0.04, 0.22],
        [0.62, 0.48],
        [1.30, 0.80],
        [1.72, 1.48],
      ],
      56,
      16,
      0.19,
      'ridge'
    )
  );
  const wingMesh = new THREE.Mesh(wingGeo, brightGoldMat);
  wingMesh.position.z = 0.06;
  root.add(wingMesh);
  layers.push({ obj: wingMesh, basePos: wingMesh.position.clone(), explodeZ: 0.86, explodeScale: 1 });

  // 5. Five True 3D Cabochon Domed Enamel Plumes Framed with Crisp 24K Gold Cloisonne Wires
  const plumeDefs = [
    // [topPts, botPts, zPos, explodeZ, maxDepth]
    [
      // Feather 1 (Inner-Upper: Warm Copper -> Bright Orange -> Apricot)
      [
        [-0.02, -0.10],
        [0.18, 0.20],
        [0.54, 0.36],
        [0.90, 0.44],
      ],
      [
        [-0.02, -0.10],
        [0.28, 0.02],
        [0.62, 0.20],
        [0.90, 0.44],
      ],
      0.048,
      0.7,
      0.13,
    ],
    [
      // Feather 2 (Outer-Upper: Electric Cyan -> Cobalt Blue -> Royal Violet)
      [
        [0.58, 0.22],
        [0.94, 0.50],
        [1.32, 0.72],
        [1.62, 0.94],
      ],
      [
        [0.58, 0.22],
        [1.04, 0.34],
        [1.38, 0.54],
        [1.62, 0.94],
      ],
      0.056,
      0.76,
      0.135,
    ],
    [
      // Feather 3 (Inner-Middle: Royal Amethyst -> Orchid -> Neon Magenta)
      [
        [-0.14, -0.48],
        [0.04, -0.12],
        [0.36, 0.02],
        [0.72, 0.00],
      ],
      [
        [-0.14, -0.48],
        [0.16, -0.34],
        [0.46, -0.18],
        [0.72, 0.00],
      ],
      0.04,
      0.6,
      0.125,
    ],
    [
      // Feather 4 (Outer-Middle: Ruby Crimson -> Coral -> Gold -> Mint Seafoam)
      [
        [0.36, -0.44],
        [0.68, -0.12],
        [1.06, 0.08],
        [1.44, 0.32],
      ],
      [
        [0.36, -0.44],
        [0.76, -0.32],
        [1.14, -0.08],
        [1.44, 0.32],
      ],
      0.046,
      0.66,
      0.13,
    ],
    [
      // Feather 5 (Bottom Crescent: Ruby Rose -> Blush Coral -> Champagne Pearl)
      [
        [0.02, -0.66],
        [0.36, -0.50],
        [0.74, -0.52],
        [1.08, -0.46],
      ],
      [
        [0.02, -0.66],
        [0.34, -0.84],
        [0.74, -0.78],
        [1.08, -0.46],
      ],
      0.036,
      0.46,
      0.125,
    ],
  ];

  plumeDefs.forEach(([topPts, botPts, zPos, explodeZ, maxDepth], idx) => {
    const geo = track(buildCabochonRibGeometry(topPts, botPts, 42, 16, maxDepth, 'dome'));
    const plumeGroup = new THREE.Group();
    const mesh = new THREE.Mesh(geo, plumeMats[idx]);

    // Delicate 24K gold cloisonne wire border hugging exact cabochon rim
    const topSpline = new THREE.SplineCurve(topPts.map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(28);
    const botSpline = new THREE.SplineCurve(botPts.map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(28);
    const rimPts = [
      ...topSpline.map((p) => new THREE.Vector3(p.x, p.y, 0.012)),
      ...botSpline.reverse().slice(1).map((p) => new THREE.Vector3(p.x, p.y, 0.012)),
    ];
    const outlineCurve = new THREE.CatmullRomCurve3(rimPts, true);
    const rimGeo = track(new THREE.TubeGeometry(outlineCurve, 56, 0.011, 8, true));
    const rimMesh = new THREE.Mesh(rimGeo, brightGoldMat);

    plumeGroup.add(mesh, rimMesh);
    plumeGroup.position.z = zPos;
    root.add(plumeGroup);
    layers.push({ obj: plumeGroup, basePos: plumeGroup.position.clone(), explodeZ, explodeScale: 1 });
  });

  // 6. Hyper-Detailed Multi-Layered Sculpted 3D Fire Flame + Procedural Volumetric Shader
  const flameGroup = new THREE.Group();

  // Outer sculpted 24K gold-amber teardrop shell
  const outerFlamePtsTop = [
    [1.28, 1.24],
    [1.06, 1.56],
    [1.15, 1.88],
    [1.36, 2.22],
  ];
  const outerFlamePtsBot = [
    [1.28, 1.24],
    [1.58, 1.48],
    [1.60, 1.80],
    [1.36, 2.22],
  ];
  const bladeGeo = track(buildCabochonRibGeometry(outerFlamePtsTop, outerFlamePtsBot, 44, 18, 0.14, 'dome'));
  const flameMesh = new THREE.Mesh(bladeGeo, flameMat);
  flameGroup.add(flameMesh);

  // Fine molten-gold rim wire tracing the outer flame silhouette
  const flameSplineTop = new THREE.SplineCurve(outerFlamePtsTop.map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(28);
  const flameSplineBot = new THREE.SplineCurve(outerFlamePtsBot.map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(28);
  const flameRimPts = [
    ...flameSplineTop.map((p) => new THREE.Vector3(p.x, p.y, 0.015)),
    ...flameSplineBot.reverse().slice(1).map((p) => new THREE.Vector3(p.x, p.y, 0.015)),
  ];
  const flameRimGeo = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(flameRimPts, true), 56, 0.011, 8, true));
  const flameRimMesh = new THREE.Mesh(flameRimGeo, brightGoldMat);
  flameGroup.add(flameRimMesh);

  // Nested luminous incandescent inner heart flame (echoes inner cutout detail in brand badge)
  const innerCoreMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff8dc,
      emissive: 0xffc633,
      emissiveIntensity: 1.05,
      metalness: 0.25,
      roughness: 0.12,
      clearcoat: 1.0,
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
        [1.46, 1.54],
        [1.47, 1.74],
        [1.36, 1.98],
      ],
      32,
      14,
      0.08,
      'dome'
    )
  );
  innerCoreGeo.translate(-1.31, -1.36, 0);
  const innerCoreMesh = new THREE.Mesh(innerCoreGeo, innerCoreMat);
  innerCoreMesh.position.set(1.31, 1.36, 0.095);
  flameGroup.add(innerCoreMesh);

  // Twin curled side fire lick tongues flanking the main flame
  const sideFlameMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffb347,
      emissive: 0xea580c,
      emissiveIntensity: 0.62,
      metalness: 0.45,
      roughness: 0.18,
      clearcoat: 0.85,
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
      10,
      0.07,
      'ridge'
    )
  );
  leftTongueGeo.translate(-1.24, -1.30, 0);
  const leftTongue = new THREE.Mesh(leftTongueGeo, sideFlameMat);
  leftTongue.position.set(1.24, 1.30, 0.03);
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
      10,
      0.07,
      'ridge'
    )
  );
  rightTongueGeo.translate(-1.38, -1.28, 0);
  const rightTongue = new THREE.Mesh(rightTongueGeo, sideFlameMat);
  rightTongue.position.set(1.38, 1.28, 0.03);
  flameGroup.add(rightTongue);

  // Real-time procedural GLSL volumetric turbulent fire aura wrapping the sculpted flame
  const fireShaderMat = track(createVolumetricFireMaterial());
  const fireAuraGeo = track(new THREE.PlaneGeometry(0.98, 1.38));
  const fireAuraMesh = new THREE.Mesh(fireAuraGeo, fireShaderMat);
  fireAuraMesh.position.set(1.36, 1.78, 0.17);
  flameGroup.add(fireAuraMesh);

  flameGroup.position.z = 0.06;
  root.add(flameGroup);
  layers.push({ obj: flameGroup, basePos: flameGroup.position.clone(), explodeZ: 0.98, explodeY: 0.14 });

  const flameLight = new THREE.PointLight(0xff9f2e, 2.8, 7.5, 1.65);
  flameLight.position.set(1.36, 1.68, 1.15);
  root.add(flameLight);

  // 7. Four Delicate Etched Pure 24K Gold Filigree Craft Emblems Along Lower Arc (Matches Picture 2)
  const craftSpecs = [
    { kind: 'palette', activeColor: 0xe8729a, baseX: -0.66, baseY: -1.22, orbitAngle: -2.42 },
    { kind: 'candle', activeColor: 0xf59e0b, baseX: -0.22, baseY: -1.23, orbitAngle: -1.92 },
    { kind: 'sticker', activeColor: 0x38bdf8, baseX: 0.22, baseY: -1.23, orbitAngle: -1.22 },
    { kind: 'jewelry', activeColor: 0xa78bfa, baseX: 0.66, baseY: -1.22, orbitAngle: -0.72 },
  ];

  const charms = [];
  craftSpecs.forEach((spec) => {
    const accentMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xffe08a,
        emissive: 0x361d03,
        emissiveIntensity: 0.12,
        metalness: 0.96,
        roughness: 0.1,
        clearcoat: 0.85,
        envMapIntensity: 2.8,
      })
    );
    const charmGroup = buildFiligreeCharm(spec.kind, brightGoldMat, accentMat);
    charmGroup.position.set(spec.baseX, spec.baseY, 0.08);
    charmGroup.scale.setScalar(1.0);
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

  // 8. Delicate Rising Fire Embers Emitting ONLY From the Flame Tip (no distracting dots across the logo)
  const particleCount = 24;
  const pPos = new Float32Array(particleCount * 3);
  const pCol = new Float32Array(particleCount * 3);
  const pSpeed = new Float32Array(particleCount);
  const firePalette = [
    new THREE.Color(0xfff3c4),
    new THREE.Color(0xffc94d),
    new THREE.Color(0xff8c24),
  ];

  const resetFireSpark = (i, randomOffset = false) => {
    const t = randomOffset ? Math.random() : 0;
    pPos[i * 3] = 1.35 + (Math.random() - 0.5) * 0.16;
    pPos[i * 3 + 1] = 1.82 + t * 0.62;
    pPos[i * 3 + 2] = 0.16 + (Math.random() - 0.5) * 0.14;
    const c = firePalette[i % firePalette.length];
    pCol[i * 3] = c.r;
    pCol[i * 3 + 1] = c.g;
    pCol[i * 3 + 2] = c.b;
    pSpeed[i] = 0.24 + Math.random() * 0.28;
  };
  for (let i = 0; i < particleCount; i++) resetFireSpark(i, true);

  const pGeo = track(new THREE.BufferGeometry());
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));

  const pMat = track(
    new THREE.PointsMaterial({
      size: 0.055,
      map: sparkTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    })
  );
  const embers = new THREE.Points(pGeo, pMat);
  root.add(embers);

  const _goldColor = new THREE.Color(0xffe08a);
  const _goldEmissive = new THREE.Color(0x361d03);
  const _activeColor = new THREE.Color();

  function update(elapsed, explodeAmount, activeCraftIndex = -1) {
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
      c.group.position.z = 0.08 + explodeAmount * (0.48 + (idx % 2) * 0.18);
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
        c.accentMat.color.copy(_goldColor);
        c.accentMat.emissive.copy(_goldEmissive);
        c.accentMat.emissiveIntensity = 0.12 + explodeAmount * 0.15;
      }
    });

    // Organic living candle fire flicker + GLSL volumetric turbulence
    const lick = 1 + Math.sin(elapsed * 7.2) * 0.045 + Math.cos(elapsed * 12.6) * 0.025;
    const sway = Math.sin(elapsed * 4.5) * 0.025;
    flameLight.intensity = 2.6 + Math.sin(elapsed * 7.5) * 0.45 + explodeAmount * 0.5;
    flameMat.emissiveIntensity = 0.48 + Math.sin(elapsed * 6.8) * 0.12;
    innerCoreMat.emissiveIntensity = 0.96 + Math.cos(elapsed * 9.2) * 0.16;
    sideFlameMat.emissiveIntensity = 0.58 + Math.sin(elapsed * 8.1) * 0.14;

    fireShaderMat.uniforms.uTime.value = elapsed;
    fireShaderMat.uniforms.uIntensity.value = 0.95 + Math.sin(elapsed * 6.4) * 0.12;

    innerCoreMesh.scale.set(1 + sway * 0.5, lick, 1);
    leftTongue.rotation.z = sway * 1.4;
    rightTongue.rotation.z = -sway * 1.4;

    const fireY = 0.14 * explodeAmount;
    const fireZ = 0.98 * explodeAmount;

    plumeMats.forEach((mat) => {
      mat.emissiveIntensity = 0.44;
    });

    const attr = pGeo.attributes.position;
    for (let i = 0; i < particleCount; i++) {
      let y = attr.getY(i) + pSpeed[i] * 0.011;
      let x = attr.getX(i) + Math.sin(elapsed * 4.2 + i * 1.7) * 0.0025;
      if (y > 2.48 + fireY) {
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

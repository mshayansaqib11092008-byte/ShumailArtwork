import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createShumailCrest } from '/js/logo-sculpture.js?v=20261213a';

function createLuxuryAtelierEnvironment(renderer) {
  const envScene = new THREE.Scene();
  // Deep near-black studio dome so piano-black obsidian stays jet-rich and jewel chroma never washes gray
  envScene.background = new THREE.Color(0x04060b);

  const addPanel = (color, intensity, pos, scale, rotY = 0, rotX = 0) => {
    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.scale.set(scale[0], scale[1], 1);
    m.rotation.set(rotX, rotY, 0);
    envScene.add(m);
  };

  // Narrow off-axis razor-sharp softbox blades for dramatic liquid-chrome highlights (no flat front flood!)
  addPanel(0xffffff, 5.8, [-5.6, 6.2, 5.2], [9.5, 1.5], 0.55, 0.52);
  addPanel(0xe0f2fe, 4.6, [5.8, 5.4, 5.0], [8.5, 1.4], -0.55, 0.45);
  addPanel(0xfde68a, 2.2, [0.0, -5.8, 5.2], [11.0, 1.6], 0, -0.58);

  // Vivid edge rim strips for holographic bevel reflections
  addPanel(0xe879f9, 3.2, [-8.4, -0.6, 1.8], [3.6, 7.2], Math.PI * 0.44, 0);
  addPanel(0x00e5ff, 3.4, [8.6, 0.8, 1.6], [3.6, 7.2], -Math.PI * 0.44, 0);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(envScene, 0.025).texture;
  pmrem.dispose();
  envScene.traverse((o) => {
    if (o.isMesh) {
      o.geometry?.dispose();
      o.material?.dispose();
    }
  });
  return tex;
}

const REDUCED_MOTION = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
const isMobileViewport = () => window.innerWidth < 768;

const isSoftwareGl = (() => {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

const _targetPos = new THREE.Vector3();
const _targetRimColor = new THREE.Color(0x38bdf8);
const _targetKeyColor = new THREE.Color(0xf8fafc);

const MOODS = {
  iridescent: { key: 0xf8fafc, keyInt: 1.35, rim: 0x00e5ff, rimInt: 1.55, exposure: 1.06 },
  candlelight: { key: 0xffe4b5, keyInt: 1.48, rim: 0xf59e0b, rimInt: 1.38, exposure: 1.08 },
  eclipse: { key: 0xc084fc, keyInt: 1.25, rim: 0x22d3ee, rimInt: 1.65, exposure: 1.04 },
};

function computeStageMetrics(stageEl) {
  const rect = stageEl.getBoundingClientRect();
  return {
    left: rect.left,
    top: rect.top,
    w: Math.max(1, rect.width || window.innerWidth),
    h: Math.max(1, rect.height || window.innerHeight),
  };
}

// Fits full Crest medallion + rising flame with margin inside #hero-crest-anchor so nothing ever crops
function computeBannerAnchorInStage(stageEl, anchorEl, cameraZ, maxUnitSpan = 4.72) {
  if (!stageEl || !anchorEl) return null;
  const sRect = stageEl.getBoundingClientRect();
  const aRect = anchorEl.getBoundingClientRect();
  if (sRect.width < 20 || sRect.height < 20 || aRect.width < 12 || aRect.height < 12) return null;

  const cx = aRect.left - sRect.left + aRect.width * 0.5;
  const cy = aRect.top - sRect.top + aRect.height * 0.5;

  // Visible world extents at z = 0 inside the stage viewport (fov = 38 deg)
  const vHalf = cameraZ * Math.tan(THREE.MathUtils.degToRad(19));
  const hHalf = vHalf * (sRect.width / sRect.height);

  const ndcX = (cx / sRect.width) * 2 - 1;
  const ndcY = -(cy / sRect.height) * 2 + 1;

  const worldBoxW = (aRect.width / sRect.width) * (2 * hHalf);
  const worldBoxH = (aRect.height / sRect.height) * (2 * vHalf);
  const fitScale = THREE.MathUtils.clamp(Math.min(worldBoxW, worldBoxH) / maxUnitSpan, 0.14, 1.35);

  return {
    x: ndcX * hHalf,
    y: ndcY * vHalf,
    scale: fitScale,
  };
}

// Mobile-only (<768px) magical flight path: anchors cleanly in hero at scroll 0, floats smoothly & dissolves by "The Atelier"
function computeMobileMagicPose(stageEl, anchorEl, cameraZ, p) {
  if (!stageEl || !anchorEl) return null;
  const sRect = stageEl.getBoundingClientRect();
  const aRect = anchorEl.getBoundingClientRect();
  if (sRect.width < 20 || sRect.height < 20 || aRect.width < 12 || aRect.height < 12) return null;

  const cx = aRect.left - sRect.left + aRect.width * 0.5;
  const homeCenterY = aRect.top + window.scrollY + aRect.height * 0.5;
  const startCenterY = Math.min(homeCenterY, sRect.height * 0.74);
  const floatTargetY = Math.max(122, Math.min(startCenterY, sRect.height * 0.34));
  const liftEase = 1 - Math.pow(1 - p, 1.55);
  const screenCy = THREE.MathUtils.lerp(startCenterY, floatTargetY, liftEase) - sRect.top;

  const vHalf = cameraZ * Math.tan(THREE.MathUtils.degToRad(19));
  const hHalf = vHalf * (sRect.width / sRect.height);

  const ndcX = (cx / sRect.width) * 2 - 1;
  const ndcY = -(screenCy / sRect.height) * 2 + 1;

  const worldBoxW = (aRect.width / sRect.width) * (2 * hHalf);
  const worldBoxH = (aRect.height / sRect.height) * (2 * vHalf);
  const fitScale = THREE.MathUtils.clamp(Math.min(worldBoxW, worldBoxH) / 4.4, 0.14, 1.35);

  return {
    x: ndcX * hHalf,
    y: ndcY * vHalf,
    scale: fitScale,
  };
}

function initExperience() {
  const stage = document.getElementById('shumail-three-stage');
  const stageHomeHost = stage?.parentElement || null;
  const heroSection = document.querySelector('.hero-banner-section');
  const heroAnchor = document.getElementById('hero-crest-anchor');
  const heroFallback = document.getElementById('hero-crest-fallback');
  const atelierHeading =
    document.getElementById('home-categories')?.closest('section')?.querySelector('.gradient-wing-text') ||
    document.getElementById('home-categories');

  const backdrop = document.getElementById('three-inspect-backdrop');
  const dock = document.getElementById('three-inspect-dock');
  const dockBody = document.getElementById('three-dock-body');
  const dockToggle = document.getElementById('three-dock-toggle');
  const closeBtn = document.getElementById('three-inspect-close');
  const explodeSlider = document.getElementById('three-explode-slider');
  const explodeVal = document.getElementById('three-explode-val');
  const moodBtns = document.querySelectorAll('[data-three-mood]');
  const craftBtns = document.querySelectorAll('[data-three-craft]');

  let inspectMode = false;
  let manualExplode = 0;
  let activeCraftIndex = -1;
  let activeMood = 'iridescent';
  let dockCollapsed = false;

  let renderer = null;
  let scene = null;
  let camera = null;
  let controls = null;
  let crest = null;
  let envTex = null;

  function updateDockCollapsed(collapsed) {
    dockCollapsed = collapsed;
    if (dockBody) dockBody.style.display = collapsed ? 'none' : '';
    if (dockToggle) {
      dockToggle.textContent = collapsed ? 'Show Controls' : 'Hide';
      dockToggle.setAttribute('aria-expanded', String(!collapsed));
    }
  }

  function inspectCameraDistance() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    return aspect < 1 ? THREE.MathUtils.clamp(6.8 / Math.max(0.5, aspect * 0.92), 6.6, 10.2) : 6.4;
  }

  function syncMobileStageHost() {
    if (!stage) return;
    if (inspectMode) {
      stage.classList.remove('is-mobile-stage');
      stage.style.visibility = 'visible';
      if (stage.parentElement !== document.body) {
        document.body.appendChild(stage);
      }
      return;
    }

    if (isMobileViewport()) {
      stage.classList.add('is-mobile-stage');
      if (stage.parentElement !== document.body) {
        document.body.appendChild(stage);
      }
    } else {
      stage.classList.remove('is-mobile-stage');
      stage.style.visibility = '';
      if (stageHomeHost && stage.parentElement !== stageHomeHost) {
        stageHomeHost.appendChild(stage);
      }
      if (renderer?.domElement) {
        renderer.domElement.style.opacity = '1';
        renderer.domElement.style.filter = '';
      }
      if (crest) {
        crest.root.rotation.z = 0;
      }
    }
  }

  function syncRendererToStage() {
    syncMobileStageHost();
    if (!renderer || !camera || !stage) return;
    const { w, h } = inspectMode
      ? { w: window.innerWidth, h: Math.max(1, window.innerHeight) }
      : computeStageMetrics(stage);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 3));
    renderer.setSize(w, h, false);
  }

  function setInspectMode(on) {
    inspectMode = on;
    if (controls) controls.enabled = on;
    if (stage) {
      stage.classList.toggle('is-inspecting', on);
      syncMobileStageHost();
    }
    if (backdrop) backdrop.classList.toggle('is-open', on);
    if (dock) dock.classList.toggle('is-open', on);
    document.body.style.overflow = on ? 'hidden' : '';

    syncRendererToStage();

    if (on) {
      updateDockCollapsed(false);
      if (renderer?.domElement) {
        renderer.domElement.style.opacity = '1';
        renderer.domElement.style.filter = '';
      }
      if (crest && camera && controls) {
        crest.root.position.set(0, 0.1, 0);
        crest.root.rotation.set(0, 0, 0);
        crest.root.scale.setScalar(1.0);
        camera.position.set(0, 0.2, inspectCameraDistance());
        controls.target.set(0, 0, 0);
        controls.update();
      }
    } else {
      activeCraftIndex = -1;
      _targetRimColor.setHex(MOODS[activeMood].rim);
      if (crest && stage && heroAnchor) {
        const pose = isMobileViewport()
          ? computeMobileMagicPose(stage, heroAnchor, 7.6, 0)
          : computeBannerAnchorInStage(stage, heroAnchor, 7.6);
        if (pose) {
          crest.root.position.set(pose.x, pose.y, 0.05);
          crest.root.scale.setScalar(pose.scale);
        }
      }
    }
  }

  document.addEventListener('click', (e) => {
    const openTrigger = e.target.closest('[data-open-3d-inspect]');
    if (openTrigger) {
      e.preventDefault();
      setInspectMode(true);
      return;
    }
    if (e.target.closest('#three-inspect-close') || e.target === backdrop) {
      setInspectMode(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target?.matches?.('#hero-crest-anchor')) {
      e.preventDefault();
      setInspectMode(true);
    }
  });

  if (dockToggle) {
    dockToggle.addEventListener('click', () => updateDockCollapsed(!dockCollapsed));
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', () => setInspectMode(false));
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && inspectMode) setInspectMode(false);
    if ((e.key === 'h' || e.key === 'H') && inspectMode && e.target.tagName !== 'INPUT') {
      updateDockCollapsed(!dockCollapsed);
    }
  });

  if (explodeSlider) {
    explodeSlider.addEventListener('input', (e) => {
      manualExplode = Number(e.target.value) / 100;
      if (explodeVal) explodeVal.textContent = `${Math.round(manualExplode * 100)}%`;
    });
  }

  moodBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.threeMood;
      if (!MOODS[m]) return;
      activeMood = m;
      _targetKeyColor.setHex(MOODS[m].key);
      _targetRimColor.setHex(MOODS[m].rim);
      moodBtns.forEach((x) => {
        const active = x.dataset.threeMood === m;
        x.classList.toggle('is-active', active);
        x.setAttribute('aria-pressed', String(active));
      });
    });
  });

  craftBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.dataset.threeCraft);
      activeCraftIndex = Number.isFinite(val) ? val : -1;
      if (activeCraftIndex >= 0 && manualExplode < 0.45) {
        manualExplode = 0.65;
        if (explodeSlider) explodeSlider.value = '65';
        if (explodeVal) explodeVal.textContent = '65%';
      }
      craftBtns.forEach((x) => {
        const active = Number(x.dataset.threeCraft) === activeCraftIndex;
        x.classList.toggle('is-active', active);
        x.setAttribute('aria-pressed', String(active));
      });
    });
  });

  if (!stage) return;

  try {
    syncMobileStageHost();
    const initialMetrics = computeStageMetrics(stage);
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 3));
    renderer.setSize(initialMetrics.w, initialMetrics.h, false);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    stage.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.environmentIntensity = 0.92;
    camera = new THREE.PerspectiveCamera(38, initialMetrics.w / initialMetrics.h, 0.1, 100);
    camera.position.set(0, 0.04, 7.6);

    try {
      envTex = createLuxuryAtelierEnvironment(renderer);
      scene.environment = envTex;
    } catch {}

    // Low ambient + sculpted key/rim contrast so obsidian stays rich black and jewel plumes glow vividly
    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x1a140d, 0.36);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xf8fafc, 1.35);
    keyLight.position.set(-4.2, 5.6, 5.2);
    scene.add(keyLight);

    const specularFill = new THREE.DirectionalLight(0xfff1cc, 0.72);
    specularFill.position.set(4.0, 4.2, 5.0);
    scene.add(specularFill);

    const rimLight = new THREE.DirectionalLight(0x00e5ff, 1.55);
    rimLight.position.set(-4.5, 2.0, -2.5);
    scene.add(rimLight);

    const magentaAccent = new THREE.DirectionalLight(0xe879f9, 0.95);
    magentaAccent.position.set(4.6, -2.8, 3.0);
    scene.add(magentaAccent);

    crest = createShumailCrest(renderer);
    crest.root.rotation.order = 'YXZ';
    scene.add(crest.root);

    window.__shumailThreeLoaded = true;
    if (heroFallback) heroFallback.style.opacity = '0';

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3.6;
    controls.maxDistance = 10.8;
    controls.enabled = false;

    let pointerX = 0;
    let pointerY = 0;
    let currentExplode = 0;
    let currentRotX = 0;
    let currentRotY = 0;
    let currentRotZ = 0;
    let currentScale = 0.6;
    let bannerScrollProgress = 0;
    let mobileScrollProgress = 0;

    const initialPose = isMobileViewport()
      ? computeMobileMagicPose(stage, heroAnchor, 7.6, 0)
      : computeBannerAnchorInStage(stage, heroAnchor, 7.6);
    if (initialPose) {
      crest.root.position.set(initialPose.x, initialPose.y, 0.05);
      crest.root.scale.setScalar(initialPose.scale);
      currentScale = initialPose.scale;
    }

    const updateBannerScroll = () => {
      if (!heroSection) {
        bannerScrollProgress = 0;
        mobileScrollProgress = 0;
        return;
      }
      const h = Math.max(1, heroSection.offsetHeight);
      bannerScrollProgress = THREE.MathUtils.clamp(window.scrollY / h, 0, 1);

      if (isMobileViewport() && atelierHeading) {
        const aRect = atelierHeading.getBoundingClientRect();
        const atelierDocTop = aRect.top + window.scrollY;
        const vanishAtScrollY = Math.max(360, atelierDocTop - window.innerHeight * 0.68);
        mobileScrollProgress = THREE.MathUtils.clamp(
          (window.scrollY - 6) / Math.max(220, vanishAtScrollY - 6),
          0,
          1
        );
      } else {
        mobileScrollProgress = 0;
      }
    };
    updateBannerScroll();
    window.addEventListener('scroll', updateBannerScroll, { passive: true });

    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        pointerX = THREE.MathUtils.clamp((e.clientX / Math.max(1, window.innerWidth)) * 2 - 1, -1, 1);
        pointerY = THREE.MathUtils.clamp(-(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1, -1, 1);
      },
      { passive: true }
    );
    const resetPointer = () => {
      pointerX = 0;
      pointerY = 0;
    };
    document.addEventListener('mouseleave', resetPointer, { passive: true });
    window.addEventListener('blur', resetPointer, { passive: true });

    window.addEventListener('resize', syncRendererToStage);
    const resizeObs = typeof ResizeObserver === 'function' ? new ResizeObserver(() => syncRendererToStage()) : null;
    if (resizeObs && heroSection) resizeObs.observe(heroSection);
    if (resizeObs && stage) resizeObs.observe(stage);

    let contextLost = false;
    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      contextLost = true;
    });
    renderer.domElement.addEventListener('webglcontextrestored', () => {
      contextLost = false;
    });

    if (!isSoftwareGl) {
      try {
        renderer.compile(scene, camera);
      } catch {}
    }

    let frameId = 0;
    function afterDraw(cb) {
      const gl = renderer.getContext();
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const clock = new THREE.Clock();

    function tick() {
      if (contextLost) {
        if (!isSoftwareGl) frameId = requestAnimationFrame(tick);
        return;
      }

      const mobileView = isMobileViewport();
      if (mobileView && !inspectMode) {
        updateBannerScroll();
      }

      const heroRect = heroSection ? heroSection.getBoundingClientRect() : null;
      const bannerVisible = inspectMode
        ? true
        : mobileView
          ? mobileScrollProgress < 0.995
          : !heroRect || heroRect.bottom > -40;

      if (stage && mobileView && !inspectMode) {
        stage.style.visibility = bannerVisible ? 'visible' : 'hidden';
      }

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (bannerVisible) {
        const mood = MOODS[activeMood];
        keyLight.color.lerp(_targetKeyColor, 1 - Math.exp(-5 * delta));
        keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, mood.keyInt, 5, delta);
        rimLight.color.lerp(_targetRimColor, 1 - Math.exp(-5 * delta));
        rimLight.intensity = THREE.MathUtils.damp(rimLight.intensity, mood.rimInt, 5, delta);
        renderer.toneMappingExposure = THREE.MathUtils.damp(renderer.toneMappingExposure, mood.exposure, 5, delta);

        if (inspectMode) {
          currentExplode = THREE.MathUtils.damp(currentExplode, manualExplode, 6, delta);
          crest.update(REDUCED_MOTION ? 0 : elapsed, currentExplode, activeCraftIndex, 0);
          controls.update();
        } else if (mobileView) {
          const targetCamZ = 7.6;
          const p = mobileScrollProgress;
          const mobilePose = computeMobileMagicPose(stage, heroAnchor, targetCamZ, p);
          const bx = mobilePose ? mobilePose.x : 0;
          const by = mobilePose ? mobilePose.y : -0.1;
          const bScale = mobilePose ? mobilePose.scale : 0.25;

          const introT = REDUCED_MOTION ? 1 : Math.min(1, elapsed / 1.15);
          const introEase = 1 - Math.pow(1 - introT, 3);
          const introLift = (1 - introEase) * 0.14 * (1 - p);
          const introTurn = (1 - introEase) * -0.4 * (1 - p);

          const breathe = REDUCED_MOTION ? 0 : Math.sin(elapsed * 1.45) * 0.014 * (1 - p);
          const idleSwayY = REDUCED_MOTION ? 0 : Math.sin(elapsed * 0.85) * 0.05 * (1 - p);
          const swirlX = REDUCED_MOTION ? 0 : Math.sin(p * Math.PI * 2.4) * 0.24 * (1 - p);

          _targetPos.set(bx + swirlX, by + breathe + introLift, 0.05);
          crest.root.position.lerp(_targetPos, 1 - Math.exp(-14 * delta));

          const shrinkFactor = Math.pow(Math.max(0, 1 - p), 1.85);
          const targetScale = Math.max(0.001, bScale * (0.9 + 0.1 * introEase) * shrinkFactor);
          currentScale = THREE.MathUtils.damp(currentScale, targetScale, 14, delta);
          crest.root.scale.setScalar(currentScale);

          const magicYaw = REDUCED_MOTION ? 0 : p * Math.PI * 4.0;
          const magicPitch = REDUCED_MOTION ? 0 : Math.sin(p * Math.PI) * 0.32;
          const magicRoll = REDUCED_MOTION ? 0 : Math.sin(p * Math.PI * 2.0) * 0.2 * (1 - p);

          currentRotX = THREE.MathUtils.damp(currentRotX, magicPitch, 12, delta);
          currentRotY = THREE.MathUtils.damp(currentRotY, idleSwayY + introTurn + magicYaw, 12, delta);
          currentRotZ = THREE.MathUtils.damp(currentRotZ, magicRoll, 12, delta);
          crest.root.rotation.set(currentRotX, currentRotY, currentRotZ);

          const magicExplode = REDUCED_MOTION ? 0 : Math.sin(Math.pow(p, 0.85) * Math.PI) * 0.65;
          currentExplode = THREE.MathUtils.damp(currentExplode, magicExplode, 10, delta);

          const magicIntensity =
            REDUCED_MOTION || p <= 0.04 || p >= 0.99
              ? 0
              : Math.sin(THREE.MathUtils.clamp((p - 0.04) / 0.95, 0, 1) * Math.PI);

          const fadeStart = 0.64;
          const fadeAlpha = p <= fadeStart ? 1 : Math.pow(Math.max(0, 1 - (p - fadeStart) / (1 - fadeStart)), 1.3);
          renderer.domElement.style.opacity = fadeAlpha.toFixed(3);
          renderer.domElement.style.filter =
            p > 0.03
              ? `drop-shadow(0 0 ${(10 + magicIntensity * 22).toFixed(1)}px rgba(56, 189, 248, ${(0.24 + magicIntensity * 0.48).toFixed(2)})) drop-shadow(0 0 ${(6 + magicIntensity * 14).toFixed(1)}px rgba(232, 121, 249, ${(0.18 + magicIntensity * 0.42).toFixed(2)}))`
              : 'drop-shadow(0 12px 18px rgba(15, 23, 42, 0.2))';

          camera.position.x = THREE.MathUtils.damp(camera.position.x, 0, 5, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.04, 5, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 5, delta);
          camera.lookAt(0, 0, 0);

          crest.update(REDUCED_MOTION ? 0 : elapsed, currentExplode, activeCraftIndex, magicIntensity);
        } else {
          // Desktop (>= 768px): Exact original pedestal behavior untouched
          const targetCamZ = 7.6;
          const bannerPose = computeBannerAnchorInStage(stage, heroAnchor, targetCamZ);
          const bx = bannerPose ? bannerPose.x : 3.2;
          const by = bannerPose ? bannerPose.y : 0.25;
          const bScale = bannerPose ? bannerPose.scale : 0.58;

          const introT = REDUCED_MOTION ? 1 : Math.min(1, elapsed / 1.25);
          const introEase = 1 - Math.pow(1 - introT, 3);
          const introLift = (1 - introEase) * 0.16;
          const introTurn = (1 - introEase) * -0.45;

          const breathe = REDUCED_MOTION ? 0 : Math.sin(elapsed * 1.1) * 0.006;
          const pedestalFaceYaw = Math.atan2(-bx, targetCamZ - 0.05) * 0.96;
          const swayY = REDUCED_MOTION ? 0 : Math.sin(elapsed * 0.55) * 0.015;

          const cursorYaw = REDUCED_MOTION ? 0 : pointerX * 0.20;
          const cursorPitch = REDUCED_MOTION ? 0 : -pointerY * 0.10;

          _targetPos.set(
            bx + (REDUCED_MOTION ? 0 : pointerX * 0.025),
            by + breathe + introLift + (REDUCED_MOTION ? 0 : pointerY * 0.02),
            0.05
          );
          crest.root.position.lerp(_targetPos, 1 - Math.exp(-9 * delta));

          const introScale = bScale * (0.9 + 0.1 * introEase);
          currentScale = THREE.MathUtils.damp(currentScale, introScale, 8, delta);
          crest.root.scale.setScalar(currentScale);

          currentRotX = THREE.MathUtils.damp(currentRotX, cursorPitch, 7, delta);
          currentRotY = THREE.MathUtils.damp(
            currentRotY,
            pedestalFaceYaw + swayY + introTurn + cursorYaw,
            7,
            delta
          );
          currentRotZ = THREE.MathUtils.damp(currentRotZ, 0, 8, delta);
          crest.root.rotation.set(currentRotX, currentRotY, currentRotZ);

          currentExplode = THREE.MathUtils.damp(currentExplode, bannerScrollProgress * 0.24, 6, delta);
          renderer.domElement.style.opacity = '1';
          renderer.domElement.style.filter = '';

          camera.position.x = THREE.MathUtils.damp(camera.position.x, 0, 5, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.04, 5, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 5, delta);
          camera.lookAt(0, 0, 0);

          crest.update(REDUCED_MOTION ? 0 : elapsed, currentExplode, activeCraftIndex, 0);
        }

        renderer.render(scene, camera);
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    window.addEventListener('beforeunload', () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls?.dispose();
      crest?.dispose();
      envTex?.dispose();
      renderer?.dispose();
    });
  } catch (err) {
    console.warn('3D Crest initialization fallback:', err);
    if (heroFallback) heroFallback.style.opacity = '1';
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initExperience);
} else {
  initExperience();
}

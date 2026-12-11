import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createShumailCrest } from '/assets/aistudio/logo-sculpture__1__8a0ad86f.js';

function createLuxuryAtelierEnvironment(renderer) {
  const envScene = new THREE.Scene();
  // Warm golden-amber studio ambiance instead of pitch black so gold stays bright and glowing everywhere
  envScene.background = new THREE.Color(0x5a4018);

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

  // Broad bright champagne-ivory softboxes + gentle warm wrap fill for luminous, low-contrast 24K gold
  addPanel(0xfff9ea, 4.2, [-4.5, 6.0, 6.5], [14.0, 4.5], 0.4, 0.45);
  addPanel(0xffe49e, 3.6, [5.5, 4.5, 6.0], [12.0, 4.0], -0.45, 0.35);
  addPanel(0xfff1cc, 3.2, [0.0, 1.5, 8.5], [16.0, 8.0], 0, 0);
  addPanel(0xfbbf24, 2.2, [0.0, -5.0, 5.5], [14.0, 3.2], 0, -0.55);

  // Soft silk ribbon color bounces matching hero aura
  addPanel(0xf472b6, 1.3, [-8.0, -1.5, 2.0], [5.0, 7.0], Math.PI * 0.42, 0);
  addPanel(0x22d3ee, 1.2, [8.5, 0.5, 1.5], [5.0, 6.5], -Math.PI * 0.42, 0);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(envScene, 0.035).texture;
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
const _targetRimColor = new THREE.Color(0xe11d74);
const _targetKeyColor = new THREE.Color(0xffdf8e);

const MOODS = {
  candlelight: { key: 0xffecb8, keyInt: 2.15, rim: 0xe8729a, rimInt: 1.25, exposure: 1.18 },
  iridescent: { key: 0xe0f2fe, keyInt: 1.85, rim: 0x8b5cf6, rimInt: 1.55, exposure: 1.15 },
  eclipse: { key: 0xfde047, keyInt: 1.75, rim: 0x38bdf8, rimInt: 1.35, exposure: 1.1 },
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

// Fits full Crest medallion + rising flame (4.72 units) with margin inside #hero-crest-anchor so nothing ever crops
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

function initExperience() {
  const stage = document.getElementById('shumail-three-stage');
  const stageHomeHost = stage?.parentElement || null;
  const heroSection = document.querySelector('.hero-banner-section');
  const heroAnchor = document.getElementById('hero-crest-anchor');
  const heroFallback = document.getElementById('hero-crest-fallback');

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
  let activeMood = 'candlelight';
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

  function syncRendererToStage() {
    if (!renderer || !camera || !stage) return;
    const { w, h } = inspectMode
      ? { w: window.innerWidth, h: Math.max(1, window.innerHeight) }
      : computeStageMetrics(stage);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
  }

  function setInspectMode(on) {
    inspectMode = on;
    if (controls) controls.enabled = on;
    if (stage) {
      stage.classList.toggle('is-inspecting', on);
      if (on && stage.parentElement !== document.body) {
        document.body.appendChild(stage);
      } else if (!on && stageHomeHost && stage.parentElement !== stageHomeHost) {
        stageHomeHost.appendChild(stage);
      }
    }
    if (backdrop) backdrop.classList.toggle('is-open', on);
    if (dock) dock.classList.toggle('is-open', on);
    document.body.style.overflow = on ? 'hidden' : '';

    syncRendererToStage();

    if (on) {
      updateDockCollapsed(false);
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
        const pose = computeBannerAnchorInStage(stage, heroAnchor, 7.6);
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
    const initialMetrics = computeStageMetrics(stage);
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initialMetrics.w, initialMetrics.h, false);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    stage.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.environmentIntensity = 1.05;
    camera = new THREE.PerspectiveCamera(38, initialMetrics.w / initialMetrics.h, 0.1, 100);
    camera.position.set(0, 0.04, 7.6);

    try {
      envTex = createLuxuryAtelierEnvironment(renderer);
      scene.environment = envTex;
    } catch {}

    // Soft bright fill lighting so shadows stay gentle and luminous across the crest
    const hemiLight = new THREE.HemisphereLight(0xfff8e6, 0x5c3d16, 0.78);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffecb8, 2.15);
    keyLight.position.set(-3.2, 5.2, 6.5);
    scene.add(keyLight);

    const specularFill = new THREE.DirectionalLight(0xfff6dc, 1.45);
    specularFill.position.set(3.5, 4.0, 6.2);
    scene.add(specularFill);

    const rimLight = new THREE.DirectionalLight(0xe8729a, 1.1);
    rimLight.position.set(-4.5, 2.0, -2.5);
    scene.add(rimLight);

    const coolAccent = new THREE.DirectionalLight(0x22d3ee, 0.45);
    coolAccent.position.set(4.4, -2.6, 3.2);
    scene.add(coolAccent);

    crest = createShumailCrest(renderer);
    crest.root.rotation.order = 'YXZ';
    scene.add(crest.root);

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
    let currentScale = 0.6;
    let bannerScrollProgress = 0;

    const initialPose = computeBannerAnchorInStage(stage, heroAnchor, 7.6);
    if (initialPose) {
      crest.root.position.set(initialPose.x, initialPose.y, 0.05);
      crest.root.scale.setScalar(initialPose.scale);
      currentScale = initialPose.scale;
    }

    const updateBannerScroll = () => {
      if (!heroSection) {
        bannerScrollProgress = 0;
        return;
      }
      const h = Math.max(1, heroSection.offsetHeight);
      bannerScrollProgress = THREE.MathUtils.clamp(window.scrollY / h, 0, 1);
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

      // Render only while the hero banner is in view (or while 360° Inspect Mode is active)
      const heroRect = heroSection ? heroSection.getBoundingClientRect() : null;
      const bannerVisible = inspectMode || !heroRect || heroRect.bottom > -40;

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
          crest.update(REDUCED_MOTION ? 0 : elapsed, currentExplode, activeCraftIndex);
          controls.update();
        } else {
          const targetCamZ = 7.6;
          const bannerPose = computeBannerAnchorInStage(stage, heroAnchor, targetCamZ);
          const bx = bannerPose ? bannerPose.x : 3.2;
          const by = bannerPose ? bannerPose.y : 0.25;
          const bScale = bannerPose ? bannerPose.scale : 0.58;

          // Smooth pedestal entrance settle + subtle alive hover & cursor reactivity
          const introT = REDUCED_MOTION ? 1 : Math.min(1, elapsed / 1.25);
          const introEase = 1 - Math.pow(1 - introT, 3);
          const introLift = (1 - introEase) * 0.16;
          const introTurn = (1 - introEase) * -0.45;

          const breathe = REDUCED_MOTION ? 0 : Math.sin(elapsed * 1.1) * 0.006;
          // Fully compensate horizontal perspective offset so crest sits level & square toward viewer
          const pedestalFaceYaw = Math.atan2(-bx, targetCamZ - 0.05) * 0.96;
          const swayY = REDUCED_MOTION ? 0 : Math.sin(elapsed * 0.55) * 0.015;

          // Symmetric, level cursor-driven tilt (equal angle left vs right and up vs down)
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
          crest.root.rotation.set(currentRotX, currentRotY, 0);

          // Gentle dimensional layer separation when scrolling down the banner
          currentExplode = THREE.MathUtils.damp(currentExplode, bannerScrollProgress * 0.24, 6, delta);

          camera.position.x = THREE.MathUtils.damp(camera.position.x, 0, 5, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.04, 5, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 5, delta);
          camera.lookAt(0, 0, 0);

          crest.update(REDUCED_MOTION ? 0 : elapsed, currentExplode, activeCraftIndex);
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

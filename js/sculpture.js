/* ==========================================================================
   "Interlock, 2026" — a bespoke Three.js sculpture for the hero section.
   Three ceramic ribbons (bone, graphite and terracotta) are swept along
   hand-tuned closed curves, lit with a small procedural studio environment,
   and moved gently with the pointer. No particles, no stock primitives.
   ========================================================================== */
(function () {
  'use strict';

  var stage = document.getElementById('hero-stage');
  var container = document.getElementById('sculpture');
  if (!stage || !container) return;

  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var prefersReduced = reduceQuery.matches;

  function useFallback() {
    stage.classList.add('is-fallback');
    container.innerHTML = '';
  }

  // Graceful fallback: an inline SVG sculpture takes over via CSS.
  if (!window.THREE) {
    useFallback();
    return;
  }

  var THREE = window.THREE;
  // Opt into colour-managed rendering (default from r150 onward) so the
  // ceramic palette matches the CSS colours around it.
  if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;
  var renderer;

  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (error) {
    useFallback();
    return;
  }

  try {
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);
  } catch (error) {
    useFallback();
    return;
  }

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 0.16, 11.4);
  camera.lookAt(0, 0, 0);

  /* ----------------------------------------------------------------------
     Procedural studio environment (soft boxes + warm bounce)
     ---------------------------------------------------------------------- */
  function makeEnvironment() {
    var canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    var ctx = canvas.getContext('2d');

    var base = ctx.createLinearGradient(0, 0, 0, 512);
    base.addColorStop(0, '#fcf6ee');
    base.addColorStop(0.4, '#dccab8');
    base.addColorStop(0.56, '#8f6f5b');
    base.addColorStop(1, '#1f1611');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 1024, 512);

    function glow(x, y, rx, ry, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(rx, ry);
      var gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, color);
      gradient.addColorStop(0.55, color.replace(/[\d.]+\)$/, '0.45)'));
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    glow(150, 140, 270, 140, 'rgba(255, 247, 235, 0.98)');
    glow(520, 86, 230, 88, 'rgba(255, 226, 201, 0.86)');
    glow(860, 180, 150, 180, 'rgba(255, 252, 246, 0.6)');
    glow(330, 430, 310, 110, 'rgba(168, 74, 48, 0.55)');
    glow(760, 425, 230, 100, 'rgba(232, 166, 126, 0.36)');

    var texture = new THREE.CanvasTexture(canvas);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.encoding = THREE.sRGBEncoding;

    var pmrem = new THREE.PMREMGenerator(renderer);
    var target = pmrem.fromEquirectangular(texture);
    texture.dispose();
    pmrem.dispose();
    return target;
  }

  var envTarget;
  try {
    envTarget = makeEnvironment();
    scene.environment = envTarget.texture;
  } catch (error) {
    // Lights below are enough to carry the sculpture if PMREM is unavailable.
    scene.environment = null;
  }

  /* ----------------------------------------------------------------------
     Studio lights
     ---------------------------------------------------------------------- */
  var hemi = new THREE.HemisphereLight(0xfff0de, 0x4b2c1e, 0.82);
  scene.add(hemi);

  var keyLight = new THREE.DirectionalLight(0xffead2, 2.0);
  keyLight.position.set(4.5, 6, 6.5);
  scene.add(keyLight);

  var fillLight = new THREE.DirectionalLight(0xdc8a63, 1.1);
  fillLight.position.set(-6, 1.5, 4);
  scene.add(fillLight);

  var rimLight = new THREE.DirectionalLight(0xffd0b4, 1.75);
  rimLight.position.set(-2.5, 4.5, -6);
  scene.add(rimLight);

  var underLight = new THREE.DirectionalLight(0x8a432b, 0.65);
  underLight.position.set(2, -5, 2);
  scene.add(underLight);

  /* ----------------------------------------------------------------------
     Ribbon geometry: a rounded-rectangle cross-section swept along a
     closed curve, with gentle width / thickness variation so it reads as
     hand-shaped ceramic rather than an extruded tube.
     ---------------------------------------------------------------------- */
  function ribbonGeometry(curve, options) {
    var segments = options.tubularSegments || 300;
    var radial = options.radialSegments || 28;
    var frames = curve.computeFrenetFrames(segments, true);
    var positions = new Float32Array(segments * radial * 3);
    var uvs = new Float32Array(segments * radial * 2);
    var indices = [];
    var exponent = options.squareness || 0.52;
    var halfW = options.width * 0.5;
    var halfT = options.thickness * 0.5;
    var twist = options.twist || 0;
    var variation = options.variation || 0;
    var phase = options.phase || 0;
    var thicknessVariation = options.thicknessVariation || 0;

    for (var i = 0; i < segments; i++) {
      var u = i / segments;
      var point = curve.getPointAt(u);
      var normal = frames.normals[i];
      var binormal = frames.binormals[i];

      var swell = 1 + variation * Math.cos(u * Math.PI * 6 + phase);
      var thicknessSwell = 1 + thicknessVariation * Math.sin(u * Math.PI * 4 + phase * 0.7);
      var w = halfW * swell;
      var t = halfT * thicknessSwell;
      var twistAngle = u * Math.PI * 2 * twist;
      var ct = Math.cos(twistAngle);
      var st = Math.sin(twistAngle);

      for (var j = 0; j < radial; j++) {
        var v = j / radial;
        var theta = v * Math.PI * 2;
        var ca = Math.cos(theta);
        var sa = Math.sin(theta);

        // Superellipse gives a soft rounded-rectangle section.
        var x = Math.sign(ca) * Math.pow(Math.abs(ca), exponent) * w;
        var y = Math.sign(sa) * Math.pow(Math.abs(sa), exponent) * t;
        var rx = x * ct - y * st;
        var ry = x * st + y * ct;

        var index = (i * radial + j) * 3;
        positions[index] = point.x + normal.x * rx + binormal.x * ry;
        positions[index + 1] = point.y + normal.y * rx + binormal.y * ry;
        positions[index + 2] = point.z + normal.z * rx + binormal.z * ry;

        var uvIndex = (i * radial + j) * 2;
        uvs[uvIndex] = u;
        uvs[uvIndex + 1] = v;
      }
    }

    for (var s = 0; s < segments; s++) {
      var nextS = (s + 1) % segments;
      for (var r = 0; r < radial; r++) {
        var nextR = (r + 1) % radial;
        var a = s * radial + r;
        var b = nextS * radial + r;
        var c = nextS * radial + nextR;
        var d = s * radial + nextR;
        // Winding chosen so face normals point away from the curve.
        indices.push(a, d, b, b, d, c);
      }
    }

    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }

  function closedCurve(pointAt, count) {
    var points = [];
    for (var i = 0; i < count; i++) {
      points.push(pointAt((i / count) * Math.PI * 2));
    }
    return new THREE.CatmullRomCurve3(points, true, 'centripetal');
  }

  /* ----------------------------------------------------------------------
     Materials — matte glazed ceramic
     ---------------------------------------------------------------------- */
  var boneMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xdccbb1,
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.42,
    clearcoatRoughness: 0.52,
    sheen: 0.45,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xffedd7),
    envMapIntensity: 0.88
  });

  var graphiteMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x1d1a18,
    roughness: 0.35,
    metalness: 0.06,
    clearcoat: 0.6,
    clearcoatRoughness: 0.36,
    envMapIntensity: 0.95
  });

  var clayMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x9c3f25,
    roughness: 0.45,
    metalness: 0.0,
    clearcoat: 0.36,
    clearcoatRoughness: 0.54,
    sheen: 0.25,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xcf805c),
    envMapIntensity: 0.88
  });

  /* ----------------------------------------------------------------------
     The sculpture
     ---------------------------------------------------------------------- */
  var root = new THREE.Group();
  root.rotation.set(0.12, -0.28, -0.04);
  scene.add(root);

  var sculpture = new THREE.Group();
  root.add(sculpture);

  // 1 — Bone knot: a wide, looping trefoil ribbon.
  var knotCurve = closedCurve(function (t) {
    return new THREE.Vector3(
      0.79 * (Math.sin(t) + 1.95 * Math.sin(2 * t)),
      0.73 * (Math.cos(t) - 1.95 * Math.cos(2 * t)),
      0.8 * Math.sin(3 * t + 0.35)
    );
  }, 84);

  var knot = new THREE.Mesh(
    ribbonGeometry(knotCurve, {
      tubularSegments: 320,
      radialSegments: 28,
      width: 0.5,
      thickness: 0.21,
      squareness: 0.5,
      twist: 0.42,
      variation: 0.1,
      thicknessVariation: 0.08,
      phase: 0.6
    }),
    boneMaterial
  );
  knot.rotation.set(0.04, 0.0, -0.1);
  sculpture.add(knot);

  // 2 — Graphite orbit: a broad ring tilted through the knot.
  var orbitCurve = closedCurve(function (t) {
    return new THREE.Vector3(
      2.22 * Math.cos(t),
      1.98 * Math.sin(t),
      0.24 * Math.sin(2 * t)
    );
  }, 36);

  var orbit = new THREE.Mesh(
    ribbonGeometry(orbitCurve, {
      tubularSegments: 240,
      radialSegments: 24,
      width: 0.32,
      thickness: 0.17,
      squareness: 0.52,
      twist: 0.25,
      variation: 0.06,
      thicknessVariation: 0.05,
      phase: 1.4
    }),
    graphiteMaterial
  );
  orbit.rotation.set(1.12, 0.34, 0.58);
  orbit.position.set(0.06, 0.04, 0.0);
  sculpture.add(orbit);

  // 3 — Terracotta loop: a smaller, upright ribbon that ties the forms together.
  var clayCurve = closedCurve(function (t) {
    return new THREE.Vector3(
      1.42 * Math.cos(t),
      1.5 * Math.sin(t) + 0.08 * Math.sin(2 * t),
      0.26 * Math.cos(2 * t)
    );
  }, 32);

  var clayLoop = new THREE.Mesh(
    ribbonGeometry(clayCurve, {
      tubularSegments: 220,
      radialSegments: 22,
      width: 0.29,
      thickness: 0.155,
      squareness: 0.55,
      twist: 0.2,
      variation: 0.07,
      thicknessVariation: 0.05,
      phase: 2.2
    }),
    clayMaterial
  );
  clayLoop.rotation.set(0.5, 1.02, -0.52);
  clayLoop.position.set(0.16, -0.06, 0.22);
  sculpture.add(clayLoop);

  /* ----------------------------------------------------------------------
     Pointer interaction: gentle tilt on hover, drag to turn with inertia.
     ---------------------------------------------------------------------- */
  var pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  var drag = {
    active: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    rotX: 0,
    rotY: 0,
    velX: 0,
    velY: 0
  };

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function onPointerMove(event) {
    var rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    var nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    var ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    pointer.targetX = clamp(nx, -1, 1);
    pointer.targetY = clamp(ny, -1, 1);

    if (drag.active && event.pointerId === drag.pointerId) {
      var dx = event.clientX - drag.lastX;
      var dy = event.clientY - drag.lastY;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      drag.velY = dx * 0.006;
      drag.velX = dy * 0.004;
      drag.rotY = clamp(drag.rotY + drag.velY, -2.6, 2.6);
      drag.rotX = clamp(drag.rotX + drag.velX, -1.0, 1.0);
    }
  }

  function onPointerDown(event) {
    if (event.pointerType === 'touch' || event.button !== 0) return;
    drag.active = true;
    drag.pointerId = event.pointerId;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.velX = 0;
    drag.velY = 0;
    container.classList.add('is-dragging');
    try {
      container.setPointerCapture(event.pointerId);
    } catch (error) { /* no-op */ }
    event.preventDefault();
  }

  function endDrag(event) {
    if (!drag.active) return;
    if (event && event.pointerId !== undefined && event.pointerId !== drag.pointerId) return;
    drag.active = false;
    drag.pointerId = null;
    container.classList.remove('is-dragging');
  }

  function onPointerLeaveWindow() {
    pointer.targetX = 0;
    pointer.targetY = 0;
  }

  if (!prefersReduced) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', endDrag, { passive: true });
    window.addEventListener('pointercancel', endDrag, { passive: true });
    document.addEventListener('mouseleave', onPointerLeaveWindow);
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('dragstart', function (event) { event.preventDefault(); });
  }

  /* ----------------------------------------------------------------------
     Sizing, visibility and render loop
     ---------------------------------------------------------------------- */
  function resize() {
    var width = container.clientWidth || stage.clientWidth || 560;
    var height = container.clientHeight || stage.clientHeight || 600;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    if (prefersReduced) renderStatic();
  }

  var stageVisible = true;

  function renderStatic() {
    // A fixed, well-composed pose for reduced-motion visitors.
    pointer.x = 0;
    pointer.y = 0;
    root.rotation.set(0.12, -0.28, -0.04);
    root.position.y = 0;
    camera.position.set(0, 0.16, 11.4);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }

  var lastTime = 0;
  var elapsed = 0;
  var rafId = null;

  function frame(now) {
    rafId = window.requestAnimationFrame(frame);

    if (!lastTime) lastTime = now;
    var dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    if (!stageVisible || document.hidden) return;

    // Smoothly follow the pointer.
    var ease = 1 - Math.pow(0.001, dt);
    pointer.x += (pointer.targetX - pointer.x) * ease;
    pointer.y += (pointer.targetY - pointer.y) * ease;

    // Inertia when the visitor lets go after a drag.
    if (!drag.active) {
      drag.rotY = clamp(drag.rotY + drag.velY, -2.6, 2.6);
      drag.rotX = clamp(drag.rotX + drag.velX, -1.0, 1.0);
      drag.velY *= Math.pow(0.03, dt);
      drag.velX *= Math.pow(0.03, dt);
    }

    // Base pose + slow, breathing drift + pointer tilt + drag rotation.
    var intro = Math.min(elapsed / 2.4, 1);
    var introEase = 1 - Math.pow(1 - intro, 3);

    root.rotation.x = 0.12 + Math.sin(elapsed * 0.34) * 0.055 - pointer.y * 0.15 + drag.rotX;
    root.rotation.y = -0.28 + Math.sin(elapsed * 0.25) * 0.3 + pointer.x * 0.32 + drag.rotY - (1 - introEase) * 0.45;
    root.rotation.z = -0.04 + Math.sin(elapsed * 0.19) * 0.03;
    root.position.y = Math.sin(elapsed * 0.48) * 0.055;
    root.scale.setScalar(0.94 + introEase * 0.06);

    camera.position.x = pointer.x * 0.24;
    camera.position.y = 0.16 + pointer.y * 0.14;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }

  function start() {
    if (prefersReduced) {
      renderStatic();
      return;
    }
    if (rafId === null) {
      lastTime = 0;
      rafId = window.requestAnimationFrame(frame);
    }
  }

  function stop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  // Initial size + ready state
  resize();
  container.classList.add('is-ready');

  if ('IntersectionObserver' in window) {
    var visibilityObserver = new IntersectionObserver(function (entries) {
      stageVisible = entries[0].isIntersecting;
      if (stageVisible && !prefersReduced) start();
    }, { threshold: 0.02 });
    visibilityObserver.observe(stage);
  }

  if ('ResizeObserver' in window) {
    var resizeObserver = new ResizeObserver(function () { resize(); });
    resizeObserver.observe(container);
  } else {
    window.addEventListener('resize', resize, { passive: true });
  }

  // Pause drawing while the browser tab is hidden (the rAF loop checks this
  // itself; this listener restarts it cleanly when the tab returns).
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      // Keep rAF alive so it resumes instantly; frame() already skips work.
      lastTime = 0;
    } else if (!prefersReduced && stageVisible) {
      lastTime = 0;
      start();
    }
  });

  function onMotionPreferenceChange(event) {
    prefersReduced = event.matches;
    if (prefersReduced) {
      stop();
      renderStatic();
    } else {
      start();
    }
  }
  if (typeof reduceQuery.addEventListener === 'function') {
    reduceQuery.addEventListener('change', onMotionPreferenceChange);
  }

  start();

  // If the GPU context is lost, let the illustrated fallback take over.
  renderer.domElement.addEventListener('webglcontextlost', function (event) {
    event.preventDefault();
    stop();
    useFallback();
  }, false);
})();

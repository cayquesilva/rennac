/* RennaC² · Dicas de Tecnologia — utilitários three.js compartilhados (r128, UMD global THREE). */
(function () {
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function hasWebGL() {
    try {
      const c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) { return false; }
  }

  /* Cria uma cena ligada a um <canvas>. Pausa fora da tela; respeita movimento reduzido. */
  function stage(canvas, opts) {
    opts = opts || {};
    if (!window.THREE || !hasWebGL()) {
      canvas.closest(".stage") && canvas.closest(".stage").classList.add("no-webgl");
      return null;
    }
    const T = THREE;
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(opts.fov || 35, 1, 0.1, 100);
    camera.position.set(0, opts.camY || 0, opts.camZ || 10);
    camera.lookAt(0, opts.lookY || 0, 0);

    scene.add(new T.HemisphereLight(0xcfe8ff, 0x0a1430, 0.9));
    const key = new T.DirectionalLight(0xffffff, 0.9); key.position.set(4, 6, 8); scene.add(key);
    const rim = new T.PointLight(0x00d4ff, 1.4, 30); rim.position.set(-6, 2, -4); scene.add(rim);
    const warm = new T.PointLight(opts.warm || 0x4d94ff, 0.6, 30); warm.position.set(6, -3, 5); scene.add(warm);

    const rig = new T.Group(); scene.add(rig);
    const frames = [];
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    canvas.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      pointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    });
    canvas.addEventListener("pointerleave", () => { pointer.tx = 0; pointer.ty = 0; });

    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      if (opts.fitWidth) { // mantém a largura visível em telas estreitas
        const vFov = (camera.fov * Math.PI) / 180;
        const needH = opts.fitWidth / camera.aspect;
        const dist = Math.max(opts.camZ || 10, needH / 2 / Math.tan(vFov / 2));
        camera.position.z = dist;
      }
      camera.updateProjectionMatrix();
      if (!running) draw(lastT);
    }
    new ResizeObserver(resize).observe(canvas);

    let visible = true, running = false, lastT = opts.restT || 1.2, t0 = performance.now();
    function draw(t) {
      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;
      rig.rotation.y = pointer.x * (opts.tilt || 0.25);
      rig.rotation.x = pointer.y * (opts.tilt || 0.25) * 0.5;
      for (const f of frames) f(t);
      renderer.render(scene, camera);
    }
    function loop() {
      if (!visible || document.hidden) { running = false; return; }
      running = true;
      lastT = (performance.now() - t0) / 1000;
      draw(lastT);
      requestAnimationFrame(loop);
    }
    function start() { if (!running && !reduce) requestAnimationFrame(loop); }
    new IntersectionObserver((es) => {
      visible = es[0].isIntersecting;
      if (visible) start();
    }, { rootMargin: "80px" }).observe(canvas);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });

    const api = {
      T, scene, camera, renderer, rig, pointer, reduce,
      onFrame(fn) { frames.push(fn); return api; },
      redraw() { if (!running) draw(lastT); },
      now() { return reduce ? lastT : (performance.now() - t0) / 1000; },
    };
    setTimeout(() => { resize(); draw(lastT); start(); }, 0);
    return api;
  }

  /* Caixa com cantos arredondados (ExtrudeGeometry), centralizada. */
  function roundedBox(w, h, d, r, seg) {
    const T = THREE;
    r = Math.min(r, w / 2, h / 2);
    const s = new T.Shape(), x = -w / 2 + r, y = -h / 2 + r, iw = w - 2 * r, ih = h - 2 * r;
    s.moveTo(x, y - r);
    s.lineTo(x + iw, y - r); s.quadraticCurveTo(x + iw + r, y - r, x + iw + r, y);
    s.lineTo(x + iw + r, y + ih); s.quadraticCurveTo(x + iw + r, y + ih + r, x + iw, y + ih + r);
    s.lineTo(x, y + ih + r); s.quadraticCurveTo(x - r, y + ih + r, x - r, y + ih);
    s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
    const bev = Math.min(r * 0.5, d * 0.3);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * bev), bevelEnabled: true,
      bevelThickness: bev, bevelSize: bev * 0.6, bevelSegments: seg || 3, curveSegments: 6 });
    g.center();
    return g;
  }

  /* Textura de texto em canvas (para teclas, telas, rótulos). */
  function textTexture(lines, o) {
    o = Object.assign({ w: 256, h: 256, bg: null, color: "#0a1834", font: "700 120px 'Montserrat', 'Inter', sans-serif", align: "center", lh: 1.15 }, o || {});
    const c = document.createElement("canvas"); c.width = o.w; c.height = o.h;
    const x = c.getContext("2d");
    if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, o.w, o.h); }
    if (o.draw) o.draw(x, o);
    x.fillStyle = o.color; x.font = o.font; x.textAlign = o.align; x.textBaseline = "middle";
    lines = [].concat(lines || []);
    const size = parseInt(o.font.match(/(\d+)px/)[1], 10);
    const total = size * o.lh * (lines.length - 1);
    lines.forEach((l, i) => x.fillText(l, o.align === "center" ? o.w / 2 : 24, o.h / 2 - total / 2 + i * size * o.lh));
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4; tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /* Tecla de teclado 3D: corpo + topo com legenda. Devolve grupo com .press(0..1). */
  function keycap(label, o) {
    const T = THREE;
    o = Object.assign({ w: 1, h: 1, color: 0xf3f7fd, base: 0x8d9bb5, accent: 0x00d4ff }, o || {});
    const g = new T.Group();
    const base = new T.Mesh(roundedBox(o.w, o.h, 0.34, 0.16), new T.MeshStandardMaterial({ color: o.base, roughness: 0.7 }));
    base.position.z = -0.12; g.add(base);
    const topMat = new T.MeshStandardMaterial({ color: o.color, roughness: 0.45, emissive: o.accent, emissiveIntensity: 0 });
    const top = new T.Mesh(roundedBox(o.w * 0.92, o.h * 0.9, 0.3, 0.15), topMat);
    top.position.z = 0.08; g.add(top);
    const tw = Math.round(256 * o.w);
    const tex = textTexture(label, { w: tw, h: 256, font: `700 ${label.length > 2 ? 78 : 112}px 'Montserrat', sans-serif` });
    const face = new T.Mesh(new T.PlaneGeometry(o.w * 0.9, o.h * 0.9), new T.MeshBasicMaterial({ map: tex, transparent: true }));
    face.position.z = 0.24; top.add(face);
    g.userData = { top, topMat };
    g.press = (p) => { top.position.z = 0.08 - 0.16 * p; topMat.emissiveIntensity = 0.55 * p; };
    return g;
  }

  /* Pequenos utilitários de animação */
  const ease = {
    outCubic: (p) => 1 - Math.pow(1 - p, 3),
    inOut: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    outBack: (p) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
  };
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  /* Copiar texto (com retorno visual) */
  function copyButton(btn, getText) {
    btn.addEventListener("click", async () => {
      const old = btn.textContent;
      try { await navigator.clipboard.writeText(getText()); btn.textContent = "Copiado ✓"; }
      catch (e) { btn.textContent = "Selecione e copie manualmente"; }
      setTimeout(() => (btn.textContent = old), 2200);
    });
  }

  window.DT = { stage, roundedBox, textTexture, keycap, ease, clamp01, copyButton, reduce };
})();

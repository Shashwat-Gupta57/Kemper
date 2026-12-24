// The 3D keycaps in the opening scene. app.js decides which combo they show and where they sit.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const ULTRA = "#2433FF", WHITE = "#F3F4F8", INK = "#0C0D12";
const GAP = 0.1, HEIGHT = 0.62;

// A keycap: tapered sides, a rounded top edge and a shallow dish, built ring by ring from the bottom to the centre.
function capGeometry(w, d = 1) {
  const CORNER = 10, EDGE = 8, fillet = 0.07, taper = 0.11, dish = 0.05;
  const outline = (hw, hd, r) => {
    const pts = [], centres = [[hw - r, hd - r], [-hw + r, hd - r], [-hw + r, -hd + r], [hw - r, -hd + r]];
    centres.forEach(([cx, cz], q) => {
      for (let i = 0; i <= CORNER; i++) {
        const a = (q + i / CORNER) * Math.PI / 2;
        pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
      }
      const [x0, z0] = pts.at(-1), a = (q + 1) * Math.PI / 2, [nx, nz] = centres[(q + 1) % 4];
      const x1 = nx + Math.cos(a) * r, z1 = nz + Math.sin(a) * r;
      for (let i = 1; i < EDGE; i++) pts.push([x0 + (x1 - x0) * i / EDGE, z0 + (z1 - z0) * i / EDGE]);
    });
    return pts;
  };
  const rings = [], side = HEIGHT - fillet;
  for (let i = 0; i <= 5; i++) {
    const inset = taper * (i / 5);
    rings.push(outline(w / 2 - inset, d / 2 - inset, 0.13 + 0.03 * i / 5).map(([x, z]) => [x, side * i / 5, z]));
  }
  for (let i = 1; i <= 7; i++) {
    const a = i / 7 * Math.PI / 2, inset = taper + fillet * (1 - Math.cos(a));
    rings.push(outline(w / 2 - inset, d / 2 - inset, 0.16 - 0.03 * i / 7).map(([x, z]) => [x, side + fillet * Math.sin(a), z]));
  }
  const rim = rings.at(-1);
  for (let i = 1; i <= 14; i++) {
    const s = 1 - i / 14;
    rings.push(rim.map(([x, , z]) => [x * s, HEIGHT - dish * (1 - s * s), z * s]));
  }
  const n = rim.length, pos = [], uv = [], idx = [];
  rings.forEach(r => r.forEach(([x, y, z]) => { pos.push(x, y, z); uv.push(x / w + 0.5, 0.5 - z / d); }));
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, e = b + n;
      idx.push(a, c, b, b, c, e);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function createKeys(canvas, modNames) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  camera.position.set(0, 0, 12);

  const sun = new THREE.DirectionalLight("#ffffff", 2.1);
  sun.position.set(-4, 7, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 9;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 25 });
  scene.add(sun);

  const board = new THREE.Group();
  scene.add(board);
  // a soft pool of shade under each key
  const shade = (() => {
    const c = document.createElement("canvas"), x = c.getContext("2d");
    c.width = c.height = 256;
    x.filter = "blur(26px)";
    x.fillStyle = INK;
    x.fillRect(62, 62, 132, 132);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false });
  })();
  const glow = new THREE.PointLight(ULTRA, 0, 5, 1.6);
  board.add(glow);

  const textures = new Map();
  function legend(text, w, accent) {
    const id = text + accent;
    if (textures.has(id)) return textures.get(id);
    const c = document.createElement("canvas"), H = 512;
    c.width = H * w; c.height = H;
    const x = c.getContext("2d");
    x.fillStyle = accent ? ULTRA : WHITE;
    x.fillRect(0, 0, c.width, H);
    x.fillStyle = accent ? "#fff" : INK;
    x.textAlign = "center"; x.textBaseline = "middle";
    x.font = `${accent ? 300 : 350} ${accent ? 215 : 118}px Geologica, "Segoe UI", sans-serif`;
    x.fillText(text, c.width / 2, H / 2 + 8);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    textures.set(id, t);
    return t;
  }
  function makeCap(name, text, w, accent) {
    const mat = new THREE.MeshPhysicalMaterial({ map: legend(text, w, accent), roughness: 0.42, clearcoat: 0.22, clearcoatRoughness: 0.35 });
    const mesh = new THREE.Mesh(capGeometry(w), mat);
    mesh.castShadow = mesh.receiveShadow = true;
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.75, 1.85), shade);
    pool.rotation.x = -Math.PI / 2;
    board.add(mesh, pool);
    return { name, w, mesh, pool, x: 0, show: 0, press: 0, pressTo: 0, seed: Math.random() * 6 };
  }
  const caps = [makeCap("Ctrl", "Ctrl", 1.35), makeCap("Alt", modNames.Alt, 1.35), makeCap("Shift", "Shift", 1.75), makeCap("key", "2", 1, true)];
  const key = caps[3];
  let current = "", width = 2.5, w = 1, h = 1, timers = [];

  function layout(now) {
    const on = caps.filter(c => c.on);
    width = on.reduce((s, c) => s + c.w, 0) + GAP * (on.length - 1);
    let x = -width / 2;
    for (const c of on) {
      c.xTo = x + c.w / 2;
      if (now || c.show < 0.02) c.x = c.xTo;
      x += c.w + GAP;
    }
  }
  function press() {
    timers.forEach(clearTimeout);
    timers = [];
    caps.filter(c => c.on).forEach((c, i, all) => {
      timers.push(setTimeout(() => c.pressTo = 1, i * 90));
      timers.push(setTimeout(() => c.pressTo = 0, all.length * 90 + 260));
    });
  }
  return {
    press,
    setCombo(keys) {  // e.g. ["Ctrl", "Alt", "E"]
      const id = keys.join("+");
      if (id === current) return;
      current = id;
      const mods = keys.slice(0, -1);
      caps.forEach(c => c.on = c === key || mods.includes(c.name));
      key.mesh.material.map = legend(keys.at(-1), 1, true);
      layout(false);
      press();
    },
    resize() {
      w = canvas.clientWidth; h = canvas.clientHeight;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    // pose: x, y (0-1 of the canvas), span (keys' width as a share of the canvas), tilt, yaw, roll; k: easing per frame
    render(pose, time, k, still) {
      const vh = 2 * Math.tan(camera.fov * Math.PI / 360) * 12, vw = vh * camera.aspect;
      const size = Math.min(pose.span * vw / width, pose.max * vh);
      board.userData.size = (board.userData.size ?? size) + (size - (board.userData.size ?? size)) * k;
      board.scale.setScalar(board.userData.size);
      board.position.set((pose.x - 0.5) * vw, (0.5 - pose.y) * vh, 0);
      board.rotation.set(pose.tilt, pose.yaw, pose.roll);
      for (const c of caps) {
        c.show += ((c.on ? 1 : 0) - c.show) * k;
        c.x += ((c.xTo ?? 0) - c.x) * k;
        c.press += (c.pressTo - c.press) * Math.min(1, k * 3.2);
        const drift = still ? 0 : Math.sin(time * 0.9 + c.seed) * 0.035;
        c.mesh.visible = c.pool.visible = c.show > 0.01;
        c.pool.position.set(c.x - 0.04, -0.3, 0.2);
        c.pool.scale.setScalar(Math.max(c.show, 0.001));
        c.mesh.scale.setScalar(Math.max(c.show, 0.001));
        c.mesh.position.set(c.x, 0.1 + drift - c.press * 0.24 + (1 - c.show) * 1.6, 0);
      }
      glow.position.set(key.x, 0.05, 0.75);
      glow.intensity = 1.2 + key.press * 16;
      renderer.render(scene, camera);
    },
  };
}

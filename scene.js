/* =========================================================
   Cena 3D do hero: buquê de rosas vermelhas e brancas com
   mosquitinho e solidago, embrulhado em papel branco com borda
   dourada, e pétalas caindo. Tudo procedural (sem GLB).
   ========================================================= */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const COLORS = {
  red: '#a3102a',
  redSheen: '#ff5a72',
  white: '#f6f0e6',
  gold: '#d4a94f',
  green: '#2f5e34',
  greenDeep: '#1f4527',
  solidago: '#e2b72c',
  baby: '#ffffff',
};

/* ---------- Aleatório determinístico (o buquê é sempre igual) ---------- */
function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(size, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---------- Pétala: plano curvado (concha + ponta virada) ---------- */
function petalGeometry(w, h, { curl = 0.9, roll = 0.6, seg = 6 } = {}) {
  const geo = new THREE.PlaneGeometry(w, h, seg, seg);
  geo.translate(0, h / 2, 0);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    const u = x / (w / 2);
    const v = y / h;
    // contorno: estreita na base, arredondada no topo
    const widthK = (0.32 + 0.68 * Math.sin(Math.min(1, v * 1.45) * Math.PI * 0.5))
      * Math.sqrt(Math.max(0.05, 1 - Math.max(0, (v - 0.72) / 0.28) ** 2 * 0.75));
    x *= widthK;
    // concha em volta do miolo e ponta virada para fora
    let z = -curl * u * u * (w * 0.5) * widthK;
    z += roll * Math.max(0, v - 0.55) ** 2 * h * 1.6;
    pos.setXYZ(i, x, y, z);
    // base mais escura que a borda: dá profundidade à rosa
    const shade = 0.42 + 0.58 * Math.pow(v, 0.7);
    colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

// Rosa: camadas de pétalas em espiral (ângulo áureo), as de dentro fechadas
function roseGeometry(lite) {
  const seg = lite ? 4 : 6;
  const layers = [
    { n: 3, r: 0.05, w: 0.15, h: 0.24, tilt: -0.04, roll: 0.0 },
    { n: 4, r: 0.075, w: 0.2, h: 0.26, tilt: 0.06, roll: 0.2 },
    { n: 5, r: 0.1, w: 0.25, h: 0.28, tilt: 0.16, roll: 0.4 },
    { n: 5, r: 0.125, w: 0.3, h: 0.29, tilt: 0.3, roll: 0.65 },
    { n: 6, r: 0.145, w: 0.33, h: 0.28, tilt: 0.52, roll: 0.95 },
  ];
  const parts = [];
  const m = new THREE.Matrix4();
  const rx = new THREE.Matrix4();
  const ry = new THREE.Matrix4();
  const tz = new THREE.Matrix4();
  let angle = 0;
  layers.forEach((L, li) => {
    for (let k = 0; k < L.n; k++) {
      // concha que acompanha o círculo do raio da camada: x²/2r
      const g = petalGeometry(L.w * 1.12, L.h, { curl: Math.min(1.5, L.w / (4 * L.r)) * 0.95, roll: L.roll, seg });
      // camadas internas um pouco mais escuras
      const col = g.attributes.color;
      const dim = 0.72 + 0.28 * (li / (layers.length - 1));
      for (let i = 0; i < col.count; i++) col.setX(i, col.getX(i) * dim), col.setY(i, col.getY(i) * dim), col.setZ(i, col.getZ(i) * dim);
      angle += (Math.PI * 2) / L.n + 0.38;
      rx.makeRotationX(L.tilt);
      tz.makeTranslation(0, -li * 0.03, L.r);
      ry.makeRotationY(angle);
      m.copy(ry).multiply(tz).multiply(rx);
      g.applyMatrix4(m);
      parts.push(g);
    }
  });
  // Miolo fechado (botão) no centro, mais escuro
  const bud = new THREE.LatheGeometry([
    [0.0, -0.02], [0.05, 0.0], [0.075, 0.08], [0.065, 0.16], [0.035, 0.215], [0.0, 0.225],
  ].map(([x, y]) => new THREE.Vector2(x, y)), seg + 4);
  bud.deleteAttribute('uv');
  const bc = new Float32Array(bud.attributes.position.count * 3).fill(0.4);
  bud.setAttribute('color', new THREE.BufferAttribute(bc, 3));
  parts.forEach((p) => p.deleteAttribute('uv'));
  parts.push(bud);
  const geo = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return geo;
}

function leafGeometry(len, wid) {
  const geo = new THREE.PlaneGeometry(wid, len, 2, 8);
  geo.translate(0, len / 2, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const v = pos.getY(i) / len;
    const u = pos.getX(i) / (wid / 2);
    const k = Math.sin(Math.PI * Math.min(1, v * 1.05)) ** 0.8;
    pos.setX(i, pos.getX(i) * k);
    pos.setZ(i, -Math.abs(u) * 0.06 * k + v * v * 0.25 * len * 0.3);
  }
  geo.computeVertexNormals();
  return geo;
}

/* ---------- Papel: painéis de cone com ponta, borda dourada ---------- */
function paperTextures() {
  const S = 512;
  const map = canvasTexture(S, (g, s) => {
    g.fillStyle = '#fbf8f2';
    g.fillRect(0, 0, s, s);
    const rand = mulberry32(3);
    g.globalAlpha = 0.05;
    for (let i = 0; i < 400; i++) {
      g.strokeStyle = rand() > 0.5 ? '#d9cfbf' : '#ffffff';
      g.beginPath();
      const x = rand() * s; const y = rand() * s;
      g.moveTo(x, y); g.lineTo(x + (rand() - 0.5) * 40, y + (rand() - 0.5) * 8);
      g.stroke();
    }
    g.globalAlpha = 1;
    // faixa dourada na borda de cima (v = 1 fica no topo do canvas)
    const grad = g.createLinearGradient(0, 0, s, 0);
    grad.addColorStop(0, '#b98a35'); grad.addColorStop(0.5, '#f0d48c'); grad.addColorStop(1, '#b98a35');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s * 0.045);
    g.fillRect(0, s * 0.065, s, s * 0.008);
  });
  const metal = canvasTexture(S, (g, s) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, s, s);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, s, s * 0.045);
    g.fillRect(0, s * 0.065, s, s * 0.008);
  }, false);
  return { map, metal };
}

function paperPanel({ apexY, topY, peak, rBot, rTop, span, flare = 0.2, seg = 10 }) {
  const geo = new THREE.PlaneGeometry(1, 1, seg, seg);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const s = pos.getX(i) + 0.5; // 0..1 ao longo do ângulo
    const t = pos.getY(i) + 0.5; // 0..1 ao longo da altura
    const edgeTop = topY + peak * (1 - Math.abs(2 * s - 1));
    const y = apexY + (edgeTop - apexY) * t;
    const k = (y - apexY) / (topY - apexY);
    // cone truncado (a base fica aberta para os caules) que abre na boca
    const r = (rBot + (rTop - rBot) * k) * (1 + flare * t * t);
    const a = (s - 0.5) * span;
    pos.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r);
  }
  geo.computeVertexNormals();
  return geo;
}

/* =========================================================
   API pública
   ========================================================= */
export function createBouquetScene(canvas, { isMobile = false, lowPower = false, reducedMotion = false } = {}) {
  const lite = isMobile || lowPower;
  const rand = mulberry32(42);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lite ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  const target = new THREE.Vector3();

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
  scene.environmentIntensity = 0.55;
  roomEnv.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
  pmrem.dispose();

  const textures = [];
  const track = (t) => { textures.push(t); return t; };
  const paperTex = paperTextures();
  track(paperTex.map); track(paperTex.metal);

  /* ---------- Materiais ---------- */
  const Petal = lite ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial;
  const velvet = lite ? {} : { sheen: 1, sheenRoughness: 0.45 };
  const M = {
    red: new Petal({ color: COLORS.red, roughness: 0.62, vertexColors: true, side: THREE.DoubleSide, ...velvet, ...(lite ? {} : { sheenColor: new THREE.Color(COLORS.redSheen) }) }),
    white: new Petal({ color: COLORS.white, roughness: 0.7, vertexColors: true, side: THREE.DoubleSide, ...velvet, ...(lite ? {} : { sheenColor: new THREE.Color('#fff4e8') }) }),
    paper: new THREE.MeshStandardMaterial({ map: paperTex.map, metalnessMap: paperTex.metal, metalness: 1, roughness: 0.55, side: THREE.DoubleSide }),
    stem: new THREE.MeshStandardMaterial({ color: '#4d7a3a', roughness: 0.7 }),
    gold: new THREE.MeshStandardMaterial({ color: COLORS.gold, metalness: 1, roughness: 0.28 }),
    leaf: new THREE.MeshStandardMaterial({ color: COLORS.green, roughness: 0.6, side: THREE.DoubleSide }),
    leafDeep: new THREE.MeshStandardMaterial({ color: COLORS.greenDeep, roughness: 0.65, side: THREE.DoubleSide }),
    baby: new THREE.MeshStandardMaterial({ color: COLORS.baby, roughness: 0.85, emissive: '#fff8ee', emissiveIntensity: 0.18 }),
    solidago: new THREE.MeshStandardMaterial({ color: COLORS.solidago, roughness: 0.75, emissive: '#6b4b00', emissiveIntensity: 0.15 }),
    fall: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.65, side: THREE.DoubleSide }),
  };

  /* ---------- Luzes ---------- */
  scene.add(new THREE.HemisphereLight('#fff6ea', '#d9b9a8', 1.1));
  const key = new THREE.DirectionalLight('#fff1dc', 2.4);
  key.position.set(4, 7, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#ffd0d6', 1.4);
  rim.position.set(-5, 3, -4);
  scene.add(rim);

  /* ---------- Buquê ---------- */
  const bouquet = new THREE.Group(); // gira com o cursor
  const holder = new THREE.Group(); // inclinação e intro
  holder.add(bouquet);
  scene.add(holder);

  const DOME = new THREE.Vector3(0, 0.12, 0); // fundo do arranjo afundado na boca do cone
  const R = 1.22;
  const up = new THREE.Vector3(0, 1, 0);
  const dummy = new THREE.Object3D();
  const dirOn = (polar, az) => new THREE.Vector3(Math.sin(polar) * Math.cos(az), Math.cos(polar), Math.sin(polar) * Math.sin(az));

  // Rosas: 1 no topo, anel de 6 e anel de 8; vermelhas e brancas misturadas
  const roseGeo = roseGeometry(lite);
  const roseSpots = [{ p: 0, a: 0 }];
  for (let i = 0; i < 6; i++) roseSpots.push({ p: 0.55, a: (i / 6) * Math.PI * 2 + 0.3 });
  for (let i = 0; i < 11; i++) roseSpots.push({ p: 1.02, a: (i / 11) * Math.PI * 2 + 0.05 });
  const whiteIdx = new Set([0, 3, 9, 14]);
  const reds = new THREE.InstancedMesh(roseGeo, M.red, roseSpots.length - whiteIdx.size);
  const whites = new THREE.InstancedMesh(roseGeo, M.white, whiteIdx.size);
  let ri = 0; let wi = 0;
  roseSpots.forEach((s, i) => {
    const d = dirOn(s.p, s.a);
    dummy.position.copy(DOME).addScaledVector(d, R * 0.92);
    dummy.quaternion.setFromUnitVectors(up, d);
    dummy.rotateY(rand() * Math.PI * 2);
    dummy.scale.setScalar(1.3 + rand() * 0.2 - (s.p > 1 ? 0.08 : 0));
    dummy.updateMatrix();
    if (whiteIdx.has(i)) whites.setMatrixAt(wi++, dummy.matrix);
    else reds.setMatrixAt(ri++, dummy.matrix);
  });
  bouquet.add(reds, whites);

  // Mosquitinho: muitas florzinhas brancas entre as rosas e na borda
  const babyGeo = new THREE.IcosahedronGeometry(0.03, 0);
  const babyCount = lite ? 420 : 1100;
  const baby = new THREE.InstancedMesh(babyGeo, M.baby, babyCount);
  for (let i = 0; i < babyCount; i++) {
    // aglomerados (cachos): sorteia um centro e espalha em volta
    const cluster = Math.floor(rand() * 40);
    const cp = 0.25 + ((cluster * 0.61803) % 1) * 1.1;
    const ca = cluster * 2.39996;
    const d = dirOn(cp + (rand() - 0.5) * 0.28, ca + (rand() - 0.5) * 0.4);
    dummy.position.copy(DOME).addScaledVector(d, R * (1.02 + rand() * 0.22));
    dummy.quaternion.identity();
    dummy.scale.setScalar(0.6 + rand() * 0.8);
    dummy.updateMatrix();
    baby.setMatrixAt(i, dummy.matrix);
  }
  bouquet.add(baby);

  // Solidago: plumas amarelas saindo do arranjo
  const solGeo = new THREE.IcosahedronGeometry(0.022, 0);
  const plumes = 7;
  const perPlume = lite ? 45 : 90;
  const sol = new THREE.InstancedMesh(solGeo, M.solidago, plumes * perPlume);
  let si = 0;
  for (let p = 0; p < plumes; p++) {
    const base = dirOn(0.75 + rand() * 0.45, (p / plumes) * Math.PI * 2 + 0.5);
    const start = DOME.clone().addScaledVector(base, R * 0.95);
    const dir = base.clone().add(new THREE.Vector3(0, 0.5, 0)).normalize();
    for (let k = 0; k < perPlume; k++) {
      const t = rand();
      dummy.position.copy(start).addScaledVector(dir, t * 0.75);
      dummy.position.x += (rand() - 0.5) * 0.12 * (1 - t * 0.6);
      dummy.position.y += (rand() - 0.5) * 0.12 * (1 - t * 0.6);
      dummy.position.z += (rand() - 0.5) * 0.12 * (1 - t * 0.6);
      dummy.scale.setScalar(0.6 + rand() * 0.7);
      dummy.updateMatrix();
      sol.setMatrixAt(si++, dummy.matrix);
    }
  }
  bouquet.add(sol);

  // Folhas e ramos verdes na borda do papel
  const leafGeo = leafGeometry(0.9, 0.28);
  const leaves = new THREE.InstancedMesh(leafGeo, M.leaf, 12);
  const leaves2 = new THREE.InstancedMesh(leafGeo, M.leafDeep, 8);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + rand() * 0.3;
    const d = dirOn(1.25 + rand() * 0.2, a);
    dummy.position.copy(DOME).addScaledVector(d, R * 0.75);
    dummy.position.y -= 0.15;
    dummy.quaternion.setFromUnitVectors(up, d.clone().add(new THREE.Vector3(0, 0.55, 0)).normalize());
    dummy.rotateY(rand() * Math.PI);
    dummy.scale.setScalar(0.8 + rand() * 0.5);
    dummy.updateMatrix();
    (i % 5 < 3 ? leaves : leaves2).setMatrixAt(i % 5 < 3 ? Math.floor(i / 5) * 3 + (i % 5) : Math.floor(i / 5) * 2 + (i % 5 - 3), dummy.matrix);
  }
  bouquet.add(leaves, leaves2);

  // Miolo verde atrás das flores: os vãos mostram folhagem, não o papel
  const filler = new THREE.Mesh(new THREE.SphereGeometry(R * 0.86, lite ? 16 : 28, lite ? 10 : 16, 0, Math.PI * 2, 0, Math.PI * 0.62), M.leafDeep);
  filler.position.copy(DOME);
  bouquet.add(filler);

  // Caules saindo por baixo do embrulho, presos pela fita
  const stemGeo = new THREE.CylinderGeometry(0.028, 0.024, 1, 6, 1);
  stemGeo.translate(0, -0.5, 0);
  const stemCount = 13;
  const stems = new THREE.InstancedMesh(stemGeo, M.stem, stemCount);
  const STEM_TOP = -1.7;
  for (let i = 0; i < stemCount; i++) {
    const a = i * 2.39996;
    const rr = 0.05 + Math.sqrt(i / stemCount) * 0.17;
    dummy.position.set(Math.cos(a) * rr, STEM_TOP, Math.sin(a) * rr);
    dummy.rotation.set((rand() - 0.5) * 0.12, 0, (rand() - 0.5) * 0.12);
    dummy.scale.set(1, 1.35 + rand() * 0.35, 1);
    dummy.updateMatrix();
    stems.setMatrixAt(i, dummy.matrix);
  }
  dummy.rotation.set(0, 0, 0);
  bouquet.add(stems);

  // Papel: duas camadas brancas com ponta e borda dourada, subindo em volta das flores
  const paperGroup = new THREE.Group();
  const APEX = -2.25;
  const R_BOT = 0.24;
  const panels = 7;
  for (let i = 0; i < panels; i++) {
    const g = paperPanel({ apexY: APEX, topY: 0.45 + rand() * 0.15, peak: 0.55 + rand() * 0.3, rBot: R_BOT, rTop: 1.5, span: 1.45, flare: 0.24, seg: lite ? 6 : 10 });
    const mesh = new THREE.Mesh(g, M.paper);
    mesh.rotation.y = (i / panels) * Math.PI * 2;
    paperGroup.add(mesh);
  }
  for (let i = 0; i < 6; i++) {
    const g = paperPanel({ apexY: APEX + 0.25, topY: 0.7, peak: 0.45, rBot: R_BOT * 0.9, rTop: 1.38, span: 1.5, flare: 0.3, seg: lite ? 5 : 8 });
    const mesh = new THREE.Mesh(g, M.paper);
    mesh.rotation.y = (i / 6) * Math.PI * 2 + 0.45;
    paperGroup.add(mesh);
  }
  // Fita dourada amarrando o embrulho, perto da base
  const ribbonY = -1.95;
  const ribbonR = R_BOT + (1.5 - R_BOT) * ((ribbonY - APEX) / (0.45 - APEX)) + 0.03;
  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(ribbonR, 0.05, 8, lite ? 40 : 72), M.gold);
  ribbon.rotation.x = Math.PI / 2;
  ribbon.position.y = ribbonY;
  ribbon.scale.set(1, 1, 1.6);
  paperGroup.add(ribbon);
  const tailGeo = new THREE.PlaneGeometry(0.11, 0.9, 1, 6);
  tailGeo.translate(0, -0.45, 0);
  const tp = tailGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) tp.setZ(i, Math.sin(tp.getY(i) * 4) * 0.06);
  tailGeo.computeVertexNormals();
  const goldFlat = new THREE.MeshStandardMaterial({ color: COLORS.gold, metalness: 1, roughness: 0.3, side: THREE.DoubleSide });
  M.goldFlat = goldFlat;
  [-0.35, 0.3].forEach((rz) => {
    const tail = new THREE.Mesh(tailGeo, goldFlat);
    tail.position.set(0, ribbonY, ribbonR + 0.03);
    tail.rotation.z = rz;
    paperGroup.add(tail);
  });
  bouquet.add(paperGroup);

  /* ---------- Pétalas caindo ---------- */
  const fallGeo = petalGeometry(0.16, 0.18, { curl: 0.8, roll: 0.3, seg: 3 });
  fallGeo.deleteAttribute('color');
  const fallCount = reducedMotion ? 14 : lite ? 28 : 64;
  const falling = new THREE.InstancedMesh(fallGeo, M.fall, fallCount);
  const fallState = [];
  const cRed = new THREE.Color(COLORS.red).multiplyScalar(1.15);
  const cWhite = new THREE.Color(COLORS.white);
  for (let i = 0; i < fallCount; i++) {
    const s = {
      x: -2.5 + rand() * 8.5,
      y: (rand() - 0.5) * 9,
      z: -3 + rand() * 4.5,
      vy: 0.25 + rand() * 0.35,
      sway: rand() * Math.PI * 2,
      rot: new THREE.Euler(rand() * 6, rand() * 6, rand() * 6),
      spin: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(2.2),
      scale: 0.8 + rand() * 0.8,
    };
    fallState.push(s);
    falling.setColorAt(i, rand() > 0.3 ? cRed : cWhite);
  }
  falling.instanceColor.needsUpdate = true;
  scene.add(falling);

  function placeFalling(dt, boost) {
    for (let i = 0; i < fallCount; i++) {
      const s = fallState[i];
      if (dt > 0) {
        s.y -= s.vy * dt * (1 + boost * 3);
        s.sway += dt * 0.9;
        s.rot.x += s.spin.x * dt; s.rot.y += s.spin.y * dt; s.rot.z += s.spin.z * dt;
        if (s.y < -5) { s.y = 5 + rand() * 1.5; s.x = -2.5 + rand() * 8.5; }
      }
      dummy.position.set(s.x + Math.sin(s.sway) * 0.35, s.y, s.z);
      dummy.rotation.copy(s.rot);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      falling.setMatrixAt(i, dummy.matrix);
    }
    falling.instanceMatrix.needsUpdate = true;
  }
  placeFalling(0, 0);

  /* ---------- Câmera e composição ---------- */
  const rig = { intro: 0 };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let scrollP = 0;
  let distScale = 1;
  let lift = 0;

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (camera.aspect >= 1.05) {
      // Desktop: buquê à direita, texto à esquerda
      camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
      distScale = 1;
      lift = 0;
    } else {
      // Celular: buquê na parte de baixo, abaixo do texto
      // (offset vertical negativo empurra o buquê para baixo do quadro)
      camera.setViewOffset(w, h, 0, -h * (camera.aspect < 0.8 ? 0.2 : 0.14), w, h);
      distScale = Math.min(2.2, 1.0 / camera.aspect);
      lift = 0;
    }
    camera.updateProjectionMatrix();
  }
  resize();

  function updateCamera(time) {
    pointer.sx += (pointer.x - pointer.sx) * 0.05;
    pointer.sy += (pointer.y - pointer.sy) * 0.05;
    const dist = (12.2 + rig.intro * 3 - scrollP * 1.5) * distScale;
    const h = 1.8 + pointer.sy * 0.4 + scrollP * 1.2;
    camera.position.set(Math.sin(0.12) * dist, h, Math.cos(0.12) * dist);
    target.set(0, 0.05 + lift, 0);
    camera.lookAt(target);

    const idle = reducedMotion ? 0 : Math.sin(time * 0.5) * 0.06;
    bouquet.rotation.y = pointer.sx * 0.55 + idle + scrollP * 1.6 + rig.intro * -1.2;
    bouquet.rotation.x = -pointer.sy * 0.12;
    holder.rotation.z = -0.32 + (reducedMotion ? 0 : Math.sin(time * 0.7) * 0.02);
    holder.rotation.x = 0.32;
    holder.position.y = -rig.intro * 1.2 + scrollP * 0.8 + (reducedMotion ? 0 : Math.sin(time * 0.9) * 0.05);
    holder.scale.setScalar(1 - rig.intro * 0.12);
  }

  /* ---------- Loop (chamado pelo ticker do GSAP) ---------- */
  let elapsed = 0;
  function render(dt = 1 / 60) {
    elapsed += dt;
    if (!reducedMotion) placeFalling(dt, scrollP);
    updateCamera(elapsed);
    renderer.render(scene, camera);
  }

  /* ---------- Limpeza ---------- */
  function dispose() {
    scene.traverse((obj) => {
      obj.geometry?.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose());
      }
      if (obj.isInstancedMesh) obj.dispose();
    });
    Object.values(M).forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
    scene.environment?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  return {
    rig,
    render,
    resize,
    dispose,
    setPointer(x, y) { pointer.x = x; pointer.y = y; },
    setScroll(p) { scrollP = p; },
  };
}

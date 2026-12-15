import * as THREE from 'three';
import { getMaterials } from '../shared/materials.js';
import { namedGroup } from '../shared/parts.js';
import { createInstancedBoxes, createInstancedCylinders } from '../shared/post.js';

// PRNG deterministik agar tata letak batu, rumput, dan vegetasi selalu konsisten.
function createRng(seed = 20261214) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let envMaterials = null;

function getEnvMaterials() {
  const base = getMaterials();
  if (!envMaterials) {
    envMaterials = {
      ...base,
      foliagePalm: new THREE.MeshStandardMaterial({ name: 'foliagePalm', color: 0x4b7732, roughness: 0.78, side: THREE.DoubleSide }),
      foliageLontar: new THREE.MeshStandardMaterial({ name: 'foliageLontar', color: 0x5d7d3a, roughness: 0.86, side: THREE.DoubleSide }),
      foliageBanana: new THREE.MeshStandardMaterial({ name: 'foliageBanana', color: 0x628c38, roughness: 0.78, side: THREE.DoubleSide }),
      foliageBamboo: new THREE.MeshStandardMaterial({ name: 'foliageBamboo', color: 0x5c8240, roughness: 0.82, side: THREE.DoubleSide }),
      foliageShrub: new THREE.MeshStandardMaterial({ name: 'foliageShrub', color: 0x456b32, roughness: 0.88 }),
      grassTuft: new THREE.MeshStandardMaterial({ name: 'grassTuft', color: 0x697d3b, roughness: 0.92, side: THREE.DoubleSide }),
      barkPalm: new THREE.MeshStandardMaterial({ name: 'barkPalm', color: 0x6f5a44, roughness: 0.94 }),
      bambooGreen: new THREE.MeshStandardMaterial({ name: 'bambooGreen', color: 0x6e8546, roughness: 0.75 }),
      coconutFruit: new THREE.MeshStandardMaterial({ name: 'coconutFruit', color: 0x6d7b2e, roughness: 0.72 }),
      hillFar: new THREE.MeshStandardMaterial({ name: 'hillFar', color: 0x5b6c46, roughness: 0.98 }),
      torchFlame: new THREE.MeshStandardMaterial({
        name: 'torchFlame', color: 0xffcf6e, emissive: 0xff7b1c, emissiveIntensity: 2.8, roughness: 0.35,
      }),
      torchGlow: new THREE.MeshBasicMaterial({
        name: 'torchGlow', color: 0xff9d3b, transparent: true, opacity: 0.32, depthWrite: false,
      }),
    };
  }
  return envMaterials;
}

// ---------------------------------------------------------------------------
// 1. Jalan setapak batu alam & pelataran tanah padat (menghubungkan 3 rumah)
// ---------------------------------------------------------------------------

function buildPathways(mats, rng) {
  const g = namedGroup('JalanSetapak');

  const dirtMat = mats.earth;
  const pathStrips = [
    // Cabang Barat → tangga depan Bale Tani (x = -8.75, z = 0)
    { position: [-4.4, 0.008, 0], size: [8.8, 0.016, 1.75] },
    // Cabang Utara → tangga depan Bale Bonder (x = 0, z = -5.98)
    { position: [0, 0.008, -3.0], size: [1.9, 0.016, 6.0] },
    // Cabang Timur → tangga & batur depan Bale Lumbung (x = +9.30, z = 0)
    { position: [4.65, 0.008, 0], size: [9.3, 0.016, 1.75] },
    // Jalur masuk Selatan dari gerbang dusun menuju pelataran tengah
    { position: [0, 0.008, 7.2], size: [2.25, 0.016, 14.4] },
  ];
  const dirtMesh = createInstancedBoxes(pathStrips, dirtMat);
  dirtMesh.name = 'LandasanJalan';
  g.add(dirtMesh);

  const plazaGeo = new THREE.CylinderGeometry(3.5, 3.65, 0.018, 28);
  const plaza = new THREE.Mesh(plazaGeo, dirtMat);
  plaza.name = 'PelataranTengah';
  plaza.position.set(0, 0.009, 0);
  plaza.receiveShadow = true;
  g.add(plaza);

  const stoneGeo = new THREE.CylinderGeometry(1, 1.08, 1, 7);
  const stones = [];
  const pushStone = (x, z, rx, rz, h, yaw) => {
    stones.push({ x, y: h / 2 + 0.006, z, rx, rz, h, yaw });
  };

  const laySteppingPath = (x0, z0, x1, z1, width = 1.25, step = 0.52) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const ux = dx / len;
    const uz = dz / len;
    const px = -uz;
    const pz = ux;
    const count = Math.floor(len / step);
    for (let i = 0; i <= count; i++) {
      const t = i * step;
      const cx = x0 + ux * t;
      const cz = z0 + uz * t;
      const cols = i % 2 === 0 ? [-0.3 * width, 0.25 * width] : [-0.15 * width, 0.34 * width];
      for (const off of cols) {
        pushStone(
          cx + px * off + (rng() - 0.5) * 0.14,
          cz + pz * off + (rng() - 0.5) * 0.14,
          0.22 + rng() * 0.14,
          0.18 + rng() * 0.12,
          0.028 + rng() * 0.015,
          rng() * Math.PI * 2,
        );
      }
      if (i % 2 === 0) {
        for (const s of [-1, 1]) {
          pushStone(
            cx + px * s * (width * 0.62) + (rng() - 0.5) * 0.06,
            cz + pz * s * (width * 0.62) + (rng() - 0.5) * 0.06,
            0.12 + rng() * 0.07,
            0.1 + rng() * 0.06,
            0.055 + rng() * 0.03,
            rng() * Math.PI * 2,
          );
        }
      }
    }
  };

  laySteppingPath(-3.3, 0, -8.65, 0, 1.35, 0.52); // ke Bale Tani
  laySteppingPath(0, -3.3, 0, -5.85, 1.45, 0.5); // ke tangga depan Bale Bonder
  laySteppingPath(3.3, 0, 9.15, 0, 1.35, 0.52); // ke Bale Lumbung
  laySteppingPath(0, 3.3, 0, 13.8, 1.75, 0.56); // jalur masuk Selatan

  for (const [ringR, n, sz] of [[0.8, 6, 0.3], [1.9, 14, 0.34], [3.0, 24, 0.3], [3.45, 36, 0.15]]) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rng() * 0.12;
      const r = ringR + (rng() - 0.5) * 0.1;
      pushStone(
        Math.cos(a) * r,
        Math.sin(a) * r,
        sz * (0.85 + rng() * 0.35),
        sz * (0.75 + rng() * 0.35),
        ringR > 2.9 ? 0.065 : 0.028,
        a + rng() * 0.5,
      );
    }
  }
  pushStone(0, 0, 0.42, 0.42, 0.032, 0.2);

  const stoneInst = new THREE.InstancedMesh(stoneGeo, mats.stone, stones.length);
  stoneInst.name = 'BatuJalan';
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const col = new THREE.Color();
  stones.forEach((s, i) => {
    q.setFromAxisAngle(up, s.yaw);
    m.compose(pos.set(s.x, s.y, s.z), q, scl.set(s.rx, s.h, s.rz));
    stoneInst.setMatrixAt(i, m);
    const shade = 0.84 + rng() * 0.3;
    stoneInst.setColorAt(i, col.setRGB(shade, shade * 0.98, shade * 0.94));
  });
  stoneInst.instanceMatrix.needsUpdate = true;
  if (stoneInst.instanceColor) stoneInst.instanceColor.needsUpdate = true;
  stoneInst.receiveShadow = true;
  stoneInst.castShadow = true;
  g.add(stoneInst);

  return g;
}

// ---------------------------------------------------------------------------
// 2. Elemen pemukiman kecil Suku Sasak (pagar batu/bambu, gapura, lesung, obor)
// ---------------------------------------------------------------------------

function buildSettlementFeatures(mats) {
  const g = namedGroup('ElemenPemukiman');
  const lights = [];

  const X_OUT = 17.6;
  const Z_BACK = -19.2;
  const Z_FRONT = 11.2;
  const GATE_HALF = 2.5;

  const stoneCurbs = [
    { position: [0, 0.16, Z_BACK], size: [2 * X_OUT + 0.4, 0.32, 0.38] },
    { position: [-X_OUT, 0.16, (Z_BACK + Z_FRONT) / 2], size: [0.38, 0.32, Z_FRONT - Z_BACK] },
    { position: [X_OUT, 0.16, (Z_BACK + Z_FRONT) / 2], size: [0.38, 0.32, Z_FRONT - Z_BACK] },
    { position: [-(X_OUT + GATE_HALF) / 2, 0.16, Z_FRONT], size: [X_OUT - GATE_HALF, 0.32, 0.38] },
    { position: [(X_OUT + GATE_HALF) / 2, 0.16, Z_FRONT], size: [X_OUT - GATE_HALF, 0.32, 0.38] },
  ];
  const curbMesh = createInstancedBoxes(stoneCurbs, mats.stone);
  curbMesh.name = 'TanggulBatuPagar';
  g.add(curbMesh);

  const fencePosts = [];
  const fenceRails = [];
  const addFenceRun = (x0, z0, x1, z1, height = 0.9) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const nPosts = Math.max(2, Math.round(len / 1.4) + 1);
    for (let i = 0; i < nPosts; i++) {
      const t = i / (nPosts - 1);
      fencePosts.push({
        position: [x0 + dx * t, 0.3 + height / 2, z0 + dz * t],
        radius: 0.038,
        length: height,
      });
    }
    for (const ry of [0.55, 0.3 + height - 0.12]) {
      fenceRails.push({
        position: [(x0 + x1) / 2, ry, (z0 + z1) / 2],
        radius: 0.025,
        length: len,
        direction: [dx, 0, dz],
      });
    }
  };
  addFenceRun(-X_OUT, Z_BACK, X_OUT, Z_BACK, 0.92);
  addFenceRun(-X_OUT, Z_BACK, -X_OUT, Z_FRONT, 0.85);
  addFenceRun(X_OUT, Z_BACK, X_OUT, Z_FRONT, 0.85);
  addFenceRun(-X_OUT, Z_FRONT, -GATE_HALF, Z_FRONT, 0.72);
  addFenceRun(GATE_HALF, Z_FRONT, X_OUT, Z_FRONT, 0.72);

  g.add(createInstancedCylinders(fencePosts, mats.bamboo));
  g.add(createInstancedCylinders(fenceRails, mats.bamboo));

  const gatePosts = [
    { position: [-GATE_HALF, 0.65, Z_FRONT], radius: 0.11, length: 1.3 },
    { position: [GATE_HALF, 0.65, Z_FRONT], radius: 0.11, length: 1.3 },
  ];
  g.add(createInstancedCylinders(gatePosts, mats.woodDark));
  g.add(createInstancedBoxes([
    { position: [-GATE_HALF, 0.25, Z_FRONT], size: [0.55, 0.5, 0.55] },
    { position: [GATE_HALF, 0.25, Z_FRONT], size: [0.55, 0.5, 0.55] },
  ], mats.stone));

  // Sudut Lesung & Alu (alat penumbuk padi komunal Sasak).
  const lesungGroup = namedGroup('LesungKomunal');
  lesungGroup.position.set(-7.6, 0, -7.2);
  lesungGroup.rotation.y = Math.PI / 5;
  const pad = createInstancedBoxes([{ position: [0, 0.02, 0], size: [2.2, 0.04, 1.4] }], mats.stone);
  const trough = createInstancedBoxes([
    { position: [0, 0.19, 0], size: [1.55, 0.26, 0.42] },
    { position: [-0.55, 0.08, 0], size: [0.18, 0.12, 0.36] },
    { position: [0.55, 0.08, 0], size: [0.18, 0.12, 0.36] },
  ], mats.wood);
  const hollow = createInstancedBoxes([{ position: [0, 0.325, 0], size: [1.1, 0.02, 0.24] }], mats.woodDark);
  const pestles = createInstancedCylinders([
    { position: [0.42, 0.52, 0.18], radius: 0.026, length: 1.25, direction: [0.45, 0.85, 0.22] },
    { position: [-0.36, 0.46, -0.14], radius: 0.024, length: 1.18, direction: [-0.38, 0.88, -0.18] },
  ], mats.wood);
  const tray = createInstancedCylinders([{ position: [-0.82, 0.06, 0.35], radius: 0.28, length: 0.03 }], mats.bamboo);
  const jar = new THREE.Mesh(
    new THREE.LatheGeometry([
      new THREE.Vector2(0, 0), new THREE.Vector2(0.14, 0.02), new THREE.Vector2(0.23, 0.22),
      new THREE.Vector2(0.19, 0.4), new THREE.Vector2(0.12, 0.48), new THREE.Vector2(0.14, 0.52),
      new THREE.Vector2(0.122, 0.522), new THREE.Vector2(0.104, 0.48), new THREE.Vector2(0.165, 0.38),
      new THREE.Vector2(0.2, 0.22), new THREE.Vector2(0.12, 0.03), new THREE.Vector2(0, 0.03),
    ], 16),
    mats.clay,
  );
  jar.position.set(0.88, 0.04, -0.28);
  jar.castShadow = jar.receiveShadow = true;
  lesungGroup.add(pad, trough, hollow, pestles, tray, jar);
  g.add(lesungGroup);

  // Sudut kerajinan & kayu bakar di dekat Bale Lumbung.
  const craftGroup = namedGroup('SudutKerajinan');
  craftGroup.position.set(8.0, 0, -7.0);
  craftGroup.rotation.y = -Math.PI / 6;
  const rackBoxes = createInstancedBoxes([
    { position: [0, 0.02, 0], size: [1.9, 0.04, 1.3] },
    { position: [0, 0.36, 0], size: [1.25, 0.04, 0.58] },
    { position: [-0.52, 0.18, 0], size: [0.07, 0.32, 0.48] },
    { position: [0.52, 0.18, 0], size: [0.07, 0.32, 0.48] },
  ], mats.wood);
  const logs = [];
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    logs.push({
      position: [-0.55 + col * 0.095, 0.1 + row * 0.085, 0.45],
      radius: 0.045,
      length: 0.72,
      direction: [0, 0, 1],
    });
  }
  const baskets = createInstancedCylinders([
    { position: [-0.25, 0.5, 0], radius: 0.18, length: 0.24 },
    { position: [0.22, 0.47, 0.04], radius: 0.15, length: 0.18 },
    ...logs,
  ], mats.bamboo);
  craftGroup.add(rackBoxes, baskets);
  g.add(craftGroup);

  // Obor bambu penerang halaman di gerbang dan persimpangan jalur.
  const torchCoords = [
    [-1.75, Z_FRONT - 0.6], [1.75, Z_FRONT - 0.6],
    [-3.1, 3.2], [3.1, 3.2],
    [-3.1, -3.7], [3.1, -3.7],
  ];
  const torchStalks = [];
  const torchCups = [];
  const torchFlames = [];
  const torchHalos = [];
  for (const [tx, tz] of torchCoords) {
    torchStalks.push({ position: [tx, 0.65, tz], radius: 0.032, length: 1.3 });
    torchCups.push({ position: [tx, 1.32, tz], radius: 0.055, length: 0.14 });
    torchFlames.push({ position: [tx, 1.46, tz], radius: 0.042, length: 0.16 });
    torchHalos.push([tx, 1.48, tz]);
    const pt = new THREE.PointLight(0xff9442, 0, 14, 1.4);
    pt.position.set(tx, 1.62, tz);
    pt.castShadow = false;
    g.add(pt);
    lights.push(pt);
  }
  const haloGeo = new THREE.SphereGeometry(0.16, 10, 8);
  const haloMesh = new THREE.InstancedMesh(haloGeo, mats.torchGlow, torchHalos.length);
  const hm = new THREE.Matrix4();
  torchHalos.forEach(([hx, hy, hz], i) => {
    hm.makeTranslation(hx, hy, hz);
    haloMesh.setMatrixAt(i, hm);
  });
  haloMesh.instanceMatrix.needsUpdate = true;
  haloMesh.name = 'CahayaObor';

  g.add(
    createInstancedCylinders(torchStalks, mats.bamboo),
    createInstancedCylinders(torchCups, mats.woodDark),
    createInstancedCylinders(torchFlames, mats.torchFlame),
    haloMesh,
  );

  return { group: g, lights, haloMesh };
}

// ---------------------------------------------------------------------------
// 3. Vegetasi khas NTB / Lombok (Lontar, Kelapa, Pisang, Bambu, Semak, Rumput)
// ---------------------------------------------------------------------------

function addLontarTree(parent, mats, x, z, height, leanX, leanZ, rng) {
  const tree = namedGroup('PohonLontar');
  tree.position.set(x, 0, z);

  const segs = 7;
  const trunkItems = [];
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const nx = leanX * t1 * t1;
    const ny = height * t1;
    const nz = leanZ * t1 * t1;
    const dx = nx - cx;
    const dy = ny - cy;
    const dz = nz - cz;
    trunkItems.push({
      position: [(cx + nx) / 2, (cy + ny) / 2, (cz + nz) / 2],
      radius: 0.22 * (1 - 0.38 * t0),
      length: Math.hypot(dx, dy, dz) + 0.04,
      direction: [dx, dy, dz],
    });
    cx = nx; cy = ny; cz = nz;
  }
  tree.add(createInstancedCylinders(trunkItems, mats.barkPalm));

  const crown = namedGroup('MahkotaLontar');
  crown.position.set(cx, cy, cz);
  const fanGeo = new THREE.ConeGeometry(0.68, 1.65, 5);
  fanGeo.scale(1, 1, 0.14);
  const nFronds = 14;
  const frondMesh = new THREE.InstancedMesh(fanGeo, mats.foliageLontar, nFronds);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  for (let i = 0; i < nFronds; i++) {
    const ring = i < 6 ? 0 : 1;
    const a = (i / (ring === 0 ? 6 : 8)) * Math.PI * 2 + ring * 0.4 + rng() * 0.2;
    const pitch = ring === 0 ? 0.55 + rng() * 0.2 : 1.05 + rng() * 0.25;
    e.set(pitch, a, 0, 'YXZ');
    q.setFromEuler(e);
    const dir = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    p.copy(dir).multiplyScalar(0.85);
    m.compose(p, q, s.set(1, 1, 1));
    frondMesh.setMatrixAt(i, m);
  }
  frondMesh.instanceMatrix.needsUpdate = true;
  frondMesh.castShadow = frondMesh.receiveShadow = true;
  crown.add(frondMesh);

  const fruits = createInstancedCylinders([
    { position: [0.18, -0.22, 0.12], radius: 0.11, length: 0.22 },
    { position: [-0.16, -0.25, -0.14], radius: 0.11, length: 0.22 },
  ], mats.woodDark);
  crown.add(fruits);

  tree.add(crown);
  parent.add(tree);
}

let coconutFrondGeometry = null;

/** Pelepah kelapa low-poly: bilah melengkung lancip berlipat-V selaras dengan pohon Lontar & Pisang. */
function getCoconutFrondGeometry() {
  if (coconutFrondGeometry) return coconutFrondGeometry;
  const positions = [];
  const pushTri = (a, b, c) => positions.push(...a, ...b, ...c);

  const L = 2.55;
  const archY = (t) => 0.48 * t - 1.12 * t * t;
  const stops = [
    [0.0, 0.03, 0.0],
    [0.24, 0.32, 0.07],
    [0.54, 0.38, 0.08],
    [0.82, 0.22, 0.04],
    [1.0, 0.0, 0.0],
  ];

  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, w0, r0] = stops[i];
    const [t1, w1, r1] = stops[i + 1];
    const y0 = archY(t0);
    const y1 = archY(t1);
    const z0 = t0 * L;
    const z1 = t1 * L;
    const c0 = [0, y0 + r0, z0];
    const c1 = [0, y1 + r1, z1];
    const l0 = [-w0, y0 - r0 * 0.5, z0];
    const l1 = [-w1, y1 - r1 * 0.5, z1];
    const rP0 = [w0, y0 - r0 * 0.5, z0];
    const rP1 = [w1, y1 - r1 * 0.5, z1];

    if (w1 > 0) {
      pushTri(c0, l0, l1);
      pushTri(c0, l1, c1);
      pushTri(c0, rP1, rP0);
      pushTri(c0, c1, rP1);
    } else {
      pushTri(c0, l0, c1);
      pushTri(c0, c1, rP0);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  coconutFrondGeometry = g;
  return g;
}

function addCoconutTree(parent, mats, x, z, height, curveX, curveZ, rng) {
  const tree = namedGroup('PohonKelapa');
  tree.position.set(x, 0, z);

  const segs = 8;
  const trunkItems = [];
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const nx = curveX * Math.pow(t1, 1.5);
    const ny = height * t1;
    const nz = curveZ * Math.pow(t1, 1.5);
    const dx = nx - cx;
    const dy = ny - cy;
    const dz = nz - cz;
    trunkItems.push({
      position: [(cx + nx) / 2, (cy + ny) / 2, (cz + nz) / 2],
      radius: 0.17 * (1 - 0.35 * t0),
      length: Math.hypot(dx, dy, dz) + 0.05,
      direction: [dx, dy, dz],
    });
    cx = nx; cy = ny; cz = nz;
  }
  tree.add(createInstancedCylinders(trunkItems, mats.barkPalm));

  const crown = namedGroup('MahkotaKelapa');
  crown.position.set(cx, cy, cz);
  const frondGeo = getCoconutFrondGeometry();
  const nFronds = 10;
  const mesh = new THREE.InstancedMesh(frondGeo, mats.foliagePalm, nFronds);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  for (let i = 0; i < nFronds; i++) {
    const upper = i < 4;
    const count = upper ? 4 : 6;
    const idx = upper ? i : i - 4;
    const yaw = (idx / count) * Math.PI * 2 + (upper ? 0.4 : 0) + (rng() - 0.5) * 0.25;
    const pitch = upper ? -0.35 + rng() * 0.18 : 0.06 + rng() * 0.2;
    const roll = (rng() - 0.5) * 0.16;
    e.set(pitch, yaw, roll, 'YXZ');
    q.setFromEuler(e);
    const scale = (upper ? 0.85 : 1.02) + rng() * 0.12;
    m.compose(p.set(0, upper ? 0.05 : -0.04, 0), q, s.set(scale, scale, scale));
    mesh.setMatrixAt(i, m);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = mesh.receiveShadow = true;
  crown.add(mesh);

  const nutGeo = new THREE.DodecahedronGeometry(0.115, 0);
  nutGeo.scale(0.95, 1.15, 0.95);
  const nuts = new THREE.InstancedMesh(nutGeo, mats.coconutFruit, 3);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    m.makeTranslation(Math.cos(a) * 0.15, -0.18 - (i % 2) * 0.04, Math.sin(a) * 0.15);
    nuts.setMatrixAt(i, m);
  }
  nuts.instanceMatrix.needsUpdate = true;
  nuts.castShadow = true;
  crown.add(nuts);

  tree.add(crown);
  parent.add(tree);
}

function addBananaClump(parent, mats, x, z, rng) {
  const clump = namedGroup('RumpunPisang');
  clump.position.set(x, 0, z);
  const stems = [];
  const leafGeo = new THREE.PlaneGeometry(0.46, 1.45, 1, 3);
  const pos = leafGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) + 0.725) / 1.45;
    pos.setZ(i, -0.25 * t * t);
  }
  leafGeo.computeVertexNormals();

  const leaves = [];
  const count = 3;
  for (let s = 0; s < count; s++) {
    const a0 = (s / count) * Math.PI * 2 + rng() * 0.6;
    const r0 = 0.16 + rng() * 0.16;
    const sx = Math.cos(a0) * r0;
    const sz = Math.sin(a0) * r0;
    const h = 1.6 + rng() * 0.85;
    stems.push({ position: [sx, h / 2, sz], radius: 0.065 + rng() * 0.025, length: h });
    const nLeaves = 5;
    for (let k = 0; k < nLeaves; k++) {
      leaves.push({ sx, sy: h - 0.1 + rng() * 0.15, sz, yaw: a0 + (k / nLeaves) * Math.PI * 2, pitch: 0.65 + rng() * 0.5 });
    }
  }
  clump.add(createInstancedCylinders(stems, mats.bambooGreen));

  const leafMesh = new THREE.InstancedMesh(leafGeo, mats.foliageBanana, leaves.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const scl = new THREE.Vector3(1, 1, 1);
  leaves.forEach((l, i) => {
    e.set(l.pitch, l.yaw, 0, 'YXZ');
    q.setFromEuler(e);
    const dir = new THREE.Vector3(0, 0.7, 0).applyQuaternion(q);
    p.set(l.sx + dir.x, l.sy + dir.y * 0.5, l.sz + dir.z);
    m.compose(p, q, scl);
    leafMesh.setMatrixAt(i, m);
  });
  leafMesh.instanceMatrix.needsUpdate = true;
  leafMesh.castShadow = leafMesh.receiveShadow = true;
  clump.add(leafMesh);
  parent.add(clump);
}

function addBambooClump(parent, mats, x, z, rng) {
  const clump = namedGroup('RumpunBambu');
  clump.position.set(x, 0, z);
  const culms = [];
  const tufts = [];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.4;
    const r = 0.18 + rng() * 0.35;
    const h = 4.2 + rng() * 2.2;
    const lean = 0.14 + rng() * 0.16;
    const dx = Math.cos(a) * lean;
    const dz = Math.sin(a) * lean;
    culms.push({
      position: [Math.cos(a) * r + dx * 0.5, h / 2, Math.sin(a) * r + dz * 0.5],
      radius: 0.042 + rng() * 0.015,
      length: h,
      direction: [dx, h, dz],
    });
    tufts.push([Math.cos(a) * r + dx, h - 0.15, Math.sin(a) * r + dz, 0.6 + rng() * 0.3]);
  }
  clump.add(createInstancedCylinders(culms, mats.bambooGreen));

  const tuftGeo = new THREE.DodecahedronGeometry(0.5, 0);
  const tuftMesh = new THREE.InstancedMesh(tuftGeo, mats.foliageBamboo, tufts.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  tufts.forEach(([tx, ty, tz, sc], i) => {
    m.compose(p.set(tx, ty, tz), q, s.set(sc * 1.2, sc * 0.8, sc * 1.2));
    tuftMesh.setMatrixAt(i, m);
  });
  tuftMesh.instanceMatrix.needsUpdate = true;
  tuftMesh.castShadow = tuftMesh.receiveShadow = true;
  clump.add(tuftMesh);
  parent.add(clump);
}

function buildShrubsAndGrass(mats, rng) {
  const g = namedGroup('SemakDanRumput');

  const shrubCoords = [
    [-16.2, 10.2, 1.0], [-11.8, 10.3, 0.8], [-5.6, 10.4, 0.72],
    [5.8, 10.4, 0.75], [12.0, 10.3, 0.85], [16.1, 10.2, 1.0],
    [-16.5, -4.5, 0.95], [-16.4, 4.8, 0.85],
    [16.4, -4.6, 0.95], [16.5, 4.6, 0.88],
    [-6.6, -17.8, 1.05], [6.8, -17.8, 1.0],
  ];
  const shrubGeo = new THREE.DodecahedronGeometry(0.55, 1);
  const shrubMesh = new THREE.InstancedMesh(shrubGeo, mats.foliageShrub, shrubCoords.length * 3);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const col = new THREE.Color();
  let idx = 0;
  for (const [sx, sz, scale] of shrubCoords) {
    for (let k = 0; k < 3; k++) {
      const ox = (rng() - 0.5) * 0.65 * scale;
      const oz = (rng() - 0.5) * 0.65 * scale;
      const r = scale * (0.65 + rng() * 0.45);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * Math.PI * 2);
      m.compose(p.set(sx + ox, r * 0.34, sz + oz), q, s.set(r * 1.15, r * 0.72, r * 1.1));
      shrubMesh.setMatrixAt(idx, m);
      const shade = 0.85 + rng() * 0.3;
      shrubMesh.setColorAt(idx, col.setRGB(shade, shade * 1.05, shade * 0.9));
      idx++;
    }
  }
  shrubMesh.instanceMatrix.needsUpdate = true;
  if (shrubMesh.instanceColor) shrubMesh.instanceColor.needsUpdate = true;
  shrubMesh.castShadow = shrubMesh.receiveShadow = true;
  g.add(shrubMesh);

  const bladeGeo = new THREE.ConeGeometry(0.055, 0.44, 3);
  bladeGeo.translate(0, 0.22, 0);
  const tufts = [];

  const inClearZone = (x, z) => {
    if (Math.hypot(x, z) < 4.1) return true;
    if (Math.abs(z) < 1.45 && x > -9.2 && x < 9.6) return true;
    if (Math.abs(x) < 1.6 && z > -7.2 && z < 14.5) return true;
    if (x > -15.6 && x < -7.6 && Math.abs(z) < 5.2) return true; // Bale Tani
    if (Math.abs(x) < 6.2 && z > -17.4 && z < -5.2) return true; // Bale Bonder
    if (x > 7.8 && x < 15.0 && Math.abs(z) < 3.4) return true; // Bale Lumbung
    if (Math.hypot(x + 7.6, z + 7.2) < 1.8) return true;
    if (Math.hypot(x - 8.0, z + 7.0) < 1.7) return true;
    return false;
  };

  for (let i = 0; i < 460; i++) {
    const cx = (rng() - 0.5) * 52;
    const cz = (rng() - 0.5) * 50 - 2;
    if (inClearZone(cx, cz)) continue;
    const blades = 3 + Math.floor(rng() * 3);
    for (let b = 0; b < blades; b++) {
      tufts.push({
        x: cx + (rng() - 0.5) * 0.35,
        z: cz + (rng() - 0.5) * 0.35,
        h: 0.65 + rng() * 0.85,
        tiltX: (rng() - 0.5) * 0.45,
        tiltZ: (rng() - 0.5) * 0.45,
        yaw: rng() * Math.PI * 2,
      });
    }
  }

  const grassMesh = new THREE.InstancedMesh(bladeGeo, mats.grassTuft, tufts.length);
  const e = new THREE.Euler();
  tufts.forEach((t, i) => {
    e.set(t.tiltX, t.yaw, t.tiltZ, 'YXZ');
    q.setFromEuler(e);
    m.compose(p.set(t.x, 0, t.z), q, s.set(1, t.h, 1));
    grassMesh.setMatrixAt(i, m);
    const shade = 0.8 + rng() * 0.38;
    grassMesh.setColorAt(i, col.setRGB(shade, shade * 1.04, shade * 0.88));
  });
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  grassMesh.receiveShadow = true;
  g.add(grassMesh);

  return g;
}

function buildDistantHills(mats, rng) {
  const g = namedGroup('PerbukitanLombok');
  const hillGeo = new THREE.ConeGeometry(1, 1, 7);
  const count = 18;
  const hills = new THREE.InstancedMesh(hillGeo, mats.hillFar, count);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.18;
    const dist = 85 + rng() * 45;
    const radius = 24 + rng() * 22;
    const h = 8 + rng() * 14;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * Math.PI);
    m.compose(p.set(Math.cos(a) * dist, h * 0.35 - 1, Math.sin(a) * dist), q, s.set(radius, h, radius * (0.7 + rng() * 0.5)));
    hills.setMatrixAt(i, m);
  }
  hills.instanceMatrix.needsUpdate = true;
  g.add(hills);
  return g;
}

/**
 * Bangun dekorasi pemukiman Sasak, jalan setapak batu, dan vegetasi khas NTB di sekitar desa.
 * @returns {{ group: THREE.Group, updateTimeOfDay(sunIntensity: number) }}
 */
export function buildSettlementDecorations() {
  const rng = createRng(20261214);
  const mats = getEnvMaterials();
  const root = namedGroup('LingkunganDesa');

  root.add(buildPathways(mats, rng));
  const settlement = buildSettlementFeatures(mats);
  root.add(settlement.group);

  const trees = namedGroup('PepohonanNTB');
  addLontarTree(trees, mats, -18.8, -16.2, 9.6, 0.4, -0.22, rng);
  addLontarTree(trees, mats, 18.8, -14.8, 10.2, -0.35, -0.25, rng);
  addLontarTree(trees, mats, 19.4, 7.6, 8.8, 0.25, 0.3, rng);
  addLontarTree(trees, mats, -19.8, -5.8, 8.4, -0.22, 0.15, rng);
  addLontarTree(trees, mats, 10.4, -20.8, 9.4, 0.15, -0.3, rng);

  addCoconutTree(trees, mats, -19.2, 8.2, 8.2, -1.0, 0.65, rng);
  addCoconutTree(trees, mats, 17.8, -19.6, 8.8, 0.85, -0.75, rng);
  addCoconutTree(trees, mats, -10.2, -20.6, 7.9, -0.55, -0.85, rng);
  addCoconutTree(trees, mats, 19.2, -3.2, 7.6, 0.95, 0.22, rng);

  addBananaClump(trees, mats, -16.4, -7.2, rng);
  addBananaClump(trees, mats, 16.0, 6.8, rng);
  addBananaClump(trees, mats, -16.0, 7.0, rng);
  addBananaClump(trees, mats, 16.0, -7.8, rng);

  addBambooClump(trees, mats, -14.8, -18.2, rng);
  addBambooClump(trees, mats, 14.8, -18.4, rng);
  addBambooClump(trees, mats, -18.6, 2.2, rng);
  addBambooClump(trees, mats, 18.5, 2.2, rng);

  root.add(trees);
  root.add(buildShrubsAndGrass(mats, rng));
  root.add(buildDistantHills(mats, rng));

  return {
    group: root,
    updateTimeOfDay(sunIntensity) {
      const dusk = Math.max(0, Math.min(1, (1.3 - sunIntensity) / 1.3));
      for (const l of settlement.lights) l.intensity = dusk * 12;
      mats.torchFlame.emissiveIntensity = 0.8 + dusk * 3.8;
      mats.torchGlow.opacity = dusk * 0.48;
      settlement.haloMesh.visible = dusk > 0.05;
    },
  };
}

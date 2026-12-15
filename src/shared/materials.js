import * as THREE from 'three';

// Material bersama (dibuat sekali). Tahap ini: warna polos; tekstur CC0 ditambahkan oleh loadTextures.
const COLORS = {
  thatch: 0xc9a25a,
  thatchUnder: 0x7a5a32,
  bamboo: 0xc8a46e,
  plaster: 0xe8e0cc,
  wood: 0x7a5230,
  woodDark: 0x3e2a18,
  ground: 0x6f7d45,
  earth: 0x8a6a4a, // tanah liat (lantai interior)
  stone: 0x77736c,
  clay: 0x9c5a3c, // tanah liat terakota (tempayan, tungku)
  sootClay: 0x2e2724, // tanah liat hitam berjelaga (periuk, wajan)
  cloth: 0x7a2e2a, // kain tenun Sasak (kasur)
  skin: 0xe3d3b0, // membran kulit kambing (rampeng gendang)
  leather: 0x6b4a2e, // tali kulit (jangat, wangkis)
  iron: 0x746c62, // besi (gong beleq, kempur); dibuat cukup terang agar terbaca di ruangan remang
  bronze: 0x6a4e26, // perunggu (reyong, petuk)
  ember: 0x3a1a0a, // bara tungku (menyala sendiri lewat EMISSIVE)
};

// Bahan yang menyala sendiri: [warna, intensitas]. Tanpa tekstur; tetap terlihat di siang hari.
const EMISSIVE = { ember: [0xff5a14, 2] };

// Kekasaran selain 0,9 (default). Besi gong sedikit mengilap supaya lampu ruangan memberi kilap di muka dan pencon.
const ROUGHNESS = { iron: 0.45 };
// Benda putar terbuka (periuk, tempayan, bakul bambu, gong): bagian dalamnya harus terlihat dari segala sudut.
const DOUBLE_SIDED = new Set(['bamboo', 'clay', 'sootClay', 'iron', 'bronze']);

let materials = null;

/** @returns {{ thatch, thatchUnder, bamboo, plaster, wood, woodDark, ground, earth, stone, clay, sootClay, cloth, skin, leather, iron, bronze, ember }} MeshStandardMaterial bersama */
export function getMaterials() {
  if (!materials) {
    materials = {};
    for (const [name, color] of Object.entries(COLORS)) {
      materials[name] = new THREE.MeshStandardMaterial({ name, color, roughness: ROUGHNESS[name] ?? 0.9, metalness: 0,
        side: DOUBLE_SIDED.has(name) ? THREE.DoubleSide : THREE.FrontSide });
      const glow = EMISSIVE[name];
      if (glow) { materials[name].emissive.setHex(glow[0]); materials[name].emissiveIntensity = glow[1]; }
    }
  }
  return materials;
}

/**
 * Tekstur CC0 per slot (sumber: reference/README.md §E). tileSize = meter per satu ulangan tekstur;
 * UV geometri sudah dalam meter. null = tidak ada tekstur, tetap warna polos.
 */
export const TEXTURE_SETS = {
  thatch: { dir: 'textures/thatch', maps: ['color', 'normal', 'roughness'], tileSize: 1.5 },
  bamboo: { dir: 'textures/bamboo', maps: ['color', 'normal', 'roughness'], tileSize: 1.7 },
  plaster: { dir: 'textures/plaster', maps: ['color', 'normal', 'roughness'], tileSize: 3.0 },
  wood: { dir: 'textures/wood', maps: ['color', 'normal', 'roughness'], tileSize: 0.5 },
  ground: { dir: 'textures/ground', maps: ['color', 'normal', 'roughness'], tileSize: 2.0 },
  stone: { dir: 'textures/stone', maps: ['color', 'normal', 'roughness'], tileSize: 2.0 },
};

// Material yang memakai tekstur slot lain, dengan warna tint (dikalikan dengan tekstur) agar lebih gelap.
const SLOT_MATERIALS = {
  thatch: [['thatch', 0xffffff], ['thatchUnder', 0x8a7660]],
  bamboo: [['bamboo', 0xffffff]],
  plaster: [['plaster', 0xffffff]],
  wood: [['wood', 0xffffff], ['woodDark', 0x5a4838]],
  ground: [['ground', 0xffffff], ['earth', 0xb08a66]],
  stone: [['stone', 0xffffff]],
};

const MAP_PROPS = { color: 'map', normal: 'normalMap', roughness: 'roughnessMap' };

/**
 * Muat tekstur CC0 ke material bersama. Tidak pernah melempar: peta yang gagal dimuat dilewati dan material
 * tetap berwarna polos. Jangan di-await sebelum render pertama.
 */
export async function loadTextures(
  mats,
  { baseUrl = import.meta.env?.BASE_URL ?? './', loader = new THREE.TextureLoader(), anisotropy = 1 } = {},
) {
  const jobs = [];
  for (const [slot, set] of Object.entries(TEXTURE_SETS)) {
    if (!set) continue;
    for (const kind of set.maps) {
      jobs.push(
        loader.loadAsync(`${baseUrl}${set.dir}/${kind}.jpg`).then(
          (tex) => {
            tex.colorSpace = kind === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
            tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(1 / set.tileSize, 1 / set.tileSize);
            tex.anisotropy = anisotropy;
            tex.needsUpdate = true;
            for (const [name, tint] of SLOT_MATERIALS[slot]) {
              const m = mats[name];
              if (!m) continue;
              m[MAP_PROPS[kind]] = tex;
              if (kind === 'color') m.color.setHex(tint);
              if (kind === 'roughness') m.roughness = 1;
              m.needsUpdate = true;
            }
          },
          () => {}, // gagal → tetap warna polos (tanpa error di konsol)
        ),
      );
    }
  }
  await Promise.all(jobs);
}

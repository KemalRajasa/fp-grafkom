import * as THREE from 'three';
import { namedGroup } from '../../shared/parts.js';
import { createInstancedBoxes, createInstancedCylinders } from '../../shared/post.js';
import { getPartInfo } from '../../content/konten.js';
import { interiorLayout, FLOOR_LIFT } from './interiorLayout.js';
import { buildGendang } from './gendangBeleq.js';

const NAMA = 'Bale Bonder';
const info = (id) => getPartInfo(NAMA, id);

function buildFloor({ footprint, plinth, wall }, mats) {
  const width = footprint.side - 2 * (wall.recess + wall.thickness);
  const geometry = new THREE.PlaneGeometry(width, width);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width, uv.getY(i) * width); // UV dalam meter
  const floor = new THREE.Mesh(geometry, mats.stone);
  floor.name = 'Lantai';
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = plinth.height + FLOOR_LIFT;
  floor.receiveShadow = true;
  return floor;
}

function buildPemantok(L, p, mats) {
  const data = info('pemantok');
  const g = namedGroup('Pemantok');
  g.userData = { ...data };
  const sticks = createInstancedCylinders(L.pemantok.map((m) => m.stick), mats.wood, data);
  sticks.name = 'GagangPemantok';
  const geometry = new THREE.SphereGeometry(p.interior.pemantok.ballRadius, 16, 12);
  const balls = new THREE.InstancedMesh(geometry, mats.woodDark, L.pemantok.length);
  const m = new THREE.Matrix4();
  L.pemantok.forEach((it, i) => balls.setMatrixAt(i, m.makeTranslation(...it.ball)));
  balls.instanceMatrix.needsUpdate = true;
  balls.computeBoundingBox();
  balls.computeBoundingSphere();
  balls.castShadow = balls.receiveShadow = true;
  balls.name = 'BolaPemantok';
  balls.userData = { ...data };
  g.add(sticks, balls);
  return g;
}

/** Lantai, penyangga, sepasang gendang beleq (mame dan nine), dan dua pemantok di lantai depannya. */
export function buildInterior(p, mats) {
  const g = namedGroup('Interior');
  const L = interiorLayout(p);

  g.add(buildFloor(p, mats));
  const saddles = createInstancedBoxes(L.saddles, mats.wood, info('penyangga-gendang'));
  saddles.name = 'Penyangga';
  g.add(saddles);
  for (const drum of L.drums) g.add(buildGendang(drum, p.interior.gendang, mats, info(drum.id)));
  g.add(buildPemantok(L, p, mats));
  return g;
}

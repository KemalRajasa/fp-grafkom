// Tata letak interior Bale Bonder (fungsi murni): sepasang gendang beleq di penyangga, dua pemantok, gantungan dengan gong beleq dan kempur, dan dua pemukul gong.
export const FLOOR_LIFT = 0.005; // Bukan ukuran desain.

/**
 * @returns {{ floorY, innerHalf,
 *   drums: Array<{ id, name, center: number[], radius, outerRadius, length, ring }>,  // [mame, nine]
 *   saddles: Array<{position:number[], size:number[]}>,  // mame kiri, mame kanan, nine kiri, nine kanan
 *   pemantok: Array<{ stick: {position, radius, length, direction}, ball: number[] }>,  // [mame, nine]
 *   gantungan: { posts: Box[2], beam: Box, feet: Box[2] },  // Box = {position, size}; tiang kiri, kanan
 *   gongs: Array<{ id, name, back: number[], radius, depth, penconRadius, penconHeight, ropes: Cyl[2] }>,  // [gong-beleq, kempur]; back = pusat bibir sisi belakang, gong menghadap +Z
 *   pemantokGong: Array<{ stick: Cyl, head: number[] }>,  // [gong, kempur]
 *   baleReyong: Box[2],  // [bale 1 (dekat gendang; reyong 1–2), bale 2 (reyong 3–4)]
 *   reyongs: Array<{ base: number[], radius, depth, penconRadius, penconHeight }>,  // 4, urut reyong 1..4; base = pusat bibir bawah, sumbu +Y
 *   petuk: { base: number[], radius, depth, penconRadius, penconHeight },
 *   tabuh: Array<{ stick: Cyl, wrap: Cyl }>,  // [bale 1, bale 2, petuk]
 *   meja: { top: Box, legs: Box[4] },  // meja kenceng di dinding kiri, depan petuk
 *   cymbals: Array<{ id: 'kenceng'|'rincik', base: number[], radius, bossRadius, rise, bossHeight }> }}  // base = pusat bibir lempeng di atas daun meja, tonjolan +Y; per baris belakang→depan (kenceng lalu rincik), kiri (−X) lalu kanan
 */
export function interiorLayout(p) {
  const { footprint, plinth, wall, interior: { gendang: g, penyangga: s, pemantok: m, gong, gantungan: t, pemantokGong: mg, reyong, petuk: pk, baleReyong: b, tabuh: tb, kenceng, rincik, meja: mj } } = p;
  const floorY = plinth.height + FLOOR_LIFT;
  const innerHalf = footprint.side / 2 - wall.recess - wall.thickness;
  const defs = [
    { id: 'gendang-mame', name: 'GendangMame', sign: -1, diameter: g.diameter.mame },
    { id: 'gendang-nine', name: 'GendangNine', sign: 1, diameter: g.diameter.nine },
  ];
  const outer = defs.map((d) => d.diameter / 2 + g.ring);
  const maxOuter = Math.max(...outer);
  const z = -innerHalf + s.wallGap + maxOuter;

  const drums = defs.map((d, i) => ({
    id: d.id, name: d.name,
    center: [d.sign * (g.length / 2 + g.gap / 2), floorY + s.clearance + outer[i], z],
    radius: d.diameter / 2, outerRadius: outer[i], length: g.length, ring: g.ring,
  }));

  const saddles = drums.flatMap((d) => {
    const top = d.center[1] - d.radius;
    return [-1, 1].map((side) => ({
      position: [d.center[0] + side * (g.length / 2 - s.inset), (floorY + top) / 2, z],
      size: [s.width, top - floorY, s.depth],
    }));
  });

  const pemantok = drums.map((d) => ({
    stick: { position: [d.center[0], floorY + m.ballRadius, z + maxOuter + m.frontGap], radius: m.radius, length: m.length, direction: [1, 0, 0] },
    ball: [d.center[0] + m.length / 2, floorY + m.ballRadius, z + maxOuter + m.frontGap],
  }));

  // Gantungan gong di kanan gendang nine, menempel dinding belakang.
  const q = t.post;
  const gongDefs = [
    { id: 'gong-beleq', name: 'GongBeleq', ...gong.beleq },
    { id: 'kempur', name: 'Kempur', ...gong.kempur },
  ];
  const maxDepth = Math.max(...gongDefs.map((d) => d.depth));
  const zBack = -innerHalf + t.wallGap;
  const zf = zBack + maxDepth / 2;
  const nineEnd = drums[1].center[0] + g.length / 2;
  const leftX = nineEnd + t.gendangGap + q / 2;
  let cursor = leftX + q / 2 + t.gap;
  const gongX = gongDefs.map((d) => {
    const cx = cursor + d.diameter / 2;
    cursor = cx + d.diameter / 2 + t.gap;
    return cx;
  });
  const rightX = cursor + q / 2;
  const centersY = gongDefs.map((d) => floorY + t.clearance + d.diameter / 2);
  const gongTop = Math.max(...gongDefs.map((d, i) => centersY[i] + d.diameter / 2));
  const beamY = gongTop + t.topGap + q / 2;
  const footTop = floorY + q;
  const postH = beamY + q / 2 - footTop;
  const mkPost = (x) => ({ position: [x, footTop + postH / 2, zf], size: [q, postH, q] });
  const mkFoot = (x) => ({ position: [x, floorY + q / 2, zBack + t.footLength / 2], size: [q, q, t.footLength] });
  const gantungan = {
    posts: [mkPost(leftX), mkPost(rightX)],
    beam: { position: [(leftX + rightX) / 2, beamY, zf], size: [rightX - leftX + q, q, q] },
    feet: [mkFoot(leftX), mkFoot(rightX)],
  };

  const beamBottom = beamY - q / 2;
  const gongs = gongDefs.map((d, i) => {
    const R = d.diameter / 2;
    const lip = centersY[i] + Math.sqrt(R * R - t.ropeOffset * t.ropeOffset);
    const rope = (dx) => ({ position: [gongX[i] + dx, (lip + beamBottom) / 2, zf], radius: t.ropeRadius, length: beamBottom - lip, direction: [0, 1, 0] });
    return {
      id: d.id, name: d.name, back: [gongX[i], centersY[i], zBack], radius: R, depth: d.depth,
      penconRadius: d.pencon / 2, penconHeight: gong.penconHeight, ropes: [rope(-t.ropeOffset), rope(t.ropeOffset)],
    };
  });

  const mgY = floorY + mg.headRadius;
  const mgZ = zBack + maxDepth + gong.penconHeight + mg.frontGap;
  const pemantokGong = gongX.map((cx) => ({
    stick: { position: [cx, mgY, mgZ], radius: mg.radius, length: mg.length, direction: [1, 0, 0] },
    head: [cx + mg.length / 2, mgY, mgZ],
  }));

  // Bale reyong dan petuk di kiri gendang mame, menempel dinding belakang. Dari kanan ke kiri: bale 1, bale 2, petuk.
  const diam = reyong.sizes.map((x) => x.diameter);
  const boxW = Math.max(...diam) + 2 * b.margin;
  const rZ = -innerHalf + b.wallGap + boxW / 2;
  const boxTop = floorY + b.height;
  const mameEnd = drums[0].center[0] - g.length / 2;
  let edge = mameEnd - b.gendangGap; // ujung kanan bale berikutnya
  const baleReyong = [];
  const reyongs = [];
  for (const [i, j] of [[0, 1], [2, 3]]) {
    const len = diam[i] + diam[j] + 3 * b.gap;
    baleReyong.push({ position: [edge - len / 2, floorY + b.height / 2, rZ], size: [len, b.height, boxW] });
    let x = edge - b.gap;
    for (const k of [i, j]) {
      const r = reyong.sizes[k];
      reyongs.push({
        base: [x - r.diameter / 2, boxTop, rZ], radius: r.diameter / 2, depth: r.depth,
        penconRadius: r.pencon / 2, penconHeight: reyong.penconHeight,
      });
      x -= r.diameter + b.gap;
    }
    edge -= len + b.between;
  }
  const petukRight = edge + b.between - pk.gap; // ujung kiri bale 2 − petuk.gap
  const petukLayout = {
    base: [petukRight - pk.diameter / 2, floorY, rZ], radius: pk.diameter / 2, depth: pk.depth,
    penconRadius: pk.pencon / 2, penconHeight: pk.penconHeight,
  };
  const tabuhZ = Math.max(rZ + boxW / 2, rZ + pk.diameter / 2) + tb.frontGap;
  const tabuhY = floorY + tb.wrapRadius;
  const tabuh = [baleReyong[0].position[0], baleReyong[1].position[0], petukLayout.base[0]].map((cx) => ({
    stick: { position: [cx, tabuhY, tabuhZ], radius: tb.radius, length: tb.length, direction: [1, 0, 0] },
    wrap: { position: [cx + tb.length / 2 - tb.wrapLength / 2, tabuhY, tabuhZ], radius: tb.wrapRadius, length: tb.wrapLength, direction: [1, 0, 0] },
  }));

  // Meja kenceng di dinding kiri, di depan petuk dan tabuhnya.
  const rows = [
    ...Array.from({ length: kenceng.pairs }, () => ({ id: 'kenceng', ...kenceng })),
    ...Array.from({ length: rincik.pairs }, () => ({ id: 'rincik', ...rincik })),
  ];
  const mejaW = 2 * Math.max(kenceng.diameter, rincik.diameter) + 3 * mj.gap;
  const mejaL = rows.reduce((n, r) => n + r.diameter, 0) + (rows.length + 1) * mj.gap;
  const mejaLeft = -innerHalf + mj.wallGap;
  const mejaX = mejaLeft + mejaW / 2;
  const petukFront = petukLayout.base[2] + petukLayout.radius;
  const tabuhFront = tabuh[2].stick.position[2] + tb.wrapRadius;
  const mejaBack = Math.max(petukFront, tabuhFront) + mj.backGap;
  const mejaTopY = floorY + mj.height;
  const meja = {
    top: { position: [mejaX, mejaTopY - mj.top / 2, mejaBack + mejaL / 2], size: [mejaW, mj.top, mejaL] },
    legs: [-1, 1].flatMap((sx) => [-1, 1].map((sz) => ({
      position: [mejaX + sx * (mejaW / 2 - mj.leg / 2), floorY + (mj.height - mj.top) / 2, mejaBack + mejaL / 2 + sz * (mejaL / 2 - mj.leg / 2)],
      size: [mj.leg, mj.height - mj.top, mj.leg],
    }))),
  };
  const cymbals = [];
  let rowZ = mejaBack + mj.gap;
  for (const r of rows) {
    const cz = rowZ + r.diameter / 2;
    for (const sx of [-1, 1]) {
      cymbals.push({
        id: r.id, base: [mejaX + sx * (r.diameter / 2 + mj.gap / 2), mejaTopY, cz],
        radius: r.diameter / 2, bossRadius: r.boss / 2, rise: r.rise, bossHeight: r.bossHeight,
      });
    }
    rowZ += r.diameter + mj.gap;
  }

  return { floorY, innerHalf, drums, saddles, pemantok, gantungan, gongs, pemantokGong, baleReyong, reyongs, petuk: petukLayout, tabuh, meja, cymbals };
}

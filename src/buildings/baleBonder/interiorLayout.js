// Tata letak interior Bale Bonder (fungsi murni): sepasang gendang beleq di penyangga, dan dua pemantok.
export const FLOOR_LIFT = 0.005; // Bukan ukuran desain.

/**
 * @returns {{ floorY, innerHalf,
 *   drums: Array<{ id, name, center: number[], radius, outerRadius, length, ring }>,  // [mame, nine]
 *   saddles: Array<{position:number[], size:number[]}>,  // mame kiri, mame kanan, nine kiri, nine kanan
 *   pemantok: Array<{ stick: {position, radius, length, direction}, ball: number[] }> }}  // [mame, nine]
 */
export function interiorLayout(p) {
  const { footprint, plinth, wall, interior: { gendang: g, penyangga: s, pemantok: m } } = p;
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

  return { floorY, innerHalf, drums, saddles, pemantok };
}

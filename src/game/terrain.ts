/**
 * Deterministic procedural terrain & height math for the expanded Nepal Valley open world.
 * Includes Durbar Square, Asan Market, Stupa Hill, Lumbini Lotus Pond, Pokhara Phewa Lake
 * with Tal Barahi Island, Patan Terraces, Chitwan Jungle Reserve, Upper Mustang Canyon,
 * and Sagarmatha Pass — all sharing this single ground-truth height function.
 */

export const VALLEY_PLAYABLE_RADIUS = 132;
export const TERRAIN_SIZE = 400;
export const RIVER_WATER_Y = 0.85;
export const POND_WATER_Y = 1.25;
export const POND_CENTER = { x: -36, z: 42 };
export const POND_RADIUS = 8.8;

// Pokhara Phewa Lake & central Tal Barahi Island
export const LAKE_CENTER = { x: -74, z: 0 };
export const LAKE_RADIUS = 18.2;
export const LAKE_WATER_Y = 1.05;
export const ISLAND_RADIUS = 6.2;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hash2(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uz);
}

export function fbm(x: number, z: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, z * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return sum;
}

/** X centerline of the winding glacial river flowing North -> South. */
export function riverCenterX(z: number): number {
  return 23 + Math.sin(z * 0.036 + 0.35) * 5.2 + Math.cos(z * 0.017) * 2.5;
}

export function riverHalfWidth(z: number): number {
  return 4.6 + Math.sin(z * 0.07) * 0.7;
}

export interface BridgeDef {
  x: number;
  z: number;
  width: number;
  depth: number;
  deckY: number;
  archHeight: number;
}

export const BRIDGES: BridgeDef[] = [
  { x: riverCenterX(8), z: 8, width: 14.5, depth: 3.6, deckY: 2.35, archHeight: 1.05 },
  { x: riverCenterX(-34), z: -34, width: 14.0, depth: 3.4, deckY: 2.85, archHeight: 0.95 },
];

export function getBridgeSurfaceY(x: number, z: number): number | null {
  for (const b of BRIDGES) {
    const dx = Math.abs(x - b.x);
    const dz = Math.abs(z - b.z);
    if (dx <= b.width * 0.5 && dz <= b.depth * 0.5 + 0.35) {
      const t = dx / (b.width * 0.5);
      const arch = (1 - t * t) * b.archHeight;
      return b.deckY + arch;
    }
  }
  return null;
}

/** Raw terrain height before bridges (used by ground mesh & prop grounding). */
export function terrainHeightAt(x: number, z: number): number {
  // Base gentle valley roll
  let h = 1.9 + (fbm(x * 0.018 + 3.1, z * 0.018 + 1.7, 4) - 0.5) * 2.4;

  // Rise subtly toward northern mountain foothills
  const northSlope = smoothstep(-10, -108, z);
  h += northSlope * 6.5;

  // Subtle rise on far east hillsides for rice terrace drama
  const eastHill = smoothstep(26, 76, x) * (1 - smoothstep(22, 46, z));
  h += eastHill * 3.8;

  // Quantize mild terrace steps in the Patan agricultural zone
  if (x > 26 && x < 72 && z > -24 && z < 38) {
    const terraceBlend =
      smoothstep(26, 33, x) *
      (1 - smoothstep(64, 72, x)) *
      smoothstep(-24, -15, z) *
      (1 - smoothstep(30, 38, z));
    const stepSize = 1.15;
    const stepped = Math.round(h / stepSize) * stepSize;
    h = lerp(h, stepped, terraceBlend * 0.62);
  }

  // ---- Heritage Flat Plateaus (smoothstepped blending) ----

  // 1. Kathmandu Durbar Courtyard
  const dDurbar = Math.hypot(x - 0, z - 22);
  h = lerp(h, 2.0, 1 - smoothstep(18, 33, dDurbar));

  // 2. Asan Heritage Market Bazaar (directly South of Durbar Square)
  const dAsan = Math.hypot(x + 2, z - 58);
  h = lerp(h, 1.95, 1 - smoothstep(14, 24, dAsan));

  // 3. Swayambhu / Boudha Great Stupa Hill
  const dStupa = Math.hypot(x + 44, z + 26);
  const stupaHill = 1 - smoothstep(17, 36, dStupa);
  h = lerp(h, 8.8, stupaHill);

  // Smooth ramp up from SE trail toward Stupa Hill
  const rampT = clamp((-(x + 28) * 0.72 + -(z + 8) * 0.69) / 21, 0, 1);
  const rampPerp = Math.abs(-(x + 28) * 0.69 + (z + 8) * 0.72);
  if (rampT > 0 && rampT < 1 && rampPerp < 5.5) {
    const blend = (1 - smoothstep(2.2, 5.5, rampPerp)) * Math.sin(rampT * Math.PI);
    const rampY = lerp(2.15, 8.8, smoothstep(0.05, 0.95, rampT));
    h = lerp(h, rampY, blend * 0.88);
  }

  // 4. Lumbini Lotus Peace Garden & reflecting pond
  const dLumbini = Math.hypot(x - POND_CENTER.x, z - POND_CENTER.z);
  h = lerp(h, 1.72, 1 - smoothstep(16, 26, dLumbini));
  if (dLumbini < POND_RADIUS + 2.5) {
    const pondCarve = 1 - smoothstep(POND_RADIUS - 2.6, POND_RADIUS + 1.2, dLumbini);
    h = lerp(h, 0.45, pondCarve);
  }

  // 5. Pokhara Phewa Lake basin & central Tal Barahi Island
  const dLake = Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z);
  if (dLake < LAKE_RADIUS + 11) {
    const shoreFlat = 1 - smoothstep(LAKE_RADIUS + 1.2, LAKE_RADIUS + 11, dLake);
    h = lerp(h, 1.85, shoreFlat);
    if (dLake < LAKE_RADIUS + 2.0) {
      const basinCarve = 1 - smoothstep(LAKE_RADIUS - 3.5, LAKE_RADIUS + 1.6, dLake);
      h = lerp(h, -0.35, basinCarve);
    }
    if (dLake < ISLAND_RADIUS + 2.2) {
      const islandRise = 1 - smoothstep(ISLAND_RADIUS - 1.6, ISLAND_RADIUS + 2.1, dLake);
      h = lerp(h, 1.9, islandRise);
    }
  }

  // 6. Patan Village Hamlet Courtyard
  const dPatan = Math.hypot(x - 48, z - 10);
  h = lerp(h, 3.25, 1 - smoothstep(10, 19, dPatan));

  // 7. Chitwan Subtropical Rhino Sanctuary (SE flat lush Terai meadow)
  const dChitwan = Math.hypot(x - 78, z - 48);
  h = lerp(h, 1.65, 1 - smoothstep(21, 34, dChitwan));

  // 8. Bhaktapur Hilltop Pottery Shrine
  const dShrine = Math.hypot(x - 46, z + 38);
  h = lerp(h, 5.4, 1 - smoothstep(10, 20, dShrine));

  // 9. Upper Mustang Red Canyon Plateau (NW elevated desert shelf)
  const dMustang = Math.hypot(x + 58, z + 80);
  h = lerp(h, 9.6, 1 - smoothstep(17, 30, dMustang));

  // Gentle trail climbing from Stupa NW to Upper Mustang
  const mTrailX = lerp(-44, -58, smoothstep(-32, -74, z));
  if (z < -30 && z > -78) {
    const md = Math.abs(x - mTrailX);
    if (md < 6.5) {
      const mb = (1 - smoothstep(2.4, 6.5, md)) * smoothstep(-30, -40, z) * (1 - smoothstep(-68, -78, z));
      h = lerp(h, lerp(8.8, 9.6, smoothstep(-34, -74, z)), mb * 0.72);
    }
  }

  // 10. Sagarmatha Lookout Base Camp Ridge
  const dCamp = Math.hypot(x - 8, z + 68);
  h = lerp(h, 11.4, 1 - smoothstep(13, 27, dCamp));

  // Gentle trail spine climbing north to Sagarmatha Lookout
  const trailX = 6 + Math.sin(z * 0.06) * 5;
  const distTrail = Math.abs(x - trailX);
  if (z < 2 && z > -70 && distTrail < 7.5) {
    const tNorth = smoothstep(0, -68, z);
    const trailTarget = lerp(2.1, 11.4, tNorth);
    const blend = (1 - smoothstep(2.6, 7.5, distTrail)) * smoothstep(2, -10, z);
    h = lerp(h, trailTarget, blend * 0.72);
  }

  // Carve the glacial Bagmati-inspired river channel
  const rx = riverCenterX(z);
  const distRiver = Math.abs(x - rx);
  const rw = riverHalfWidth(z);
  const riverMask = 1 - smoothstep(rw - 1.4, rw + 4.4, distRiver);
  const riverFloor = -0.35 + (fbm(x * 0.09, z * 0.09, 2) - 0.5) * 0.25;
  if (riverMask > 0 && dStupa > 20 && dCamp > 20 && dMustang > 20) {
    h = lerp(h, riverFloor, riverMask);
  }

  // Natural outer valley ridge bowl beyond playable zone
  const distCenter = Math.hypot(x, z * 0.96);
  if (distCenter > 118) {
    const ring = smoothstep(118, 198, distCenter);
    const ridgeNoise = fbm(x * 0.024 + 11.2, z * 0.024 + 4.7, 4);
    const dirNorthBoost = 1 + smoothstep(-25, -165, z) * 1.15;
    h += Math.pow(ring, 1.5) * (24 + ridgeNoise * 44) * dirNorthBoost;
  }

  return h;
}

/** Walkable height including arched bridges over the river. */
export function walkableHeightAt(x: number, z: number): number {
  const th = terrainHeightAt(x, z);
  const by = getBridgeSurfaceY(x, z);
  if (by !== null) {
    return Math.max(th, by);
  }
  return th;
}

export function isOnBridge(x: number, z: number): boolean {
  return getBridgeSurfaceY(x, z) !== null;
}

export function isInPhewaLake(x: number, z: number): boolean {
  const d = Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z);
  return d < LAKE_RADIUS - 0.8 && d > ISLAND_RADIUS + 0.3;
}

export function isNearPath(x: number, z: number): boolean {
  // South Durbar main approach & plaza ring
  if (Math.hypot(x, z - 22) < 15.5) return true;
  // Path south straight into Asan Heritage Market
  if (Math.abs(x + 0.5) < 3.8 && z >= 20 && z <= 64) return true;
  if (Math.hypot(x + 2, z - 58) < 13.5) return true;
  // Path from Durbar to Bridge 1 & Patan
  if (Math.abs(z - (8 + (22 - 8) * smoothstep(24, 2, x))) < 2.8 && x > -2 && x < 48) return true;
  // Path from Patan SE to Chitwan Jungle Reserve
  const dChitwanLine = Math.abs((x - 48) * 0.78 - (z - 12) * 0.62);
  if (dChitwanLine < 3.0 && x >= 44 && x <= 78 && z >= 10 && z <= 50) return true;
  // Path from Durbar to Lumbini Garden
  if (Math.abs(z - (26 + (-x) * 0.42)) < 2.7 && x <= 0 && x >= -32) return true;
  // Path from Lumbini NW to Phewa Lake Dock
  if (Math.abs(x + 48) < 2.8 && z >= -2 && z <= 42) return true;
  // Path from Durbar NW to Stupa Hill
  const dStupaLine = Math.abs((x + 6) * 0.65 + (z - 14) * 0.76);
  if (dStupaLine < 3.0 && x < 0 && x > -42 && z < 20 && z > -24) return true;
  // Path from Stupa Hill west to Phewa Lake Dock
  if (Math.abs(z + 2 + (x + 54) * 0.8) < 2.6 && x >= -56 && x <= -38 && z >= -26 && z <= 4) return true;
  // Trail from Stupa Hill NW to Upper Mustang
  if (z <= -28 && z >= -78 && Math.abs(x - lerp(-44, -58, smoothstep(-32, -74, z))) < 2.8) return true;
  // North mountain pass trail
  const trailX = 6 + Math.sin(z * 0.06) * 5;
  if (Math.abs(x - trailX) < 2.6 && z <= 12 && z >= -68) return true;
  // Path across North Bridge to Bhaktapur Shrine
  if (Math.abs(z + 34 + (x - 24) * 0.16) < 2.5 && x >= 10 && x <= 48) return true;
  // Stupa Kora circular path
  const dStupa = Math.hypot(x + 44, z + 26);
  if (dStupa > 10.5 && dStupa < 16.5) return true;
  return false;
}

export type SurfaceType = 'stone' | 'grass' | 'dirt' | 'snow' | 'water' | 'wood';

export function getTerrainSurface(x: number, z: number): SurfaceType {
  if (isOnBridge(x, z)) return 'wood';
  const y = terrainHeightAt(x, z);
  const dPond = Math.hypot(x - POND_CENTER.x, z - POND_CENTER.z);
  if (dPond < POND_RADIUS - 0.5 && y < POND_WATER_Y + 0.05) return 'water';
  if (isInPhewaLake(x, z) && y < LAKE_WATER_Y + 0.08) return 'water';
  if (Math.abs(x - riverCenterX(z)) < riverHalfWidth(z) && y < RIVER_WATER_Y + 0.08) return 'water';
  if (Math.hypot(x, z - 22) < 15.2) return 'stone';
  if (Math.hypot(x + 2, z - 58) < 12.5) return 'stone';
  if (Math.hypot(x + 44, z + 26) < 15.8) return 'stone';
  if (isNearPath(x, z)) return 'dirt';
  if (y > 22) return 'snow';
  return 'grass';
}

export function getRegionName(x: number, z: number): string {
  if (Math.hypot(x + 58, z + 80) < 28) return 'Upper Mustang';
  if (Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z) < 27) return 'Pokhara Phewa';
  if (Math.hypot(x - 78, z - 48) < 28) return 'Chitwan Jungle';
  if (Math.hypot(x + 2, z - 58) < 19) return 'Asan Market';
  if (Math.hypot(x + 44, z + 26) < 25) return 'Stupa Hill';
  if (Math.hypot(x - POND_CENTER.x, z - POND_CENTER.z) < 23) return 'Lotus Sanctuary';
  if (Math.hypot(x - 8, z + 68) < 25) return 'Sagarmatha Pass';
  if (Math.hypot(x - 46, z + 38) < 22) return 'East Overlook';
  if (Math.hypot(x - 48, z - 10) < 24) return 'Patan Terraces';
  if (Math.hypot(x, z - 22) < 25) return 'Durbar Square';
  if (x > 16 && z > -40 && z < 40) return 'Bagmati Riverbank';
  return 'Kathmandu Valley';
}

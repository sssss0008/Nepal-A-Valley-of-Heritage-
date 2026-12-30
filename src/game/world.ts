import * as THREE from 'three';
import {
  BRAZIERS,
  GUIDE_NPCS,
  PRAYER_WHEEL_BANKS,
  RELICS,
  type BrazierDef,
  type GuideNpcDef,
  type PrayerWheelBankDef,
  type RelicDef,
} from './data';
import {
  buildArchedBridge,
  buildAshokaPillar,
  buildBrazier,
  buildDanpheBird,
  buildExpeditionTent,
  buildGreatStupa,
  buildGuideNpc,
  buildLotusCluster,
  buildManiWall,
  buildMayadeviPavilion,
  buildNyatapolaPagoda,
  buildPatiRestHouse,
  buildPrayerWheelBank,
  buildRoyalHiti,
  buildShikharaShrine,
  buildVillageHouse,
  buildYak,
  type MaterialPalette,
} from './models';
import {
  BRIDGES,
  POND_CENTER,
  POND_RADIUS,
  POND_WATER_Y,
  RIVER_WATER_Y,
  TERRAIN_SIZE,
  fbm,
  isNearPath,
  riverCenterX,
  riverHalfWidth,
  terrainHeightAt,
} from './terrain';

export interface CircleCollider {
  x: number;
  z: number;
  r: number;
}

export interface InteractiveRelic {
  def: RelicDef;
  group: THREE.Group;
  collected: boolean;
  baseY: number;
}

export interface InteractiveWheelBank {
  def: PrayerWheelBankDef;
  group: THREE.Group;
  cylinders: THREE.Mesh[];
  halo: THREE.Sprite;
  angularVelocity: number;
  spun: boolean;
}

export interface InteractiveBrazier {
  def: BrazierDef;
  group: THREE.Group;
  flameSprite: THREE.Sprite;
  light: THREE.PointLight;
  lit: boolean;
}

export interface GuideInstance {
  def: GuideNpcDef;
  group: THREE.Group;
  baseY: number;
}

export interface YakActor {
  group: THREE.Group;
  homeX: number;
  homeZ: number;
  radius: number;
  angle: number;
  speed: number;
}

export interface BirdActor {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  altitude: number;
  speed: number;
  phase: number;
}

export interface WorldRefs {
  root: THREE.Group;
  colliders: CircleCollider[];
  relics: InteractiveRelic[];
  wheelBanks: InteractiveWheelBank[];
  braziers: InteractiveBrazier[];
  guides: GuideInstance[];
  prayerFlagMeshes: THREE.Mesh[];
  riverWaterMat: THREE.MeshStandardMaterial;
  hitiWaterStream: THREE.Mesh;
  lanternLights: THREE.PointLight[];
  lanternSprites: THREE.Sprite[];
  yaks: YakActor[];
  birds: BirdActor[];
  dispose: () => void;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildTerrainMesh(): THREE.Mesh {
  const segs = 112;
  const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const cGrass = new THREE.Color(0x4b743c);
  const cLushGrass = new THREE.Color(0x5b8a42);
  const cMustard = new THREE.Color(0x9ea23c);
  const cDirt = new THREE.Color(0x9c8263);
  const cStone = new THREE.Color(0x8a8275);
  const cRock = new THREE.Color(0x6e6a66);
  const cRiverBed = new THREE.Color(0x5c6460);
  const cSnow = new THREE.Color(0xeef3f8);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = terrainHeightAt(x, z);
    pos.setY(i, y);

    const n = fbm(x * 0.05, z * 0.05, 2);
    tmp.copy(cGrass).lerp(cLushGrass, n);

    // Sculpted emerald & golden-mustard agricultural terraces in Patan east hillside
    if (x > 26 && x < 72 && z > -24 && z < 44) {
      const band = Math.abs(Math.sin(y * 2.75));
      if (band > 0.62) {
        tmp.lerp(cMustard, 0.35);
      } else {
        tmp.lerp(cLushGrass, 0.55);
      }
    }

    // Paths
    if (isNearPath(x, z) && y < 18) {
      tmp.lerp(cDirt, 0.78);
    }

    // Riverbank pebbles & submerged riverbed
    const distRiver = Math.abs(x - riverCenterX(z));
    if (distRiver < riverHalfWidth(z) + 2.2) {
      tmp.lerp(cRiverBed, 0.85);
    }

    // Sacred highland stone rock & outer alpine snow peaks
    if (y > 10.5) {
      tmp.lerp(cStone, THREE.MathUtils.clamp((y - 10.5) / 6, 0, 0.85));
    }
    if (y > 18) {
      tmp.lerp(cRock, THREE.MathUtils.clamp((y - 18) / 8, 0, 0.9));
    }
    if (y > 28) {
      tmp.lerp(cSnow, THREE.MathUtils.clamp((y - 28) / 14, 0, 0.95));
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

/** Towering snow-capped Himalayan mountain backdrop ring (Machapuchare, Sagarmatha, Annapurna). */
function buildHimalayanPeaks(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
    flatShading: true,
  });

  const peaks = [
    // Iconic northern giants visible straight across the valley
    { x: -130, z: -195, r: 68, h: 112 },
    { x: -55, z: -210, r: 76, h: 138 },
    { x: 16, z: -225, r: 84, h: 165 }, // Sagarmatha / Everest massif
    { x: 92, z: -205, r: 72, h: 132 },
    { x: 165, z: -175, r: 66, h: 108 },
    // Machapuchare twin fishtail spire framing left-center
    { x: -10, z: -165, r: 44, h: 92 },
    { x: 4, z: -172, r: 38, h: 86 },
    // Surrounding western, eastern, southern foothill crests for true 360° horizon
    { x: -195, z: -90, r: 72, h: 88 },
    { x: -205, z: 15, r: 74, h: 72 },
    { x: -175, z: 125, r: 70, h: 66 },
    { x: -80, z: 195, r: 78, h: 64 },
    { x: 35, z: 205, r: 76, h: 62 },
    { x: 145, z: 165, r: 72, h: 70 },
    { x: 205, z: 50, r: 75, h: 78 },
    { x: 200, z: -65, r: 72, h: 92 },
  ];

  const cGranite = new THREE.Color(0x4b5360);
  const cBlueIce = new THREE.Color(0xb8cfe6);
  const cSnow = new THREE.Color(0xf6f8fc);
  const cTmp = new THREE.Color();

  peaks.forEach((p, idx) => {
    const geo = new THREE.ConeGeometry(p.r, p.h, 9, 5);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    const rand = seededRandom(800 + idx * 37);

    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i);
      const vy = pos.getY(i);
      let vz = pos.getZ(i);
      const ht = (vy + p.h * 0.5) / p.h;
      if (ht < 0.96) {
        const jagged = 0.8 + rand() * 0.36;
        vx *= jagged;
        vz *= jagged;
        pos.setXYZ(i, vx, vy, vz);
      }

      // Dramatic snowline blending above mid-slope
      if (ht < 0.35) {
        cTmp.copy(cGranite);
      } else if (ht < 0.58) {
        cTmp.copy(cGranite).lerp(cBlueIce, (ht - 0.35) / 0.23);
      } else {
        cTmp.copy(cBlueIce).lerp(cSnow, Math.min(1, (ht - 0.55) / 0.32));
      }
      cols[i * 3] = cTmp.r;
      cols[i * 3 + 1] = cTmp.g;
      cols[i * 3 + 2] = cTmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(p.x, p.h * 0.42 - 6, p.z);
    mesh.rotation.y = rand() * Math.PI * 2;
    g.add(mesh);
  });

  return g;
}

/** Ribbon mesh following the exact winding Bagmati River centerline. */
function buildRiverMesh(mats: MaterialPalette): { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial } {
  const segsZ = 80;
  const zMin = -115;
  const zMax = 128;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segsZ; i++) {
    const t = i / segsZ;
    const z = zMin + (zMax - zMin) * t;
    const cx = riverCenterX(z);
    const hw = riverHalfWidth(z) + 1.8;

    positions.push(cx - hw, RIVER_WATER_Y, z);
    uvs.push(0, t * 6);
    positions.push(cx + hw, RIVER_WATER_Y, z);
    uvs.push(1, t * 6);

    if (i < segsZ) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0x3b8ea5,
    map: mats.textures.waterRippleMap,
    roughness: 0.14,
    metalness: 0.35,
    transparent: true,
    opacity: 0.86,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return { mesh, mat };
}

/** Overhead festival prayer-flag garland connecting two poles. */
function buildOverheadFlagString(
  start: THREE.Vector3,
  end: THREE.Vector3,
  mats: MaterialPalette,
  outMeshes: THREE.Mesh[],
  withPoles = true,
): THREE.Group {
  const g = new THREE.Group();
  if (withPoles) {
    [start, end].forEach((pt) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.6, 6), mats.woodDark);
      pole.position.set(pt.x, pt.y - 2.3, pt.z);
      g.add(pole);
    });
  }
  const mid = start.clone().lerp(end, 0.5);
  mid.y -= 1.0;
  const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(12)), new THREE.LineBasicMaterial({ color: 0x2c241d })));

  const flagGeo = new THREE.PlaneGeometry(0.45, 0.54);
  const count = Math.max(6, Math.floor(start.distanceTo(end) / 0.85));
  const yaw = Math.atan2(end.z - start.z, end.x - start.x);
  for (let i = 1; i < count; i++) {
    const pt = curve.getPoint(i / count);
    const f = new THREE.Mesh(flagGeo, mats.prayerFlagMats[i % mats.prayerFlagMats.length]);
    f.position.set(pt.x, pt.y - 0.28, pt.z);
    f.rotation.y = -yaw;
    f.userData.baseRotX = 0.05;
    f.userData.phase = i * 0.65;
    g.add(f);
    outMeshes.push(f);
  }
  return g;
}

export function buildNepalWorld(mats: MaterialPalette): WorldRefs {
  const root = new THREE.Group();
  const colliders: CircleCollider[] = [];
  const prayerFlagMeshes: THREE.Mesh[] = [];
  const lanternLights: THREE.PointLight[] = [];
  const lanternSprites: THREE.Sprite[] = [];

  const addCollider = (x: number, z: number, r: number) => colliders.push({ x, z, r });

  // 1. Continuous valley terrain + snow-capped Himalayan horizon peaks
  root.add(buildTerrainMesh());
  root.add(buildHimalayanPeaks());

  // 2. Winding Bagmati River + 2 Arched Timber Footbridges
  const river = buildRiverMesh(mats);
  root.add(river.mesh);

  BRIDGES.forEach((b) => {
    root.add(buildArchedBridge(mats, b));
  });

  // 3. Lumbini Sacred Lotus Pond & blooming lotus blossoms
  const pondGeo = new THREE.CircleGeometry(POND_RADIUS + 0.6, 36);
  pondGeo.rotateX(-Math.PI / 2);
  const pondMesh = new THREE.Mesh(pondGeo, river.mat);
  pondMesh.position.set(POND_CENTER.x, POND_WATER_Y, POND_CENTER.z);
  pondMesh.receiveShadow = true;
  root.add(pondMesh);

  // Carved sandstone pond coping ring
  const pondRim = new THREE.Mesh(new THREE.TorusGeometry(POND_RADIUS + 0.4, 0.42, 8, 42), mats.stone);
  pondRim.rotation.x = Math.PI / 2;
  pondRim.position.set(POND_CENTER.x, POND_WATER_Y + 0.38, POND_CENTER.z);
  root.add(pondRim);

  // Blooming pink lotus clusters on pond
  const randLotus = seededRandom(77);
  for (let i = 0; i < 16; i++) {
    const ang = randLotus() * Math.PI * 2;
    const rad = 1.6 + randLotus() * (POND_RADIUS - 2.6);
    const lotus = buildLotusCluster(mats);
    lotus.position.set(POND_CENTER.x + Math.cos(ang) * rad, POND_WATER_Y + 0.03, POND_CENTER.z + Math.sin(ang) * rad);
    lotus.rotation.y = randLotus() * Math.PI * 2;
    lotus.scale.setScalar(0.85 + randLotus() * 0.45);
    root.add(lotus);
  }

  // Mayadevi Pavilion + Ashoka Pillar overlooking Lotus Pond
  const mayadevi = buildMayadeviPavilion(mats);
  mayadevi.position.set(-36, terrainHeightAt(-36, 56), 56);
  mayadevi.rotation.y = Math.PI;
  root.add(mayadevi);
  addCollider(-36, 56, 4.8);

  const ashoka = buildAshokaPillar(mats);
  ashoka.position.set(-48, terrainHeightAt(-48, 43), 43);
  root.add(ashoka);
  addCollider(-48, 43, 1.5);

  // 4. Kathmandu Durbar Square Flagstone Courtyard + Nyatapola Pagoda + Patis + Royal Hiti
  const durbarPlaza = new THREE.Mesh(
    new THREE.CircleGeometry(16.2, 40),
    new THREE.MeshStandardMaterial({
      map: mats.textures.flagstoneMap,
      roughness: 0.86,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  durbarPlaza.rotation.x = -Math.PI / 2;
  durbarPlaza.position.set(0, 2.04, 22);
  durbarPlaza.receiveShadow = true;
  root.add(durbarPlaza);

  const pagoda = buildNyatapolaPagoda(mats);
  pagoda.position.set(0, terrainHeightAt(0, 18), 18);
  root.add(pagoda);
  addCollider(0, 18, 5.6);

  const patiW = buildPatiRestHouse(mats);
  patiW.position.set(-12, terrainHeightAt(-12, 24), 24);
  patiW.rotation.y = Math.PI / 2;
  root.add(patiW);
  addCollider(-12, 24, 3.0);

  const patiE = buildPatiRestHouse(mats);
  patiE.position.set(12, terrainHeightAt(12, 21), 21);
  patiE.rotation.y = -Math.PI / 2;
  root.add(patiE);
  addCollider(12, 21, 3.0);

  const hiti = buildRoyalHiti(mats);
  hiti.group.position.set(11, terrainHeightAt(11, 31) - 0.05, 31);
  hiti.group.rotation.y = -0.35;
  root.add(hiti.group);
  addCollider(11, 31 - 1.6, 1.4);

  // Courtyard warm festival lantern posts around Durbar Square
  const lanternCoords = [
    [-8.5, 32],
    [8.5, 32],
    [-8.5, 11],
    [8.5, 11],
    [0, 36.5],
  ];
  lanternCoords.forEach(([lx, lz], idx) => {
    const ly = terrainHeightAt(lx, lz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.3, 6), mats.woodDark);
    post.position.set(lx, ly + 1.65, lz);
    post.castShadow = true;
    root.add(post);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.36), mats.lanternGlow);
    lamp.position.set(lx, ly + 3.4, lz);
    root.add(lamp);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.25, 4), mats.crimson);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(lx, ly + 3.74, lz);
    root.add(cap);

    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.textures.glowSpriteMap,
        color: 0xffb347,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    sp.position.set(lx, ly + 3.4, lz);
    sp.scale.set(2.4, 2.4, 1);
    root.add(sp);
    lanternSprites.push(sp);

    if (idx < 2) {
      const pl = new THREE.PointLight(0xffaa38, 0.6, 16, 1.8);
      pl.position.set(lx, ly + 3.35, lz);
      root.add(pl);
      lanternLights.push(pl);
    }
  });

  // Overhead festival prayer flag garlands framing the Durbar courtyard entrance
  root.add(
    buildOverheadFlagString(
      new THREE.Vector3(-8.5, terrainHeightAt(-8.5, 32) + 4.2, 32),
      new THREE.Vector3(8.5, terrainHeightAt(8.5, 32) + 4.2, 32),
      mats,
      prayerFlagMeshes,
      false,
    ),
  );

  // 5. Swayambhu / Boudha Great Stupa Hill
  const stupaPlaza = new THREE.Mesh(
    new THREE.CircleGeometry(15.6, 40),
    new THREE.MeshStandardMaterial({
      map: mats.textures.flagstoneMap,
      roughness: 0.86,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  stupaPlaza.rotation.x = -Math.PI / 2;
  stupaPlaza.position.set(-44, terrainHeightAt(-44, -26) + 0.05, -26);
  stupaPlaza.receiveShadow = true;
  root.add(stupaPlaza);

  const stupaBuilt = buildGreatStupa(mats);
  stupaBuilt.group.position.set(-44, terrainHeightAt(-44, -26), -26);
  root.add(stupaBuilt.group);
  prayerFlagMeshes.push(...stupaBuilt.prayerFlagMeshes);
  addCollider(-44, -26, 9.2);

  // 6. Patan Terraced Village Hamlet (cluster of Nepali mud-brick & slate-roof houses)
  const houses = [
    { x: 48, z: 16, rot: -Math.PI * 0.85, s: 1.08 },
    { x: 56, z: 8, rot: -Math.PI * 0.55, s: 0.96 },
    { x: 45, z: 2, rot: 0.15, s: 0.92 },
    { x: 54, z: 24, rot: -2.2, s: 0.9 },
  ];
  houses.forEach((h) => {
    const house = buildVillageHouse(mats, h.s);
    house.position.set(h.x, terrainHeightAt(h.x, h.z) - 0.05, h.z);
    house.rotation.y = h.rot;
    root.add(house);
    addCollider(h.x, h.z, 2.9 * h.s);
  });

  // 7. Bhaktapur Hilltop Pottery Shikhara Shrine
  const shrine = buildShikharaShrine(mats);
  shrine.position.set(46, terrainHeightAt(46, -38), -38);
  shrine.rotation.y = -Math.PI * 0.5;
  root.add(shrine);
  addCollider(46, -38, 3.2);

  // 8. Sagarmatha Lookout Base Camp (expedition tents, stone Mani walls, high-pass prayer flags)
  const tent1 = buildExpeditionTent(mats, 0xd94826);
  tent1.position.set(1, terrainHeightAt(1, -69), -69);
  tent1.rotation.y = 0.55;
  root.add(tent1);
  addCollider(1, -69, 1.9);

  const tent2 = buildExpeditionTent(mats, 0xe8a828);
  tent2.position.set(14, terrainHeightAt(14, -71), -71);
  tent2.rotation.y = -0.65;
  root.add(tent2);
  addCollider(14, -71, 1.9);

  // High-pass prayer flag gateway framing Machapuchare & Everest behind!
  root.add(
    buildOverheadFlagString(
      new THREE.Vector3(-4, terrainHeightAt(-4, -73) + 4.4, -73),
      new THREE.Vector3(18, terrainHeightAt(18, -73) + 4.4, -73),
      mats,
      prayerFlagMeshes,
      true,
    ),
  );

  // Hand-stacked stone Mani walls along the north trail
  const maniCoords = [
    { x: 11, z: -42, rot: -0.35, len: 4.8 },
    { x: -1, z: -53, rot: 0.25, len: 5.2 },
    { x: 12, z: -61, rot: -0.2, len: 4.6 },
  ];
  maniCoords.forEach((m) => {
    const mw = buildManiWall(mats, m.len);
    mw.position.set(m.x, terrainHeightAt(m.x, m.z), m.z);
    mw.rotation.y = m.rot;
    root.add(mw);
    addCollider(m.x, m.z, 1.3);
  });

  // 9. Instanced Himalayan Pine / Deodar Forest & Crimson Rhododendron (Lali Gurans)
  const randTree = seededRandom(555);
  const pinePositions: { x: number; y: number; z: number; s: number; rot: number }[] = [];
  const rhodoPositions: { x: number; y: number; z: number; s: number; rot: number }[] = [];

  const isClearOfBuildings = (x: number, z: number): boolean => {
    if (Math.hypot(x, z - 22) < 19.5) return false;
    if (Math.hypot(x + 44, z + 26) < 19.5) return false;
    if (Math.hypot(x - POND_CENTER.x, z - POND_CENTER.z) < 12.8) return false;
    if (Math.hypot(x + 36, z - 56) < 8) return false;
    if (Math.hypot(x - 48, z - 12) < 15) return false;
    if (Math.hypot(x - 46, z + 38) < 10) return false;
    if (Math.hypot(x - 8, z + 68) < 14) return false;
    if (Math.abs(x - riverCenterX(z)) < riverHalfWidth(z) + 3.8) return false;
    if (isNearPath(x, z)) return false;
    return true;
  };

  for (let i = 0; i < 420; i++) {
    const ang = randTree() * Math.PI * 2;
    const rad = 16 + Math.pow(randTree(), 0.72) * 102;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = terrainHeightAt(x, z);
    if (y < 1.2 || y > 22) continue;
    if (!isClearOfBuildings(x, z)) continue;

    // Cluster flowering crimson Lali Gurans around Lumbini & mid-valley meadows
    const nearLumbini = Math.hypot(x - POND_CENTER.x, z - POND_CENTER.z) < 28;
    if ((nearLumbini && randTree() < 0.55) || randTree() < 0.2) {
      rhodoPositions.push({ x, y, z, s: 0.8 + randTree() * 0.55, rot: randTree() * Math.PI * 2 });
    } else {
      pinePositions.push({ x, y, z, s: 0.78 + randTree() * 0.68, rot: randTree() * Math.PI * 2 });
    }
  }

  // Instanced Pines (trunk + 2 layered foliage cones)
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  if (pinePositions.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.3, 2.2, 6);
    trunkGeo.translate(0, 1.1, 0);
    const trunkMesh = new THREE.InstancedMesh(trunkGeo, mats.woodDark, pinePositions.length);

    const cone1Geo = new THREE.ConeGeometry(1.9, 3.6, 7);
    cone1Geo.translate(0, 3.2, 0);
    const pineMat1 = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const cone1Mesh = new THREE.InstancedMesh(cone1Geo, pineMat1, pinePositions.length);

    const cone2Geo = new THREE.ConeGeometry(1.35, 3.0, 7);
    cone2Geo.translate(0, 5.1, 0);
    const pineMat2 = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
    const cone2Mesh = new THREE.InstancedMesh(cone2Geo, pineMat2, pinePositions.length);

    pinePositions.forEach((p, idx) => {
      dummy.position.set(p.x, p.y - 0.15, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(idx, dummy.matrix);
      cone1Mesh.setMatrixAt(idx, dummy.matrix);
      cone2Mesh.setMatrixAt(idx, dummy.matrix);

      // Subtle per-instance botanical hue variation
      colorTmp.setHSL(0.32 + (randTree() - 0.5) * 0.05, 0.38, 0.2 + randTree() * 0.08);
      cone1Mesh.setColorAt(idx, colorTmp);
      colorTmp.offsetHSL(0.01, 0.02, 0.05);
      cone2Mesh.setColorAt(idx, colorTmp);

      if (Math.hypot(p.x, p.z) < 92) {
        addCollider(p.x, p.z, 0.65 * p.s);
      }
    });

    [trunkMesh, cone1Mesh, cone2Mesh].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
      root.add(m);
    });
  }

  // Instanced Flowering Crimson Rhododendron (Lali Gurans — Nepal's national flower!)
  if (rhodoPositions.length > 0) {
    const rTrunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 2.0, 6);
    rTrunkGeo.translate(0, 1.0, 0);
    const rTrunk = new THREE.InstancedMesh(rTrunkGeo, mats.woodDark, rhodoPositions.length);

    const rCrownGeo = new THREE.DodecahedronGeometry(1.75, 0);
    rCrownGeo.scale(1.15, 0.82, 1.15);
    rCrownGeo.translate(0, 2.9, 0);
    const rCrownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
    const rCrown = new THREE.InstancedMesh(rCrownGeo, rCrownMat, rhodoPositions.length);

    rhodoPositions.forEach((p, idx) => {
      dummy.position.set(p.x, p.y - 0.1, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      rTrunk.setMatrixAt(idx, dummy.matrix);
      rCrown.setMatrixAt(idx, dummy.matrix);

      // Crimson-rose Lali Gurans shades
      colorTmp.setHSL(0.96 + (randTree() - 0.5) * 0.04, 0.68, 0.38 + randTree() * 0.1);
      rCrown.setColorAt(idx, colorTmp);

      if (Math.hypot(p.x, p.z) < 92) {
        addCollider(p.x, p.z, 0.62 * p.s);
      }
    });

    [rTrunk, rCrown].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
      root.add(m);
    });
  }

  // Instanced Scattered Alpine Boulders
  const rockGeo = new THREE.DodecahedronGeometry(0.95, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7b756c, roughness: 0.94 });
  const rockCount = 95;
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  let placedRocks = 0;
  for (let i = 0; i < 160 && placedRocks < rockCount; i++) {
    const rx = (randTree() - 0.5) * 190;
    const rz = (randTree() - 0.5) * 190;
    if (isNearPath(rx, rz) || Math.hypot(rx, rz - 22) < 18 || Math.hypot(rx + 44, rz + 26) < 18) continue;
    const ry = terrainHeightAt(rx, rz);
    if (ry < 0.7) continue;
    const sc = 0.55 + randTree() * 1.15;
    dummy.position.set(rx, ry + 0.18 * sc, rz);
    dummy.rotation.set(randTree(), randTree(), randTree());
    dummy.scale.set(sc * 1.25, sc * 0.72, sc);
    dummy.updateMatrix();
    rockMesh.setMatrixAt(placedRocks, dummy.matrix);
    colorTmp.setScalar(0.75 + randTree() * 0.35);
    rockMesh.setColorAt(placedRocks, colorTmp);
    placedRocks++;
  }
  rockMesh.count = placedRocks;
  rockMesh.receiveShadow = true;
  rockMesh.castShadow = true;
  rockMesh.instanceMatrix.needsUpdate = true;
  if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true;
  rockMesh.computeBoundingSphere();
  root.add(rockMesh);

  // 10. Interactive Collectibles (15 Golden Butter Lamp / Diyo Relics)
  const relics: InteractiveRelic[] = RELICS.map((def) => {
    const rg = new THREE.Group();
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.22, 10), mats.brassGold);
    rg.add(bowl);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mats.lanternGlow);
    flame.position.y = 0.28;
    rg.add(flame);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.textures.glowSpriteMap,
        color: 0xffd260,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.position.y = 0.24;
    halo.scale.set(1.7, 1.7, 1);
    rg.add(halo);

    const baseY = terrainHeightAt(def.x, def.z) + 1.15 + (def.yOffset ?? 0);
    rg.position.set(def.x, baseY, def.z);
    root.add(rg);
    return { def, group: rg, collected: false, baseY };
  });

  // 11. Interactive Spinning Prayer Wheel Banks (12)
  const wheelBanks: InteractiveWheelBank[] = PRAYER_WHEEL_BANKS.map((def) => {
    const built = buildPrayerWheelBank(mats, def.count);
    built.group.position.set(def.x, terrainHeightAt(def.x, def.z), def.z);
    built.group.rotation.y = def.angle;
    root.add(built.group);
    addCollider(def.x, def.z, 0.9);
    return {
      def,
      group: built.group,
      cylinders: built.cylinders,
      halo: built.halo,
      angularVelocity: 0.4,
      spun: false,
    };
  });

  // 12. Interactive Courtyard Fire Braziers (5)
  const braziers: InteractiveBrazier[] = BRAZIERS.map((def) => {
    const built = buildBrazier(mats);
    built.group.position.set(def.x, terrainHeightAt(def.x, def.z), def.z);
    root.add(built.group);
    addCollider(def.x, def.z, 0.8);
    return {
      def,
      group: built.group,
      flameSprite: built.flameSprite,
      light: built.light,
      lit: false,
    };
  });

  // 13. Cultural Guide NPCs (5)
  const guides: GuideInstance[] = GUIDE_NPCS.map((def) => {
    const npc = buildGuideNpc(def, mats);
    const by = terrainHeightAt(def.x, def.z);
    npc.position.set(def.x, by, def.z);
    root.add(npc);
    addCollider(def.x, def.z, 0.65);
    return { def, group: npc, baseY: by };
  });

  // 14. Roaming Himalayan Yaks & Gliding Iridescent Danphe Birds
  const yakHomes = [
    { x: 40, z: 27, r: 5.2, spd: 0.24 },
    { x: 52, z: -8, r: 4.5, spd: 0.2 },
    { x: -12, z: -61, r: 4.8, spd: 0.18 },
    { x: 18, z: -61, r: 4.2, spd: 0.22 },
  ];
  const yaks: YakActor[] = yakHomes.map((yh, i) => {
    const yg = buildYak(mats);
    yg.position.set(yh.x + yh.r, terrainHeightAt(yh.x + yh.r, yh.z), yh.z);
    root.add(yg);
    return { group: yg, homeX: yh.x, homeZ: yh.z, radius: yh.r, angle: i * 1.4, speed: yh.spd };
  });

  const birds: BirdActor[] = [
    { cx: -22, cz: -18, rx: 30, rz: 24, alt: 28, spd: 0.34 },
    { cx: 14, cz: -45, rx: 28, rz: 20, alt: 32, spd: 0.29 },
    { cx: 6, cz: 10, rx: 34, rz: 26, alt: 24, spd: 0.38 },
  ].map((b, i) => {
    const built = buildDanpheBird();
    built.group.position.set(b.cx, b.alt, b.cz);
    root.add(built.group);
    return {
      group: built.group,
      wingL: built.wingL,
      wingR: built.wingR,
      centerX: b.cx,
      centerZ: b.cz,
      radiusX: b.rx,
      radiusZ: b.rz,
      altitude: b.alt,
      speed: b.spd,
      phase: i * 2.1,
    };
  });

  const dispose = () => {
    root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
    });
  };

  return {
    root,
    colliders,
    relics,
    wheelBanks,
    braziers,
    guides,
    prayerFlagMeshes,
    riverWaterMat: river.mat,
    hitiWaterStream: hiti.waterStream,
    lanternLights,
    lanternSprites,
    yaks,
    birds,
    dispose,
  };
}

import * as THREE from 'three';
import {
  BAGH_CHAL_POS,
  BRAZIERS,
  GUIDE_NPCS,
  KITE_POS,
  MADAL_DRUM_POS,
  POTTERY_POS,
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
  buildBaghChalTable,
  buildBoatDock,
  buildChitwanWatchtower,
  buildDokoVillager,
  buildMadalStation,
  buildMarketStall,
  buildMustangCliff,
  buildMustangMonastery,
  buildOneHornedRhino,
  buildRowboat,
  buildSkyLantern,
  buildStupaChorten,
  buildTalBarahiTemple,
  buildTrailSignpost,
} from './models_expansion';
import {
  BRIDGES,
  LAKE_CENTER,
  LAKE_RADIUS,
  LAKE_WATER_Y,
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

export interface RhinoActor {
  group: THREE.Group;
  homeX: number;
  homeZ: number;
  radius: number;
  angle: number;
  speed: number;
}

export interface VillagerWalker {
  group: THREE.Group;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  t: number;
  dir: number;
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

export interface SkyLanternActor {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  y: number;
  speed: number;
  phase: number;
}

export interface BoatActor {
  group: THREE.Group;
  oarL: THREE.Group;
  oarR: THREE.Group;
  x: number;
  z: number;
  heading: number;
  speed: number;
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
  rhinos: RhinoActor[];
  villagers: VillagerWalker[];
  birds: BirdActor[];
  skyLanterns: SkyLanternActor[];
  floatingLamps: THREE.Mesh[];
  playerBoat: BoatActor;
  starfield: THREE.Points;
  moonMesh: THREE.Mesh;
  rainPoints: THREE.Points;
  snowPoints: THREE.Points;
  fireflyPoints: THREE.Points;
  grassMesh: THREE.InstancedMesh | null;
  waterfallMats: THREE.MeshBasicMaterial[];
  rapidFoamMeshes: THREE.Mesh[];
  cloudGroups: THREE.Group[];
  kiteDisplayGroup: THREE.Group;
  potteryWheelDisk: THREE.Mesh;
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
  const segs = 128;
  const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const cGrass = new THREE.Color(0x4b743c);
  const cLushGrass = new THREE.Color(0x5b8a42);
  const cMustard = new THREE.Color(0xa6ab3c);
  const cJungle = new THREE.Color(0x2f5e2c);
  const cMustangRed = new THREE.Color(0xa96342);
  const cMustangDust = new THREE.Color(0xc28f67);
  const cDirt = new THREE.Color(0x9c8263);
  const cStone = new THREE.Color(0x8a8275);
  const cRock = new THREE.Color(0x6e6a66);
  const cRiverBed = new THREE.Color(0x54605e);
  const cSnow = new THREE.Color(0xeef3f8);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = terrainHeightAt(x, z);
    pos.setY(i, y);

    const n = fbm(x * 0.05, z * 0.05, 2);
    tmp.copy(cGrass).lerp(cLushGrass, n);

    // Sculpted emerald & golden-mustard terraces in Patan east hillside
    if (x > 26 && x < 72 && z > -24 && z < 38) {
      const band = Math.abs(Math.sin(y * 2.75));
      if (band > 0.62) tmp.lerp(cMustard, 0.35);
      else tmp.lerp(cLushGrass, 0.55);
    }

    // Lush emerald Terai soil in Chitwan Jungle Reserve
    const dChitwan = Math.hypot(x - 78, z - 48);
    if (dChitwan < 36) {
      tmp.lerp(cJungle, (1 - dChitwan / 36) * 0.85);
    }

    // Arid rust-ochre sandstone floor in Upper Mustang
    const dMustang = Math.hypot(x + 58, z + 80);
    if (dMustang < 36) {
      const mb = Math.min(1, (1 - dMustang / 36) * 1.4);
      tmp.lerp(n > 0.5 ? cMustangRed : cMustangDust, mb);
    }

    if (isNearPath(x, z) && y < 18) {
      tmp.lerp(cDirt, 0.78);
    }

    const distRiver = Math.abs(x - riverCenterX(z));
    if (distRiver < riverHalfWidth(z) + 2.2) {
      tmp.lerp(cRiverBed, 0.85);
    }

    if (Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z) < LAKE_RADIUS + 2) {
      tmp.lerp(cRiverBed, 0.65);
    }

    if (y > 11.2 && dMustang >= 30) {
      tmp.lerp(cStone, THREE.MathUtils.clamp((y - 11.2) / 6, 0, 0.85));
    }
    if (y > 20) {
      tmp.lerp(cRock, THREE.MathUtils.clamp((y - 20) / 8, 0, 0.9));
    }
    if (y > 30) {
      tmp.lerp(cSnow, THREE.MathUtils.clamp((y - 30) / 14, 0, 0.95));
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

function buildHimalayanPeaks(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
    flatShading: true,
  });

  const peaks = [
    { x: -145, z: -215, r: 72, h: 120 },
    { x: -65, z: -228, r: 80, h: 145 },
    { x: 18, z: -242, r: 88, h: 175 }, // Sagarmatha massif
    { x: 98, z: -220, r: 76, h: 138 },
    { x: 175, z: -188, r: 70, h: 112 },
    { x: -10, z: -178, r: 46, h: 98 }, // Machapuchare twin fishtail peak
    { x: 5, z: -185, r: 40, h: 92 },
    { x: -215, z: -95, r: 74, h: 92 },
    { x: -225, z: 18, r: 76, h: 76 },
    { x: -185, z: 140, r: 72, h: 68 },
    { x: -85, z: 215, r: 80, h: 66 },
    { x: 35, z: 222, r: 78, h: 64 },
    { x: 160, z: 180, r: 74, h: 72 },
    { x: 220, z: 58, r: 78, h: 80 },
    { x: 215, z: -72, r: 74, h: 96 },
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
      if (ht < 0.35) cTmp.copy(cGranite);
      else if (ht < 0.58) cTmp.copy(cGranite).lerp(cBlueIce, (ht - 0.35) / 0.23);
      else cTmp.copy(cBlueIce).lerp(cSnow, Math.min(1, (ht - 0.55) / 0.32));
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

function buildRiverMesh(mats: MaterialPalette): { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial } {
  const segsZ = 84;
  const zMin = -132;
  const zMax = 148;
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
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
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
  g.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curve.getPoints(12)),
      new THREE.LineBasicMaterial({ color: 0x2c241d }),
    ),
  );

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

function buildWeatherPoints(count: number, spreadX: number, height: number, color: number, size: number, opacity: number): THREE.Points {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spreadX;
    pos[i * 3 + 1] = Math.random() * height;
    pos[i * 3 + 2] = (Math.random() - 0.5) * spreadX;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color,
    size,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

export function buildNepalWorld(mats: MaterialPalette): WorldRefs {
  const root = new THREE.Group();
  const colliders: CircleCollider[] = [];
  const prayerFlagMeshes: THREE.Mesh[] = [];
  const lanternLights: THREE.PointLight[] = [];
  const lanternSprites: THREE.Sprite[] = [];
  const floatingLamps: THREE.Mesh[] = [];

  const addCollider = (x: number, z: number, r: number) => colliders.push({ x, z, r });

  // 1. Valley terrain + snow-capped Himalayan peaks
  root.add(buildTerrainMesh());
  root.add(buildHimalayanPeaks());

  // 2. Winding Bagmati River + 2 Arched Timber Bridges
  const river = buildRiverMesh(mats);
  root.add(river.mesh);
  BRIDGES.forEach((b) => root.add(buildArchedBridge(mats, b)));

  // 3. Pokhara Phewa Lake, Tal Barahi Island Pagoda, Dock & Steerable Wooden Rowboat
  const lakeGeo = new THREE.CircleGeometry(LAKE_RADIUS + 1.2, 48);
  lakeGeo.rotateX(-Math.PI / 2);
  const lakeMesh = new THREE.Mesh(lakeGeo, river.mat);
  lakeMesh.position.set(LAKE_CENTER.x, LAKE_WATER_Y, LAKE_CENTER.z);
  lakeMesh.receiveShadow = true;
  root.add(lakeMesh);

  const talBarahi = buildTalBarahiTemple(mats);
  talBarahi.position.set(LAKE_CENTER.x, terrainHeightAt(LAKE_CENTER.x, LAKE_CENTER.z), LAKE_CENTER.z);
  root.add(talBarahi);
  addCollider(LAKE_CENTER.x, LAKE_CENTER.z, 3.8);

  const dock = buildBoatDock(mats);
  dock.position.set(-54, 0, 0);
  root.add(dock);

  // Player-steerable painted Nepali dunga rowboat waiting beside the dock
  const boatBuilt = buildRowboat(mats, 0x1d5b8c, 0xf2be49);
  boatBuilt.group.position.set(-61.5, LAKE_WATER_Y, 0);
  boatBuilt.group.rotation.y = -Math.PI / 2;
  root.add(boatBuilt.group);
  const playerBoat: BoatActor = {
    group: boatBuilt.group,
    oarL: boatBuilt.oarL,
    oarR: boatBuilt.oarR,
    x: -61.5,
    z: 0,
    heading: -Math.PI / 2,
    speed: 0,
  };

  // Two decorative moored colorful canoes along the eastern shore
  const moored1 = buildRowboat(mats, 0xa8242c, 0xf4ede1);
  moored1.group.position.set(-60, LAKE_WATER_Y, 6.2);
  moored1.group.rotation.y = -1.2;
  root.add(moored1.group);

  const moored2 = buildRowboat(mats, 0x2a7a52, 0xe8a828);
  moored2.group.position.set(-60.5, LAKE_WATER_Y, -6.5);
  moored2.group.rotation.y = -2.0;
  root.add(moored2.group);

  // Floating glowing Tihar water lamps drifting on Phewa Lake
  const randLamp = seededRandom(314);
  for (let i = 0; i < 18; i++) {
    const a = randLamp() * Math.PI * 2;
    const rad = 8.2 + randLamp() * 7.8;
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.12, 8), mats.lanternGlow);
    lamp.position.set(LAKE_CENTER.x + Math.cos(a) * rad, LAKE_WATER_Y + 0.08, LAKE_CENTER.z + Math.sin(a) * rad);
    lamp.userData.orbitR = rad;
    lamp.userData.orbitA = a;
    lamp.userData.cx = LAKE_CENTER.x;
    lamp.userData.cz = LAKE_CENTER.z;
    lamp.userData.baseY = LAKE_WATER_Y + 0.08;
    root.add(lamp);
    floatingLamps.push(lamp);
  }

  // 4. Lumbini Sacred Lotus Pond
  const pondGeo = new THREE.CircleGeometry(POND_RADIUS + 0.6, 36);
  pondGeo.rotateX(-Math.PI / 2);
  const pondMesh = new THREE.Mesh(pondGeo, river.mat);
  pondMesh.position.set(POND_CENTER.x, POND_WATER_Y, POND_CENTER.z);
  pondMesh.receiveShadow = true;
  root.add(pondMesh);

  const pondRim = new THREE.Mesh(new THREE.TorusGeometry(POND_RADIUS + 0.4, 0.42, 8, 42), mats.stone);
  pondRim.rotation.x = Math.PI / 2;
  pondRim.position.set(POND_CENTER.x, POND_WATER_Y + 0.38, POND_CENTER.z);
  root.add(pondRim);

  for (let i = 0; i < 16; i++) {
    const ang = randLamp() * Math.PI * 2;
    const rad = 1.6 + randLamp() * (POND_RADIUS - 2.6);
    const lotus = buildLotusCluster(mats);
    lotus.position.set(POND_CENTER.x + Math.cos(ang) * rad, POND_WATER_Y + 0.03, POND_CENTER.z + Math.sin(ang) * rad);
    lotus.rotation.y = randLamp() * Math.PI * 2;
    lotus.scale.setScalar(0.85 + randLamp() * 0.45);
    root.add(lotus);
  }

  const mayadevi = buildMayadeviPavilion(mats);
  mayadevi.position.set(-36, terrainHeightAt(-36, 56), 56);
  mayadevi.rotation.y = Math.PI;
  root.add(mayadevi);
  addCollider(-36, 56, 4.8);

  const ashoka = buildAshokaPillar(mats);
  ashoka.position.set(-48, terrainHeightAt(-48, 43), 43);
  root.add(ashoka);
  addCollider(-48, 43, 1.5);

  // 5. Kathmandu Durbar Square Flagstone Courtyard + Rangoli Mandala + Nyatapola + Mini-Game Stations
  const plazaMat = new THREE.MeshStandardMaterial({
    map: mats.textures.flagstoneMap,
    roughness: 0.86,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const durbarPlaza = new THREE.Mesh(new THREE.CircleGeometry(16.2, 40), plazaMat);
  durbarPlaza.rotation.x = -Math.PI / 2;
  durbarPlaza.position.set(0, 2.04, 22);
  durbarPlaza.receiveShadow = true;
  root.add(durbarPlaza);

  // Tihar Rangoli Mandala floor art directly in front of Nyatapola stairs
  const rangoli = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 32),
    new THREE.MeshBasicMaterial({
      map: mats.textures.rangoliMap,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  rangoli.rotation.x = -Math.PI / 2;
  rangoli.position.set(0, 2.06, 30.2);
  root.add(rangoli);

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
  addCollider(11, 29.4, 1.4);

  // Interactive Bagh-Chal Stone Table & Madal Folk Drum Courtyard Stations
  const baghTable = buildBaghChalTable(mats);
  baghTable.position.set(BAGH_CHAL_POS.x, terrainHeightAt(BAGH_CHAL_POS.x, BAGH_CHAL_POS.z), BAGH_CHAL_POS.z);
  root.add(baghTable);
  addCollider(BAGH_CHAL_POS.x, BAGH_CHAL_POS.z, 0.7);

  const madalStation = buildMadalStation(mats);
  madalStation.position.set(MADAL_DRUM_POS.x, terrainHeightAt(MADAL_DRUM_POS.x, MADAL_DRUM_POS.z), MADAL_DRUM_POS.z);
  root.add(madalStation);

  // Courtyard Lantern Posts
  const lanternCoords = [
    [-8.5, 32],
    [8.5, 32],
    [-8.5, 11],
    [8.5, 11],
    [0, 36.5],
    [-7.5, 50],
    [7.5, 50],
    [-7.5, 65],
    [7.5, 65],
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
    if (idx < 3) {
      const pl = new THREE.PointLight(0xffaa38, 0.6, 16, 1.8);
      pl.position.set(lx, ly + 3.35, lz);
      root.add(pl);
      lanternLights.push(pl);
    }
  });

  root.add(
    buildOverheadFlagString(
      new THREE.Vector3(-8.5, terrainHeightAt(-8.5, 32) + 4.2, 32),
      new THREE.Vector3(8.5, terrainHeightAt(8.5, 32) + 4.2, 32),
      mats,
      prayerFlagMeshes,
      false,
    ),
  );

  // 6. Asan Heritage Market Bazaar (busy cobblestone crossroads + 8 vibrant stalls)
  const asanPlaza = new THREE.Mesh(new THREE.CircleGeometry(14.5, 36), plazaMat);
  asanPlaza.rotation.x = -Math.PI / 2;
  asanPlaza.position.set(-2, 1.98, 58);
  asanPlaza.receiveShadow = true;
  root.add(asanPlaza);

  const stalls: { x: number; z: number; rot: number; stripe: number; goods: 'spices' | 'brass' | 'pottery' | 'fabrics' }[] = [
    { x: -8.5, z: 54, rot: Math.PI / 2, stripe: 0, goods: 'spices' },
    { x: -8.5, z: 59, rot: Math.PI / 2, stripe: 1, goods: 'brass' },
    { x: -8.5, z: 64, rot: Math.PI / 2, stripe: 2, goods: 'fabrics' },
    { x: 5.5, z: 54, rot: -Math.PI / 2, stripe: 3, goods: 'pottery' },
    { x: 5.5, z: 59, rot: -Math.PI / 2, stripe: 0, goods: 'spices' },
    { x: 5.5, z: 64, rot: -Math.PI / 2, stripe: 2, goods: 'brass' },
    { x: -4.2, z: 68.5, rot: Math.PI, stripe: 1, goods: 'fabrics' },
    { x: 1.5, z: 68.5, rot: Math.PI, stripe: 3, goods: 'pottery' },
  ];
  stalls.forEach((s) => {
    const stall = buildMarketStall(mats, s.stripe, s.goods);
    stall.position.set(s.x, terrainHeightAt(s.x, s.z), s.z);
    stall.rotation.y = s.rot;
    root.add(stall);
    addCollider(s.x, s.z, 1.65);
  });

  // Criss-crossing festival prayer banners above Asan Bazaar
  root.add(
    buildOverheadFlagString(
      new THREE.Vector3(-7.5, terrainHeightAt(-7.5, 50) + 4.0, 50),
      new THREE.Vector3(7.5, terrainHeightAt(7.5, 50) + 4.0, 50),
      mats,
      prayerFlagMeshes,
      false,
    ),
  );
  root.add(
    buildOverheadFlagString(
      new THREE.Vector3(-7.5, terrainHeightAt(-7.5, 65) + 4.0, 65),
      new THREE.Vector3(7.5, terrainHeightAt(7.5, 65) + 4.0, 65),
      mats,
      prayerFlagMeshes,
      false,
    ),
  );

  // 7. Swayambhu / Boudha Great Stupa Hill
  const stupaPlaza = new THREE.Mesh(new THREE.CircleGeometry(15.6, 40), plazaMat);
  stupaPlaza.rotation.x = -Math.PI / 2;
  stupaPlaza.position.set(-44, terrainHeightAt(-44, -26) + 0.05, -26);
  stupaPlaza.receiveShadow = true;
  root.add(stupaPlaza);

  const stupaBuilt = buildGreatStupa(mats);
  stupaBuilt.group.position.set(-44, terrainHeightAt(-44, -26), -26);
  root.add(stupaBuilt.group);
  prayerFlagMeshes.push(...stupaBuilt.prayerFlagMeshes);
  addCollider(-44, -26, 9.2);

  // 8. Upper Mustang Red Canyon Cliffs, Sky Caves & Lo Manthang Gompa Monastery
  const cliff = buildMustangCliff(mats);
  cliff.position.set(-58, terrainHeightAt(-58, -94) - 1.2, -94);
  root.add(cliff);
  addCollider(-58, -92, 12);

  const gompa = buildMustangMonastery(mats);
  gompa.position.set(-58, terrainHeightAt(-58, -80), -80);
  root.add(gompa);
  addCollider(-58, -80, 5.2);

  const chortenL = buildStupaChorten(mats);
  chortenL.position.set(-67, terrainHeightAt(-67, -70), -70);
  root.add(chortenL);
  addCollider(-67, -70, 1.4);

  const chortenR = buildStupaChorten(mats);
  chortenR.position.set(-49, terrainHeightAt(-49, -70), -70);
  root.add(chortenR);
  addCollider(-49, -70, 1.4);

  root.add(
    buildOverheadFlagString(
      new THREE.Vector3(-67, terrainHeightAt(-67, -70) + 4.4, -70),
      new THREE.Vector3(-49, terrainHeightAt(-49, -70) + 4.4, -70),
      mats,
      prayerFlagMeshes,
      false,
    ),
  );

  // 9. Patan Terraced Village Hamlet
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

  // 10. Chitwan Jungle Grove Watchtower + One-Horned Rhinos + Swaying Elephant Grass
  const machan = buildChitwanWatchtower(mats);
  machan.position.set(74, terrainHeightAt(74, 41), 41);
  machan.rotation.y = 0.65;
  root.add(machan);
  addCollider(74, 41, 2.2);

  const rhinos: RhinoActor[] = [
    { x: 84, z: 54, r: 5.5, spd: 0.18 },
    { x: 70, z: 60, r: 4.8, spd: 0.15 },
  ].map((rc, i) => {
    const rg = buildOneHornedRhino(mats);
    rg.position.set(rc.x + rc.r, terrainHeightAt(rc.x + rc.r, rc.z), rc.z);
    root.add(rg);
    return { group: rg, homeX: rc.x, homeZ: rc.z, radius: rc.r, angle: i * 2.4, speed: rc.spd };
  });

  // Tall swaying Elephant Grass blades across Chitwan Sanctuary
  const randGrass = seededRandom(999);
  const grassCount = 240;
  const bladeGeo = new THREE.ConeGeometry(0.18, 1.9, 4);
  bladeGeo.translate(0, 0.95, 0);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
  const grassMesh = new THREE.InstancedMesh(bladeGeo, grassMat, grassCount);
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  for (let i = 0; i < grassCount; i++) {
    const ang = randGrass() * Math.PI * 2;
    const rad = 4 + randGrass() * 24;
    const gx = 78 + Math.cos(ang) * rad;
    const gz = 50 + Math.sin(ang) * rad;
    const gy = terrainHeightAt(gx, gz);
    dummy.position.set(gx, gy - 0.1, gz);
    dummy.rotation.set((randGrass() - 0.5) * 0.2, randGrass() * Math.PI, (randGrass() - 0.5) * 0.2);
    dummy.scale.set(0.8 + randGrass() * 0.6, 0.75 + randGrass() * 0.85, 0.8 + randGrass() * 0.6);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(i, dummy.matrix);
    colorTmp.setHSL(0.24 + (randGrass() - 0.5) * 0.06, 0.45, 0.28 + randGrass() * 0.12);
    grassMesh.setColorAt(i, colorTmp);
  }
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  grassMesh.computeBoundingSphere();
  root.add(grassMesh);

  // 11. Bhaktapur Shikhara Shrine + Sagarmatha Base Camp + Trail Signposts
  const shrine = buildShikharaShrine(mats);
  shrine.position.set(46, terrainHeightAt(46, -38), -38);
  shrine.rotation.y = -Math.PI * 0.5;
  root.add(shrine);
  addCollider(46, -38, 3.2);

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

  root.add(
    buildOverheadFlagString(
      new THREE.Vector3(-4, terrainHeightAt(-4, -73) + 4.4, -73),
      new THREE.Vector3(18, terrainHeightAt(18, -73) + 4.4, -73),
      mats,
      prayerFlagMeshes,
      true,
    ),
  );

  // Directional Trail Signposts at major intersections
  [
    [13, 39],
    [-22, 19],
    [35, 11],
    [-46, 4],
  ].forEach(([sx, sz]) => {
    const sp = buildTrailSignpost(mats);
    sp.position.set(sx, terrainHeightAt(sx, sz), sz);
    root.add(sp);
  });

  // Hand-stacked stone Mani walls
  [
    { x: 11, z: -42, rot: -0.35, len: 4.8 },
    { x: -1, z: -53, rot: 0.25, len: 5.2 },
    { x: 12, z: -61, rot: -0.2, len: 4.6 },
    { x: -53, z: -60, rot: 0.4, len: 4.2 },
  ].forEach((m) => {
    const mw = buildManiWall(mats, m.len);
    mw.position.set(m.x, terrainHeightAt(m.x, m.z), m.z);
    mw.rotation.y = m.rot;
    root.add(mw);
    addCollider(m.x, m.z, 1.3);
  });

  // 12. Instanced Himalayan Pine / Sal Forest & Crimson Rhododendrons (Lali Gurans)
  const randTree = seededRandom(555);
  const pinePositions: { x: number; y: number; z: number; s: number; rot: number }[] = [];
  const rhodoPositions: { x: number; y: number; z: number; s: number; rot: number }[] = [];

  const isClear = (x: number, z: number): boolean => {
    if (Math.hypot(x, z - 22) < 19.5) return false;
    if (Math.hypot(x + 2, z - 58) < 17.5) return false;
    if (Math.hypot(x + 44, z + 26) < 19.5) return false;
    if (Math.hypot(x - POND_CENTER.x, z - POND_CENTER.z) < 12.8) return false;
    if (Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z) < LAKE_RADIUS + 4.0) return false;
    if (Math.hypot(x + 36, z - 56) < 8) return false;
    if (Math.hypot(x - 48, z - 12) < 15) return false;
    if (Math.hypot(x - 78, z - 48) < 14) return false;
    if (Math.hypot(x + 58, z + 80) < 26) return false; // Keep arid Mustang canyon treeless!
    if (Math.hypot(x - 46, z + 38) < 10) return false;
    if (Math.hypot(x - 8, z + 68) < 14) return false;
    if (Math.abs(x - riverCenterX(z)) < riverHalfWidth(z) + 3.8) return false;
    if (isNearPath(x, z)) return false;
    return true;
  };

  for (let i = 0; i < 520; i++) {
    const ang = randTree() * Math.PI * 2;
    const rad = 16 + Math.pow(randTree(), 0.72) * 124;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = terrainHeightAt(x, z);
    if (y < 1.2 || y > 22) continue;
    if (!isClear(x, z)) continue;
    const nearLumbini = Math.hypot(x - POND_CENTER.x, z - POND_CENTER.z) < 28;
    if ((nearLumbini && randTree() < 0.55) || randTree() < 0.2) {
      rhodoPositions.push({ x, y, z, s: 0.8 + randTree() * 0.55, rot: randTree() * Math.PI * 2 });
    } else {
      pinePositions.push({ x, y, z, s: 0.78 + randTree() * 0.68, rot: randTree() * Math.PI * 2 });
    }
  }

  if (pinePositions.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.3, 2.2, 6);
    trunkGeo.translate(0, 1.1, 0);
    const trunkMesh = new THREE.InstancedMesh(trunkGeo, mats.woodDark, pinePositions.length);
    const cone1Geo = new THREE.ConeGeometry(1.9, 3.6, 7);
    cone1Geo.translate(0, 3.2, 0);
    const cone1Mesh = new THREE.InstancedMesh(cone1Geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), pinePositions.length);
    const cone2Geo = new THREE.ConeGeometry(1.35, 3.0, 7);
    cone2Geo.translate(0, 5.1, 0);
    const cone2Mesh = new THREE.InstancedMesh(cone2Geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }), pinePositions.length);

    pinePositions.forEach((p, idx) => {
      dummy.position.set(p.x, p.y - 0.15, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(idx, dummy.matrix);
      cone1Mesh.setMatrixAt(idx, dummy.matrix);
      cone2Mesh.setMatrixAt(idx, dummy.matrix);
      colorTmp.setHSL(0.32 + (randTree() - 0.5) * 0.05, 0.38, 0.2 + randTree() * 0.08);
      cone1Mesh.setColorAt(idx, colorTmp);
      colorTmp.offsetHSL(0.01, 0.02, 0.05);
      cone2Mesh.setColorAt(idx, colorTmp);
      if (Math.hypot(p.x, p.z) < 116) addCollider(p.x, p.z, 0.65 * p.s);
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

  if (rhodoPositions.length > 0) {
    const rTrunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 2.0, 6);
    rTrunkGeo.translate(0, 1.0, 0);
    const rTrunk = new THREE.InstancedMesh(rTrunkGeo, mats.woodDark, rhodoPositions.length);
    const rCrownGeo = new THREE.DodecahedronGeometry(1.75, 0);
    rCrownGeo.scale(1.15, 0.82, 1.15);
    rCrownGeo.translate(0, 2.9, 0);
    const rCrown = new THREE.InstancedMesh(rCrownGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }), rhodoPositions.length);

    rhodoPositions.forEach((p, idx) => {
      dummy.position.set(p.x, p.y - 0.1, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      rTrunk.setMatrixAt(idx, dummy.matrix);
      rCrown.setMatrixAt(idx, dummy.matrix);
      colorTmp.setHSL(0.96 + (randTree() - 0.5) * 0.04, 0.68, 0.38 + randTree() * 0.1);
      rCrown.setColorAt(idx, colorTmp);
      if (Math.hypot(p.x, p.z) < 116) addCollider(p.x, p.z, 0.62 * p.s);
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

  // Scattered Boulders
  const rockGeo = new THREE.DodecahedronGeometry(0.95, 0);
  const rockMesh = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({ color: 0x7b756c, roughness: 0.94 }), 120);
  let placedRocks = 0;
  for (let i = 0; i < 200 && placedRocks < 120; i++) {
    const rx = (randTree() - 0.5) * 230;
    const rz = (randTree() - 0.5) * 230;
    if (!isClear(rx, rz)) continue;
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

  // 13. Interactive Collectibles (25 Golden Diyo Relics)
  const relics: InteractiveRelic[] = RELICS.map((def) => {
    const rg = new THREE.Group();
    rg.add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.22, 10), mats.brassGold));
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

  // 14. Prayer Wheel Banks (15), Fire Braziers (8), Guide NPCs (8)
  const wheelBanks: InteractiveWheelBank[] = PRAYER_WHEEL_BANKS.map((def) => {
    const built = buildPrayerWheelBank(mats, def.count);
    built.group.position.set(def.x, terrainHeightAt(def.x, def.z), def.z);
    built.group.rotation.y = def.angle;
    root.add(built.group);
    addCollider(def.x, def.z, 0.9);
    return { def, group: built.group, cylinders: built.cylinders, halo: built.halo, angularVelocity: 0.4, spun: false };
  });

  const braziers: InteractiveBrazier[] = BRAZIERS.map((def) => {
    const built = buildBrazier(mats);
    built.group.position.set(def.x, terrainHeightAt(def.x, def.z), def.z);
    root.add(built.group);
    addCollider(def.x, def.z, 0.8);
    return { def, group: built.group, flameSprite: built.flameSprite, light: built.light, lit: false };
  });

  const guides: GuideInstance[] = GUIDE_NPCS.map((def) => {
    const npc = buildGuideNpc(def, mats);
    const by = terrainHeightAt(def.x, def.z);
    npc.position.set(def.x, by, def.z);
    root.add(npc);
    addCollider(def.x, def.z, 0.65);
    return { def, group: npc, baseY: by };
  });

  // 15. Living World: 10 Wandering Villagers & Doko Porters strolling along valley paths
  const villagerRoutes = [
    { ax: -2, az: 35, bx: -2, bz: 62, col: 0x8b2e2e, doko: false, spd: 0.14 },
    { ax: 4, az: 58, bx: 4, bz: 30, col: 0x2a5473, doko: true, spd: 0.11 },
    { ax: -10, az: 24, bx: -30, bz: 38, col: 0x4c6e3b, doko: false, spd: 0.1 },
    { ax: 6, az: 20, bx: 44, bz: 8, col: 0x6e4a2b, doko: true, spd: 0.08 },
    { ax: -38, az: -12, bx: -54, bz: -4, col: 0x9b4b22, doko: false, spd: 0.12 },
    { ax: -42, az: -35, bx: -54, bz: -68, col: 0x7b1d24, doko: true, spd: 0.07 },
    { ax: 48, az: 16, bx: 70, bz: 42, col: 0x3b6351, doko: true, spd: 0.08 },
    { ax: -4, az: 12, bx: 8, bz: -46, col: 0x4f3d66, doko: true, spd: 0.06 },
    { ax: -6, az: 56, bx: 4, bz: 66, col: 0xc28a24, doko: false, spd: 0.18 },
    { ax: -36, az: -14, bx: -52, bz: -14, col: 0x7b1d24, doko: false, spd: 0.12 },
  ];
  const villagers: VillagerWalker[] = villagerRoutes.map((vr, i) => {
    const vg = buildDokoVillager(mats, vr.col, vr.doko);
    root.add(vg);
    return { group: vg, ax: vr.ax, az: vr.az, bx: vr.bx, bz: vr.bz, t: (i * 0.17) % 1, dir: i % 2 === 0 ? 1 : -1, speed: vr.spd };
  });

  // 16. Wildlife: 4 Yaks + 5 Danphe Birds + 2 Himalayan Eagles
  const yaks: YakActor[] = [
    { x: 40, z: 27, r: 5.2, spd: 0.24 },
    { x: 52, z: -8, r: 4.5, spd: 0.2 },
    { x: -12, z: -61, r: 4.8, spd: 0.18 },
    { x: 18, z: -61, r: 4.2, spd: 0.22 },
  ].map((yh, i) => {
    const yg = buildYak(mats);
    yg.position.set(yh.x + yh.r, terrainHeightAt(yh.x + yh.r, yh.z), yh.z);
    root.add(yg);
    return { group: yg, homeX: yh.x, homeZ: yh.z, radius: yh.r, angle: i * 1.4, speed: yh.spd };
  });

  const birds: BirdActor[] = [
    { cx: -22, cz: -18, rx: 32, rz: 26, alt: 28, spd: 0.34 },
    { cx: 14, cz: -45, rx: 28, rz: 20, alt: 32, spd: 0.29 },
    { cx: 6, cz: 10, rx: 34, rz: 26, alt: 24, spd: 0.38 },
    { cx: -72, cz: 0, rx: 22, rz: 20, alt: 20, spd: 0.42 },
    { cx: -58, cz: -78, rx: 26, rz: 22, alt: 34, spd: 0.3 },
    { cx: 78, cz: 50, rx: 24, rz: 24, alt: 22, spd: 0.35 },
    { cx: 0, cz: 36, rx: 36, rz: 28, alt: 30, spd: 0.27 },
  ].map((b, i) => {
    const built = buildDanpheBird();
    if (i >= 5) built.group.scale.setScalar(1.45);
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
      phase: i * 1.7,
    };
  });

  // 17. Tihar Festival Floating Sky Lanterns (36 rising softly at Sunset & Night)
  const skyLanterns: SkyLanternActor[] = [];
  for (let i = 0; i < 36; i++) {
    const sl = buildSkyLantern(mats);
    const lx = (randLamp() - 0.5) * 140;
    const lz = (randLamp() - 0.5) * 140;
    const ly = 8 + randLamp() * 34;
    sl.position.set(lx, ly, lz);
    root.add(sl);
    skyLanterns.push({ group: sl, baseX: lx, baseZ: lz, y: ly, speed: 0.65 + randLamp() * 0.75, phase: randLamp() * Math.PI * 2 });
  }

  // 18. Night Sky Starfield & Crescent Moon
  const starfield = buildWeatherPoints(480, 380, 140, 0xfaf6ea, 1.4, 0);
  starfield.position.y = 45;
  root.add(starfield);

  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(7.5, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xfef0cb, transparent: true, opacity: 0 }),
  );
  moonMesh.position.set(-85, 108, -145);
  root.add(moonMesh);

  // 19. Dynamic Weather Clouds (Rain, Snow) & Night Fireflies
  const rainPoints = buildWeatherPoints(650, 96, 42, 0xbcd8ee, 0.28, 0);
  const snowPoints = buildWeatherPoints(520, 96, 40, 0xf6f8fc, 0.55, 0);
  const fireflyPoints = buildWeatherPoints(95, 120, 9, 0xffe066, 0.65, 0);
  root.add(rainPoints, snowPoints, fireflyPoints);

  // 20. Cascading Himalayan Waterfalls (animated foam texture + splash mist)
  const makeWaterfallTex = () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 128, 0);
    grad.addColorStop(0, 'rgba(180,228,248,0.18)');
    grad.addColorStop(0.25, 'rgba(225,244,255,0.85)');
    grad.addColorStop(0.5, 'rgba(130,205,235,0.68)');
    grad.addColorStop(0.75, 'rgba(235,248,255,0.88)');
    grad.addColorStop(1, 'rgba(180,228,248,0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.25 + (i % 4) * 0.14})`;
      const x = ((i * 37) % 108) + 8;
      const y = (i * 53) % 256;
      ctx.fillRect(x, y, 4 + (i % 6), 34 + (i % 42));
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const waterfallMats: THREE.MeshBasicMaterial[] = [];
  const waterfallSites = [
    // Northern River Gorge Waterfall feeding the glacial river
    { x: riverCenterX(-84), z: -88, h: 28, w: 10.5, rotY: 0 },
    // Western Phewa Lake Cliff Waterfall
    { x: LAKE_CENTER.x - LAKE_RADIUS - 3, z: -9, h: 20, w: 7.5, rotY: Math.PI / 2 - 0.25 },
  ];
  waterfallSites.forEach((wf) => {
    const tex = makeWaterfallTex();
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    waterfallMats.push(mat);

    const wGroup = new THREE.Group();
    const rockBack = new THREE.Mesh(
      new THREE.CylinderGeometry(wf.w * 0.72, wf.w * 1.15, wf.h + 4, 8),
      mats.stone,
    );
    rockBack.position.set(0, wf.h * 0.5 - 2, -2.5);
    rockBack.scale.set(1.3, 1, 0.72);
    wGroup.add(rockBack);

    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(wf.w, wf.h, 4, 8), mat);
    sheet.position.set(0, wf.h * 0.5, 0.9);
    sheet.rotation.x = 0.08;
    wGroup.add(sheet);

    const crest = new THREE.Mesh(
      new THREE.PlaneGeometry(wf.w * 1.08, 2.2),
      new THREE.MeshBasicMaterial({ color: 0xeef8ff, transparent: true, opacity: 0.72, depthWrite: false }),
    );
    crest.rotation.x = -Math.PI / 2;
    crest.position.set(0, wf.h - 0.2, 0.1);
    wGroup.add(crest);

    for (let m = 0; m < 4; m++) {
      const mist = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: mats.textures.glowSpriteMap,
          color: 0xdff2ff,
          transparent: true,
          opacity: 0.36,
          depthWrite: false,
        }),
      );
      mist.position.set((m - 1.5) * (wf.w * 0.24), 1.6 + (m % 2) * 0.9, 2.2);
      mist.scale.set(6.5, 4.2, 1);
      wGroup.add(mist);
    }

    wGroup.position.set(wf.x, RIVER_WATER_Y - 0.3, wf.z);
    wGroup.rotation.y = wf.rotY;
    root.add(wGroup);
  });

  // 21. River Rapids Foam Streaks drifting down the valley river
  const rapidFoamMeshes: THREE.Mesh[] = [];
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  for (let i = 0; i < 34; i++) {
    const rz = -76 + (i / 34) * 155;
    const rx = riverCenterX(rz) + (randLamp() - 0.5) * (riverHalfWidth(rz) * 1.25);
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(0.55 + randLamp() * 0.75, 2.4 + randLamp() * 2.2), foamMat);
    streak.rotation.x = -Math.PI / 2;
    streak.position.set(rx, RIVER_WATER_Y + 0.04, rz);
    streak.userData.laneOffset = (randLamp() - 0.5) * 0.95;
    streak.userData.zPos = rz;
    streak.userData.spd = 3.2 + randLamp() * 2.2;
    root.add(streak);
    rapidFoamMeshes.push(streak);
  }

  // 22. Drifting Mountain Cloud Banks wrapping the Himalayan skyline
  const cloudGroups: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf7f5f0,
    roughness: 1,
    metalness: 0,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  for (let i = 0; i < 16; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const r = 6.5 + randLamp() * 5.5;
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat);
      puff.scale.set(1.8, 0.58, 1.15);
      puff.position.set((p - puffs * 0.5) * 7.5, (p % 2) * 1.4, (randLamp() - 0.5) * 4);
      cg.add(puff);
    }
    const cx = (randLamp() - 0.5) * 260;
    const cy = 40 + randLamp() * 34;
    const cz = -155 + randLamp() * 220;
    cg.position.set(cx, cy, cz);
    cg.userData.speed = 1.4 + randLamp() * 1.8;
    cg.userData.baseY = cy;
    cg.userData.phase = randLamp() * Math.PI * 2;
    root.add(cg);
    cloudGroups.push(cg);
  }

  // 23. Changa Chet (Nepali Kite Flying) Stand near Durbar Square meadow
  const kiteStand = new THREE.Group();
  const ksBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 1.8), mats.stone);
  ksBase.position.y = 0.11;
  kiteStand.add(ksBase);
  [-0.95, 0.95].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 8), mats.woodDark);
    post.position.set(px, 1.1, -0.5);
    post.castShadow = true;
    kiteStand.add(post);
  });
  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), mats.woodDark);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, 2.05, -0.5);
  kiteStand.add(crossbar);
  // Spool (Lattai)
  const lattai = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.52, 10), mats.brassGold);
  lattai.rotation.z = Math.PI / 2;
  lattai.position.set(0, 0.55, 0.25);
  kiteStand.add(lattai);

  const kiteDisplayGroup = new THREE.Group();
  const kitePalette = [0xc92a35, 0xf2be49, 0x2563eb, 0x16a34a];
  kitePalette.forEach((col, i) => {
    const kMesh = new THREE.Group();
    const diamond = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.9),
      new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.7 }),
    );
    diamond.rotation.z = Math.PI / 4;
    kMesh.add(diamond);
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.65, 4),
      new THREE.MeshStandardMaterial({ color: 0xf4ede1, side: THREE.DoubleSide }),
    );
    tail.position.y = -0.8;
    kMesh.add(tail);
    kMesh.position.set((i - 1.5) * 1.4, 5.2 + (i % 2) * 1.8, -0.5 + (i % 2) * 0.7);
    kiteDisplayGroup.add(kMesh);
  });
  kiteStand.add(kiteDisplayGroup);
  const kiteHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.textures.glowSpriteMap,
      color: 0xf2be49,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  kiteHalo.position.set(0, 1.4, 0);
  kiteHalo.scale.set(2.4, 2.4, 1);
  kiteStand.add(kiteHalo);
  kiteStand.position.set(KITE_POS.x, terrainHeightAt(KITE_POS.x, KITE_POS.z), KITE_POS.z);
  root.add(kiteStand);
  addCollider(KITE_POS.x, KITE_POS.z, 1.15);

  // 24. Bhaktapur Clay Pottery Wheel Station near East Overlook
  const potteryGroup = new THREE.Group();
  const potPlinth = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, 0.28, 12), mats.stone);
  potPlinth.position.y = 0.14;
  potteryGroup.add(potPlinth);
  const wheelPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.56, 10), mats.woodDark);
  wheelPedestal.position.y = 0.48;
  potteryGroup.add(wheelPedestal);
  const potteryWheelDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.86, 0.12, 20),
    new THREE.MeshStandardMaterial({ color: 0x6b5848, roughness: 0.85 }),
  );
  potteryWheelDisk.position.y = 0.8;
  const wetClay = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.34, 0.52, 16),
    new THREE.MeshStandardMaterial({ color: 0x9c5534, roughness: 0.55 }),
  );
  wetClay.position.y = 0.3;
  potteryWheelDisk.add(wetClay);
  potteryGroup.add(potteryWheelDisk);
  // Drying terracotta gagri pots surrounding the wheel
  [
    [-1.15, 0.55, 0.3],
    [1.1, 0.4, 0.26],
    [0.85, -0.95, 0.34],
    [-0.95, -0.85, 0.24],
  ].forEach(([px, pz, r]) => {
    const pot = new THREE.Mesh(
      new THREE.SphereGeometry(r, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xb05832, roughness: 0.78 }),
    );
    pot.scale.set(1, 1.15, 1);
    pot.position.set(px, 0.28 + r * 0.9, pz);
    pot.castShadow = true;
    potteryGroup.add(pot);
  });
  const potHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.textures.glowSpriteMap,
      color: 0xf2a349,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  potHalo.position.set(0, 1.4, 0);
  potHalo.scale.set(2.4, 2.4, 1);
  potteryGroup.add(potHalo);
  potteryGroup.position.set(POTTERY_POS.x, terrainHeightAt(POTTERY_POS.x, POTTERY_POS.z), POTTERY_POS.z);
  root.add(potteryGroup);
  addCollider(POTTERY_POS.x, POTTERY_POS.z, 1.25);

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
    rhinos,
    villagers,
    birds,
    skyLanterns,
    floatingLamps,
    playerBoat,
    starfield,
    moonMesh,
    rainPoints,
    snowPoints,
    fireflyPoints,
    grassMesh,
    waterfallMats,
    rapidFoamMeshes,
    cloudGroups,
    kiteDisplayGroup,
    potteryWheelDisk,
    dispose,
  };
}

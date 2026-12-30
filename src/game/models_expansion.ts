import * as THREE from 'three';
import type { MaterialPalette } from './models';

function setShadow(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
}

function addContactShadow(parent: THREE.Object3D, radius: number, map: THREE.Texture, y = 0.03): void {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      opacity: 0.44,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  parent.add(m);
}

/** Two-tiered Tal Barahi Island Pagoda standing in the middle of Pokhara's Phewa Lake. */
export function buildTalBarahiTemple(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.72, 6.8), mats.stone);
  plinth.position.y = 0.36;
  g.add(plinth);

  const wall1 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.3, 4.2), mats.brick);
  wall1.position.y = 1.85;
  g.add(wall1);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.6, 4.38), mats.crimson);
  door.position.y = 1.5;
  g.add(door);

  const glow = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 4.4), mats.lanternGlow);
  glow.position.y = 1.35;
  g.add(glow);

  const roof1 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 4.6, 1.05, 4), mats.brassGold);
  roof1.rotation.y = Math.PI / 4;
  roof1.position.y = 3.2;
  g.add(roof1);

  const wall2 = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.5, 2.7), mats.brick);
  wall2.position.y = 4.2;
  g.add(wall2);

  const roof2 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 3.3, 1.1, 4), mats.brassGold);
  roof2.rotation.y = Math.PI / 4;
  roof2.position.y = 5.35;
  g.add(roof2);

  const gajur = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.5, 12), mats.brassGold);
  gajur.position.y = 6.55;
  g.add(gajur);

  // Corner marigold offering posts
  [-2.8, 2.8].forEach((px) => {
    [-2.8, 2.8].forEach((pz) => {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.55, 8), mats.lanternGlow);
      lamp.position.set(px, 0.98, pz);
      g.add(lamp);
    });
  });

  setShadow(g, true, true);
  return g;
}

/** Wooden Lakeside Boat Dock jutting into Phewa Lake. */
export function buildBoatDock(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.28, 3.6), mats.wood);
  deck.position.set(-2.2, 1.48, 0);
  g.add(deck);

  [-5.2, -2.2, 0.6].forEach((px) => {
    [-1.4, 1.4].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.6, 8), mats.woodDark);
      post.position.set(px, 0.9, pz);
      g.add(post);
    });
  });

  // Hanging dock lantern post
  const lanternPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.4, 6), mats.woodDark);
  lanternPole.position.set(-5.2, 3.1, -1.4);
  g.add(lanternPole);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.38), mats.lanternGlow);
  lamp.position.set(-5.2, 4.75, -1.4);
  g.add(lamp);

  setShadow(g, true, true);
  return g;
}

/** Hand-painted Nepali Wooden Rowboat (Dunga) for Phewa Lake. */
export function buildRowboat(
  mats: MaterialPalette,
  hullColor: number,
  stripeColor: number,
): { group: THREE.Group; oarL: THREE.Group; oarR: THREE.Group } {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.65 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.6 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.18, 3.8), mats.woodDark);
  floor.position.y = 0.12;
  g.add(floor);

  // Side walls
  [-0.78, 0.78].forEach((sx) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 3.8), hullMat);
    side.position.set(sx, 0.36, 0);
    side.rotation.z = sx < 0 ? 0.18 : -0.18;
    g.add(side);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.14, 3.65), stripeMat);
    stripe.position.set(sx * 1.02, 0.56, 0);
    g.add(stripe);
  });

  // Tapered bow & stern prows
  [-2.2, 2.2].forEach((sz) => {
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.84, 1.35, 4), hullMat);
    prow.rotation.x = sz > 0 ? Math.PI / 2 : -Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.scale.set(1.05, 1, 0.45);
    prow.position.set(0, 0.42, sz);
    g.add(prow);
  });

  // Thwart benches
  [-0.9, 0.15, 1.0].forEach((bz) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.1, 0.42), mats.wood);
    bench.position.set(0, 0.42, bz);
    g.add(bench);
  });

  // Tiny bow brass lantern for night lake rides
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.22, 8), mats.lanternGlow);
  lantern.position.set(0, 0.82, 2.05);
  g.add(lantern);

  // Articulated oars
  const makeOar = (side: number) => {
    const piv = new THREE.Group();
    piv.position.set(side * 0.88, 0.62, 0.1);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.25, 6), mats.wood);
    shaft.rotation.z = side * Math.PI * 0.42;
    shaft.position.x = side * 0.92;
    piv.add(shaft);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.28), stripeMat);
    blade.position.set(side * 1.9, -0.25, 0);
    piv.add(blade);
    return piv;
  };
  const oarL = makeOar(-1);
  const oarR = makeOar(1);
  g.add(oarL, oarR);

  setShadow(g, true, true);
  return { group: g, oarL, oarR };
}

/** Armored Greater One-Horned Rhinoceros of Chitwan National Park. */
export function buildOneHornedRhino(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const hideMat = new THREE.MeshStandardMaterial({ color: 0x5c5b58, roughness: 0.92, metalness: 0.04 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x454441, roughness: 0.88, metalness: 0.06 });

  // Heavy barrel torso
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.32, 2.65), hideMat);
  body.position.y = 1.28;
  g.add(body);

  // Iconic folded shoulder & hip armor plates
  const frontFold = new THREE.Mesh(new THREE.BoxGeometry(1.66, 1.25, 0.55), plateMat);
  frontFold.position.set(0, 1.32, 0.72);
  g.add(frontFold);
  const rearFold = new THREE.Mesh(new THREE.BoxGeometry(1.66, 1.2, 0.55), plateMat);
  rearFold.position.set(0, 1.3, -0.78);
  g.add(rearFold);

  // Head & long snout
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.86, 1.32), hideMat);
  head.position.set(0, 1.34, 1.72);
  head.rotation.x = 0.24;
  g.add(head);

  // Signature single nasal horn
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 10), mats.yakHorn);
  horn.position.set(0, 1.66, 2.32);
  horn.rotation.x = 0.35;
  g.add(horn);

  // Alert ears
  [-0.36, 0.36].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 6), plateMat);
    ear.position.set(ex, 1.88, 1.38);
    g.add(ear);
  });

  // 4 sturdy pillar legs
  [-0.56, 0.56].forEach((lx) => {
    [-0.9, 0.9].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.92, 8), hideMat);
      leg.position.set(lx, 0.46, lz);
      g.add(leg);
    });
  });

  addContactShadow(g, 1.9, mats.textures.contactShadowMap, 0.03);
  setShadow(g, true, true);
  return g;
}

/** Elevated timber Chitwan wildlife watchtower (Machan). */
export function buildChitwanWatchtower(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();

  // 4 tall timber stilts
  [-1.7, 1.7].forEach((sx) => {
    [-1.7, 1.7].forEach((sz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.2, 8), mats.woodDark);
      post.position.set(sx, 3.1, sz);
      g.add(post);
    });
  });

  // Platform deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.26, 4.4), mats.wood);
  deck.position.y = 4.2;
  g.add(deck);

  // Railings
  [
    [0, -2.05, 4.2, 0.12],
    [0, 2.05, 4.2, 0.12],
    [-2.05, 0, 0.12, 4.2],
    [2.05, 0, 0.12, 4.2],
  ].forEach(([rx, rz, rw, rd]) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.85, rd), mats.woodDark);
    rail.position.set(rx, 4.7, rz);
    g.add(rail);
  });

  // Thatched hip roof
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0xa6894d, roughness: 0.95 });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.85, 4), thatchMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 7.0;
  g.add(roof);

  // Leaning wooden ladder
  const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.85, 4.6, 0.16), mats.woodDark);
  ladder.position.set(0, 2.1, 2.65);
  ladder.rotation.x = -0.26;
  g.add(ladder);

  addContactShadow(g, 3.1, mats.textures.contactShadowMap, 0.03);
  setShadow(g, true, true);
  return g;
}

/** Towering Upper Mustang Red Sandstone Cliff with carved dark Sky Caves. */
export function buildMustangCliff(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const cliffMat = new THREE.MeshStandardMaterial({
    map: mats.textures.mustangCliffMap,
    roughness: 0.95,
    metalness: 0.02,
  });
  const caveMat = new THREE.MeshBasicMaterial({ color: 0x160c09 });

  const blocks = [
    { x: 0, y: 9.5, z: 0, w: 28, h: 19, d: 10 },
    { x: -13, y: 7.5, z: 3, w: 12, h: 15, d: 9 },
    { x: 13, y: 8.2, z: 2.5, w: 11, h: 16.4, d: 8.5 },
    { x: 2, y: 18, z: -2, w: 19, h: 7.5, d: 8 },
  ];
  blocks.forEach((b) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), cliffMat);
    m.position.set(b.x, b.y, b.z);
    g.add(m);
  });

  // Carved Sky Cave openings dotted high along the sandstone face
  const caveCoords = [
    [-8, 9.2, 5.1],
    [-4, 10.6, 5.1],
    [0, 9.8, 5.1],
    [4, 11.4, 5.1],
    [8, 9.5, 5.1],
    [-6, 13.8, 5.1],
    [2, 14.5, 5.1],
    [6, 13.2, 5.1],
    [-12, 8.2, 7.6],
    [13, 10.0, 6.8],
  ];
  caveCoords.forEach(([cx, cy, cz]) => {
    const opening = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.0, 0.5), caveMat);
    opening.position.set(cx, cy, cz);
    g.add(opening);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 0.7), mats.woodDark);
    frame.position.set(cx, cy - 1.0, cz);
    g.add(frame);
  });

  setShadow(g, true, true);
  return g;
}

/** Lo Manthang-inspired Red/White/Grey striped Upper Mustang Gompa Monastery. */
export function buildMustangMonastery(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const stripeMat = new THREE.MeshStandardMaterial({
    map: mats.textures.mustangMonasteryMap,
    roughness: 0.88,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(10.5, 5.2, 7.4), stripeMat);
  body.position.y = 2.6;
  g.add(body);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.4, 5.0), mats.crimson);
  upper.position.y = 6.4;
  g.add(upper);

  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.45, 8.0), mats.brassGold);
  roofTrim.position.y = 5.3;
  g.add(roofTrim);

  // Heavy recessed black-framed Tibetan windows & doorway
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.0, 7.6), mats.woodDark);
  door.position.y = 1.5;
  g.add(door);
  const doorInner = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.4, 7.65), mats.lanternGlow);
  doorInner.position.y = 1.3;
  g.add(doorInner);

  [-3.2, 3.2].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 7.6), mats.windowGlow);
    win.position.set(wx, 3.4, 0);
    g.add(win);
  });

  // Golden rooftop dharma deer emblem / finial
  const finial = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.12, 8, 16), mats.brassGold);
  finial.position.set(0, 8.2, 0);
  g.add(finial);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.5, 10), mats.brassGold);
  spire.position.set(0, 8.95, 0);
  g.add(spire);

  addContactShadow(g, 7.2, mats.textures.contactShadowMap, 0.04);
  setShadow(g, true, true);
  return g;
}

/** Busy Kathmandu Asan Market Stall with colorful striped awning & goods! */
export function buildMarketStall(
  mats: MaterialPalette,
  stripeIndex: number,
  goods: 'spices' | 'brass' | 'pottery' | 'fabrics',
): THREE.Group {
  const g = new THREE.Group();
  const awningMat = new THREE.MeshStandardMaterial({
    map: mats.textures.marketStripes[stripeIndex % mats.textures.marketStripes.length],
    roughness: 0.85,
    side: THREE.DoubleSide,
  });

  // Timber frame posts
  [-1.7, 1.7].forEach((px) => {
    const backP = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.9, 6), mats.woodDark);
    backP.position.set(px, 1.45, -1.0);
    g.add(backP);
    const frontP = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.3, 6), mats.woodDark);
    frontP.position.set(px, 1.15, 1.1);
    g.add(frontP);
  });

  // Angled cloth canopy
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.7), awningMat);
  roof.position.set(0, 2.68, 0.05);
  roof.rotation.x = -Math.PI / 2 + 0.25;
  g.add(roof);

  // Wooden display table
  const table = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.9, 1.5), mats.wood);
  table.position.set(0, 0.45, 0.15);
  g.add(table);

  // Vibrant Nepali market wares
  if (goods === 'spices') {
    const spiceColors = [0xd99b26, 0xbf2c2a, 0xe86c1c, 0x5c7c2c];
    spiceColors.forEach((c, idx) => {
      const pile = new THREE.Mesh(
        new THREE.ConeGeometry(0.36, 0.46, 12),
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }),
      );
      pile.position.set(-1.15 + idx * 0.78, 1.12, 0.25);
      g.add(pile);
    });
  } else if (goods === 'brass') {
    for (let i = 0; i < 4; i++) {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.18, 0.24, 12), mats.brassGold);
      bowl.position.set(-1.1 + i * 0.75, 1.02, 0.2);
      g.add(bowl);
    }
  } else if (goods === 'pottery') {
    const clayMat = new THREE.MeshStandardMaterial({ color: 0xb05b3b, roughness: 0.88 });
    for (let i = 0; i < 4; i++) {
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), clayMat);
      pot.position.set(-1.1 + i * 0.72, 1.1, 0.25);
      g.add(pot);
    }
  } else {
    const fabricCols = [0xb4232d, 0x1e568c, 0xe6b228, 0x2c824c];
    fabricCols.forEach((c, idx) => {
      const roll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 1.15, 8),
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }),
      );
      roll.rotation.z = Math.PI / 2;
      roll.position.set(-0.7 + (idx % 2) * 1.4, 1.06 + Math.floor(idx / 2) * 0.28, 0.25);
      g.add(roll);
    });
  }

  addContactShadow(g, 2.3, mats.textures.contactShadowMap, 0.03);
  setShadow(g, true, true);
  return g;
}

/** Strolling villager or porter carrying a traditional bamboo doko basket. */
export function buildDokoVillager(mats: MaterialPalette, robeColor: number, withDoko: boolean): THREE.Group {
  const g = new THREE.Group();
  const robeMat = new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.86 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xbd8865, roughness: 0.72 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.36, 1.05, 8), robeMat);
  body.position.y = 0.72;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), skinMat);
  head.position.y = 1.48;
  g.add(head);
  const topi = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.15, 10), mats.dhakaTopi);
  topi.position.y = 1.64;
  g.add(topi);

  if (withDoko) {
    const dokoMat = new THREE.MeshStandardMaterial({ color: 0xb08a52, roughness: 0.92 });
    const doko = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.16, 0.65, 8), dokoMat);
    doko.position.set(0, 1.12, -0.32);
    g.add(doko);
  }
  setShadow(g, true, true);
  return g;
}

/** Tihar Festival Floating Sky Lantern. */
export function buildSkyLantern(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const paper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.24, 0.72, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd175, transparent: true, opacity: 0.92 }),
  );
  g.add(paper);
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.textures.glowSpriteMap,
      color: 0xffae34,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  glow.scale.set(2.2, 2.2, 1);
  g.add(glow);
  return g;
}

/** Whitewashed stone Chorten gateway shrine. */
export function buildStupaChorten(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 2.4), mats.stupaWhite);
  base.position.y = 0.5;
  g.add(base);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 2.5), mats.crimson);
  trim.position.y = 1.05;
  g.add(trim);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.stupaWhite);
  dome.position.y = 1.12;
  g.add(dome);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.25, 10), mats.brassGold);
  spire.position.y = 2.6;
  g.add(spire);
  addContactShadow(g, 1.8, mats.textures.contactShadowMap, 0.03);
  setShadow(g, true, true);
  return g;
}

/** Carved courtyard signpost marking Nepal trails. */
export function buildTrailSignpost(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.5, 6), mats.woodDark);
  post.position.y = 1.25;
  g.add(post);
  [0, 1.1, -0.9].forEach((rot, idx) => {
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.28, 0.08), idx === 1 ? mats.crimson : mats.wood);
    board.position.set(0, 2.15 - idx * 0.34, 0);
    board.rotation.y = rot;
    g.add(board);
  });
  setShadow(g, true, true);
  return g;
}

/** Carved courtyard Madal folk drum station prop. */
export function buildMadalStation(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.5, 24), mats.crimson);
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.03;
  g.add(rug);

  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.65), mats.woodDark);
  stand.position.y = 0.25;
  g.add(stand);

  // Iconic double-headed wooden Madal cylinder
  const madal = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.96, 14), mats.wood);
  madal.rotation.z = Math.PI / 2;
  madal.position.y = 0.72;
  g.add(madal);

  [-0.48, 0.48].forEach((hx) => {
    const skin = new THREE.Mesh(new THREE.CircleGeometry(hx < 0 ? 0.22 : 0.28, 12), mats.stupaWhite);
    skin.rotation.y = hx < 0 ? -Math.PI / 2 : Math.PI / 2;
    skin.position.set(hx, 0.72, 0);
    g.add(skin);
  });

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.textures.glowSpriteMap,
      color: 0xffd166,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  halo.position.y = 1.65;
  halo.scale.set(1.2, 1.2, 1);
  g.add(halo);

  setShadow(g, true, true);
  return g;
}

/** Carved courtyard Bagh-Chal stone table prop on the West Pati veranda. */
export function buildBaghChalTable(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.52, 0.75, 8), mats.stoneDark);
  base.position.y = 0.375;
  g.add(base);

  const board = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 1.25), mats.brassGold);
  board.position.y = 0.78;
  g.add(board);

  // Corner brass tigers
  [-0.45, 0.45].forEach((px) => {
    [-0.45, 0.45].forEach((pz) => {
      const piece = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 8), mats.crimson);
      piece.position.set(px, 0.94, pz);
      g.add(piece);
    });
  });

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.textures.glowSpriteMap,
      color: 0xffd166,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  halo.position.y = 1.65;
  halo.scale.set(1.2, 1.2, 1);
  g.add(halo);

  setShadow(g, true, true);
  return g;
}

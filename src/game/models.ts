import * as THREE from 'three';
import type { GuideNpcDef } from './data';
import type { BridgeDef } from './terrain';
import type { ProceduralTextureSet } from './textures';

export interface MaterialPalette {
  brick: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  flagstone: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  stoneDark: THREE.MeshStandardMaterial;
  roofTile: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  brassGold: THREE.MeshPhysicalMaterial;
  bronze: THREE.MeshStandardMaterial;
  stupaWhite: THREE.MeshStandardMaterial;
  harmikaEyes: THREE.MeshStandardMaterial;
  mudPlaster: THREE.MeshStandardMaterial;
  crimson: THREE.MeshStandardMaterial;
  marigold: THREE.MeshStandardMaterial;
  dhakaTopi: THREE.MeshStandardMaterial;
  lanternGlow: THREE.MeshStandardMaterial;
  windowGlow: THREE.MeshStandardMaterial;
  prayerFlagMats: THREE.MeshStandardMaterial[];
  lotusPetal: THREE.MeshStandardMaterial;
  lotusPad: THREE.MeshStandardMaterial;
  yakFur: THREE.MeshStandardMaterial;
  yakHorn: THREE.MeshStandardMaterial;
  textures: ProceduralTextureSet;
  dispose: () => void;
}

export function buildMaterialPalette(textures: ProceduralTextureSet): MaterialPalette {
  const disposables: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const brick = track(
    new THREE.MeshStandardMaterial({
      map: textures.brickMap,
      bumpMap: textures.brickBump,
      bumpScale: 0.04,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );

  const wood = track(
    new THREE.MeshStandardMaterial({
      map: textures.woodCarvedMap,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );

  const woodDark = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b2214,
      roughness: 0.82,
      metalness: 0.05,
    }),
  );

  const flagstone = track(
    new THREE.MeshStandardMaterial({
      map: textures.flagstoneMap,
      roughness: 0.86,
      metalness: 0.04,
    }),
  );

  const stone = track(
    new THREE.MeshStandardMaterial({
      color: 0x8f8578,
      roughness: 0.9,
      metalness: 0.04,
    }),
  );

  const stoneDark = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c554c,
      roughness: 0.92,
      metalness: 0.05,
    }),
  );

  const roofTile = track(
    new THREE.MeshStandardMaterial({
      map: textures.roofTileMap,
      roughness: 0.72,
      metalness: 0.08,
    }),
  );

  const slateRoof = track(
    new THREE.MeshStandardMaterial({
      color: 0x45494e,
      roughness: 0.78,
      metalness: 0.12,
    }),
  );

  const brassGold = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf0be4a,
      roughness: 0.22,
      metalness: 0.92,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
    }),
  );

  const bronze = track(
    new THREE.MeshStandardMaterial({
      color: 0xb07c36,
      roughness: 0.34,
      metalness: 0.84,
    }),
  );

  const stupaWhite = track(
    new THREE.MeshStandardMaterial({
      map: textures.stupaWhiteMap,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );

  const harmikaEyes = track(
    new THREE.MeshStandardMaterial({
      map: textures.harmikaEyesMap,
      roughness: 0.42,
      metalness: 0.28,
    }),
  );

  const mudPlaster = track(
    new THREE.MeshStandardMaterial({
      color: 0xc9ab88,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );

  const crimson = track(
    new THREE.MeshStandardMaterial({
      color: 0x9b1f27,
      roughness: 0.68,
      metalness: 0.08,
    }),
  );

  const marigold = track(
    new THREE.MeshStandardMaterial({
      color: 0xf08c18,
      roughness: 0.78,
      metalness: 0.02,
    }),
  );

  const dhakaTopi = track(
    new THREE.MeshStandardMaterial({
      map: textures.dhakaTopiMap,
      roughness: 0.82,
      metalness: 0.02,
    }),
  );

  const lanternGlow = track(
    new THREE.MeshStandardMaterial({
      color: 0xffe29c,
      emissive: 0xffa42c,
      emissiveIntensity: 0.8,
      roughness: 0.3,
    }),
  );

  const windowGlow = track(
    new THREE.MeshStandardMaterial({
      color: 0x3a2a1c,
      emissive: 0xffa83c,
      emissiveIntensity: 0.15,
      roughness: 0.5,
    }),
  );

  const prayerFlagMats = textures.prayerFlagMaps.map((t) =>
    track(
      new THREE.MeshStandardMaterial({
        map: t,
        roughness: 0.86,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    ),
  );

  const lotusPetal = track(
    new THREE.MeshStandardMaterial({
      color: 0xef8fb0,
      roughness: 0.58,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  const lotusPad = track(
    new THREE.MeshStandardMaterial({
      color: 0x3a6f42,
      roughness: 0.68,
      metalness: 0.02,
    }),
  );

  const yakFur = track(
    new THREE.MeshStandardMaterial({
      color: 0x261f1a,
      roughness: 0.96,
      metalness: 0.0,
    }),
  );

  const yakHorn = track(
    new THREE.MeshStandardMaterial({
      color: 0xd8cab2,
      roughness: 0.55,
      metalness: 0.05,
    }),
  );

  return {
    brick,
    wood,
    woodDark,
    flagstone,
    stone,
    stoneDark,
    roofTile,
    slateRoof,
    brassGold,
    bronze,
    stupaWhite,
    harmikaEyes,
    mudPlaster,
    crimson,
    marigold,
    dhakaTopi,
    lanternGlow,
    windowGlow,
    prayerFlagMats,
    lotusPetal,
    lotusPad,
    yakFur,
    yakHorn,
    textures,
    dispose: () => {
      disposables.forEach((m) => m.dispose());
    },
  };
}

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
      opacity: 0.45,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  parent.add(m);
}

/** Iconic 5-tier Nyatapola-inspired Newari Pagoda Temple */
export function buildNyatapolaPagoda(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();

  // 4 stepped brick plinths
  const plinthSizes = [
    { w: 11.4, h: 0.72 },
    { w: 9.6, h: 0.72 },
    { w: 7.9, h: 0.72 },
    { w: 6.3, h: 0.72 },
  ];
  let y = 0;
  plinthSizes.forEach((p) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.w), mats.brick);
    slab.position.y = y + p.h * 0.5;
    g.add(slab);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.28, 0.14, p.w + 0.28), mats.stone);
    lip.position.y = y + p.h;
    g.add(lip);
    y += p.h;
  });

  // Grand south stairway descending from plinth top to ground
  const stepCount = 9;
  for (let i = 0; i < stepCount; i++) {
    const stY = (stepCount - i) * (y / stepCount);
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.8, stY, 0.55), mats.stone);
    step.position.set(0, stY * 0.5, 3.2 + i * 0.52);
    g.add(step);
  }
  // Stairway cheek walls
  [-1.6, 1.6].forEach((sx) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.6, 4.9), mats.brick);
    cheek.position.set(sx, 0.8, 5.4);
    cheek.rotation.x = 0.42;
    g.add(cheek);
  });

  // 5 Pagoda tiers tapering upward with flared terracotta roofs & golden eaves
  const tiers = [
    { wallW: 4.5, wallH: 2.8, roofW: 7.4, roofH: 1.15 },
    { wallW: 3.7, wallH: 2.1, roofW: 6.3, roofH: 1.05 },
    { wallW: 3.0, wallH: 1.75, roofW: 5.2, roofH: 0.96 },
    { wallW: 2.35, wallH: 1.45, roofW: 4.15, roofH: 0.88 },
    { wallW: 1.75, wallH: 1.25, roofW: 3.2, roofH: 0.92 },
  ];

  tiers.forEach((tier, idx) => {
    // Core brick sanctum wall
    const wall = new THREE.Mesh(new THREE.BoxGeometry(tier.wallW, tier.wallH, tier.wallW), mats.brick);
    wall.position.y = y + tier.wallH * 0.5;
    g.add(wall);

    // Carved wooden window/door band on ground tier
    if (idx === 0) {
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.05, tier.wallW + 0.16), mats.wood);
      doorFrame.position.y = y + 1.02;
      g.add(doorFrame);
      const innerDoor = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.6, tier.wallW + 0.24), mats.crimson);
      innerDoor.position.y = y + 0.85;
      g.add(innerDoor);
      const brassArch = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.35, tier.wallW + 0.28), mats.brassGold);
      brassArch.position.y = y + 1.9;
      g.add(brassArch);
      // Warm interior lamp glow visible inside shrine doorway
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.65, tier.wallW + 0.26), mats.lanternGlow);
      glow.position.y = y + 0.65;
      g.add(glow);
    }

    // Carved wooden corner struts (tundals) angling up to support eaves
    const strutGeo = new THREE.BoxGeometry(0.18, 1.35, 0.18);
    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sz) => {
        const strut = new THREE.Mesh(strutGeo, mats.woodDark);
        strut.position.set(sx * (tier.wallW * 0.52), y + tier.wallH * 0.72, sz * (tier.wallW * 0.52));
        strut.rotation.z = -sx * 0.52;
        strut.rotation.x = sz * 0.52;
        g.add(strut);
      });
    });

    // Flared pagoda hip roof (4-sided cone/frustum)
    const roof = new THREE.Mesh(
      new THREE.CylinderGeometry(tier.wallW * 0.48, tier.roofW * 0.72, tier.roofH, 4),
      mats.roofTile,
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = y + tier.wallH + tier.roofH * 0.32;
    g.add(roof);

    // Gilded bronze eave edge band
    const eave = new THREE.Mesh(
      new THREE.BoxGeometry(tier.roofW * 0.99, 0.12, tier.roofW * 0.99),
      idx === 4 ? mats.brassGold : mats.woodDark,
    );
    eave.position.y = y + tier.wallH - 0.18;
    g.add(eave);

    // Hanging brass corner wind-bells
    const bellGeo = new THREE.ConeGeometry(0.11, 0.26, 8);
    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sz) => {
        const bell = new THREE.Mesh(bellGeo, mats.brassGold);
        bell.position.set(sx * (tier.roofW * 0.47), y + tier.wallH - 0.36, sz * (tier.roofW * 0.47));
        g.add(bell);
      });
    });

    y += tier.wallH + 0.22;
  });

  // Gilded Gajur pinnacle spire (LatheGeometry)
  const spirePts = [
    new THREE.Vector2(0.0, 0),
    new THREE.Vector2(0.62, 0.1),
    new THREE.Vector2(0.45, 0.45),
    new THREE.Vector2(0.55, 0.65),
    new THREE.Vector2(0.28, 1.05),
    new THREE.Vector2(0.32, 1.3),
    new THREE.Vector2(0.14, 2.0),
    new THREE.Vector2(0.02, 2.85),
  ];
  const gajur = new THREE.Mesh(new THREE.LatheGeometry(spirePts, 16), mats.brassGold);
  gajur.position.y = y + 0.4;
  g.add(gajur);

  // Twin Guardian Lions at the foot of the stairs
  const lionL = buildStoneLion(mats);
  lionL.position.set(-2.35, 0, 7.6);
  g.add(lionL);

  const lionR = buildStoneLion(mats);
  lionR.position.set(2.35, 0, 7.6);
  g.add(lionR);

  // Marigold festoon trim along lower eaves
  for (let i = -3; i <= 3; i++) {
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), mats.marigold);
    flower.position.set(i * 0.95, 5.45 - Math.abs(i) * 0.08, 3.65);
    g.add(flower);
  }

  addContactShadow(g, 8.2, mats.textures.contactShadowMap, 0.04);
  setShadow(g, true, true);
  return g;
}

/** Composite Stone Guardian Lion */
export function buildStoneLion(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 1.45), mats.stoneDark);
  base.position.y = 0.275;
  g.add(base);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.92), mats.stone);
  torso.position.set(0, 0.95, -0.05);
  torso.rotation.x = -0.2;
  g.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), mats.stone);
  chest.position.set(0, 1.18, 0.28);
  g.add(chest);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.5, 0.52), mats.stone);
  head.position.set(0, 1.56, 0.38);
  g.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.22), mats.crimson);
  snout.position.set(0, 1.48, 0.64);
  g.add(snout);

  // Forelegs
  [-0.22, 0.22].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.68, 8), mats.stone);
    leg.position.set(lx, 0.85, 0.38);
    g.add(leg);
  });

  // Mane crest
  const mane = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 8, 12), mats.stoneDark);
  mane.position.set(0, 1.54, 0.26);
  g.add(mane);

  setShadow(g, true, true);
  return g;
}

/** Iconic Whitewashed Great Stupa (Swayambhunath / Boudhanath) with animated Prayer Flags */
export function buildGreatStupa(mats: MaterialPalette): {
  group: THREE.Group;
  prayerFlagMeshes: THREE.Mesh[];
} {
  const g = new THREE.Group();
  const prayerFlagMeshes: THREE.Mesh[] = [];

  // 3 stepped white mandala terraces
  const terraceDefs = [
    { w: 18.6, h: 0.9 },
    { w: 16.0, h: 0.95 },
    { w: 13.8, h: 0.85 },
  ];
  let y = 0;
  terraceDefs.forEach((t, idx) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.w), mats.stupaWhite);
    slab.position.y = y + t.h * 0.5;
    g.add(slab);

    // Subtle crimson trim line around each terrace edge
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(t.w + 0.12, 0.14, t.w + 0.12),
      idx === 1 ? mats.brassGold : mats.crimson,
    );
    trim.position.y = y + t.h;
    g.add(trim);
    y += t.h;
  });

  // Hemispherical whitewashed Garbha Dome (LatheGeometry)
  const domePts: THREE.Vector2[] = [];
  const domeRadius = 6.2;
  const domeHeight = 5.4;
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const ang = t * Math.PI * 0.5;
    domePts.push(new THREE.Vector2(Math.cos(ang) * domeRadius, Math.sin(ang) * domeHeight));
  }
  const dome = new THREE.Mesh(new THREE.LatheGeometry(domePts, 32), mats.stupaWhite);
  dome.position.y = y;
  g.add(dome);

  // Subtle gilded base ring on dome
  const domeRing = new THREE.Mesh(new THREE.TorusGeometry(domeRadius + 0.05, 0.18, 10, 32), mats.brassGold);
  domeRing.rotation.x = Math.PI / 2;
  domeRing.position.y = y + 0.12;
  g.add(domeRing);

  const domeTopY = y + domeHeight;

  // Golden Harmika Box painted with the All-Seeing Wisdom Eyes of Buddha on all 4 sides
  const harmikaGeo = new THREE.BoxGeometry(3.2, 2.35, 3.2);
  const harmikaMaterials = [
    mats.harmikaEyes,
    mats.harmikaEyes,
    mats.brassGold,
    mats.brassGold,
    mats.harmikaEyes,
    mats.harmikaEyes,
  ];
  const harmika = new THREE.Mesh(harmikaGeo, harmikaMaterials);
  harmika.position.y = domeTopY + 1.05;
  g.add(harmika);

  // Gilded stepped crown above Harmika
  const crown = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.34, 3.55), mats.crimson);
  crown.position.y = domeTopY + 2.32;
  g.add(crown);

  // 13-Tiered Golden Conical Spire (symbolizing stages of enlightenment)
  let sy = domeTopY + 2.55;
  for (let i = 0; i < 13; i++) {
    const t = i / 12;
    const r = THREE.MathUtils.lerp(1.42, 0.28, t);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r * 1.04, 0.24, 18), mats.brassGold);
    ring.position.y = sy + 0.12;
    g.add(ring);
    sy += 0.28;
  }

  // Gilded umbrella canopy (Chhatra) at the top
  const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.55, 18), mats.brassGold);
  umbrella.position.y = sy + 0.45;
  g.add(umbrella);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.3, 10), mats.brassGold);
  pole.position.y = sy + 0.7;
  g.add(pole);

  // Iconic radiating 5-color Prayer Flag cables sweeping down from the spire to outer corner posts
  const anchorTopY = sy + 0.18;
  const cableDirs = 8;
  const outerDist = 11.4;
  const outerY = 1.65;
  const lineMat = new THREE.LineBasicMaterial({ color: 0x2e2924 });
  const flagGeo = new THREE.PlaneGeometry(0.55, 0.62);

  for (let d = 0; d < cableDirs; d++) {
    const ang = (d / cableDirs) * Math.PI * 2 + Math.PI / 8;
    const ox = Math.cos(ang) * outerDist;
    const oz = Math.sin(ang) * outerDist;

    // Outer corner prayer pole
    if (d % 2 === 0) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.2, 8), mats.woodDark);
      post.position.set(ox, 1.6, oz);
      g.add(post);
    }

    const start = new THREE.Vector3(Math.cos(ang) * 0.6, anchorTopY, Math.sin(ang) * 0.6);
    const end = new THREE.Vector3(ox, outerY, oz);
    const mid = start.clone().lerp(end, 0.5);
    mid.y -= 1.45;
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const cablePts = curve.getPoints(16);
    const cable = new THREE.Line(new THREE.BufferGeometry().setFromPoints(cablePts), lineMat);
    g.add(cable);

    // Individual 5-color flags along the cable
    const numFlags = 11;
    for (let f = 1; f < numFlags; f++) {
      const ft = f / numFlags;
      const pt = curve.getPoint(ft);
      const fm = mats.prayerFlagMats[(f + d) % mats.prayerFlagMats.length];
      const flag = new THREE.Mesh(flagGeo, fm);
      flag.position.set(pt.x, pt.y - 0.3, pt.z);
      flag.rotation.y = -ang + Math.PI * 0.5;
      flag.userData.baseRotX = 0.08;
      flag.userData.phase = f * 0.55 + d * 0.8;
      g.add(flag);
      prayerFlagMeshes.push(flag);
    }
  }

  addContactShadow(g, 11.2, mats.textures.contactShadowMap, 0.05);
  setShadow(g, true, true);
  return { group: g, prayerFlagMeshes };
}

/** Newari Rest House (Pati) with carved timber colonnade & tiled roof */
export function buildPatiRestHouse(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.72, 4.4), mats.brick);
  base.position.y = 0.36;
  g.add(base);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.14, 4.6), mats.woodDark);
  deck.position.y = 0.79;
  g.add(deck);

  // Back carved timber screen wall
  const back = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.5, 0.25), mats.wood);
  back.position.set(0, 2.05, -1.75);
  g.add(back);

  // Front row of carved wooden pillars
  [-2.8, -0.95, 0.95, 2.8].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.5, 8), mats.woodDark);
    col.position.set(px, 2.05, 1.75);
    g.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.32), mats.crimson);
    cap.position.set(px, 3.22, 1.75);
    g.add(cap);
  });

  // Pitched tiled roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.1, 1.8, 4), mats.roofTile);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.12, 1, 0.74);
  roof.position.y = 4.15;
  g.add(roof);

  // Small gilded finial on ridge
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), mats.brassGold);
  fin.position.y = 5.1;
  g.add(fin);

  // Hanging brass courtyard lamp inside
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.32, 8), mats.lanternGlow);
  lamp.position.set(0, 2.75, 0.2);
  g.add(lamp);

  addContactShadow(g, 4.4, mats.textures.contactShadowMap, 0.03);
  setShadow(g, true, true);
  return g;
}

/** Sunken Carved Stone Waterspout (Dhunge Dhara / Royal Hiti) */
export function buildRoyalHiti(mats: MaterialPalette): { group: THREE.Group; waterStream: THREE.Mesh } {
  const g = new THREE.Group();

  // Outer stone curb walls forming a small courtyard basin
  const rimN = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.15, 0.5), mats.stone);
  rimN.position.set(0, 0.575, -1.9);
  g.add(rimN);
  const rimW = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 3.8), mats.stone);
  rimW.position.set(-1.95, 0.3, 0);
  g.add(rimW);
  const rimE = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 3.8), mats.stone);
  rimE.position.set(1.95, 0.3, 0);
  g.add(rimE);

  // Basin pool surface
  const poolMat = new THREE.MeshStandardMaterial({
    color: 0x2f8799,
    roughness: 0.15,
    metalness: 0.25,
    transparent: true,
    opacity: 0.88,
  });
  const pool = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 3.2), poolMat);
  pool.position.set(0, 0.11, 0);
  g.add(pool);

  // Carved Makara golden-stone spout protruding from north wall
  const spout = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 1.25), mats.brassGold);
  spout.position.set(0, 0.72, -1.25);
  g.add(spout);

  // Animated shimmering falling water arc
  const streamMat = new THREE.MeshBasicMaterial({
    color: 0xbdeef8,
    transparent: true,
    opacity: 0.78,
  });
  const waterStream = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.62, 8), streamMat);
  waterStream.position.set(0, 0.42, -0.62);
  waterStream.rotation.x = 0.22;
  g.add(waterStream);

  setShadow(g, true, true);
  return { group: g, waterStream };
}

/** Traditional Nepali Mud-Brick & Slate-Roof Mountain House */
export function buildVillageHouse(mats: MaterialPalette, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.6, 4.4), mats.stoneDark);
  base.position.y = 0.3;
  g.add(base);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.3, 4.0), mats.brick);
  lower.position.y = 1.75;
  g.add(lower);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.0, 3.8), mats.mudPlaster);
  upper.position.y = 3.9;
  g.add(upper);

  // Overhanging wooden balcony
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.14, 1.0), mats.woodDark);
  balcony.position.set(0, 2.95, 2.35);
  g.add(balcony);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.58, 0.12), mats.wood);
  rail.position.set(0, 3.3, 2.8);
  g.add(rail);

  // Door & glowing windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.65, 0.18), mats.woodDark);
  door.position.set(0, 1.45, 2.02);
  g.add(door);

  [-1.35, 1.35].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 0.16), mats.windowGlow);
    win.position.set(wx, 4.0, 1.92);
    g.add(win);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.9, 0.1), mats.woodDark);
    frame.position.set(wx, 4.0, 1.9);
    g.add(frame);
  });

  // Pitched slate roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 1.95, 4), mats.slateRoof);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.18, 1, 0.88);
  roof.position.y = 5.75;
  g.add(roof);

  // Drying marigold/maize hanging accents under eaves
  [-0.9, 0.9].forEach((mx) => {
    const maize = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.55, 6), mats.marigold);
    maize.position.set(mx, 2.65, 2.65);
    g.add(maize);
  });

  g.scale.setScalar(scale);
  addContactShadow(g, 3.6 * scale, mats.textures.contactShadowMap, 0.03);
  setShadow(g, true, true);
  return g;
}

/** Bhaktapur-inspired Curving Shikhara Terracotta Shrine */
export function buildShikharaShrine(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.7, 6.8), mats.stoneDark);
  base1.position.y = 0.35;
  g.add(base1);
  const base2 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.65, 5.2), mats.brick);
  base2.position.y = 1.0;
  g.add(base2);

  // Main sanctum chamber
  const chamber = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 3.4), mats.brick);
  chamber.position.y = 2.7;
  g.add(chamber);

  const doorway = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.8, 3.55), mats.woodDark);
  doorway.position.y = 2.25;
  g.add(doorway);

  // Iconic curving parabolic Shikhara tower via LatheGeometry
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const rad = Math.pow(1 - t * 0.84, 0.72) * 2.15;
    pts.push(new THREE.Vector2(rad, t * 6.8));
  }
  const tower = new THREE.Mesh(new THREE.LatheGeometry(pts, 4), mats.brick);
  tower.rotation.y = Math.PI / 4;
  tower.position.y = 4.05;
  g.add(tower);

  // Corner miniature turrets (urushringas)
  [-1.35, 1.35].forEach((tx) => {
    [-1.35, 1.35].forEach((tz) => {
      const mini = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.1, 4), mats.brick);
      mini.rotation.y = Math.PI / 4;
      mini.position.set(tx, 5.1, tz);
      g.add(mini);
    });
  });

  // Gilded ribbed amalaka & finial
  const amalaka = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.16, 8, 16), mats.brassGold);
  amalaka.rotation.x = Math.PI / 2;
  amalaka.position.y = 10.9;
  g.add(amalaka);
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.4, 12), mats.brassGold);
  finial.position.y = 11.6;
  g.add(finial);

  addContactShadow(g, 4.8, mats.textures.contactShadowMap, 0.04);
  setShadow(g, true, true);
  return g;
}

/** Ashoka Pillar at Lumbini Lotus Peace Garden */
export function buildAshokaPillar(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 2.6), mats.stoneDark);
  plinth.position.y = 0.25;
  g.add(plinth);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 6.8, 18), mats.mudPlaster);
  shaft.position.y = 3.9;
  g.add(shaft);

  const lotusBand = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.52, 0.65, 14), mats.stone);
  lotusBand.position.y = 7.4;
  g.add(lotusBand);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.1, 10, 18), mats.brassGold);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 7.76;
  g.add(ring);

  addContactShadow(g, 2.2, mats.textures.contactShadowMap, 0.03);
  setShadow(g, true, true);
  return g;
}

/** Serene white Mayadevi-inspired pavilion beside the Lotus Pond */
export function buildMayadeviPavilion(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.6, 5.4), mats.stupaWhite);
  body.position.y = 1.8;
  g.add(body);

  const roofRim = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.35, 6.0), mats.brassGold);
  roofRim.position.y = 3.7;
  g.add(roofRim);

  const sanctuary = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 3.2), mats.brassGold);
  sanctuary.position.y = 4.65;
  g.add(sanctuary);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.6, 12), mats.brassGold);
  spire.position.y = 6.75;
  g.add(spire);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.2, 5.55), mats.crimson);
  door.position.y = 1.1;
  g.add(door);

  addContactShadow(g, 5.8, mats.textures.contactShadowMap, 0.04);
  setShadow(g, true, true);
  return g;
}

/** Arched Nepali Timber Footbridge matching exact collision math in terrain.ts */
export function buildArchedBridge(mats: MaterialPalette, bridge: BridgeDef): THREE.Group {
  const g = new THREE.Group();
  g.position.set(bridge.x, 0, bridge.z);

  const segments = 14;
  const segW = bridge.width / segments;

  for (let i = 0; i < segments; i++) {
    const cx = -bridge.width * 0.5 + (i + 0.5) * segW;
    const t = cx / (bridge.width * 0.5);
    const y = bridge.deckY + (1 - t * t) * bridge.archHeight;
    const slope = (-2 * t * bridge.archHeight) / (bridge.width * 0.5);

    const plank = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.1, 0.22, bridge.depth), mats.wood);
    plank.position.set(cx, y - 0.1, 0);
    plank.rotation.z = Math.atan(slope);
    g.add(plank);

    // Side guardrails & posts
    if (i % 2 === 0 || i === segments - 1) {
      [-bridge.depth * 0.48, bridge.depth * 0.48].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.15, 6), mats.woodDark);
        post.position.set(cx, y + 0.52, pz);
        g.add(post);
      });
    }
    [-bridge.depth * 0.48, bridge.depth * 0.48].forEach((pz) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.14, 0.1, 0.1), mats.crimson);
      rail.position.set(cx, y + 0.96, pz);
      rail.rotation.z = Math.atan(slope);
      g.add(rail);
    });
  }

  // Stone abutment piers on each riverbank
  [-bridge.width * 0.48, bridge.width * 0.48].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.8, bridge.depth + 0.7), mats.stoneDark);
    pier.position.set(px, bridge.deckY - 1.35, 0);
    g.add(pier);
  });

  setShadow(g, true, true);
  return g;
}

/** Bank of interactive spinning bronze Mani Prayer Wheels */
export function buildPrayerWheelBank(
  mats: MaterialPalette,
  count: number,
): { group: THREE.Group; cylinders: THREE.Mesh[]; halo: THREE.Sprite } {
  const g = new THREE.Group();
  const width = count * 0.78 + 0.5;

  const base = new THREE.Mesh(new THREE.BoxGeometry(width, 0.82, 0.7), mats.stone);
  base.position.y = 0.41;
  g.add(base);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 0.2, 0.95), mats.crimson);
  roof.position.y = 2.15;
  g.add(roof);

  [-width * 0.46, width * 0.46].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.16), mats.woodDark);
    post.position.set(px, 1.48, 0);
    g.add(post);
  });

  const cylinders: THREE.Mesh[] = [];
  for (let i = 0; i < count; i++) {
    const cx = -((count - 1) * 0.78) * 0.5 + i * 0.78;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.86, 12), mats.brassGold);
    cyl.position.set(cx, 1.45, 0);
    // Raised gold band ring to make spinning visually unmistakable
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.035, 6, 12), mats.crimson);
    band.rotation.x = Math.PI / 2;
    cyl.add(band);
    g.add(cyl);
    cylinders.push(cyl);
  }

  // Subtle unspun halo marker sprite above wheel bank
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.textures.glowSpriteMap,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  halo.position.set(0, 2.75, 0);
  halo.scale.set(1.4, 1.4, 1);
  g.add(halo);

  setShadow(g, true, true);
  return { group: g, cylinders, halo };
}

/** Ceremonial Courtyard Fire Brazier (Aarati) */
export function buildBrazier(mats: MaterialPalette): {
  group: THREE.Group;
  flameSprite: THREE.Sprite;
  light: THREE.PointLight;
} {
  const g = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.65, 8), mats.stoneDark);
  plinth.position.y = 0.325;
  g.add(plinth);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.38, 0.48, 12), mats.bronze);
  bowl.position.y = 0.88;
  g.add(bowl);

  const charcoal = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.4, 0.14, 10), mats.stoneDark);
  charcoal.position.y = 1.08;
  g.add(charcoal);

  const flameSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.textures.glowSpriteMap,
      color: 0xffaa38,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  flameSprite.position.set(0, 1.72, 0);
  flameSprite.scale.set(1.85, 2.2, 1);
  g.add(flameSprite);

  const light = new THREE.PointLight(0xff9c34, 0, 14, 1.7);
  light.position.set(0, 1.9, 0);
  g.add(light);

  setShadow(g, true, true);
  return { group: g, flameSprite, light };
}

/** Hand-stacked stone Mani wall along Himalayan trails */
export function buildManiWall(mats: MaterialPalette, length = 5.4): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(length, 1.15, 0.9), mats.stoneDark);
  base.position.y = 0.575;
  g.add(base);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(length + 0.2, 0.2, 1.1), mats.stone);
  cap.position.y = 1.25;
  g.add(cap);
  const plaques = Math.floor(length / 0.95);
  for (let i = 0; i < plaques; i++) {
    const px = -length * 0.4 + i * (length * 0.8 / Math.max(1, plaques - 1));
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.44, 0.16), mats.stupaWhite);
    plaque.position.set(px, 1.5, 0);
    g.add(plaque);
  }
  setShadow(g, true, true);
  return g;
}

/** High-altitude Sagarmatha expedition tent */
export function buildExpeditionTent(mats: MaterialPalette, color: number): THREE.Group {
  const g = new THREE.Group();
  const tentMat = new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.05 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.65, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), tentMat);
  dome.scale.set(1.25, 0.95, 1.0);
  g.add(dome);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.12), mats.stoneDark);
  door.position.set(0, 0.52, 1.55);
  g.add(door);
  addContactShadow(g, 2.2, mats.textures.contactShadowMap, 0.03);
  setShadow(g, true, true);
  return g;
}

/** Articulated Local Nepali Cultural Guide NPC */
export function buildGuideNpc(def: GuideNpcDef, mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  g.rotation.y = def.facing;

  const robeMat = new THREE.MeshStandardMaterial({ color: def.robeColor, roughness: 0.8 });
  const accentMat = new THREE.MeshStandardMaterial({ color: def.accentColor, roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb98562, roughness: 0.58, metalness: 0.04 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1512, roughness: 0.72 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x19120e, roughness: 0.25 });

  // Robe / lower drape with subtle pleating
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.94, 16), robeMat);
  skirt.position.y = 0.48;
  g.add(skirt);

  // Shoes peeking beneath robe
  [-0.1, 0.1].forEach((sx) => {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.22), mats.woodDark);
    shoe.position.set(sx, 0.04, 0.06);
    g.add(shoe);
  });

  // Tapered anatomically proportioned torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.22, 0.58, 16), robeMat);
  torso.scale.set(1.06, 1, 0.7);
  torso.position.y = 1.2;
  g.add(torso);

  // Shoulder caps
  [-0.27, 0.27].forEach((sx) => {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), robeMat);
    sh.position.set(sx, 1.43, 0);
    g.add(sh);
  });

  // Layered waist sash (Patuka)
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.062, 10, 18), accentMat);
  sash.rotation.x = Math.PI / 2;
  sash.scale.set(1.06, 0.76, 1);
  sash.position.y = 0.98;
  g.add(sash);

  // Neck & sculpted Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 12), skinMat);
  neck.position.y = 1.54;
  g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 14), skinMat);
  head.scale.set(0.92, 1.06, 0.96);
  head.position.y = 1.72;
  g.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hairMat,
  );
  hair.position.set(0, 1.74, -0.02);
  g.add(hair);

  // Nose, eyes & ears
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.07, 8), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.71, 0.18);
  g.add(nose);

  [-0.06, 0.06].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMat);
    eye.position.set(ex, 1.745, 0.165);
    g.add(eye);
  });
  [-0.17, 0.17].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), skinMat);
    ear.scale.set(0.55, 1.0, 0.8);
    ear.position.set(ex, 1.72, 0);
    g.add(ear);
  });

  // Traditional headwear
  if (def.hatType === 'dhaka') {
    const topi = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.16, 14), mats.dhakaTopi);
    topi.position.set(0, 1.9, -0.02);
    topi.rotation.x = -0.14;
    g.add(topi);
  } else if (def.hatType === 'sherpa') {
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), accentMat);
    beanie.position.y = 1.77;
    g.add(beanie);
  } else if (def.hatType === 'shawl') {
    const shawl = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.065, 8, 16), accentMat);
    shawl.rotation.x = Math.PI / 2;
    shawl.position.y = 1.47;
    g.add(shawl);
  }

  // Arms folded in welcoming Namaste pose with visible hands
  [-0.28, 0.28].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.36, 6, 10), robeMat);
    arm.position.set(ax, 1.24, 0.14);
    arm.rotation.x = -0.82;
    arm.rotation.z = ax < 0 ? 0.35 : -0.35;
    g.add(arm);
  });
  const namasteHands = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), skinMat);
  namasteHands.scale.set(0.65, 1.25, 0.9);
  namasteHands.position.set(0, 1.29, 0.29);
  g.add(namasteHands);

  // Subtle overhead golden lantern beacon indicator
  const beacon = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.textures.glowSpriteMap,
      color: 0xffd166,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  beacon.position.y = 2.48;
  beacon.scale.set(0.9, 0.9, 1);
  g.add(beacon);

  addContactShadow(g, 0.72, mats.textures.contactShadowMap, 0.03);
  setShadow(g, true, true);
  return g;
}

/** Composite Himalayan Yak with curved horns & crimson tassel */
export function buildYak(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 1.65), mats.yakFur);
  body.position.y = 0.92;
  g.add(body);

  // Shaggy coat skirt
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.38, 1.55), mats.yakFur);
  skirt.position.y = 0.56;
  g.add(skirt);

  // Hump
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), mats.yakFur);
  hump.position.set(0, 1.28, 0.32);
  g.add(hump);

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.58), mats.yakFur);
  head.position.set(0, 1.05, 1.0);
  g.add(head);

  // Red brass bell tassel collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 6, 12), mats.crimson);
  collar.position.set(0, 0.98, 0.75);
  g.add(collar);
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 8), mats.brassGold);
  bell.position.set(0, 0.68, 0.88);
  g.add(bell);

  // Curved horns
  [-0.3, 0.3].forEach((hx) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.56, 8), mats.yakHorn);
    horn.position.set(hx, 1.38, 1.04);
    horn.rotation.z = hx < 0 ? 0.65 : -0.65;
    horn.rotation.x = 0.35;
    g.add(horn);
  });

  // 4 sturdy legs
  [-0.32, 0.32].forEach((lx) => {
    [-0.55, 0.55].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.58, 6), mats.yakFur);
      leg.position.set(lx, 0.29, lz);
      g.add(leg);
    });
  });

  addContactShadow(g, 1.2, mats.textures.contactShadowMap, 0.03);
  setShadow(g, true, true);
  return g;
}

/** Iridescent Danphe (Himalayan Monal) gliding bird */
export function buildDanpheBird(): { group: THREE.Group; wingL: THREE.Mesh; wingR: THREE.Mesh } {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e6091, roughness: 0.35, metalness: 0.45 });
  const crestMat = new THREE.MeshStandardMaterial({ color: 0x20a388, roughness: 0.3, metalness: 0.4 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xd96b27, roughness: 0.55 });

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 8), bodyMat);
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.42), tailMat);
  tail.position.z = -0.52;
  g.add(tail);

  const wingGeo = new THREE.BoxGeometry(0.95, 0.04, 0.36);
  const wingL = new THREE.Mesh(wingGeo, crestMat);
  wingL.position.set(-0.52, 0.05, 0);
  g.add(wingL);

  const wingR = new THREE.Mesh(wingGeo, crestMat);
  wingR.position.set(0.52, 0.05, 0);
  g.add(wingR);

  return { group: g, wingL, wingR };
}

/** Blooming Lotus pad & pink petals for Lumbini Pond */
export function buildLotusCluster(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.05, 14, 1, false, 0, Math.PI * 1.82), mats.lotusPad);
  g.add(pad);

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 6), mats.lotusPetal);
    petal.position.set(Math.cos(ang) * 0.16, 0.16, Math.sin(ang) * 0.16);
    petal.rotation.z = -Math.cos(ang) * 0.75;
    petal.rotation.x = Math.sin(ang) * 0.75;
    g.add(petal);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mats.marigold);
  core.position.y = 0.16;
  g.add(core);
  return g;
}

import * as THREE from 'three';
import { GLIDER_COLORS, OUTFITS } from './data';
import type { MaterialPalette } from './models';

export interface PlayerRig {
  group: THREE.Group;
  bodyTilt: THREE.Group;
  headGroup: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  pennant: THREE.Mesh;
  gliderWing: THREE.Group;
  setFirstPerson: (firstPerson: boolean) => void;
  applyOutfit: (outfitId: string) => void;
  applyGlider: (gliderId: string) => void;
  updateAnimation: (
    dt: number,
    speed: number,
    sprinting: boolean,
    grounded: boolean,
    gliding: boolean,
    squash: number,
  ) => void;
}

/**
 * High-detail articulated realistic Nepali Traveler with anatomical proportions,
 * sculpted facial features, hair, Dhaka Topi, layered Daura-Suruwal waistcoat with brass buttons,
 * woven pack with bedroll & steel flask, walking staff, unlockable outfits & paraglider colors!
 */
export function buildPlayerRig(mats: MaterialPalette): PlayerRig {
  const group = new THREE.Group();
  const bodyTilt = new THREE.Group();
  group.add(bodyTilt);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc28c68, roughness: 0.56, metalness: 0.04 });
  const dauraMat = new THREE.MeshStandardMaterial({ color: 0xf1e7d5, roughness: 0.82 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x262932, roughness: 0.78 });
  const sashMat = new THREE.MeshStandardMaterial({ color: 0xb4232d, roughness: 0.76 });
  const pantMat = new THREE.MeshStandardMaterial({ color: 0x3a322a, roughness: 0.86 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x241812, roughness: 0.55, metalness: 0.1 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x9b4d2a, roughness: 0.84 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1b1512, roughness: 0.72 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf5f2eb, roughness: 0.3 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x181310, roughness: 0.25 });

  // Pelvis & tailored hips
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.26, 14), pantMat);
  pelvis.position.y = 0.86;
  bodyTilt.add(pelvis);

  // Tapered chest / Daura coat skirt
  const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.31, 0.28, 16), dauraMat);
  coatSkirt.position.y = 0.96;
  bodyTilt.add(coatSkirt);

  // Sculpted torso / Nepalese waistcoat (Bhoto)
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.23, 0.54, 16), vestMat);
  chest.scale.set(1.06, 1, 0.68);
  chest.position.y = 1.24;
  bodyTilt.add(chest);

  // Shoulder caps for natural anatomical silhouette
  [-0.27, 0.27].forEach((sx) => {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), dauraMat);
    sh.position.set(sx, 1.44, 0);
    bodyTilt.add(sh);
  });

  // Collar + layered crimson waist sash (Patuka)
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.12, 12), dauraMat);
  collar.position.y = 1.54;
  bodyTilt.add(collar);

  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 10, 20), sashMat);
  sash.rotation.x = Math.PI / 2;
  sash.scale.set(1.08, 0.78, 1);
  sash.position.y = 0.98;
  bodyTilt.add(sash);

  // Brass waistcoat buttons down front
  [1.14, 1.26, 1.38].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), mats.brassGold);
    btn.position.set(0, by, 0.185);
    bodyTilt.add(btn);
  });

  // Articulated Head Group with neck, ears, hair, nose, eyes & brows
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.62;
  bodyTilt.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 12), skinMat);
  neck.position.y = -0.02;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 16), skinMat);
  head.scale.set(0.92, 1.06, 0.96);
  head.position.y = 0.15;
  headGroup.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hairMat,
  );
  hair.scale.set(0.95, 1.02, 1.0);
  hair.position.set(0, 0.17, -0.02);
  headGroup.add(hair);

  // Ears
  [-0.175, 0.175].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), skinMat);
    ear.scale.set(0.55, 1.05, 0.85);
    ear.position.set(ex, 0.15, 0);
    headGroup.add(ear);
  });

  // Nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.075, 8), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.14, 0.19);
  headGroup.add(nose);

  // Eyes & eyebrows
  [-0.064, 0.064].forEach((ex) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeWhiteMat);
    sclera.position.set(ex, 0.175, 0.155);
    headGroup.add(sclera);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), pupilMat);
    pupil.position.set(ex, 0.175, 0.176);
    headGroup.add(pupil);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.014, 0.02), hairMat);
    brow.position.set(ex, 0.215, 0.165);
    headGroup.add(brow);
  });

  // Detailed Dhaka Topi angled slightly back
  const topi = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.195, 0.16, 16), mats.dhakaTopi);
  topi.position.set(0, 0.34, -0.02);
  topi.rotation.x = -0.14;
  headGroup.add(topi);

  // Expedition Leather Pack, Bedroll & Steel Water Flask
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.22), packMat);
  pack.position.set(0, 1.24, -0.25);
  bodyTilt.add(pack);

  const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.24), bootMat);
  packFlap.position.set(0, 1.44, -0.25);
  bodyTilt.add(packFlap);

  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.48, 12), mats.brassGold);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 1.56, -0.26);
  bodyTilt.add(bedroll);

  const flask = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.18, 10), mats.brassGold);
  flask.position.set(-0.24, 1.15, -0.22);
  bodyTilt.add(flask);

  // Prayer flag backpack pennant
  const pennantPole = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.72, 6), mats.woodDark);
  pennantPole.position.set(0.18, 1.88, -0.32);
  bodyTilt.add(pennantPole);

  const pennant = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.18), mats.prayerFlagMats[2]);
  pennant.position.set(0.18, 2.15, -0.48);
  pennant.rotation.y = Math.PI / 2;
  bodyTilt.add(pennant);

  // Pokhara-inspired deployable 5-panel Paraglider Wing with clean guide lines
  const gliderWing = new THREE.Group();
  gliderWing.position.set(0, 3.05, 0);
  gliderWing.visible = false;
  const wingMats: THREE.MeshStandardMaterial[] = GLIDER_COLORS[0].panels.map(
    (col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.58, side: THREE.DoubleSide }),
  );
  wingMats.forEach((mat, idx) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.075, 1.48), mat);
    panel.position.set((idx - 2) * 0.92, -Math.abs(idx - 2) * 0.18, 0);
    panel.rotation.z = -(idx - 2) * 0.14;
    gliderWing.add(panel);
  });
  const lineMat = new THREE.LineBasicMaterial({ color: 0x241f1c });
  gliderWing.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -1.5, 0),
        new THREE.Vector3(-1.6, -0.15, 0),
      ]),
      lineMat,
    ),
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -1.5, 0),
        new THREE.Vector3(1.6, -0.15, 0),
      ]),
      lineMat,
    ),
  );
  bodyTilt.add(gliderWing);

  // Articulated legs with shaped thigh, calf & leather trekking boot
  const makeLeg = (offsetX: number) => {
    const hip = new THREE.Group();
    hip.position.set(offsetX, 0.82, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.32, 6, 12), pantMat);
    thigh.position.y = -0.22;
    hip.add(thigh);
    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.28, 6, 12), pantMat);
    calf.position.y = -0.5;
    hip.add(calf);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.14, 0.28), bootMat);
    boot.position.set(0, -0.73, 0.055);
    hip.add(boot);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.04, 0.3), mats.stoneDark);
    sole.position.set(0, -0.8, 0.055);
    hip.add(sole);
    return hip;
  };
  const legL = makeLeg(-0.135);
  const legR = makeLeg(0.135);
  bodyTilt.add(legL, legR);

  // Articulated arms with sleeves, cuffs, hands & carved walking staff
  const makeArm = (offsetX: number, withStaff: boolean) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(offsetX, 1.44, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 6, 10), dauraMat);
    upper.position.y = -0.16;
    shoulder.add(upper);
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.22, 6, 10), dauraMat);
    lower.position.set(0, -0.4, 0.04);
    lower.rotation.x = -0.18;
    shoulder.add(lower);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), skinMat);
    hand.position.set(0, -0.56, 0.075);
    shoulder.add(hand);

    if (withStaff) {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.72, 10), mats.woodDark);
      staff.position.set(0.03, -0.4, 0.19);
      staff.rotation.x = 0.16;
      shoulder.add(staff);
      const staffCap = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), mats.brassGold);
      staffCap.position.set(0.03, 0.44, 0.33);
      shoulder.add(staffCap);
    }
    return shoulder;
  };
  const armL = makeArm(-0.31, false);
  const armR = makeArm(0.31, true);
  bodyTilt.add(armL, armR);

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 1.55),
    new THREE.MeshBasicMaterial({
      map: mats.textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.04;
  group.add(shadowPlane);

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh && c !== shadowPlane) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  let walkPhase = 0;

  const setFirstPerson = (firstPerson: boolean) => {
    bodyTilt.visible = !firstPerson;
  };

  const applyOutfit = (outfitId: string) => {
    const o = OUTFITS.find((it) => it.id === outfitId) ?? OUTFITS[0];
    vestMat.color.setHex(o.vestColor);
    dauraMat.color.setHex(o.dauraColor);
    sashMat.color.setHex(o.sashColor);
    pantMat.color.setHex(o.pantColor);
    packMat.color.setHex(o.packColor);
    skinMat.color.setHex(o.skinColor);
  };

  const applyGlider = (gliderId: string) => {
    const g = GLIDER_COLORS.find((it) => it.id === gliderId) ?? GLIDER_COLORS[0];
    g.panels.forEach((col, i) => {
      if (wingMats[i]) wingMats[i].color.setHex(col);
    });
  };

  const updateAnimation = (
    dt: number,
    speed: number,
    sprinting: boolean,
    grounded: boolean,
    gliding: boolean,
    squash: number,
  ) => {
    gliderWing.visible = gliding;
    if (gliding) {
      gliderWing.rotation.z = Math.sin(walkPhase * 1.5) * 0.045;
    }

    const sy = 1 + squash;
    const sxz = 1 / Math.sqrt(Math.max(0.5, sy));
    bodyTilt.scale.set(sxz, sy, sxz);

    if (speed > 0.2 && grounded) {
      walkPhase += dt * (sprinting ? 14 : 9.2);
      const amp = sprinting ? 0.85 : 0.56;
      legL.rotation.x = Math.sin(walkPhase) * amp;
      legR.rotation.x = -Math.sin(walkPhase) * amp;
      armL.rotation.x = -Math.sin(walkPhase) * amp * 0.85;
      armR.rotation.x = Math.sin(walkPhase) * amp * 0.42;
      bodyTilt.position.y = Math.abs(Math.sin(walkPhase)) * (sprinting ? 0.11 : 0.055);
      bodyTilt.rotation.x = THREE.MathUtils.lerp(bodyTilt.rotation.x, sprinting ? 0.13 : 0.045, dt * 8);
      headGroup.rotation.y = Math.sin(walkPhase * 0.5) * 0.04;
    } else if (!grounded) {
      walkPhase += dt * 3;
      legL.rotation.x = THREE.MathUtils.lerp(legL.rotation.x, gliding ? 0.22 : 0.35, dt * 10);
      legR.rotation.x = THREE.MathUtils.lerp(legR.rotation.x, gliding ? 0.08 : -0.35, dt * 10);
      armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, gliding ? -2.2 : -0.5, dt * 10);
      armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, gliding ? -2.2 : -0.35, dt * 10);
      bodyTilt.rotation.x = THREE.MathUtils.lerp(bodyTilt.rotation.x, gliding ? 0.22 : -0.05, dt * 6);
    } else {
      walkPhase += dt * 1.65;
      legL.rotation.x = THREE.MathUtils.lerp(legL.rotation.x, 0, dt * 10);
      legR.rotation.x = THREE.MathUtils.lerp(legR.rotation.x, 0, dt * 10);
      armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, Math.sin(walkPhase) * 0.045, dt * 6);
      armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, -Math.sin(walkPhase) * 0.035, dt * 6);
      bodyTilt.position.y = THREE.MathUtils.lerp(bodyTilt.position.y, Math.sin(walkPhase) * 0.016, dt * 6);
      bodyTilt.rotation.x = THREE.MathUtils.lerp(bodyTilt.rotation.x, 0, dt * 8);
      headGroup.rotation.y = Math.sin(walkPhase * 0.45) * 0.1;
    }

    pennant.rotation.y = Math.PI / 2 + Math.sin(walkPhase * 1.9 + speed * 0.3) * (0.24 + speed * 0.02);
  };

  return {
    group,
    bodyTilt,
    headGroup,
    legL,
    legR,
    armL,
    armR,
    pennant,
    gliderWing,
    setFirstPerson,
    applyOutfit,
    applyGlider,
    updateAnimation,
  };
}

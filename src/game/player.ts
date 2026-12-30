import * as THREE from 'three';
import type { MaterialPalette } from './models';

export interface PlayerRig {
  group: THREE.Group;
  bodyTilt: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  pennant: THREE.Mesh;
  gliderWing: THREE.Group;
  setFirstPerson: (firstPerson: boolean) => void;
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
 * Articulated third-person Nepali Traveler character with Dhaka Topi, Daura-Suruwal,
 * woven backpack, carved walking staff, and a Pokhara-inspired deployable Paraglider Wing!
 */
export function buildPlayerRig(mats: MaterialPalette): PlayerRig {
  const group = new THREE.Group();
  const bodyTilt = new THREE.Group();
  group.add(bodyTilt);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc28c68, roughness: 0.68 });
  const dauraMat = new THREE.MeshStandardMaterial({ color: 0xf1e7d5, roughness: 0.82 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x262932, roughness: 0.85 });
  const pantMat = new THREE.MeshStandardMaterial({ color: 0x3a322a, roughness: 0.88 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x241812, roughness: 0.72 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x9b4d2a, roughness: 0.88 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.34), vestMat);
  torso.position.y = 1.18;
  bodyTilt.add(torso);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.36), dauraMat);
  collar.position.y = 1.48;
  bodyTilt.add(collar);

  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 0.38), mats.crimson);
  sash.position.y = 0.88;
  bodyTilt.add(sash);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), skinMat);
  head.position.y = 1.76;
  bodyTilt.add(head);

  const topi = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.225, 0.18, 12), mats.dhakaTopi);
  topi.position.set(0, 1.94, -0.02);
  topi.rotation.x = -0.14;
  bodyTilt.add(topi);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.26), packMat);
  pack.position.set(0, 1.24, -0.28);
  bodyTilt.add(pack);

  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.54, 10), mats.brassGold);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 1.56, -0.28);
  bodyTilt.add(bedroll);

  const pennantPole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.72, 6), mats.woodDark);
  pennantPole.position.set(0.2, 1.88, -0.34);
  bodyTilt.add(pennantPole);

  const pennant = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.18), mats.prayerFlagMats[2]);
  pennant.position.set(0.2, 2.15, -0.5);
  pennant.rotation.y = Math.PI / 2;
  bodyTilt.add(pennant);

  // Pokhara-inspired deployable 5-panel Paraglider / Prayer-Flag Wing!
  const gliderWing = new THREE.Group();
  gliderWing.position.set(0, 3.05, 0);
  gliderWing.visible = false;
  const wingCols = [0x2662a8, 0xf2eee4, 0xbf2c2a, 0x2c824c, 0xe6b228];
  wingCols.forEach((col, idx) => {
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.08, 1.45),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.65, side: THREE.DoubleSide }),
    );
    const ox = (idx - 2) * 0.92;
    panel.position.set(ox, -Math.abs(idx - 2) * 0.18, 0);
    panel.rotation.z = -(idx - 2) * 0.14;
    gliderWing.add(panel);
  });
  const lineMat = new THREE.LineBasicMaterial({ color: 0x241f1c });
  [-1.6, 1.6].forEach((lx) => {
    const pts = [new THREE.Vector3(0, 1.55, 0), new THREE.Vector3(lx, 2.9, 0)];
    bodyTilt.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  });
  bodyTilt.add(gliderWing);
  // Hide guide lines when glider isn't visible by toggling children lines directly inside gliderWing
  gliderWing.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -1.5, 0), new THREE.Vector3(-1.6, -0.15, 0)]),
      lineMat,
    ),
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -1.5, 0), new THREE.Vector3(1.6, -0.15, 0)]),
      lineMat,
    ),
  );
  // Remove the two static lines accidentally added to bodyTilt earlier
  bodyTilt.children
    .filter((c) => c instanceof THREE.Line)
    .forEach((l) => bodyTilt.remove(l));

  const makeLeg = (offsetX: number) => {
    const hip = new THREE.Group();
    hip.position.set(offsetX, 0.82, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.48, 4, 8), pantMat);
    thigh.position.y = -0.34;
    hip.add(thigh);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.3), bootMat);
    boot.position.set(0, -0.72, 0.06);
    hip.add(boot);
    return hip;
  };
  const legL = makeLeg(-0.14);
  const legR = makeLeg(0.14);
  bodyTilt.add(legL, legR);

  const makeArm = (offsetX: number, withStaff: boolean) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(offsetX, 1.44, 0);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.46, 4, 8), dauraMat);
    limb.position.y = -0.26;
    shoulder.add(limb);
    if (withStaff) {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.65, 8), mats.woodDark);
      staff.position.set(0.04, -0.42, 0.18);
      staff.rotation.x = 0.16;
      shoulder.add(staff);
      const staffCap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mats.brassGold);
      staffCap.position.set(0.04, 0.39, 0.31);
      shoulder.add(staffCap);
    }
    return shoulder;
  };
  const armL = makeArm(-0.34, false);
  const armR = makeArm(0.34, true);
  bodyTilt.add(armL, armR);

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({
      map: mats.textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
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
      gliderWing.rotation.z = Math.sin(walkPhase * 1.5) * 0.04;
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
      bodyTilt.position.y = Math.abs(Math.sin(walkPhase)) * (sprinting ? 0.12 : 0.06);
      bodyTilt.rotation.x = THREE.MathUtils.lerp(bodyTilt.rotation.x, sprinting ? 0.14 : 0.05, dt * 8);
    } else if (!grounded) {
      walkPhase += dt * 3;
      legL.rotation.x = THREE.MathUtils.lerp(legL.rotation.x, gliding ? 0.25 : 0.35, dt * 10);
      legR.rotation.x = THREE.MathUtils.lerp(legR.rotation.x, gliding ? 0.1 : -0.35, dt * 10);
      armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, gliding ? -2.2 : -0.5, dt * 10);
      armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, gliding ? -2.2 : -0.35, dt * 10);
      bodyTilt.rotation.x = THREE.MathUtils.lerp(bodyTilt.rotation.x, gliding ? 0.22 : -0.05, dt * 6);
    } else {
      walkPhase += dt * 1.8;
      legL.rotation.x = THREE.MathUtils.lerp(legL.rotation.x, 0, dt * 10);
      legR.rotation.x = THREE.MathUtils.lerp(legR.rotation.x, 0, dt * 10);
      armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, Math.sin(walkPhase) * 0.05, dt * 6);
      armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, -Math.sin(walkPhase) * 0.04, dt * 6);
      bodyTilt.position.y = THREE.MathUtils.lerp(bodyTilt.position.y, Math.sin(walkPhase) * 0.015, dt * 6);
      bodyTilt.rotation.x = THREE.MathUtils.lerp(bodyTilt.rotation.x, 0, dt * 8);
    }

    pennant.rotation.y = Math.PI / 2 + Math.sin(walkPhase * 1.9 + speed * 0.3) * (0.24 + speed * 0.02);
  };

  return { group, bodyTilt, legL, legR, armL, armR, pennant, gliderWing, setFirstPerson, updateAnimation };
}

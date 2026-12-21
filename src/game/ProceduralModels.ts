import * as THREE from 'three';
import { ProceduralTextures } from './ProceduralTextures';

export interface CharacterRig {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
}

export function createCharacterRig(opts: {
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  accentColor?: number;
  hasBackpack?: boolean;
  scale?: number;
}): CharacterRig {
  const s = opts.scale ?? 1;
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const skinMat = new THREE.MeshStandardMaterial({
    color: opts.skinColor,
    roughness: 0.65,
    metalness: 0.0,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: opts.shirtColor,
    roughness: 0.85,
    metalness: 0.0,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: opts.pantsColor,
    roughness: 0.9,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: opts.hairColor,
    roughness: 0.8,
    metalness: 0.05,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.1,
  });

  // Soft grounded contact shadow circle
  const shadowGeo = new THREE.CircleGeometry(0.45 * s, 16);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  group.add(contactShadow);

  // Torso (primary silhouette)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.28), shirtMat);
  torso.position.y = 1.12;
  torso.castShadow = true;
  body.add(torso);

  // Collar / scarf accent detail
  if (opts.accentColor !== undefined) {
    const collar = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.1, 0.31),
      new THREE.MeshStandardMaterial({ color: opts.accentColor, roughness: 0.6 })
    );
    collar.position.y = 1.44;
    body.add(collar);
  }

  // Student backpack for player
  if (opts.hasBackpack) {
    const packMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.78,
      metalness: 0.05,
    });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.2), packMat);
    pack.position.set(0, 1.16, -0.22);
    pack.castShadow = true;
    body.add(pack);
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.2, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })
    );
    pocket.position.set(0, 1.05, -0.33);
    body.add(pocket);
  }

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 1.5, 0);
  body.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.12, 8), skinMat);
  neck.position.y = 0.04;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.34), skinMat);
  skull.position.y = 0.24;
  skull.castShadow = true;
  head.add(skull);

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.16, 0.37), hairMat);
  hair.position.set(0, 0.39, -0.01);
  hair.castShadow = true;
  head.add(hair);

  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.1), hairMat);
  hairBack.position.set(0, 0.28, -0.14);
  head.add(hairBack);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), eyeMat);
  eyeL.position.set(-0.08, 0.24, 0.175);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  head.add(eyeL, eyeR);

  // Arms pivoted at shoulder
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.35, 1.4, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.16), shirtMat);
    sleeve.position.y = -0.16;
    sleeve.castShadow = true;
    pivot.add(sleeve);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.24, 0.13), skinMat);
    hand.position.y = -0.44;
    pivot.add(hand);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  // Legs pivoted at hip
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.14, 0.78, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.68, 0.2), pantsMat);
    thigh.position.y = -0.34;
    thigh.castShadow = true;
    pivot.add(thigh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.3), shoeMat);
    shoe.position.set(0, -0.72, 0.05);
    shoe.castShadow = true;
    pivot.add(shoe);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  group.scale.setScalar(s);
  return { group, body, head, leftArm, rightArm, leftLeg, rightLeg };
}

export function createRickshaw(textures: ProceduralTextures): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.75,
    roughness: 0.35,
  });
  const hoodMat = new THREE.MeshStandardMaterial({
    map: textures.getRickshawHoodTexture(),
    roughness: 0.6,
    metalness: 0.05,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.7,
  });
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.08, 12);
  wheelGeo.rotateZ(Math.PI / 2);

  // Rear wheels + front wheel
  const wL = new THREE.Mesh(wheelGeo, metalMat);
  wL.position.set(-0.62, 0.42, -0.55);
  const wR = wL.clone();
  wR.position.x = 0.62;
  const wF = wL.clone();
  wF.position.set(0, 0.42, 0.92);
  g.add(wL, wR, wF);

  // Passenger carriage base
  const carriage = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.25, 0.95),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5 })
  );
  carriage.position.set(0, 0.56, -0.55);
  carriage.castShadow = true;
  g.add(carriage);

  // Seat cushion & backrest
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 0.62), seatMat);
  seat.position.set(0, 0.74, -0.56);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.65, 0.12), seatMat);
  back.position.set(0, 1.05, -0.9);
  g.add(seat, back);

  // Colorful curved painted rickshaw hood
  const hood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 1.12, 10, 1, false, 0, Math.PI),
    hoodMat
  );
  hood.rotation.z = Math.PI / 2;
  hood.rotation.y = Math.PI / 2;
  hood.position.set(0, 1.25, -0.55);
  hood.castShadow = true;
  g.add(hood);

  // Front bicycle frame & handlebar
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.5), metalMat);
  frame.position.set(0, 0.68, 0.25);
  frame.rotation.x = -0.1;
  g.add(frame);

  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.08), metalMat);
  fork.position.set(0, 0.86, 0.86);
  fork.rotation.x = -0.15;
  g.add(fork);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), metalMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.26, 0.78);
  g.add(bar);

  // Brass puller torso
  const puller = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.56, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.8 })
  );
  puller.position.set(0, 1.2, 0.28);
  const pullerHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xb97a3d, roughness: 0.7 })
  );
  pullerHead.position.set(0, 1.62, 0.28);
  g.add(puller, pullerHead);

  return g;
}

export function createCNG(): THREE.Group {
  const g = new THREE.Group();
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.38,
    metalness: 0.45,
  });
  const blackMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.82,
    metalness: 0.1,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    roughness: 0.12,
    metalness: 0.2,
    transparent: true,
    opacity: 0.72,
  });

  // 3 wheels
  const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.18, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const wL = new THREE.Mesh(wheelGeo, blackMat);
  wL.position.set(-0.68, 0.3, -0.7);
  const wR = wL.clone();
  wR.position.x = 0.68;
  const wF = wL.clone();
  wF.position.set(0, 0.3, 1.0);
  g.add(wL, wR, wF);

  // Lower body shell
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.72, 2.3), greenMat);
  body.position.set(0, 0.66, 0);
  body.castShadow = true;
  g.add(body);

  // Yellow side trim stripe (authentic Bangladeshi CNG badge look)
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.39, 0.12, 1.8),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 })
  );
  stripe.position.set(0, 0.64, -0.05);
  g.add(stripe);

  // Rounded front nose
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.58, 0.5), greenMat);
  nose.position.set(0, 0.62, 1.15);
  g.add(nose);

  // Roof canopy
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.16, 2.15), blackMat);
  roof.position.set(0, 1.72, -0.08);
  roof.castShadow = true;
  g.add(roof);

  // Pillars
  const pillarGeo = new THREE.BoxGeometry(0.08, 0.72, 0.08);
  [
    [-0.62, 1.32, 0.85],
    [0.62, 1.32, 0.85],
    [-0.62, 1.32, -0.95],
    [0.62, 1.32, -0.95],
  ].forEach(([px, py, pz]) => {
    const p = new THREE.Mesh(pillarGeo, blackMat);
    p.position.set(px, py, pz);
    g.add(p);
  });

  // Windshield
  const shield = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.62, 0.06), glassMat);
  shield.position.set(0, 1.34, 0.9);
  shield.rotation.x = -0.15;
  g.add(shield);

  // Headlight
  const lamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 0.7,
    })
  );
  lamp.rotation.x = Math.PI / 2;
  lamp.position.set(0, 0.72, 1.42);
  g.add(lamp);

  return g;
}

export function createCityBus(color = 0x1d4ed8): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.35,
    metalness: 0.45,
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.12,
    metalness: 0.6,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.25, 7.6), bodyMat);
  hull.position.set(0, 1.65, 0);
  hull.castShadow = true;
  g.add(hull);

  const topStrip = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.45, 7.64), whiteMat);
  topStrip.position.set(0, 2.55, 0);
  g.add(topStrip);

  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.8, 6.4), glassMat);
  sideWin.position.set(0, 1.95, 0);
  g.add(sideWin);

  const frontWin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 0.08), glassMat);
  frontWin.position.set(0, 1.95, 3.81);
  g.add(frontWin);

  const bumper = new THREE.Mesh(
    new THREE.BoxGeometry(2.48, 0.32, 0.25),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
  );
  bumper.position.set(0, 0.66, 3.82);
  g.add(bumper);

  // Headlights
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.8,
  });
  [-0.85, 0.85].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), hlMat);
    hl.position.set(hx, 0.95, 3.82);
    g.add(hl);
  });

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  [
    [-1.18, 0.5, 2.3],
    [1.18, 0.5, 2.3],
    [-1.18, 0.5, -2.3],
    [1.18, 0.5, -2.3],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    g.add(w);
  });

  return g;
}

export function createCar(color = 0xef4444): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.25,
    metalness: 0.65,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.1,
    metalness: 0.7,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.65, 3.9), bodyMat);
  lower.position.set(0, 0.64, 0);
  lower.castShadow = true;
  g.add(lower);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.58, 2.0), bodyMat);
  cabin.position.set(0, 1.2, -0.18);
  cabin.castShadow = true;
  g.add(cabin);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.42, 1.75), glassMat);
  glass.position.set(0, 1.2, -0.18);
  g.add(glass);

  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  [
    [-0.86, 0.34, 1.2],
    [0.86, 0.34, 1.2],
    [-0.86, 0.34, -1.2],
    [0.86, 0.34, -1.2],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    g.add(w);
  });

  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.8,
  });
  [-0.6, 0.6].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.06), hlMat);
    hl.position.set(hx, 0.68, 1.96);
    g.add(hl);
  });

  return g;
}

export function createMotorcycle(): THREE.Group {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.6,
    roughness: 0.4,
  });
  const tankMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    metalness: 0.5,
    roughness: 0.25,
  });

  const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.1, 10);
  wGeo.rotateZ(Math.PI / 2);
  const wF = new THREE.Mesh(wGeo, darkMat);
  wF.position.set(0, 0.32, 0.72);
  const wR = wF.clone();
  wR.position.z = -0.68;
  g.add(wF, wR);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 1.35), tankMat);
  frame.position.set(0, 0.66, 0);
  frame.castShadow = true;
  g.add(frame);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 6), darkMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.02, 0.52);
  g.add(bar);

  // Rider
  const rider = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.62, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
  );
  rider.position.set(0, 1.18, -0.12);
  rider.rotation.x = 0.25;
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.3 })
  );
  helmet.position.set(0, 1.62, 0.02);
  g.add(rider, helmet);

  return g;
}

export function createCountryBoat(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3419,
    roughness: 0.85,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xc29863,
    roughness: 0.9,
  });

  // Curved hull made from scaled cylinder + tapered prow/stern
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.65, 5.2), woodMat);
  hull.position.y = 0.25;
  g.add(hull);

  const prowGeo = new THREE.ConeGeometry(1.25, 2.1, 4);
  prowGeo.rotateY(Math.PI / 4);
  prowGeo.rotateX(Math.PI / 2);
  const prow = new THREE.Mesh(prowGeo, woodMat);
  prow.scale.set(1, 0.48, 1);
  prow.position.set(0, 0.35, 3.6);
  const stern = prow.clone();
  stern.rotation.y = Math.PI;
  stern.position.set(0, 0.35, -3.6);
  g.add(prow, stern);

  // Bamboo arched canopy (ছই)
  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.92, 2.6, 8, 1, false, 0, Math.PI),
    canopyMat
  );
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.y = Math.PI / 2;
  canopy.position.set(0, 0.6, -0.2);
  g.add(canopy);

  return g;
}

export function createMangoTree(withMangoes = true, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x5c4028,
    roughness: 0.92,
  });
  const leafDark = new THREE.MeshStandardMaterial({
    color: 0x1e5631,
    roughness: 0.85,
  });
  const leafMid = new THREE.MeshStandardMaterial({
    color: 0x2d6e3a,
    roughness: 0.82,
  });
  const leafBright = new THREE.MeshStandardMaterial({
    color: 0x3f8a42,
    roughness: 0.8,
  });

  // Flared trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 3.4, 7), trunkMat);
  trunk.position.y = 1.7;
  trunk.castShadow = true;
  g.add(trunk);

  // Layered tropical crown (composite 4-cluster silhouette)
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 1), leafDark);
  c1.position.set(0, 4.4, 0);
  c1.scale.set(1.15, 0.85, 1.15);
  c1.castShadow = true;
  g.add(c1);

  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 1), leafMid);
  c2.position.set(1.3, 4.9, 0.8);
  c2.castShadow = true;
  g.add(c2);

  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.65, 1), leafBright);
  c3.position.set(-1.2, 4.7, -0.7);
  c3.castShadow = true;
  g.add(c3);

  const c4 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 1), leafMid);
  c4.position.set(0.2, 5.7, -0.3);
  g.add(c4);

  if (withMangoes) {
    const mangoMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.15,
      roughness: 0.35,
    });
    const positions = [
      [1.4, 3.7, 1.2],
      [-1.3, 3.6, 0.9],
      [0.6, 3.5, -1.5],
      [-0.8, 3.8, -1.2],
    ];
    positions.forEach(([mx, my, mz]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), mangoMat);
      m.scale.set(0.9, 1.25, 0.9);
      m.position.set(mx, my, mz);
      g.add(m);
    });
  }

  g.scale.setScalar(scale);
  return g;
}

export function createPalmTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b533b, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x2f7d38,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 7.2, 7), trunkMat);
  trunk.position.y = 3.6;
  trunk.rotation.z = 0.06;
  trunk.castShadow = true;
  g.add(trunk);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.4, 4), leafMat);
    frond.position.set(
      -0.22 + Math.cos(angle) * 1.4,
      6.85,
      Math.sin(angle) * 1.4
    );
    frond.rotation.z = Math.PI / 2.2;
    frond.rotation.y = -angle;
    g.add(frond);
  }
  g.scale.setScalar(scale);
  return g;
}

export function createStreetLamp(): { group: THREE.Group; bulbMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.7,
    roughness: 0.4,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.6, 8), poleMat);
  base.position.y = 0.3;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 8), poleMat);
  pole.position.y = 3.1;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.09, 0.09), poleMat);
  arm.position.set(0.5, 5.6, 0);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.15,
    roughness: 0.2,
  });
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.28), bulbMat);
  bulb.position.set(0.95, 5.5, 0);

  group.add(base, pole, arm, bulb);
  return { group, bulbMat };
}

export function createBench(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.8 });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.65,
    roughness: 0.45,
  });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.09, 0.55), woodMat);
  seat.position.y = 0.48;
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 0.08), woodMat);
  back.position.set(0, 0.82, -0.24);
  back.rotation.x = -0.15;
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.5), ironMat);
  legL.position.set(-0.9, 0.24, 0);
  const legR = legL.clone();
  legR.position.x = 0.9;
  g.add(seat, back, legL, legR);
  return g;
}

export function createCollectibleMango(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.1,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.6,
  });

  const mango = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), bodyMat);
  mango.scale.set(0.92, 1.25, 0.86);
  mango.position.y = 1.05;
  g.add(mango);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.24, 6), new THREE.MeshStandardMaterial({ color: 0x5c3a21 }));
  stem.position.set(0, 1.62, 0);
  g.add(stem);

  const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.16), leafMat);
  leaf.position.set(0.16, 1.62, 0);
  leaf.rotation.z = -0.4;
  g.add(leaf);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.82, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  g.add(ring);

  return g;
}

export function createMissionBeacon(): THREE.Group {
  const g = new THREE.Group();
  const pillarMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 22, 16, 1, true), pillarMat);
  pillar.position.y = 11;
  g.add(pillar);

  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.4,
    })
  );
  diamond.position.y = 3.2;
  diamond.name = 'beacon_diamond';
  g.add(diamond);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.6, 2.05, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.1;
  ring.name = 'beacon_ring';
  g.add(ring);

  return g;
}

export function createSignBoard(
  textures: ProceduralTextures,
  title: string,
  subtitle: string,
  width = 6,
  height = 1.9,
  bgColor = '#0f3d28',
  textColor = '#fef3c7',
  accentColor = '#f59e0b'
): THREE.Mesh {
  const tex = textures.getSignTexture(title, subtitle, bgColor, textColor, accentColor);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.45,
    metalness: 0.1,
    emissive: new THREE.Color(bgColor),
    emissiveIntensity: 0.18,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.22), mat);
  mesh.castShadow = true;
  return mesh;
}

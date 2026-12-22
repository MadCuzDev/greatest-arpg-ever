import * as THREE from 'three';
import { ActiveRunTarget, BossVariantId, OriginId, TownStationKind } from '../types';

export interface Biome3DTheme {
  fogColor: number;
  skyColor: number;
  groundColor: number;
  keyLightColor: number;
  torchColor: number;
  floorHexA: string;
  floorHexB: string;
  groutHex: string;
  carpetHex: string;
  goldInlayHex: string;
  stoneColor: number;
}

export const BIOME_3D_THEMES: Record<ActiveRunTarget['biome'], Biome3DTheme> = {
  cathedral: {
    fogColor: 0x0b0910,
    skyColor: 0x3b3556,
    groundColor: 0x161114,
    keyLightColor: 0xffd29d,
    torchColor: 0xff8c2b,
    floorHexA: '#231f2c',
    floorHexB: '#2a2534',
    groutHex: '#100d16',
    carpetHex: '#6c1620',
    goldInlayHex: '#c69945',
    stoneColor: 0x3a3446,
  },
  ossuary: {
    fogColor: 0x090d16,
    skyColor: 0x2f486c,
    groundColor: 0x101722,
    keyLightColor: 0xcfe8ff,
    torchColor: 0x38bdf8,
    floorHexA: '#1c2330',
    floorHexB: '#222b3a',
    groutHex: '#0b0f17',
    carpetHex: '#1d3c68',
    goldInlayHex: '#8ba4bf',
    stoneColor: 0x303b4e,
  },
  foundry: {
    fogColor: 0x140a0a,
    skyColor: 0x4f2920,
    groundColor: 0x1b0e0c,
    keyLightColor: 0xffb37a,
    torchColor: 0xf97316,
    floorHexA: '#291c1b',
    floorHexB: '#322220',
    groutHex: '#140a09',
    carpetHex: '#8a2b17',
    goldInlayHex: '#d97732',
    stoneColor: 0x452d2a,
  },
  sanctum: {
    fogColor: 0x100d15,
    skyColor: 0x524663,
    groundColor: 0x1b161e,
    keyLightColor: 0xffe4a8,
    torchColor: 0xfbbf24,
    floorHexA: '#272230',
    floorHexB: '#30293b',
    groutHex: '#120f19',
    carpetHex: '#8d641a',
    goldInlayHex: '#eab308',
    stoneColor: 0x463d54,
  },
  voidspire: {
    fogColor: 0x0c0716,
    skyColor: 0x4a2978,
    groundColor: 0x140c21,
    keyLightColor: 0xe6c8ff,
    torchColor: 0xc084fc,
    floorHexA: '#201830',
    floorHexB: '#281e3b',
    groutHex: '#0d0917',
    carpetHex: '#591e87',
    goldInlayHex: '#b87cf5',
    stoneColor: 0x3a2a54,
  },
};

export interface HeroRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  weaponArm: THREE.Group;
  capeMesh: THREE.Mesh;
  weaponGlowMat: THREE.MeshStandardMaterial;
  auraRing: THREE.Mesh;
  wardShell: THREE.Mesh;
}

export interface MonsterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  weaponPivot: THREE.Object3D;
  bodyMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  baseColor: number;
  baseEmissive: number;
  haloMesh?: THREE.Object3D;
  orbitGroup?: THREE.Object3D;
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  coreMesh?: THREE.Mesh;
  floatHover?: boolean;
  bossVariant?: BossVariantId;
}

export interface InteractableRig {
  root: THREE.Group;
  lidOrCrystal: THREE.Object3D;
  glowMat: THREE.MeshStandardMaterial;
  ringMesh: THREE.Mesh;
}

export interface BrazierRig {
  root: THREE.Group;
  flameOuter: THREE.Mesh;
  flameInner: THREE.Mesh;
  phase: number;
}

export interface PortalRig {
  root: THREE.Group;
  outerRing: THREE.Mesh;
  innerVortex: THREE.Mesh;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGothicFloorTextures(
  theme: Biome3DTheme,
  maxAnisotropy: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = theme.groutHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, size, size);

  const tiles = 4;
  const tileW = size / tiles;

  for (let gx = 0; gx < tiles; gx++) {
    for (let gy = 0; gy < tiles; gy++) {
      const x = gx * tileW;
      const y = gy * tileW;
      const alt = (gx + gy) % 2 === 0;

      ctx.fillStyle = alt ? theme.floorHexA : theme.floorHexB;
      ctx.fillRect(x + 3, y + 3, tileW - 6, tileW - 6);

      bCtx.fillStyle = alt ? '#c8c8c8' : '#b8b8b8';
      bCtx.fillRect(x + 4, y + 4, tileW - 8, tileW - 8);

      // Subtle bevel edge highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 4.5, y + 4.5, tileW - 9, tileW - 9);

      // Stone speckle & weathered cracks
      for (let s = 0; s < 28; s++) {
        const sx = x + 6 + ((gx * 73 + gy * 41 + s * 29) % (tileW - 12));
        const sy = y + 6 + ((gx * 37 + gy * 89 + s * 53) % (tileW - 12));
        const sw = 2 + (s % 4);
        ctx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.14)';
        ctx.fillRect(sx, sy, sw, sw);
        bCtx.fillStyle = s % 2 === 0 ? '#dadada' : '#858585';
        bCtx.fillRect(sx, sy, sw, sw);
      }

      // Faint carved gothic diamond inlay on alternating flagstones
      if (alt) {
        ctx.strokeStyle = `${theme.goldInlayHex}26`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + tileW * 0.5, y + 16);
        ctx.lineTo(x + tileW - 16, y + tileW * 0.5);
        ctx.lineTo(x + tileW * 0.5, y + tileW - 16);
        ctx.lineTo(x + 16, y + tileW * 0.5);
        ctx.closePath();
        ctx.stroke();
      }
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(18, 14);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(18, 14);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createGothicPillarModel(
  radiusMeters: number,
  stoneMat: THREE.MeshStandardMaterial,
  trimMat: THREE.MeshStandardMaterial,
  darkIronMat: THREE.MeshStandardMaterial,
  shadowMat: THREE.MeshBasicMaterial
): THREE.Group {
  const g = new THREE.Group();

  // Contact grounding shadow
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(radiusMeters * 3.1, radiusMeters * 3.1), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);

  // 1. Stepped octagonal stone plinth base
  const plinthLower = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusMeters * 1.28, radiusMeters * 1.38, 0.55, 8),
    stoneMat
  );
  plinthLower.position.y = 0.275;
  plinthLower.castShadow = true;
  plinthLower.receiveShadow = true;
  g.add(plinthLower);

  const plinthBand = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusMeters * 1.12, radiusMeters * 1.24, 0.3, 8),
    trimMat
  );
  plinthBand.position.y = 0.7;
  plinthBand.castShadow = true;
  g.add(plinthBand);

  // 2. Tall fluted octagonal cathedral column shaft
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusMeters * 0.86, radiusMeters * 0.96, 5.2, 8),
    stoneMat
  );
  shaft.position.y = 3.45;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // 3. Wrought-iron gothic strap bands encircling shaft
  for (const by of [2.1, 4.3]) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(radiusMeters * 0.93, 0.06, 6, 8),
      darkIronMat
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = by;
    g.add(band);
  }

  // 4. Flared gothic capital crown
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusMeters * 1.35, radiusMeters * 0.9, 0.65, 8),
    trimMat
  );
  cap.position.y = 6.25;
  cap.castShadow = true;
  g.add(cap);

  return g;
}

export function createBrazierModel(
  torchColor: number,
  ironMat: THREE.MeshStandardMaterial,
  goldMat: THREE.MeshStandardMaterial,
  shadowMat: THREE.MeshBasicMaterial,
  phase: number
): BrazierRig {
  const root = new THREE.Group();

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Pedestal base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.28, 6), ironMat);
  base.position.y = 0.14;
  base.castShadow = true;
  root.add(base);

  // Stem + 3 gothic ribs
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.95, 6), ironMat);
  stem.position.y = 0.72;
  stem.castShadow = true;
  root.add(stem);

  // Fire bowl + gilded rim
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.24, 0.36, 8), ironMat);
  bowl.position.y = 1.32;
  bowl.castShadow = true;
  root.add(bowl);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.045, 6, 12), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.48;
  root.add(rim);

  // Glowing coal bed
  const coalMat = new THREE.MeshStandardMaterial({
    color: torchColor,
    emissive: torchColor,
    emissiveIntensity: 1.6,
    roughness: 0.4,
  });
  const coals = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.35, 0.1, 8), coalMat);
  coals.position.y = 1.5;
  root.add(coals);

  // Layered animated flame cones
  const outerMat = new THREE.MeshBasicMaterial({
    color: torchColor,
    transparent: true,
    opacity: 0.85,
  });
  const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.88, 6), outerMat);
  flameOuter.position.y = 1.92;
  root.add(flameOuter);

  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xfff3c4,
    transparent: true,
    opacity: 0.92,
  });
  const flameInner = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 6), innerMat);
  flameInner.position.y = 1.82;
  root.add(flameInner);

  return { root, flameOuter, flameInner, phase };
}

export function createHeroModel(
  origin: OriginId,
  skillColorHex: string,
  shadowMat: THREE.MeshBasicMaterial
): HeroRig {
  const root = new THREE.Group();

  // Grounding contact shadow
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  // Subtle golden exile ground ring
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0xd4a853,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.72, 24), auraMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.035;
  root.add(auraRing);

  const armorColor = origin === 'vanguard' ? 0x3b3544 : origin === 'shadow' ? 0x202631 : 0x2a1f3d;
  const cloakColor = origin === 'vanguard' ? 0x8b1d24 : origin === 'shadow' ? 0x164e3f : 0x5b2185;

  const armorMat = new THREE.MeshStandardMaterial({
    color: armorColor,
    metalness: 0.78,
    roughness: 0.3,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd4a853,
    metalness: 0.9,
    roughness: 0.2,
  });
  const clothMat = new THREE.MeshStandardMaterial({
    color: cloakColor,
    metalness: 0.06,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Legs (articulated stride pivots at hip height 0.7)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.18, 0.7, 0);
  const legGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.7, 6);
  const leftLegMesh = new THREE.Mesh(legGeo, armorMat);
  leftLegMesh.position.y = -0.35;
  leftLegMesh.castShadow = true;
  leftLeg.add(leftLegMesh);
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.18, 0.7, 0);
  const rightLegMesh = new THREE.Mesh(legGeo, armorMat);
  rightLegMesh.position.y = -0.35;
  rightLegMesh.castShadow = true;
  rightLeg.add(rightLegMesh);
  bodyGroup.add(rightLeg);

  // Torso cuirass + tabard
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.74, 8), armorMat);
  torso.position.y = 1.08;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.29, 0.12, 8), goldTrimMat);
  belt.position.y = 0.76;
  bodyGroup.add(belt);

  const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.08), clothMat);
  tabard.position.set(0, 0.78, 0.25);
  bodyGroup.add(tabard);

  // Layered Gothic Pauldrons
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), armorMat);
    pauldron.scale.set(1.15, 0.78, 1.05);
    pauldron.position.set(side * 0.42, 1.38, 0);
    pauldron.castShadow = true;
    bodyGroup.add(pauldron);

    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.03, 6, 10), goldTrimMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.set(side * 0.42, 1.34, 0);
    bodyGroup.add(trim);
  }

  // Articulated Flowing Cloak on back (-Z)
  const capeGeo = new THREE.BoxGeometry(0.62, 1.05, 0.06);
  capeGeo.translate(0, -0.5, 0);
  const capeMesh = new THREE.Mesh(capeGeo, clothMat);
  capeMesh.position.set(0, 1.42, -0.26);
  capeMesh.rotation.x = 0.22;
  capeMesh.castShadow = true;
  bodyGroup.add(capeMesh);

  // Visored Helm / Hood + Glowing Eyes (+Z is forward!)
  const helm = new THREE.Mesh(
    origin === 'occultist' ? new THREE.ConeGeometry(0.27, 0.52, 7) : new THREE.DodecahedronGeometry(0.24, 1),
    origin === 'occultist' ? clothMat : armorMat
  );
  helm.position.y = 1.66;
  helm.castShadow = true;
  bodyGroup.add(helm);

  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.34), goldTrimMat);
  crest.position.set(0, 1.82, 0);
  bodyGroup.add(crest);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.05), eyeMat);
  eyeL.position.set(-0.08, 1.65, 0.22);
  bodyGroup.add(eyeL);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.05), eyeMat);
  eyeR.position.set(0.08, 1.65, 0.22);
  bodyGroup.add(eyeR);

  // Right Weapon Arm + Origin-Specific 3D Weapon
  const weaponArm = new THREE.Group();
  weaponArm.position.set(0.45, 1.24, 0.1);
  bodyGroup.add(weaponArm);

  const weaponGlowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skillColorHex),
    emissive: new THREE.Color(skillColorHex),
    emissiveIntensity: 0.9,
    metalness: 0.75,
    roughness: 0.18,
  });

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.42, 6), goldTrimMat);
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0, 0, 0.22);
  weaponArm.add(handle);

  if (origin === 'vanguard') {
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.09), goldTrimMat);
    guard.position.set(0, 0, 0.44);
    weaponArm.add(guard);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 1.25), weaponGlowMat);
    blade.position.set(0, 0, 1.08);
    blade.castShadow = true;
    weaponArm.add(blade);
  } else if (origin === 'shadow') {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.9, 4), weaponGlowMat);
    blade.rotation.x = Math.PI / 2;
    blade.position.set(0, 0, 0.85);
    blade.castShadow = true;
    weaponArm.add(blade);
  } else {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.35, 6), goldTrimMat);
    staff.rotation.x = Math.PI / 2;
    staff.position.set(0, 0, 0.65);
    weaponArm.add(staff);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), weaponGlowMat);
    orb.position.set(0, 0, 1.38);
    weaponArm.add(orb);
  }

  // Translucent Sapphire Ward Barrier Ring (scales/fades with Ward)
  const wardMat = new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.22,
    wireframe: true,
    depthWrite: false,
  });
  const wardShell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), wardMat);
  wardShell.position.y = 1.05;
  root.add(wardShell);

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    weaponArm,
    capeMesh,
    weaponGlowMat,
    auraRing,
    wardShell,
  };
}

export function createMonsterModel(
  archetype: 'skeleton' | 'cultist' | 'knight' | 'golem' | 'boss',
  rarity: 'normal' | 'magic' | 'rare' | 'boss',
  shadowMat: THREE.MeshBasicMaterial,
  bossVariant?: BossVariantId
): MonsterRig {
  const root = new THREE.Group();
  const scale =
    archetype === 'boss'
      ? bossVariant === 'pinnacle_sovereign'
        ? 2.32
        : bossVariant === 'act3_forgetitan'
        ? 2.22
        : bossVariant === 'act4_herald'
        ? 2.12
        : bossVariant === 'act1_prelate' || bossVariant === 'act2_archlich'
        ? 2.04
        : 1.85
      : rarity === 'rare'
      ? 1.28
      : archetype === 'golem'
      ? 1.22
      : rarity === 'magic'
      ? 1.08
      : 0.96;

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.75 * scale, 1.75 * scale), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  // Rarity & Boss Ground Aura Ring
  if (rarity !== 'normal') {
    const ringColor =
      bossVariant === 'act1_prelate'
        ? 0xef4444
        : bossVariant === 'act2_archlich'
        ? 0x38bdf8
        : bossVariant === 'act3_forgetitan'
        ? 0xf97316
        : bossVariant === 'act4_herald'
        ? 0xc084fc
        : bossVariant === 'pinnacle_sovereign'
        ? 0xd4a853
        : rarity === 'boss'
        ? 0xef4444
        : rarity === 'rare'
        ? 0xf59e0b
        : 0x60a5fa;
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.58 * scale, 0.72 * scale, 28),
      new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: rarity === 'boss' ? 0.72 : 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.032;
    root.add(aura);

    // Secondary inner sigil ring for unique Act Bosses & Pinnacle Sovereign
    if (bossVariant) {
      const innerRingColor =
        bossVariant === 'act1_prelate'
          ? 0xf59e0b
          : bossVariant === 'act2_archlich'
          ? 0xa7f3d0
          : bossVariant === 'act3_forgetitan'
          ? 0xfde047
          : bossVariant === 'act4_herald'
          ? 0xd4a853
          : 0xef4444;
      const innerAura = new THREE.Mesh(
        new THREE.RingGeometry(0.38 * scale, 0.44 * scale, 24),
        new THREE.MeshBasicMaterial({
          color: innerRingColor,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      innerAura.rotation.x = -Math.PI / 2;
      innerAura.position.y = 0.036;
      root.add(innerAura);
    }
  }

  const baseColor =
    bossVariant === 'act1_prelate'
      ? 0x4b121b
      : bossVariant === 'act2_archlich'
      ? 0x162844
      : bossVariant === 'act3_forgetitan'
      ? 0x2b2321
      : bossVariant === 'act4_herald'
      ? 0x1e1330
      : bossVariant === 'pinnacle_sovereign'
      ? 0x2a0b12
      : archetype === 'skeleton'
      ? 0xc8c0b4
      : archetype === 'cultist'
      ? 0x4c1d45
      : archetype === 'knight'
      ? 0x3b3346
      : archetype === 'golem'
      ? 0x3b3530
      : 0x3a0f18;

  const accentHex =
    bossVariant === 'act1_prelate'
      ? 0xf59e0b
      : bossVariant === 'act2_archlich'
      ? 0x38bdf8
      : bossVariant === 'act3_forgetitan'
      ? 0xf97316
      : bossVariant === 'act4_herald'
      ? 0xc084fc
      : bossVariant === 'pinnacle_sovereign'
      ? 0xd4a853
      : archetype === 'boss'
      ? 0xf59e0b
      : rarity === 'rare'
      ? 0xfbbf24
      : rarity === 'magic'
      ? 0x60a5fa
      : archetype === 'cultist'
      ? 0xf43f5e
      : archetype === 'golem'
      ? 0xf97316
      : 0xd94646;

  const baseEmissive =
    bossVariant === 'act1_prelate'
      ? 0x3a090c
      : bossVariant === 'act2_archlich'
      ? 0x0b2a42
      : bossVariant === 'act3_forgetitan'
      ? 0x3d1404
      : bossVariant === 'act4_herald'
      ? 0x260c40
      : bossVariant === 'pinnacle_sovereign'
      ? 0x3b0a12
      : archetype === 'boss'
      ? 0x2a060c
      : 0x000000;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    metalness:
      bossVariant === 'act3_forgetitan' || bossVariant === 'act4_herald' || bossVariant === 'pinnacle_sovereign'
        ? 0.84
        : bossVariant === 'act2_archlich'
        ? 0.25
        : archetype === 'knight' || archetype === 'boss'
        ? 0.72
        : 0.22,
    roughness:
      bossVariant === 'act4_herald' || bossVariant === 'pinnacle_sovereign'
        ? 0.24
        : bossVariant === 'act3_forgetitan'
        ? 0.42
        : bossVariant === 'act2_archlich'
        ? 0.76
        : archetype === 'knight' || archetype === 'boss'
        ? 0.34
        : 0.74,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: archetype === 'boss' ? 0.95 : 0.55,
    metalness: 0.75,
    roughness: 0.22,
  });

  const bodyGroup = new THREE.Group();
  bodyGroup.scale.setScalar(scale);
  root.add(bodyGroup);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.18, 0.62, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.18, 0.62, 0);

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.46, 1.15, 0.14);
  bodyGroup.add(weaponPivot);

  let haloMesh: THREE.Object3D | undefined;
  let orbitGroup: THREE.Object3D | undefined;
  let leftWing: THREE.Object3D | undefined;
  let rightWing: THREE.Object3D | undefined;
  let coreMesh: THREE.Mesh | undefined;
  let floatHover = false;

  // =========================================================================
  // BESPOKE 3D ACT BOSS & PINNACLE MODELS
  // =========================================================================
  if (archetype === 'boss' && bossVariant === 'act1_prelate') {
    // ACT 1 BOSS: MALAKOR, BONE PRELATE — Crimson-Gold Cathedral Inquisitor
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xddd2c0, metalness: 0.12, roughness: 0.62 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a853, metalness: 0.9, roughness: 0.18 });
    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xff5522,
      emissive: 0xff4500,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    });

    // Flared ecclesiastical cassock & crimson-gold mantle (hides stride legs cleanly)
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 1.15, 8), bodyMat);
    robe.position.y = 0.58;
    robe.castShadow = true;
    bodyGroup.add(robe);
    bodyGroup.add(leftLeg, rightLeg);

    // Gilded bone rib-cuirass over chest
    const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.62, 8), boneMat);
    cuirass.position.y = 1.16;
    cuirass.castShadow = true;
    bodyGroup.add(cuirass);

    const stole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.98, 0.08), goldMat);
    stole.position.set(0, 0.92, 0.34);
    bodyGroup.add(stole);

    // Towering spiked bone pauldrons
    for (const s of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), boneMat);
      pauldron.scale.set(1.2, 0.85, 1.0);
      pauldron.position.set(s * 0.48, 1.44, 0);
      pauldron.castShadow = true;
      bodyGroup.add(pauldron);

      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.38, 5), goldMat);
      spike.position.set(s * 0.58, 1.66, 0);
      spike.rotation.z = -s * 0.42;
      bodyGroup.add(spike);
    }

    // Skull visage + Tall Crimson-Gold Cathedral Mitre Crown
    const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.21, 0), boneMat);
    skull.position.y = 1.66;
    skull.castShadow = true;
    bodyGroup.add(skull);

    const mitre = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.68, 4), bodyMat);
    mitre.position.y = 2.08;
    mitre.rotation.y = Math.PI / 4;
    mitre.castShadow = true;
    bodyGroup.add(mitre);

    const mitreBand = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 6, 12), goldMat);
    mitreBand.rotation.x = Math.PI / 2;
    mitreBand.position.y = 1.78;
    bodyGroup.add(mitreBand);

    // Glowing ember eyes
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.06), emberMat);
      eye.position.set(s * 0.075, 1.67, 0.19);
      bodyGroup.add(eye);
    }

    // 8-Spiked Rotating Stained-Glass Sun Halo behind shoulders
    const sunHalo = new THREE.Group();
    sunHalo.position.set(0, 1.88, -0.32);
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 6, 20), accentMat);
    sunHalo.add(haloRing);
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.36, 4), i % 2 === 0 ? goldMat : emberMat);
      ray.position.set(Math.cos(a) * 0.84, Math.sin(a) * 0.84, 0);
      ray.rotation.z = a - Math.PI / 2;
      sunHalo.add(ray);
    }
    bodyGroup.add(sunHalo);
    haloMesh = sunHalo;

    // Blazing Censer-Halberd in weaponPivot
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.9, 6), goldMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, 0, 0.75);
    weaponPivot.add(shaft);

    const halberdBlade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.56), accentMat);
    halberdBlade.position.set(0, 0.16, 1.5);
    weaponPivot.add(halberdBlade);

    const censerOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), emberMat);
    censerOrb.position.set(0, -0.14, 1.56);
    weaponPivot.add(censerOrb);
    coreMesh = censerOrb;
  } else if (archetype === 'boss' && bossVariant === 'act2_archlich') {
    // ACT 2 BOSS: ARCH-LICH VESPERA — Hovering Ossuary Frost-Lich Sovereign
    floatHover = true;
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xdce7f2, metalness: 0.18, roughness: 0.5 });
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.35,
      metalness: 0.45,
      roughness: 0.15,
    });
    const spectralMat = new THREE.MeshStandardMaterial({
      color: 0xa7f3d0,
      emissive: 0x34d399,
      emissiveIntensity: 1.1,
      roughness: 0.25,
    });
    bodyGroup.add(leftLeg, rightLeg);

    // Hovering tattered spectral lower robe + icy vortex cone underneath
    const lowerShroud = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.05, 7), bodyMat);
    lowerShroud.rotation.x = Math.PI;
    lowerShroud.position.y = 0.72;
    lowerShroud.castShadow = true;
    bodyGroup.add(lowerShroud);

    // Exposed Ivory Ribcage + Pulsing Cyan Phylactery Heart
    const ribcage = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.22, 0.62, 6), boneMat);
    ribcage.position.y = 1.24;
    ribcage.castShadow = true;
    bodyGroup.add(ribcage);

    const phylactery = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), iceMat);
    phylactery.position.set(0, 1.24, 0.16);
    bodyGroup.add(phylactery);
    coreMesh = phylactery;

    // Jagged Frost-Crystal Mantle Pauldrons
    for (const s of [-1, 1]) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 5), iceMat);
      shard.position.set(s * 0.48, 1.56, -0.05);
      shard.rotation.z = -s * 0.55;
      bodyGroup.add(shard);
    }

    // Crowned Lich Skull + Curved Bone Horns
    const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.21, 0), boneMat);
    skull.position.y = 1.78;
    skull.castShadow = true;
    bodyGroup.add(skull);

    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.48, 5), boneMat);
      horn.position.set(s * 0.2, 2.04, -0.04);
      horn.rotation.z = -s * 0.35;
      bodyGroup.add(horn);

      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.05), iceMat);
      eye.position.set(s * 0.075, 1.79, 0.19);
      bodyGroup.add(eye);
    }

    // 4 Orbiting Frost-Soul Crystals circling around Vespera
    const orbits = new THREE.Group();
    orbits.position.y = 1.28;
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI * 2 * i) / 4;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        i % 2 === 0 ? iceMat : spectralMat
      );
      crystal.position.set(Math.cos(a) * 0.85, Math.sin(a * 2) * 0.16, Math.sin(a) * 0.85);
      orbits.add(crystal);
    }
    bodyGroup.add(orbits);
    orbitGroup = orbits;

    // Floating Frozen Halo Crown behind skull
    const frostHalo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 6, 6), iceMat);
    frostHalo.position.set(0, 1.94, -0.26);
    bodyGroup.add(frostHalo);
    haloMesh = frostHalo;

    // Curved Glacial Soul-Scythe in weaponPivot
    const scythePole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.95, 6), boneMat);
    scythePole.rotation.x = Math.PI / 2;
    scythePole.position.set(0, 0, 0.72);
    weaponPivot.add(scythePole);

    const scytheBlade = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.22), iceMat);
    scytheBlade.position.set(-0.26, 0, 1.62);
    scytheBlade.rotation.y = 0.38;
    weaponPivot.add(scytheBlade);
  } else if (archetype === 'boss' && bossVariant === 'act3_forgetitan') {
    // ACT 3 BOSS: FORGE-TITAN IGNIS — Hulking Molten Foundry Colossus
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x322826, metalness: 0.88, roughness: 0.38 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.85, roughness: 0.28 });
    const magmaMat = new THREE.MeshStandardMaterial({
      color: 0xff7b00,
      emissive: 0xff5400,
      emissiveIntensity: 1.65,
      roughness: 0.22,
    });

    // Heavy piston-plated legs
    leftLeg.position.set(-0.32, 0.68, 0);
    rightLeg.position.set(0.32, 0.68, 0);
    const titanLegGeo = new THREE.CylinderGeometry(0.16, 0.21, 0.68, 6);
    const tlL = new THREE.Mesh(titanLegGeo, ironMat);
    tlL.position.y = -0.34;
    tlL.castShadow = true;
    leftLeg.add(tlL);
    const tlR = new THREE.Mesh(titanLegGeo, ironMat);
    tlR.position.y = -0.34;
    tlR.castShadow = true;
    rightLeg.add(tlR);
    bodyGroup.add(leftLeg, rightLeg);

    // Broad Ironclad Furnace Hull
    const furnaceHull = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.44, 0.96, 8), bodyMat);
    furnaceHull.position.y = 1.16;
    furnaceHull.castShadow = true;
    bodyGroup.add(furnaceHull);

    // Glowing Molten Crucible Core visible in chest
    const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), magmaMat);
    core.position.set(0, 1.18, 0.34);
    bodyGroup.add(core);
    coreMesh = core;

    // Iron furnace grate bars over core
    for (const gx of [-0.14, 0, 0.14]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.06), ironMat);
      bar.position.set(gx, 1.18, 0.56);
      bodyGroup.add(bar);
    }

    // Massive Anvil-Pauldrons + Twin Shoulder Smokestacks venting molten amber
    for (const s of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.48), ironMat);
      pauldron.position.set(s * 0.68, 1.54, 0);
      pauldron.castShadow = true;
      bodyGroup.add(pauldron);

      const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.64, 6), brassMat);
      chimney.position.set(s * 0.56, 1.94, -0.18);
      chimney.rotation.z = -s * 0.18;
      bodyGroup.add(chimney);

      const flueGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 6), magmaMat);
      flueGlow.position.set(s * 0.61, 2.26, -0.18);
      bodyGroup.add(flueGlow);
    }

    // Horned Smelter-Mask Head
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.38, 6), ironMat);
    head.position.y = 1.78;
    head.castShadow = true;
    bodyGroup.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.08), magmaMat);
    visor.position.set(0, 1.78, 0.24);
    bodyGroup.add(visor);

    // Left Slag Anvil-Fist
    const leftFist = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.42), brassMat);
    leftFist.position.set(-0.78, 0.96, 0.22);
    leftFist.castShadow = true;
    bodyGroup.add(leftFist);

    // Back Furnace Flywheel Ring (spins in haloMesh!)
    const flywheel = new THREE.Group();
    flywheel.position.set(0, 1.32, -0.52);
    const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 6, 12), brassMat);
    flywheel.add(wheelRing);
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.12), magmaMat);
      tooth.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0);
      tooth.rotation.z = a - Math.PI / 2;
      flywheel.add(tooth);
    }
    bodyGroup.add(flywheel);
    haloMesh = flywheel;

    // Colossal Molten Forge-Maul in right weaponPivot
    weaponPivot.position.set(0.76, 1.18, 0.15);
    const maulHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 1.45, 6), ironMat);
    maulHandle.rotation.x = Math.PI / 2;
    maulHandle.position.set(0, 0, 0.68);
    weaponPivot.add(maulHandle);

    const maulHead = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 0.46), ironMat);
    maulHead.position.set(0, 0, 1.38);
    maulHead.castShadow = true;
    weaponPivot.add(maulHead);

    const maulFace = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.28), magmaMat);
    maulFace.position.set(0, 0, 1.42);
    weaponPivot.add(maulFace);
  } else if (archetype === 'boss' && (bossVariant === 'act4_herald' || bossVariant === 'pinnacle_sovereign')) {
    // ACT 4 FINALE: HERALD OF THE ASHEN CROWN (and Pinnacle Sovereign regal variant)
    const isPinnacle = bossVariant === 'pinnacle_sovereign';
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4a853,
      emissive: isPinnacle ? 0xb45309 : 0x78350f,
      emissiveIntensity: 0.45,
      metalness: 0.92,
      roughness: 0.18,
    });
    const energyHex = isPinnacle ? 0xef4444 : 0xc084fc;
    const voidEnergyMat = new THREE.MeshStandardMaterial({
      color: energyHex,
      emissive: energyHex,
      emissiveIntensity: 1.45,
      metalness: 0.5,
      roughness: 0.18,
    });
    const darkSunMat = new THREE.MeshStandardMaterial({
      color: 0x09070f,
      emissive: isPinnacle ? 0x450a0a : 0x2e1065,
      emissiveIntensity: 0.7,
      metalness: 0.95,
      roughness: 0.15,
    });

    // Armored sovereign legs
    const legGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.66, 6);
    const ll = new THREE.Mesh(legGeo, bodyMat);
    ll.position.y = -0.33;
    ll.castShadow = true;
    leftLeg.add(ll);
    const rl = new THREE.Mesh(legGeo, bodyMat);
    rl.position.y = -0.33;
    rl.castShadow = true;
    rightLeg.add(rl);
    bodyGroup.add(leftLeg, rightLeg);

    // Regal Obsidian-Gold Plate Cuirass + Void Core
    const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.27, 0.84, 8), bodyMat);
    cuirass.position.y = 1.08;
    cuirass.castShadow = true;
    bodyGroup.add(cuirass);

    const chestSigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), voidEnergyMat);
    chestSigil.position.set(0, 1.15, 0.3);
    bodyGroup.add(chestSigil);
    coreMesh = chestSigil;

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.12, 8), goldMat);
    belt.position.y = 0.72;
    bodyGroup.add(belt);

    // Layered Abyssal Wing-Blades (leftWing + rightWing)
    const buildWing = (side: -1 | 1) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.28, 1.38, -0.24);
      for (let b = 0; b < 3; b++) {
        const bladeLen = 1.15 - b * 0.2;
        const feather = new THREE.Mesh(
          new THREE.BoxGeometry(bladeLen, 0.14, 0.05),
          b === 0 ? goldMat : voidEnergyMat
        );
        feather.position.set(side * (bladeLen * 0.52), 0.28 - b * 0.24, -0.06 * b);
        feather.rotation.z = side * (0.42 - b * 0.28);
        feather.rotation.y = -side * 0.28;
        wg.add(feather);
      }
      return wg;
    };
    leftWing = buildWing(-1);
    rightWing = buildWing(1);
    bodyGroup.add(leftWing, rightWing);

    // Spiked Crowned Sovereign Helm
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.36, 7), bodyMat);
    helm.position.y = 1.7;
    helm.castShadow = true;
    bodyGroup.add(helm);

    for (let c = 0; c < 5; c++) {
      const a = -Math.PI * 0.4 + (Math.PI * 0.8 * c) / 4;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.04, c === 2 ? 0.46 : 0.32, 4), goldMat);
      spire.position.set(Math.sin(a) * 0.2, 1.98, Math.cos(a) * 0.14);
      spire.rotation.z = -Math.sin(a) * 0.25;
      bodyGroup.add(spire);
    }

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.04, 0.05), voidEnergyMat);
      eye.position.set(s * 0.075, 1.71, 0.2);
      bodyGroup.add(eye);
    }

    // Shattered Golden Eclipse Halo + Black Sun Orb behind crown
    const eclipseGroup = new THREE.Group();
    eclipseGroup.position.set(0, 2.04, -0.34);
    const eclipseRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.06, 8, 24), goldMat);
    eclipseGroup.add(eclipseRing);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 6, 18), voidEnergyMat);
    eclipseGroup.add(innerRing);
    const darkSun = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), darkSunMat);
    eclipseGroup.add(darkSun);
    bodyGroup.add(eclipseGroup);
    haloMesh = eclipseGroup;

    // 3 Orbiting Eclipse Shards
    const shards = new THREE.Group();
    shards.position.y = 1.25;
    for (let i = 0; i < 3; i++) {
      const a = (Math.PI * 2 * i) / 3;
      const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), i === 0 ? goldMat : voidEnergyMat);
      sh.position.set(Math.cos(a) * 0.92, 0, Math.sin(a) * 0.92);
      shards.add(sh);
    }
    bodyGroup.add(shards);
    orbitGroup = shards;

    // Towering Eclipse Obsidian Greatsword
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.1), goldMat);
    guard.position.set(0, 0, 0.34);
    weaponPivot.add(guard);

    const bladeCore = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 1.65), bodyMat);
    bladeCore.position.set(0, 0, 1.18);
    weaponPivot.add(bladeCore);

    const bladeEdge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 1.55), voidEnergyMat);
    bladeEdge.position.set(0, 0, 1.18);
    weaponPivot.add(bladeEdge);
  } else {
    // Standard monsters & regular zone/map bosses
    const legGeo = new THREE.CylinderGeometry(0.1, 0.11, 0.62, 6);
    const ll = new THREE.Mesh(legGeo, bodyMat);
    ll.position.y = -0.31;
    ll.castShadow = true;
    leftLeg.add(ll);
    const rl = new THREE.Mesh(legGeo, bodyMat);
    rl.position.y = -0.31;
    rl.castShadow = true;
    rightLeg.add(rl);
    bodyGroup.add(leftLeg, rightLeg);

    if (archetype === 'skeleton') {
      const ribs = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.65, 6), bodyMat);
      ribs.position.y = 0.98;
      ribs.castShadow = true;
      bodyGroup.add(ribs);

      const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), bodyMat);
      skull.position.y = 1.5;
      skull.castShadow = true;
      bodyGroup.add(skull);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.9), accentMat);
      blade.position.set(0, 0, 0.45);
      weaponPivot.add(blade);
    } else if (archetype === 'cultist') {
      const robe = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.38, 7), bodyMat);
      robe.position.y = 0.7;
      robe.castShadow = true;
      bodyGroup.add(robe);

      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 6), bodyMat);
      hood.position.y = 1.58;
      bodyGroup.add(hood);

      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.2, 5), bodyMat);
      staff.rotation.x = Math.PI / 3;
      staff.position.set(0, 0.1, 0.35);
      weaponPivot.add(staff);

      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), accentMat);
      orb.position.set(0, 0.48, 0.72);
      weaponPivot.add(orb);
    } else if (archetype === 'golem') {
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), bodyMat);
      torso.scale.set(1.2, 1.05, 0.9);
      torso.position.y = 1.12;
      torso.castShadow = true;
      bodyGroup.add(torso);

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), accentMat);
      core.position.set(0, 1.12, 0.38);
      bodyGroup.add(core);

      const fistL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.32), bodyMat);
      fistL.position.set(-0.62, 0.92, 0.12);
      bodyGroup.add(fistL);

      const fistR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.32), bodyMat);
      fistR.position.set(0.2, -0.2, 0.15);
      weaponPivot.add(fistR);
    } else {
      // Knight & Zone/Map Boss
      const armor = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.82, 8), bodyMat);
      armor.position.y = 1.06;
      armor.castShadow = true;
      bodyGroup.add(armor);

      for (const s of [-1, 1]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.32), accentMat);
        sh.position.set(s * 0.46, 1.38, 0);
        bodyGroup.add(sh);
      }

      const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.36, 7), bodyMat);
      helm.position.y = 1.66;
      helm.castShadow = true;
      bodyGroup.add(helm);

      for (const s of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.36, 5), accentMat);
        horn.position.set(s * 0.22, 1.88, 0);
        horn.rotation.z = -s * 0.45;
        bodyGroup.add(horn);
      }

      const greatsword = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 1.35), accentMat);
      greatsword.position.set(0, 0, 0.68);
      weaponPivot.add(greatsword);

      if (archetype === 'boss') {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.055, 6, 18), accentMat);
        halo.position.set(0, 1.85, -0.26);
        bodyGroup.add(halo);
        haloMesh = halo;
      }
    }
  }

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    weaponPivot,
    bodyMat,
    accentMat,
    baseColor,
    baseEmissive,
    haloMesh,
    orbitGroup,
    leftWing,
    rightWing,
    coreMesh,
    floatHover,
    bossVariant,
  };
}

export function createInteractableModel(
  kind: 'chest' | 'shrine_frenzy' | 'shrine_greed' | 'shrine_restoration' | TownStationKind,
  shadowMat: THREE.MeshBasicMaterial
): InteractableRig {
  const root = new THREE.Group();
  const shadowSize = kind === 'town_map_device' || kind === 'town_waypoint' ? 3.2 : 2.2;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(shadowSize, shadowSize), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const colorHex =
    kind === 'chest' || kind === 'town_stash'
      ? 0xd4a853
      : kind === 'shrine_frenzy' || kind === 'town_forge'
      ? 0xf97316
      : kind === 'shrine_greed' || kind === 'town_vendor_gear'
      ? 0xfbbf24
      : kind === 'town_waypoint' || kind === 'town_noticeboard'
      ? 0x38bdf8
      : kind === 'town_vendor_gems' || kind === 'town_map_device'
      ? 0xc084fc
      : 0x34d399;

  const glowMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.9,
    metalness: 0.78,
    roughness: 0.22,
  });

  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x262030,
    metalness: 0.45,
    roughness: 0.65,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4a853,
    metalness: 0.88,
    roughness: 0.22,
  });

  const ringInner = kind === 'town_map_device' ? 1.25 : kind === 'town_waypoint' ? 1.05 : 0.75;
  const ringOuter = ringInner + 0.16;
  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(ringInner, ringOuter, 28),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.035;
  root.add(ringMesh);

  let lidOrCrystal: THREE.Object3D;

  if (kind === 'chest' || kind === 'town_stash') {
    const isStash = kind === 'town_stash';
    const w = isStash ? 1.55 : 1.1;
    const h = isStash ? 0.74 : 0.56;
    const d = isStash ? 0.94 : 0.72;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), darkMat);
    base.position.y = h / 2;
    base.castShadow = true;
    root.add(base);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.12, d + 0.06), glowMat);
    trim.position.y = h - 0.06;
    root.add(trim);

    if (isStash) {
      for (const sx of [-0.45, 0.45]) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.14, h + 0.04, d + 0.08), goldMat);
        band.position.set(sx, h / 2, 0);
        root.add(band);
      }
      const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat);
      clasp.position.set(0, h * 0.75, d / 2 + 0.06);
      root.add(clasp);
    }

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, h, -d / 2);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.26, d + 0.02), glowMat);
    lid.position.set(0, 0.13, d / 2);
    lid.castShadow = true;
    lidPivot.add(lid);
    root.add(lidPivot);
    lidOrCrystal = lidPivot;
  } else if (kind === 'town_waypoint') {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.28, 0.28, 8), darkMat);
    plinth.position.y = 0.14;
    plinth.receiveShadow = true;
    root.add(plinth);

    const runeRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.06, 8, 24), goldMat);
    runeRing.rotation.x = Math.PI / 2;
    runeRing.position.y = 0.3;
    root.add(runeRing);

    const spinner = new THREE.Group();
    spinner.position.y = 1.45;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), glowMat);
    spinner.add(core);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.05, 6, 18), glowMat);
    halo.rotation.x = Math.PI / 3;
    spinner.add(halo);
    root.add(spinner);
    lidOrCrystal = spinner;
  } else if (kind === 'town_map_device') {
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.55, 0.34, 6), darkMat);
    dais.position.y = 0.17;
    dais.receiveShadow = true;
    root.add(dais);

    const brassRim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.08, 8, 24), goldMat);
    brassRim.rotation.x = Math.PI / 2;
    brassRim.position.y = 0.36;
    root.add(brassRim);

    // 6 miniature portal pillars around the Map Device
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI * 2 * i) / 6;
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.95, 6), goldMat);
      pil.position.set(Math.cos(ang) * 1.15, 0.72, Math.sin(ang) * 1.15);
      root.add(pil);
    }

    const astrolabe = new THREE.Group();
    astrolabe.position.y = 1.55;
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 24), goldMat);
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 20), glowMat);
    ringB.rotation.x = Math.PI / 2;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), glowMat);
    astrolabe.add(ringA, ringB, orb);
    root.add(astrolabe);
    lidOrCrystal = astrolabe;
  } else if (kind === 'town_vendor_gear' || kind === 'town_vendor_gems') {
    const isArcanist = kind === 'town_vendor_gems';
    const npcGroup = new THREE.Group();
    const robeMat = new THREE.MeshStandardMaterial({
      color: isArcanist ? 0x3b1f5e : 0x5c241b,
      metalness: 0.18,
      roughness: 0.78,
    });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.15, 8), robeMat);
    torso.position.y = 0.68;
    torso.castShadow = true;
    npcGroup.add(torso);

    const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.42), isArcanist ? darkMat : goldMat);
    shoulders.position.y = 1.24;
    npcGroup.add(shoulders);

    const head = new THREE.Mesh(
      isArcanist ? new THREE.ConeGeometry(0.28, 0.56, 7) : new THREE.DodecahedronGeometry(0.24, 1),
      isArcanist ? robeMat : darkMat
    );
    head.position.y = 1.56;
    npcGroup.add(head);

    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glowMat);
    lantern.position.set(0.52, 1.5, 0.24);
    npcGroup.add(lantern);

    // Merchant stall / display table beside NPC
    const stall = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 0.52), darkMat);
    stall.position.set(-0.78, 0.31, 0.18);
    stall.castShadow = true;
    root.add(stall);

    const ware = new THREE.Mesh(
      isArcanist ? new THREE.OctahedronGeometry(0.24, 0) : new THREE.BoxGeometry(0.68, 0.12, 0.18),
      glowMat
    );
    ware.position.set(-0.78, 0.78, 0.18);
    root.add(ware);

    root.add(npcGroup);
    lidOrCrystal = npcGroup;
  } else if (kind === 'town_forge') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 0.68), darkMat);
    base.position.y = 0.31;
    base.castShadow = true;
    root.add(base);

    const anvilTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 0.56), goldMat);
    anvilTop.position.y = 0.74;
    anvilTop.castShadow = true;
    root.add(anvilTop);

    const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), glowMat);
    ember.position.y = 1.45;
    root.add(ember);
    lidOrCrystal = ember;
  } else if (kind === 'town_noticeboard') {
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.9, 6), darkMat);
    postL.position.set(-0.62, 0.95, 0);
    const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.9, 6), darkMat);
    postR.position.set(0.62, 0.95, 0);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.05, 0.14), darkMat);
    board.position.set(0, 1.28, 0);
    board.castShadow = true;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.44, 1.12, 0.1), goldMat);
    frame.position.set(0, 1.28, -0.04);
    const parchment = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 0.72),
      new THREE.MeshBasicMaterial({ color: 0xeadbc0, side: THREE.DoubleSide })
    );
    parchment.position.set(0, 1.28, 0.085);
    root.add(postL, postR, frame, board, parchment);

    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glowMat);
    beacon.position.y = 2.08;
    root.add(beacon);
    lidOrCrystal = beacon;
  } else {
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 0.85, 6), darkMat);
    pedestal.position.y = 0.425;
    pedestal.castShadow = true;
    root.add(pedestal);

    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), glowMat);
    crystal.position.y = 1.65;
    crystal.castShadow = true;
    root.add(crystal);
    lidOrCrystal = crystal;
  }

  return { root, lidOrCrystal, glowMat, ringMesh };
}

export function createPortalModel(): PortalRig {
  const root = new THREE.Group();

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.16, 10, 28),
    new THREE.MeshStandardMaterial({
      color: 0xd4a853,
      emissive: 0xd4a853,
      emissiveIntensity: 0.7,
      metalness: 0.9,
      roughness: 0.2,
    })
  );
  outerRing.position.y = 1.65;
  root.add(outerRing);

  const innerVortex = new THREE.Mesh(
    new THREE.CircleGeometry(1.22, 24),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
    })
  );
  innerVortex.position.y = 1.65;
  root.add(innerVortex);

  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.5, 24),
    new THREE.MeshBasicMaterial({
      color: 0xd4a853,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.04;
  root.add(baseRing);

  return { root, outerRing, innerVortex };
}

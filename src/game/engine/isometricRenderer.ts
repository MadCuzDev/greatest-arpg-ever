import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ActiveRunTarget, OriginId } from '../types';
import { IsometricWorldSnapshot, WORLD_H, WORLD_W } from './combatEngine';
import {
  BIOME_3D_THEMES,
  BrazierRig,
  createBrazierModel,
  createContactShadowTexture,
  createGothicFloorTextures,
  createGothicPillarModel,
  createHeroModel,
  createInteractableModel,
  createMonsterModel,
  createPortalModel,
  HeroRig,
  InteractableRig,
  MonsterRig,
  PortalRig,
} from './isometricModels';

const SCALE = 1 / 32; // 32 simulation units = 1 meter in 3D space (75m x 56.25m cathedral)
const CAM_OFFSET_X = 16.5;
const CAM_OFFSET_Y = 22.5;
const CAM_OFFSET_Z = 16.5;

// Pre-allocated math helpers outside render loop (Zero GC churn)
const _ndc = new THREE.Vector2();
const _hitPt = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export interface ScreenLabelRect {
  kind: 'loot' | 'interactable' | 'portal';
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function to3DX(wx: number): number {
  return (wx - WORLD_W * 0.5) * SCALE;
}
function to3DZ(wy: number): number {
  return (wy - WORLD_H * 0.5) * SCALE;
}
function toSimX(x3d: number): number {
  return x3d / SCALE + WORLD_W * 0.5;
}
function toSimY(z3d: number): number {
  return z3d / SCALE + WORLD_H * 0.5;
}

export class IsometricThreeRenderer {
  public readonly isSoftwareGl: boolean;
  public readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly raycaster = new THREE.Raycaster();

  private width = 1280;
  private height = 720;
  private camFocusX = 0;
  private camFocusZ = (WORLD_H - 220 - WORLD_H * 0.5) * SCALE;

  // Lighting
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private heroLight: THREE.PointLight;
  private brazierLights: THREE.PointLight[] = [];

  // Shared textures/materials
  private shadowTex: THREE.CanvasTexture;
  private shadowMat: THREE.MeshBasicMaterial;
  private floorMesh: THREE.Mesh | null = null;
  private carpetMesh: THREE.Mesh | null = null;
  private sanctumSigilMesh: THREE.Mesh | null = null;
  private envGroup = new THREE.Group();
  private vfxGroup = new THREE.Group();

  // Dynamic Entity Rigs
  private currentBiome: ActiveRunTarget['biome'] | null = null;
  private currentLayoutVersion = -1;
  private currentOrigin: OriginId | null = null;
  private heroRig: HeroRig | null = null;
  private allyRigs = new Map<string, { rig: HeroRig; origin: OriginId; ring: THREE.Mesh }>();
  private monsterRigs = new Map<number, MonsterRig>();
  private interactableRigs = new Map<number, InteractableRig>();
  private brazierRigs: BrazierRig[] = [];
  private portalRig: PortalRig;
  private cursorReticle: THREE.Mesh;
  private clickRingMesh: THREE.Mesh;
  private rfGroup: THREE.Group;
  private rfOuterRing: THREE.Mesh;
  private rfInnerDisc: THREE.Mesh;
  private rfRuneRing: THREE.Mesh;

  // Pooled 3D VFX
  private projGeo!: THREE.ConeGeometry;
  private projMat!: THREE.MeshBasicMaterial;
  private projInstanced!: THREE.InstancedMesh;
  private projCapacity = 256;
  private slashMeshes: THREE.Mesh[] = [];
  private waveMeshes: THREE.Mesh[] = [];
  private pillarMeshes: THREE.Mesh[] = [];
  private telegraphMeshes: { outer: THREE.Mesh; inner: THREE.Mesh }[] = [];
  private chainLines: THREE.Line[] = [];
  private ghostMeshes: THREE.Mesh[] = [];
  private lootBeamMeshes: THREE.Mesh[] = [];
  private particleInstanced: THREE.InstancedMesh;
  private readonly maxParticles = 180;

  // Projected interactive screen rectangles for pinpoint clicking on PoE labels
  private screenLabels: ScreenLabelRect[] = [];

  constructor(container: HTMLElement) {
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0910);
    this.scene.fog = new THREE.FogExp2(0x0b0910, 0.0155);

    // Studio Environment Reflections for PBR Armor & Gold Trim
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // True Isometric Low-FOV Perspective Camera (Path of Exile angle)
    const rect = container.getBoundingClientRect();
    this.width = Math.max(320, rect.width || window.innerWidth);
    this.height = Math.max(240, rect.height || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(32, this.width / this.height, 0.5, 160);
    this.renderer.setSize(this.width, this.height, false);

    // Warm/Cool Gothic Cathedral Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x4b4670, 0x161114, 0.95);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffd29d, 1.85);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 65;
    this.keyLight.shadow.camera.left = -24;
    this.keyLight.shadow.camera.right = 24;
    this.keyLight.shadow.camera.top = 24;
    this.keyLight.shadow.camera.bottom = -24;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x7c8cf8, 0.65);
    this.rimLight.position.set(-22, 16, -18);
    this.scene.add(this.rimLight);

    this.heroLight = new THREE.PointLight(0xffb86c, 4.5, 14, 1.7);
    this.heroLight.position.set(0, 3.2, 0);
    this.scene.add(this.heroLight);

    for (let i = 0; i < 3; i++) {
      const bl = new THREE.PointLight(0xff8c2b, 5.5, 16, 1.8);
      bl.position.set(0, 2.6, 0);
      this.scene.add(bl);
      this.brazierLights.push(bl);
    }

    // Contact shadow shared material
    this.shadowTex = createContactShadowTexture();
    this.shadowMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    this.scene.add(this.envGroup);
    this.scene.add(this.vfxGroup);

    // Boss Portal Rig
    this.portalRig = createPortalModel();
    this.portalRig.root.visible = false;
    this.scene.add(this.portalRig.root);

    // 3D Ground Aim Reticle & Click Ring
    this.cursorReticle = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.42, 20),
      new THREE.MeshBasicMaterial({
        color: 0xd4a853,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.cursorReticle.rotation.x = -Math.PI / 2;
    this.cursorReticle.position.y = 0.04;
    this.scene.add(this.cursorReticle);

    this.clickRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.58, 20),
      new THREE.MeshBasicMaterial({
        color: 0xfde68a,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.clickRingMesh.rotation.x = -Math.PI / 2;
    this.clickRingMesh.position.y = 0.045;
    this.clickRingMesh.visible = false;
    this.scene.add(this.clickRingMesh);

    // Persistent 3D Righteous Fire Consecrated Flame Aura Rig
    this.rfGroup = new THREE.Group();
    this.rfGroup.visible = false;
    this.rfOuterRing = new THREE.Mesh(
      new THREE.RingGeometry(0.84, 1.0, 48),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.rfOuterRing.rotation.x = -Math.PI / 2;
    this.rfOuterRing.position.y = 0.08;
    this.rfGroup.add(this.rfOuterRing);

    this.rfInnerDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 40),
      new THREE.MeshBasicMaterial({
        color: 0xdc2626,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.rfInnerDisc.rotation.x = -Math.PI / 2;
    this.rfInnerDisc.position.y = 0.06;
    this.rfGroup.add(this.rfInnerDisc);

    this.rfRuneRing = new THREE.Mesh(
      new THREE.RingGeometry(0.56, 0.65, 8),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.rfRuneRing.rotation.x = -Math.PI / 2;
    this.rfRuneRing.position.y = 0.09;
    this.rfGroup.add(this.rfRuneRing);
    this.scene.add(this.rfGroup);

    // Initialize Pooled VFX Meshes
    this.initVfxPools();

    // InstancedMesh for Sparks / Embers
    const partGeo = new THREE.OctahedronGeometry(0.14, 0);
    const partMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleInstanced = new THREE.InstancedMesh(partGeo, partMat, this.maxParticles);
    this.particleInstanced.frustumCulled = false;
    this.particleInstanced.count = 0;
    this.vfxGroup.add(this.particleInstanced);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private initVfxPools() {
    // Dynamic InstancedMesh for Projectiles (auto-grows with zero hard cap!)
    this.projGeo = new THREE.ConeGeometry(0.18, 1.05, 5);
    this.projGeo.rotateX(Math.PI / 2);
    this.projMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.projInstanced = new THREE.InstancedMesh(this.projGeo, this.projMat, this.projCapacity);
    this.projInstanced.frustumCulled = false;
    this.projInstanced.count = 0;
    this.vfxGroup.add(this.projInstanced);

    // Slash Arcs (up to 16)
    const slashGeo = new THREE.RingGeometry(0.42, 1.0, 24, 1, -1.25, 2.5);
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(
        slashGeo,
        new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      this.vfxGroup.add(m);
      this.slashMeshes.push(m);
    }

    // Shockwave Rings (up to 20)
    const waveGeo = new THREE.RingGeometry(0.76, 1.0, 28);
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(
        waveGeo,
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      this.vfxGroup.add(m);
      this.waveMeshes.push(m);
    }

    // Solar Judgement Heavenly Light Pillars (up to 8)
    const pilGeo = new THREE.CylinderGeometry(0.65, 0.95, 16, 14, 1, true);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(
        pilGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      m.visible = false;
      this.vfxGroup.add(m);
      this.pillarMeshes.push(m);
    }

    // Boss Telegraphs (up to 10)
    const tgOuterGeo = new THREE.RingGeometry(0.92, 1.0, 32);
    const tgInnerGeo = new THREE.CircleGeometry(1.0, 32);
    for (let i = 0; i < 10; i++) {
      const outer = new THREE.Mesh(
        tgOuterGeo,
        new THREE.MeshBasicMaterial({
          color: 0xef4444,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      outer.rotation.x = -Math.PI / 2;
      outer.visible = false;

      const inner = new THREE.Mesh(
        tgInnerGeo,
        new THREE.MeshBasicMaterial({
          color: 0xdc2626,
          transparent: true,
          opacity: 0.36,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      inner.rotation.x = -Math.PI / 2;
      inner.visible = false;

      this.vfxGroup.add(outer, inner);
      this.telegraphMeshes.push({ outer, inner });
    }

    // Chain Lightning Lines (up to 16)
    for (let i = 0; i < 16; i++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(5 * 3), 3));
      const line = new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 })
      );
      line.visible = false;
      line.frustumCulled = false;
      this.vfxGroup.add(line);
      this.chainLines.push(line);
    }

    // Dash Ghosts (up to 14)
    const ghostGeo = new THREE.CylinderGeometry(0.32, 0.38, 1.6, 8);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(
        ghostGeo,
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      m.visible = false;
      this.vfxGroup.add(m);
      this.ghostMeshes.push(m);
    }

    // Vertical 3D Loot Light Beams (up to 24)
    const beamGeo = new THREE.CylinderGeometry(0.08, 0.24, 6.5, 8, 1, true);
    beamGeo.translate(0, 3.25, 0);
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(
        beamGeo,
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.52,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      m.visible = false;
      this.vfxGroup.add(m);
      this.lootBeamMeshes.push(m);
    }
  }

  private rebuildDungeonEnvironment(snap: IsometricWorldSnapshot) {
    // Dispose old dungeon environment
    while (this.envGroup.children.length > 0) {
      const child = this.envGroup.children[0];
      this.envGroup.remove(child);
    }
    this.brazierRigs = [];
    for (const rig of this.interactableRigs.values()) {
      this.scene.remove(rig.root);
    }
    this.interactableRigs.clear();

    const theme = BIOME_3D_THEMES[snap.biome];
    this.scene.background = new THREE.Color(theme.fogColor);
    this.scene.fog = new THREE.FogExp2(theme.fogColor, 0.0155);
    this.hemiLight.color.setHex(theme.skyColor);
    this.hemiLight.groundColor.setHex(theme.groundColor);
    this.keyLight.color.setHex(theme.keyLightColor);
    for (const bl of this.brazierLights) bl.color.setHex(theme.torchColor);

    const worldW3D = WORLD_W * SCALE;
    const worldH3D = WORLD_H * SCALE;

    // 1. Procedural PBR Stone Cathedral Floor (extending slightly past perimeter walls)
    const { map, bumpMap } = createGothicFloorTextures(theme, this.renderer.capabilities.getMaxAnisotropy());
    const floorMat = new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.14,
      roughness: 0.84,
      metalness: 0.12,
    });
    this.floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(worldW3D + 24, worldH3D + 24), floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.receiveShadow = true;
    this.envGroup.add(this.floorMesh);

    // 2. Central Crimson Gothic Nave Runner Carpet leading to the Boss Sanctum
    const carpetMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(theme.carpetHex),
      roughness: 0.9,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.carpetMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.2, worldH3D - 10), carpetMat);
    this.carpetMesh.rotation.x = -Math.PI / 2;
    this.carpetMesh.position.set(0, 0.015, 0);
    this.carpetMesh.receiveShadow = true;
    this.envGroup.add(this.carpetMesh);

    // Gold border trim along the carpet
    const goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(theme.goldInlayHex),
      metalness: 0.86,
      roughness: 0.24,
    });
    for (const sx of [-3.65, 3.65]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.18, worldH3D - 10), goldMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(sx, 0.02, 0);
      this.envGroup.add(strip);
    }

    // 3. Sanctuary Courtyard Ring (Town / Hideout) OR Northern Boss Ritual Circle (Combat Zones)
    if (snap.isTown) {
      const outerCourtyard = new THREE.Mesh(
        new THREE.RingGeometry(7.2, 7.65, 48),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(theme.goldInlayHex),
          transparent: true,
          opacity: 0.52,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      outerCourtyard.rotation.x = -Math.PI / 2;
      outerCourtyard.position.set(0, 0.022, 0);
      this.sanctumSigilMesh = outerCourtyard;
      this.envGroup.add(outerCourtyard);

      const innerCourtyard = new THREE.Mesh(
        new THREE.RingGeometry(2.8, 3.1, 36),
        new THREE.MeshBasicMaterial({
          color: snap.isHideout ? 0xc084fc : 0x38bdf8,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      innerCourtyard.rotation.x = -Math.PI / 2;
      innerCourtyard.position.set(0, 0.024, 0);
      this.envGroup.add(innerCourtyard);
    } else {
      const sanctumZ = to3DZ(250);
      const sigil = new THREE.Mesh(
        new THREE.RingGeometry(4.8, 5.2, 40),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(theme.goldInlayHex),
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      sigil.rotation.x = -Math.PI / 2;
      sigil.position.set(0, 0.022, sanctumZ);
      this.sanctumSigilMesh = sigil;
      this.envGroup.add(sigil);
    }

    // 4. Perimeter Gothic Cathedral Walls & Battlements
    const stoneMat = new THREE.MeshStandardMaterial({
      color: theme.stoneColor,
      roughness: 0.86,
      metalness: 0.12,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x524861,
      roughness: 0.58,
      metalness: 0.35,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x1e1a24,
      roughness: 0.34,
      metalness: 0.82,
    });

    const wallThick = 2.2;
    const wallHeight = 5.4;
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(worldW3D + 4, wallHeight, wallThick), stoneMat);
    northWall.position.set(0, wallHeight / 2, -worldH3D / 2 - 0.5);
    northWall.receiveShadow = true;
    this.envGroup.add(northWall);

    const westWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallHeight, worldH3D + 4), stoneMat);
    westWall.position.set(-worldW3D / 2 - 0.5, wallHeight / 2, 0);
    westWall.receiveShadow = true;
    this.envGroup.add(westWall);

    // Lower front parapet walls on South & East so they frame the cathedral without blocking the isometric camera!
    const southParapet = new THREE.Mesh(new THREE.BoxGeometry(worldW3D + 4, 1.2, wallThick), stoneMat);
    southParapet.position.set(0, 0.6, worldH3D / 2 + 0.5);
    this.envGroup.add(southParapet);

    const eastParapet = new THREE.Mesh(new THREE.BoxGeometry(wallThick, 1.2, worldH3D + 4), stoneMat);
    eastParapet.position.set(worldW3D / 2 + 0.5, 0.6, 0);
    this.envGroup.add(eastParapet);

    // 5. Composite 3D Gothic Pillars
    for (const p of snap.pillars) {
      const pillar = createGothicPillarModel(p.r * SCALE, stoneMat, trimMat, ironMat, this.shadowMat);
      pillar.position.set(to3DX(p.x), 0, to3DZ(p.y));
      this.envGroup.add(pillar);
    }

    // 6. Composite 3D Flickering Braziers
    snap.braziers.forEach((b, idx) => {
      const rig = createBrazierModel(theme.torchColor, ironMat, goldMat, this.shadowMat, idx * 1.7);
      rig.root.position.set(to3DX(b.x), 0, to3DZ(b.y));
      this.envGroup.add(rig.root);
      this.brazierRigs.push(rig);
    });

    // 7. 3D Interactable Reliquary Chests & Shrines
    for (const inter of snap.interactables) {
      const rig = createInteractableModel(inter.kind, this.shadowMat);
      rig.root.position.set(to3DX(inter.x), 0, to3DZ(inter.y));
      this.scene.add(rig.root);
      this.interactableRigs.set(inter.id, rig);
    }

    this.currentBiome = snap.biome;
    this.currentLayoutVersion = snap.layoutVersion;
  }

  resize(width: number, height: number) {
    const w = Math.max(320, width);
    const h = Math.max(240, height);
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  screenToWorld(localX: number, localY: number): { wx: number; wy: number } {
    _ndc.set((localX / this.width) * 2 - 1, -(localY / this.height) * 2 + 1);
    this.raycaster.setFromCamera(_ndc, this.camera);
    if (this.raycaster.ray.intersectPlane(_groundPlane, _hitPt)) {
      return { wx: toSimX(_hitPt.x), wy: toSimY(_hitPt.z) };
    }
    return { wx: WORLD_W * 0.5, wy: WORLD_H * 0.5 };
  }

  pickScreenLabel(localX: number, localY: number): ScreenLabelRect | null {
    for (let i = this.screenLabels.length - 1; i >= 0; i--) {
      const r = this.screenLabels[i];
      if (localX >= r.x && localX <= r.x + r.w && localY >= r.y && localY <= r.y + r.h) {
        return r;
      }
    }
    return null;
  }

  renderFrame(snap: IsometricWorldSnapshot, dt: number, overlayCtx: CanvasRenderingContext2D | null) {
    // Rebuild dungeon architecture if biome or chamber changed
    if (this.currentBiome !== snap.biome || this.currentLayoutVersion !== snap.layoutVersion) {
      this.rebuildDungeonEnvironment(snap);
    }

    // Build/rebuild Hero Exile 3D rig if origin changed
    if (!this.heroRig || this.currentOrigin !== snap.origin) {
      if (this.heroRig) this.scene.remove(this.heroRig.root);
      this.heroRig = createHeroModel(snap.origin, snap.primarySkillColor, this.shadowMat);
      this.scene.add(this.heroRig.root);
      this.currentOrigin = snap.origin;
    }

    // 1. Update Hero 3D Transform & Procedural Limb/Weapon/Cape Animation
    const hx = to3DX(snap.px);
    const hz = to3DZ(snap.py);
    this.heroRig.root.position.set(hx, 0, hz);
    const heroRotY = Math.PI / 2 - snap.pFacing;
    this.heroRig.root.rotation.y = heroRotY;

    const stride = Math.sin(snap.walkCycle);
    this.heroRig.leftLeg.rotation.x = stride * 0.55;
    this.heroRig.rightLeg.rotation.x = -stride * 0.55;
    this.heroRig.bodyGroup.position.y = Math.abs(stride) * 0.06;
    this.heroRig.capeMesh.rotation.x = 0.2 + Math.abs(stride) * 0.22 + Math.sin(snap.time * 4) * 0.06;
    this.heroRig.weaponArm.rotation.y = snap.swingAnim > 0 ? Math.sin(snap.swingAnim * Math.PI) * -1.4 : 0;
    this.heroRig.weaponArm.rotation.x = snap.swingAnim > 0 ? Math.sin(snap.swingAnim * Math.PI) * 0.45 : 0;
    this.heroRig.weaponGlowMat.color.set(snap.primarySkillColor);
    this.heroRig.weaponGlowMat.emissive.set(snap.primarySkillColor);
    this.heroRig.wardShell.visible = snap.ward > 0;
    if (snap.ward > 0) {
      this.heroRig.wardShell.rotation.y = snap.time * 0.8;
      (this.heroRig.wardShell.material as THREE.MeshBasicMaterial).opacity =
        0.12 + 0.16 * Math.min(1, snap.ward / Math.max(1, snap.maxWard));
    }

    // 2. Smoothly Damped Isometric 3D Camera Follow + Directional Key Light Tracking
    const dampDt = Math.min(0.05, Math.max(0.001, dt));
    this.camFocusX = THREE.MathUtils.damp(this.camFocusX, hx, 9, dampDt);
    this.camFocusZ = THREE.MathUtils.damp(this.camFocusZ, hz, 9, dampDt);

    const shakeX = snap.screenShake > 0.1 ? (Math.random() - 0.5) * snap.screenShake * 0.06 : 0;
    const shakeZ = snap.screenShake > 0.1 ? (Math.random() - 0.5) * snap.screenShake * 0.06 : 0;

    this.camera.position.set(
      this.camFocusX + CAM_OFFSET_X + shakeX,
      CAM_OFFSET_Y,
      this.camFocusZ + CAM_OFFSET_Z + shakeZ
    );
    this.camera.lookAt(this.camFocusX, 0.9, this.camFocusZ);

    this.keyLight.position.set(this.camFocusX + 14, 28, this.camFocusZ + 10);
    this.keyLight.target.position.set(this.camFocusX, 0, this.camFocusZ);
    this.heroLight.position.set(hx, 3.0, hz);

    // 2b. Persistent 3D Righteous Fire Aura Ring around the Exile
    if (snap.rfActive && !snap.isTown && snap.rfRadius > 0) {
      this.rfGroup.visible = true;
      const pulse = 1 + Math.sin(snap.time * 7.5) * 0.035;
      const worldR = snap.rfRadius * SCALE * pulse;
      this.rfGroup.position.set(hx, 0, hz);
      this.rfGroup.scale.set(worldR, 1, worldR);
      this.rfRuneRing.rotation.z = snap.time * 1.35;
      this.rfOuterRing.rotation.z = -snap.time * 0.55;
      const outerMat = this.rfOuterRing.material as THREE.MeshBasicMaterial;
      outerMat.color.set(snap.rfColor);
      outerMat.opacity = 0.72 + Math.sin(snap.time * 9) * 0.14;
      const innerMat = this.rfInnerDisc.material as THREE.MeshBasicMaterial;
      innerMat.color.set(snap.rfColor);
      innerMat.opacity = 0.14 + Math.sin(snap.time * 6) * 0.04;
      const runeMat = this.rfRuneRing.material as THREE.MeshBasicMaterial;
      runeMat.color.set(snap.rfSecondaryColor);
    } else {
      this.rfGroup.visible = false;
    }

    // Move the 3 dynamic torch PointLights to the 3 nearest braziers to the player
    const nearestBraziers = this.brazierRigs
      .map((rig) => ({
        rig,
        d2: (rig.root.position.x - hx) ** 2 + (rig.root.position.z - hz) ** 2,
      }))
      .sort((a, b) => a.d2 - b.d2);

    for (let i = 0; i < this.brazierLights.length; i++) {
      const nb = nearestBraziers[i];
      if (nb) {
        const flick = 5.0 + Math.sin(snap.time * 11 + nb.rig.phase) * 0.9;
        this.brazierLights[i].position.set(nb.rig.root.position.x, 2.4, nb.rig.root.position.z);
        this.brazierLights[i].intensity = flick;
      }
    }

    // Flicker brazier flames
    for (const br of this.brazierRigs) {
      const f = 0.88 + Math.sin(snap.time * 13 + br.phase) * 0.16;
      br.flameOuter.scale.set(1, f, 1);
      br.flameOuter.rotation.y = snap.time * 2 + br.phase;
      br.flameInner.scale.set(1, 0.9 + Math.cos(snap.time * 16 + br.phase) * 0.15, 1);
    }

    // 3. Cursor Reticle & Click Ring
    this.cursorReticle.position.set(to3DX(snap.mouseWorldX), 0.04, to3DZ(snap.mouseWorldY));
    if (snap.moveClickRing) {
      this.clickRingMesh.visible = true;
      const t = 1 - snap.moveClickRing.life / 0.35;
      this.clickRingMesh.position.set(to3DX(snap.moveClickRing.x), 0.045, to3DZ(snap.moveClickRing.y));
      this.clickRingMesh.scale.setScalar(0.6 + t * 0.9);
      (this.clickRingMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - t);
    } else {
      this.clickRingMesh.visible = false;
    }

    // 4. Interactables (Chests, Shrines & Reusable Town/Hideout Stations)
    for (const inter of snap.interactables) {
      const rig = this.interactableRigs.get(inter.id);
      if (!rig) continue;
      if (inter.kind === 'chest') {
        rig.lidOrCrystal.rotation.x = inter.used ? -1.45 : 0;
        rig.glowMat.emissiveIntensity = inter.used ? 0.08 : 0.75 + Math.sin(snap.time * 4) * 0.2;
        rig.ringMesh.visible = !inter.used;
      } else if (inter.kind === 'town_stash') {
        rig.glowMat.emissiveIntensity = 0.75 + Math.sin(snap.time * 3.2) * 0.22;
        rig.ringMesh.visible = true;
      } else if (inter.kind === 'town_waypoint' || inter.kind === 'town_map_device') {
        rig.lidOrCrystal.rotation.y = snap.time * (inter.kind === 'town_map_device' ? 1.15 : 1.5);
        rig.lidOrCrystal.position.y = (inter.kind === 'town_map_device' ? 1.55 : 1.45) + Math.sin(snap.time * 2.5 + inter.id) * 0.1;
        rig.ringMesh.visible = true;
      } else if (inter.kind === 'town_vendor_gear' || inter.kind === 'town_vendor_gems') {
        rig.lidOrCrystal.position.y = Math.sin(snap.time * 2.2 + inter.id) * 0.04;
        rig.ringMesh.visible = true;
      } else if (inter.kind === 'town_forge' || inter.kind === 'town_noticeboard') {
        rig.lidOrCrystal.rotation.y = snap.time * 1.4;
        rig.lidOrCrystal.position.y = (inter.kind === 'town_noticeboard' ? 2.08 : 1.45) + Math.sin(snap.time * 3 + inter.id) * 0.1;
        rig.ringMesh.visible = true;
      } else {
        rig.lidOrCrystal.visible = !inter.used;
        rig.ringMesh.visible = !inter.used;
        if (!inter.used) {
          rig.lidOrCrystal.position.y = 1.65 + Math.sin(snap.time * 3 + inter.id) * 0.16;
          rig.lidOrCrystal.rotation.y = snap.time * 1.5;
        }
      }
    }

    // 5. Boss Return Portal
    this.portalRig.root.visible = snap.portalOpen;
    if (snap.portalOpen) {
      this.portalRig.root.position.set(to3DX(snap.portalX), 0, to3DZ(snap.portalY));
      this.portalRig.root.lookAt(this.camera.position.x, 0, this.camera.position.z);
      this.portalRig.outerRing.rotation.z = snap.time * 1.2;
      this.portalRig.innerVortex.rotation.z = -snap.time * 2.4;
    }

    // 6. Sync 3D Monsters & Unique Act Bosses
    const activeIds = new Set<number>();
    for (const m of snap.monsters) {
      activeIds.add(m.id);
      let rig = this.monsterRigs.get(m.id);
      if (!rig || rig.bossVariant !== m.bossVariant) {
        if (rig) this.scene.remove(rig.root);
        rig = createMonsterModel(m.archetype, m.rarity, this.shadowMat, m.bossVariant);
        this.scene.add(rig.root);
        this.monsterRigs.set(m.id, rig);
      }
      rig.root.position.set(to3DX(m.x), 0, to3DZ(m.y));
      rig.root.rotation.y = Math.PI / 2 - m.facing;
      const ms = Math.sin(m.walkPhase);
      rig.leftLeg.rotation.x = ms * 0.45;
      rig.rightLeg.rotation.x = -ms * 0.45;

      // Bespoke procedural boss animations
      const phaseSpeed = m.bossPhase > 1 ? 1.55 : 1.0;
      if (rig.floatHover) {
        rig.bodyGroup.position.y = 0.22 + Math.sin(snap.time * 3.2 + m.id) * 0.14;
      } else {
        rig.bodyGroup.position.y = Math.abs(ms) * (m.rarity === 'boss' ? 0.08 : 0.04);
      }
      if (rig.haloMesh) {
        rig.haloMesh.rotation.z = snap.time * 1.45 * phaseSpeed;
      }
      if (rig.orbitGroup) {
        rig.orbitGroup.rotation.y = snap.time * 2.1 * phaseSpeed;
      }
      if (rig.leftWing && rig.rightWing) {
        const flap = Math.sin(snap.time * 3.8 * phaseSpeed) * 0.22 + (m.bossPhase > 1 ? 0.14 : 0);
        rig.leftWing.rotation.y = flap;
        rig.rightWing.rotation.y = -flap;
      }
      if (rig.coreMesh) {
        const pulse = 0.92 + Math.sin(snap.time * 6.5 * phaseSpeed) * 0.16;
        rig.coreMesh.scale.setScalar(pulse);
        rig.coreMesh.rotation.y = snap.time * 1.8;
      }
      if (m.rarity === 'boss') {
        rig.weaponPivot.rotation.x = Math.sin(snap.time * 2.6 * phaseSpeed) * 0.22;
      }

      // Hit flash & Ailment tinting
      if (m.hitFlash > 0) {
        rig.bodyMat.emissive.setHex(0xffffff);
        rig.bodyMat.emissiveIntensity = 0.8;
      } else if (m.igniteTimer > 0) {
        rig.bodyMat.emissive.setHex(0xf97316);
        rig.bodyMat.emissiveIntensity = 0.48;
      } else if (m.shockTimer > 0) {
        rig.bodyMat.emissive.setHex(0x38bdf8);
        rig.bodyMat.emissiveIntensity = 0.45;
      } else if (m.chillTimer > 0) {
        rig.bodyMat.emissive.setHex(0x60a5fa);
        rig.bodyMat.emissiveIntensity = 0.4;
      } else {
        rig.bodyMat.emissive.setHex(rig.baseEmissive);
        rig.bodyMat.emissiveIntensity = m.rarity === 'boss' && m.bossPhase > 1 ? 1.05 : 0.42;
      }
    }
    for (const [id, rig] of this.monsterRigs.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(rig.root);
        this.monsterRigs.delete(id);
      }
    }

    // 6b. Sync 3D Online Co-op Allies
    const activeAllyIds = new Set<string>();
    for (const ally of snap.remoteAllies) {
      activeAllyIds.add(ally.clientId);
      let entry = this.allyRigs.get(ally.clientId);
      if (!entry || entry.origin !== ally.origin) {
        if (entry) this.scene.remove(entry.rig.root);
        const rig = createHeroModel(ally.origin, ally.color || '#38BDF8', this.shadowMat);
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.62, 0.78, 24),
          new THREE.MeshBasicMaterial({
            color: ally.color || '#38BDF8',
            transparent: true,
            opacity: 0.65,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.05;
        rig.root.add(ring);
        this.scene.add(rig.root);
        entry = { rig, origin: ally.origin, ring };
        this.allyRigs.set(ally.clientId, entry);
      }
      entry.rig.root.visible = ally.alive;
      entry.rig.root.position.set(to3DX(ally.x), 0, to3DZ(ally.y));
      entry.rig.root.rotation.y = Math.PI / 2 - ally.facing;
      const allyStride = Math.sin(ally.walkCycle);
      entry.rig.leftLeg.rotation.x = allyStride * 0.55;
      entry.rig.rightLeg.rotation.x = -allyStride * 0.55;
      entry.rig.bodyGroup.position.y = Math.abs(allyStride) * 0.06;
      entry.rig.capeMesh.rotation.x = 0.2 + Math.abs(allyStride) * 0.22 + Math.sin(snap.time * 4) * 0.06;
      entry.rig.weaponArm.rotation.y = ally.swingAnim > 0 ? Math.sin(ally.swingAnim * Math.PI) * -1.4 : 0;
      entry.rig.weaponArm.rotation.x = ally.swingAnim > 0 ? Math.sin(ally.swingAnim * Math.PI) * 0.45 : 0;
      entry.rig.wardShell.visible = ally.ward > 0;
      (entry.ring.material as THREE.MeshBasicMaterial).color.set(ally.color || '#38BDF8');
    }
    for (const [cid, entry] of this.allyRigs.entries()) {
      if (!activeAllyIds.has(cid)) {
        this.scene.remove(entry.rig.root);
        this.allyRigs.delete(cid);
      }
    }

    // 7. Sync Pooled 3D VFX
    this.syncVfxPools(snap);

    // 8. Render 3D Scene
    this.renderer.render(this.scene, this.camera);

    // 9. Project 2D Floating Damage Numbers, Monster HP Bars, Clickable Loot/Interactable Tags & Minimap
    if (overlayCtx) {
      this.renderOverlay2D(overlayCtx, snap);
    }
  }

  private syncVfxPools(snap: IsometricWorldSnapshot) {
    // Projectiles (unlimited via dynamically-growing GPU InstancedMesh)
    const projCount = snap.projectiles.length;
    if (projCount > this.projCapacity) {
      let nextCap = this.projCapacity;
      while (nextCap < projCount) nextCap *= 2;
      this.vfxGroup.remove(this.projInstanced);
      this.projInstanced.dispose();
      this.projCapacity = nextCap;
      this.projInstanced = new THREE.InstancedMesh(this.projGeo, this.projMat, this.projCapacity);
      this.projInstanced.frustumCulled = false;
      this.vfxGroup.add(this.projInstanced);
    }
    this.projInstanced.count = projCount;
    for (let i = 0; i < projCount; i++) {
      const p = snap.projectiles[i];
      _dummy.position.set(to3DX(p.x), 1.1, to3DZ(p.y));
      const ang = Math.atan2(p.vy, p.vx);
      _dummy.rotation.set(0, Math.PI / 2 - ang, p.shape === 'dagger' ? p.spinAngle : 0);
      const s = p.shape === 'orb' || p.shape === 'enemy_bolt' ? 1.25 : p.shape === 'spear' ? 1.4 : 1.0;
      _dummy.scale.set(s, s, p.shape === 'orb' || p.shape === 'enemy_bolt' ? 0.55 : s * 1.25);
      _dummy.updateMatrix();
      this.projInstanced.setMatrixAt(i, _dummy.matrix);
      _color.set(p.color);
      this.projInstanced.setColorAt(i, _color);
    }
    if (projCount > 0) {
      this.projInstanced.instanceMatrix.needsUpdate = true;
      if (this.projInstanced.instanceColor) this.projInstanced.instanceColor.needsUpdate = true;
    }

    // Slash Arcs
    for (let i = 0; i < this.slashMeshes.length; i++) {
      const mesh = this.slashMeshes[i];
      const sl = snap.slashArcs[i];
      if (!sl) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      const t = sl.life / sl.maxLife;
      const r = sl.radius * SCALE * (0.72 + t * 0.35);
      mesh.position.set(to3DX(sl.x), 0.95, to3DZ(sl.y));
      mesh.rotation.set(-Math.PI / 2, 0, -sl.angle + (t - 0.5) * 0.65);
      mesh.scale.set(r, r, 1);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.set(sl.color);
      mat.opacity = Math.max(0, (1 - t) * 0.88);
    }

    // Shockwaves + Solar Pillars
    let pillarIdx = 0;
    for (let i = 0; i < this.waveMeshes.length; i++) {
      const mesh = this.waveMeshes[i];
      const sw = snap.shockwaves[i];
      if (!sw) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      const t = sw.life / sw.maxLife;
      const r = Math.max(0.2, sw.maxRadius * SCALE * t);
      mesh.position.set(to3DX(sw.x), 0.14, to3DZ(sw.y));
      mesh.scale.set(r, r, 1);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.set(sw.color);
      mat.opacity = Math.max(0, (1 - t) * 0.9);

      if (sw.pillar && pillarIdx < this.pillarMeshes.length) {
        const pm = this.pillarMeshes[pillarIdx++];
        pm.visible = true;
        const pr = sw.maxRadius * SCALE * (0.55 + (1 - t) * 0.4);
        pm.position.set(to3DX(sw.x), 8, to3DZ(sw.y));
        pm.scale.set(pr, 1, pr);
        const pmat = pm.material as THREE.MeshBasicMaterial;
        pmat.color.set(sw.color);
        pmat.opacity = Math.max(0, (1 - t) * 0.72);
      }
    }
    for (let j = pillarIdx; j < this.pillarMeshes.length; j++) {
      this.pillarMeshes[j].visible = false;
    }

    // Boss Telegraphs
    for (let i = 0; i < this.telegraphMeshes.length; i++) {
      const pair = this.telegraphMeshes[i];
      const tg = snap.telegraphs[i];
      if (!tg || tg.elapsed < 0) {
        pair.outer.visible = false;
        pair.inner.visible = false;
        continue;
      }
      const p = Math.max(0, Math.min(1, tg.elapsed / tg.duration));
      const r = tg.radius * SCALE;
      pair.outer.visible = true;
      pair.inner.visible = true;
      pair.outer.position.set(to3DX(tg.x), 0.06, to3DZ(tg.y));
      pair.outer.scale.set(r, r, 1);
      (pair.outer.material as THREE.MeshBasicMaterial).color.set(tg.color || '#EF4444');
      pair.inner.position.set(to3DX(tg.x), 0.05, to3DZ(tg.y));
      pair.inner.scale.set(Math.max(0.1, r * p), Math.max(0.1, r * p), 1);
      (pair.inner.material as THREE.MeshBasicMaterial).color.set(tg.color || '#DC2626');
    }

    // Chain Lightning Lines
    for (let i = 0; i < this.chainLines.length; i++) {
      const line = this.chainLines[i];
      const arc = snap.chainArcs[i];
      if (!arc || arc.points.length < 2) {
        line.visible = false;
        continue;
      }
      line.visible = true;
      const attr = line.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const count = Math.min(5, arc.points.length);
      for (let k = 0; k < 5; k++) {
        const pt = arc.points[Math.min(count - 1, k)];
        arr[k * 3] = to3DX(pt.x);
        arr[k * 3 + 1] = 1.25 + (k > 0 && k < count - 1 ? (Math.random() - 0.5) * 0.5 : 0);
        arr[k * 3 + 2] = to3DZ(pt.y);
      }
      attr.needsUpdate = true;
      const lmat = line.material as THREE.LineBasicMaterial;
      lmat.color.set(arc.color);
      lmat.opacity = Math.max(0, 1 - arc.life / arc.maxLife);
    }

    // Dash Ghosts
    for (let i = 0; i < this.ghostMeshes.length; i++) {
      const mesh = this.ghostMeshes[i];
      const dg = snap.dashGhosts[i];
      if (!dg) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.position.set(to3DX(dg.x), 0.85, to3DZ(dg.y));
      const gmat = mesh.material as THREE.MeshBasicMaterial;
      gmat.color.set(dg.color);
      gmat.opacity = Math.max(0, (1 - dg.life / dg.maxLife) * 0.55);
    }

    // Vertical 3D Loot Light Beams
    for (let i = 0; i < this.lootBeamMeshes.length; i++) {
      const mesh = this.lootBeamMeshes[i];
      const lb = snap.lootBeams[i];
      if (!lb) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.position.set(to3DX(lb.x), 0.04, to3DZ(lb.y));
      const beamScale = lb.tier === 'unique' ? 1.55 : lb.tier === 'exalted' ? 1.3 : 0.85;
      mesh.scale.set(beamScale, beamScale, beamScale);
      const bmat = mesh.material as THREE.MeshBasicMaterial;
      bmat.color.set(lb.color);
      bmat.opacity = Math.min(0.6, (1 - lb.life / lb.maxLife) * 1.4);
    }

    // Instanced Sparks / Embers
    const count = Math.min(this.maxParticles, snap.particles.length);
    this.particleInstanced.count = count;
    for (let i = 0; i < count; i++) {
      const pt = snap.particles[i];
      const t = pt.life / pt.maxLife;
      const sc = Math.max(0.05, (1 - t) * (pt.size / 2.6));
      _dummy.position.set(to3DX(pt.x), 0.9 + t * 1.1, to3DZ(pt.y));
      _dummy.scale.setScalar(sc);
      _dummy.rotation.set(t * 4, t * 3, 0);
      _dummy.updateMatrix();
      this.particleInstanced.setMatrixAt(i, _dummy.matrix);
      _color.set(pt.color);
      this.particleInstanced.setColorAt(i, _color);
    }
    this.particleInstanced.instanceMatrix.needsUpdate = true;
    if (this.particleInstanced.instanceColor) this.particleInstanced.instanceColor.needsUpdate = true;
  }

  private projectToScreen(x3d: number, y3d: number, z3d: number): { x: number; y: number; visible: boolean } {
    _projVec.set(x3d, y3d, z3d);
    _projVec.project(this.camera);
    const visible = _projVec.z >= -1 && _projVec.z <= 1;
    return {
      x: ((_projVec.x + 1) * 0.5) * this.width,
      y: ((1 - _projVec.y) * 0.5) * this.height,
      visible,
    };
  }

  private renderOverlay2D(ctx: CanvasRenderingContext2D, snap: IsometricWorldSnapshot) {
    ctx.clearRect(0, 0, this.width, this.height);
    this.screenLabels = [];

    // 1. Monster Overhead HP Bars (for damaged / magic / rare / boss)
    for (const m of snap.monsters) {
      if (m.rarity === 'normal' && m.hp >= m.maxHp) continue;
      const yOffset = m.rarity === 'boss' ? 4.1 : m.rarity === 'rare' ? 2.6 : 2.15;
      const sp = this.projectToScreen(to3DX(m.x), yOffset, to3DZ(m.y));
      if (!sp.visible || sp.x < -60 || sp.x > this.width + 60 || sp.y < -40 || sp.y > this.height + 40) continue;

      const bw = m.rarity === 'boss' ? 92 : m.rarity === 'rare' ? 54 : 38;
      const bh = m.rarity === 'boss' ? 6 : 4;
      const ratio = Math.max(0, Math.min(1, m.hp / Math.max(1, m.maxHp)));
      ctx.fillStyle = 'rgba(10, 8, 14, 0.85)';
      ctx.fillRect(sp.x - bw / 2 - 1, sp.y - 1, bw + 2, bh + 2);
      ctx.fillStyle = m.rarity === 'boss' ? '#DC2626' : m.rarity === 'rare' ? '#F59E0B' : m.rarity === 'magic' ? '#60A5FA' : '#EF4444';
      ctx.fillRect(sp.x - bw / 2, sp.y, bw * ratio, bh);
    }

    // 1b. Remote Co-op Ally Floating Nameplates & Life/Ward Bars
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (const ally of snap.remoteAllies) {
      if (!ally.alive) continue;
      const sp = this.projectToScreen(to3DX(ally.x), 2.75, to3DZ(ally.y));
      if (!sp.visible || sp.x < -80 || sp.x > this.width + 80 || sp.y < -40 || sp.y > this.height + 40) continue;
      const tag = `${ally.isHost ? '★ ' : ''}${ally.name} · Lv ${ally.level}`;
      const tw = ctx.measureText(tag).width + 14;
      ctx.fillStyle = 'rgba(10, 12, 20, 0.86)';
      ctx.fillRect(sp.x - tw / 2, sp.y - 18, tw, 17);
      ctx.strokeStyle = ally.color || '#38BDF8';
      ctx.lineWidth = 1;
      ctx.strokeRect(sp.x - tw / 2, sp.y - 18, tw, 17);
      ctx.fillStyle = '#F5E6C8';
      ctx.fillText(tag, sp.x, sp.y - 6);

      const bw = 54;
      const hpRatio = Math.max(0, Math.min(1, ally.hp / Math.max(1, ally.maxHp)));
      const wardRatio = ally.maxWard > 0 ? Math.max(0, Math.min(1, ally.ward / ally.maxWard)) : 0;
      ctx.fillStyle = 'rgba(10, 8, 14, 0.9)';
      ctx.fillRect(sp.x - bw / 2 - 1, sp.y + 1, bw + 2, 6);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(sp.x - bw / 2, sp.y + 2, bw * hpRatio, 4);
      if (wardRatio > 0) {
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(sp.x - bw / 2, sp.y + 2, bw * wardRatio, 1.5);
      }
    }

    // 2. Clickable 3D-Projected Interactable Labels (Chests & Shrines)
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (const inter of snap.interactables) {
      if (inter.used) continue;
      const sp = this.projectToScreen(to3DX(inter.x), 2.35, to3DZ(inter.y));
      if (!sp.visible || sp.x < 40 || sp.x > this.width - 40 || sp.y < 40 || sp.y > this.height - 90) continue;

      const tw = ctx.measureText(inter.label).width + 18;
      const th = 20;
      const rx = sp.x - tw / 2;
      const ry = sp.y - th / 2;

      const borderCol =
        inter.kind === 'chest' || inter.kind === 'town_stash'
          ? '#D4A853'
          : inter.kind === 'shrine_frenzy' || inter.kind === 'town_forge'
          ? '#F97316'
          : inter.kind === 'shrine_greed' || inter.kind === 'town_vendor_gear'
          ? '#FBBF24'
          : inter.kind === 'town_waypoint' || inter.kind === 'town_noticeboard'
          ? '#38BDF8'
          : inter.kind === 'town_vendor_gems' || inter.kind === 'town_map_device'
          ? '#C084FC'
          : '#34D399';

      ctx.fillStyle = inter.reusable ? 'rgba(13, 11, 20, 0.94)' : 'rgba(13, 11, 18, 0.9)';
      ctx.fillRect(rx, ry, tw, th);
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = inter.reusable ? 1.5 : 1.25;
      ctx.strokeRect(rx, ry, tw, th);
      ctx.fillStyle = borderCol;
      ctx.fillText(inter.label, sp.x, sp.y + 4);

      this.screenLabels.push({ kind: 'interactable', id: inter.id, x: rx, y: ry, w: tw, h: th });
    }

    // 3. Clickable Open Boss Portal Label
    if (snap.portalOpen) {
      const sp = this.projectToScreen(to3DX(snap.portalX), 3.4, to3DZ(snap.portalY));
      if (sp.visible) {
        const label = snap.portalLabel || 'ENTER PORTAL';
        const tw = ctx.measureText(label).width + 20;
        const th = 22;
        const rx = sp.x - tw / 2;
        const ry = sp.y - th / 2;
        ctx.fillStyle = 'rgba(12, 16, 28, 0.92)';
        ctx.fillRect(rx, ry, tw, th);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(rx, ry, tw, th);
        ctx.fillStyle = '#E0F2FE';
        ctx.fillText(label, sp.x, sp.y + 4);
        this.screenLabels.push({ kind: 'portal', id: 0, x: rx, y: ry, w: tw, h: th });
      }
    }

    // 4. Clickable PoE Ground Loot Nameplates
    for (const lb of snap.lootBeams) {
      const sp = this.projectToScreen(to3DX(lb.x), 1.65, to3DZ(lb.y));
      if (!sp.visible || sp.x < 30 || sp.x > this.width - 30 || sp.y < 30 || sp.y > this.height - 90) continue;

      const alpha = Math.min(1, (1 - lb.life / lb.maxLife) * 2.4);
      const tw = ctx.measureText(lb.label).width + 16;
      const th = 20;
      const rx = sp.x - tw / 2;
      const ry = sp.y - th / 2;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = lb.tier === 'unique' ? 'rgba(34, 18, 8, 0.94)' : 'rgba(12, 10, 16, 0.9)';
      ctx.fillRect(rx, ry, tw, th);
      ctx.strokeStyle = lb.color;
      ctx.lineWidth = lb.tier === 'unique' || lb.tier === 'exalted' ? 1.6 : 1.1;
      ctx.strokeRect(rx, ry, tw, th);
      ctx.fillStyle = lb.color;
      ctx.fillText(lb.label, sp.x, sp.y + 4);
      ctx.restore();

      this.screenLabels.push({ kind: 'loot', id: lb.id, x: rx, y: ry, w: tw, h: th });
    }

    // 5. Floating Damage Numbers
    for (const dn of snap.dmgNumbers) {
      const t = dn.life / dn.maxLife;
      const sp = this.projectToScreen(to3DX(dn.x), 2.1 + t * 1.4, to3DZ(dn.y));
      if (!sp.visible) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.font = dn.isCrit ? '700 15px "JetBrains Mono", monospace' : '600 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.fillText(dn.text, sp.x + 1, sp.y + 1);
      ctx.fillStyle = dn.color;
      ctx.fillText(dn.text, sp.x, sp.y);
      ctx.restore();
    }

    // 6. Top-Right Isometric Dungeon Minimap
    this.drawMinimap(ctx, snap);
  }

  private drawMinimap(ctx: CanvasRenderingContext2D, snap: IsometricWorldSnapshot) {
    const mapW = 164;
    const mapH = 122;
    const mx = this.width - mapW - 16;
    const my = 16;
    const sx = mapW / WORLD_W;
    const sy = mapH / WORLD_H;

    ctx.save();
    ctx.fillStyle = 'rgba(12, 10, 18, 0.84)';
    ctx.fillRect(mx, my, mapW, mapH);
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx, my, mapW, mapH);

    // Pillars
    ctx.fillStyle = 'rgba(130, 120, 155, 0.45)';
    for (const p of snap.pillars) {
      ctx.fillRect(mx + p.x * sx - 1.5, my + p.y * sy - 1.5, 3, 3);
    }

    // Unused Chests / Shrines / Town Stations
    for (const inter of snap.interactables) {
      if (inter.used) continue;
      ctx.fillStyle =
        inter.kind === 'chest' || inter.kind === 'town_stash'
          ? '#D4A853'
          : inter.kind === 'town_waypoint' || inter.kind === 'town_noticeboard'
          ? '#38BDF8'
          : inter.kind === 'town_map_device' || inter.kind === 'town_vendor_gems'
          ? '#C084FC'
          : inter.kind === 'town_vendor_gear'
          ? '#FBBF24'
          : inter.kind === 'town_forge'
          ? '#F97316'
          : '#34D399';
      ctx.fillRect(mx + inter.x * sx - 2.5, my + inter.y * sy - 2.5, 5, 5);
    }

    // Monsters
    for (const m of snap.monsters) {
      ctx.fillStyle =
        m.rarity === 'boss' ? '#EF4444' : m.rarity === 'rare' ? '#F59E0B' : m.rarity === 'magic' ? '#60A5FA' : '#C84B4B';
      const r = m.rarity === 'boss' ? 4 : m.rarity === 'rare' ? 2.6 : 1.7;
      ctx.beginPath();
      ctx.arc(mx + m.x * sx, my + m.y * sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Portal
    if (snap.portalOpen) {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(mx + snap.portalX * sx, my + snap.portalY * sy, 4.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Remote Co-op Allies on Minimap
    for (const ally of snap.remoteAllies) {
      if (!ally.alive) continue;
      ctx.fillStyle = ally.color || '#38BDF8';
      ctx.beginPath();
      ctx.arc(mx + ally.x * sx, my + ally.y * sy, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Player Exile diamond marker
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.arc(mx + snap.px * sx, my + snap.py * sy, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  dispose() {
    this.projInstanced?.dispose();
    this.projGeo?.dispose();
    this.projMat?.dispose();
    this.shadowTex.dispose();
    this.shadowMat.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  Decoration,
  GroundTheme,
  LightAnimationMode,
  LightColorTheme,
  LightingPreset,
  LightPatternDesign,
  PlacementSurface,
  SkyTheme,
  SnowfallIntensity,
  TreeBaseStyle,
  TreeVariant,
  Vector3Tuple,
} from '../../types/christmas';
import { isDecorationOnGround } from '../../services/decorationService';
import {
  adaptPositionToTreeEnvelope,
  getTreeVariantShapeMultiplier,
} from '../../utils/treeGeometryMath';
import { buildOrnamentGroup } from './ornamentBuilder';
import { createSnowSystem } from './snowSystem';
import { buildChristmasTree } from './treeBuilder';
import { buildSkyAtmosphere } from './skyAtmosphere';
import { buildWinterVillage } from './winterVillage';
import { buildMountainMist } from './mountainMist';
import { computeMountainFogParams } from '../../utils/atmosphereMath';

export type CameraPreset = 'default' | 'closeup' | 'top_star' | 'base_gifts' | 'train_follow';

export interface ScreenPosition {
  x: number;
  y: number;
}

export interface ChristmasSceneProps {
  treeVariant: TreeVariant;
  treeBaseStyle?: TreeBaseStyle;
  groundTheme?: GroundTheme;
  lightingPreset: LightingPreset;
  skyTheme?: SkyTheme;
  lightColorTheme?: LightColorTheme;
  lightAnimation?: LightAnimationMode;
  lightPattern?: LightPatternDesign;
  christmasEveLit: boolean;
  snowfall: SnowfallIntensity;
  autoRotate: boolean;
  touchSensitivity: number;
  bloomStrength?: number;
  mountainMist?: number;
  arModeActive?: boolean;
  decorations: Decoration[];
  selectedDecorationId: string | null;
  placementModeActive: boolean;
  placementSurface?: PlacementSurface;
  cameraPreset: CameraPreset;
  cameraPresetTrigger: number;
  demoAnimationKey: number;
  lightCeremonyKey: number;
  onSelectDecoration: (id: string | null) => void;
  onSelectedScreenPos?: (pos: ScreenPosition | null) => void;
  onPlaceAtSurfacePoint: (point: Vector3Tuple, rotation: Vector3Tuple) => void;
  onSceneReady: (captureFn: () => string | null) => void;
  onXrControllerReady?: (
    startXr: (
      overlayEl: HTMLElement | null,
      onSessionEnd?: () => void,
    ) => Promise<{
      ok: boolean;
      end?: () => Promise<void>;
      error?: string;
    }>,
  ) => void;
}

const LIGHTING_CONFIGS: Record<
  LightingPreset,
  {
    bgHex: number;
    fogDensity: number;
    keyColor: number;
    keyIntensity: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    rimColor: number;
    rimIntensity: number;
    exposure: number;
  }
> = {
  candlelight_evening: {
    bgHex: 0x07150e,
    fogDensity: 0.036,
    keyColor: 0xffe4b5,
    keyIntensity: 2.55,
    hemiSky: 0x456352,
    hemiGround: 0x21150c,
    hemiIntensity: 1.05,
    rimColor: 0xffd194,
    rimIntensity: 1.25,
    exposure: 1.12,
  },
  midnight_starlight: {
    bgHex: 0x040d15,
    fogDensity: 0.042,
    keyColor: 0xe3eeff,
    keyIntensity: 2.0,
    hemiSky: 0x3b5878,
    hemiGround: 0x0e141c,
    hemiIntensity: 1.0,
    rimColor: 0xc2d8ff,
    rimIntensity: 1.5,
    exposure: 1.06,
  },
  christmas_eve_glow: {
    bgHex: 0x09160e,
    fogDensity: 0.03,
    keyColor: 0xffd58a,
    keyIntensity: 2.95,
    hemiSky: 0x624f38,
    hemiGround: 0x24160a,
    hemiIntensity: 1.2,
    rimColor: 0xffdca4,
    rimIntensity: 1.45,
    exposure: 1.22,
  },
};

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#cfdad6';
  ctx.fillRect(0, 0, 512, 512);

  // Soft snowy winter clearing with warm central hearth reflection
  const grad = ctx.createRadialGradient(256, 256, 24, 256, 256, 252);
  grad.addColorStop(0, 'rgba(244, 248, 246, 0.95)');
  grad.addColorStop(0.55, 'rgba(218, 229, 224, 0.92)');
  grad.addColorStop(1, 'rgba(186, 202, 196, 1)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.25)' : 'rgba(140, 165, 155, 0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();

export const ChristmasScene: React.FC<ChristmasSceneProps> = ({
  treeVariant,
  treeBaseStyle = 'classic',
  groundTheme = 'christmas_plaza',
  lightingPreset,
  skyTheme = 'evening_pine',
  lightColorTheme = 'warm_gold',
  lightAnimation = 'twinkle',
  lightPattern = 'spiral',
  christmasEveLit,
  snowfall,
  autoRotate,
  touchSensitivity,
  bloomStrength = 0.03,
  mountainMist = 0.45,
  arModeActive = false,
  decorations,
  selectedDecorationId,
  placementModeActive,
  placementSurface,
  cameraPreset,
  cameraPresetTrigger,
  demoAnimationKey,
  lightCeremonyKey,
  onSelectDecoration,
  onSelectedScreenPos,
  onPlaceAtSurfacePoint,
  onSceneReady,
  onXrControllerReady,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({
    treeVariant,
    treeBaseStyle,
    lightingPreset,
    skyTheme,
    lightColorTheme,
    lightAnimation,
    lightPattern,
    christmasEveLit,
    snowfall,
    autoRotate,
    touchSensitivity,
    bloomStrength,
    mountainMist,
    arModeActive,
    placementModeActive,
    placementSurface,
    demoAnimationKey,
    selectedDecorationId,
    onSelectDecoration,
    onSelectedScreenPos,
    onPlaceAtSurfacePoint,
  });
  propsRef.current = {
    treeVariant,
    treeBaseStyle,
    lightingPreset,
    skyTheme,
    lightColorTheme,
    lightAnimation,
    lightPattern,
    christmasEveLit,
    snowfall,
    autoRotate,
    touchSensitivity,
    bloomStrength,
    mountainMist,
    arModeActive,
    placementModeActive,
    placementSurface,
    demoAnimationKey,
    selectedDecorationId,
    onSelectDecoration,
    onSelectedScreenPos,
    onPlaceAtSurfacePoint,
  };

  const ornamentSyncRef = useRef<
    ((decs: Decoration[], selectedId: string | null) => void) | null
  >(null);
  const cameraMoveRef = useRef<((preset: CameraPreset) => void) | null>(null);
  const variantUpdateRef = useRef<((variant: TreeVariant, baseStyle?: TreeBaseStyle) => void) | null>(null);
  const groundThemeUpdateRef = useRef<((theme: GroundTheme) => void) | null>(null);
  const lightingUpdateRef = useRef<((preset: LightingPreset) => void) | null>(null);
  const arModeUpdateRef = useRef<((active: boolean) => void) | null>(null);
  const demoDropStartRef = useRef<(() => void) | null>(null);
  const lightCeremonyStartRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.setClearColor(0x000000, 0);
    renderer.xr.enabled = !isSoftwareGl;
    renderer.xr.setReferenceSpaceType('local');
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = LIGHTING_CONFIGS[propsRef.current.lightingPreset].exposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('data-testid', 'christmas-webgl-canvas');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initLightCfg = LIGHTING_CONFIGS[propsRef.current.lightingPreset];
    scene.background = new THREE.Color(initLightCfg.bgHex);
    scene.fog = new THREE.FogExp2(initLightCfg.bgHex, initLightCfg.fogDensity);

    // Mandatory Studio Reflection Environment Map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const getDefaultCameraDistance = (w: number, h: number) => {
      const baseZ = 9.45;
      if (w < h) {
        const portraitFactor = Math.min(1.48, Math.max(1.0, (h / w) * 0.68));
        return baseZ * portraitFactor;
      }
      return baseZ;
    };

    const initialDist = getDefaultCameraDistance(width, height);
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 90);
    camera.position.set(1.25, 3.05, initialDist);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 2.9, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.4;
    controls.maxDistance = Math.max(16.5, initialDist + 4.5);
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.panSpeed = 0.85;
    controls.rotateSpeed = propsRef.current.touchSensitivity;
    controls.autoRotate = !isSoftwareGl && propsRef.current.autoRotate;
    controls.autoRotateSpeed = 0.55;
    controls.update();

    // Three-point warm/cool studio lighting rig (1 shadow caster)
    const hemiLight = new THREE.HemisphereLight(
      initLightCfg.hemiSky,
      initLightCfg.hemiGround,
      initLightCfg.hemiIntensity,
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(initLightCfg.keyColor, initLightCfg.keyIntensity);
    keyLight.position.set(4.8, 8.2, 5.4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    const d = 4.8;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(initLightCfg.rimColor, initLightCfg.rimIntensity);
    rimLight.position.set(-4.5, 5.2, -5.0);
    scene.add(rimLight);

    // Warm base fireplace bounce light + cool winter window fill
    const hearthLight = new THREE.PointLight(0xffaa52, 2.35, 11, 1.5);
    hearthLight.position.set(2.4, 1.25, 2.8);
    scene.add(hearthLight);

    const windowFillLight = new THREE.PointLight(0xd7e7ff, 1.25, 11, 1.6);
    windowFillLight.position.set(-2.9, 2.6, 2.4);
    scene.add(windowFillLight);

    // Optional hardware-GPU Bloom for warm fairy lights & Star of Bethlehem radiance
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        propsRef.current.bloomStrength,
        0.55,
        0.86,
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    // Winter floor terrace extending to fog horizon
    const floorTex = createFloorTexture();
    const floorGeo = new THREE.CircleGeometry(28, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.04,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Distant perimeter evergreen silhouettes for atmospheric depth
    const perimeterGeo = new THREE.ConeGeometry(1.5, 5.0, 7);
    const perimeterMat = new THREE.MeshStandardMaterial({
      color: 0x071710,
      roughness: 0.94,
      metalness: 0.02,
    });
    const perimeterCount = 24;
    const perimeterTrees = new THREE.InstancedMesh(perimeterGeo, perimeterMat, perimeterCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < perimeterCount; i++) {
      const angle = (i / perimeterCount) * Math.PI * 2 + 0.18;
      const dist = 19.0 + (i % 3) * 3.2;
      const scale = 0.8 + (i % 4) * 0.22;
      dummy.position.set(Math.cos(angle) * dist, 2.4 * scale, Math.sin(angle) * dist);
      dummy.scale.setScalar(scale);
      dummy.rotation.y = angle;
      dummy.updateMatrix();
      perimeterTrees.setMatrixAt(i, dummy.matrix);
    }
    perimeterTrees.instanceMatrix.needsUpdate = true;
    perimeterTrees.computeBoundingSphere();
    scene.add(perimeterTrees);

    // Radiant Gradient Sky, Winter Moon, Starfield & Distant Bokeh
    const skyAtmosphere = buildSkyAtmosphere(propsRef.current.lightingPreset);
    scene.add(skyAtmosphere.group);

    // Santa's Snow-Roofed Cottage, Sleigh Gift Cart & Lantern Posts
    const winterVillage = buildWinterVillage();
    scene.add(winterVillage.group);

    // Procedural Height-Based Drifting Snow-Mountain Mist
    const mountainMistSystem = buildMountainMist();
    scene.add(mountainMistSystem.group);

    // Anchored hero group (allows clean real-world tabletop/floor scaling during WebXR AR)
    const arAnchorGroup = new THREE.Group();
    scene.add(arAnchorGroup);

    // Main hero Christmas tree
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const tree = buildChristmasTree(propsRef.current.treeVariant, maxAniso);
    arAnchorGroup.add(tree.root);

    // Glowing Champagne Gold Selection Halo Ring
    const selectionRingGeo = new THREE.TorusGeometry(0.24, 0.013, 8, 36);
    const selectionRingMat = new THREE.MeshBasicMaterial({
      color: 0xffe2a0,
      transparent: true,
      opacity: 0.9,
    });
    const selectionRing = new THREE.Mesh(selectionRingGeo, selectionRingMat);
    selectionRing.visible = false;
    arAnchorGroup.add(selectionRing);

    // WebAR Ground Contact Shadow Receiver (grounds the 3D tree on real surfaces)
    const arShadowGeo = new THREE.CircleGeometry(4.5, 48);
    const arShadowMat = new THREE.ShadowMaterial({ opacity: 0.42 });
    const arShadowFloor = new THREE.Mesh(arShadowGeo, arShadowMat);
    arShadowFloor.rotation.x = -Math.PI / 2;
    arShadowFloor.position.y = 0.006;
    arShadowFloor.receiveShadow = true;
    arShadowFloor.visible = false;
    arAnchorGroup.add(arShadowFloor);

    // Snowfall particles
    const snow = createSnowSystem(480);
    scene.add(snow.points);

    // Ornaments container + Cascade falling transition targets
    const ornamentsGroup = new THREE.Group();
    arAnchorGroup.add(ornamentsGroup);
    let ornamentDisposers: Array<() => void> = [];
    let clickableMeshes: THREE.Object3D[] = [];
    const ornamentById = new Map<string, THREE.Group>();
    let animatedOrnaments: Array<{
      group: THREE.Group;
      targetX: number;
      targetY: number;
      targetZ: number;
      targetRotY: number;
      targetScale: number;
      isGround: boolean;
      delay: number;
    }> = [];
    let cascadeStartMs: number | null = null;
    let lightCeremonyStartMs: number | null = null;
    let jibStartMs: number | null = isSoftwareGl ? null : performance.now();
    let activeJibPosCurve: THREE.CatmullRomCurve3 | null = null;
    let activeJibLookCurve: THREE.CatmullRomCurve3 | null = null;

    const buildJibCurves = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const heroZ = getDefaultCameraDistance(w, h);
      activeJibPosCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(0, 2.2, 13.0), // Outside grand entrance arch
          new THREE.Vector3(0.9, 3.6, 8.2), // Glide through arch rising toward Star
          new THREE.Vector3(3.6, 5.2, 2.8), // High near Bethlehem Star
          new THREE.Vector3(4.8, 4.1, -3.2), // Orbit behind upper boughs
          new THREE.Vector3(-4.2, 2.8, -3.8), // Orbit left descending
          new THREE.Vector3(-4.6, 2.0, 2.8), // Sweep past snowman & front boughs
          new THREE.Vector3(-1.2, 2.3, 6.2), // Swing toward front plaza
          new THREE.Vector3(1.25, 3.05, heroZ), // Pull back to hero reveal
        ],
        false,
        'catmullrom',
        0.5,
      );
      activeJibLookCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(0, 2.6, 0),
          new THREE.Vector3(0, 4.3, 0),
          new THREE.Vector3(0, 4.8, 0),
          new THREE.Vector3(0, 3.4, 0),
          new THREE.Vector3(0, 2.5, 0),
          new THREE.Vector3(0, 2.0, 0),
          new THREE.Vector3(0, 2.4, 0),
          new THREE.Vector3(0, 2.9, 0),
        ],
        false,
        'catmullrom',
        0.5,
      );
    };
    if (!isSoftwareGl) {
      buildJibCurves();
    }

    const syncOrnaments = (decs: Decoration[], selectedId: string | null) => {
      ornamentDisposers.forEach((fn) => fn());
      ornamentDisposers = [];
      ornamentsGroup.clear();
      clickableMeshes = [];
      animatedOrnaments = [];
      ornamentById.clear();

      decs.forEach((dec, idx) => {
        const isGround = isDecorationOnGround(dec);
        const adaptedPos = adaptPositionToTreeEnvelope(
          dec.position,
          isGround,
          propsRef.current.treeBaseStyle,
          propsRef.current.treeVariant,
        );
        const adaptedDec =
          adaptedPos.x === dec.position.x &&
          adaptedPos.y === dec.position.y &&
          adaptedPos.z === dec.position.z
            ? dec
            : { ...dec, position: adaptedPos };
        const built = buildOrnamentGroup(adaptedDec, dec.id === selectedId);
        ornamentsGroup.add(built.group);
        ornamentDisposers.push(built.dispose);
        clickableMeshes.push(built.group);
        ornamentById.set(dec.id, built.group);
        animatedOrnaments.push({
          group: built.group,
          targetX: adaptedPos.x,
          targetY: adaptedPos.y,
          targetZ: adaptedPos.z,
          targetRotY: dec.rotation.y,
          targetScale: dec.scale,
          isGround,
          delay: idx * 0.042,
        });
      });

      if (cascadeStartMs !== null) {
        animatedOrnaments.forEach((item) => {
          item.group.position.y = item.targetY + 3.8;
          item.group.scale.setScalar(0.001);
        });
      }
    };
    ornamentSyncRef.current = syncOrnaments;
    syncOrnaments(decorations, selectedDecorationId);

    demoDropStartRef.current = () => {
      cascadeStartMs = performance.now();
      lightCeremonyStartMs = performance.now();
      if (!isSoftwareGl && !propsRef.current.arModeActive) {
        buildJibCurves();
        jibStartMs = performance.now();
      }
      animatedOrnaments.forEach((item) => {
        item.group.position.y = item.targetY + 3.8;
        item.group.scale.setScalar(0.001);
      });
    };
    if (propsRef.current.demoAnimationKey > 0) {
      demoDropStartRef.current();
    }

    lightCeremonyStartRef.current = () => {
      lightCeremonyStartMs = performance.now();
    };

    variantUpdateRef.current = (variant: TreeVariant, baseStyle: TreeBaseStyle = 'classic') => {
      tree.updateVariant(variant, baseStyle);
    };
    tree.updateVariant(propsRef.current.treeVariant, propsRef.current.treeBaseStyle);

    groundThemeUpdateRef.current = (theme: GroundTheme) => {
      winterVillage.updateGroundTheme(theme);
    };
    winterVillage.updateGroundTheme(groundTheme);

    lightingUpdateRef.current = (preset: LightingPreset) => {
      const cfg = LIGHTING_CONFIGS[preset];
      if (!propsRef.current.arModeActive) {
        scene.background = new THREE.Color(cfg.bgHex);
        scene.fog = new THREE.FogExp2(cfg.bgHex, cfg.fogDensity);
      }
      keyLight.color.setHex(cfg.keyColor);
      keyLight.intensity = cfg.keyIntensity;
      hemiLight.color.setHex(cfg.hemiSky);
      hemiLight.groundColor.setHex(cfg.hemiGround);
      hemiLight.intensity = cfg.hemiIntensity;
      rimLight.color.setHex(cfg.rimColor);
      rimLight.intensity = cfg.rimIntensity;
      renderer.toneMappingExposure = cfg.exposure;
    };

    const applyArMode = (active: boolean) => {
      const cfg = LIGHTING_CONFIGS[propsRef.current.lightingPreset];
      if (active) {
        scene.background = null;
        scene.fog = null;
        renderer.setClearColor(0x000000, 0);
        controls.minDistance = 1.8;
        controls.maxDistance = 19.0;
        controls.maxPolarAngle = Math.PI * 0.56;
      } else {
        scene.background = new THREE.Color(cfg.bgHex);
        scene.fog = new THREE.FogExp2(cfg.bgHex, cfg.fogDensity);
        renderer.setClearColor(cfg.bgHex, 1);
        const curDist = getDefaultCameraDistance(
          container.clientWidth || window.innerWidth,
          container.clientHeight || window.innerHeight,
        );
        controls.minDistance = 2.4;
        controls.maxDistance = Math.max(15.5, curDist + 4.5);
        controls.maxPolarAngle = Math.PI / 2 - 0.04;
      }
      floorMesh.visible = !active;
      arShadowFloor.visible = active;
      perimeterTrees.visible = !active;
      skyAtmosphere.group.visible = !active;
      winterVillage.group.visible = !active;
      mountainMistSystem.group.visible = !active && propsRef.current.mountainMist > 0.005;
      if (!active) {
        arAnchorGroup.position.set(0, 0, 0);
      }
    };
    arModeUpdateRef.current = applyArMode;
    applyArMode(propsRef.current.arModeActive);

    // Smooth camera preset transition & dual-train follow mode
    let cameraAnimating = false;
    let trainFollowActive = false;
    let trainFollowIndex = 1;
    const startCameraPreset = (preset: CameraPreset) => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (preset === 'train_follow') {
        trainFollowIndex = trainFollowActive ? (trainFollowIndex === 0 ? 1 : 0) : 0;
        trainFollowActive = true;
        jibStartMs = null;
        cameraAnimating = false;
        return;
      }
      trainFollowActive = false;
      if (preset === 'closeup') {
        _camTargetPos.set(0.4, 2.9, 4.4);
        _camTargetLook.set(0, 2.85, 0);
      } else if (preset === 'top_star') {
        _camTargetPos.set(0, 5.85, 3.6);
        _camTargetLook.set(0, 5.75, 0);
      } else if (preset === 'base_gifts') {
        _camTargetPos.set(1.9, 1.35, 4.1);
        _camTargetLook.set(0, 0.45, 0);
      } else {
        _camTargetPos.set(1.25, 3.05, getDefaultCameraDistance(w, h));
        _camTargetLook.set(0, 2.9, 0);
      }
      jibStartMs = null;
      cameraAnimating = true;
    };
    cameraMoveRef.current = startCameraPreset;

    const onControlStart = () => {
      cameraAnimating = false;
      jibStartMs = null;
      trainFollowActive = false;
    };
    controls.addEventListener('start', onControlStart);

    // Raycasting on tap/click (distinguish drag from click via pointer distance)
    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 8) return; // User dragged camera

      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointerNdc, camera);

      if (propsRef.current.placementModeActive) {
        const targetSurface = propsRef.current.placementSurface;
        const rayTargets =
          targetSurface === 'ground'
            ? [floorMesh]
            : targetSurface === 'branch'
              ? [tree.boughRaycastProxy]
              : [tree.boughRaycastProxy, floorMesh];
        const treeHits = raycaster.intersectObjects(rayTargets, false);
        if (treeHits.length > 0) {
          const hit = treeHits[0];
          const p = hit.point;
          const theta = Math.atan2(p.z, p.x);
          if (hit.object === floorMesh) {
            propsRef.current.onPlaceAtSurfacePoint(
              {
                x: Number(p.x.toFixed(3)),
                y: 0.18,
                z: Number(p.z.toFixed(3)),
              },
              {
                x: 0,
                y: Number((-theta + Math.PI / 2).toFixed(3)),
                z: 0,
              },
            );
            return;
          }
          // Convert hit point into canonical tree coordinates so switching variants stays flush
          const shapeMult = getTreeVariantShapeMultiplier(propsRef.current.treeVariant);
          const radial = Math.hypot(p.x, p.z) || 1;
          const outScale = (radial + 0.06) / radial;
          propsRef.current.onPlaceAtSurfacePoint(
            {
              x: Number(((p.x * outScale) / shapeMult.xz).toFixed(3)),
              y: Number(Math.max(0.75, Math.min(5.4, (p.y - 0.08) / shapeMult.y)).toFixed(3)),
              z: Number(((p.z * outScale) / shapeMult.xz).toFixed(3)),
            },
            {
              x: 0,
              y: Number((-theta + Math.PI / 2).toFixed(3)),
              z: 0,
            },
          );
          return;
        }
      }

      const hits = raycaster.intersectObjects(clickableMeshes, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.decorationId) {
          obj = obj.parent;
        }
        if (obj?.userData.decorationId) {
          propsRef.current.onSelectDecoration(obj.userData.decorationId as string);
          return;
        }
      }
      propsRef.current.onSelectDecoration(null);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Expose high-resolution snapshot capture (keeps bloom pass intact at 2x DPR)
    onSceneReady(() => {
      const prevRingVisible = selectionRing.visible;
      selectionRing.visible = false;
      const prevDpr = renderer.getPixelRatio();
      const targetDpr = isSoftwareGl ? prevDpr : Math.max(prevDpr, 2);
      if (targetDpr !== prevDpr) {
        renderer.setPixelRatio(targetDpr);
        composer?.setPixelRatio(targetDpr);
      }
      if (composer && !propsRef.current.arModeActive) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
      const dataUrl = renderer.domElement.toDataURL('image/png');
      if (targetDpr !== prevDpr) {
        renderer.setPixelRatio(prevDpr);
        composer?.setPixelRatio(prevDpr);
      }
      selectionRing.visible = prevRingVisible;
      return dataUrl;
    });

    // Resize handling (observes container + redraws immediately on real size change so canvas never blanks)
    let lastOrientationPortrait = width < height;
    let lastResizeW = width;
    let lastResizeH = height;
    const renderCurrentFrame = () => {
      if (composer && !propsRef.current.arModeActive) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };

    let frameId = 0;
    let disposed = false;

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w < 2 || h < 2) return;
      if (w === lastResizeW && h === lastResizeH) return;
      lastResizeW = w;
      lastResizeH = h;
      camera.aspect = w / h;
      const targetDist = getDefaultCameraDistance(w, h);
      controls.maxDistance = Math.max(16.5, targetDist + 4.5);
      const isPortrait = w < h;
      if (isPortrait !== lastOrientationPortrait && !trainFollowActive) {
        lastOrientationPortrait = isPortrait;
        const dir = camera.position.clone().sub(controls.target);
        if (dir.lengthSq() > 0.01) {
          dir.normalize().multiplyScalar(targetDist);
          camera.position.copy(controls.target).add(dir);
        }
      }
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      composer?.setSize(w, h);
      bloomPass?.setSize(w, h);
      controls.update();
      renderCurrentFrame();
    };
    window.addEventListener('resize', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => onResize()) : null;
    resizeObserver?.observe(container);

    // Animation loop (paced via afterDraw on software WebGL so frames never stack on CPU WebGL)
    const startMs = performance.now();
    let prevMs = startMs;
    const _projVec = new THREE.Vector3();
    let lastSentScreenX = -999;
    let lastSentScreenY = -999;
    let lastHadSelection = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const startedWait = performance.now();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED && performance.now() - startedWait < 2500) {
          frameId = window.setTimeout(poll, 8);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 60);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    let xrActive = false;

    const updateDynamicScene = (dt: number, elapsed: number, nowMs: number) => {
      // Animate spiral-in & scale-pop cascade demo ornaments to branch tips & skirt
      if (cascadeStartMs !== null) {
        const sinceStart = (nowMs - cascadeStartMs) / 1000;
        let allSettled = true;
        const dropDuration = 0.95;
        for (let i = 0; i < animatedOrnaments.length; i++) {
          const item = animatedOrnaments[i];
          const localT = sinceStart - item.delay;
          if (localT < 0) {
            item.group.position.set(item.targetX, item.targetY + 3.8, item.targetZ);
            item.group.rotation.y = item.targetRotY + Math.PI * 1.4;
            item.group.scale.setScalar(0.001);
            allSettled = false;
          } else if (localT < dropDuration) {
            const p = localT / dropDuration;
            const eased = 1 - Math.pow(1 - p, 3);
            const swirl = (1 - eased) * 1.35;
            const cosS = Math.cos(swirl);
            const sinS = Math.sin(swirl);
            const radialPush = 1 + (1 - eased) * 0.45;
            const sx = (item.targetX * cosS - item.targetZ * sinS) * radialPush;
            const sz = (item.targetX * sinS + item.targetZ * cosS) * radialPush;
            const bounce =
              p > 0.76 && !item.isGround
                ? Math.sin(((p - 0.76) / 0.24) * Math.PI * 2) * 0.04 * (1 - p)
                : 0;
            item.group.position.set(sx, item.targetY + (1 - eased) * 3.8 + bounce, sz);
            item.group.rotation.y = item.targetRotY + (1 - eased) * Math.PI * 1.4;
            const popScale = item.targetScale * Math.min(1.08, eased * 1.15);
            item.group.scale.setScalar(popScale);
            allSettled = false;
          } else {
            item.group.position.set(item.targetX, item.targetY, item.targetZ);
            item.group.rotation.y = item.targetRotY;
            item.group.scale.setScalar(item.targetScale);
          }
        }
        if (allSettled) {
          cascadeStartMs = null;
        }
      }

      // Compute gentle 4.8s Light-the-Tree ramp multiplier
      let lightRamp = 1;
      if (lightCeremonyStartMs !== null) {
        const rampProgress = (nowMs - lightCeremonyStartMs) / 4800;
        if (rampProgress >= 1) {
          lightCeremonyStartMs = null;
          lightRamp = 1;
        } else {
          lightRamp = 0.12 + 0.88 * (1 - Math.pow(1 - rampProgress, 2.2));
        }
      }

      if (bloomPass) {
        bloomPass.strength = propsRef.current.bloomStrength;
      }

      const bloomScale = 0.72 + propsRef.current.bloomStrength * 0.72;
      hearthLight.intensity =
        (propsRef.current.christmasEveLit ? 2.85 : 2.25) *
        lightRamp *
        (0.85 + propsRef.current.bloomStrength * 0.25);
      skyAtmosphere.update(
        propsRef.current.lightingPreset,
        elapsed,
        lightRamp,
        propsRef.current.skyTheme,
        propsRef.current.christmasEveLit,
      );
      if (!propsRef.current.arModeActive) {
        const curLightCfg = LIGHTING_CONFIGS[propsRef.current.lightingPreset];
        const fogParams = computeMountainFogParams(
          propsRef.current.mountainMist,
          curLightCfg.fogDensity,
          propsRef.current.lightingPreset,
          propsRef.current.skyTheme,
        );
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.density = fogParams.expFogDensity;
        }
        mountainMistSystem.update(
          elapsed,
          propsRef.current.mountainMist,
          propsRef.current.lightingPreset,
          propsRef.current.skyTheme,
          curLightCfg.fogDensity,
        );
      } else {
        mountainMistSystem.group.visible = false;
      }
      winterVillage.update(elapsed, propsRef.current.christmasEveLit);
      tree.updateLighting(
        propsRef.current.lightingPreset,
        propsRef.current.christmasEveLit,
        elapsed,
        lightRamp * bloomScale,
        propsRef.current.lightColorTheme,
        propsRef.current.lightAnimation,
        propsRef.current.lightPattern,
      );
      snow.update(dt, elapsed, propsRef.current.snowfall);
    };

    const tick = () => {
      if (disposed || xrActive) return;
      const nowMs = performance.now();
      const dt = Math.min(0.1, (nowMs - prevMs) / 1000);
      prevMs = nowMs;
      const elapsed = (nowMs - startMs) / 1000;

      controls.rotateSpeed = propsRef.current.touchSensitivity;
      controls.autoRotate = !isSoftwareGl && propsRef.current.autoRotate;

      if (jibStartMs !== null && activeJibPosCurve && activeJibLookCurve && !propsRef.current.arModeActive) {
        const jibElapsed = (nowMs - jibStartMs) / 7000;
        if (jibElapsed >= 1) {
          jibStartMs = null;
        } else {
          const t = 0.5 - 0.5 * Math.cos(Math.PI * jibElapsed);
          activeJibPosCurve.getPointAt(t, camera.position);
          activeJibLookCurve.getPointAt(t, controls.target);
        }
      } else if (trainFollowActive && !propsRef.current.arModeActive) {
        winterVillage.getTrainPose(_camTargetPos, _camTargetLook, trainFollowIndex);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 4.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 4.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 4.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camTargetLook.x, 5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camTargetLook.y, 5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camTargetLook.z, 5, dt);
      } else if (cameraAnimating) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camTargetLook.x, 5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camTargetLook.y, 5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camTargetLook.z, 5, dt);
        if (camera.position.distanceTo(_camTargetPos) < 0.03) {
          cameraAnimating = false;
        }
      }

      controls.update();
      // Keep panned camera target safely anchored around the evergreen sanctuary (unless tracking Express Train)
      if (!trainFollowActive) {
        controls.target.x = THREE.MathUtils.clamp(controls.target.x, -3.2, 3.2);
        controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.35, 6.45);
        controls.target.z = THREE.MathUtils.clamp(controls.target.z, -3.2, 3.2);
      }

      updateDynamicScene(dt, elapsed, nowMs);

      // Update 3D selection halo & project position for contextual ornament quick-pill
      const selId = propsRef.current.selectedDecorationId;
      const selObj = selId ? ornamentById.get(selId) : undefined;
      if (selObj) {
        selObj.getWorldPosition(_projVec);
        selectionRing.visible = true;
        selectionRing.position.copy(_projVec);
        selectionRing.lookAt(camera.position);
        selectionRing.scale.setScalar(selObj.scale.x * (1 + 0.06 * Math.sin(elapsed * 4.2)));

        _projVec.project(camera);
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        const sx = Math.max(150, Math.min(w - 150, (_projVec.x * 0.5 + 0.5) * w));
        const sy = Math.max(92, Math.min(h - 165, (-_projVec.y * 0.5 + 0.5) * h));
        if (
          !lastHadSelection ||
          Math.abs(sx - lastSentScreenX) > 2 ||
          Math.abs(sy - lastSentScreenY) > 2
        ) {
          lastSentScreenX = sx;
          lastSentScreenY = sy;
          lastHadSelection = true;
          propsRef.current.onSelectedScreenPos?.({ x: Math.round(sx), y: Math.round(sy) });
        }
      } else {
        selectionRing.visible = false;
        if (lastHadSelection) {
          lastHadSelection = false;
          propsRef.current.onSelectedScreenPos?.(null);
        }
      }

      if (composer && !propsRef.current.arModeActive) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    onXrControllerReady?.(async (overlayEl, onSessionEnd) => {
      const xrNav = navigator as Navigator & {
        xr?: {
          isSessionSupported?: (mode: string) => Promise<boolean>;
          requestSession: (mode: string, init?: Record<string, unknown>) => Promise<XRSession>;
        };
      };
      if (!xrNav.xr || isSoftwareGl) {
        return { ok: false, error: 'WebXR immersive-ar requires a supported mobile AR browser.' };
      }
      try {
        const supported = (await xrNav.xr.isSessionSupported?.('immersive-ar')) ?? false;
        if (!supported) {
          return { ok: false, error: 'Device is using live Camera WebAR overlay.' };
        }
        const init: Record<string, unknown> = {
          optionalFeatures: overlayEl ? ['local-floor', 'dom-overlay'] : ['local-floor'],
        };
        if (overlayEl) {
          init.domOverlay = { root: overlayEl };
        }
        const session = await xrNav.xr.requestSession('immersive-ar', init);
        xrActive = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        controls.enabled = false;
        applyArMode(true);
        arAnchorGroup.position.set(0, -1.15, -2.75);
        arAnchorGroup.scale.setScalar(0.36);

        let lastXrMs = performance.now();
        session.addEventListener('end', () => {
          xrActive = false;
          renderer.setAnimationLoop(null);
          arAnchorGroup.position.set(0, 0, 0);
          arAnchorGroup.scale.setScalar(1);
          controls.enabled = true;
          applyArMode(propsRef.current.arModeActive);
          onSessionEnd?.();
          prevMs = performance.now();
          tick();
        });

        await renderer.xr.setSession(session);
        renderer.setAnimationLoop((nowMs) => {
          if (disposed) return;
          const dt = Math.min(0.1, (nowMs - lastXrMs) / 1000);
          lastXrMs = nowMs;
          updateDynamicScene(dt, (nowMs - startMs) / 1000, nowMs);
          renderer.render(scene, camera);
        });

        return {
          ok: true,
          end: async () => {
            try {
              await session.end();
            } catch {
              // Session already ended
            }
          },
        };
      } catch {
        xrActive = false;
        return { ok: false, error: 'Using live Camera WebAR overlay on this device.' };
      }
    });

    tick();

    return () => {
      disposed = true;
      renderer.setAnimationLoop(null);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      perimeterTrees.dispose();
      ornamentDisposers.forEach((fn) => fn());
      tree.dispose();
      skyAtmosphere.dispose();
      winterVillage.dispose();
      selectionRingGeo.dispose();
      selectionRingMat.dispose();
      snow.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      floorTex.dispose();
      arShadowGeo.dispose();
      arShadowMat.dispose();
      perimeterGeo.dispose();
      perimeterMat.dispose();
      mountainMistSystem.dispose();
      envTarget.dispose();
      composer?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync reactive updates without tearing down WebGL context
  useEffect(() => {
    ornamentSyncRef.current?.(decorations, selectedDecorationId);
  }, [decorations, selectedDecorationId]);

  useEffect(() => {
    if (demoAnimationKey > 0) {
      demoDropStartRef.current?.();
    }
  }, [demoAnimationKey]);

  useEffect(() => {
    if (lightCeremonyKey > 0) {
      lightCeremonyStartRef.current?.();
    }
  }, [lightCeremonyKey]);

  useEffect(() => {
    variantUpdateRef.current?.(treeVariant, treeBaseStyle);
    ornamentSyncRef.current?.(decorations, selectedDecorationId);
  }, [treeVariant, treeBaseStyle]);

  useEffect(() => {
    groundThemeUpdateRef.current?.(groundTheme);
  }, [groundTheme]);

  useEffect(() => {
    lightingUpdateRef.current?.(lightingPreset);
  }, [lightingPreset]);

  useEffect(() => {
    if (cameraPresetTrigger > 0) {
      cameraMoveRef.current?.(cameraPreset);
    }
  }, [cameraPreset, cameraPresetTrigger]);

  useEffect(() => {
    arModeUpdateRef.current?.(arModeActive);
  }, [arModeActive]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 z-[1] w-full h-full overflow-hidden select-none touch-none"
      style={{ cursor: placementModeActive ? 'crosshair' : 'grab' }}
      aria-label="Interactive 3D Christmas tree canvas"
    />
  );
};

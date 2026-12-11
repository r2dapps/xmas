import * as THREE from 'three';
import { GroundTheme } from '../../types/christmas';

export interface WinterVillageHandles {
  group: THREE.Group;
  update: (elapsed: number, christmasEveLit: boolean) => void;
  updateGroundTheme: (theme: GroundTheme) => void;
  getTrainPose: (outCamPos: THREE.Vector3, outLookAt: THREE.Vector3, trainIndex?: number) => void;
  dispose: () => void;
}

/**
 * Builds stylized multi-part procedural holiday props around the outer snowy perimeter:
 * 1) Santa's Snow-Roofed Timber Cottage with glowing amber windows & chimney wreath
 * 2) Santa's Crimson & Brass Sleigh / Gift Cart loaded with festive parcels
 * 3) Warm Woodland Lantern Posts framing the sanctuary clearing
 */
export function buildWinterVillage(): WinterVillageHandles {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared materials across perimeter props (distinct roughness/metalness per surface)
  const timberMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c3924,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );
  const snowCapMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xefe9de,
      roughness: 0.78,
      metalness: 0.02,
    }),
  );
  const crimsonTrimMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xa61c24,
      roughness: 0.34,
      metalness: 0.14,
      clearcoat: 0.55,
    }),
  );
  const goldBrassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4b475,
      roughness: 0.24,
      metalness: 0.86,
    }),
  );
  const warmWindowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffe4a8,
      emissive: 0xffa938,
      emissiveIntensity: 2.1,
      roughness: 0.25,
      metalness: 0.05,
    }),
  );
  const stoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b453f,
      roughness: 0.94,
      metalness: 0.02,
    }),
  );
  const darkIronMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e2521,
      roughness: 0.45,
      metalness: 0.72,
    }),
  );

  // =========================================================================
  // 1. SANTA'S COZY TIMBER COTTAGE (Left rear snowy clearing)
  // =========================================================================
  const cottage = new THREE.Group();
  cottage.position.set(-6.4, 0, -5.2);
  cottage.rotation.y = 0.62;

  // Stone base plinth
  const baseGeo = track(new THREE.BoxGeometry(2.7, 0.32, 2.25));
  const baseMesh = new THREE.Mesh(baseGeo, stoneMat);
  baseMesh.position.y = 0.16;
  baseMesh.receiveShadow = true;
  cottage.add(baseMesh);

  // Warm timber walls
  const cabinBodyGeo = track(new THREE.BoxGeometry(2.45, 1.48, 2.0));
  const cabinBody = new THREE.Mesh(cabinBodyGeo, timberMat);
  cabinBody.position.y = 1.06;
  cabinBody.castShadow = true;
  cabinBody.receiveShadow = true;
  cottage.add(cabinBody);

  // Steep pitched roof + thick snow blanket cap
  const roofGeo = track(new THREE.ConeGeometry(2.05, 1.35, 4));
  const roofMesh = new THREE.Mesh(roofGeo, crimsonTrimMat);
  roofMesh.position.y = 2.42;
  roofMesh.rotation.y = Math.PI / 4;
  roofMesh.scale.set(1.06, 1.0, 0.92);
  roofMesh.castShadow = true;
  cottage.add(roofMesh);

  const roofSnowGeo = track(new THREE.ConeGeometry(2.1, 1.25, 4));
  const roofSnow = new THREE.Mesh(roofSnowGeo, snowCapMat);
  roofSnow.position.y = 2.52;
  roofSnow.rotation.y = Math.PI / 4;
  roofSnow.scale.set(1.03, 0.96, 0.9);
  cottage.add(roofSnow);

  // Brick chimney + gentle snow rim
  const chimneyGeo = track(new THREE.BoxGeometry(0.36, 1.15, 0.36));
  const chimney = new THREE.Mesh(chimneyGeo, stoneMat);
  chimney.position.set(0.66, 2.65, -0.34);
  cottage.add(chimney);

  const chimneySnowGeo = track(new THREE.BoxGeometry(0.42, 0.08, 0.42));
  const chimneySnow = new THREE.Mesh(chimneySnowGeo, snowCapMat);
  chimneySnow.position.set(0.66, 3.24, -0.34);
  cottage.add(chimneySnow);

  // Rising chimney hearth puffs
  const smokePuffs: THREE.Mesh[] = [];
  const puffGeo = track(new THREE.SphereGeometry(0.14, 10, 10));
  const puffMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6e0d4,
      transparent: true,
      opacity: 0.48,
      roughness: 1,
    }),
  );
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(puffGeo, puffMat);
    puff.position.set(0.66, 3.45 + i * 0.28, -0.34);
    puff.scale.setScalar(0.75 + i * 0.22);
    cottage.add(puff);
    smokePuffs.push(puff);
  }

  // Front oak door + crimson holiday wreath
  const doorGeo = track(new THREE.BoxGeometry(0.52, 0.96, 0.08));
  const door = new THREE.Mesh(doorGeo, darkIronMat);
  door.position.set(-0.38, 0.78, 1.01);
  cottage.add(door);

  const wreathGeo = track(new THREE.TorusGeometry(0.14, 0.045, 8, 16));
  const wreathMat = track(
    new THREE.MeshStandardMaterial({ color: 0x164a2a, roughness: 0.72 }),
  );
  const wreath = new THREE.Mesh(wreathGeo, wreathMat);
  wreath.position.set(-0.38, 0.96, 1.06);
  cottage.add(wreath);

  const bowDotGeo = track(new THREE.SphereGeometry(0.045, 8, 8));
  const wreathBow = new THREE.Mesh(bowDotGeo, crimsonTrimMat);
  wreathBow.position.set(-0.38, 0.83, 1.08);
  cottage.add(wreathBow);

  // Glowing front & side windows with timber cross frames
  const frontWinGeo = track(new THREE.BoxGeometry(0.56, 0.5, 0.07));
  const frontWin = new THREE.Mesh(frontWinGeo, warmWindowMat);
  frontWin.position.set(0.52, 1.05, 1.01);
  cottage.add(frontWin);

  const sideWinGeo = track(new THREE.BoxGeometry(0.07, 0.52, 0.68));
  const sideWin = new THREE.Mesh(sideWinGeo, warmWindowMat);
  sideWin.position.set(1.23, 1.05, 0.08);
  cottage.add(sideWin);

  // Porch gold lantern
  const porchLanternGeo = track(new THREE.CylinderGeometry(0.07, 0.06, 0.16, 8));
  const porchLantern = new THREE.Mesh(porchLanternGeo, warmWindowMat);
  porchLantern.position.set(-0.02, 1.24, 1.08);
  cottage.add(porchLantern);

  group.add(cottage);

  // =========================================================================
  // 2. SANTA'S SLEIGH & GIFT CART (Right rear/side clearing)
  // =========================================================================
  const sleighGroup = new THREE.Group();
  sleighGroup.position.set(5.45, 0, -4.1);
  sleighGroup.rotation.y = -0.68;

  // Curved brass sleigh runners (left & right)
  const runnerPts = [
    new THREE.Vector3(0, 0.05, -1.05),
    new THREE.Vector3(0, 0.04, 0.72),
    new THREE.Vector3(0, 0.24, 1.15),
    new THREE.Vector3(0, 0.56, 1.28),
  ];
  const runnerCurve = new THREE.CatmullRomCurve3(runnerPts);
  const runnerGeo = track(new THREE.TubeGeometry(runnerCurve, 24, 0.036, 8, false));

  const runnerLeft = new THREE.Mesh(runnerGeo, goldBrassMat);
  runnerLeft.position.x = -0.58;
  sleighGroup.add(runnerLeft);

  const runnerRight = new THREE.Mesh(runnerGeo, goldBrassMat);
  runnerRight.position.x = 0.58;
  sleighGroup.add(runnerRight);

  // Struts holding sleigh bed above snow runners
  const strutGeo = track(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 8));
  [-0.55, 0.55].forEach((sx) => {
    [-0.55, 0.45].forEach((sz) => {
      const strut = new THREE.Mesh(strutGeo, goldBrassMat);
      strut.position.set(sx, 0.21, sz);
      sleighGroup.add(strut);
    });
  });

  // Crimson sleigh carriage tub + side rails
  const bedGeo = track(new THREE.BoxGeometry(1.24, 0.42, 1.72));
  const sleighBed = new THREE.Mesh(bedGeo, crimsonTrimMat);
  sleighBed.position.set(0, 0.52, -0.05);
  sleighBed.castShadow = true;
  sleighGroup.add(sleighBed);

  const backRestGeo = track(new THREE.BoxGeometry(1.24, 0.62, 0.14));
  const backRest = new THREE.Mesh(backRestGeo, crimsonTrimMat);
  backRest.position.set(0, 0.92, -0.84);
  backRest.rotation.x = -0.18;
  sleighGroup.add(backRest);

  const railGeo = track(new THREE.BoxGeometry(1.3, 0.06, 1.78));
  const railTrim = new THREE.Mesh(railGeo, goldBrassMat);
  railTrim.position.set(0, 0.74, -0.05);
  sleighGroup.add(railTrim);

  // Piled gift parcels inside Santa's sleigh cart
  const giftSpecs = [
    { x: -0.26, y: 0.92, z: -0.35, w: 0.42, h: 0.36, d: 0.42, mat: goldBrassMat, rotY: 0.15 },
    { x: 0.24, y: 0.9, z: -0.22, w: 0.38, h: 0.32, d: 0.38, mat: snowCapMat, rotY: -0.22 },
    { x: 0.0, y: 0.88, z: 0.3, w: 0.48, h: 0.3, d: 0.42, mat: wreathMat, rotY: 0.08 },
    { x: -0.02, y: 1.24, z: -0.3, w: 0.32, h: 0.28, d: 0.32, mat: crimsonTrimMat, rotY: 0.4 },
  ];
  giftSpecs.forEach((g) => {
    const boxG = track(new THREE.BoxGeometry(g.w, g.h, g.d));
    const mesh = new THREE.Mesh(boxG, g.mat);
    mesh.position.set(g.x, g.y, g.z);
    mesh.rotation.y = g.rotY;
    mesh.castShadow = true;
    sleighGroup.add(mesh);

    const bandG = track(new THREE.BoxGeometry(g.w * 1.04, g.h * 1.04, g.d * 0.2));
    const band = new THREE.Mesh(bandG, g.mat === goldBrassMat ? crimsonTrimMat : goldBrassMat);
    band.position.copy(mesh.position);
    band.rotation.y = g.rotY;
    sleighGroup.add(band);
  });

  // Front cart hitch lantern
  const frontLanternPoleGeo = track(new THREE.CylinderGeometry(0.025, 0.03, 0.56, 8));
  const frontPole = new THREE.Mesh(frontLanternPoleGeo, goldBrassMat);
  frontPole.position.set(0, 0.82, 0.86);
  sleighGroup.add(frontPole);

  const sleighLanternGeo = track(new THREE.SphereGeometry(0.09, 10, 10));
  const sleighLantern = new THREE.Mesh(sleighLanternGeo, warmWindowMat);
  sleighLantern.position.set(0, 1.12, 0.86);
  sleighGroup.add(sleighLantern);

  group.add(sleighGroup);

  // =========================================================================
  // 3. COZY WOODLAND LANTERN POSTS
  // =========================================================================
  const postPositions = [
    { x: -3.9, z: -2.2 },
    { x: 3.9, z: -1.8 },
    { x: -5.2, z: 3.1 },
    { x: 5.2, z: 2.9 },
  ];
  const postPoleGeo = track(new THREE.CylinderGeometry(0.045, 0.068, 2.25, 10));
  const lanternHeadGeo = track(new THREE.CylinderGeometry(0.15, 0.11, 0.28, 6));
  const lanternCapGeo = track(new THREE.ConeGeometry(0.22, 0.16, 6));

  postPositions.forEach((p) => {
    const post = new THREE.Group();
    post.position.set(p.x, 0, p.z);

    const pole = new THREE.Mesh(postPoleGeo, darkIronMat);
    pole.position.y = 1.12;
    pole.castShadow = true;
    post.add(pole);

    const glass = new THREE.Mesh(lanternHeadGeo, warmWindowMat);
    glass.position.y = 2.34;
    post.add(glass);

    const cap = new THREE.Mesh(lanternCapGeo, darkIronMat);
    cap.position.y = 2.54;
    post.add(cap);

    group.add(post);
  });

  // =========================================================================
  // 4. ROLLING SNOW VALLEY TERRAIN (Mobile-safe heightfield ring, r = 12..34)
  // =========================================================================
  const valleyHeight = (x: number, z: number): number => {
    const r = Math.hypot(x, z);
    const blend = THREE.MathUtils.smoothstep(r, 12.2, 18.5);
    if (blend <= 0) return -0.02;
    const ridgeA = Math.sin(x * 0.18 + 0.6) * Math.cos(z * 0.16 - 0.4);
    const ridgeB = Math.sin((x + z) * 0.11) * 0.65;
    const baseRise = (r - 12.2) * 0.11;
    return -0.02 + blend * (0.45 + baseRise + (ridgeA + ridgeB) * 0.95);
  };

  const valleyGeo = track(new THREE.RingGeometry(11.8, 34, 48, 12));
  valleyGeo.rotateX(-Math.PI / 2);
  const vPos = valleyGeo.attributes.position;
  for (let i = 0; i < vPos.count; i++) {
    const vx = vPos.getX(i);
    const vz = vPos.getZ(i);
    vPos.setY(i, valleyHeight(vx, vz));
  }
  valleyGeo.computeVertexNormals();
  const valleyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd9e1dc,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  const valleyMesh = new THREE.Mesh(valleyGeo, valleyMat);
  valleyMesh.receiveShadow = true;
  group.add(valleyMesh);

  // =========================================================================
  // 5. INSTANCED 5-TIER PINE FOREST PERIMETER (5 InstancedMesh draw calls)
  // =========================================================================
  const treeCount = 46;
  const pineTrunkGeo = track(new THREE.CylinderGeometry(0.12, 0.19, 1.1, 6));
  const pineTier1Geo = track(new THREE.ConeGeometry(1.18, 1.55, 8));
  const pineTier2Geo = track(new THREE.ConeGeometry(0.96, 1.4, 8));
  const pineTier3Geo = track(new THREE.ConeGeometry(0.74, 1.25, 8));
  const pineTier4Geo = track(new THREE.ConeGeometry(0.52, 1.15, 8));
  const pineGreenMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x163826,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );

  const trunkInst = new THREE.InstancedMesh(pineTrunkGeo, timberMat, treeCount);
  const tier1Inst = new THREE.InstancedMesh(pineTier1Geo, pineGreenMat, treeCount);
  const tier2Inst = new THREE.InstancedMesh(pineTier2Geo, pineGreenMat, treeCount);
  const tier3Inst = new THREE.InstancedMesh(pineTier3Geo, pineGreenMat, treeCount);
  const tier4Inst = new THREE.InstancedMesh(pineTier4Geo, snowCapMat, treeCount);
  const dummy = new THREE.Object3D();

  let placed = 0;
  for (let i = 0; i < treeCount * 2 && placed < treeCount; i++) {
    const angle = (i / (treeCount * 1.4)) * Math.PI * 2 + Math.sin(i * 1.7) * 0.18;
    const radius = 13.8 + ((i * 7) % 14);
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;
    // Keep front-center vista & viaduct corridor clear
    if (tz > 9 && Math.abs(tx) < 6) continue;
    if (Math.abs(tz + 17.5) < 2.4 && Math.abs(tx) < 16) continue;

    const ty = valleyHeight(tx, tz);
    const scale = 0.85 + ((i * 13) % 10) * 0.07;

    dummy.position.set(tx, ty + 0.55 * scale, tz);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(tx, ty + 1.45 * scale, tz);
    dummy.updateMatrix();
    tier1Inst.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(tx, ty + 2.22 * scale, tz);
    dummy.updateMatrix();
    tier2Inst.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(tx, ty + 2.92 * scale, tz);
    dummy.updateMatrix();
    tier3Inst.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(tx, ty + 3.55 * scale, tz);
    dummy.updateMatrix();
    tier4Inst.setMatrixAt(placed, dummy.matrix);

    placed++;
  }
  [trunkInst, tier1Inst, tier2Inst, tier3Inst, tier4Inst].forEach((inst) => {
    inst.count = placed;
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  });

  // =========================================================================
  // 6. DISTANT STONE VIADUCT BRIDGE (Spans wide into hills so train stays on deck)
  // =========================================================================
  const viaduct = new THREE.Group();
  viaduct.position.set(0, 0, -17.5);
  const deckGeo = track(new THREE.BoxGeometry(42, 0.45, 1.55));
  const deckMesh = new THREE.Mesh(deckGeo, stoneMat);
  deckMesh.position.y = 3.1;
  viaduct.add(deckMesh);

  const deckSnowGeo = track(new THREE.BoxGeometry(42, 0.12, 1.62));
  const deckSnow = new THREE.Mesh(deckSnowGeo, snowCapMat);
  deckSnow.position.y = 3.36;
  viaduct.add(deckSnow);

  const pierGeo = track(new THREE.BoxGeometry(0.85, 3.2, 1.35));
  const pierCount = 11;
  const pierInst = new THREE.InstancedMesh(pierGeo, stoneMat, pierCount);
  for (let i = 0; i < pierCount; i++) {
    dummy.position.set(-20 + i * 4, 1.45, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pierInst.setMatrixAt(i, dummy.matrix);
  }
  pierInst.instanceMatrix.needsUpdate = true;
  viaduct.add(pierInst);
  group.add(viaduct);

  // =========================================================================
  // 7. CIRCLING MINIATURE HOLIDAY EXPRESS TRAIN + DUAL RAILS & TIES + SMOKE
  // =========================================================================
  const trackRadius = 11.1;
  [trackRadius - 0.18, trackRadius + 0.18].forEach((r) => {
    const railGeo = track(new THREE.TorusGeometry(r, 0.032, 6, 80));
    railGeo.rotateX(Math.PI / 2);
    const rail = new THREE.Mesh(railGeo, darkIronMat);
    rail.position.y = 0.05;
    group.add(rail);
  });

  const tieCount = 72;
  const tieGeo = track(new THREE.BoxGeometry(0.62, 0.04, 0.14));
  const tieInst = new THREE.InstancedMesh(tieGeo, timberMat, tieCount);
  for (let i = 0; i < tieCount; i++) {
    const a = (i / tieCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * trackRadius, 0.025, Math.sin(a) * trackRadius);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    tieInst.setMatrixAt(i, dummy.matrix);
  }
  tieInst.instanceMatrix.needsUpdate = true;
  group.add(tieInst);

  // Second trail: Viaduct railway track + distant viaduct express train
  const viaductRailGeo = track(new THREE.BoxGeometry(42, 0.06, 0.06));
  [-0.22, 0.22].forEach((rz) => {
    const vr = new THREE.Mesh(viaductRailGeo, darkIronMat);
    vr.position.set(0, 3.45, -17.5 + rz);
    group.add(vr);
  });

  const trainGroup = new THREE.Group();
  const trainSmokePuffs: THREE.Mesh[] = [];
  const trainSmokeGeo = track(new THREE.SphereGeometry(0.11, 8, 8));

  const buildCoach = (isLoco: boolean, withSmoke = false) => {
    const car = new THREE.Group();
    if (isLoco) {
      const boiler = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.24, 0.95, 10)), pineGreenMat);
      boiler.rotation.x = Math.PI / 2;
      boiler.position.set(0, 0.34, 0.1);
      car.add(boiler);

      const cab = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.62, 0.48)), crimsonTrimMat);
      cab.position.set(0, 0.46, -0.48);
      car.add(cab);

      const funnel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.06, 0.34, 8)), goldBrassMat);
      funnel.position.set(0, 0.68, 0.42);
      car.add(funnel);

      const headlamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.08, 8, 8)), warmWindowMat);
      headlamp.position.set(0, 0.42, 0.6);
      car.add(headlamp);

      if (withSmoke) {
        for (let i = 0; i < 6; i++) {
          const puff = new THREE.Mesh(trainSmokeGeo, puffMat);
          puff.position.set(0, 0.92 + i * 0.22, 0.42 - i * 0.14);
          car.add(puff);
          trainSmokePuffs.push(puff);
        }
      }
    } else {
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.5, 1.1)), crimsonTrimMat);
      body.position.set(0, 0.38, 0);
      car.add(body);

      const roof = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.1, 1.14)), snowCapMat);
      roof.position.set(0, 0.66, 0);
      car.add(roof);

      const win = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.16, 0.78)), warmWindowMat);
      win.position.set(0, 0.42, 0);
      car.add(win);
    }
    return car;
  };

  const trainCars = [buildCoach(true, true), buildCoach(false), buildCoach(false)];
  trainCars.forEach((c) => trainGroup.add(c));
  group.add(trainGroup);

  const viaductTrainGroup = new THREE.Group();
  const viaductCars = [buildCoach(true), buildCoach(false), buildCoach(false)];
  viaductCars.forEach((c, idx) => {
    c.rotation.y = Math.PI / 2;
    c.position.set(-idx * 1.35, 3.48, -17.5);
    viaductTrainGroup.add(c);
  });
  group.add(viaductTrainGroup);

  // =========================================================================
  // 8. CHRISTMAS THEME-PARK PLAZA (Walkways, Entrance Arch, Candy Canes, Snowman)
  // =========================================================================
  const plazaStoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2f3b35,
      roughness: 0.86,
      metalness: 0.06,
    }),
  );
  const plazaRingGeo = track(new THREE.RingGeometry(3.25, 3.72, 48));
  plazaRingGeo.rotateX(-Math.PI / 2);
  const plazaRing = new THREE.Mesh(plazaRingGeo, plazaStoneMat);
  plazaRing.position.y = 0.015;
  plazaRing.receiveShadow = true;
  group.add(plazaRing);

  const promenadeGeo = track(new THREE.BoxGeometry(2.35, 0.03, 6.4));
  const promenade = new THREE.Mesh(promenadeGeo, plazaStoneMat);
  promenade.position.set(0, 0.015, 6.8);
  promenade.receiveShadow = true;
  group.add(promenade);

  const promenadeTrimGeo = track(new THREE.BoxGeometry(0.08, 0.04, 6.4));
  [-1.2, 1.2].forEach((px) => {
    const trim = new THREE.Mesh(promenadeTrimGeo, goldBrassMat);
    trim.position.set(px, 0.02, 6.8);
    group.add(trim);
  });

  // Grand Theme-Park Entrance Archway (z = 9.6, wide span so camera vista is unobstructed)
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, 9.6);
  const archRadius = 2.45;
  const archPillarGeo = track(new THREE.CylinderGeometry(0.15, 0.2, 3.1, 10));
  [-archRadius, archRadius].forEach((ax) => {
    const pillar = new THREE.Mesh(archPillarGeo, crimsonTrimMat);
    pillar.position.set(ax, 1.55, 0);
    pillar.castShadow = true;
    archGroup.add(pillar);

    const base = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.34, 0.56)), stoneMat);
    base.position.set(ax, 0.17, 0);
    archGroup.add(base);

    const goldRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.04, 8, 16)), goldBrassMat);
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.set(ax, 3.08, 0);
    archGroup.add(goldRing);
  });
  const archSpanGeo = track(new THREE.TorusGeometry(archRadius, 0.14, 8, 28, Math.PI));
  const archSpan = new THREE.Mesh(archSpanGeo, wreathMat);
  archSpan.position.set(0, 3.05, 0);
  archGroup.add(archSpan);

  // Crest star at top of the entrance arch
  const archCrest = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.24, 0)), goldBrassMat);
  archCrest.position.set(0, 3.05 + archRadius + 0.18, 0);
  archGroup.add(archCrest);

  const archBulbGeo = track(new THREE.SphereGeometry(0.065, 8, 8));
  for (let i = 0; i <= 8; i++) {
    const theta = (i / 8) * Math.PI;
    const bulb = new THREE.Mesh(archBulbGeo, warmWindowMat);
    bulb.position.set(Math.cos(theta) * archRadius, 3.05 + Math.sin(theta) * archRadius, 0.12);
    archGroup.add(bulb);
  }
  group.add(archGroup);

  // Candy-cane border posts along front promenade
  const canePoleGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 1.05, 8));
  const caneHookGeo = track(new THREE.TorusGeometry(0.11, 0.052, 8, 12, Math.PI));
  [-1.55, 1.55].forEach((cx) => {
    [4.4, 6.2, 8.0].forEach((cz, idx) => {
      const cane = new THREE.Group();
      cane.position.set(cx, 0, cz);
      const pole = new THREE.Mesh(canePoleGeo, idx % 2 === 0 ? crimsonTrimMat : snowCapMat);
      pole.position.y = 0.52;
      cane.add(pole);
      const hook = new THREE.Mesh(caneHookGeo, idx % 2 === 0 ? snowCapMat : crimsonTrimMat);
      hook.position.set(cx < 0 ? 0.11 : -0.11, 1.04, 0);
      cane.add(hook);
      group.add(cane);
    });
  });

  // Jolly Snowman near plaza left
  const snowman = new THREE.Group();
  snowman.position.set(-3.4, 0, 4.4);
  snowman.rotation.y = 0.45;
  const smBase = new THREE.Mesh(track(new THREE.SphereGeometry(0.44, 14, 14)), snowCapMat);
  smBase.position.y = 0.4;
  const smMid = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 14, 14)), snowCapMat);
  smMid.position.y = 0.98;
  const smHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 14, 14)), snowCapMat);
  smHead.position.y = 1.42;
  const smScarf = new THREE.Mesh(track(new THREE.TorusGeometry(0.22, 0.055, 8, 16)), crimsonTrimMat);
  smScarf.rotation.x = Math.PI / 2;
  smScarf.position.y = 1.24;
  const smHatBrim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 12)), darkIronMat);
  smHatBrim.position.y = 1.62;
  const smHatTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.17, 0.28, 12)), darkIronMat);
  smHatTop.position.y = 1.77;
  const smNose = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.04, 0.18, 8)),
    track(new THREE.MeshStandardMaterial({ color: 0xe66a24, roughness: 0.7 })),
  );
  smNose.rotation.x = Math.PI / 2;
  smNose.position.set(0, 1.42, 0.26);
  snowman.add(smBase, smMid, smHead, smScarf, smHatBrim, smHatTop, smNose);
  group.add(snowman);

  // Bethlehem / North Pole Signpost near plaza right
  const signpost = new THREE.Group();
  signpost.position.set(3.4, 0, 4.2);
  const signPostPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.065, 1.85, 8)), timberMat);
  signPostPole.position.y = 0.92;
  const plankA = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.2, 0.06)), crimsonTrimMat);
  plankA.position.set(0.15, 1.62, 0);
  plankA.rotation.y = -0.35;
  const plankB = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.2, 0.06)), goldBrassMat);
  plankB.position.set(-0.12, 1.36, 0);
  plankB.rotation.y = 0.3;
  signpost.add(signPostPole, plankA, plankB);
  group.add(signpost);

  const GROUND_PALETTES: Record<
    GroundTheme,
    { valley: number; plaza: number; plazaRough?: number; plazaMetal?: number }
  > = {
    christmas_plaza: { valley: 0xd9e1dc, plaza: 0x2f3b35 },
    snow_meadow: { valley: 0xeef4f8, plaza: 0xc8d9e2 },
    starlight_ice: { valley: 0xb7d4ec, plaza: 0x243b55 },
    candlelit_village: { valley: 0xdfd2be, plaza: 0x4b3626 },
    frozen_lake: { valley: 0xdbe9f2, plaza: 0x7fb4d4, plazaRough: 0.14, plazaMetal: 0.48 },
    pine_hills: { valley: 0xc5d6cb, plaza: 0x213529 },
    nativity_courtyard: { valley: 0xd5c9b6, plaza: 0x5d4736, plazaRough: 0.9, plazaMetal: 0.04 },
  };

  let lastTrainAngle = 0;

  return {
    group,
    updateGroundTheme: (theme: GroundTheme) => {
      const pal = GROUND_PALETTES[theme] ?? GROUND_PALETTES.christmas_plaza;
      valleyMat.color.setHex(pal.valley);
      plazaStoneMat.color.setHex(pal.plaza);
      plazaStoneMat.roughness = pal.plazaRough ?? 0.86;
      plazaStoneMat.metalness = pal.plazaMetal ?? 0.06;
    },
    getTrainPose: (outCamPos: THREE.Vector3, outLookAt: THREE.Vector3, trainIndex = 0) => {
      if (trainIndex === 1) {
        const vx = viaductTrainGroup.position.x;
        outCamPos.set(vx - 3.6, 4.95, -13.4);
        outLookAt.set(vx + 1.2, 3.85, -17.5);
        return;
      }
      const behindAngle = lastTrainAngle - 0.34;
      const aheadAngle = lastTrainAngle + 0.38;
      outCamPos.set(
        Math.cos(behindAngle) * (trackRadius + 1.85),
        1.55,
        Math.sin(behindAngle) * (trackRadius + 1.85),
      );
      outLookAt.set(
        Math.cos(aheadAngle) * trackRadius,
        0.65,
        Math.sin(aheadAngle) * trackRadius,
      );
    },
    update: (elapsed: number, christmasEveLit: boolean) => {
      const flicker = 1.9 + Math.sin(elapsed * 3.1) * 0.18 + (christmasEveLit ? 0.55 : 0);
      warmWindowMat.emissiveIntensity = flicker;

      smokePuffs.forEach((puff, idx) => {
        const phase = (elapsed * 0.24 + idx * 0.25) % 1;
        puff.position.y = 3.35 + phase * 1.15;
        puff.position.x = 0.66 + Math.sin(elapsed * 0.9 + idx) * 0.08 * phase;
        const scale = 0.65 + phase * 0.75;
        puff.scale.setScalar(scale);
      });

      trainSmokePuffs.forEach((puff, idx) => {
        const phase = (elapsed * 0.55 + idx / trainSmokePuffs.length) % 1;
        puff.position.y = 0.88 + phase * 1.15;
        puff.position.z = 0.42 - phase * 0.85;
        puff.position.x = Math.sin(elapsed * 2.2 + idx) * 0.07 * phase;
        puff.scale.setScalar(0.55 + phase * 1.15);
      });

      const baseAngle = elapsed * 0.16;
      lastTrainAngle = baseAngle;
      trainCars.forEach((car, idx) => {
        const a = baseAngle - idx * 0.135;
        car.position.set(Math.cos(a) * trackRadius, 0.05, Math.sin(a) * trackRadius);
        car.rotation.y = -a;
      });

      // Viaduct express train glides left-to-right staying fully on the 42-unit stone bridge
      const vx = ((elapsed * 1.45) % 34) - 15.5;
      viaductTrainGroup.position.x = vx;
    },
    dispose: () => {
      trunkInst.dispose();
      tier1Inst.dispose();
      tier2Inst.dispose();
      tier3Inst.dispose();
      tier4Inst.dispose();
      pierInst.dispose();
      tieInst.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}

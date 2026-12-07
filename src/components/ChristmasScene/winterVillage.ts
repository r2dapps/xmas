import * as THREE from 'three';

export interface WinterVillageHandles {
  group: THREE.Group;
  update: (elapsed: number, christmasEveLit: boolean) => void;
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
  // 3. TWO COZY WOODLAND LANTERN POSTS
  // =========================================================================
  const postPositions = [
    { x: -3.9, z: -2.2 },
    { x: 3.9, z: -1.8 },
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

  return {
    group,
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
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

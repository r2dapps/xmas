import * as THREE from 'three';
import { Decoration } from '../../types/christmas';

const COLOR_MAP: Record<NonNullable<Decoration['colorVariant']>, number> = {
  gold: 0xd8b46a,
  crimson: 0xb41f2a,
  silver: 0xdbe2e8,
  ivory: 0xf4ecdd,
  forest: 0x1b4b34,
};

function createStarShapeGeo(outerR: number, innerR: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export function buildOrnamentGroup(
  dec: Decoration,
  isSelected: boolean,
): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  group.position.set(dec.position.x, dec.position.y, dec.position.z);
  group.rotation.set(dec.rotation.x, dec.rotation.y, dec.rotation.z);
  group.scale.setScalar(dec.scale);
  group.userData.decorationId = dec.id;

  const disposables: Array<{ dispose: () => void }> = [];
  const variantHex = COLOR_MAP[dec.colorVariant ?? (dec.type === 'silver_ball' ? 'silver' : 'gold')];

  const primaryMetal = new THREE.MeshPhysicalMaterial({
    color: variantHex,
    metalness:
      dec.type === 'ribbon_bow' || dec.type === 'angel' || dec.type === 'poinsettia'
        ? 0.08
        : dec.type === 'pinecone'
          ? 0.25
          : 0.92,
    roughness:
      dec.type === 'ribbon_bow' || dec.type === 'poinsettia'
        ? 0.68
        : dec.type === 'pinecone'
          ? 0.58
          : 0.11,
    clearcoat: dec.type === 'gold_ball' || dec.type === 'silver_ball' ? 1.0 : 0.28,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.55,
    side: THREE.DoubleSide,
  });
  const champagneAccent = new THREE.MeshStandardMaterial({
    color: 0xebd090,
    metalness: 0.94,
    roughness: 0.18,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
  });
  const crimsonRibbonMat = new THREE.MeshStandardMaterial({
    color: 0xb61b26,
    metalness: 0.16,
    roughness: 0.52,
    side: THREE.DoubleSide,
  });
  const warmIvoryMat = new THREE.MeshStandardMaterial({
    color: 0xf8f2e6,
    metalness: 0.06,
    roughness: 0.56,
    side: THREE.DoubleSide,
  });
  disposables.push(primaryMetal, champagneAccent, crimsonRibbonMat, warmIvoryMat);

  const registerMesh = (mesh: THREE.Mesh, geo: THREE.BufferGeometry) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.decorationId = dec.id;
    disposables.push(geo);
    group.add(mesh);
  };

  switch (dec.type) {
    case 'gold_ball':
    case 'silver_ball': {
      // Glossy 4-part bauble: mirror glass sphere + equatorial filigree band + fluted crown + loop
      const sphereGeo = new THREE.SphereGeometry(0.135, 24, 24);
      registerMesh(new THREE.Mesh(sphereGeo, primaryMetal), sphereGeo);

      const bandGeo = new THREE.TorusGeometry(0.136, 0.0085, 8, 28);
      const band = new THREE.Mesh(bandGeo, champagneAccent);
      band.rotation.x = Math.PI / 2;
      registerMesh(band, bandGeo);

      const capGeo = new THREE.CylinderGeometry(0.028, 0.038, 0.04, 12);
      const cap = new THREE.Mesh(capGeo, champagneAccent);
      cap.position.y = 0.142;
      registerMesh(cap, capGeo);

      const loopGeo = new THREE.TorusGeometry(0.02, 0.0045, 8, 16);
      const loop = new THREE.Mesh(loopGeo, champagneAccent);
      loop.position.y = 0.172;
      registerMesh(loop, loopGeo);
      break;
    }

    case 'poinsettia': {
      // Multi-petal velvet Christmas poinsettia with golden beaded center
      const petalMat =
        dec.colorVariant === 'gold' || dec.colorVariant === 'ivory' || dec.colorVariant === 'silver'
          ? primaryMetal
          : crimsonRibbonMat;
      const outerPetalGeo = new THREE.ConeGeometry(0.056, 0.16, 4);
      outerPetalGeo.scale(1.0, 1.0, 0.26);
      outerPetalGeo.translate(0, 0.08, 0);

      for (let i = 0; i < 6; i++) {
        const p = new THREE.Mesh(outerPetalGeo, petalMat);
        const a = (i / 6) * Math.PI * 2;
        p.rotation.z = a;
        p.rotation.x = 0.24;
        p.userData.decorationId = dec.id;
        group.add(p);
      }
      disposables.push(outerPetalGeo);

      const innerPetalGeo = new THREE.ConeGeometry(0.042, 0.115, 4);
      innerPetalGeo.scale(1.0, 1.0, 0.25);
      innerPetalGeo.translate(0, 0.058, 0.016);
      for (let i = 0; i < 5; i++) {
        const p = new THREE.Mesh(innerPetalGeo, petalMat);
        const a = (i / 5) * Math.PI * 2 + 0.32;
        p.rotation.z = a;
        p.rotation.x = 0.36;
        p.userData.decorationId = dec.id;
        group.add(p);
      }
      disposables.push(innerPetalGeo);

      const stamenGeo = new THREE.SphereGeometry(0.017, 10, 10);
      for (let i = 0; i < 5; i++) {
        const s = new THREE.Mesh(stamenGeo, champagneAccent);
        const a = (i / 5) * Math.PI * 2;
        s.position.set(Math.cos(a) * 0.02, Math.sin(a) * 0.02, 0.035);
        s.userData.decorationId = dec.id;
        group.add(s);
      }
      disposables.push(stamenGeo);
      break;
    }

    case 'pinecone': {
      // Frosted & gilded layered rustic pinecone
      const barkMat = new THREE.MeshStandardMaterial({
        color: dec.colorVariant === 'crimson' ? 0x6c2420 : 0x6b4728,
        roughness: 0.65,
        metalness: 0.22,
      });
      disposables.push(barkMat);
      const scaleGeo = new THREE.ConeGeometry(0.05, 0.095, 5);
      for (let row = 0; row < 4; row++) {
        const count = row === 0 ? 5 : row === 1 ? 7 : row === 2 ? 6 : 4;
        const y = -0.075 + row * 0.048;
        const r = row === 0 ? 0.032 : row === 1 ? 0.052 : row === 2 ? 0.046 : 0.028;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + row * 0.45;
          const sc = new THREE.Mesh(scaleGeo, i % 3 === 0 ? champagneAccent : barkMat);
          sc.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
          sc.rotation.y = -a;
          sc.rotation.x = 0.72;
          sc.userData.decorationId = dec.id;
          group.add(sc);
        }
      }
      disposables.push(scaleGeo);
      const capRingGeo = new THREE.TorusGeometry(0.018, 0.004, 8, 14);
      const capRing = new THREE.Mesh(capRingGeo, champagneAccent);
      capRing.position.y = 0.125;
      registerMesh(capRing, capRingGeo);
      break;
    }

    case 'bell': {
      // Turned LatheGeometry cathedral bell + clapper + crown + ribbon bow
      const pts = [
        new THREE.Vector2(0.0, 0.12),
        new THREE.Vector2(0.045, 0.11),
        new THREE.Vector2(0.065, 0.04),
        new THREE.Vector2(0.095, -0.06),
        new THREE.Vector2(0.115, -0.09),
        new THREE.Vector2(0.098, -0.095),
      ];
      const bellGeo = new THREE.LatheGeometry(pts, 24);
      registerMesh(new THREE.Mesh(bellGeo, primaryMetal), bellGeo);

      const clapperGeo = new THREE.SphereGeometry(0.024, 12, 12);
      const clapper = new THREE.Mesh(clapperGeo, warmIvoryMat);
      clapper.position.y = -0.09;
      registerMesh(clapper, clapperGeo);

      const crownGeo = new THREE.TorusGeometry(0.02, 0.006, 8, 16);
      const crown = new THREE.Mesh(crownGeo, champagneAccent);
      crown.position.y = 0.135;
      registerMesh(crown, crownGeo);
      break;
    }

    case 'ribbon_bow': {
      // 5-part velvet ribbon bow
      const knotGeo = new THREE.SphereGeometry(0.036, 16, 16);
      registerMesh(new THREE.Mesh(knotGeo, primaryMetal), knotGeo);

      const wingGeo = new THREE.TorusGeometry(0.065, 0.02, 10, 20);
      const leftWing = new THREE.Mesh(wingGeo, primaryMetal);
      leftWing.position.set(-0.068, 0.015, 0);
      leftWing.rotation.set(0.2, 0, 0.35);
      leftWing.scale.set(1.1, 0.72, 0.5);
      registerMesh(leftWing, wingGeo);

      const rightWing = new THREE.Mesh(wingGeo, primaryMetal);
      rightWing.position.set(0.068, 0.015, 0);
      rightWing.rotation.set(0.2, 0, -0.35);
      rightWing.scale.set(1.1, 0.72, 0.5);
      group.add(rightWing);
      rightWing.userData.decorationId = dec.id;

      const tailGeo = new THREE.BoxGeometry(0.032, 0.13, 0.008);
      const leftTail = new THREE.Mesh(tailGeo, primaryMetal);
      leftTail.position.set(-0.032, -0.075, 0.005);
      leftTail.rotation.z = -0.25;
      registerMesh(leftTail, tailGeo);

      const rightTail = new THREE.Mesh(tailGeo, primaryMetal);
      rightTail.position.set(0.032, -0.075, 0.005);
      rightTail.rotation.z = 0.25;
      group.add(rightTail);
      rightTail.userData.decorationId = dec.id;
      break;
    }

    case 'star': {
      const starGeo = createStarShapeGeo(0.13, 0.056, 0.028);
      registerMesh(new THREE.Mesh(starGeo, primaryMetal), starGeo);

      const gemGeo = new THREE.OctahedronGeometry(0.035, 0);
      const gem = new THREE.Mesh(gemGeo, warmIvoryMat);
      gem.position.z = 0.022;
      registerMesh(gem, gemGeo);

      const ringGeo = new THREE.TorusGeometry(0.018, 0.004, 8, 14);
      const ring = new THREE.Mesh(ringGeo, champagneAccent);
      ring.position.y = 0.135;
      registerMesh(ring, ringGeo);
      break;
    }

    case 'fairy_lights': {
      const stemGeo = new THREE.TorusGeometry(0.1, 0.006, 6, 20, Math.PI * 1.25);
      const wireMat = new THREE.MeshStandardMaterial({
        color: 0x1a3827,
        roughness: 0.7,
        metalness: 0.2,
      });
      disposables.push(wireMat);
      const stem = new THREE.Mesh(stemGeo, wireMat);
      registerMesh(stem, stemGeo);

      const bulbGeo = new THREE.SphereGeometry(0.024, 10, 10);
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xfff5db,
        emissive: 0xffd17a,
        emissiveIntensity: 2.3,
        roughness: 0.18,
      });
      disposables.push(bulbMat, bulbGeo);

      for (let i = 0; i < 5; i++) {
        const a = (i / 4) * Math.PI * 1.25;
        const b = new THREE.Mesh(bulbGeo, bulbMat);
        b.position.set(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.014);
        b.userData.decorationId = dec.id;
        group.add(b);
      }
      break;
    }

    case 'personalized_locket': {
      const frameGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.024, 24);
      frameGeo.rotateX(Math.PI / 2);
      registerMesh(new THREE.Mesh(frameGeo, primaryMetal), frameGeo);

      const faceGeo = new THREE.CylinderGeometry(0.076, 0.076, 0.028, 24);
      faceGeo.rotateX(Math.PI / 2);
      registerMesh(new THREE.Mesh(faceGeo, warmIvoryMat), faceGeo);

      const crestGeo = new THREE.OctahedronGeometry(0.024, 0);
      const crest = new THREE.Mesh(crestGeo, champagneAccent);
      crest.position.z = 0.02;
      registerMesh(crest, crestGeo);

      const loopGeo = new THREE.TorusGeometry(0.02, 0.004, 8, 16);
      const loop = new THREE.Mesh(loopGeo, champagneAccent);
      loop.position.y = 0.11;
      registerMesh(loop, loopGeo);
      break;
    }

    case 'angel': {
      // Sculpted ivory gown + head + golden halo + wings
      const gownPts = [
        new THREE.Vector2(0.0, -0.11),
        new THREE.Vector2(0.085, -0.11),
        new THREE.Vector2(0.055, -0.02),
        new THREE.Vector2(0.032, 0.05),
        new THREE.Vector2(0.0, 0.05),
      ];
      const gownGeo = new THREE.LatheGeometry(gownPts, 20);
      registerMesh(new THREE.Mesh(gownGeo, warmIvoryMat), gownGeo);

      const headGeo = new THREE.SphereGeometry(0.034, 16, 16);
      const head = new THREE.Mesh(headGeo, warmIvoryMat);
      head.position.y = 0.088;
      registerMesh(head, headGeo);

      const haloGeo = new THREE.TorusGeometry(0.036, 0.005, 8, 20);
      const halo = new THREE.Mesh(haloGeo, champagneAccent);
      halo.position.y = 0.132;
      halo.rotation.x = Math.PI / 2.4;
      registerMesh(halo, haloGeo);

      const wingGeo = new THREE.ConeGeometry(0.045, 0.12, 6);
      const leftWing = new THREE.Mesh(wingGeo, champagneAccent);
      leftWing.position.set(-0.055, 0.03, -0.025);
      leftWing.rotation.set(0.2, 0, 0.85);
      leftWing.scale.set(0.45, 1, 0.25);
      registerMesh(leftWing, wingGeo);

      const rightWing = new THREE.Mesh(wingGeo, champagneAccent);
      rightWing.position.set(0.055, 0.03, -0.025);
      rightWing.rotation.set(0.2, 0, -0.85);
      rightWing.scale.set(0.45, 1, 0.25);
      group.add(rightWing);
      rightWing.userData.decorationId = dec.id;
      break;
    }

    case 'gift_box': {
      const isBranchGift =
        dec.placementSurface === 'branch' ||
        (dec.placementSurface === undefined && dec.position.y > 0.58);
      const boxColor =
        dec.colorVariant === 'crimson'
          ? 0x9e1b24
          : dec.colorVariant === 'forest'
            ? 0x18412c
            : dec.colorVariant === 'ivory'
              ? 0xefe7d6
              : dec.colorVariant === 'silver'
                ? 0xcbd3d9
                : 0xc5a261;
      const boxMat = new THREE.MeshStandardMaterial({
        color: boxColor,
        roughness: isBranchGift ? 0.42 : 0.7,
        metalness: isBranchGift ? 0.24 : 0.12,
      });
      disposables.push(boxMat);

      const useCrimsonRibbon =
        dec.colorVariant === 'gold' ||
        dec.colorVariant === 'ivory' ||
        dec.colorVariant === 'silver';
      const ribbonMat = useCrimsonRibbon ? crimsonRibbonMat : champagneAccent;

      // Branch-hung miniature parcel ornament vs full floor present proportions
      const branchFactor = isBranchGift ? 0.8 : 1;
      const w = (dec.giftSize === 'large' ? 0.42 : dec.giftSize === 'small' ? 0.3 : 0.36) * branchFactor;
      const h = (dec.giftSize === 'large' ? 0.32 : dec.giftSize === 'small' ? 0.24 : 0.28) * branchFactor;
      const d = (dec.giftSize === 'large' ? 0.42 : dec.giftSize === 'small' ? 0.3 : 0.36) * branchFactor;
      const ribThick = 0.055 * branchFactor;

      const boxGeo = new THREE.BoxGeometry(w, h, d);
      registerMesh(new THREE.Mesh(boxGeo, boxMat), boxGeo);

      const ribbonA = new THREE.BoxGeometry(w + 0.012 * branchFactor, h + 0.012 * branchFactor, ribThick);
      registerMesh(new THREE.Mesh(ribbonA, ribbonMat), ribbonA);

      const ribbonB = new THREE.BoxGeometry(ribThick, h + 0.012 * branchFactor, d + 0.012 * branchFactor);
      registerMesh(new THREE.Mesh(ribbonB, ribbonMat), ribbonB);

      const bowGeo = new THREE.TorusGeometry(0.055 * branchFactor, 0.015 * branchFactor, 8, 16);
      const bow1 = new THREE.Mesh(bowGeo, ribbonMat);
      bow1.position.set(-0.045 * branchFactor, h / 2 + 0.025 * branchFactor, 0);
      bow1.rotation.y = 0.4;
      registerMesh(bow1, bowGeo);

      const bow2 = new THREE.Mesh(bowGeo, ribbonMat);
      bow2.position.set(0.045 * branchFactor, h / 2 + 0.025 * branchFactor, 0);
      bow2.rotation.y = -0.4;
      group.add(bow2);
      bow2.userData.decorationId = dec.id;

      if (isBranchGift) {
        // Golden hanging ring perched neatly above the ribbon bow
        const hookGeo = new THREE.TorusGeometry(0.024, 0.005, 8, 16);
        const hook = new THREE.Mesh(hookGeo, champagneAccent);
        hook.position.set(0, h / 2 + 0.048, 0);
        registerMesh(hook, hookGeo);
      }
      break;
    }

    case 'gift_card': {
      // Standing Holiday Gift Card + matching crimson/gold foil envelope & wax seal on a brass easel
      const cardColor =
        dec.colorVariant === 'crimson'
          ? 0xa61c24
          : dec.colorVariant === 'forest'
            ? 0x163d29
            : dec.colorVariant === 'silver'
              ? 0xd6dde3
              : dec.colorVariant === 'ivory'
                ? 0xf4ecdc
                : 0xd4b475;

      const cardMat = new THREE.MeshPhysicalMaterial({
        color: cardColor,
        roughness: 0.32,
        metalness: dec.colorVariant === 'gold' || dec.colorVariant === 'silver' ? 0.72 : 0.16,
        clearcoat: 0.65,
      });
      disposables.push(cardMat);

      // Brass easel base
      const baseGeo = new THREE.BoxGeometry(0.28, 0.024, 0.16);
      const base = new THREE.Mesh(baseGeo, champagneAccent);
      base.position.set(0, -0.11, 0);
      registerMesh(base, baseGeo);

      // Tilted keepsake gift card
      const cardGeo = new THREE.BoxGeometry(0.36, 0.24, 0.018);
      const card = new THREE.Mesh(cardGeo, cardMat);
      card.position.set(0, 0.01, 0);
      card.rotation.x = -0.22;
      registerMesh(card, cardGeo);

      // Inner ivory inlay plaque
      const inlayGeo = new THREE.BoxGeometry(0.3, 0.18, 0.022);
      const inlay = new THREE.Mesh(inlayGeo, warmIvoryMat);
      inlay.position.set(0, 0.01, 0.002);
      inlay.rotation.x = -0.22;
      registerMesh(inlay, inlayGeo);

      // Diagonal crimson or gold ribbon sash + wax seal
      const sashMat = dec.colorVariant === 'crimson' ? champagneAccent : crimsonRibbonMat;
      const sashGeo = new THREE.BoxGeometry(0.31, 0.032, 0.026);
      const sash = new THREE.Mesh(sashGeo, sashMat);
      sash.position.set(0, -0.025, 0.006);
      sash.rotation.x = -0.22;
      registerMesh(sash, sashGeo);

      const sealGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.012, 16);
      sealGeo.rotateX(Math.PI / 2 - 0.22);
      const seal = new THREE.Mesh(sealGeo, crimsonRibbonMat);
      seal.position.set(0.075, -0.025, 0.022);
      registerMesh(seal, sealGeo);
      break;
    }

    case 'candy_cane': {
      const canePts = [
        new THREE.Vector3(0, -0.15, 0),
        new THREE.Vector3(0, 0.06, 0),
        new THREE.Vector3(0.03, 0.13, 0),
        new THREE.Vector3(0.08, 0.13, 0),
        new THREE.Vector3(0.1, 0.07, 0),
      ];
      const caneCurve = new THREE.CatmullRomCurve3(canePts);
      const caneGeo = new THREE.TubeGeometry(caneCurve, 22, 0.026, 10, false);
      registerMesh(new THREE.Mesh(caneGeo, crimsonRibbonMat), caneGeo);
      for (let i = 0; i < 4; i++) {
        const ringGeo = new THREE.CylinderGeometry(0.029, 0.029, 0.026, 10);
        const ring = new THREE.Mesh(ringGeo, warmIvoryMat);
        ring.position.set(0, -0.11 + i * 0.055, 0);
        registerMesh(ring, ringGeo);
      }
      break;
    }

    case 'snowflake_crystal': {
      for (let i = 0; i < 3; i++) {
        const armGeo = new THREE.BoxGeometry(0.24, 0.022, 0.022);
        const arm = new THREE.Mesh(armGeo, warmIvoryMat);
        arm.rotation.z = (i * Math.PI) / 3;
        registerMesh(arm, armGeo);
      }
      const gemGeo = new THREE.OctahedronGeometry(0.048, 0);
      registerMesh(new THREE.Mesh(gemGeo, primaryMetal), gemGeo);
      break;
    }

    case 'stocking': {
      const legGeo = new THREE.CylinderGeometry(0.055, 0.06, 0.18, 12);
      const leg = new THREE.Mesh(legGeo, crimsonRibbonMat);
      leg.position.set(0, 0.01, 0);
      registerMesh(leg, legGeo);

      const footGeo = new THREE.CapsuleGeometry(0.055, 0.075, 6, 12);
      footGeo.rotateZ(Math.PI / 2);
      const foot = new THREE.Mesh(footGeo, crimsonRibbonMat);
      foot.position.set(0.045, -0.075, 0);
      registerMesh(foot, footGeo);

      const cuffGeo = new THREE.CylinderGeometry(0.068, 0.066, 0.055, 14);
      const cuff = new THREE.Mesh(cuffGeo, warmIvoryMat);
      cuff.position.set(0, 0.1, 0);
      registerMesh(cuff, cuffGeo);
      break;
    }
  }

  // Unique glowing golden Wish Aura for Private Wish ornaments
  if (dec.isPrivateWish) {
    const wishRingGeo = new THREE.TorusGeometry(0.165, 0.009, 8, 28);
    const wishRingMat = new THREE.MeshBasicMaterial({
      color: 0xffe49e,
      transparent: true,
      opacity: 0.85,
    });
    const wishRing = new THREE.Mesh(wishRingGeo, wishRingMat);
    wishRing.rotation.x = Math.PI / 4;
    wishRing.userData.decorationId = dec.id;
    group.add(wishRing);

    const wishGemGeo = new THREE.OctahedronGeometry(0.038, 0);
    const wishGem = new THREE.Mesh(wishGemGeo, wishRingMat);
    wishGem.position.set(0, 0.19, 0);
    wishGem.userData.decorationId = dec.id;
    group.add(wishGem);

    disposables.push(wishRingGeo, wishGemGeo, wishRingMat);
  }

  // Selection halo ring
  if (isSelected) {
    const ringGeo = new THREE.TorusGeometry(0.185, 0.008, 8, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe4a8 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.userData.decorationId = dec.id;
    group.add(ring);
    disposables.push(ringGeo, ringMat);
  }

  return {
    group,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

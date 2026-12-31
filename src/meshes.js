import * as THREE from 'three';
import { HELMETS, CLOAKS, WEAPON_ORDER } from './data.js';
import {
  ARENA_RADIUS,
  wcMat,
  addInkOutline,
  buildShrineStage,
  createTelegraphDiscTexture,
  createContactShadow,
  getHaoriTexture,
  getHakamaTexture,
  getTigerTexture,
} from './watercolor.js';

export { ARENA_RADIUS, buildShrineStage as buildColosseum };

export function buildWeaponMesh(weaponId, forged = false) {
  const g = new THREE.Group();

  if (weaponId === 'hammer') {
    const grip = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.75, 10), wcMat(0xc43b32)), 1.07);
    grip.position.y = 0.35;
    g.add(grip);

    const pommel = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), wcMat(0xf2cc7e)), 1.07);
    pommel.position.y = -0.02;
    g.add(pommel);

    const club = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 1.6, 10), wcMat(0x434a5e)), 1.05);
    club.position.y = 1.45;
    club.castShadow = true;
    g.add(club);

    [0.72, 2.02].forEach((y) => {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(y > 1 ? 0.31 : 0.18, y > 1 ? 0.31 : 0.18, 0.13, 10), wcMat(0xf2cc7e));
      band.position.y = y;
      g.add(band);
    });

    for (let row = 0; row < 4; row++) {
      const y = 0.96 + row * 0.32;
      const r = 0.18 + row * 0.032;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + row * 0.4;
        const stud = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 5), wcMat(0xffd98a));
        stud.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        stud.rotation.z = -Math.cos(a) * (Math.PI / 2);
        stud.rotation.x = Math.sin(a) * (Math.PI / 2);
        g.add(stud);
      }
    }

    const ofuda = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.44, 0.03),
      wcMat(0xfff4e0, { emissive: 0xff7b42, emissiveIntensity: 0.75 })
    );
    ofuda.position.set(0.17, 0.62, 0.08);
    ofuda.rotation.z = -0.35;
    g.add(ofuda);
  } else if (weaponId === 'katana') {
    const tsuka = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.062, 0.56, 8), wcMat(0xb82e3b)), 1.08);
    tsuka.position.y = 0.26;
    g.add(tsuka);

    const tsuba = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.065, 12), wcMat(0xf2cc7e)), 1.07);
    tsuba.position.y = 0.56;
    g.add(tsuba);

    const bladeLower = addInkOutline(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 1.32, 0.18),
        wcMat(0xf2f7fc, { emissive: 0x7a4864, emissiveIntensity: 0.22 })
      ),
      1.07
    );
    bladeLower.position.set(0, 1.22, 0);
    bladeLower.castShadow = true;
    g.add(bladeLower);

    const bladeTip = addInkOutline(
      new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.88, 4),
        wcMat(0xfff2f8, { emissive: 0xf7a8be, emissiveIntensity: 0.45 })
      ),
      1.07
    );
    bladeTip.scale.set(0.42, 1, 0.9);
    bladeTip.position.set(0, 2.22, -0.05);
    bladeTip.rotation.x = -0.1;
    g.add(bladeTip);

    const charm = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      wcMat(0xf9b4c9, { emissive: 0xf78da7, emissiveIntensity: 0.85 })
    );
    charm.position.set(0, -0.1, 0.06);
    g.add(charm);
  } else if (weaponId === 'bow') {
    const bowArc = addInkOutline(
      new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.075, 8, 20, Math.PI * 1.2), wcMat(0xc93b32)),
      1.07
    );
    bowArc.rotation.z = -Math.PI * 0.6;
    bowArc.position.set(0, 0.92, 0.15);
    bowArc.castShadow = true;
    g.add(bowArc);

    [-0.65, 0, 0.65].forEach((yOff) => {
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 10), wcMat(0xf2cc7e));
      wrap.position.set(yOff === 0 ? 0.96 : 0.74, 0.92 + yOff, 0.15);
      g.add(wrap);
    });

    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.88, 4), wcMat(0xfaf4e8, { noPaper: true }));
    string.position.set(-0.24, 0.92, 0.15);
    g.add(string);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.45, 6), wcMat(0xf2e4cc));
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0.46, 0.92, 0.15);
    g.add(shaft);

    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.36, 4),
      wcMat(0x7cd8d6, { emissive: 0x48c9c6, emissiveIntensity: 1.1 })
    );
    tip.rotation.z = -Math.PI / 2;
    tip.position.set(1.25, 0.92, 0.15);
    g.add(tip);

    const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.03), wcMat(0xfffaf2, { noPaper: true }));
    fletch.position.set(-0.2, 0.92, 0.15);
    g.add(fletch);
  } else {
    const fist = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), wcMat(0x46557d)), 1.06);
    fist.scale.set(1.0, 1.1, 1.0);
    fist.position.set(0, 0.45, 0.1);
    fist.castShadow = true;
    g.add(fist);

    const cuff = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.3, 10), wcMat(0xc93b32)), 1.06);
    cuff.position.set(0, 0.12, 0.1);
    g.add(cuff);

    const plate = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), wcMat(0xf2cc7e));
    plate.position.set(0, 0.48, 0.42);
    g.add(plate);

    [0, 2.1, 4.2].forEach((a) => {
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        wcMat(0xcfa0ff, { emissive: 0x9b5de5, emissiveIntensity: 1.25 })
      );
      orb.position.set(Math.cos(a) * 0.5, 0.55 + Math.sin(a) * 0.32, 0.18);
      g.add(orb);
    });
  }

  if (forged) {
    const auraColor = weaponId === 'hammer' ? 0xff7b24 : weaponId === 'katana' ? 0xf7a8be : weaponId === 'bow' ? 0x7cd8d6 : 0xcfa0ff;
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.04, 6, 16),
      new THREE.MeshBasicMaterial({ color: auraColor, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending })
    );
    halo.position.set(0, 1.15, 0.1);
    halo.rotation.x = Math.PI / 3;
    g.add(halo);
  }
  return g;
}

export function renderWeaponThumbnails() {
  const size = 192;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(size, size);
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
  camera.position.set(0, 0.96, 3.25);
  camera.lookAt(0, 0.9, 0);

  scene.add(new THREE.HemisphereLight(0xfff4e8, 0x4b3f5e, 1.45));
  const key = new THREE.DirectionalLight(0xfff5e4, 1.85);
  key.position.set(3, 5, 4);
  scene.add(key);

  const urls = {};
  for (const id of WEAPON_ORDER) {
    const holder = new THREE.Group();
    const mesh = buildWeaponMesh(id, false);
    if (id === 'hammer') {
      mesh.rotation.set(0.15, 0.35, -0.22);
      mesh.position.set(0.12, -0.1, 0);
      mesh.scale.setScalar(1.0);
    } else if (id === 'katana') {
      mesh.rotation.set(0.1, 0.35, -0.26);
      mesh.position.set(0.24, -0.22, 0);
      mesh.scale.setScalar(0.95);
    } else if (id === 'bow') {
      mesh.rotation.set(0.08, 0.22, 0.08);
      mesh.position.set(-0.22, -0.04, 0);
      mesh.scale.setScalar(0.92);
    } else {
      mesh.rotation.set(0.32, -0.42, -0.28);
      mesh.position.set(0.05, 0.42, 0.25);
      mesh.scale.setScalar(1.42);
    }
    holder.add(mesh);
    scene.add(holder);
    renderer.render(scene, camera);
    urls[id] = renderer.domElement.toDataURL('image/png');
    scene.remove(holder);
  }

  renderer.dispose();
  return urls;
}

function buildJapaneseMask(maskDef) {
  const g = new THREE.Group();
  const baseMat = wcMat(maskDef.color);
  const accentMat = wcMat(maskDef.accent);

  const face = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), baseMat), 1.07);
  face.scale.set(0.95, 1.05, 0.56);
  g.add(face);

  [-0.15, 0.15].forEach((x) => {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.08), accentMat);
    slit.position.set(x, 0.04, 0.24);
    slit.rotation.z = x < 0 ? -0.25 : 0.25;
    g.add(slit);
  });

  if (maskDef.kind === 'kitsune') {
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 6), baseMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.06, 0.32);
    g.add(snout);

    [-0.22, 0.22].forEach((x) => {
      const ear = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 5), baseMat), 1.08);
      ear.position.set(x, 0.48, 0.02);
      ear.rotation.z = x < 0 ? 0.22 : -0.22;
      g.add(ear);

      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.32, 5), accentMat);
      inner.position.set(x, 0.46, 0.07);
      inner.rotation.z = x < 0 ? 0.22 : -0.22;
      g.add(inner);
    });
  } else if (maskDef.kind === 'tengu') {
    const nose = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, 0.5, 8), baseMat), 1.08);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, -0.02, 0.42);
    g.add(nose);

    const tokin = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.18, 8), wcMat(0x282334));
    tokin.position.set(0, 0.44, 0.08);
    g.add(tokin);
  } else {
    [-0.22, 0.22].forEach((x) => {
      const horn = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.5, 6), accentMat), 1.08);
      horn.position.set(x, 0.46, 0.05);
      horn.rotation.z = x < 0 ? 0.32 : -0.32;
      g.add(horn);
    });
  }
  return g;
}

export function buildHero() {
  const root = new THREE.Group();
  root.add(createContactShadow(0.95));

  const runeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.15, 32),
    wcMat(0x88e6e4, { emissive: 0x52c7c4, emissiveIntensity: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.88, noPaper: true })
  );
  runeRing.rotation.x = -Math.PI / 2;
  runeRing.position.y = 0.05;
  root.add(runeRing);

  const chargeRing = new THREE.Mesh(
    new THREE.RingGeometry(1.32, 1.56, 32),
    wcMat(0xffd166, { emissive: 0xffb703, emissiveIntensity: 1.3, side: THREE.DoubleSide, transparent: true, opacity: 0.92, noPaper: true })
  );
  chargeRing.rotation.x = -Math.PI / 2;
  chargeRing.position.y = 0.06;
  chargeRing.visible = false;
  root.add(chargeRing);

  const pointer = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.52, 3),
    wcMat(0xf7a8be, { emissive: 0xf07898, emissiveIntensity: 0.9, noPaper: true })
  );
  pointer.rotation.x = Math.PI / 2;
  pointer.position.set(0, 0.08, 1.52);
  root.add(pointer);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Articulated Rounded Legs (Tabi + Geta Sandals)
  const tabiMat = wcMat(0xfaf5eb);
  const getaMat = wcMat(0x7c4e32);
  const strapMat = wcMat(0xc93b32);

  const makeLeg = (x) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.5, 0);
    const calf = addInkOutline(new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.24, 6, 10), tabiMat), 1.08);
    calf.position.y = -0.2;
    const sandal = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.44), getaMat);
    sandal.position.set(0, -0.44, 0.04);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.14), strapMat);
    strap.position.set(0, -0.37, 0.1);
    leg.add(calf, sandal, strap);
    return leg;
  };
  const leftLeg = makeLeg(-0.24);
  const rightLeg = makeLeg(0.24);
  bodyGroup.add(leftLeg, rightLeg);

  // Upper Torso Group (allows dynamic twist, breathing, and bow/lean!)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.52;
  bodyGroup.add(torsoGroup);

  // Sculpted Flared Pleated Hakama Skirt
  const hakama = addInkOutline(
    new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.68, 0.54, 14), wcMat(0xffffff, { map: getHakamaTexture() })),
    1.05
  );
  hakama.position.y = 0.14;
  hakama.castShadow = true;
  torsoGroup.add(hakama);

  // Sculpted Kimono Chest (rounded tapered)
  const kimono = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.6, 12), wcMat(0xf8f3eb)), 1.05);
  kimono.position.y = 0.66;
  kimono.castShadow = true;
  torsoGroup.add(kimono);

  // Vermilion Kimono Collar
  [-0.14, 0.14].forEach((x) => {
    const lapel = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.34, 4, 8), wcMat(0xc93b32));
    lapel.position.set(x, 0.72, 0.42);
    lapel.rotation.z = x < 0 ? 0.38 : -0.38;
    torsoGroup.add(lapel);
  });

  // Woven Obi Sash + Flowing Red Kumihimo Ribbon Tails!
  const obi = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.24, 12), wcMat(0xc93b32)), 1.06);
  obi.position.y = 0.4;
  torsoGroup.add(obi);

  const obiCord = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.045, 6, 16), wcMat(0xf2cc7e));
  obiCord.rotation.x = Math.PI / 2;
  obiCord.position.y = 0.4;
  torsoGroup.add(obiCord);

  // Articulated Head Group
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.02;
  torsoGroup.add(headGroup);

  const head = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 14), wcMat(0xfbe0cc)), 1.045);
  head.position.y = 0.32;
  head.castShadow = true;
  headGroup.add(head);

  const hairMat = wcMat(0x232030);
  const hairCap = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.47), hairMat), 1.045);
  hairCap.position.y = 0.42;
  headGroup.add(hairCap);

  [-0.47, 0.47].forEach((x) => {
    const lock = addInkOutline(new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.3, 4, 8), hairMat), 1.06);
    lock.position.set(x, 0.25, 0.22);
    headGroup.add(lock);
  });

  // Flowing Articulated Ponytail Pivot
  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.68, -0.46);
  const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 6, 12), wcMat(0xc93b32));
  hairTie.rotation.x = 0.6;
  const tailCone = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.86, 8), hairMat), 1.06);
  tailCone.position.set(0, -0.22, -0.32);
  tailCone.rotation.x = -2.2;
  ponytail.add(hairTie, tailCone);
  headGroup.add(ponytail);

  // Expressive Eyes (blinkable!) + Rosy Watercolor Cheeks
  const eyes = [];
  [-0.2, 0.2].forEach((x) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(x, 0.29, 0.51);
    const eye = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.06, 4, 8), wcMat(0x1f1a29, { noPaper: true }));
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(0.024, 0.038, 0.045);
    eyeGroup.add(eye, glint);
    headGroup.add(eyeGroup);
    eyes.push(eyeGroup);

    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.085, 10), new THREE.MeshBasicMaterial({ color: 0xf497a9, transparent: true, opacity: 0.65 }));
    cheek.position.set(x * 1.48, 0.17, 0.5);
    headGroup.add(cheek);
  });

  const helmetSlot = new THREE.Group();
  helmetSlot.position.set(-0.24, 0.74, 0.32);
  helmetSlot.rotation.set(-0.28, -0.35, 0.22);
  headGroup.add(helmetSlot);

  // Articulated Left & Right Arms (with sculpted flared sleeves & hands!)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.56, 0.84, 0.05);
  torsoGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.56, 0.84, 0.05);
  torsoGroup.add(rightArm);

  const skinMat = wcMat(0xfbe0cc);
  const leftHand = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), skinMat), 1.08);
  leftHand.position.set(0, -0.44, 0.14);
  leftArm.add(leftHand);

  const rightHand = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), skinMat), 1.08);
  rightHand.position.set(0, -0.44, 0.16);
  rightArm.add(rightHand);

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.08, -0.42, 0.2);
  rightArm.add(weaponPivot);

  // Flowing Haori Coat Slot
  const cloakSlot = new THREE.Group();
  cloakSlot.position.set(0, 0.88, -0.36);
  torsoGroup.add(cloakSlot);

  // Sleeve slots inside arms so sleeves move with every punch/slash!
  const leftSleeveSlot = new THREE.Group();
  leftArm.add(leftSleeveSlot);
  const rightSleeveSlot = new THREE.Group();
  rightArm.add(rightSleeveSlot);

  const heroApi = {
    root,
    bodyGroup,
    torsoGroup,
    headGroup,
    ponytail,
    eyes,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    helmetSlot,
    cloakSlot,
    weaponPivot,
    runeRing,
    pointer,
    chargeRing,
    setWeapon(weaponId, forged = false) {
      while (weaponPivot.children.length) weaponPivot.remove(weaponPivot.children[0]);
      weaponPivot.add(buildWeaponMesh(weaponId, forged));
    },
    setHelmet(helmetId) {
      while (helmetSlot.children.length) helmetSlot.remove(helmetSlot.children[0]);
      const data = HELMETS.find((h) => h.id === helmetId) || HELMETS[0];
      helmetSlot.add(buildJapaneseMask(data));
    },
    setCloak(cloakId) {
      while (cloakSlot.children.length) cloakSlot.remove(cloakSlot.children[0]);
      while (leftSleeveSlot.children.length) leftSleeveSlot.remove(leftSleeveSlot.children[0]);
      while (rightSleeveSlot.children.length) rightSleeveSlot.remove(rightSleeveSlot.children[0]);

      const data = CLOAKS.find((c) => c.id === cloakId) || CLOAKS[0];
      const haoriTex = getHaoriTexture(data.color, data.starry);
      const haoriMat = wcMat(0xffffff, {
        map: haoriTex,
        emissive: data.starry ? 0x1d2c70 : 0x000000,
        emissiveIntensity: data.starry ? 0.45 : 0,
      });

      // Sculpted Flared Haori Cape (tapered half-cylinder instead of a flat box!)
      const cape = addInkOutline(
        new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.72, 1.05, 12, 1, false, Math.PI * 0.62, Math.PI * 0.76), haoriMat),
        1.05
      );
      cape.position.set(0, -0.48, 0.34);
      cape.rotation.x = 0.16;
      cape.castShadow = true;
      cloakSlot.add(cape);

      // Sculpted Flared Kimono Sleeves attached to the articulated arms!
      [leftSleeveSlot, rightSleeveSlot].forEach((slot) => {
        const sleeve = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.48, 10), haoriMat), 1.06);
        sleeve.position.set(0, -0.22, 0.06);
        sleeve.castShadow = true;
        slot.add(sleeve);
      });
    },
  };

  heroApi.setWeapon('hammer', false);
  heroApi.setHelmet('default_helm');
  heroApi.setCloak('crimson_cloak');
  return heroApi;
}

export function buildEnemyMesh(type) {
  const g = new THREE.Group();
  g.add(createContactShadow(type === 'armored' ? 1.0 : 0.7));

  const bodyGroup = new THREE.Group();
  g.add(bodyGroup);

  let armorShell = null;
  let head;
  let leftLeg = null;
  let rightLeg = null;
  let leftArm = null;
  let rightArm = null;
  let wings = null;

  if (type === 'soldier') {
    // Articulated 足軽霊 (Ashigaru Spirit) with legs, arms, jingasa hat & animated bamboo spear!
    const legMat = wcMat(0x282d3d);
    leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 4, 6), legMat);
    leftLeg.position.set(-0.18, 0.22, 0);
    rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 4, 6), legMat);
    rightLeg.position.set(0.18, 0.22, 0);
    bodyGroup.add(leftLeg, rightLeg);

    const robe = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 0.85, 10), wcMat(0x415678)), 1.06);
    robe.position.y = 0.72;
    robe.castShadow = true;
    bodyGroup.add(robe);

    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.14, 10), wcMat(0xc94338));
    sash.position.y = 0.66;
    bodyGroup.add(sash);

    head = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), wcMat(0x302b40)), 1.06);
    head.position.y = 1.32;
    bodyGroup.add(head);

    const hat = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.36, 12), wcMat(0xb58e52)), 1.05);
    hat.position.y = 1.62;
    hat.castShadow = true;
    bodyGroup.add(hat);

    leftArm = new THREE.Group();
    leftArm.position.set(-0.44, 1.0, 0);
    leftArm.add(addInkOutline(new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.28, 4, 6), wcMat(0x415678)), 1.08).translateY(-0.15));
    bodyGroup.add(leftArm);

    rightArm = new THREE.Group();
    rightArm.position.set(0.44, 1.0, 0);
    rightArm.add(addInkOutline(new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.28, 4, 6), wcMat(0x415678)), 1.08).translateY(-0.15));
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.9, 6), wcMat(0x8c643c));
    spear.position.set(0.08, 0.15, 0.45);
    spear.rotation.x = 0.8;
    const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.36, 4), wcMat(0xeef5fc));
    spearTip.position.set(0.08, 0.85, 1.15);
    spearTip.rotation.x = 0.8;
    rightArm.add(spear, spearTip);
    bodyGroup.add(rightArm);

    [-0.13, 0.13].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
      eye.position.set(x, 1.32, 0.33);
      bodyGroup.add(eye);
    });
  } else if (type === 'runner') {
    // Articulated 烏天狗 (Crow Tengu Sprinter) with flapping wings & sprinting legs!
    leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 4, 6), wcMat(0x282436));
    leftLeg.position.set(-0.16, 0.22, 0);
    rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 4, 6), wcMat(0x282436));
    rightLeg.position.set(0.16, 0.22, 0);
    bodyGroup.add(leftLeg, rightLeg);

    const body = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.82, 9), wcMat(0x363248)), 1.06);
    body.position.y = 0.7;
    bodyGroup.add(body);

    head = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), wcMat(0xe04f42)), 1.06);
    head.position.y = 1.3;
    bodyGroup.add(head);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.44, 5), wcMat(0xf2cc7e));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 1.28, 0.5);
    bodyGroup.add(beak);

    wings = [];
    [-1, 1].forEach((dir) => {
      const wPivot = new THREE.Group();
      wPivot.position.set(dir * 0.32, 1.02, -0.18);
      const wing = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.46, 0.08), wcMat(0x2a2538)), 1.07);
      wing.position.set(dir * 0.4, 0, 0);
      wPivot.add(wing);
      bodyGroup.add(wPivot);
      wings.push({ pivot: wPivot, dir });
    });

    rightArm = new THREE.Group();
    rightArm.position.set(0.38, 0.95, 0.15);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.12), wcMat(0xeef5fc));
    blade.position.set(0, 0.25, 0.25);
    blade.rotation.x = 0.7;
    rightArm.add(blade);
    bodyGroup.add(rightArm);
    g.scale.setScalar(0.96);
  } else if (type === 'armored') {
    // Articulated 大鎧武者 (O-Yoroi Samurai) with heavy stomping legs, odachi sword & breakable armor!
    leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.26, 4, 8), wcMat(0x2c4a70));
    leftLeg.position.set(-0.24, 0.26, 0);
    rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.26, 4, 8), wcMat(0x2c4a70));
    rightLeg.position.set(0.24, 0.26, 0);
    bodyGroup.add(leftLeg, rightLeg);

    const body = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.64, 1.0, 10), wcMat(0x365987)), 1.05);
    body.position.y = 0.84;
    body.castShadow = true;
    bodyGroup.add(body);

    head = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), wcMat(0x426ea6)), 1.05);
    head.position.y = 1.54;
    bodyGroup.add(head);

    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.08, 6, 14, Math.PI), wcMat(0xf2cc7e));
    crescent.rotation.z = Math.PI;
    crescent.position.set(0, 2.02, 0.25);
    bodyGroup.add(crescent);

    [-0.16, 0.16].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.08), new THREE.MeshBasicMaterial({ color: 0x7cd8d6 }));
      eye.position.set(x, 1.54, 0.44);
      bodyGroup.add(eye);
    });

    rightArm = new THREE.Group();
    rightArm.position.set(0.68, 1.15, 0.1);
    const odachi = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.75, 0.18), wcMat(0xeef5fc)), 1.06);
    odachi.position.set(0, 0.72, 0.35);
    odachi.rotation.x = 0.45;
    rightArm.add(odachi);
    bodyGroup.add(rightArm);

    armorShell = new THREE.Group();
    [-0.72, 0.72].forEach((x) => {
      const sode = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.68, 0.62), wcMat(0x4676b0)), 1.06);
      sode.position.set(x, 1.1, 0);
      armorShell.add(sode);
    });
    const crestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.16), wcMat(0xf2cc7e));
    crestPlate.position.set(0, 0.92, 0.64);
    armorShell.add(crestPlate);
    bodyGroup.add(armorShell);
    g.scale.setScalar(1.36);
  } else {
    // 提灯鬼 (Chochin-Obake Lantern Yokai)
    head = addInkOutline(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.54, 0.54, 1.15, 12),
        wcMat(0xed614c, { emissive: 0xd93829, emissiveIntensity: 0.65 })
      ),
      1.06
    );
    head.position.y = 1.05;
    head.castShadow = true;
    bodyGroup.add(head);

    [0.45, 1.65].forEach((y) => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 12), wcMat(0x2d2838));
      cap.position.y = y;
      bodyGroup.add(cap);
    });

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff5c2 }));
    eye.position.set(0, 1.25, 0.48);
    bodyGroup.add(eye);

    const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.34, 4, 8), wcMat(0xff7aa2));
    tongue.position.set(0, 0.72, 0.58);
    tongue.rotation.x = -0.35;
    bodyGroup.add(tongue);
    g.scale.setScalar(1.08);
  }

  return { root: g, bodyGroup, armorShell, head, leftLeg, rightLeg, leftArm, rightArm, wings };
}

export function buildBossMesh(bossDef) {
  const g = new THREE.Group();
  g.add(createContactShadow(2.25));
  const bodyGroup = new THREE.Group();
  g.add(bodyGroup);

  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  let core;

  if (bossDef.type === 'fox') {
    const whiteMat = wcMat(0xf7f2e8);
    const azureMat = wcMat(0x4ca6c9, { emissive: 0x246b8a, emissiveIntensity: 0.35 });
    const goldMat = wcMat(0xf2c97d);

    const body = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 2.2, 12), whiteMat), 1.05);
    body.position.y = 1.45;
    body.castShadow = true;
    bodyGroup.add(body);

    const obi = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.22, 0.42, 12), azureMat);
    obi.position.y = 1.2;
    bodyGroup.add(obi);

    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), wcMat(0x9cf0ee, { emissive: 0x5ce1e6, emissiveIntensity: 1.2, noPaper: true }));
    core.position.set(0, 1.85, 1.05);
    bodyGroup.add(core);

    const head = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.88, 12, 10), whiteMat), 1.05);
    head.position.set(0, 3.05, 0.2);
    bodyGroup.add(head);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.85, 6), whiteMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 2.88, 1.15);
    bodyGroup.add(snout);

    [-0.55, 0.55].forEach((x) => {
      const ear = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.1, 6), whiteMat), 1.06);
      ear.position.set(x, 4.1, 0.15);
      ear.rotation.z = x < 0 ? 0.2 : -0.2;
      bodyGroup.add(ear);
    });

    for (let i = -3; i <= 3; i++) {
      const tail = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.46, 2.9, 8), i % 2 === 0 ? whiteMat : azureMat), 1.05);
      const a = i * 0.34;
      tail.position.set(Math.sin(a) * 1.9, 2.2 + Math.cos(a) * 0.9, -1.25);
      tail.rotation.z = -a * 1.15;
      tail.rotation.x = -0.35;
      bodyGroup.add(tail);
    }

    const moonCrown = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 6, 14, Math.PI), goldMat);
    moonCrown.rotation.z = Math.PI;
    moonCrown.position.set(0, 3.85, 0.72);
    bodyGroup.add(moonCrown);

    leftArm.position.set(-1.35, 1.95, 0.3);
    rightArm.position.set(1.35, 1.95, 0.3);
    [leftArm, rightArm].forEach((arm) => {
      arm.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), wcMat(0x9cf0ee, { emissive: 0x4ca6c9, emissiveIntensity: 1.1, noPaper: true })));
      bodyGroup.add(arm);
    });
  } else if (bossDef.type === 'tengu') {
    const robeMat = wcMat(0x463d61);
    const redMat = wcMat(0xd4463c);
    const goldMat = wcMat(0xf5cc7a);

    const torso = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.25, 2.25, 12), robeMat), 1.05);
    torso.position.y = 1.6;
    torso.castShadow = true;
    bodyGroup.add(torso);

    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), wcMat(0xf5cc7a, { emissive: 0xc97b2b, emissiveIntensity: 1.0, noPaper: true }));
    core.position.set(0, 1.85, 1.08);
    bodyGroup.add(core);

    const head = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.88, 12, 10), redMat), 1.05);
    head.position.set(0, 3.15, 0.15);
    bodyGroup.add(head);

    const nose = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.95, 8), redMat), 1.06);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 3.1, 1.25);
    bodyGroup.add(nose);

    [-1, 1].forEach((dir) => {
      const wingMain = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.15, 0.22), wcMat(0x36304a)), 1.05);
      wingMain.position.set(dir * 2.35, 2.55, -0.45);
      wingMain.rotation.z = dir * 0.32;
      bodyGroup.add(wingMain);

      const wingGold = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.28, 0.26), goldMat);
      wingGold.position.set(dir * 2.25, 2.95, -0.4);
      wingGold.rotation.z = dir * 0.32;
      bodyGroup.add(wingGold);
    });

    leftArm.position.set(-1.55, 2.0, 0.3);
    const fan = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.45, 0.14, 9), redMat), 1.05);
    fan.rotation.x = Math.PI / 2;
    leftArm.add(fan);
    bodyGroup.add(leftArm);

    rightArm.position.set(1.55, 2.0, 0.3);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.8, 8), goldMat);
    staff.position.y = 0.6;
    rightArm.add(staff);
    bodyGroup.add(rightArm);
  } else if (bossDef.type === 'mukade') {
    const shellMat = wcMat(0x52342c);
    const lavaMat = wcMat(0xff6b2b, { emissive: 0xff4500, emissiveIntensity: 1.3, noPaper: true });
    const goldMat = wcMat(0xffd166);

    for (let seg = 0; seg < 4; seg++) {
      const r = 1.22 - seg * 0.12;
      const bodySeg = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.1, 0.65, 10), shellMat), 1.05);
      bodySeg.position.y = 0.65 + seg * 0.62;
      bodySeg.castShadow = true;
      bodyGroup.add(bodySeg);

      const seam = new THREE.Mesh(new THREE.TorusGeometry(r + 0.04, 0.08, 6, 14), lavaMat);
      seam.rotation.x = Math.PI / 2;
      seam.position.y = 0.96 + seg * 0.62;
      bodyGroup.add(seam);
    }

    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), lavaMat);
    core.position.set(0, 1.9, 1.15);
    bodyGroup.add(core);

    const head = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.92, 12, 10), shellMat), 1.05);
    head.position.set(0, 3.25, 0.25);
    bodyGroup.add(head);

    [-0.36, 0.36].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.12), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
      eye.position.set(x, 3.32, 1.06);
      bodyGroup.add(eye);

      const ant = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.45, 6), goldMat), 1.06);
      ant.position.set(x * 1.9, 4.1, 0.45);
      ant.rotation.z = x < 0 ? 0.55 : -0.55;
      bodyGroup.add(ant);
    });

    leftArm.position.set(-1.55, 2.0, 0.4);
    rightArm.position.set(1.55, 2.0, 0.4);
    [leftArm, rightArm].forEach((arm, idx) => {
      const dir = idx === 0 ? -1 : 1;
      const pincer = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.58, 2.2, 6), lavaMat), 1.05);
      pincer.rotation.x = Math.PI / 2;
      pincer.rotation.z = dir * 0.25;
      pincer.position.set(0, 0, 0.9);
      arm.add(pincer);
      bodyGroup.add(arm);
    });
  } else if (bossDef.type === 'orochi') {
    // Rich luminous indigo-slate scales + golden filigree ribs (bright and readable!)
    const scaleMat = wcMat(0x3e476e);
    const goldMat = wcMat(0xffe08a);
    const stormMat = wcMat(0xb57aff, { emissive: 0x8b3dff, emissiveIntensity: 1.25, noPaper: true });

    const body = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.45, 2.4, 12), scaleMat), 1.05);
    body.position.y = 1.55;
    body.castShadow = true;
    bodyGroup.add(body);

    [1.0, 1.55, 2.1].forEach((y) => {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(1.25 - (y - 1) * 0.14, 0.08, 6, 16), goldMat);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = y;
      bodyGroup.add(rib);
    });

    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), stormMat);
    core.position.set(0, 1.85, 1.15);
    bodyGroup.add(core);

    const headSpecs = [
      { x: 0, y: 3.35, z: 0.2, s: 1.0 },
      { x: -1.65, y: 2.85, z: 0.35, s: 0.72 },
      { x: 1.65, y: 2.85, z: 0.35, s: 0.72 },
    ];
    headSpecs.forEach((hs) => {
      const hg = new THREE.Group();
      hg.position.set(hs.x, hs.y, hs.z);
      hg.scale.setScalar(hs.s);

      const hMesh = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.88, 12, 10), scaleMat), 1.05);
      hg.add(hMesh);
      const snout = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.95), scaleMat), 1.05);
      snout.position.set(0, -0.15, 0.75);
      hg.add(snout);
      [-0.32, 0.32].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.1), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
        eye.position.set(ex, 0.12, 0.85);
        hg.add(eye);
      });
      [-0.65, 0.65].forEach((hx) => {
        const horn = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.45, 6), goldMat), 1.06);
        horn.position.set(hx, 0.88, -0.05);
        horn.rotation.z = hx < 0 ? 0.45 : -0.45;
        hg.add(horn);
      });
      bodyGroup.add(hg);
    });

    leftArm.position.set(-1.6, 1.85, 0.5);
    rightArm.position.set(1.6, 1.85, 0.5);
    [leftArm, rightArm].forEach((arm) => {
      arm.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), stormMat));
      bodyGroup.add(arm);
    });
  } else {
    // 大鬼・酒呑童子
    const skinMat = wcMat(0xd65045);
    const armorMat = wcMat(0x415270);
    const goldMat = wcMat(0xf2cc7e);

    const torso = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.28, 2.1, 12), skinMat), 1.05);
    torso.position.y = 1.65;
    torso.castShadow = true;
    bodyGroup.add(torso);

    const rope = addInkOutline(new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.22, 8, 16), wcMat(0xe8cc90)), 1.06);
    rope.rotation.x = Math.PI / 2;
    rope.position.y = 1.08;
    bodyGroup.add(rope);

    [-0.7, 0, 0.7].forEach((x) => {
      const shide = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.05), wcMat(0xfaf5eb, { noPaper: true }));
      shide.position.set(x, 0.74, 1.26);
      bodyGroup.add(shide);
    });

    const cloth = addInkOutline(
      new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.04, 0.24), wcMat(0xffffff, { map: getTigerTexture() })),
      1.06
    );
    cloth.position.set(0, 0.65, 1.12);
    bodyGroup.add(cloth);

    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), wcMat(0xffc866, { emissive: 0xff6b2b, emissiveIntensity: 1.2, noPaper: true }));
    core.position.set(0, 1.9, 1.16);
    bodyGroup.add(core);

    [-0.6, 0.6].forEach((x) => {
      const leg = addInkOutline(new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.52, 6, 10), armorMat), 1.06);
      leg.position.set(x, 0.48, 0);
      leg.castShadow = true;
      bodyGroup.add(leg);

      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), goldMat);
      knee.position.set(x, 0.78, 0.16);
      bodyGroup.add(knee);
    });

    [-1.48, 1.48].forEach((x) => {
      for (let tier = 0; tier < 3; tier++) {
        const plate = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.88 - tier * 0.08, 0.28, 1.02), tier === 1 ? goldMat : armorMat), 1.06);
        plate.position.set(x, 2.74 - tier * 0.28, 0.08);
        plate.rotation.z = x < 0 ? 0.24 : -0.24;
        bodyGroup.add(plate);
      }
    });

    const head = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.92, 12, 10), skinMat), 1.05);
    head.position.set(0, 3.2, 0.15);
    head.castShadow = true;
    bodyGroup.add(head);

    const mane = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(1.06, 12, 10), wcMat(0xf5efe6)), 1.05);
    mane.position.set(0, 3.42, -0.28);
    bodyGroup.add(mane);

    [-0.36, 0.36].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.12), new THREE.MeshBasicMaterial({ color: 0xffe484 }));
      eye.position.set(x, 3.3, 0.96);
      eye.rotation.z = x < 0 ? -0.24 : 0.24;
      bodyGroup.add(eye);

      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 5), wcMat(0xfffaf0, { noPaper: true }));
      fang.position.set(x * 0.72, 2.84, 0.92);
      bodyGroup.add(fang);
    });

    [-1, 1].forEach((dir) => {
      const horn = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.55, 8), goldMat), 1.06);
      horn.position.set(dir * 0.9, 4.02, 0.22);
      horn.rotation.z = -dir * 0.55;
      bodyGroup.add(horn);
    });

    leftArm.position.set(-1.62, 2.05, 0.25);
    const lUpper = addInkOutline(new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.78, 6, 8), skinMat), 1.06);
    lUpper.position.set(0, -0.35, 0.1);
    leftArm.add(lUpper);
    const lGaunt = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), armorMat), 1.06);
    lGaunt.position.set(0, -0.88, 0.28);
    leftArm.add(lGaunt);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), wcMat(0xff8442, { emissive: 0xff4511, emissiveIntensity: 1.3, noPaper: true }));
    orb.position.set(0, -0.45, 0.72);
    leftArm.add(orb);
    bodyGroup.add(leftArm);

    rightArm.position.set(1.62, 2.05, 0.25);
    const rUpper = addInkOutline(new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.78, 6, 8), skinMat), 1.06);
    rUpper.position.set(0, -0.35, 0.1);
    rightArm.add(rUpper);
    const rGaunt = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), armorMat), 1.06);
    rGaunt.position.set(0, -0.88, 0.28);
    rightArm.add(rGaunt);

    const kanabo = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 2.85, 10), wcMat(0x3a3f52)), 1.05);
    kanabo.position.set(0, 0.65, 0.65);
    kanabo.rotation.x = 0.45;
    rightArm.add(kanabo);
    for (let s = 0; s < 3; s++) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.36 + s * 0.05, 0.36 + s * 0.05, 0.14, 10), goldMat);
      band.position.set(0, 0.35 + s * 0.62, 0.52 + s * 0.28);
      band.rotation.x = 0.45;
      rightArm.add(band);
    }
    bodyGroup.add(rightArm);
  }

  g.scale.setScalar(bossDef.scale || 1.5);
  return { root: g, bodyGroup, leftArm, rightArm, core };
}

function buildChevronMesh(colorHex) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.65);
  shape.lineTo(0.58, -0.35);
  shape.lineTo(0.28, -0.5);
  shape.lineTo(0, 0.05);
  shape.lineTo(-0.28, -0.5);
  shape.lineTo(-0.58, -0.35);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false });
  geo.rotateX(Math.PI / 2);
  return new THREE.Mesh(
    geo,
    wcMat(colorHex, { emissive: colorHex, emissiveIntensity: 1.35, noPaper: true })
  );
}

export function buildTelegraphVisuals() {
  const group = new THREE.Group();
  group.visible = false;

  const hazardDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 6.8),
    new THREE.MeshBasicMaterial({ map: createTelegraphDiscTexture(), transparent: true, opacity: 0.92, depthWrite: false })
  );
  hazardDisc.rotation.x = -Math.PI / 2;
  hazardDisc.position.y = 0.05;
  group.add(hazardDisc);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.85, 3.25, 40),
    wcMat(0xffd166, { emissive: 0xffc43d, emissiveIntensity: 1.2, side: THREE.DoubleSide, transparent: true, opacity: 0.92, noPaper: true })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.07;
  group.add(ring);

  const arrowGroup = new THREE.Group();
  const arrowMesh = buildChevronMesh(0xffd166);
  arrowMesh.position.set(0, 0.22, 2.35);
  arrowGroup.add(arrowMesh);

  const arrowMesh2 = buildChevronMesh(0xf7a8be);
  arrowMesh2.scale.setScalar(0.82);
  arrowMesh2.position.set(0, 0.22, 1.5);
  arrowGroup.add(arrowMesh2);
  group.add(arrowGroup);

  const altArrowGroup = new THREE.Group();
  const altArrowMesh = buildChevronMesh(0x7cd8d6);
  altArrowMesh.position.set(0, 0.22, 2.35);
  altArrowGroup.add(altArrowMesh);
  altArrowGroup.visible = false;
  group.add(altArrowGroup);

  return { group, hazardDisc, ring, arrowGroup, arrowMesh, arrowMesh2, altArrowGroup, altArrowMesh };
}

export function buildSpiritFoxMesh() {
  const g = new THREE.Group();
  g.add(createContactShadow(1.65));

  const whiteMat = wcMat(0xfdf9f2);
  const redMat = wcMat(0xd9483b);
  const goldMat = wcMat(0xf2c97d);

  const cushion = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 2.6), redMat), 1.04);
  cushion.position.y = 0.18;
  g.add(cushion);

  const body = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.96, 1.35, 12), whiteMat), 1.05);
  body.position.y = 1.02;
  body.castShadow = true;
  g.add(body);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.12, 6, 16), redMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.62;
  g.add(collar);

  const bell = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), goldMat), 1.08);
  bell.position.set(0, 1.5, 0.78);
  g.add(bell);

  const head = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.74, 12, 10), whiteMat), 1.05);
  head.position.set(0, 2.24, 0.16);
  head.castShadow = true;
  g.add(head);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.65, 6), whiteMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 2.1, 0.95);
  g.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), wcMat(0x282230, { noPaper: true }));
  nose.position.set(0, 2.1, 1.28);
  g.add(nose);

  [-0.28, 0.28].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.08), redMat);
    eye.position.set(x, 2.3, 0.84);
    eye.rotation.z = x < 0 ? -0.18 : 0.18;
    g.add(eye);

    const ear = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.88, 6), whiteMat), 1.06);
    ear.position.set(x * 1.65, 3.05, 0.14);
    ear.rotation.z = x < 0 ? 0.24 : -0.24;
    g.add(ear);

    const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 6), redMat);
    earIn.position.set(x * 1.65, 3.02, 0.24);
    earIn.rotation.z = x < 0 ? 0.24 : -0.24;
    g.add(earIn);
  });

  const tails = [];
  [-0.55, 0, 0.55].forEach((a, idx) => {
    const tail = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.38, 2.0, 8), idx === 1 ? whiteMat : wcMat(0xfff1f5)), 1.05);
    tail.position.set(Math.sin(a) * 1.1, 1.35, -0.95);
    tail.rotation.z = -a * 1.2;
    tail.rotation.x = -0.5;
    g.add(tail);
    tails.push({ mesh: tail, baseZ: -a * 1.2, phase: idx * 1.1 });
  });

  g.visible = false;
  return { root: g, tails, happyTimer: 0 };
}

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
    // 鬼金棒 (Oni Kanabo) — iron-banded war club with golden studs & fluttering red ofuda
    const grip = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.72, 8), wcMat(0xb83232)), 1.08);
    grip.position.y = 0.34;
    g.add(grip);

    const pommel = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), wcMat(0xebc686)), 1.08);
    pommel.position.y = -0.02;
    g.add(pommel);

    const club = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 1.55, 8), wcMat(0x3a3e4d)), 1.06);
    club.position.y = 1.42;
    club.castShadow = true;
    g.add(club);

    // Gold reinforcement rings
    [0.72, 1.98].forEach((y) => {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(y > 1 ? 0.31 : 0.18, y > 1 ? 0.31 : 0.18, 0.12, 8), wcMat(0xf0c975));
      band.position.y = y;
      g.add(band);
    });

    // 16 Golden Oni Studs around the kanabo
    for (let row = 0; row < 4; row++) {
      const y = 0.96 + row * 0.32;
      const r = 0.18 + row * 0.032;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + row * 0.4;
        const stud = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), wcMat(0xf7d37e));
        stud.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        stud.rotation.z = -Math.cos(a) * (Math.PI / 2);
        stud.rotation.x = Math.sin(a) * (Math.PI / 2);
        g.add(stud);
      }
    }

    // Glowing ember ofuda talisman fluttering near grip
    const ofuda = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.42, 0.03),
      wcMat(0xfff4e0, { emissive: 0xff7b42, emissiveIntensity: 0.7 })
    );
    ofuda.position.set(0.16, 0.62, 0.08);
    ofuda.rotation.z = -0.35;
    g.add(ofuda);
  } else if (weaponId === 'katana') {
    // 桜名刀 (Sakura Katana) — curved blade, gold chrysanthemum tsuba, crimson tsuka & blossom tassel
    const tsuka = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.56, 6), wcMat(0xb82e3b)), 1.09);
    tsuka.position.y = 0.26;
    g.add(tsuka);

    const tsuba = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.065, 10), wcMat(0xf0c975)), 1.07);
    tsuba.position.y = 0.56;
    g.add(tsuba);

    const bladeLower = addInkOutline(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.065, 1.25, 0.19),
        wcMat(0xeef5fc, { emissive: 0x7a4864, emissiveIntensity: 0.22 })
      ),
      1.07
    );
    bladeLower.position.set(0, 1.18, 0);
    bladeLower.castShadow = true;
    g.add(bladeLower);

    const bladeTip = addInkOutline(
      new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.85, 4),
        wcMat(0xfff0f6, { emissive: 0xf7a8be, emissiveIntensity: 0.4 })
      ),
      1.07
    );
    bladeTip.scale.set(0.45, 1, 0.9);
    bladeTip.position.set(0, 2.15, -0.05);
    bladeTip.rotation.x = -0.1;
    g.add(bladeTip);

    // Sakura blossom charm dangling from pommel
    const charm = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      wcMat(0xf9b4c9, { emissive: 0xf78da7, emissiveIntensity: 0.8 })
    );
    charm.position.set(0, -0.1, 0.06);
    g.add(charm);
  } else if (weaponId === 'bow') {
    // 破魔弓 (Hamaya Yumi) — vermilion Japanese bow with rattan wraps & glowing hamaya arrow
    const bowArc = addInkOutline(
      new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.075, 6, 18, Math.PI * 1.2), wcMat(0xc93b32)),
      1.08
    );
    bowArc.rotation.z = -Math.PI * 0.6;
    bowArc.position.set(0, 0.92, 0.15);
    bowArc.castShadow = true;
    g.add(bowArc);

    // Gold rattan wraps
    [-0.65, 0, 0.65].forEach((yOff) => {
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 8), wcMat(0xf0c975));
      wrap.position.set(yOff === 0 ? 0.96 : 0.74, 0.92 + yOff, 0.15);
      g.add(wrap);
    });

    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.88, 4), wcMat(0xfaf4e8, { noPaper: true }));
    string.position.set(-0.24, 0.92, 0.15);
    g.add(string);

    // Feathered Hamaya spirit arrow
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

    // White feather fletching
    const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.03), wcMat(0xfffaf2, { noPaper: true }));
    fletch.position.set(-0.2, 0.92, 0.15);
    g.add(fletch);
  } else {
    // 雷籠手 (Thunder Kote) — layered samurai armored gauntlet + orbiting Raijin taiko beads
    const fist = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.72, 0.64), wcMat(0x3b486b)), 1.07);
    fist.position.set(0, 0.56, 0.1);
    fist.castShadow = true;
    g.add(fist);

    const cuff = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.32, 8), wcMat(0xc93b32)), 1.07);
    cuff.position.set(0, 0.12, 0.1);
    g.add(cuff);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.12), wcMat(0xf0c975));
    plate.position.set(0, 0.58, 0.42);
    g.add(plate);

    // 3 Glowing Raijin Thunder Beads floating around the gauntlet
    [0, 2.1, 4.2].forEach((a) => {
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.15, 0),
        wcMat(0xcfa0ff, { emissive: 0x9b5de5, emissiveIntensity: 1.2 })
      );
      orb.position.set(Math.cos(a) * 0.52, 0.62 + Math.sin(a) * 0.35, 0.2);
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
    const mesh = buildWeaponMesh(id);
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
      mesh.position.set(0.05, 0.38, 0.25);
      mesh.scale.setScalar(1.38);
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

  // Curved ceramic mask face worn at a stylish jaunty tilt on the brow
  const face = addInkOutline(new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), baseMat), 1.07);
  face.scale.set(0.95, 1.05, 0.58);
  g.add(face);

  // Painted vermilion/gold eye slits
  [-0.16, 0.16].forEach((x) => {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.08), accentMat);
    slit.position.set(x, 0.04, 0.26);
    slit.rotation.z = x < 0 ? -0.25 : 0.25;
    g.add(slit);
  });

  if (maskDef.kind === 'kitsune') {
    // Sculpted white fox snout & tall pointed fox ears with crimson inner ears!
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 4), baseMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.06, 0.34);
    g.add(snout);

    [-0.24, 0.24].forEach((x) => {
      const ear = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.52, 4), baseMat), 1.08);
      ear.position.set(x, 0.52, 0.02);
      ear.rotation.z = x < 0 ? 0.22 : -0.22;
      g.add(ear);

      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 4), accentMat);
      inner.position.set(x, 0.5, 0.08);
      inner.rotation.z = x < 0 ? 0.22 : -0.22;
      g.add(inner);
    });
  } else if (maskDef.kind === 'tengu') {
    // Iconic long crimson tengu nose & gold brow
    const nose = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.52, 6), baseMat), 1.08);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, -0.02, 0.44);
    g.add(nose);

    const tokin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.2, 6), wcMat(0x282334));
    tokin.position.set(0, 0.46, 0.08);
    g.add(tokin);
  } else {
    // Dragon / Hannya curved golden horns
    [-0.24, 0.24].forEach((x) => {
      const horn = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.52, 5), accentMat), 1.08);
      horn.position.set(x, 0.48, 0.05);
      horn.rotation.z = x < 0 ? 0.32 : -0.32;
      g.add(horn);
    });
  }

  return g;
}

export function buildHero() {
  const root = new THREE.Group();
  root.add(createContactShadow(0.95));

  // Floor spiritual sakura-cyan ring under hero
  const runeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.15, 28),
    wcMat(0x88e6e4, { emissive: 0x52c7c4, emissiveIntensity: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.88, noPaper: true })
  );
  runeRing.rotation.x = -Math.PI / 2;
  runeRing.position.y = 0.05;
  root.add(runeRing);

  // Charge / Timing ring
  const chargeRing = new THREE.Mesh(
    new THREE.RingGeometry(1.32, 1.56, 32),
    wcMat(0xffd166, { emissive: 0xffb703, emissiveIntensity: 1.3, side: THREE.DoubleSide, transparent: true, opacity: 0.92, noPaper: true })
  );
  chargeRing.rotation.x = -Math.PI / 2;
  chargeRing.position.y = 0.06;
  chargeRing.visible = false;
  root.add(chargeRing);

  // Facing pointer chevron
  const pointer = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.52, 3),
    wcMat(0xf7a8be, { emissive: 0xf07898, emissiveIntensity: 0.9, noPaper: true })
  );
  pointer.rotation.x = Math.PI / 2;
  pointer.position.set(0, 0.08, 1.52);
  root.add(pointer);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // White Tabi Socks + Wooden Geta Sandals
  const tabiMat = wcMat(0xfaf5eb);
  const getaMat = wcMat(0x7c4e32);
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.27, 0.28, 0);
  leftLeg.add(
    addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.36), tabiMat), 1.08),
    new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.44), getaMat).translateY(-0.22)
  );
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.27, 0.28, 0);
  rightLeg.add(
    addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.36), tabiMat), 1.08),
    new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.44), getaMat).translateY(-0.22)
  );
  bodyGroup.add(rightLeg);

  // Pleated Indigo Hakama Skirt (hand-painted pleats!) + Kimono Torso
  const hakama = addInkOutline(
    new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.68, 0.58, 10), wcMat(0xffffff, { map: getHakamaTexture() })),
    1.06
  );
  hakama.position.y = 0.64;
  hakama.castShadow = true;
  bodyGroup.add(hakama);

  const kimono = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.62, 8), wcMat(0xf5efe6)), 1.06);
  kimono.position.y = 1.15;
  kimono.castShadow = true;
  bodyGroup.add(kimono);

  // Vermilion Kimono Collar (V-lapel)
  [-0.14, 0.14].forEach((x) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.12), wcMat(0xc93b32));
    lapel.position.set(x, 1.24, 0.45);
    lapel.rotation.z = x < 0 ? 0.35 : -0.35;
    bodyGroup.add(lapel);
  });

  // Woven Gold-Trimmed Obi Sash + Crimson Kumihimo Bow
  const obi = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.56, 0.24, 8), wcMat(0xc93b32)), 1.06);
  obi.position.y = 0.88;
  bodyGroup.add(obi);

  const obiCord = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.07, 8), wcMat(0xf0c975));
  obiCord.position.y = 0.88;
  bodyGroup.add(obiCord);

  // Young Samurai Chibi Head (Warm Porcelain Skin, Expressive Eyes, Rosy Cheeks, Black Ponytail!)
  const head = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), wcMat(0xfbe0cc)), 1.05);
  head.position.y = 1.84;
  head.castShadow = true;
  bodyGroup.add(head);

  // Hair cap + sculpted side locks + high-tied Samurai Ponytail!
  const hairMat = wcMat(0x232030);
  const hairCap = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.59, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.47), hairMat), 1.05);
  hairCap.position.y = 1.95;
  bodyGroup.add(hairCap);

  // Side framing hair locks (leaves eyes & rosy cheeks fully clear!)
  [-0.48, 0.48].forEach((x) => {
    const lock = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, 0.24), hairMat), 1.06);
    lock.position.set(x, 1.78, 0.22);
    bodyGroup.add(lock);
  });

  const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 6, 10), wcMat(0xc93b32));
  hairTie.position.set(0, 2.25, -0.45);
  hairTie.rotation.x = 0.6;
  bodyGroup.add(hairTie);

  const ponytail = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.82, 6), hairMat), 1.07);
  ponytail.position.set(0, 2.02, -0.78);
  ponytail.rotation.x = -2.25;
  bodyGroup.add(ponytail);

  // Expressive Eyes + Rosy Watercolor Cheeks
  [-0.2, 0.2].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.08), wcMat(0x1f1a29, { noPaper: true }));
    eye.position.set(x, 1.8, 0.52);
    bodyGroup.add(eye);

    const glint = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.09), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(x + 0.025, 1.84, 0.53);
    bodyGroup.add(glint);

    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.09, 8), new THREE.MeshBasicMaterial({ color: 0xf497a9, transparent: true, opacity: 0.65 }));
    cheek.position.set(x * 1.48, 1.68, 0.51);
    bodyGroup.add(cheek);
  });

  // Mask Slot (tilted jauntily on the upper-left brow like a classic Japanese festival/shrine duelist!)
  const helmetSlot = new THREE.Group();
  helmetSlot.position.set(-0.24, 2.28, 0.34);
  helmetSlot.rotation.set(-0.28, -0.35, 0.22);
  bodyGroup.add(helmetSlot);

  // Flowing Haori Coat Slot
  const cloakSlot = new THREE.Group();
  cloakSlot.position.set(0, 1.32, -0.44);
  bodyGroup.add(cloakSlot);

  // Weapon Pivot
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.74, 1.12, 0.28);
  bodyGroup.add(weaponPivot);

  const heroApi = {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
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
      const data = CLOAKS.find((c) => c.id === cloakId) || CLOAKS[0];

      // Flowing Haori back panel with hand-painted sakura/cloud/star pattern + twin wide kimono sleeves!
      const haoriTex = getHaoriTexture(data.color, data.starry);
      const haoriMat = wcMat(0xffffff, {
        map: haoriTex,
        emissive: data.starry ? 0x1d2c70 : 0x000000,
        emissiveIntensity: data.starry ? 0.45 : 0,
      });
      const haoriBack = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.08, 0.14), haoriMat), 1.06);
      haoriBack.position.set(0, -0.44, -0.05);
      haoriBack.rotation.x = 0.22;
      haoriBack.castShadow = true;
      cloakSlot.add(haoriBack);

      // Wide patterned haori sleeves
      [-0.66, 0.66].forEach((x) => {
        const sleeve = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.64, 0.44), haoriMat), 1.07);
        sleeve.position.set(x, -0.22, 0.34);
        sleeve.rotation.z = x < 0 ? 0.18 : -0.18;
        cloakSlot.add(sleeve);
      });

      if (data.starry) {
        for (let i = 0; i < 8; i++) {
          const star = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.065, 0),
            wcMat(0xfff0ad, { emissive: 0xffd166, emissiveIntensity: 1.6, noPaper: true })
          );
          star.position.set((Math.random() - 0.5) * 0.82, -0.14 - Math.random() * 0.72, -0.15);
          cloakSlot.add(star);
        }
      }
    },
  };

  heroApi.setWeapon('hammer');
  heroApi.setHelmet('default_helm');
  heroApi.setCloak('crimson_cloak');
  return heroApi;
}

export function buildEnemyMesh(type) {
  const g = new THREE.Group();
  g.add(createContactShadow(type === 'armored' ? 0.95 : 0.68));
  let armorShell = null;
  let head;

  if (type === 'soldier') {
    // 足軽霊 (Ashigaru Spirit) — conical jingasa hat, indigo robe, amber spirit eyes, bamboo spear!
    const robe = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.56, 1.05, 8), wcMat(0x3b4d6b)), 1.06);
    robe.position.y = 0.55;
    robe.castShadow = true;
    g.add(robe);

    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.49, 0.14, 8), wcMat(0xc94338));
    sash.position.y = 0.62;
    g.add(sash);

    head = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), wcMat(0x282436)), 1.06);
    head.position.y = 1.24;
    g.add(head);

    const hat = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.78, 0.38, 10), wcMat(0xa8844c)), 1.06);
    hat.position.y = 1.56;
    hat.castShadow = true;
    g.add(hat);

    // Bamboo yari spear held on right side
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.9, 5), wcMat(0x7c5a38));
    spear.position.set(0.55, 0.95, 0.35);
    spear.rotation.x = 0.5;
    g.add(spear);
    const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 4), wcMat(0xeef5fc));
    spearTip.position.set(0.55, 1.85, 0.85);
    spearTip.rotation.x = 0.5;
    g.add(spearTip);

    [-0.14, 0.14].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
      eye.position.set(x, 1.24, 0.34);
      g.add(eye);
    });
  } else if (type === 'runner') {
    // 烏天狗 (Crow Tengu Sprinter) — red tengu mask, black feathered wings, agile crouch
    const body = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.48, 0.96, 7), wcMat(0x2b2838)), 1.06);
    body.position.y = 0.52;
    g.add(body);

    head = addInkOutline(new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), wcMat(0xd9483b)), 1.06);
    head.position.y = 1.24;
    g.add(head);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 4), wcMat(0xf0c975));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 1.22, 0.52);
    g.add(beak);

    [-0.65, 0.65].forEach((x) => {
      const wing = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.48, 0.1), wcMat(0x252130)), 1.07);
      wing.position.set(x, 0.95, -0.22);
      wing.rotation.z = x < 0 ? 0.35 : -0.35;
      g.add(wing);
    });
    g.scale.setScalar(0.96);
  } else if (type === 'armored') {
    // 大鎧武者 (Heavy O-Yoroi Samurai) — layered lamellar armor, giant crescent kabuto & breakable spirit barrier!
    const body = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.68, 1.15, 8), wcMat(0x2e4b73)), 1.06);
    body.position.y = 0.6;
    body.castShadow = true;
    g.add(body);

    head = addInkOutline(new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), wcMat(0x3a6194)), 1.06);
    head.position.y = 1.38;
    g.add(head);

    // Giant Golden Crescent Kuwagata Crest
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 5, 12, Math.PI), wcMat(0xf2c97d));
    crescent.rotation.z = Math.PI;
    crescent.position.set(0, 1.88, 0.25);
    g.add(crescent);

    [-0.16, 0.16].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.08), new THREE.MeshBasicMaterial({ color: 0x7cd8d6 }));
      eye.position.set(x, 1.36, 0.44);
      g.add(eye);
    });

    // Removable O-Yoroi Sode Pauldrons & Golden Shield Barrier
    armorShell = new THREE.Group();
    [-0.72, 0.72].forEach((x) => {
      const sode = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.68, 0.62), wcMat(0x3e6ba3)), 1.06);
      sode.position.set(x, 0.96, 0);
      armorShell.add(sode);
    });
    const crestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.16), wcMat(0xf2c97d));
    crestPlate.position.set(0, 0.78, 0.64);
    armorShell.add(crestPlate);
    g.add(armorShell);
    g.scale.setScalar(1.36);
  } else {
    // 提灯鬼 (Chochin-Obake Lantern Yokai) — floating glowing paper lantern with tongue & ember core!
    head = addInkOutline(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 1.15, 10),
        wcMat(0xe85a47, { emissive: 0xd93829, emissiveIntensity: 0.65 })
      ),
      1.06
    );
    head.position.y = 1.05;
    head.castShadow = true;
    g.add(head);

    [0.45, 1.65].forEach((y) => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 10), wcMat(0x282330));
      cap.position.y = y;
      g.add(cap);
    });

    // Big single yokai eye + red tongue
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff5c2 }));
    eye.position.set(0, 1.25, 0.48);
    g.add(eye);

    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.1), wcMat(0xff7aa2));
    tongue.position.set(0, 0.72, 0.58);
    tongue.rotation.x = -0.35;
    g.add(tongue);
    g.scale.setScalar(1.08);
  }

  return { root: g, armorShell, head };
}

export function buildBossMesh(bossDef) {
  const g = new THREE.Group();
  g.add(createContactShadow(2.2));
  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  let core;

  if (bossDef.type === 'fox') {
    // 九尾の蒼狐・玉藻 (Nine-Tailed Azure Spirit Fox)
    const whiteMat = wcMat(0xf7f2e8);
    const azureMat = wcMat(0x4ca6c9, { emissive: 0x246b8a, emissiveIntensity: 0.35 });
    const goldMat = wcMat(0xf2c97d);

    const body = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 2.2, 8), whiteMat), 1.05);
    body.position.y = 1.45;
    body.castShadow = true;
    g.add(body);

    const obi = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.22, 0.42, 8), azureMat);
    obi.position.y = 1.2;
    g.add(obi);

    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), wcMat(0x9cf0ee, { emissive: 0x5ce1e6, emissiveIntensity: 1.2, noPaper: true }));
    core.position.set(0, 1.85, 1.05);
    g.add(core);

    const head = addInkOutline(new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 0), whiteMat), 1.05);
    head.position.set(0, 3.05, 0.2);
    g.add(head);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.85, 4), whiteMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 2.88, 1.15);
    g.add(snout);

    [-0.55, 0.55].forEach((x) => {
      const ear = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.1, 4), whiteMat), 1.06);
      ear.position.set(x, 4.1, 0.15);
      ear.rotation.z = x < 0 ? 0.2 : -0.2;
      g.add(ear);
    });

    // 7 Fanned Luminous Watercolor Fox Tails!
    for (let i = -3; i <= 3; i++) {
      const tail = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.46, 2.9, 6), i % 2 === 0 ? whiteMat : azureMat), 1.05);
      const a = i * 0.34;
      tail.position.set(Math.sin(a) * 1.9, 2.2 + Math.cos(a) * 0.9, -1.25);
      tail.rotation.z = -a * 1.15;
      tail.rotation.x = -0.35;
      g.add(tail);
    }

    const moonCrown = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 6, 12, Math.PI), goldMat);
    moonCrown.rotation.z = Math.PI;
    moonCrown.position.set(0, 3.85, 0.72);
    g.add(moonCrown);

    leftArm.position.set(-1.35, 1.95, 0.3);
    rightArm.position.set(1.35, 1.95, 0.3);
    [leftArm, rightArm].forEach((arm) => {
      arm.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), wcMat(0x9cf0ee, { emissive: 0x4ca6c9, emissiveIntensity: 1.1, noPaper: true })));
      g.add(arm);
    });
  } else if (bossDef.type === 'tengu') {
    // 大天狗・鞍馬 (Great Tengu Kurama)
    const robeMat = wcMat(0x3a324d);
    const redMat = wcMat(0xc93b32);
    const goldMat = wcMat(0xf5cc7a);

    const torso = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.25, 2.25, 8), robeMat), 1.05);
    torso.position.y = 1.6;
    torso.castShadow = true;
    g.add(torso);

    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), wcMat(0xf5cc7a, { emissive: 0xc97b2b, emissiveIntensity: 1.0, noPaper: true }));
    core.position.set(0, 1.85, 1.08);
    g.add(core);

    const head = addInkOutline(new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 0), redMat), 1.05);
    head.position.set(0, 3.15, 0.15);
    g.add(head);

    const nose = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.95, 6), redMat), 1.06);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 3.1, 1.25);
    g.add(nose);

    // Towering Layered Obsidian & Gold Tengu Wings
    [-1, 1].forEach((dir) => {
      const wingMain = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.15, 0.22), wcMat(0x282236)), 1.05);
      wingMain.position.set(dir * 2.35, 2.55, -0.45);
      wingMain.rotation.z = dir * 0.32;
      g.add(wingMain);

      const wingGold = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.28, 0.26), goldMat);
      wingGold.position.set(dir * 2.25, 2.95, -0.4);
      wingGold.rotation.z = dir * 0.32;
      g.add(wingGold);
    });

    leftArm.position.set(-1.55, 2.0, 0.3);
    const fan = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.45, 0.14, 7), redMat), 1.05);
    fan.rotation.x = Math.PI / 2;
    leftArm.add(fan);
    g.add(leftArm);

    rightArm.position.set(1.55, 2.0, 0.3);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.8, 6), goldMat);
    staff.position.y = 0.6;
    rightArm.add(staff);
    g.add(rightArm);
  } else if (bossDef.type === 'mukade') {
    // 熔岩の大百足 (Magma Great Centipede Warlord) — volcanic obsidian segments, molten seams & twin blazing pincers!
    const shellMat = wcMat(0x3a2520);
    const lavaMat = wcMat(0xff6b2b, { emissive: 0xff4500, emissiveIntensity: 1.3, noPaper: true });
    const goldMat = wcMat(0xffd166);

    for (let seg = 0; seg < 4; seg++) {
      const r = 1.22 - seg * 0.12;
      const bodySeg = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.1, 0.65, 8), shellMat), 1.05);
      bodySeg.position.y = 0.65 + seg * 0.62;
      bodySeg.castShadow = true;
      g.add(bodySeg);

      const seam = new THREE.Mesh(new THREE.TorusGeometry(r + 0.04, 0.08, 6, 12), lavaMat);
      seam.rotation.x = Math.PI / 2;
      seam.position.y = 0.96 + seg * 0.62;
      g.add(seam);
    }

    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), lavaMat);
    core.position.set(0, 1.9, 1.15);
    g.add(core);

    const head = addInkOutline(new THREE.Mesh(new THREE.DodecahedronGeometry(0.98, 0), shellMat), 1.05);
    head.position.set(0, 3.25, 0.25);
    g.add(head);

    [-0.36, 0.36].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.12), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
      eye.position.set(x, 3.32, 1.06);
      g.add(eye);

      const ant = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.45, 5), goldMat), 1.06);
      ant.position.set(x * 1.9, 4.1, 0.45);
      ant.rotation.z = x < 0 ? 0.55 : -0.55;
      g.add(ant);
    });

    // Twin giant serrated lava pincer arms
    leftArm.position.set(-1.55, 2.0, 0.4);
    rightArm.position.set(1.55, 2.0, 0.4);
    [leftArm, rightArm].forEach((arm, idx) => {
      const dir = idx === 0 ? -1 : 1;
      const pincer = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.58, 2.2, 5), lavaMat), 1.05);
      pincer.rotation.x = Math.PI / 2;
      pincer.rotation.z = dir * 0.25;
      pincer.position.set(0, 0, 0.9);
      arm.add(pincer);
      g.add(arm);
    });
  } else if (bossDef.type === 'orochi') {
    // 黒冠の八岐大蛇 (Black-Crowned Yamata-no-Orochi Dragon Deity) — 3 dragon heads, obsidian-gold crown & storm orbs!
    const scaleMat = wcMat(0x25293e);
    const goldMat = wcMat(0xffe08a);
    const stormMat = wcMat(0x9b5de5, { emissive: 0x7b2cbf, emissiveIntensity: 1.25, noPaper: true });

    const body = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.45, 2.4, 9), scaleMat), 1.05);
    body.position.y = 1.55;
    body.castShadow = true;
    g.add(body);

    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), stormMat);
    core.position.set(0, 1.85, 1.15);
    g.add(core);

    // Central crowned Dragon Head + Twin flanking serpent heads!
    const headSpecs = [
      { x: 0, y: 3.35, z: 0.2, s: 1.0 },
      { x: -1.65, y: 2.85, z: 0.35, s: 0.72 },
      { x: 1.65, y: 2.85, z: 0.35, s: 0.72 },
    ];
    headSpecs.forEach((hs) => {
      const hg = new THREE.Group();
      hg.position.set(hs.x, hs.y, hs.z);
      hg.scale.setScalar(hs.s);

      const hMesh = addInkOutline(new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), scaleMat), 1.05);
      hg.add(hMesh);
      const snout = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.52, 0.95), scaleMat), 1.05);
      snout.position.set(0, -0.15, 0.75);
      hg.add(snout);
      [-0.32, 0.32].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.1), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
        eye.position.set(ex, 0.12, 0.85);
        hg.add(eye);
      });
      [-0.65, 0.65].forEach((hx) => {
        const horn = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.45, 5), goldMat), 1.06);
        horn.position.set(hx, 0.88, -0.05);
        horn.rotation.z = hx < 0 ? 0.45 : -0.45;
        hg.add(horn);
      });
      g.add(hg);
    });

    leftArm.position.set(-1.6, 1.85, 0.5);
    rightArm.position.set(1.6, 1.85, 0.5);
    [leftArm, rightArm].forEach((arm) => {
      arm.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), stormMat));
      g.add(arm);
    });
  } else {
    // 大鬼・酒呑童子 (Great Oni Warlord Shuten-Doji) — Crimson skin, white-gold wild mane, shimenawa rope belt, tiger loincloth & giant iron kanabo!
    const skinMat = wcMat(0xd14c42);
    const armorMat = wcMat(0x3a4863);
    const goldMat = wcMat(0xf2c97d);

    const torso = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.28, 2.1, 8), skinMat), 1.05);
    torso.position.y = 1.65;
    torso.castShadow = true;
    g.add(torso);

    // Thick Shimenawa Sacred Rope Belt + White Shide paper strips
    const rope = addInkOutline(new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.22, 7, 14), wcMat(0xe6c88a)), 1.06);
    rope.rotation.x = Math.PI / 2;
    rope.position.y = 1.08;
    g.add(rope);

    [-0.7, 0, 0.7].forEach((x) => {
      const shide = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.05), wcMat(0xfaf5eb, { noPaper: true }));
      shide.position.set(x, 0.74, 1.26);
      g.add(shide);
    });

    // Hand-painted Tiger-Stripe Loincloth!
    const cloth = addInkOutline(
      new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.04, 0.24), wcMat(0xffffff, { map: getTigerTexture() })),
      1.06
    );
    cloth.position.set(0, 0.65, 1.12);
    g.add(cloth);

    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), wcMat(0xffc866, { emissive: 0xff6b2b, emissiveIntensity: 1.2, noPaper: true }));
    core.position.set(0, 1.9, 1.16);
    g.add(core);

    // Legs with gold shin guards
    [-0.6, 0.6].forEach((x) => {
      const leg = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.95, 0.72), armorMat), 1.06);
      leg.position.set(x, 0.48, 0);
      leg.castShadow = true;
      g.add(leg);

      const knee = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.78), goldMat);
      knee.position.set(x, 0.78, 0.04);
      g.add(knee);
    });

    // Layered 3-Tier O-Yoroi Shoulder Pauldrons!
    [-1.48, 1.48].forEach((x) => {
      for (let tier = 0; tier < 3; tier++) {
        const plate = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.88 - tier * 0.08, 0.28, 1.02), tier === 1 ? goldMat : armorMat), 1.06);
        plate.position.set(x, 2.74 - tier * 0.28, 0.08);
        plate.rotation.z = x < 0 ? 0.24 : -0.24;
        g.add(plate);
      }
    });

    // Sculpted Oni Head + Wild White Mane + Fangs + Twin Ivory Horns
    const head = addInkOutline(new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), skinMat), 1.05);
    head.position.set(0, 3.2, 0.15);
    head.castShadow = true;
    g.add(head);

    const mane = addInkOutline(new THREE.Mesh(new THREE.DodecahedronGeometry(1.08, 0), wcMat(0xf5efe6)), 1.05);
    mane.position.set(0, 3.42, -0.28);
    g.add(mane);

    [-0.36, 0.36].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.12), new THREE.MeshBasicMaterial({ color: 0xffe484 }));
      eye.position.set(x, 3.3, 0.98);
      eye.rotation.z = x < 0 ? -0.24 : 0.24;
      g.add(eye);

      // Sharp ivory Oni fangs
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 4), wcMat(0xfffaf0, { noPaper: true }));
      fang.position.set(x * 0.72, 2.84, 0.96);
      g.add(fang);
    });

    [-1, 1].forEach((dir) => {
      const horn = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.55, 6), goldMat), 1.06);
      horn.position.set(dir * 0.9, 4.02, 0.22);
      horn.rotation.z = -dir * 0.55;
      g.add(horn);
    });

    // Articulated Left Arm + Gripping Fist + Blazing Onibi Flame Orb
    leftArm.position.set(-1.62, 2.05, 0.25);
    const lUpper = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 1.15, 7), skinMat), 1.06);
    lUpper.position.set(0, -0.35, 0.1);
    leftArm.add(lUpper);
    const lGaunt = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), armorMat), 1.06);
    lGaunt.position.set(0, -0.88, 0.28);
    leftArm.add(lGaunt);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), wcMat(0xff8442, { emissive: 0xff4511, emissiveIntensity: 1.3, noPaper: true }));
    orb.position.set(0, -0.45, 0.72);
    leftArm.add(orb);
    g.add(leftArm);

    // Articulated Right Arm + Studded Giant Iron Kanabo!
    rightArm.position.set(1.62, 2.05, 0.25);
    const rUpper = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 1.15, 7), skinMat), 1.06);
    rUpper.position.set(0, -0.35, 0.1);
    rightArm.add(rUpper);
    const rGaunt = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), armorMat), 1.06);
    rGaunt.position.set(0, -0.88, 0.28);
    rightArm.add(rGaunt);

    const kanabo = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 2.85, 8), wcMat(0x2d303d)), 1.05);
    kanabo.position.set(0, 0.65, 0.65);
    kanabo.rotation.x = 0.45;
    rightArm.add(kanabo);
    // Gold studs on Shuten-Doji's giant kanabo
    for (let s = 0; s < 3; s++) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.36 + s * 0.05, 0.36 + s * 0.05, 0.14, 8), goldMat);
      band.position.set(0, 0.35 + s * 0.62, 0.52 + s * 0.28);
      band.rotation.x = 0.45;
      rightArm.add(band);
    }
    g.add(rightArm);
  }

  g.scale.setScalar(bossDef.scale || 1.5);
  return { root: g, leftArm, rightArm, core };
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

  // Vermilion silk shrine cushion (座布団)
  const cushion = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 2.6), redMat), 1.04);
  cushion.position.y = 0.18;
  g.add(cushion);

  // Seated fluffy fox body
  const body = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.96, 1.35, 9), whiteMat), 1.05);
  body.position.y = 1.02;
  body.castShadow = true;
  g.add(body);

  // Red sacred collar & golden shrine bell (鈴)
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.12, 6, 14), redMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.62;
  g.add(collar);

  const bell = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), goldMat), 1.08);
  bell.position.set(0, 1.5, 0.78);
  g.add(bell);

  // Adorable Fox Head
  const head = addInkOutline(new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 0), whiteMat), 1.05);
  head.position.set(0, 2.24, 0.16);
  head.castShadow = true;
  g.add(head);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.65, 4), whiteMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 2.1, 0.95);
  g.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), wcMat(0x282230, { noPaper: true }));
  nose.position.set(0, 2.1, 1.28);
  g.add(nose);

  [-0.28, 0.28].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.08), redMat);
    eye.position.set(x, 2.3, 0.84);
    eye.rotation.z = x < 0 ? -0.18 : 0.18;
    g.add(eye);

    const ear = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.88, 4), whiteMat), 1.06);
    ear.position.set(x * 1.65, 3.05, 0.14);
    ear.rotation.z = x < 0 ? 0.24 : -0.24;
    g.add(ear);

    const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 4), redMat);
    earIn.position.set(x * 1.65, 3.02, 0.24);
    earIn.rotation.z = x < 0 ? 0.24 : -0.24;
    g.add(earIn);
  });

  // 3 Fluffy Swaying Spirit Tails (三尾)
  const tails = [];
  [-0.55, 0, 0.55].forEach((a, idx) => {
    const tail = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.38, 2.0, 6), idx === 1 ? whiteMat : wcMat(0xfff1f5)), 1.05);
    tail.position.set(Math.sin(a) * 1.1, 1.35, -0.95);
    tail.rotation.z = -a * 1.2;
    tail.rotation.x = -0.5;
    g.add(tail);
    tails.push({ mesh: tail, baseZ: -a * 1.2, phase: idx * 1.1 });
  });

  g.visible = false;
  return { root: g, tails, happyTimer: 0 };
}

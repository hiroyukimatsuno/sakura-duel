import * as THREE from 'three';

export const ARENA_RADIUS = 19;

let _gradientTex = null;
let _paperTex = null;
let _contactShadowTex = null;
let _brushSlashTex = null;
let _groundCrackTex = null;
let _hakamaTex = null;
let _tigerTex = null;
const _haoriTexCache = {};

export function getWatercolorGradient() {
  if (_gradientTex) return _gradientTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 1;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 64, 0);
  g.addColorStop(0.0, '#625d78');
  g.addColorStop(0.3, '#8883a0');
  g.addColorStop(0.35, '#bab5c9');
  g.addColorStop(0.66, '#dedae4');
  g.addColorStop(0.71, '#f7f2ea');
  g.addColorStop(1.0, '#ffffff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 1);

  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  _gradientTex = tex;
  return tex;
}

export function getPaperTexture() {
  if (_paperTex) return _paperTex;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8f4ed';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 48; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 14 + Math.random() * 44;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const dark = Math.random() > 0.5;
    g.addColorStop(0, dark ? 'rgba(170,158,145,0.16)' : 'rgba(255,252,246,0.2)');
    g.addColorStop(1, 'rgba(248,244,237,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(120,108,95,0.065)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 7, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  _paperTex = tex;
  return tex;
}

export function getContactShadowTexture() {
  if (_contactShadowTex) return _contactShadowTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0, 'rgba(24, 18, 36, 0.58)');
  g.addColorStop(0.55, 'rgba(24, 18, 36, 0.28)');
  g.addColorStop(1, 'rgba(24, 18, 36, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  _contactShadowTex = tex;
  return tex;
}

export function createContactShadow(radius = 1.0) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2.2, radius * 2.2),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.025;
  return m;
}

export function getBrushSlashTexture() {
  if (_brushSlashTex) return _brushSlashTex;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Sweeping sumi-e dry-brush crescent arc!
  const cx = 128;
  const cy = 128;
  for (let stroke = 0; stroke < 5; stroke++) {
    const r = 74 + stroke * 10;
    const width = 20 - stroke * 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI * 0.44, Math.PI * 0.44);
    ctx.strokeStyle = stroke === 2 ? 'rgba(255,255,255,0.95)' : `rgba(255,245,250,${0.65 - stroke * 0.1})`;
    ctx.lineWidth = Math.max(3, width);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // Ink splatter droplets along the outer arc
  for (let i = 0; i < 22; i++) {
    const a = (Math.random() - 0.5) * Math.PI * 0.92;
    const r = 82 + Math.random() * 40;
    ctx.fillStyle = 'rgba(255, 250, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2 + Math.random() * 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  _brushSlashTex = tex;
  return tex;
}

export function getGroundCrackTexture() {
  if (_groundCrackTex) return _groundCrackTex;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cx = 128;
  const cy = 128;
  // Soft sumi-ink crater center
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 92);
  g.addColorStop(0, 'rgba(26, 20, 36, 0.55)');
  g.addColorStop(0.45, 'rgba(26, 20, 36, 0.18)');
  g.addColorStop(1, 'rgba(26, 20, 36, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.fill();

  // Jagged radial sumi-ink fracture lines
  ctx.strokeStyle = 'rgba(26, 20, 38, 0.85)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const baseA = (i / 9) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
    ctx.lineWidth = 2.5 + Math.random() * 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    let r = 0;
    let a = baseA;
    for (let step = 0; step < 4; step++) {
      r += 20 + Math.random() * 14;
      a += (Math.random() - 0.5) * 0.28;
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  _groundCrackTex = tex;
  return tex;
}

export function getHaoriTexture(colorHex, starry = false) {
  const key = `${colorHex}_${starry}`;
  if (_haoriTexCache[key]) return _haoriTexCache[key];

  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const col = new THREE.Color(colorHex);
  const darkCol = col.clone().multiplyScalar(0.68);
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, `#${col.getHexString()}`);
  g.addColorStop(1, `#${darkCol.getHexString()}`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Hand-painted golden cloud swirls (雲紋) & Sakura petals on the haori!
  ctx.strokeStyle = 'rgba(245, 212, 138, 0.45)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const x = 36 + (i % 3) * 92;
    const y = 48 + Math.floor(i / 3) * 115;
    ctx.beginPath();
    ctx.arc(x, y, 22, Math.PI * 0.8, Math.PI * 2.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 22, y + 6, 15, Math.PI * 1.1, Math.PI * 2.3);
    ctx.stroke();
  }

  // Painted sakura blossoms / gold stars
  const count = starry ? 18 : 10;
  for (let i = 0; i < count; i++) {
    const x = 20 + ((i * 67) % 216);
    const y = 24 + ((i * 53) % 196);
    if (starry) {
      ctx.fillStyle = i % 2 === 0 ? '#ffe89e' : '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(x, y);
      for (let p = 0; p < 5; p++) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.fillStyle = 'rgba(255, 218, 230, 0.82)';
        ctx.beginPath();
        ctx.ellipse(0, -8, 4.2, 7.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f5cc7a';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Gold woven hem band
  ctx.fillStyle = '#ebc686';
  ctx.fillRect(0, size - 22, size, 12);
  ctx.fillStyle = '#2d2438';
  ctx.fillRect(0, size - 10, size, 10);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _haoriTexCache[key] = tex;
  return tex;
}

export function getHakamaTexture() {
  if (_hakamaTex) return _hakamaTex;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2b3a59';
  ctx.fillRect(0, 0, size, size);

  // Vertical pleated indigo watercolor folds
  for (let x = 0; x < size; x += 16) {
    const g = ctx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, '#1e2840');
    g.addColorStop(0.35, '#3b4e75');
    g.addColorStop(1, '#263452');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 16, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _hakamaTex = tex;
  return tex;
}

export function getTigerTexture() {
  if (_tigerTex) return _tigerTex;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#edb54c';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#2b2028';
  for (let y = 16; y < size; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(size * 0.45, y + 18, size, y - 6);
    ctx.lineTo(size, y + 10);
    ctx.quadraticCurveTo(size * 0.45, y + 32, 0, y + 14);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _tigerTex = tex;
  return tex;
}

function createShojiWallTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Warm cream shikkui plaster + backlit shoji lattice upper window
  ctx.fillStyle = '#ebe3d5';
  ctx.fillRect(0, 0, size, size);

  // Dark cedar wainscot base
  ctx.fillStyle = '#57423a';
  ctx.fillRect(0, 178, size, 78);

  // Warm glowing shoji window panel
  const glow = ctx.createLinearGradient(0, 32, 0, 152);
  glow.addColorStop(0, '#ffe8b8');
  glow.addColorStop(1, '#f5d293');
  ctx.fillStyle = glow;
  ctx.fillRect(22, 32, 212, 124);

  // Crisp cedar shoji lattice muntins
  ctx.strokeStyle = '#4a3630';
  ctx.lineWidth = 6;
  ctx.strokeRect(22, 32, 212, 124);
  ctx.lineWidth = 3;
  for (let x = 57; x < 230; x += 35) {
    ctx.beginPath();
    ctx.moveTo(x, 32);
    ctx.lineTo(x, 156);
    ctx.stroke();
  }
  for (let y = 63; y < 154; y += 31) {
    ctx.beginPath();
    ctx.moveTo(22, y);
    ctx.lineTo(234, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSakuraCurtainTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Hanging weeping sakura vine strands with soft watercolor petals
  for (let s = 0; s < 7; s++) {
    const x0 = 24 + s * 34;
    const len = 140 + ((s * 47) % 105);
    ctx.strokeStyle = 'rgba(110, 72, 78, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.quadraticCurveTo(x0 + (s % 2 === 0 ? 10 : -10), len * 0.5, x0, len);
    ctx.stroke();

    for (let y = 12; y < len; y += 16) {
      const px = x0 + (Math.random() - 0.5) * 16;
      const r = 8 + Math.random() * 7;
      ctx.fillStyle = y % 32 === 0 ? 'rgba(255, 224, 236, 0.92)' : 'rgba(247, 162, 190, 0.88)';
      ctx.beginPath();
      ctx.arc(px, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function wcMat(color, opts = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getWatercolorGradient(),
    map: opts.map !== undefined ? opts.map : (opts.noPaper ? null : getPaperTexture()),
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
}

const _inkOutlineMat = new THREE.MeshBasicMaterial({
  color: 0x221b2e,
  side: THREE.BackSide,
});

export function addInkOutline(mesh, scale = 1.06) {
  const outline = new THREE.Mesh(mesh.geometry, _inkOutlineMat);
  outline.scale.setScalar(scale);
  mesh.add(outline);
  return mesh;
}

function createSkyDomeTexture() {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0.0, '#1d2647');
  sky.addColorStop(0.28, '#363b66');
  sky.addColorStop(0.52, '#6b537a');
  sky.addColorStop(0.7, '#c77d8a');
  sky.addColorStop(0.84, '#f0b18e');
  sky.addColorStop(1.0, '#2b283d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 52; i++) {
    const x = Math.random() * w;
    const y = h * (0.28 + Math.random() * 0.45);
    const rx = 50 + Math.random() * 140;
    const ry = 14 + Math.random() * 34;
    const g = ctx.createRadialGradient(x, y, 4, x, y, rx);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(255, 224, 212, 0.22)' : 'rgba(247, 178, 198, 0.18)');
    g.addColorStop(1, 'rgba(255, 224, 212, 0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const moonX = w * 0.5;
  const moonY = h * 0.42;
  const halo = ctx.createRadialGradient(moonX, moonY, 16, moonX, moonY, 140);
  halo.addColorStop(0, 'rgba(255, 248, 220, 0.94)');
  halo.addColorStop(0.32, 'rgba(255, 232, 184, 0.45)');
  halo.addColorStop(1, 'rgba(255, 210, 175, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 140, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff9e6';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 36, 0, Math.PI * 2);
  ctx.fill();

  const mountainLayers = [
    { yBase: h * 0.78, amp: 58, freq: 0.008, color: 'rgba(64, 56, 86, 0.62)' },
    { yBase: h * 0.82, amp: 42, freq: 0.013, color: 'rgba(42, 38, 62, 0.82)' },
  ];
  mountainLayers.forEach((layer, idx) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const n =
        Math.sin(x * layer.freq + idx * 2.1) * layer.amp +
        Math.sin(x * layer.freq * 2.3 + 1.2) * (layer.amp * 0.42);
      ctx.lineTo(x, layer.yBase - Math.abs(n));
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = layer.color;
    ctx.fill();
  });

  for (let i = 0; i < 120; i++) {
    const sx = Math.random() * w;
    const sy = Math.random() * (h * 0.46);
    ctx.fillStyle = `rgba(255, 245, 220, ${0.28 + Math.random() * 0.65})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 0.9 + Math.random() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShrineFloorTexture() {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  const base = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
  base.addColorStop(0, '#cdc5b8');
  base.addColorStop(0.55, '#ada7a0');
  base.addColorStop(0.86, '#84888f');
  base.addColorStop(1.0, '#5e666e');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  const washColors = [
    'rgba(102, 142, 114, 0.17)',
    'rgba(182, 156, 124, 0.15)',
    'rgba(92, 102, 136, 0.15)',
    'rgba(244, 180, 198, 0.14)',
  ];
  for (let i = 0; i < 72; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.random() * 470;
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    const r = 36 + Math.random() * 90;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, washColors[i % washColors.length]);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm lantern light pools around the perimeter
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const lx = cx + Math.sin(a) * 448;
    const ly = cy + Math.cos(a) * 448;
    const lg = ctx.createRadialGradient(lx, ly, 8, lx, ly, 88);
    lg.addColorStop(0, 'rgba(255, 214, 138, 0.34)');
    lg.addColorStop(1, 'rgba(255, 214, 138, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 88, 0, Math.PI * 2);
    ctx.fill();
  }

  const rings = [
    { r0: 90, r1: 175, segs: 16 },
    { r0: 175, r1: 270, segs: 24 },
    { r0: 270, r1: 365, segs: 32 },
    { r0: 365, r1: 455, segs: 40 },
  ];
  rings.forEach((ring, rIdx) => {
    const step = (Math.PI * 2) / ring.segs;
    for (let i = 0; i < ring.segs; i++) {
      const a0 = i * step + (rIdx % 2) * (step * 0.5);
      const a1 = a0 + step;
      const shade = ((i * 29 + rIdx * 17) % 9) - 4;
      ctx.beginPath();
      ctx.arc(cx, cy, ring.r1, a0, a1);
      ctx.arc(cx, cy, ring.r0, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = `rgba(${170 + shade * 4}, ${162 + shade * 3}, ${154 + shade * 3}, 0.25)`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(46, 42, 56, 0.36)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
  });

  ctx.beginPath();
  ctx.arc(cx, cy, 442, 0, Math.PI * 2);
  ctx.strokeStyle = '#c94338';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 456, 0, Math.PI * 2);
  ctx.strokeStyle = '#e6bd73';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 428, 0, Math.PI * 2);
  ctx.strokeStyle = '#e6bd73';
  ctx.lineWidth = 3;
  ctx.stroke();

  const waveCount = 48;
  for (let i = 0; i < waveCount; i++) {
    const a = (i / waveCount) * Math.PI * 2;
    const x = cx + Math.cos(a) * 412;
    const y = cy + Math.sin(a) * 412;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.PI / 2);
    ctx.strokeStyle = 'rgba(235, 198, 134, 0.68)';
    ctx.lineWidth = 2;
    [8, 14].forEach((rad) => {
      ctx.beginPath();
      ctx.arc(0, 0, rad, Math.PI, 0);
      ctx.stroke();
    });
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(217, 72, 59, 0.14)';
  ctx.fill();
  ctx.strokeStyle = '#d9483b';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 76, 0, Math.PI * 2);
  ctx.strokeStyle = '#e8c27a';
  ctx.lineWidth = 3;
  ctx.stroke();

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = 'rgba(247, 168, 190, 0.68)';
    ctx.strokeStyle = '#c94338';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(22, -32, 16, -58);
    ctx.lineTo(0, -48);
    ctx.lineTo(-16, -58);
    ctx.quadraticCurveTo(-22, -32, 0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < 260; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = 30 + Math.random() * 440;
    const px = cx + Math.cos(a) * d;
    const py = cy + Math.sin(a) * d;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.random() * Math.PI * 2);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 224, 234, 0.74)' : 'rgba(245, 162, 188, 0.7)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createSakuraRuneTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = '#ebc686';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 215, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(247, 168, 190, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 186, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const x = cx + Math.cos(a) * 200;
    const y = cy + Math.sin(a) * 200;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = '#f9c2d3';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTelegraphDiscTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 240);
  grad.addColorStop(0, 'rgba(217, 72, 59, 0.12)');
  grad.addColorStop(0.76, 'rgba(217, 72, 59, 0.36)');
  grad.addColorStop(1, 'rgba(217, 72, 59, 0.68)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2 - 0.08;
    const a1 = a0 + 0.16;
    ctx.beginPath();
    ctx.arc(cx, cy, 224, a0, a1);
    ctx.arc(cx, cy, 118, a1, a0, true);
    ctx.closePath();
    ctx.fillStyle = 'rgba(247, 168, 190, 0.45)';
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.strokeStyle = '#ff8a65';
  ctx.lineWidth = 12;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createToriiPlaqueTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#221c2e';
  ctx.fillRect(0, 0, 128, 192);
  ctx.strokeStyle = '#ebc686';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 112, 176);

  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 54px "Shippori Mincho", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('桜', 64, 68);
  ctx.fillText('夜', 64, 130);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMoonbeamTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255, 244, 214, 0.24)');
  g.addColorStop(0.55, 'rgba(247, 196, 216, 0.1)');
  g.addColorStop(1, 'rgba(247, 196, 216, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);

  const hMask = ctx.createLinearGradient(0, 0, 128, 0);
  hMask.addColorStop(0, 'rgba(0,0,0,0)');
  hMask.addColorStop(0.5, 'rgba(0,0,0,1)');
  hMask.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = hMask;
  ctx.fillRect(0, 0, 128, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShrineMistTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = 256;
  const cy = 256;
  ctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r = 200 + Math.sin(i * 2.3) * 18;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    const g = ctx.createRadialGradient(x, y, 8, x, y, 68);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(255, 232, 240, 0.18)' : 'rgba(210, 200, 235, 0.16)');
    g.addColorStop(1, 'rgba(255, 232, 240, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 68, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createChochinTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#e35542');
  g.addColorStop(0.5, '#ff946b');
  g.addColorStop(1, '#d14132');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = 'rgba(42, 20, 20, 0.42)';
  ctx.lineWidth = 3;
  for (let y = 16; y < 128; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSakuraTree(curtainTex, scale = 1.0) {
  const tree = new THREE.Group();
  const barkMat = wcMat(0x4f3d3b);

  const trunk1 = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.78, 3.6, 7), barkMat), 1.04);
  trunk1.position.set(0, 1.8, 0);
  trunk1.rotation.z = 0.08;
  trunk1.castShadow = true;
  tree.add(trunk1);

  const trunk2 = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 2.8, 7), barkMat), 1.04);
  trunk2.position.set(-0.35, 4.4, 0.2);
  trunk2.rotation.z = 0.22;
  trunk2.castShadow = true;
  tree.add(trunk2);

  const branches = [
    { pos: [1.3, 4.6, 0.4], rot: [0.2, 0, -0.78], len: 3.4 },
    { pos: [-1.5, 5.2, -0.3], rot: [-0.15, 0, 0.72], len: 3.2 },
    { pos: [0.2, 5.6, 1.2], rot: [0.7, 0, 0.1], len: 2.8 },
  ];
  branches.forEach((b) => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, b.len, 6), barkMat);
    br.position.set(...b.pos);
    br.rotation.set(...b.rot);
    tree.add(br);
  });

  const blossomShades = [0xfaccd9, 0xf5a3bc, 0xffe4ec, 0xed87a8];
  const clusters = [
    [0, 6.8, 0, 2.5],
    [2.3, 5.8, 0.8, 2.1],
    [-2.4, 6.1, -0.4, 2.2],
    [0.5, 6.3, 2.1, 1.9],
    [-1.1, 7.6, 0.9, 1.8],
    [1.6, 7.3, -1.1, 1.7],
  ];
  clusters.forEach(([x, y, z, r], idx) => {
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 1),
      wcMat(blossomShades[idx % blossomShades.length], { emissive: 0x6b283f, emissiveIntensity: 0.16 })
    );
    puff.scale.set(1.18, 0.68, 1.18);
    puff.position.set(x, y, z);
    puff.castShadow = true;
    tree.add(puff);
  });

  // Cascading weeping sakura blossom curtains hanging from the boughs!
  const curtainMat = new THREE.MeshBasicMaterial({
    map: curtainTex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const curtainSpots = [
    [2.4, 4.3, 1.2, 0.2],
    [-2.4, 4.5, 0.5, -0.3],
    [0.4, 4.6, 2.2, 0.0],
    [1.2, 4.9, -1.2, 0.8],
  ];
  curtainSpots.forEach(([x, y, z, ry]) => {
    const cMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), curtainMat);
    cMesh.position.set(x, y, z);
    cMesh.rotation.y = ry;
    tree.add(cMesh);
  });

  tree.scale.setScalar(scale);
  return tree;
}

function buildStoneLantern() {
  const g = new THREE.Group();
  const stone = wcMat(0x8c8a88);
  const mossStone = wcMat(0x747d72);

  const base = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.82, 0.45, 6), mossStone), 1.04);
  base.position.y = 0.22;
  g.add(base);

  const post = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 1.9, 6), stone), 1.04);
  post.position.y = 1.35;
  post.castShadow = true;
  g.add(post);

  const platform = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.48, 0.35, 6), stone), 1.04);
  platform.position.y = 2.45;
  g.add(platform);

  const fireBox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.72, 6),
    new THREE.MeshBasicMaterial({ color: 0xffe4a3 })
  );
  fireBox.position.y = 2.98;
  g.add(fireBox);

  const roof = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(1.12, 0.72, 6), mossStone), 1.04);
  roof.position.y = 3.62;
  roof.castShadow = true;
  g.add(roof);

  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), stone);
  finial.position.y = 4.05;
  g.add(finial);

  return { group: g, fireBox };
}

export function buildShrineStage(scene) {
  const group = new THREE.Group();
  const lanterns = [];
  const chochins = [];
  const shides = [];

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(96, 32, 20),
    new THREE.MeshBasicMaterial({ map: createSkyDomeTexture(), side: THREE.BackSide, fog: false })
  );
  scene.add(skyDome);

  const floorTex = createShrineFloorTexture();
  const floorGeo = new THREE.CylinderGeometry(ARENA_RADIUS + 2.2, ARENA_RADIUS + 2.8, 1.4, 48);
  const floorSide = wcMat(0x524c54);
  const floorTop = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const floor = new THREE.Mesh(floorGeo, [floorSide, floorTop, floorSide]);
  floor.position.y = -0.7;
  floor.receiveShadow = true;
  group.add(floor);

  const titleRune = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 5.2),
    new THREE.MeshBasicMaterial({ map: createSakuraRuneTexture(), transparent: true, opacity: 0.92, depthWrite: false })
  );
  titleRune.rotation.x = -Math.PI / 2;
  titleRune.position.set(-2.3, 0.03, -11.5);
  group.add(titleRune);

  const vermilionMat = wcMat(0xc43c31);
  const darkWoodMat = wcMat(0x4a3832);
  const shojiWallMat = wcMat(0xffffff, { map: createShojiWallTexture() });
  const chochinTex = createChochinTexture();
  const curtainTex = createSakuraCurtainTexture();

  const fenceSegs = 28;
  for (let i = 0; i < fenceSegs; i++) {
    const a = (i / fenceSegs) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.28 && Math.cos(a) < -0.8) continue;

    const r = ARENA_RADIUS + 1.1;
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;

    const curb = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.85, 0.95), wcMat(0x7e8085));
    curb.position.set(x, 0.42, z);
    curb.rotation.y = a;
    curb.receiveShadow = true;
    group.add(curb);

    const railTop = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.22, 0.28), vermilionMat);
    railTop.position.set(x, 1.85, z);
    railTop.rotation.y = a;
    group.add(railTop);

    const railMid = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.16, 0.22), vermilionMat);
    railMid.position.set(x, 1.25, z);
    railMid.rotation.y = a;
    group.add(railMid);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.2, 0.32), vermilionMat);
    post.position.set(x, 1.1, z);
    post.rotation.y = a;
    group.add(post);

    const vr = ARENA_RADIUS + 3.8;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.4, 3.6), darkWoodMat);
    deck.position.set(Math.sin(a) * vr, 1.2, Math.cos(a) * vr);
    deck.rotation.y = a;
    deck.receiveShadow = true;
    group.add(deck);

    // Backlit Shoji Lattice & Shikkui Shrine Corridor Walls + Tiled Eaves
    // Keep southern camera sightline (+Z) completely open so foreground roofs never occlude the hero!
    if (i % 2 === 0 && Math.cos(a) < 0.35) {
      const wr = ARENA_RADIUS + 6.4;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.6, 0.8), shojiWallMat);
      wall.position.set(Math.sin(a) * wr, 4.1, Math.cos(a) * wr);
      wall.rotation.y = a;
      group.add(wall);

      const eave = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.85, 3.4), wcMat(0x3a4054));
      eave.position.set(Math.sin(a) * (wr - 0.8), 6.55, Math.cos(a) * (wr - 0.8));
      eave.rotation.y = a;
      eave.rotation.x = 0.22;
      group.add(eave);
    }
  }

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const r = ARENA_RADIUS + 0.5;
    const px = Math.sin(a) * r;
    const pz = Math.cos(a) * r;

    const lan = buildStoneLantern();
    lan.group.position.set(px, 0, pz);
    lan.group.rotation.y = a;
    group.add(lan.group);
    lanterns.push({ fireBox: lan.fireBox, phase: i * 1.1 });

    const ch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 1.05, 10),
      new THREE.MeshBasicMaterial({ map: chochinTex })
    );
    ch.position.set(Math.sin(a) * (r - 0.9), 4.2, Math.cos(a) * (r - 0.9));
    group.add(ch);
    chochins.push({ mesh: ch, phase: i * 0.85 });
  }

  const treeSpots = [
    { x: -10.5, z: -16.8, s: 1.38 },
    { x: 10.8, z: -16.8, s: 1.42 },
    { x: -22.2, z: -2.0, s: 1.25 },
    { x: 22.2, z: -2.0, s: 1.3 },
  ];
  treeSpots.forEach((t, idx) => {
    const tree = buildSakuraTree(curtainTex, t.s);
    tree.position.set(t.x, 0, t.z);
    tree.rotation.y = idx * 1.4;
    group.add(tree);
  });

  // Grand Vermilion Torii Gate with Gold Brackets
  const torii = new THREE.Group();
  torii.position.set(0, 0, -(ARENA_RADIUS + 0.9));
  const goldTrim = wcMat(0xf0c975);

  [-4.4, 4.4].forEach((x) => {
    const base = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.92, 1.1, 8), wcMat(0x2d2936)), 1.04);
    base.position.set(x, 0.55, 0);
    torii.add(base);

    const col = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.64, 9.6, 10), vermilionMat), 1.03);
    col.position.set(x, 5.4, 0);
    col.castShadow = true;
    torii.add(col);

    // Gold metal collar bands on pillars
    [1.3, 8.2].forEach((y) => {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.24, 10), goldTrim);
      collar.position.set(x, y, 0);
      torii.add(collar);
    });
  });

  const nuki = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.72, 0.68), vermilionMat), 1.03);
  nuki.position.set(0, 8.2, 0);
  torii.add(nuki);

  const shimaki = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.68, 0.95), vermilionMat);
  shimaki.position.set(0, 10.1, 0);
  torii.add(shimaki);

  const kasagi = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.62, 1.25), wcMat(0x2c2838)), 1.03);
  kasagi.position.set(0, 10.68, 0);
  torii.add(kasagi);

  [-7.2, 7.2].forEach((x) => {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.52, 1.22), wcMat(0x2c2838));
    tip.position.set(x, 10.95, 0);
    tip.rotation.z = x > 0 ? 0.32 : -0.32;
    torii.add(tip);
  });

  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 1.95, 0.34),
    wcMat(0xffffff, { map: createToriiPlaqueTexture() })
  );
  plaque.position.set(0, 9.15, 0.25);
  torii.add(plaque);

  const plaqueRim = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.12, 0.26), goldTrim);
  plaqueRim.position.set(0, 9.15, 0.2);
  torii.add(plaqueRim);

  const rope = addInkOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 8.6, 8), wcMat(0xd4b679)), 1.04);
  rope.rotation.z = Math.PI / 2;
  rope.position.set(0, 7.45, 0.45);
  torii.add(rope);

  [-2.6, -1.3, 0, 1.3, 2.6].forEach((x, idx) => {
    const shide = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.1, 0.06), wcMat(0xfaf5eb, { noPaper: true }));
    shide.position.set(x, 6.72, 0.48);
    torii.add(shide);
    shides.push({ mesh: shide, phase: idx * 0.9 });
  });

  const gateBars = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 7.6, 6),
      wcMat(0xf2c97d, { emissive: 0xe69f3c, emissiveIntensity: 0.75, transparent: true, opacity: 0.82 })
    );
    pillar.position.set(i * 1.15, 3.8, 0);
    gateBars.add(pillar);
  }
  [-2.4, 0, 2.4].forEach((x) => {
    const ofuda = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 1.65, 0.08),
      wcMat(0xfff7e6, { emissive: 0xffc866, emissiveIntensity: 0.65 })
    );
    ofuda.position.set(x, 3.9, 0.12);
    gateBars.add(ofuda);
  });
  torii.add(gateBars);
  group.add(torii);

  // Fox-Spirit Spectators (2 dense rows along the wooden shrine veranda!)
  const specCount = 128;
  const specBody = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.44, 0.76, 7), wcMat(0xffffff), specCount);
  const specHead = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.36, 0), wcMat(0xfaf4e8), specCount);
  const specData = [];
  const dummy = new THREE.Object3D();
  const kimonoPalette = [0xc94338, 0x3b5978, 0xd98fa6, 0x567a64, 0x7b568a, 0xd49c48];

  let placed = 0;
  for (let row = 0; row < 2; row++) {
    const vr = ARENA_RADIUS + 3.0 + row * 1.6;
    const baseY = 2.35 + row * 0.45;
    for (let i = 0; i < 64 && placed < specCount; i++) {
      const a = (i / 64) * Math.PI * 2 + row * 0.05;
      if (Math.abs(Math.sin(a)) < 0.34 && Math.cos(a) < -0.72) continue;
      const x = Math.sin(a) * vr;
      const z = Math.cos(a) * vr;
      specBody.setColorAt(placed, new THREE.Color(kimonoPalette[placed % kimonoPalette.length]));
      specHead.setColorAt(placed, new THREE.Color(placed % 4 === 0 ? 0xf5d6a7 : 0xfaf4e8));
      specData.push({ x, baseY, z, rotY: a + Math.PI, phase: Math.random() * Math.PI * 2 });
      placed++;
    }
  }
  specBody.count = placed;
  specHead.count = placed;
  if (specBody.instanceColor) specBody.instanceColor.needsUpdate = true;
  if (specHead.instanceColor) specHead.instanceColor.needsUpdate = true;
  group.add(specBody);
  group.add(specHead);

  // 280 Drifting 3D Watercolor Sakura Petals
  const petalCount = 280;
  const petals = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.28, 0.18),
    new THREE.MeshBasicMaterial({ color: 0xffc6d9, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
    petalCount
  );
  const petalData = [];
  for (let i = 0; i < petalCount; i++) {
    petalData.push({
      x: (Math.random() - 0.5) * 44,
      y: 0.5 + Math.random() * 14,
      z: (Math.random() - 0.5) * 44,
      vx: 0.6 + Math.random() * 0.9,
      vy: -(0.55 + Math.random() * 0.75),
      vz: 0.25 + Math.random() * 0.6,
      rx: Math.random() * Math.PI,
      ry: Math.random() * Math.PI,
      spin: 1.5 + Math.random() * 2.5,
      phase: Math.random() * Math.PI * 2,
    });
  }
  group.add(petals);

  // 48 Rising Warm Firefly Spirit Embers (蛍火)
  const fireflyCount = 48;
  const fireflies = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshBasicMaterial({ color: 0xffe49e, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending }),
    fireflyCount
  );
  const ffData = [];
  for (let i = 0; i < fireflyCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = ARENA_RADIUS - 1.5 + Math.random() * 4;
    ffData.push({
      x: Math.sin(a) * r,
      y: 0.5 + Math.random() * 7.5,
      z: Math.cos(a) * r,
      vy: 0.45 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
    });
  }
  group.add(fireflies);

  // Soft Twilight Moonbeam Light Shafts slanting down through the Torii & Sakura!
  const beamMat = new THREE.MeshBasicMaterial({
    map: createMoonbeamTexture(),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beams = [];
  [
    { x: -3.2, y: 8.5, z: -14.5, rz: 0.18, s: 1.1 },
    { x: 0.6, y: 9.2, z: -16.0, rz: 0.14, s: 1.35 },
    { x: 4.5, y: 8.2, z: -13.5, rz: 0.2, s: 0.95 },
  ].forEach((b, idx) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5.5 * b.s, 17), beamMat);
    m.position.set(b.x, b.y, b.z);
    m.rotation.z = b.rz;
    group.add(m);
    beams.push({ mesh: m, phase: idx * 1.4 });
  });

  // Slowly drifting Watercolor Mountain Mist Ring around the shrine perimeter
  const mistRing = new THREE.Mesh(
    new THREE.PlaneGeometry((ARENA_RADIUS + 4.5) * 2, (ARENA_RADIUS + 4.5) * 2),
    new THREE.MeshBasicMaterial({
      map: createShrineMistTexture(),
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    })
  );
  mistRing.rotation.x = -Math.PI / 2;
  mistRing.position.y = 0.22;
  group.add(mistRing);

  // Festive String Lantern Garlands (1 InstancedMesh = 1 draw call!) along the shrine veranda eaves
  const garlandCount = 36;
  const garlandMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.28, 7, 6),
    new THREE.MeshBasicMaterial({ color: 0xffd28a }),
    garlandCount
  );
  let gPlaced = 0;
  for (let i = 0; i < garlandCount; i++) {
    const a = (i / garlandCount) * Math.PI * 2;
    if (Math.cos(a) > 0.35 || (Math.abs(Math.sin(a)) < 0.26 && Math.cos(a) < -0.8)) continue;
    const gr = ARENA_RADIUS + 4.6;
    const sag = Math.abs(Math.sin(i * 1.5)) * 0.45;
    dummy.position.set(Math.sin(a) * gr, 5.15 - sag, Math.cos(a) * gr);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.95, 1.25, 0.95);
    dummy.updateMatrix();
    garlandMesh.setMatrixAt(gPlaced, dummy.matrix);
    garlandMesh.setColorAt(gPlaced, new THREE.Color(i % 2 === 0 ? 0xff9e6b : 0xffe4a3));
    gPlaced++;
  }
  garlandMesh.count = gPlaced;
  garlandMesh.instanceMatrix.needsUpdate = true;
  if (garlandMesh.instanceColor) garlandMesh.instanceColor.needsUpdate = true;
  group.add(garlandMesh);

  scene.add(group);

  return {
    group,
    gateBars,
    titleRune,
    cheerBoost: 0,
    update(time, dt) {
      this.cheerBoost = Math.max(0, this.cheerBoost - dt * 1.4);

      for (const l of lanterns) {
        l.fireBox.scale.setScalar(0.88 + Math.sin(time * 7 + l.phase) * 0.14);
      }
      for (const ch of chochins) {
        ch.mesh.rotation.z = Math.sin(time * 2.1 + ch.phase) * 0.09;
      }
      for (const s of shides) {
        s.mesh.rotation.z = Math.sin(time * 3.4 + s.phase) * 0.14;
      }
      mistRing.rotation.z = time * 0.035;
      for (const b of beams) {
        b.mesh.material.opacity = 0.58 + Math.sin(time * 0.9 + b.phase) * 0.14;
      }

      const amp = 0.09 + this.cheerBoost * 0.44;
      const speed = 3.2 + this.cheerBoost * 8.5;
      for (let i = 0; i < specData.length; i++) {
        const s = specData[i];
        const hop = Math.abs(Math.sin(time * speed + s.phase)) * amp;
        dummy.position.set(s.x, s.baseY + hop, s.z);
        dummy.rotation.set(0, s.rotY, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        specBody.setMatrixAt(i, dummy.matrix);
        dummy.position.set(s.x, s.baseY + 0.58 + hop, s.z);
        dummy.updateMatrix();
        specHead.setMatrixAt(i, dummy.matrix);
      }
      specBody.instanceMatrix.needsUpdate = true;
      specHead.instanceMatrix.needsUpdate = true;

      const windMult = 1 + this.cheerBoost * 2.4;
      for (let i = 0; i < petalData.length; i++) {
        const p = petalData[i];
        p.x += (p.vx + Math.sin(time * 1.4 + p.phase) * 0.45) * windMult * dt;
        p.y += p.vy * dt;
        p.z += (p.vz + Math.cos(time * 1.2 + p.phase) * 0.35) * windMult * dt;
        p.rx += p.spin * dt;
        p.ry += p.spin * 0.8 * dt;
        if (p.y < 0.15) {
          p.y = 13.5 + Math.random() * 2;
          p.x = (Math.random() - 0.5) * 42;
          p.z = (Math.random() - 0.5) * 42;
        }
        if (p.x > 24) p.x = -24;
        if (p.z > 24) p.z = -24;
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(p.rx, p.ry, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        petals.setMatrixAt(i, dummy.matrix);
      }
      petals.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < ffData.length; i++) {
        const f = ffData[i];
        f.y += f.vy * dt;
        if (f.y > 9.5) f.y = 0.4;
        const s = 0.7 + Math.sin(time * 5 + f.phase) * 0.45;
        dummy.position.set(f.x + Math.sin(time * 1.6 + f.phase) * 0.35, f.y, f.z);
        dummy.rotation.set(0, time, 0);
        dummy.scale.setScalar(Math.max(0.2, s));
        dummy.updateMatrix();
        fireflies.setMatrixAt(i, dummy.matrix);
      }
      fireflies.instanceMatrix.needsUpdate = true;
    },
  };
}

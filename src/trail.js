import * as THREE from 'three';

/**
 * Real-time 3D Weapon Ribbon Trail (剣閃リボン軌跡)
 * Tracks the weapon's world-space base & tip each frame and paints a smooth,
 * tapered glowing brush ribbon trailing behind every swing!
 */
export class WeaponRibbonTrail {
  constructor(scene, segments = 14) {
    this.segments = segments;
    this.points = [];
    for (let i = 0; i < segments; i++) {
      this.points.push({ base: new THREE.Vector3(), tip: new THREE.Vector3(), active: false });
    }

    const vertCount = segments * 2;
    this.positions = new Float32Array(vertCount * 3);
    this.colors = new Float32Array(vertCount * 3);

    const indices = [];
    for (let i = 0; i < segments - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }

    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    this.geo.setIndex(indices);

    this.mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);

    this._baseLocal = new THREE.Vector3(0, 0.45, 0);
    this._tipLocal = new THREE.Vector3(0, 2.2, 0);
    this._tmpBase = new THREE.Vector3();
    this._tmpTip = new THREE.Vector3();
    this._col = new THREE.Color(0xf7a8be);
  }

  clear() {
    for (const p of this.points) p.active = false;
    this.mesh.visible = false;
  }

  update(weaponPivot, isSwinging, colorHex = 0xf7a8be) {
    this._col.setHex(colorHex);

    // Shift history down
    for (let i = this.segments - 1; i > 0; i--) {
      this.points[i].base.copy(this.points[i - 1].base);
      this.points[i].tip.copy(this.points[i - 1].tip);
      this.points[i].active = this.points[i - 1].active;
    }

    if (isSwinging && weaponPivot) {
      weaponPivot.updateWorldMatrix(true, false);
      this._tmpBase.copy(this._baseLocal).applyMatrix4(weaponPivot.matrixWorld);
      this._tmpTip.copy(this._tipLocal).applyMatrix4(weaponPivot.matrixWorld);
      this.points[0].base.copy(this._tmpBase);
      this.points[0].tip.copy(this._tmpTip);
      this.points[0].active = true;
    } else {
      this.points[0].active = false;
    }

    let anyActive = false;
    for (let i = 0; i < this.segments; i++) {
      if (this.points[i].active) {
        anyActive = true;
        break;
      }
    }
    this.mesh.visible = anyActive;
    if (!anyActive) return;

    // Find first active point to collapse inactive tail cleanly
    let fallbackBase = this.points[0].base;
    let fallbackTip = this.points[0].tip;
    for (let i = 0; i < this.segments; i++) {
      if (this.points[i].active) {
        fallbackBase = this.points[i].base;
        fallbackTip = this.points[i].tip;
        break;
      }
    }

    for (let i = 0; i < this.segments; i++) {
      const p = this.points[i];
      const b = p.active ? p.base : fallbackBase;
      const t = p.active ? p.tip : fallbackTip;
      const fade = p.active ? Math.pow(1 - i / (this.segments - 1), 1.45) : 0;

      const idx = i * 6;
      this.positions[idx] = b.x;
      this.positions[idx + 1] = b.y;
      this.positions[idx + 2] = b.z;
      this.positions[idx + 3] = t.x;
      this.positions[idx + 4] = t.y;
      this.positions[idx + 5] = t.z;

      this.colors[idx] = this._col.r * fade * 0.45;
      this.colors[idx + 1] = this._col.g * fade * 0.45;
      this.colors[idx + 2] = this._col.b * fade * 0.45;
      this.colors[idx + 3] = this._col.r * fade;
      this.colors[idx + 4] = this._col.g * fade;
      this.colors[idx + 5] = this._col.b * fade;
    }

    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
}

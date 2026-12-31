import * as THREE from 'three';
import {
  ARENA_RADIUS,
  buildColosseum,
  buildHero,
  buildEnemyMesh,
  buildBossMesh,
  buildTelegraphVisuals,
  buildSpiritFoxMesh,
} from './meshes.js';
import { getBrushSlashTexture, getGroundCrackTexture } from './watercolor.js';
import { WatercolorPostFX } from './postfx.js';
import { WeaponRibbonTrail } from './trail.js';
import { BOSSES, BLESSINGS } from './data.js';
import { sound } from './audio.js';

export class CrimsonCrestGame {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.cb = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x3a334f);
    this.scene.fog = new THREE.FogExp2(0x4b405c, 0.0072);

    this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 150);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;

    this._setupLights();
    this.colosseum = buildColosseum(this.scene);
    this.hero = buildHero();
    this.scene.add(this.hero.root);

    this.postFX = new WatercolorPostFX(this.renderer, this.scene, this.camera);
    this.weaponTrail = new WeaponRibbonTrail(this.scene, 14);
    this.radialBlur = 0;
    this.slowMoTimer = 0;
    this.choosingBlessing = false;

    // Orbiting Thunder Cloak orbs (visible when thunder_cloak blessing is active!)
    this.thunderOrbsGroup = new THREE.Group();
    this.thunderOrbsGroup.visible = false;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshBasicMaterial({ color: 0x9cf0ee, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
      );
      orb.position.set(Math.cos(a) * 2.4, 1.15, Math.sin(a) * 2.4);
      this.thunderOrbsGroup.add(orb);
    }
    this.scene.add(this.thunderOrbsGroup);

    this.telegraphVis = buildTelegraphVisuals();
    this.scene.add(this.telegraphVis.group);

    this.spiritFox = buildSpiritFoxMesh();
    this.spiritFox.root.position.set(0.2, 0, -11.6);
    this.spiritFox.root.rotation.y = -0.22;
    this.scene.add(this.spiritFox.root);

    this.vfxGroup = new THREE.Group();
    this.scene.add(this.vfxGroup);
    this.vfxList = [];

    this.enemyGroup = new THREE.Group();
    this.scene.add(this.enemyGroup);
    this.enemies = [];

    this.projectiles = [];
    this.orbs = [];
    this.bossHazards = [];
    this.boss = null;

    // Settings
    this.liteMode = false;
    this.cameraMode = 'action'; // 'action' | 'topdown'
    this.showcaseFocus = 'title'; // 'title' | 'equip' | 'duel'
    this.selectedWeapon = 'hammer';
    this.selectedHelmet = 'default_helm';
    this.selectedCloak = 'crimson_cloak';

    // Game State
    this.state = 'title'; // title | countdown | horde | boss | duel | practice | gameover | victory
    this.mode = 'arena'; // arena | duel | practice
    this.activeBossDef = BOSSES[0];
    this.paused = false;

    this.time = 0;
    this.hitstop = 0;
    this.shake = 0;

    // Input & Buffering
    this.keys = new Set();
    this.touchMove = new THREE.Vector2(0, 0);
    this.gamepadMove = new THREE.Vector2(0, 0);
    this.attackHeld = false;
    this.attackHoldTime = 0;
    this.chargeNotified = false;
    this.attackBuffer = 0;
    this.dodgeBuffer = 0;

    this.resetHeroState();

    this._spawnShowcaseBoss(BOSSES[0]);
    this._setupTitlePose();

    this._onResize = () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.postFX.resize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', this._onResize);

    this._lastFrame = performance.now();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  _setupLights() {
    // Luminous watercolor twilight hemisphere (warm blossom sky + soft wisteria ground)
    const hemi = new THREE.HemisphereLight(0xfff1e8, 0x5d4c6b, 1.38);
    this.scene.add(hemi);

    // Warm moonlight key light with crisp shadows
    const key = new THREE.DirectionalLight(0xfff6e5, 1.48);
    key.position.set(16, 32, 18);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 5;
    key.shadow.camera.far = 85;
    const d = 25;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0008;
    this.scene.add(key);

    // Soft blossom rim light
    const rim = new THREE.DirectionalLight(0xf7b2c8, 0.65);
    rim.position.set(-16, 14, -20);
    this.scene.add(rim);

    // Warm lantern light near the vermilion Torii & hero
    const warmGate = new THREE.PointLight(0xffb266, 2.8, 36, 1.35);
    warmGate.position.set(0, 7, -15);
    this.scene.add(warmGate);

    const warmHero = new THREE.PointLight(0xffdfad, 1.8, 22, 1.4);
    warmHero.position.set(-2.5, 4.5, -8.5);
    this.scene.add(warmHero);
  }

  setLiteMode(val) {
    this.liteMode = val;
    this.renderer.shadowMap.enabled = !val;
    this.renderer.setPixelRatio(val ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  }

  setCameraMode(mode) {
    this.cameraMode = mode;
  }

  setShowcaseFocus(focus) {
    this.showcaseFocus = focus;
    if (this.spiritFox) {
      this.spiritFox.root.visible = focus === 'fox';
    }
    if (this.showcaseBoss && this.state === 'title') {
      this.showcaseBoss.root.visible = focus !== 'fox';
    }
  }

  petSpiritFox() {
    if (!this.spiritFox) return;
    this.spiritFox.happyTimer = 1.4;
    sound.playCounterSuccess(false);
    this._spawnShockwave(this.spiritFox.root.position, 4.2, 0xf7a8be, 0.4);
    this._spawnShards(this.spiritFox.root.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xffd166, 12);
    this.colosseum.cheerBoost = Math.min(1, this.colosseum.cheerBoost + 0.6);
  }

  previewBoss(bossIndex) {
    const def = BOSSES[bossIndex] || BOSSES[0];
    this._spawnShowcaseBoss(def);
  }

  setTouchMove(x, y) {
    this.touchMove.set(x, y);
  }

  setGamepadMove(x, y) {
    this.gamepadMove.set(x, y);
  }

  setWeapon(weaponId, forged = false) {
    this.selectedWeapon = weaponId;
    this.weaponForged = forged;
    this.hero.setWeapon(weaponId, forged);
    this.testComboStep = 0;
  }

  setHelmet(helmetId) {
    this.selectedHelmet = helmetId;
    this.hero.setHelmet(helmetId);
  }

  setCloak(cloakId) {
    this.selectedCloak = cloakId;
    this.hero.setCloak(cloakId);
  }

  resetHeroState() {
    this.hp = 120;
    this.maxHp = 120;
    this.pos = new THREE.Vector3(0, 0, 5);
    this.vel = new THREE.Vector3();
    this.moveVel = new THREE.Vector3();
    this.facing = Math.PI;
    this.targetFacing = Math.PI;
    this.vy = 0;
    this.blinkTimer = 2.5;
    this.attackStyle = 'slash1';

    this.invulnTimer = 0;
    this.dodgeTimer = 0;
    this.dodgeCooldown = 0;
    this.dodgeDir = new THREE.Vector3(0, 0, -1);

    this.attackCooldown = 0;
    this.attackAnimTimer = 0;
    this.attackBuffer = 0;
    this.dodgeBuffer = 0;

    // Weapon-specific states
    this.hammerLandingWindow = 0;
    this.hammerLeaping = false;
    this.hammerSlamTimer = 0;
    this.katanaStep = 0;
    this.katanaWindow = 0;
    this.katanaFullCombos = 0;
    this.bowRapidWindow = 0;
    this.bowRapidCount = 0;
    this.gauntletStep = 0;
    this.gauntletWindow = 0;
    this.gauntletChi = 0;

    // Progression / Scoring
    this.hordeScore = 0;
    this.bossScore = 0;
    this.kills = 0;
    this.xp = 0;
    this.level = 1;
    this.fireLv = 0;
    this.lightningLv = 0;
    this.shadowLv = 0;
    this.tornadoLv = 0;
    this.thunderCloakLv = 0;
    this.soulDrainLv = 0;
    this.attackCounter = 0;
    this.thunderTick = 0;
    this.choosingBlessing = false;
    this.pendingBlessings = 0;
    this.blessingDelay = 0;
    this.blessingsTaken = 0;
    this.lastBlessingAt = -99;
    this.waveAct = 1;
    this.slowMoTimer = 0;
    this.radialBlur = 0;
    if (this.thunderOrbsGroup) this.thunderOrbsGroup.visible = false;
    if (this.weaponTrail) this.weaponTrail.clear();
    this.armorBreakTimer = 0;

    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.recentKillTimestamps = [];
    this.maxKillsIn1s = 0;
    this.lastCause = '';

    this.waveTimer = 45;
    this.spawnTimer = 0;
    this.elapsedBattle = 0;
    this.goldFinisherUsed = false;
    this.perfectDodgeBuff = 0;
    this.perfectDodgeCount = 0;
    this.partsBrokenCount = 0;
    this.feverGauge = 0;
    this.feverTimer = 0;
    this.stepPuffTimer = 0;
  }

  _emitFloatText(worldPos, text, color = '#ffe1a8') {
    if (!this.cb.onFloatText) return;
    const v = worldPos.clone().add(new THREE.Vector3(0, 2.2, 0)).project(this.camera);
    if (v.z > 1) return;
    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
    this.cb.onFloatText(x, y, text, color);
  }

  _spawnShowcaseBoss(bossDef) {
    if (this.showcaseBoss) {
      this.scene.remove(this.showcaseBoss.root);
    }
    this.showcaseBoss = buildBossMesh(bossDef);
    this.showcaseBoss.root.position.set(0.4, 0, -23.2);
    this.showcaseBoss.root.rotation.y = -0.1;
    this.scene.add(this.showcaseBoss.root);
  }

  _setupTitlePose() {
    this.state = 'title';
    this.paused = false;
    this.showcaseFocus = 'title';
    this._clearBattleEntities();
    this.colosseum.gateBars.position.y = 0;
    if (this.colosseum.titleRune) this.colosseum.titleRune.visible = true;
    if (this.showcaseBoss) this.showcaseBoss.root.visible = true;

    this.pos.set(-2.3, 0, -11.5);
    this.facing = 0.28;
    this.hero.root.position.copy(this.pos);
    this.hero.root.rotation.y = this.facing;
    if (this.weaponTrail) this.weaponTrail.clear();
    if (this.thunderOrbsGroup) this.thunderOrbsGroup.visible = false;
    this.hero.bodyGroup.position.y = 0;
    this.hero.runeRing.visible = false;
    this.hero.pointer.visible = false;
    this.hero.chargeRing.visible = false;
    this.hero.weaponPivot.rotation.set(0.22, 0, -0.25);
    this.telegraphVis.group.visible = false;
  }

  returnToTitle() {
    this._setupTitlePose();
    sound.setBgmMode('title');
    this.cb.onStateChange('title');
  }

  triggerTestStrike() {
    if (this.state !== 'title') return;
    this.testComboStep = (this.testComboStep || 0) + 1;
    const w = this.selectedWeapon;
    const origin = this.hero.root.position.clone();

    if (w === 'hammer') {
      const big = this.testComboStep % 2 === 0;
      sound.playHammerSlam(big);
      this.attackAnimTimer = 0.36;
      this.vy = big ? 4.5 : 8.5;
      this.titleJumping = true;
      this._spawnShockwave(origin, big ? 5.2 : 3.4, big ? 0xffa94d : 0xf7a8be);
      this._spawnShards(origin, big ? 0xffd166 : 0xe86842, big ? 10 : 5);
      this.cb.onTestStrikeFeedback(big ? 2 : 1, big ? '地鳴り余波！ +4,000点' : '着地で再タップ！');
    } else if (w === 'katana') {
      const step = ((this.testComboStep - 1) % 3) + 1;
      sound.playKatanaSlash(step);
      this.attackAnimTimer = 0.26;
      this._spawnSlashArc(origin, this.facing, step === 3 ? 4.6 : 3.2, step === 3 ? 0xffd166 : 0xf7a8be);
      this.cb.onTestStrikeFeedback(step, step === 3 ? '桜一閃！ +1,200点' : `${step}段目！ 拍子よく`);
    } else if (w === 'bow') {
      const charged = this.testComboStep % 2 === 1;
      sound.playBowShot(charged);
      this.attackAnimTimer = 0.25;
      this._spawnShockwave(origin, charged ? 3.8 : 2.5, charged ? 0xffd166 : 0x7cd8d6);
      this.cb.onTestStrikeFeedback(charged ? 1 : 2, charged ? '破魔矢！ 妖を金色に封じる' : '連射滅却！ +3,600点');
    } else {
      const step = ((this.testComboStep - 1) % 3) + 1;
      sound.playGauntletPunch(step === 3);
      this.attackAnimTimer = 0.28;
      this._spawnShockwave(origin, step === 3 ? 4.8 : 2.8, step === 3 ? 0xcfa0ff : 0xf0c975);
      this._spawnShards(origin, 0xcfa0ff, step === 3 ? 10 : 4);
      this.cb.onTestStrikeFeedback(step === 3 ? 2 : 1, step === 3 ? '鳴神掌！ +10,000点' : `連打 ${step}/3 霊気蓄積`);
    }
  }

  startArena() {
    this.mode = 'arena';
    this.activeBossDef = BOSSES[0];
    this._startCountdown('horde');
  }

  startDuel(bossIndex = 0) {
    this.mode = 'duel';
    this.activeBossDef = BOSSES[bossIndex] || BOSSES[0];
    this._startCountdown('duel');
  }

  startPractice(bossIndex = 0) {
    this.mode = 'practice';
    this.activeBossDef = BOSSES[bossIndex] || BOSSES[0];
    this._startCountdown('practice');
  }

  _startCountdown(nextState) {
    this._clearBattleEntities();
    this.resetHeroState();
    if (this.mode === 'duel') {
      this.hp = 1;
      this.maxHp = 1;
    }
    this.pos.set(0, 0, 7.5);
    this.facing = Math.PI;
    this.hero.root.position.copy(this.pos);
    this.hero.root.rotation.y = this.facing;

    // Update Real-Time 3D Weapon Ribbon Trail!
    const isSwinging = this.attackAnimTimer > 0 || this.hammerLeaping || this.hammerSlamTimer > 0.12;
    const trailCol = this.feverTimer > 0 ? 0xffd166 : this.selectedWeapon === 'katana' ? 0xf7a8be : this.selectedWeapon === 'bow' ? 0x7cd8d6 : this.selectedWeapon === 'gauntlet' ? 0xcfa0ff : 0xff922b;
    this.weaponTrail.update(this.hero.weaponPivot, isSwinging, trailCol);

    // Update Orbiting Thunder Cloak Blessing!
    if (this.thunderCloakLv > 0) {
      this.thunderOrbsGroup.visible = true;
      this.thunderOrbsGroup.position.copy(this.pos);
      this.thunderOrbsGroup.rotation.y += dt * 4.5;
      this.thunderTick -= dt;
      if (this.thunderTick <= 0) {
        this.thunderTick = 0.28;
        for (const e of [...this.enemies]) {
          if (!e.dead && e.pos.distanceTo(this.pos) < 3.1) {
            this._hitEnemy(e, 24 + this.thunderCloakLv * 14, 3.0, this.pos, false);
          }
        }
      }
    }
    this.hero.runeRing.visible = true;
    this.hero.pointer.visible = true;
    this.hero.chargeRing.visible = false;
    if (this.colosseum.titleRune) this.colosseum.titleRune.visible = false;
    this.paused = false;

    this.state = 'countdown';
    this.nextBattleState = nextState;
    this.countdownTimer = 2.4;
    this.lastCountNum = 4;

    if (this.showcaseBoss) this.showcaseBoss.root.visible = false;
    if (this.spiritFox) this.spiritFox.root.visible = false;
    this.cb.onStateChange('countdown');
    this._pushHud();
  }

  _clearBattleEntities() {
    for (const e of this.enemies) this.enemyGroup.remove(e.mesh.root);
    this.enemies = [];
    for (const p of this.projectiles) this.vfxGroup.remove(p.mesh);
    this.projectiles = [];
    for (const o of this.orbs) this.vfxGroup.remove(o.mesh);
    this.orbs = [];
    for (const h of this.bossHazards) this.vfxGroup.remove(h.mesh);
    this.bossHazards = [];
    if (this.boss) {
      this.scene.remove(this.boss.mesh.root);
      this.boss = null;
    }
    this.telegraphVis.group.visible = false;
  }

  applyBlessing(id) {
    if (id === 'fire') this.fireLv++;
    else if (id === 'lightning') this.lightningLv++;
    else if (id === 'shadow') this.shadowLv++;
    else if (id === 'tornado') this.tornadoLv++;
    else if (id === 'thunder_cloak') {
      this.thunderCloakLv++;
      this.thunderOrbsGroup.visible = true;
    } else if (id === 'soul_drain') {
      this.soulDrainLv++;
    }
    const def = BLESSINGS.find((b) => b.id === id);
    if (def) {
      sound.playCounterSuccess(false);
      this._spawnShockwave(this.pos, 6.2, 0xffd166, 0.4);
      this._emitFloatText(this.pos, `${def.icon} ${def.name} 授与！`, '#ffe08a');
    }
    this.choosingBlessing = false;
    this.blessingsTaken++;
    this.lastBlessingAt = this.elapsedBattle;
    this.attackHeld = false;
    this.attackHoldTime = 0;
    this.attackBuffer = 0;
    this.dodgeBuffer = 0;
    this.keys.delete('Space');
    this.invulnTimer = Math.max(this.invulnTimer, 0.75);
    if (this.pendingBlessings > 0) {
      this.blessingDelay = 0.25;
    }
  }
  togglePause(force) {
    if (this.state === 'title' || this.state === 'gameover' || this.state === 'victory' || this.choosingBlessing) return;
    this.paused = force !== undefined ? force : !this.paused;
    this.cb.onPauseChange(this.paused);
  }

  // Input handlers
  onKeyDown(code) {
    if (code === 'Escape' || code === 'KeyP') {
      this.togglePause();
      return;
    }
    if (this.paused || this.choosingBlessing) return;
    this.keys.add(code);

    if (code === 'Space' && !this.attackHeld) {
      this.attackHeld = true;
      this.attackHoldTime = 0;
      this.chargeNotified = false;
      this.cb.onKeyVisual('attack', true);
      this._onAttackPress();
    }
    if ((code === 'ShiftLeft' || code === 'ShiftRight') && this._isPlayable()) {
      this.cb.onKeyVisual('dodge', true);
      this.triggerDodge();
    }
    if ((code === 'KeyE' || code === 'KeyQ') && this._isPlayable()) {
      this.triggerFever();
    }
  }

  triggerFever() {
    if (this.paused || this.choosingBlessing || !this._isPlayable() || this.feverTimer > 0 || this.feverGauge < 100) return;
    this.feverGauge = 0;
    this.feverTimer = 7.2;
    sound.playCounterSuccess(true);
    sound.playLevelUp();
    this.hitstop = 0.06;
    this.shake = 0.65;
    this.radialBlur = 0.95;
    this._spawnShockwave(this.pos, 9.5, 0xf7a8be, 0.5);
    this._spawnShockwave(this.pos, 7.0, 0xffd166, 0.4);
    this._spawnShards(this.pos, 0xf7a8be, 18);
    this._emitFloatText(this.pos, '🌸 桜花乱舞 発動！', '#ffd98a');
    this.cb.onToast('🌸 桜花乱舞！ 速度UP＆全攻撃衝撃波＆得点+×2！');
    this.cb.onScreenFlash?.('purple');
    this.cb.onRumble?.(0.9, 0.7, 260);
    this.colosseum.cheerBoost = 1;
  }

  onKeyUp(code) {
    this.keys.delete(code);
    if (code === 'Space') {
      if (this.attackHeld) {
        this._onAttackRelease(this.attackHoldTime);
      }
      this.attackHeld = false;
      this.attackHoldTime = 0;
      this.chargeNotified = false;
      this.cb.onKeyVisual('attack', false);
    }
    if (code === 'ShiftLeft' || code === 'ShiftRight') {
      this.cb.onKeyVisual('dodge', false);
    }
  }

  triggerAttackDown() {
    if (this.paused || this.choosingBlessing || !this._isPlayable()) return;
    this.attackHeld = true;
    this.attackHoldTime = 0;
    this.chargeNotified = false;
    this._onAttackPress();
  }

  triggerAttackUp() {
    if (this.attackHeld) {
      this._onAttackRelease(this.attackHoldTime);
    }
    this.attackHeld = false;
    this.attackHoldTime = 0;
    this.chargeNotified = false;
  }

  _isPlayable() {
    return this.state === 'horde' || this.state === 'boss' || this.state === 'duel' || this.state === 'practice';
  }

  _autoAimIfIdle() {
    const move = this._getMoveVector();
    if (move.lengthSq() > 0.05) return;
    let bestPos = null;
    let bestDist = 9.0;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = e.pos.distanceTo(this.pos);
      if (d < bestDist) {
        bestDist = d;
        bestPos = e.pos;
      }
    }
    if (!bestPos && this.boss && this.boss.hp > 0) {
      bestPos = this.boss.pos;
    }
    if (bestPos) {
      const dx = bestPos.x - this.pos.x;
      const dz = bestPos.z - this.pos.z;
      if (dx * dx + dz * dz > 0.01) {
        this.facing = Math.atan2(dx, dz);
      }
    }
  }

  triggerDodge() {
    if (this.paused || this.choosingBlessing || !this._isPlayable()) return;
    if (this.dodgeCooldown > 0 || this.dodgeTimer > 0) {
      this.dodgeBuffer = 0.16;
      return;
    }
    this._executeDodge();
  }

  _executeDodge() {
    this.dodgeBuffer = 0;
    // Dodge-cancel any active attack or leap immediately!
    this.hammerLeaping = false;
    this.attackCooldown = Math.min(this.attackCooldown, 0.08);
    this.hero.bodyGroup.position.y = 0;
    this.vy = 0;
    sound.playDodge();

    const move = this._getMoveVector();
    if (move.lengthSq() > 0.01) {
      this.dodgeDir.copy(move).normalize();
      this.facing = Math.atan2(this.dodgeDir.x, this.dodgeDir.z);
      this.targetFacing = this.facing;
    } else {
      this.dodgeDir.set(Math.sin(this.facing), 0, Math.cos(this.facing));
    }

    this.dodgeTimer = 0.24;
    this.invulnTimer = 0.38;
    this.dodgeCooldown = 0.78;
    this.dodgeGhostTimer = 0;
    this._spawnShockwave(this.pos, 2.0, 0x7cd8d6, 0.24);
    this._spawnAfterimage(this.pos, this.facing);

    // Perfect Dodge ("見切り！") check against winding-up yokai!
    const windingEnemy = this.enemies.find((e) => !e.dead && e.windupTimer > 0 && e.pos.distanceTo(this.pos) < 4.5);
    if (windingEnemy) {
      this.perfectDodgeBuff = 3.5;
      this.perfectDodgeCount++;
      this._addFever(18);
      this._addScore(800, 'horde');
      sound.playPerfectDodge();
      this.hitstop = 0.045;
      this._spawnShockwave(this.pos, 3.8, 0xffd166, 0.3);
      this._emitFloatText(this.pos, '見切り！ 追撃強化 +800', '#ffe08a');
      this.cb.onScreenFlash?.('gold');
      this.cb.onRumble?.(0.5, 0.4, 110);
    }

    if (this.boss && this.boss.telegraph) {
      const tg = this.boss.telegraph;
      if (tg.kind === 'gold' && tg.progress >= 0.3) {
        this._resolveTelegraphSuccess('gold');
      } else if (tg.kind === 'red') {
        this.cb.onToast('赤は回避せず歩いて外へ！');
      }
    }
  }

  _onAttackPress() {
    if (!this._isPlayable()) return;

    // Check Boss Telegraph counters first!
    if (this.boss && this.boss.telegraph) {
      const tg = this.boss.telegraph;
      if (tg.kind === 'cyan' && tg.progress >= 0.22) {
        this._performWeaponVisualOnly();
        this._resolveTelegraphSuccess('cyan');
        return;
      }
      if (tg.kind === 'purple' && tg.progress >= 0.18) {
        const move = this._getMoveVector();
        // If holding right in dual-choice climax, execute safe cyan strike!
        if (tg.dualChoice && move.x > 0.4 && (tg.hits || 0) === 0) {
          this._performWeaponVisualOnly();
          this._resolveTelegraphSuccess('cyan');
          return;
        }
        this._performWeaponVisualOnly();
        tg.hits = (tg.hits || 0) + 1;
        if (tg.hits === 1) {
          sound.playKatanaSlash(2);
          this.cb.onToast('一撃目！ もう一撃で二段打ち決着！');
        } else if (tg.hits >= 2) {
          this._resolveTelegraphSuccess('purple');
        }
        return;
      }
    }

    const w = this.selectedWeapon;

    // Hammer landing aftershock check!
    if (w === 'hammer' && this.hammerLandingWindow > 0) {
      this.hammerLandingWindow = 0;
      this._hammerAftershock();
      return;
    }

    if (this.attackCooldown > 0) {
      this.attackBuffer = 0.16;
      return;
    }

    this._executeImmediateAttack();
  }

  _executeImmediateAttack() {
    this.attackBuffer = 0;
    this._autoAimIfIdle();
    this.targetFacing = this.facing;
    const w = this.selectedWeapon;
    if (w === 'katana') {
      this._katanaStrike();
    } else if (w === 'gauntlet') {
      this._gauntletStrike();
    } else if (w === 'bow') {
      // Zero-lag instant rapid shot on press! (Holding past 0.28s unleashes charged Hamaya arrow!)
      this._bowRapidShot();
    } else if (w === 'hammer') {
      // Zero-lag instant leap-slam on press!
      if (!this.hammerLeaping) {
        this._hammerLeapSlam();
      }
    }
  }

  _onAttackRelease(holdTime) {
    if (!this._isPlayable()) return;
    const w = this.selectedWeapon;
    if (w === 'hammer' && holdTime >= 0.28 && this.attackCooldown <= 0.12 && !this.hammerLeaping) {
      this._autoAimIfIdle();
      this._hammerHeavySlam();
    } else if (w === 'bow' && holdTime >= 0.26) {
      this._autoAimIfIdle();
      this._bowChargedShot();
    }
  }

  _performWeaponVisualOnly() {
    this.attackAnimTimer = 0.26;
    const fxPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.facing) * 1.5, 0, Math.cos(this.facing) * 1.5));
    this._spawnSlashArc(fxPos, this.facing, 4.0, 0xc77dff);
  }

  // --- 4 WEAPON IMPLEMENTATIONS ---

  _hammerLeapSlam() {
    this.attackCooldown = 0.42;
    this.attackAnimTimer = 0;
    this.hammerSlamTimer = 0;
    this.hammerLeaping = true;
    this.vy = 10.6;
    const fwd = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
    this.vel.copy(fwd.multiplyScalar(11.8));
    sound.playDodge();
  }

  _hammerLandImpact() {
    this.hammerLeaping = false;
    this.hammerSlamTimer = 0.32; // Hold club visibly planted into the ground in front of hero!
    sound.playHammerSlam(false);
    this.cb.onRumble?.(0.55, 0.35, 130);
    this.shake = Math.max(this.shake, 0.4);
    const impactPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.facing) * 1.6, 0, Math.cos(this.facing) * 1.6));
    this._spawnShockwave(impactPos, 5.6, 0xff922b);
    this._spawnGroundCrack(impactPos, 4.6);
    this._spawnShards(impactPos, 0xffb703, 9);
    const hits = this._damageArea(impactPos, 5.6, 50, 6.5, true);
    if (hits >= 6) {
      this._hammerAftershock(true);
    } else {
      this.hammerLandingWindow = 0.52;
      this.cb.onToast('着地タイミング！ 今すぐ再タップで余波！');
    }
  }

  _hammerAftershock(auto = false) {
    this.hammerSlamTimer = 0.36;
    sound.playHammerSlam(true);
    this.cb.onRumble?.(0.85, 0.6, 220);
    this.shake = Math.max(this.shake, 0.58);
    this.hitstop = 0.05;
    const impactPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.facing) * 1.6, 0, Math.cos(this.facing) * 1.6));
    this._spawnShockwave(impactPos, 8.6, 0xffd166, 0.42);
    this._spawnGroundCrack(impactPos, 7.0);
    this._spawnShards(impactPos, 0xffd166, 14);
    this._damageArea(impactPos, 8.6, 72, 9.5, true);
    this._addScore(2500, 'horde');
    this._emitFloatText(impactPos, '地鳴り余波 +2,500', '#ffd166');
    this.cb.onToast(auto ? '大余波自動発動！ +2,500点' : '着地余波成功！ +2,500点');
    this.cb.onScreenFlash?.('gold');
    this.colosseum.cheerBoost = Math.min(1, this.colosseum.cheerBoost + 0.55);
  }

  _hammerHeavySlam() {
    this.attackCooldown = 0.5;
    this.hammerSlamTimer = 0.38;
    sound.playHammerSlam(true);
    this.shake = Math.max(this.shake, 0.52);
    const impactPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.facing) * 1.7, 0, Math.cos(this.facing) * 1.7));
    this._spawnShockwave(impactPos, 6.6, 0xff6b2b, 0.38);
    this._spawnGroundCrack(impactPos, 5.8);
    this._spawnShards(impactPos, 0xff7b24, 12);
    this._damageArea(impactPos, 6.6, 84, 8.5, true);
  }

  _katanaStrike() {
    this.katanaStep = this.katanaWindow > 0 ? (this.katanaStep % 3) + 1 : 1;
    this.katanaWindow = 0.78;
    this.attackCooldown = this.katanaStep === 3 ? 0.28 : 0.15;
    this.attackAnimTimer = 0.24;

    const fwd = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
    this.pos.addScaledVector(fwd, this.katanaStep === 3 ? 1.5 : 0.8);
    this._clampArena(this.pos);

    sound.playKatanaSlash(this.katanaStep);

    const center = this.pos.clone().addScaledVector(fwd, 1.85);
    const isThird = this.katanaStep === 3;
    const radius = isThird ? 6.8 : 5.0;
    const dmg = isThird ? 72 : 42;

    this._spawnSlashArc(center, this.facing, radius, isThird ? 0xffd166 : 0x5ce1e6);
    const hits = this._damageArea(center, radius, dmg, isThird ? 5.2 : 2.6, isThird);

    if (hits > 0) {
      this.dodgeCooldown = Math.max(0, this.dodgeCooldown - 0.32);
      if (isThird) {
        this._addScore(1500, 'horde');
        this.katanaFullCombos++;
        if (this.katanaFullCombos >= 3) {
          this.katanaFullCombos = 0;
          this._spawnShockwave(this.pos, 10.0, 0x90f1ef, 0.45);
          this._spawnShards(this.pos, 0x90f1ef, 14);
          this._damageArea(this.pos, 10.0, 115, 8.2, true);
          this._addScore(3500, 'horde');
          this._emitFloatText(this.pos, '満月桜斬 +3,500', '#f7a8be');
          this.cb.onToast('満月桜斬発動！ +3,500点');
          this.cb.onScreenFlash?.('cyan');
          this.colosseum.cheerBoost = Math.min(1, this.colosseum.cheerBoost + 0.65);
        } else {
          this.cb.onToast(`桜一閃！ +1,500点 (${this.katanaFullCombos}/3)`);
        }
      }
    }
  }

  _bowChargedShot() {
    this.attackCooldown = 0.28;
    this.attackAnimTimer = 0.26;
    this.bowRapidWindow = 1.65;
    this.bowRapidCount = 0;
    sound.playBowShot(true);
    this._fireProjectile(this.facing, 38, 64, true, 99);
    this.cb.onToast('破魔矢！ 続く2連タップで連射滅却！');
  }

  _bowRapidShot() {
    this.attackCooldown = 0.16;
    this.attackAnimTimer = 0.18;
    sound.playBowShot(false);
    [-0.18, 0, 0.18].forEach((offset) => {
      this._fireProjectile(this.facing + offset, 34, 36, false, 2);
    });
    if (this.bowRapidWindow > 0) {
      this.bowRapidCount++;
      if (this.bowRapidCount === 2) {
        this.bowRapidWindow = 0;
        this._addScore(3600, 'horde');
        this.cb.onToast('連射滅却ボーナス！ +3,600点');
        this.cb.onScreenFlash?.('cyan');
      }
    }
  }

  _fireProjectile(angle, speed, damage, piercing, maxHits = 1) {
    const mesh = new THREE.Mesh(
      new THREE.ConeGeometry(piercing ? 0.34 : 0.22, piercing ? 2.0 : 1.35, 5),
      new THREE.MeshStandardMaterial({
        color: piercing ? 0xffd166 : 0x5ce1e6,
        emissive: piercing ? 0xffa94d : 0x24b4cc,
        emissiveIntensity: 1.5,
        flatShading: true,
      })
    );
    mesh.rotation.x = Math.PI / 2;
    const dir = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
    const p = this.pos.clone().add(new THREE.Vector3(0, 1.15, 0)).addScaledVector(dir, 0.9);
    mesh.position.copy(p);
    mesh.rotation.z = -angle;
    this.vfxGroup.add(mesh);

    this.projectiles.push({
      mesh,
      pos: p,
      dir,
      speed,
      damage,
      piercing,
      maxHits,
      life: 0.95,
      hitSet: new Set(),
    });
  }

  _gauntletStrike() {
    this.gauntletStep = this.gauntletWindow > 0 ? (this.gauntletStep % 3) + 1 : 1;
    this.gauntletWindow = 0.82;
    this.attackCooldown = this.gauntletStep === 3 ? 0.3 : 0.14;
    this.attackAnimTimer = 0.24;

    const fwd = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
    this.pos.addScaledVector(fwd, 1.05);
    this._clampArena(this.pos);

    const center = this.pos.clone().addScaledVector(fwd, 1.75);

    if (this.gauntletStep === 3 && this.gauntletChi >= 2) {
      this.gauntletChi = 0;
      sound.playGauntletPunch(true);
      sound.playLightning();
      this.shake = Math.max(this.shake, 0.62);
      this.hitstop = 0.06;
      this._spawnShockwave(center, 9.8, 0xc77dff, 0.45);
      this._spawnShards(center, 0xc77dff, 16);
      this._damageArea(center, 9.8, 130, 11.5, true);
      this._addScore(6000, 'horde');
      this._emitFloatText(center, '鳴神掌 +6,000', '#cfa0ff');
      this.cb.onToast('鳴神掌炸裂！ +6,000点');
      this.cb.onScreenFlash?.('purple');
      this.colosseum.cheerBoost = Math.min(1, this.colosseum.cheerBoost + 0.85);
      return;
    }

    const isThird = this.gauntletStep === 3;
    sound.playGauntletPunch(isThird);
    this._spawnShockwave(center, isThird ? 5.8 : 4.2, isThird ? 0xc77dff : 0xe6c07b, 0.26);
    const hits = this._damageArea(center, isThird ? 5.8 : 4.5, isThird ? 68 : 40, isThird ? 8.8 : 5.8, isThird);

    if (hits >= 2 && this.gauntletChi < 2) {
      this.gauntletChi++;
      this.cb.onToast(`霊気蓄積 ${'◆'.repeat(this.gauntletChi)}${'◇'.repeat(2 - this.gauntletChi)}`);
    }
    if (isThird && hits > 0) {
      this._addScore(1500, 'horde');
      this.cb.onToast('百花連打！ +1,500点');
    }
  }

  // --- DAMAGE & PROCS ---

  _damageArea(center, radius, baseDamage, knockback, canBreakArmor) {
    let hitCount = 0;
    const levelMult = 1 + (this.level - 1) * 0.06;
    const armorMult = this.armorBreakTimer > 0 ? 2 : 1;
    const dodgeMult = this.perfectDodgeBuff > 0 ? 1.8 : 1;
    const feverMult = this.feverTimer > 0 ? 1.45 : 1;
    const dmg = baseDamage * levelMult * armorMult * dodgeMult * feverMult;
    this.attackCounter++;

    // Blessing: 分身残像斬り (Shadow Clone delayed follow-up strike!)
    if (this.shadowLv > 0 && !this._isShadowCall) {
      const sCenter = center.clone();
      const sRad = radius * (0.95 + this.shadowLv * 0.14);
      const sDmg = Math.round(baseDamage * (0.65 + this.shadowLv * 0.2));
      setTimeout(() => {
        if (!this._isPlayable() || this.paused || this.choosingBlessing) return;
        this._isShadowCall = true;
        this._spawnSlashArc(sCenter, this.facing + 0.5, sRad, 0xcfa0ff);
        this._damageArea(sCenter, sRad, sDmg, knockback * 0.6, false);
        this._isShadowCall = false;
      }, 150);
    }

    // Blessing: 桜花竜巻 (Every 3rd strike summons a whirling 3D Sakura Tornado!)
    if (this.tornadoLv > 0 && !this._isShadowCall && this.attackCounter % 3 === 0) {
      this._spawnPlayerTornado(center);
    }
    if (this.feverTimer > 0) {
      this._spawnShockwave(center, radius * 1.25, 0xf7a8be, 0.25);
    }
    if (this.perfectDodgeBuff > 0) {
      this.perfectDodgeBuff = 0;
      this._spawnShockwave(center, radius * 1.1, 0xffd166, 0.28);
    }

    // Slash away boss foxfire hazard orbs for bonus points!
    for (let i = this.bossHazards.length - 1; i >= 0; i--) {
      const hz = this.bossHazards[i];
      if (hz.slashable && hz.pos.distanceTo(center) <= radius + 1.2) {
        this.vfxGroup.remove(hz.mesh);
        this.bossHazards.splice(i, 1);
        this._addScore(1000, 'boss');
        this._addFever(12);
        this._spawnImpactFlash(hz.pos, 0x7cd8d6, false);
        this._emitFloatText(hz.pos, '狐火斬り +1,000', '#7cd8d6');
        sound.playHit(true, false);
        hitCount++;
      }
    }

    for (const e of [...this.enemies]) {
      if (!e || e.dead) continue;
      const dist = e.pos.distanceTo(center);
      if (dist <= radius + e.radius) {
        hitCount++;
        this._hitEnemy(e, dmg, knockback, center, canBreakArmor);
      }
    }

    if (this.boss && this.boss.hp > 0) {
      const bDist = this.boss.pos.distanceTo(center);
      if (bDist <= radius + 2.4) {
        hitCount++;
        const bossDmg = Math.max(12, Math.round(dmg * 0.55));
        this._damageBoss(bossDmg, center, canBreakArmor || dmg >= 55);
      }
    }

    if (hitCount > 0) {
      // Tactile micro-hitstop & camera kick on real physical contact!
      const heavy = canBreakArmor || dmg >= 55 || hitCount >= 3;
      this.hitstop = Math.max(this.hitstop, heavy ? 0.048 : 0.024);
      this.shake = Math.max(this.shake, heavy ? 0.34 : 0.16);
      this.cb.onRumble?.(heavy ? 0.48 : 0.22, heavy ? 0.32 : 0.14, heavy ? 95 : 55);
    }

    return hitCount;
  }

  _setGroupFlash(group, active, hex = 0xffffff, intensity = 0.85) {
    if (!group) return;
    group.traverse((child) => {
      if (child.isMesh && child.material && child.material.emissive && child.material.side !== THREE.BackSide) {
        if (active) {
          if (child.userData._origEmissive === undefined) {
            child.userData._origEmissive = child.material.emissive.getHex();
            child.userData._origEmissiveInt = child.material.emissiveIntensity;
          }
          child.material.emissive.setHex(hex);
          child.material.emissiveIntensity = intensity;
        } else if (child.userData._origEmissive !== undefined) {
          child.material.emissive.setHex(child.userData._origEmissive);
          child.material.emissiveIntensity = child.userData._origEmissiveInt;
        }
      }
    });
  }

  _hitEnemy(e, dmg, knockback, sourcePos, canBreakArmor) {
    if (e.dead) return;
    if (e.armor > 0) {
      e.armor -= canBreakArmor ? dmg * 1.45 : dmg * 0.72;
      if (e.armor <= 0) {
        e.armor = 0;
        if (e.mesh.armorShell) e.mesh.armorShell.visible = false;
        this.armorBreakTimer = 4.4;
        this._addFever(22);
        sound.playArmorBreak();
        this._spawnShockwave(e.pos, 4.2, 0x5ce1e6, 0.32);
        this._spawnShards(e.pos, 0x5ce1e6, 12);
        this._emitFloatText(e.pos, '鎧破壊 ×2!', '#7cd8d6');
        this.cb.onToast('鎧破壊！ 追撃 ×2');
        this.cb.onScreenFlash?.('cyan');
      }
    }

    const actualDmg = Math.round(e.markedTimer > 0 ? dmg * 1.85 : dmg);
    e.hp -= actualDmg;
    e.flashTimer = 0.11;
    e.hitSquash = 1.0;
    e.windupTimer = 0; // Interrupt enemy attack windup on solid hit!
    this._setGroupFlash(e.mesh.bodyGroup, true, 0xfff3d6, 0.9);

    const away = e.pos.clone().sub(sourcePos).setY(0);
    if (away.lengthSq() < 0.001) away.set(0, 0, -1);
    away.normalize();
    // Real knockback skid velocity instead of instant teleport!
    if (!e.knockVel) e.knockVel = new THREE.Vector3();
    e.knockVel.addScaledVector(away, Math.max(8, knockback * 2.6));

    // Directional impact spark burst at contact point!
    const contact = e.pos.clone().addScaledVector(away, -e.radius * 0.6);
    this._spawnImpactFlash(contact, canBreakArmor ? 0xffd166 : 0xf7a8be, canBreakArmor);

    if (e.hp <= 0) {
      this._killEnemy(e, sourcePos);
    } else {
      sound.playHit(false, canBreakArmor || actualDmg >= 50);
    }
  }

  _killEnemy(e, sourcePos = this.pos) {
    if (e.dead) return;
    e.dead = true;
    const idx = this.enemies.indexOf(e);
    if (idx !== -1) this.enemies.splice(idx, 1);

    // Launch defeated enemy flying back spinning in a burst of sakura & ink!
    const away = e.pos.clone().sub(sourcePos).setY(0);
    if (away.lengthSq() < 0.001) away.set(Math.random() - 0.5, 0, -1);
    away.normalize();
    this.enemyGroup.remove(e.mesh.root);
    this.vfxGroup.add(e.mesh.root);
    this.vfxList.push({
      type: 'dying',
      mesh: e.mesh.root,
      vel: new THREE.Vector3(away.x * (9 + Math.random() * 5), 6.5 + Math.random() * 3.5, away.z * (9 + Math.random() * 5)),
      spin: (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 6),
      age: 0,
      duration: 0.32,
      baseScale: e.mesh.root.scale.x,
    });

    sound.playHit(true);
    this._addFever(4);
    this._spawnHitBurst(e.pos, e.type === 'bomber' ? 0xe86842 : 0xf7a8be);
    this._spawnShards(e.pos, e.type === 'armored' ? 0x4370a1 : 0xf7a8be, 5);

    // Drop pickable Spirit Orbs from Armored O-Yoroi or Chochin-Obake!
    if (e.type === 'armored' || (e.type === 'bomber' && Math.random() < 0.65)) {
      this._spawnSpiritOrb(e.pos, this.hp < this.maxHp * 0.72 && Math.random() < 0.55 ? 'heal' : 'fever');
    }

    if (e.type === 'bomber' || (this.fireLv > 0 && Math.random() < 0.48 + this.fireLv * 0.18)) {
      sound.playExplosion();
      this._spawnShockwave(e.pos, 6.2, 0xff5a2b, 0.32);
      for (const other of [...this.enemies]) {
        if (!other.dead && other.pos.distanceTo(e.pos) < 6.2) {
          this._hitEnemy(other, 58 + this.fireLv * 20, 4.5, e.pos, true);
        }
      }
    }

    if (this.lightningLv > 0 && Math.random() < 0.42 + this.lightningLv * 0.15) {
      const nearest = this.enemies.find((o) => !o.dead && o.pos.distanceTo(e.pos) < 7.8);
      if (nearest) {
        sound.playLightning();
        this._spawnLightningBeam(e.pos, nearest.pos);
        this._hitEnemy(nearest, 52 + this.lightningLv * 18, 1.5, e.pos, false);
      }
    }

    this.kills++;
    this.combo++;
    this.comboTimer = 3.4;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;

    if (this.soulDrainLv > 0 && this.kills % 12 === 0) {
      this.hp = Math.min(this.maxHp, this.hp + 15 * this.soulDrainLv);
      this._addFever(22);
      this._emitFloatText(this.pos, `吸魂 +${15 * this.soulDrainLv} HP`, '#74e39a');
    }

    const now = performance.now();
    this.recentKillTimestamps.push(now);
    while (this.recentKillTimestamps.length && now - this.recentKillTimestamps[0] > 1000) {
      this.recentKillTimestamps.shift();
    }
    const in1s = this.recentKillTimestamps.length;
    if (in1s > this.maxKillsIn1s) this.maxKillsIn1s = in1s;

    const mult = this.combo >= 60 ? 4 : this.combo >= 30 ? 3 : this.combo >= 12 ? 2 : 1;
    const pts = (e.type === 'armored' ? 600 : 250) * mult * (this.armorBreakTimer > 0 ? 2 : 1);
    this._addScore(pts, 'horde');

    if (in1s >= 5 && in1s % 5 === 0) {
      this.cb.onMultiKill(`1秒で${in1s}体撃破！ +${(in1s * 300).toLocaleString()}`);
      this._addScore(in1s * 300, 'horde');
      this.colosseum.cheerBoost = Math.min(1, this.colosseum.cheerBoost + 0.6);
    }

    this.xp += e.type === 'armored' ? 3 : 1;
    const needed = 36 + (this.level - 1) * 38;
    if (this.xp >= needed) {
      this.xp -= needed;
      this.level++;
      sound.playLevelUp();
      this.hp = Math.min(this.maxHp, this.hp + 8);
      const isBlessingMilestone = (this.level === 2 || this.level === 4) && this.blessingsTaken + this.pendingBlessings < 2;
      if (this.cb.onShowBlessings && this.state === 'horde' && isBlessingMilestone) {
        this.pendingBlessings++;
        this.blessingDelay = Math.max(this.blessingDelay, 0.32);
        this._emitFloatText(this.pos, `段位 ${this.level}！ 御神託降臨`, '#ffe08a');
      } else {
        this._emitFloatText(this.pos, `段位 ${this.level}！ 威力UP・体力+8`, '#ffe08a');
      }
    }
  }

  _addScore(pts, bucket = 'horde') {
    const finalPts = this.feverTimer > 0 ? pts * 2 : pts;
    if (bucket === 'boss') this.bossScore += finalPts;
    else this.hordeScore += finalPts;
  }

  _addFever(amount) {
    if (this.feverTimer > 0) return;
    const prev = this.feverGauge;
    this.feverGauge = Math.min(100, this.feverGauge + amount);
    if (prev < 100 && this.feverGauge >= 100) {
      sound.playPerfectDodge();
      this.cb.onToast('🌸 桜花乱舞 準備完了！ [E / △] で発動！');
    }
  }

  _spawnSpiritOrb(pos, kind = 'fever') {
    const isHeal = kind === 'heal';
    const col = isHeal ? 0x74e39a : 0xf7a8be;
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 })
    );
    mesh.position.set(pos.x, 0.85, pos.z);
    this.vfxGroup.add(mesh);
    this.orbs.push({ kind, mesh, pos: pos.clone(), life: 10, phase: Math.random() * 6 });
  }

  _spawnPlayerTornado(pos) {
    const mesh = new THREE.Mesh(
      new THREE.ConeGeometry(2.1, 4.6, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf7a8be, transparent: true, opacity: 0.65, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mesh.rotation.x = Math.PI;
    mesh.position.set(pos.x, 2.3, pos.z);
    this.vfxGroup.add(mesh);
    const dir = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
    this.bossHazards.push({ type: 'player_tornado', slashable: false, mesh, pos: pos.clone(), dir, life: 2.0, tick: 0 });
  }

  _spawnBossSignatureHazard() {
    if (!this.boss || this.boss.hp <= 0) return;
    const t = this.boss.def.type;
    if (t === 'oni') {
      // 大鬼・酒呑童子: Expanding flaming shockwave ring!
      const p = this.boss.pos.clone();
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(1.8, 2.7, 32),
        new THREE.MeshBasicMaterial({ color: 0xff6b2b, side: THREE.DoubleSide, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(p.x, 0.14, p.z);
      this.vfxGroup.add(mesh);
      this.bossHazards.push({ type: 'firewave', slashable: false, mesh, pos: p, radius: 2.2, life: 2.0, dmg: 16 });
      sound.playExplosion();
      this.cb.onToast('🔥 鬼火衝撃波！ 回避で飛び越えろ！');
    } else if (t === 'fox') {
      for (let i = -1; i <= 1; i++) {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.52, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0x7cd8d6, transparent: true, opacity: 0.9 })
        );
        const start = this.boss.pos.clone().add(new THREE.Vector3(i * 2.2, 1.2, 1.8));
        mesh.position.copy(start);
        this.vfxGroup.add(mesh);
        this.bossHazards.push({ type: 'foxfire', slashable: true, mesh, pos: start, life: 4.5, dmg: 14 });
      }
      this.cb.onToast('蒼狐火出現！ 斬り払って +1,000点！');
    } else if (t === 'tengu') {
      // 大天狗・鞍馬: 2 Spinning Wind Tornadoes!
      [-1, 1].forEach((side) => {
        const mesh = new THREE.Mesh(
          new THREE.ConeGeometry(1.4, 4.4, 10, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xd8f5ff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        mesh.rotation.x = Math.PI;
        const start = this.boss.pos.clone().add(new THREE.Vector3(side * 2.4, 0, 1.5));
        mesh.position.set(start.x, 2.2, start.z);
        this.vfxGroup.add(mesh);
        const dir = this.pos.clone().sub(start).setY(0).normalize();
        this.bossHazards.push({ type: 'boss_tornado', slashable: false, mesh, pos: start, dir, life: 3.2, dmg: 15 });
      });
      this.cb.onToast('🌪️ 鞍馬の旋風！ 竜巻を避けろ！');
    } else if (t === 'mukade') {
      const p = this.pos.clone();
      const mesh = new THREE.Mesh(
        new THREE.CircleGeometry(2.7, 24),
        new THREE.MeshBasicMaterial({ color: 0xff5a24, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(p.x, 0.045, p.z);
      this.vfxGroup.add(mesh);
      this.bossHazards.push({ type: 'pool', slashable: false, mesh, pos: p, life: 3.2, armTimer: 0.65, dmg: 16 });
      this.cb.onToast('🌋 熔岩噴火！ 赤い池から離れろ！');
    } else if (t === 'orochi') {
      // 黒冠の八岐大蛇: 3 parallel purple storm beams from its 3 dragon heads!
      const toH = this.pos.clone().sub(this.boss.pos).setY(0).normalize();
      const angle = Math.atan2(toH.x, toH.z);
      [-2.2, 0, 2.2].forEach((offset) => {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.35, 18),
          new THREE.MeshBasicMaterial({ color: 0xcfa0ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        const perp = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle));
        const origin = this.boss.pos.clone().addScaledVector(perp, offset).addScaledVector(toH, 9.5);
        mesh.position.set(origin.x, 0.6, origin.z);
        mesh.rotation.y = angle;
        this.vfxGroup.add(mesh);
        this.bossHazards.push({ type: 'beam', slashable: false, mesh, origin, angle, life: 1.4, armTimer: 0.6, dmg: 18 });
      });
      sound.playLightning();
      this.cb.onToast('⚡ 三頭紫電龍息！ 隙間へ退避！');
    }
  }

  // --- HORDE SPAWNER (3-Act Escalating Wave Design) ---

  _spawnSquad() {
    if (this.enemies.length >= 105) return;
    const baseAngle = Math.random() < 0.55
      ? Math.PI + (Math.random() - 0.5) * 1.15
      : Math.random() * Math.PI * 2;
    const act = this.waveTimer > 30 ? 1 : this.waveTimer > 15 ? 2 : 3;
    const squadSize = act === 1 ? 14 : act === 2 ? 17 : 21;

    for (let i = 0; i < squadSize && this.enemies.length < 110; i++) {
      let type = 'soldier';
      if (act === 1) {
        if (this.waveTimer < 38 && i < 3) type = 'runner';
      } else if (act === 2) {
        if (i === 0) type = 'armored';
        else if (i === 1 || i === 2) type = 'bomber';
        else if (i < 6) type = 'runner';
      } else {
        if (i < 2) type = 'armored';
        else if (i < 5) type = 'bomber';
        else if (i < 10) type = 'runner';
      }

      const jitterA = baseAngle + (Math.random() - 0.5) * 0.55;
      const dist = ARENA_RADIUS - 1.2 - Math.random() * 4.0;
      this._spawnEnemy(type, Math.sin(jitterA) * dist, Math.cos(jitterA) * dist);
    }
  }

  _spawnEnemy(forcedType = null, forcedX = null, forcedZ = null) {
    if (this.enemies.length >= 112) return;
    const roll = Math.random();
    let type = forcedType || 'soldier';
    if (!forcedType) {
      if (this.waveTimer < 39 && roll < 0.22) type = 'runner';
      else if (this.waveTimer < 33 && roll < 0.36) type = 'armored';
      else if (this.waveTimer < 27 && roll < 0.46) type = 'bomber';
    }

    const mesh = buildEnemyMesh(type);
    let px = forcedX;
    let pz = forcedZ;
    if (px === null || pz === null) {
      const angle = Math.random() < 0.55
        ? Math.PI + (Math.random() - 0.5) * 0.9
        : Math.random() * Math.PI * 2;
      const dist = ARENA_RADIUS - 1.4;
      px = Math.sin(angle) * dist;
      pz = Math.cos(angle) * dist;
    }
    const pos = new THREE.Vector3(px, 0, pz);
    mesh.root.position.copy(pos);
    this.enemyGroup.add(mesh.root);

    this.enemies.push({
      type,
      mesh,
      pos,
      radius: type === 'armored' ? 1.15 : 0.68,
      hp: type === 'armored' ? 88 : type === 'runner' ? 22 : type === 'bomber' ? 24 : 26,
      armor: type === 'armored' ? 52 : 0,
      speed: type === 'runner' ? 6.8 : type === 'armored' ? 3.4 : 4.8 + Math.random() * 0.7,
      damage: type === 'runner' ? 9 : type === 'armored' ? 13 : 7,
      attackCd: 0.65,
      markedTimer: 0,
      flashTimer: 0,
      hitSquash: 0,
      windupTimer: 0,
      knockVel: new THREE.Vector3(),
      dead: false,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // --- BOSS PHASE & TELEGRAPH DUEL SYSTEM ---

  _enterBossPhase(bossDef) {
    this.pendingBlessings = 0;
    this.blessingDelay = 0;
    if (this.mode === 'arena' && this.hp < this.maxHp) {
      const heal = Math.min(30, this.maxHp - this.hp);
      if (heal > 0) {
        this.hp += heal;
        this._emitFloatText(this.pos, `結界回復 +${heal} HP`, '#74e39a');
      }
    }
    if (this.enemies.length > 0) {
      const bonus = this.enemies.length * 200;
      this._addScore(bonus, 'horde');
      for (const e of this.enemies) {
        this._spawnHitBurst(e.pos, 0xffd166);
        this.enemyGroup.remove(e.mesh.root);
      }
      this.enemies = [];
    }

    this.activeBossDef = bossDef;
    const mesh = buildBossMesh(bossDef);
    const pos = new THREE.Vector3(0, 0, -9.8);
    mesh.root.position.copy(pos);
    this.scene.add(mesh.root);

    this.boss = {
      def: bossDef,
      mesh,
      pos,
      hp: bossDef.hp,
      maxHp: bossDef.hp,
      state: 'idle',
      stateTimer: 1.25,
      telegraph: null,
      patternIdx: 0,
      dropY: 8.5,
      hitFlash: 0,
      hitRecoil: 0,
      knockVel: new THREE.Vector3(),
      leftPartHp: Math.round(bossDef.hp * 0.26),
      rightPartHp: Math.round(bossDef.hp * 0.26),
      leftBroken: false,
      rightBroken: false,
      enraged: false,
      hazardCd: 4.0,
    };
    mesh.root.position.y = 8.5;

    sound.playBossRoar();
    sound.setBgmMode('boss');
    this.shake = 0.65;
    this.cb.onToast(`${bossDef.name} 降臨！`);
    this.colosseum.cheerBoost = 1;
    this._pushHud();
  }

  _startBossTelegraph() {
    if (!this.boss) return;
    const lowHp = this.boss.hp <= this.boss.maxHp * 0.3;
    const cycle = ['gold', 'cyan', 'red', 'purple'];
    const kind = lowHp ? 'purple' : cycle[this.boss.patternIdx % cycle.length];
    this.boss.patternIdx++;

    const duration = kind === 'purple' ? 1.85 : 1.6;
    const dualChoice = kind === 'purple';

    this.boss.state = 'telegraph';
    this.boss.telegraph = {
      kind,
      timer: duration,
      duration,
      progress: 0,
      hits: 0,
      origin: this.pos.clone(),
      lowHp,
      dualChoice,
    };

    sound.playTelegraph(kind);

    const vis = this.telegraphVis;
    vis.group.visible = true;
    vis.group.position.set(this.pos.x, 0, this.pos.z);

    const colorMap = {
      gold: 0xffd166,
      cyan: 0x5ce1e6,
      purple: 0xc77dff,
      red: 0xff4d4f,
    };
    const col = colorMap[kind];
    vis.ring.material.color.setHex(col);
    vis.ring.material.emissive.setHex(col);
    vis.hazardDisc.visible = kind === 'red' || kind === 'purple';

    vis.arrowGroup.visible = kind !== 'red';
    vis.arrowGroup.rotation.y = kind === 'purple' ? -Math.PI / 2 : Math.random() < 0.5 ? -Math.PI / 2 : Math.PI / 2;
    vis.arrowMesh.material.color.setHex(col);
    vis.arrowMesh.material.emissive.setHex(col);
    vis.arrowMesh2.visible = kind === 'purple';

    // Dual-choice cyan arrow on the right during purple telegraphs (like original step_48!)
    vis.altArrowGroup.visible = dualChoice;
    vis.altArrowGroup.rotation.y = Math.PI / 2;
  }

  _resolveTelegraphSuccess(kind) {
    if (!this.boss || !this.boss.telegraph) return;
    const tg = this.boss.telegraph;
    this.boss.telegraph = null;
    this.telegraphVis.group.visible = false;
    this.boss.state = 'staggered';
    this.boss.stateTimer = 1.15;

    const rewards = {
      gold: { dmg: 55, pts: 2500, label: '金色回避成功！ +2,500点', flash: 'gold' },
      cyan: { dmg: 68, pts: 3500, label: 'カウンター一撃！ +3,500点', flash: 'cyan' },
      purple: { dmg: 110, pts: 10000, label: '紫・二段打ち決着！ +10,000点', flash: 'purple' },
      red: { dmg: 60, pts: 2500, label: '見切り成功！ ボス怯み +2,500点', flash: 'gold' },
    };
    const r = rewards[kind];
    sound.playCounterSuccess(kind === 'purple');
    sound.playBossHit(true);
    this.cb.onRumble?.(kind === 'purple' ? 0.95 : 0.7, 0.6, kind === 'purple' ? 260 : 170);
    this.shake = Math.max(this.shake, kind === 'purple' ? 0.85 : 0.55);
    this.hitstop = kind === 'purple' ? 0.095 : 0.055;
    this.radialBlur = kind === 'purple' ? 1.0 : 0.65;
    if (kind === 'purple') this.slowMoTimer = 0.28;

    // Physical Dash-In Counter! Hero lunges right up to the Boss's chest leaving afterimages & slams directly into the Boss!
    if (kind === 'cyan' || kind === 'purple') {
      const startPos = this.pos.clone();
      const toBoss = this.boss.pos.clone().sub(this.pos).setY(0);
      const distToBoss = toBoss.length();
      if (distToBoss > 0.1) {
        toBoss.divideScalar(distToBoss);
        const targetHeroPos = this.boss.pos.clone().addScaledVector(toBoss, -2.55);
        this._clampArena(targetHeroPos);
        for (let step = 0; step < 3; step++) {
          const lerpP = startPos.clone().lerp(targetHeroPos, step / 3);
          this._spawnAfterimage(lerpP, Math.atan2(toBoss.x, toBoss.z));
        }
        this.pos.copy(targetHeroPos);
        this.facing = Math.atan2(toBoss.x, toBoss.z);
        this.targetFacing = this.facing;
        this.attackAnimTimer = 0.3;
        const chest = this.boss.pos.clone().addScaledVector(toBoss, -1.2);
        this._spawnSlashArc(chest, this.facing, 5.4, kind === 'purple' ? 0xf7a8be : 0x7cd8d6);
        if (kind === 'purple') {
          this._spawnSlashArc(chest, this.facing + 0.85, 6.2, 0xffd166);
        }
        this.boss.knockVel.addScaledVector(toBoss, kind === 'purple' ? 24 : 16);
        this._spawnGroundCrack(this.boss.pos, kind === 'purple' ? 6.5 : 4.8);
      }
    }

    this._spawnShockwave(this.boss.pos, kind === 'purple' ? 8.2 : 5.6, kind === 'purple' ? 0xc77dff : 0xffd166, 0.42);
    this._spawnShards(this.boss.pos, kind === 'purple' ? 0xc77dff : 0xffd166, 16);
    if (kind === 'purple') this.goldFinisherUsed = true;
    this._addScore(r.pts, 'boss');
    this._emitFloatText(this.boss.pos, `+${r.pts.toLocaleString()}`, kind === 'purple' ? '#f7a8be' : '#ffd166');
    this.cb.onToast(r.label);
    this.cb.onScreenFlash?.(r.flash);
    this.colosseum.cheerBoost = 1;
    this._damageBoss(tg.lowHp && kind === 'purple' ? this.boss.hp : r.dmg, this.pos, true);
  }

  _resolveTelegraphFail(kind) {
    if (!this.boss) return;
    this.boss.telegraph = null;
    this.telegraphVis.group.visible = false;
    this.boss.state = 'idle';
    this.boss.stateTimer = 1.25;

    const dmg = kind === 'purple' ? 30 : 22;
    this._emitFloatText(this.pos, `反撃 −${dmg}`, '#ff7a70');
    this._damagePlayer(dmg, `${this.boss.def.name}の反撃を受けた。`);
    this.cb.onToast(`反撃 −${dmg} HP！`);
  }

  _damageBoss(dmg, sourcePos = this.pos, heavy = false) {
    if (!this.boss || this.boss.hp <= 0) return;
    const staggerMult = this.boss.state === 'staggered' ? 2.2 : 1.0;
    const finalDmg = Math.round(dmg * staggerMult);
    this.boss.hp = Math.max(0, this.boss.hp - finalDmg);
    this._addFever(heavy ? 16 : 9);

    // 3D Boss Part-Breaking System!
    if (!this.boss.leftBroken) {
      this.boss.leftPartHp -= finalDmg;
      if (this.boss.leftPartHp <= 0) {
        this.boss.leftBroken = true;
        this.partsBrokenCount++;
        this.boss.mesh.leftArm.visible = false;
        this.boss.state = 'staggered';
        this.boss.stateTimer = 2.1;
        this.boss.telegraph = null;
        this.telegraphVis.group.visible = false;
        this._addScore(5000, 'boss');
        this._addFever(28);
        sound.playArmorBreak();
        this._spawnShards(this.boss.pos.clone().add(new THREE.Vector3(-1.8, 2, 0)), 0xffd166, 18);
        this._emitFloatText(this.boss.pos, '左部位破壊！ ×2.2追撃！', '#ffe08a');
        this.cb.onToast('💥 左部位破壊！ +5,000点（大ダウン中 2.2倍ダメージ！）');
        this.cb.onScreenFlash?.('gold');
        this.radialBlur = 0.9;
        this.slowMoTimer = 0.25;
      }
    } else if (!this.boss.rightBroken) {
      this.boss.rightPartHp -= finalDmg;
      if (this.boss.rightPartHp <= 0) {
        this.boss.rightBroken = true;
        this.partsBrokenCount++;
        this.boss.mesh.rightArm.visible = false;
        this.boss.state = 'staggered';
        this.boss.stateTimer = 2.3;
        this.boss.telegraph = null;
        this.telegraphVis.group.visible = false;
        this._addScore(8000, 'boss');
        this._addFever(35);
        sound.playArmorBreak();
        this._spawnShards(this.boss.pos.clone().add(new THREE.Vector3(1.8, 2, 0)), 0xf7a8be, 22);
        this._emitFloatText(this.boss.pos, '両部位完全破壊！ +8,000', '#f7a8be');
        this.cb.onToast('💥 両部位完全破壊！ +8,000点（決着の好機！）');
        this.cb.onScreenFlash?.('purple');
      }
    }

    // Visceral physical Boss hit reaction: full-body white flash, elastic recoil, directional sparks, damage number & meaty crunch!
    this.boss.hitFlash = 0.12;
    this.boss.hitRecoil = heavy ? 1.2 : 0.75;
    this._setGroupFlash(this.boss.mesh.bodyGroup, true, 0xffffff, 1.0);

    const away = this.boss.pos.clone().sub(sourcePos).setY(0);
    if (away.lengthSq() < 0.001) away.set(0, 0, -1);
    away.normalize();
    this.boss.knockVel.addScaledVector(away, heavy ? 12 : 6.5);

    const contact = this.boss.pos.clone().addScaledVector(away, -1.6);
    this._spawnImpactFlash(contact, heavy || staggerMult > 1 ? 0xffd166 : 0xf7a8be, heavy || staggerMult > 1);
    this._spawnShards(contact, heavy ? 0xffd166 : 0xf7a8be, heavy ? 10 : 5);
    this._emitFloatText(contact, `${finalDmg}${staggerMult > 1 ? '!!' : heavy ? '!' : ''}`, staggerMult > 1 ? '#ffd166' : '#ffffff');

    sound.playBossHit(heavy);
    this.hitstop = Math.max(this.hitstop, heavy ? 0.055 : 0.032);
    this.shake = Math.max(this.shake, heavy ? 0.48 : 0.25);
    this.cb.onRumble?.(heavy ? 0.75 : 0.4, heavy ? 0.5 : 0.25, heavy ? 140 : 85);

    if (this.boss.hp <= 0) {
      this._onVictory();
    }
  }

  _damagePlayer(dmg, cause) {
    if (this.invulnTimer > 0 || !this._isPlayable()) return;
    if (this.mode === 'practice') {
      this.hp = Math.max(1, this.hp - dmg);
      this.invulnTimer = 0.88;
      this.shake = Math.max(this.shake, 0.4);
      sound.playPlayerHurt();
      this.cb.onScreenFlash?.('red');
      if (this.hp === 1) this.cb.onToast('稽古中：体力は尽きない！ 予兆を見極めよう');
      return;
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.88;
    this.shake = Math.max(this.shake, 0.52);
    sound.playPlayerHurt();
    this.cb.onRumble?.(0.8, 0.5, 180);
    this._spawnShockwave(this.pos, 2.5, 0xff4d4f, 0.25);
    this.cb.onScreenFlash?.('red');

    if (this.hp <= 0) {
      this.lastCause = cause || '力尽きた。';
      this._onGameOver();
    }
  }

  _onVictory() {
    this.state = 'victory';
    this.telegraphVis.group.visible = false;
    sound.playVictory();
    this._addScore(this.mode === 'duel' ? 20000 : 12000, 'boss');
    this.colosseum.cheerBoost = 1;
    this.cb.onBattleEnd({
      victory: true,
      mode: this.mode,
      bossId: this.activeBossDef.id,
      bossName: this.activeBossDef.name,
      weapon: this.selectedWeapon,
      hordeScore: this.hordeScore,
      bossScore: this.bossScore,
      totalScore: this.hordeScore + this.bossScore,
      kills: this.kills,
      maxCombo: this.maxCombo,
      max1s: this.maxKillsIn1s,
      duration: Math.round(this.elapsedBattle * 10) / 10,
      goldEmblem: this.goldFinisherUsed,
      perfectDodges: this.perfectDodgeCount,
      partsBroken: this.partsBrokenCount,
      cause: `${this.activeBossDef.name}を撃破した！`,
    });
  }

  _onGameOver() {
    this.state = 'gameover';
    this.telegraphVis.group.visible = false;
    sound.playDefeat();
    this.cb.onBattleEnd({
      victory: false,
      mode: this.mode,
      bossId: this.activeBossDef.id,
      bossName: this.activeBossDef.name,
      weapon: this.selectedWeapon,
      hordeScore: this.hordeScore,
      bossScore: this.bossScore,
      totalScore: this.hordeScore + this.bossScore,
      kills: this.kills,
      maxCombo: this.maxCombo,
      max1s: this.maxKillsIn1s,
      duration: Math.round(this.elapsedBattle * 10) / 10,
      goldEmblem: false,
      perfectDodges: this.perfectDodgeCount,
      partsBroken: this.partsBrokenCount,
      cause: this.lastCause,
    });
  }

  // --- VFX ---

  _spawnShockwave(pos, maxRadius, colorHex, duration = 0.34) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.96, 30),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, 0.09, pos.z);
    this.vfxGroup.add(mesh);
    this.vfxList.push({ type: 'ring', mesh, age: 0, duration, maxRadius });
  }

  _spawnSlashArc(pos, angle, radius, colorHex) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 2.15, radius * 2.15),
      new THREE.MeshBasicMaterial({
        map: getBrushSlashTexture(),
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = angle - Math.PI / 2;
    mesh.position.set(pos.x, 0.92, pos.z);
    this.vfxGroup.add(mesh);
    this.vfxList.push({ type: 'slash', mesh, age: 0, duration: 0.24 });
  }

  _spawnAfterimage(pos, facing) {
    const ghost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.62, 1.55, 7),
      new THREE.MeshBasicMaterial({
        color: 0x88e6e4,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ghost.position.set(pos.x, 0.9, pos.z);
    ghost.rotation.y = facing;
    this.vfxGroup.add(ghost);
    this.vfxList.push({ type: 'ghost', mesh: ghost, age: 0, duration: 0.26 });
  }

  _spawnGroundCrack(pos, radius = 4.5) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 2, radius * 2),
      new THREE.MeshBasicMaterial({
        map: getGroundCrackTexture(),
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.random() * Math.PI * 2;
    mesh.position.set(pos.x, 0.032, pos.z);
    this.vfxGroup.add(mesh);
    this.vfxList.push({ type: 'crack', mesh, age: 0, duration: 1.35 });
  }

  _spawnFootstepPuff(pos) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xf7e6ea, transparent: true, opacity: 0.55, depthWrite: false })
    );
    mesh.position.set(pos.x + (Math.random() - 0.5) * 0.4, 0.16, pos.z + (Math.random() - 0.5) * 0.4);
    this.vfxGroup.add(mesh);
    this.vfxList.push({ type: 'puff', mesh, age: 0, duration: 0.32 });
  }

  _spawnHitBurst(pos, colorHex) {
    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.58, 0),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
    );
    mesh.position.set(pos.x, 0.95, pos.z);
    this.vfxGroup.add(mesh);
    this.vfxList.push({ type: 'burst', mesh, age: 0, duration: 0.24 });
  }

  _spawnImpactFlash(pos, colorHex, heavy = false) {
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(heavy ? 0.95 : 0.62, 0),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending })
    );
    star.position.set(pos.x, 1.35, pos.z);
    star.scale.set(1.8, 0.35, 1.8);
    star.rotation.y = Math.random() * Math.PI;
    this.vfxGroup.add(star);
    this.vfxList.push({ type: 'burst', mesh: star, age: 0, duration: heavy ? 0.2 : 0.14 });

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.25, 0.65, 16),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ring.position.set(pos.x, 1.35, pos.z);
    ring.lookAt(this.camera.position);
    this.vfxGroup.add(ring);
    this.vfxList.push({ type: 'ring', mesh: ring, age: 0, duration: heavy ? 0.26 : 0.18, maxRadius: heavy ? 3.8 : 2.3 });
  }

  _spawnShards(pos, colorHex, count = 6) {
    if (this.liteMode) count = Math.ceil(count / 2);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18 + Math.random() * 0.12, 0),
        new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.6, flatShading: true })
      );
      mesh.position.set(pos.x, 0.8 + Math.random() * 0.5, pos.z);
      this.vfxGroup.add(mesh);
      const a = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 7;
      this.vfxList.push({
        type: 'shard',
        mesh,
        vel: new THREE.Vector3(Math.cos(a) * spd, 4.5 + Math.random() * 5, Math.sin(a) * spd),
        age: 0,
        duration: 0.42 + Math.random() * 0.22,
      });
    }
  }

  _spawnLightningBeam(fromPos, toPos) {
    const pts = [
      new THREE.Vector3(fromPos.x, 1.2, fromPos.z),
      new THREE.Vector3((fromPos.x + toPos.x) * 0.5 + (Math.random() - 0.5), 2.1, (fromPos.z + toPos.z) * 0.5),
      new THREE.Vector3(toPos.x, 1.2, toPos.z),
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x8ef7ff, transparent: true, opacity: 1 }));
    this.vfxGroup.add(line);
    this.vfxList.push({ type: 'line', mesh: line, age: 0, duration: 0.2 });
  }

  _getMoveVector() {
    let x = this.touchMove.x + this.gamepadMove.x;
    let z = this.touchMove.y + this.gamepadMove.y;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) z -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) z += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    return new THREE.Vector3(x, 0, z);
  }

  _clampArena(vec) {
    const maxR = ARENA_RADIUS - 1.25;
    const r = Math.hypot(vec.x, vec.z);
    if (r > maxR) {
      vec.x = (vec.x / r) * maxR;
      vec.z = (vec.z / r) * maxR;
    }
  }

  // --- MAIN LOOP ---

  _loop(now) {
    requestAnimationFrame(this._loop);
    this.cb.onPollGamepad?.({ isPlayable: this._isPlayable(), paused: this.paused || this.choosingBlessing, state: this.state });
    let dt = Math.min(0.05, (now - this._lastFrame) / 1000);
    this._lastFrame = now;

    if (this.paused || this.choosingBlessing) {
      this._renderScene();
      return;
    }

    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      dt *= 0.32;
    }
    this.radialBlur = Math.max(0, this.radialBlur - dt * 3.2);

    if (this.hitstop > 0) {
      this.hitstop -= dt;
      if (this.shake > 0) {
        this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.25;
        this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.25;
      }
      this._renderScene();
      return;
    }

    this.time += dt;
    this.colosseum.update(this.time, dt);
    this._updateVfx(dt);

    if (this.state === 'title') {
      this._updateTitle(dt);
    } else if (this.state === 'countdown') {
      this._updateCountdown(dt);
    } else if (this._isPlayable()) {
      this._updateBattle(dt);
    }

    this._updateCamera(dt);
    this._renderScene();
  }

  _renderScene() {
    if (this.liteMode || !this.postFX) {
      this.renderer.render(this.scene, this.camera);
    } else {
      const feverVal = this.feverTimer > 0 ? Math.min(1, this.feverTimer / 1.2) : 0;
      this.postFX.render(this.time, this.radialBlur, feverVal);
    }
  }

  _updateTitle(dt) {
    if (this.titleJumping) {
      this.hero.bodyGroup.position.y += this.vy * dt;
      this.vy -= 28 * dt;
      if (this.hero.bodyGroup.position.y <= 0) {
        this.hero.bodyGroup.position.y = 0;
        this.vy = 0;
        this.titleJumping = false;
      }
    } else {
      this.hero.bodyGroup.position.y = (Math.sin(this.time * 2.4) * 0.5 + 0.5) * 0.05;
    }
    this.hero.cloakSlot.rotation.x = 0.16 + Math.sin(this.time * 3.5) * 0.08;
    this.hero.bodyGroup.rotation.set(0, 0, 0);
    this.hero.bodyGroup.scale.set(1, 1, 1);
    this.hero.leftLeg.rotation.x = 0;
    this.hero.rightLeg.rotation.x = 0;
    if (this.hero.ponytail) this.hero.ponytail.rotation.x = Math.sin(this.time * 3.2) * 0.12;
    if (this.hero.eyes) {
      this.blinkTimer -= dt;
      const bs = this.blinkTimer < 0.1 ? 0.15 : 1;
      for (const eg of this.hero.eyes) eg.scale.y = bs;
      if (this.blinkTimer <= 0) this.blinkTimer = 2.6 + Math.random() * 2.4;
    }

    if (this.showcaseFocus === 'equip') {
      this.hero.root.rotation.y = 0.28 + Math.sin(this.time * 0.9) * 0.85;
    } else {
      this.hero.root.rotation.y = 0.28;
    }

    if (this.attackAnimTimer > 0) {
      this.attackAnimTimer -= dt;
      const swing = Math.sin(this.attackAnimTimer * 18);
      this.hero.rightArm.rotation.x = -0.8 + swing * 1.4;
      this.hero.leftArm.rotation.x = -0.4 * swing;
      this.hero.torsoGroup.rotation.y = swing * 0.45;
    } else {
      this.hero.rightArm.rotation.x = -0.35 + Math.sin(this.time * 2.2) * 0.08;
      this.hero.leftArm.rotation.x = Math.sin(this.time * 2.2 + 1) * 0.08;
      this.hero.torsoGroup.rotation.y *= 0.85;
      this.hero.weaponPivot.rotation.x = 0.22;
    }

    if (this.showcaseBoss && this.showcaseBoss.root.visible) {
      this.showcaseBoss.root.position.y = Math.sin(this.time * 2.1) * 0.12;
      this.showcaseBoss.rightArm.rotation.x = Math.sin(this.time * 1.8) * 0.16;
    }

    if (this.spiritFox && this.spiritFox.root.visible) {
      if (this.spiritFox.happyTimer > 0) {
        this.spiritFox.happyTimer = Math.max(0, this.spiritFox.happyTimer - dt);
        this.spiritFox.root.position.y = Math.abs(Math.sin(this.time * 14)) * 0.65;
      } else {
        this.spiritFox.root.position.y = Math.sin(this.time * 2.6) * 0.06;
      }
      const tailSpeed = this.spiritFox.happyTimer > 0 ? 14 : 3.2;
      for (const t of this.spiritFox.tails) {
        t.mesh.rotation.z = t.baseZ + Math.sin(this.time * tailSpeed + t.phase) * 0.18;
      }
    }
  }

  _updateCountdown(dt) {
    this.countdownTimer -= dt;
    const progress = 1 - Math.max(0, this.countdownTimer / 2.4);
    this.colosseum.gateBars.position.y = progress * 8.4;

    const num = Math.ceil(this.countdownTimer);
    if (num !== this.lastCountNum && num >= 1) {
      this.lastCountNum = num;
      sound.playCountdown(false);
      const kanji = ['', '壱', '弐', '参'][num] || String(num);
      this.cb.onCountdown(kanji, '結界が解かれる…');
    }

    if (this.countdownTimer <= 0) {
      sound.playCountdown(true);
      this.cb.onCountdown('開幕！', '');
      setTimeout(() => this.cb.onCountdown(null), 500);
      this.state = this.nextBattleState;
      this.cb.onStateChange(this.state);

      if (this.state === 'duel' || this.state === 'practice') {
        this._enterBossPhase(this.activeBossDef);
      } else {
        sound.setBgmMode('horde');
        this._spawnSquad();
        this._spawnSquad();
        this._spawnSquad();
      }
    }
  }

  _updateBattle(dt) {
    this.elapsedBattle += dt;

    if (this.attackHeld) {
      this.attackHoldTime += dt;
      if ((this.selectedWeapon === 'hammer' || this.selectedWeapon === 'bow') && this.attackHoldTime >= 0.25 && !this.chargeNotified) {
        this.chargeNotified = true;
        sound.playUiClick();
      }
    }

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.dodgeCooldown > 0) this.dodgeCooldown -= dt;
    if (this.attackCooldown > 0) this.attackCooldown -= dt * (this.feverTimer > 0 ? 1.45 : 1);
    if (this.feverTimer > 0) {
      this.feverTimer = Math.max(0, this.feverTimer - dt);
      this.colosseum.cheerBoost = Math.max(this.colosseum.cheerBoost, 0.75);
    }
    if (this.hammerLandingWindow > 0) this.hammerLandingWindow -= dt;
    if (this.katanaWindow > 0) this.katanaWindow -= dt;
    if (this.bowRapidWindow > 0) this.bowRapidWindow -= dt;
    if (this.gauntletWindow > 0) this.gauntletWindow -= dt;
    if (this.armorBreakTimer > 0) this.armorBreakTimer -= dt;
    if (this.perfectDodgeBuff > 0) this.perfectDodgeBuff -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Dynamic Hero Floor Rune Color reflecting combo multiplier / Perfect Dodge aura!
    const runeCol = this.perfectDodgeBuff > 0
      ? 0xffe08a
      : this.combo >= 60 ? 0xff8442 : this.combo >= 30 ? 0xffd166 : this.combo >= 12 ? 0xf7a8be : 0x88e6e4;
    this.hero.runeRing.material.color.setHex(runeCol);
    this.hero.runeRing.material.emissive.setHex(runeCol);

    // Open queued Blessing modal only when grounded and not mid-jump/swing/dodge!
    if (this.blessingDelay > 0) this.blessingDelay = Math.max(0, this.blessingDelay - dt);
    if (
      this.state === 'horde' &&
      this.pendingBlessings > 0 &&
      !this.choosingBlessing &&
      this.blessingDelay <= 0 &&
      this.elapsedBattle - this.lastBlessingAt >= 12 &&
      !this.hammerLeaping &&
      this.vy === 0 &&
      this.hero.bodyGroup.position.y <= 0.18 &&
      this.dodgeTimer <= 0 &&
      this.attackAnimTimer <= 0 &&
      this.hammerSlamTimer <= 0 &&
      this.hitstop <= 0 &&
      this.slowMoTimer <= 0
    ) {
      this.pendingBlessings--;
      this.choosingBlessing = true;
      this.attackHeld = false;
      this.attackHoldTime = 0;
      this.attackBuffer = 0;
      this.dodgeBuffer = 0;
      this.cb.onKeyVisual('attack', false);
      this.cb.onKeyVisual('dodge', false);
      const pool = [...BLESSINGS].sort(() => Math.random() - 0.5).slice(0, 3);
      this.cb.onShowBlessings(pool, this.level);
      return;
    }

    // Consume buffered inputs on first ready frame!
    if (this.dodgeBuffer > 0) {
      this.dodgeBuffer -= dt;
      if (this.dodgeCooldown <= 0 && this.dodgeTimer <= 0) {
        this._executeDodge();
      }
    }
    if (this.attackBuffer > 0) {
      this.attackBuffer -= dt;
      if (this.attackCooldown <= 0) {
        this._executeImmediateAttack();
      }
    }

    // Update Hero 3D Charge / Timing Ring
    const showCharge = (this.attackHeld && (this.selectedWeapon === 'hammer' || this.selectedWeapon === 'bow')) || this.hammerLandingWindow > 0;
    this.hero.chargeRing.visible = showCharge;
    if (showCharge) {
      if (this.hammerLandingWindow > 0) {
        const s = 1.0 + Math.sin(this.time * 28) * 0.14;
        this.hero.chargeRing.scale.setScalar(s);
        this.hero.chargeRing.material.color.setHex(0xffd166);
        this.hero.chargeRing.material.emissive.setHex(0xffb703);
      } else {
        const ratio = Math.min(1, this.attackHoldTime / 0.25);
        this.hero.chargeRing.scale.setScalar(0.65 + ratio * 0.5);
        const col = ratio >= 1 ? 0xffd166 : 0x5ce1e6;
        this.hero.chargeRing.material.color.setHex(col);
        this.hero.chargeRing.material.emissive.setHex(col);
      }
    }

    // Movement & Leap (silky acceleration/deceleration + smooth turning + body lean!)
    let speedRatio = 0;
    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dt;
      this.dodgeGhostTimer = (this.dodgeGhostTimer || 0) - dt;
      if (this.dodgeGhostTimer <= 0) {
        this.dodgeGhostTimer = 0.055;
        this._spawnAfterimage(this.pos, this.facing);
      }
      this.pos.addScaledVector(this.dodgeDir, 21.5 * dt);
      speedRatio = 1.4;
      // Low aerodynamic dodge tuck
      this.hero.bodyGroup.rotation.x = 0.42;
      this.hero.torsoGroup.rotation.y = (0.24 - this.dodgeTimer) * 14;
    } else if (this.hammerLeaping) {
      this.pos.addScaledVector(this.vel, dt);
      this.hero.bodyGroup.position.y += this.vy * dt;
      this.vy -= 32 * dt;
      // Overhead wind-up while rising -> explosive downward swing while falling!
      const falling = this.vy < 0;
      this.hero.bodyGroup.rotation.x = falling ? 0.38 : -0.22;
      this.hero.rightArm.rotation.x = falling ? -0.65 : -2.65;
      this.hero.leftArm.rotation.x = falling ? -0.45 : -2.1;
      this.hero.weaponPivot.rotation.x = falling ? 1.55 : -0.35;
      if (this.hero.bodyGroup.position.y <= 0) {
        this.hero.bodyGroup.position.y = 0;
        this.vy = 0;
        this._hammerLandImpact();
      }
    } else {
      const move = this._getMoveVector();
      const targetVel = new THREE.Vector3();
      if (move.lengthSq() > 0.01) {
        move.normalize();
        const maxSpeed = this.feverTimer > 0 ? 12.8 : 9.8;
        targetVel.copy(move).multiplyScalar(maxSpeed);
        this.targetFacing = Math.atan2(move.x, move.z);
      }
      const accel = move.lengthSq() > 0.01 ? 22 : 16;
      this.moveVel.lerp(targetVel, Math.min(1, dt * accel));
      this.pos.addScaledVector(this.moveVel, dt);
      speedRatio = this.moveVel.length() / 9.8;

      // Smooth shortest-angle facing interpolation
      let diff = this.targetFacing - this.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facing += diff * Math.min(1, dt * 22);

      // Articulated run stride + opposite arm swing + forward sprint lean + turn bank!
      if (speedRatio > 0.08) {
        this.stepPuffTimer -= dt;
        if (this.stepPuffTimer <= 0 && !this.liteMode) {
          this.stepPuffTimer = 0.16;
          this._spawnFootstepPuff(this.pos);
        }
        const stride = Math.sin(this.time * 18) * 0.72 * speedRatio;
        this.hero.leftLeg.rotation.x = stride;
        this.hero.rightLeg.rotation.x = -stride;
        if (this.attackAnimTimer <= 0) {
          this.hero.leftArm.rotation.x = -stride * 0.75;
          this.hero.rightArm.rotation.x = stride * 0.45;
        }
        this.hero.bodyGroup.position.y = Math.abs(Math.sin(this.time * 18)) * 0.14 * speedRatio;
        this.hero.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.hero.bodyGroup.rotation.x, 0.22 * speedRatio, dt * 14);
        this.hero.bodyGroup.rotation.z = THREE.MathUtils.lerp(this.hero.bodyGroup.rotation.z, THREE.MathUtils.clamp(-diff * 0.35, -0.25, 0.25), dt * 14);
      } else {
        this.hero.leftLeg.rotation.x *= 0.78;
        this.hero.rightLeg.rotation.x *= 0.78;
        if (this.attackAnimTimer <= 0) {
          this.hero.leftArm.rotation.x *= 0.8;
          this.hero.rightArm.rotation.x *= 0.8;
        }
        this.hero.bodyGroup.position.y = Math.sin(this.time * 3.2) * 0.04;
        this.hero.bodyGroup.rotation.x *= 0.82;
        this.hero.bodyGroup.rotation.z *= 0.82;
      }
    }
    this._clampArena(this.pos);
    this._resolveBodyCollisions();

    this.hero.root.position.copy(this.pos);
    this.hero.root.rotation.y = this.facing;

    // Update Real-Time 3D Weapon Ribbon Trail!
    const isSwinging = this.attackAnimTimer > 0 || this.hammerLeaping || this.hammerSlamTimer > 0.12;
    const trailCol = this.feverTimer > 0 ? 0xffd166 : this.selectedWeapon === 'katana' ? 0xf7a8be : this.selectedWeapon === 'bow' ? 0x7cd8d6 : this.selectedWeapon === 'gauntlet' ? 0xcfa0ff : 0xff922b;
    this.weaponTrail.update(this.hero.weaponPivot, isSwinging, trailCol);

    // Update Orbiting Thunder Cloak Blessing!
    if (this.thunderCloakLv > 0) {
      this.thunderOrbsGroup.visible = true;
      this.thunderOrbsGroup.position.copy(this.pos);
      this.thunderOrbsGroup.rotation.y += dt * 4.5;
      this.thunderTick -= dt;
      if (this.thunderTick <= 0) {
        this.thunderTick = 0.28;
        for (const e of [...this.enemies]) {
          if (!e.dead && e.pos.distanceTo(this.pos) < 3.1) {
            this._hitEnemy(e, 24 + this.thunderCloakLv * 14, 3.0, this.pos, false);
          }
        }
      }
    }
    this.hero.cloakSlot.rotation.x = 0.16 + speedRatio * 0.35 + Math.sin(this.time * 10) * 0.08;
    if (this.hero.ponytail) {
      this.hero.ponytail.rotation.x = speedRatio * 0.45 + Math.sin(this.time * 9) * 0.1;
    }

    // Natural Hero Eye Blinking
    if (this.hero.eyes) {
      this.blinkTimer -= dt;
      const blinkScale = this.blinkTimer < 0.1 ? 0.15 : 1;
      for (const eg of this.hero.eyes) eg.scale.y = blinkScale;
      if (this.blinkTimer <= 0) this.blinkTimer = 2.6 + Math.random() * 2.4;
    }

    // Weapon-specific Articulated Attack Animations!
    if (this.hammerSlamTimer > 0 && this.dodgeTimer <= 0 && !this.hammerLeaping) {
      // Club physically slammed & planted into the ground right in front of the hero (+Z)!
      this.hammerSlamTimer = Math.max(0, this.hammerSlamTimer - dt);
      const hold = Math.min(1, this.hammerSlamTimer / 0.16);
      this.hero.bodyGroup.rotation.x = 0.36 * hold;
      this.hero.rightArm.rotation.x = -0.45 * hold;
      this.hero.leftArm.rotation.x = -0.35 * hold;
      this.hero.weaponPivot.rotation.x = 1.72 * hold;
      this.hero.weaponPivot.rotation.z = 0;
      this.hero.bodyGroup.scale.set(1 + hold * 0.14, 1 - hold * 0.16, 1 + hold * 0.14);
    } else if (this.attackAnimTimer > 0 && this.dodgeTimer <= 0) {
      this.attackAnimTimer -= dt;
      const t = Math.max(0, this.attackAnimTimer / 0.26);
      const swing = Math.sin(t * Math.PI);
      const w = this.selectedWeapon;
      if (w === 'katana') {
        // Horizontal blade cutting arc right through enemies in front (+Z)!
        const dir = this.katanaStep === 2 ? -1 : 1;
        this.hero.torsoGroup.rotation.y = this.katanaStep === 3 ? (1 - t) * Math.PI * 2 : dir * (1.25 - (1 - t) * 2.5);
        this.hero.rightArm.rotation.x = -1.15;
        this.hero.rightArm.rotation.z = dir * -0.55 * swing;
        this.hero.weaponPivot.rotation.x = 1.35;
        this.hero.weaponPivot.rotation.z = dir * 1.1;
        this.hero.leftArm.rotation.x = -0.6 * swing;
      } else if (w === 'gauntlet') {
        // Direct forward boxing punch ramming straight into enemies (+Z)!
        const leftPunch = this.gauntletStep === 2;
        this.hero.torsoGroup.rotation.y = (leftPunch ? -0.75 : 0.75) * swing;
        this.hero.rightArm.rotation.x = leftPunch ? 0.2 : -1.55 * swing;
        this.hero.leftArm.rotation.x = leftPunch ? -1.55 * swing : 0.2;
        this.hero.rightArm.position.z = leftPunch ? 0.05 : 0.05 + swing * 0.55;
        this.hero.leftArm.position.z = leftPunch ? 0.05 + swing * 0.55 : 0.05;
        this.hero.weaponPivot.rotation.x = 0.8 * swing;
      } else if (w === 'bow') {
        this.hero.torsoGroup.rotation.y = -0.55 * swing;
        this.hero.rightArm.rotation.x = -1.45 * swing;
        this.hero.leftArm.rotation.x = -1.45 * swing;
        this.hero.weaponPivot.rotation.x = 0.35;
      } else {
        this.hero.rightArm.rotation.x = -0.5;
        this.hero.weaponPivot.rotation.x = 1.65 * swing;
      }
      this.hero.bodyGroup.scale.set(1 + swing * 0.1, 1 - swing * 0.1, 1 + swing * 0.1);
    } else if (this.dodgeTimer <= 0 && !this.hammerLeaping) {
      this.hero.torsoGroup.rotation.y *= 0.78;
      this.hero.rightArm.rotation.z *= 0.8;
      this.hero.rightArm.position.z = THREE.MathUtils.lerp(this.hero.rightArm.position.z, 0.05, 0.25);
      this.hero.leftArm.position.z = THREE.MathUtils.lerp(this.hero.leftArm.position.z, 0.05, 0.25);
      this.hero.weaponPivot.rotation.x = THREE.MathUtils.lerp(this.hero.weaponPivot.rotation.x, 0.22, 0.22);
      this.hero.weaponPivot.rotation.z = THREE.MathUtils.lerp(this.hero.weaponPivot.rotation.z, 0, 0.22);
      this.hero.bodyGroup.scale.lerp(new THREE.Vector3(1, 1, 1), 0.24);
    }

    // Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.dir, p.speed * dt);
      p.mesh.position.copy(p.pos);

      let remove = p.life <= 0 || Math.hypot(p.pos.x, p.pos.z) > ARENA_RADIUS + 1;
      for (const e of [...this.enemies]) {
        const hitRad = p.piercing ? 1.35 : 0.95;
        if (!e.dead && !p.hitSet.has(e) && p.pos.distanceTo(e.pos) < e.radius + hitRad) {
          p.hitSet.add(e);
          if (p.piercing) {
            e.markedTimer = 1.65;
            this._spawnShockwave(e.pos, 1.9, 0xffd166, 0.2);
          }
          this._hitEnemy(e, p.damage, 2.2, p.pos, p.piercing);
          if (!p.piercing && p.hitSet.size >= (p.maxHits || 1)) {
            remove = true;
            break;
          }
        }
      }
      if (this.boss && !p.hitSet.has(this.boss) && p.pos.distanceTo(this.boss.pos) < 2.5) {
        p.hitSet.add(this.boss);
        this._damageBoss(Math.round(p.damage * 0.6), p.pos, p.piercing);
        if (!p.piercing) remove = true;
      }

      if (remove) {
        this.vfxGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Horde phase logic (3-Act Escalating Pacing)
    if (this.state === 'horde') {
      this.waveTimer -= dt;
      if (this.waveAct === 1 && this.waveTimer <= 30) {
        this.waveAct = 2;
        sound.playLevelUp();
        this.cb.onToast('🔥 第二陣 — 大鎧武者・提灯鬼 参戦！');
        this.cb.onScreenFlash?.('gold');
      } else if (this.waveAct === 2 && this.waveTimer <= 15) {
        this.waveAct = 3;
        sound.playBossRoar();
        this.cb.onToast('⚡ 最終波 — 百鬼夜行 総力戦！');
        this.cb.onScreenFlash?.('purple');
      }
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnSquad();
        this.spawnTimer = this.waveAct === 3 ? 0.95 : this.waveAct === 2 ? 1.22 : 1.42;
      }

      let activeWindups = 0;
      for (const e of this.enemies) if (e.windupTimer > 0) activeWindups++;

      for (const e of this.enemies) {
        if (e.knockVel && e.knockVel.lengthSq() > 0.04) {
          e.pos.addScaledVector(e.knockVel, dt);
          e.knockVel.multiplyScalar(Math.exp(-10.5 * dt));
          this._clampArena(e.pos);
        }
        if (e.hitSquash > 0) {
          e.hitSquash = Math.max(0, e.hitSquash - dt * 7);
          const baseS = e.type === 'armored' ? 1.36 : e.type === 'bomber' ? 1.08 : e.type === 'runner' ? 0.96 : 1.0;
          e.mesh.root.scale.set(baseS * (1 + e.hitSquash * 0.26), baseS * (1 - e.hitSquash * 0.28), baseS * (1 + e.hitSquash * 0.26));
        }
        if (e.markedTimer > 0) {
          e.markedTimer -= dt;
          e.mesh.head.material.emissive.setHex(0xffc43d);
          e.mesh.head.material.emissiveIntensity = 1.25;
          continue;
        } else if (e.flashTimer > 0) {
          e.flashTimer -= dt;
          if (e.flashTimer <= 0) {
            this._setGroupFlash(e.mesh.bodyGroup, false);
          }
        } else {
          e.mesh.head.material.emissive.setHex(e.type === 'bomber' ? 0xff4500 : 0x000000);
          e.mesh.head.material.emissiveIntensity = e.type === 'bomber' ? 0.75 : 0;
        }

        const toHero = this.pos.clone().sub(e.pos).setY(0);
        const dist = toHero.length();
        const animSpeed = e.type === 'runner' ? 16 : e.type === 'armored' ? 8 : 11;

        // Flap Tengu wings continuously!
        if (e.mesh.wings) {
          for (const w of e.mesh.wings) {
            w.pivot.rotation.y = w.dir * (0.2 + Math.sin(this.time * 18 + e.phase) * 0.55);
          }
        }

        if (dist > 0.01) {
          toHero.divideScalar(dist);
          if (e.windupTimer > 0) {
            // Visible attack windup telegraph before striking!
            e.windupTimer -= dt;
            e.mesh.head.material.emissive.setHex(0xff3b2f);
            e.mesh.head.material.emissiveIntensity = 1.2;
            if (e.mesh.rightArm) e.mesh.rightArm.rotation.x = -1.6;
            if (e.mesh.bodyGroup) e.mesh.bodyGroup.rotation.x = -0.18;
            if (e.windupTimer <= 0) {
              if (e.mesh.rightArm) e.mesh.rightArm.rotation.x = 0.85;
              if (dist <= e.radius + 1.45) {
                const nameMap = { soldier: '足軽霊', runner: '烏天狗', armored: '大鎧武者', bomber: '提灯鬼' };
                this._damagePlayer(e.damage, `${nameMap[e.type]}の攻撃を受けた。`);
              }
              e.attackCd = 1.05;
            }
          } else if (dist > e.radius + 0.85) {
            e.pos.addScaledVector(toHero, e.speed * dt);
            const stride = Math.sin(this.time * animSpeed + e.phase);
            if (e.mesh.leftLeg) e.mesh.leftLeg.rotation.x = stride * 0.65;
            if (e.mesh.rightLeg) e.mesh.rightLeg.rotation.x = -stride * 0.65;
            if (e.mesh.leftArm) e.mesh.leftArm.rotation.x = -stride * 0.5;
            if (e.mesh.rightArm) e.mesh.rightArm.rotation.x = stride * 0.4;
            if (e.mesh.bodyGroup) e.mesh.bodyGroup.rotation.x = 0.14;
          } else {
            e.attackCd -= dt;
            if (e.attackCd <= 0 && activeWindups < 3) {
              activeWindups++;
              e.windupTimer = 0.45; // Fair, readable telegraph window for Perfect Dodge!
              this._spawnShockwave(e.pos, 1.85, 0xff4d4f, 0.34);
            }
          }
          e.mesh.root.rotation.y = Math.atan2(toHero.x, toHero.z);
        }
        e.mesh.root.position.set(e.pos.x, Math.abs(Math.sin(this.time * animSpeed + e.phase)) * 0.12, e.pos.z);
      }

      if (this.waveTimer <= 0) {
        this.state = 'boss';
        this._enterBossPhase(this.activeBossDef);
      }
    }

    // Update pickable Spirit Orbs (magnet pull + collect!)
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.life -= dt;
      o.mesh.rotation.y += dt * 3.5;
      o.mesh.position.y = 0.85 + Math.sin(this.time * 5 + o.phase) * 0.22;
      const toHero = this.pos.clone().sub(o.pos).setY(0);
      const d = toHero.length();
      const pullRadius = this.soulDrainLv > 0 ? 9.5 : 5.0;
      if (d < pullRadius && d > 0.05) {
        o.pos.addScaledVector(toHero.divideScalar(d), 15 * dt);
        o.mesh.position.x = o.pos.x;
        o.mesh.position.z = o.pos.z;
      }
      if (d < 1.35) {
        this.vfxGroup.remove(o.mesh);
        this.orbs.splice(i, 1);
        if (o.kind === 'heal') {
          this.hp = Math.min(this.maxHp, this.hp + 25);
          sound.playLevelUp();
          this._emitFloatText(this.pos, '回復の勾玉 +25 HP', '#74e39a');
        } else {
          this._addFever(32);
          sound.playPerfectDodge();
          this._emitFloatText(this.pos, '桜花の魂 +32%', '#f7a8be');
        }
      } else if (o.life <= 0) {
        this.vfxGroup.remove(o.mesh);
        this.orbs.splice(i, 1);
      }
    }

    // Update Boss Signature Hazards
    for (let i = this.bossHazards.length - 1; i >= 0; i--) {
      const hz = this.bossHazards[i];
      hz.life -= dt;
      if (hz.type === 'foxfire') {
        const toH = this.pos.clone().sub(hz.pos).setY(0);
        const d = toH.length();
        if (d > 0.1) hz.pos.addScaledVector(toH.divideScalar(d), 4.2 * dt);
        hz.mesh.position.set(hz.pos.x, 1.15 + Math.sin(this.time * 8 + i) * 0.2, hz.pos.z);
        if (d < 1.25) {
          this._damagePlayer(hz.dmg, '蒼狐火に触れた。');
          this.vfxGroup.remove(hz.mesh);
          this.bossHazards.splice(i, 1);
          continue;
        }
      } else if (hz.type === 'firewave') {
        hz.radius += 9.5 * dt;
        const s = hz.radius / 2.2;
        hz.mesh.scale.setScalar(s);
        hz.mesh.material.opacity = Math.max(0, (hz.life / 2.0) * 0.85);
        const distH = this.pos.distanceTo(hz.pos);
        if (Math.abs(distH - hz.radius) < 1.0 && this.dodgeTimer <= 0 && !this.hammerLeaping) {
          this._damagePlayer(hz.dmg, '鬼火衝撃波に呑まれた。');
        }
      } else if (hz.type === 'boss_tornado') {
        hz.pos.addScaledVector(hz.dir, 6.5 * dt);
        hz.mesh.position.set(hz.pos.x, 2.2, hz.pos.z);
        hz.mesh.rotation.y += dt * 12;
        if (this.pos.distanceTo(hz.pos) < 1.9 && this.dodgeTimer <= 0) {
          this._damagePlayer(hz.dmg, '鞍馬の旋風に巻き込まれた。');
        }
      } else if (hz.type === 'beam') {
        hz.armTimer -= dt;
        hz.mesh.material.opacity = hz.armTimer > 0 ? 0.25 : 0.88;
        if (hz.armTimer <= 0) {
          // Check distance to beam centerline
          const rel = this.pos.clone().sub(hz.origin);
          const perp = Math.abs(rel.x * Math.cos(hz.angle) - rel.z * Math.sin(hz.angle));
          const along = Math.abs(rel.x * Math.sin(hz.angle) + rel.z * Math.cos(hz.angle));
          if (perp < 1.05 && along < 9.0 && this.dodgeTimer <= 0) {
            this._damagePlayer(hz.dmg, '八岐大蛇の紫電龍息を受けた。');
          }
        }
      } else if (hz.type === 'player_tornado') {
        hz.pos.addScaledVector(hz.dir, 7.2 * dt);
        hz.mesh.position.set(hz.pos.x, 2.3, hz.pos.z);
        hz.mesh.rotation.y += dt * 14;
        hz.tick -= dt;
        if (hz.tick <= 0) {
          hz.tick = 0.2;
          for (const e of [...this.enemies]) {
            if (!e.dead && e.pos.distanceTo(hz.pos) < 3.4) {
              this._hitEnemy(e, 26 + this.tornadoLv * 12, 4.0, hz.pos, false);
            }
          }
        }
      } else if (hz.type === 'pool') {
        hz.armTimer -= dt;
        hz.mesh.material.opacity = hz.armTimer > 0 ? 0.25 : 0.62;
        if (hz.armTimer <= 0 && this.pos.distanceTo(hz.pos) < 2.45) {
          this._damagePlayer(hz.dmg, '大妖の霊域に踏み込んだ。');
        }
      }
      if (hz.life <= 0) {
        this.vfxGroup.remove(hz.mesh);
        this.bossHazards.splice(i, 1);
      }
    }

    if (this.boss && (this.state === 'boss' || this.state === 'duel' || this.state === 'practice')) {
      this._updateBoss(dt);
    }

    this._pushHud();
  }

  _updateBoss(dt) {
    const b = this.boss;
    // Dramatic sky-drop entrance!
    if (b.dropY > 0) {
      b.dropY = Math.max(0, b.dropY - dt * 24);
      b.mesh.root.position.set(b.pos.x, b.dropY, b.pos.z);
      if (b.dropY === 0) {
        sound.playHammerSlam(true);
        this.shake = 0.72;
        this._spawnShockwave(b.pos, 8.5, 0xf7a8be, 0.48);
        this._spawnGroundCrack(b.pos, 7.2);
        this._spawnShards(b.pos, 0xffd166, 14);
      }
      return;
    }

    // Apply physical Boss knockback skid + hit-flash decay + elastic hit-recoil!
    if (b.knockVel && b.knockVel.lengthSq() > 0.04) {
      b.pos.addScaledVector(b.knockVel, dt);
      b.knockVel.multiplyScalar(Math.exp(-8.5 * dt));
      this._clampArena(b.pos);
    }
    if (b.hitFlash > 0) {
      b.hitFlash -= dt;
      if (b.hitFlash <= 0) {
        this._setGroupFlash(b.mesh.bodyGroup, false);
      }
    }
    if (b.hitRecoil > 0) {
      b.hitRecoil = Math.max(0, b.hitRecoil - dt * 5.2);
    }

    const toHero = this.pos.clone().sub(b.pos).setY(0);
    const dist = toHero.length();
    if (dist > 0.01) {
      b.mesh.root.rotation.y = Math.atan2(toHero.x, toHero.z);
    }

    const recoilJitter = b.hitRecoil > 0 ? Math.sin(this.time * 65) * b.hitRecoil * 0.22 : 0;

    if (!b.enraged && b.hp <= b.maxHp * 0.5) {
      b.enraged = true;
      sound.playBossRoar();
      this.shake = Math.max(this.shake, 0.55);
      this.cb.onToast(`🔥 ${b.def.name} が本気を出した！`);
      this.cb.onScreenFlash?.('red');
    }

    if (b.state === 'idle') {
      b.stateTimer -= dt;
      b.hazardCd -= dt;
      if (b.hazardCd <= 0) {
        b.hazardCd = b.enraged ? 4.4 : 5.5;
        this._spawnBossSignatureHazard();
      }
      if (dist > 6.2) {
        b.pos.addScaledVector(toHero.normalize(), 3.8 * dt);
      }
      b.mesh.root.position.set(b.pos.x + recoilJitter, Math.abs(Math.sin(this.time * 4.5)) * 0.22, b.pos.z);
      if (b.mesh.bodyGroup) {
        const sq = b.hitRecoil * 0.14;
        b.mesh.bodyGroup.scale.set(1 + sq + Math.sin(this.time * 3) * 0.03, 1 - sq - Math.sin(this.time * 3) * 0.03, 1 + sq);
        b.mesh.bodyGroup.rotation.x = -b.hitRecoil * 0.26;
      }
      b.mesh.rightArm.rotation.x = Math.sin(this.time * 3.5) * 0.3 - b.hitRecoil * 0.5;
      b.mesh.leftArm.rotation.x = -Math.sin(this.time * 3.5) * 0.25 - b.hitRecoil * 0.4;
      if (b.stateTimer <= 0) {
        this._startBossTelegraph();
      }
    } else if (b.state === 'telegraph' && b.telegraph) {
      const tg = b.telegraph;
      tg.timer -= dt;
      tg.progress = 1 - Math.max(0, tg.timer / tg.duration);

      if (tg.kind !== 'red') {
        this.telegraphVis.group.position.set(this.pos.x, 0, this.pos.z);
      } else {
        if (this.pos.distanceTo(tg.origin) > 3.2 && this.dodgeTimer <= 0) {
          this._resolveTelegraphSuccess('red');
          return;
        }
      }

      const pulse = 1 + Math.sin(this.time * 24) * 0.07;
      this.telegraphVis.ring.scale.setScalar(pulse);
      this.telegraphVis.hazardDisc.rotation.z = this.time * 0.55;
      b.mesh.root.position.set(b.pos.x + recoilJitter, 0, b.pos.z);
      b.mesh.rightArm.rotation.x = -1.65 * tg.progress;
      b.mesh.leftArm.rotation.x = -1.1 * tg.progress;
      if (b.mesh.bodyGroup) {
        const sq = b.hitRecoil * 0.12;
        b.mesh.bodyGroup.rotation.x = -0.18 * tg.progress - b.hitRecoil * 0.2;
        b.mesh.bodyGroup.scale.set(1 + tg.progress * 0.08 + sq, 1 - tg.progress * 0.06 - sq, 1 + tg.progress * 0.08 + sq);
      }

      if (tg.timer <= 0) {
        this._resolveTelegraphFail(tg.kind);
      }
    } else if (b.state === 'staggered') {
      b.stateTimer -= dt;
      b.mesh.root.position.set(b.pos.x + Math.sin(this.time * 48) * 0.18, 0, b.pos.z);
      if (b.mesh.bodyGroup) {
        b.mesh.bodyGroup.rotation.x = -0.34 - b.hitRecoil * 0.18;
      }
      b.mesh.rightArm.rotation.x = 0.65;
      b.mesh.leftArm.rotation.x = 0.65;
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.stateTimer = b.enraged ? 0.92 : 1.15;
      }
    }
  }

  _resolveBodyCollisions() {
    if (this.boss && this.boss.hp > 0 && this.boss.dropY <= 0) {
      const dx = this.pos.x - this.boss.pos.x;
      const dz = this.pos.z - this.boss.pos.z;
      const d = Math.hypot(dx, dz);
      const minD = 2.45;
      if (d < minD && d > 0.0001) {
        const push = minD - d;
        this.pos.x += (dx / d) * push;
        this.pos.z += (dz / d) * push;
        this._clampArena(this.pos);
      }
    }

    if (this.dodgeTimer <= 0 && !this.hammerLeaping) {
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = this.pos.x - e.pos.x;
        const dz = this.pos.z - e.pos.z;
        const d = Math.hypot(dx, dz);
        const minD = 0.72 + e.radius;
        if (d < minD && d > 0.0001) {
          const overlap = minD - d;
          this.pos.x += (dx / d) * overlap * 0.45;
          this.pos.z += (dz / d) * overlap * 0.45;
          e.pos.x -= (dx / d) * overlap * 0.55;
          e.pos.z -= (dz / d) * overlap * 0.55;
        }
      }
    }

    const n = this.enemies.length;
    for (let i = 0; i < n; i++) {
      const a = this.enemies[i];
      if (a.dead) continue;
      for (let j = i + 1; j < n; j++) {
        const b = this.enemies[j];
        if (b.dead) continue;
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const d = Math.hypot(dx, dz);
        const minD = (a.radius + b.radius) * 0.78;
        if (d < minD && d > 0.0001) {
          const half = (minD - d) * 0.42;
          const nx = dx / d;
          const nz = dz / d;
          a.pos.x -= nx * half;
          a.pos.z -= nz * half;
          b.pos.x += nx * half;
          b.pos.z += nz * half;
        }
      }
    }
  }

  _updateVfx(dt) {
    for (let i = this.vfxList.length - 1; i >= 0; i--) {
      const v = this.vfxList[i];
      v.age += dt;
      const t = Math.min(1, v.age / v.duration);
      if (v.type === 'ring') {
        const s = 0.5 + t * v.maxRadius;
        v.mesh.scale.setScalar(s);
        v.mesh.material.opacity = (1 - t) * 0.92;
      } else if (v.type === 'slash') {
        v.mesh.scale.setScalar(0.8 + t * 0.5);
        v.mesh.material.opacity = 1 - t;
      } else if (v.type === 'burst') {
        v.mesh.scale.setScalar(1 + t * 1.7);
        v.mesh.material.opacity = 1 - t;
      } else if (v.type === 'shard') {
        v.mesh.position.addScaledVector(v.vel, dt);
        v.vel.y -= 18 * dt;
        v.mesh.rotation.x += dt * 9;
        v.mesh.rotation.y += dt * 7;
        v.mesh.scale.setScalar(1 - t);
      } else if (v.type === 'dying') {
        v.mesh.position.addScaledVector(v.vel, dt);
        v.vel.y -= 24 * dt;
        v.mesh.rotation.y += v.spin * dt;
        v.mesh.rotation.x += v.spin * 0.6 * dt;
        v.mesh.scale.setScalar(Math.max(0.01, v.baseScale * (1 - t * 0.95)));
      } else if (v.type === 'ghost') {
        v.mesh.material.opacity = (1 - t) * 0.55;
        v.mesh.scale.setScalar(1 + t * 0.25);
      } else if (v.type === 'crack') {
        v.mesh.material.opacity = Math.max(0, (1 - t) * 0.88);
      } else if (v.type === 'puff') {
        v.mesh.position.y += dt * 0.75;
        v.mesh.scale.setScalar(1 + t * 1.4);
        v.mesh.material.opacity = (1 - t) * 0.55;
      } else if (v.type === 'line') {
        v.mesh.material.opacity = 1 - t;
      }
      if (t >= 1) {
        this.vfxGroup.remove(v.mesh);
        if (v.type !== 'dying') {
          v.mesh.geometry?.dispose();
          v.mesh.material?.dispose();
        }
        this.vfxList.splice(i, 1);
      }
    }
  }

  _updateCamera(dt) {
    const targetPos = new THREE.Vector3();
    const lookAt = new THREE.Vector3();

    if (this.state === 'title') {
      if (this.showcaseFocus === 'equip') {
        targetPos.set(-1.5, 2.5, -7.2);
        lookAt.set(-2.3, 1.5, -11.5);
      } else if (this.showcaseFocus === 'fox') {
        targetPos.set(0.8, 2.7, -5.2);
        lookAt.set(-0.3, 1.5, -11.6);
      } else if (this.showcaseFocus === 'duel') {
        targetPos.set(0.5, 4.6, -13.5);
        lookAt.set(0.4, 2.8, -23.2);
      } else {
        targetPos.set(0.35, 3.65, -3.2);
        lookAt.set(-0.15, 2.8, -15.6);
      }
    } else if (this.cameraMode === 'topdown') {
      targetPos.set(this.pos.x * 0.65, 22, this.pos.z * 0.65 + 11.5);
      lookAt.set(this.pos.x * 0.6, 0.5, this.pos.z * 0.6 - 1.5);
    } else {
      if (this.boss && (this.state === 'boss' || this.state === 'duel' || this.state === 'practice')) {
        targetPos.set(this.pos.x * 0.58, 12.6, this.pos.z + 13.4);
        lookAt.set((this.pos.x + this.boss.pos.x) * 0.5, 1.5, (this.pos.z + this.boss.pos.z) * 0.5 - 1.0);
      } else {
        targetPos.set(this.pos.x * 0.72, 13.8, this.pos.z + 12.6);
        lookAt.set(this.pos.x * 0.75, 0.8, this.pos.z - 2.2);
      }
    }

    this.camera.position.lerp(targetPos, Math.min(1, dt * 6.5));
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 2.4);
      this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.9;
      this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.9;
    }
    this.camera.lookAt(lookAt);
  }

  _pushHud() {
    const mult = this.combo >= 60 ? 4 : this.combo >= 30 ? 3 : this.combo >= 12 ? 2 : 1;
    let gauge = '';
    if (this.selectedWeapon === 'gauntlet') {
      gauge = `霊気 ${'◆'.repeat(this.gauntletChi)}${'◇'.repeat(2 - this.gauntletChi)}`;
    } else if (this.selectedWeapon === 'katana') {
      gauge = `満月桜斬 ${'◆'.repeat(this.katanaFullCombos)}${'◇'.repeat(3 - this.katanaFullCombos)}`;
    } else if (this.selectedWeapon === 'hammer' && this.hammerLandingWindow > 0) {
      gauge = '⚡ 地鳴り余波受付中！';
    } else if (this.selectedWeapon === 'bow' && this.bowRapidWindow > 0) {
      gauge = `⚡ 連射滅却受付 (${this.bowRapidCount}/2)`;
    }

    this.cb.onHudUpdate({
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      score: this.hordeScore + this.bossScore,
      level: this.level,
      kills: this.kills,
      timer: this.state === 'horde' ? Math.max(0, Math.ceil(this.waveTimer)) : Math.floor(this.elapsedBattle),
      isCountdownTimer: this.state === 'horde',
      combo: this.combo,
      comboMult: mult,
      armorBreak: this.armorBreakTimer > 0,
      fireLv: this.fireLv,
      lightningLv: this.lightningLv,
      shadowLv: this.shadowLv,
      tornadoLv: this.tornadoLv,
      thunderCloakLv: this.thunderCloakLv,
      soulDrainLv: this.soulDrainLv,
      feverGauge: Math.floor(this.feverGauge),
      feverActive: this.feverTimer > 0,
      feverPct: this.feverTimer > 0 ? (this.feverTimer / 7.2) * 100 : this.feverGauge,
      gauge,
      boss: this.boss
        ? {
            name: this.boss.def.name,
            hp: this.boss.hp,
            maxHp: this.boss.maxHp,
            leftBroken: this.boss.leftBroken,
            rightBroken: this.boss.rightBroken,
            staggered: this.boss.state === 'staggered',
            telegraph: this.boss.telegraph,
          }
        : null,
    });
  }
}

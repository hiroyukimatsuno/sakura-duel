import './style.css';
import { CrimsonCrestGame } from './game.js';
import { renderWeaponThumbnails } from './meshes.js';
import { GamepadManager } from './gamepad.js';
import {
  WEAPONS,
  WEAPON_ORDER,
  BOSSES,
  HELMETS,
  CLOAKS,
  DEFAULT_LEADERBOARD,
} from './data.js';
import { sound } from './audio.js';

const SAVE_KEY = 'sakura_duel_save_v1';

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        bestScore: parsed.bestScore || 0,
        best1s: parsed.best1s || 0,
        totalRuns: parsed.totalRuns || 0,
        selectedWeapon: parsed.selectedWeapon || 'hammer',
        selectedHelmet: parsed.selectedHelmet || 'default_helm',
        selectedCloak: parsed.selectedCloak || 'crimson_cloak',
        unlockedHelmets: parsed.unlockedHelmets || ['default_helm'],
        unlockedCloaks: parsed.unlockedCloaks || ['crimson_cloak'],
        forgedWeapons: parsed.forgedWeapons || [],
        clearedDuels: parsed.clearedDuels || [],
        goldDuels: parsed.goldDuels || [],
        foxPets: parsed.foxPets || 0,
        leaderboard: parsed.leaderboard || [...DEFAULT_LEADERBOARD],
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    bestScore: 0,
    best1s: 0,
    totalRuns: 0,
    selectedWeapon: 'hammer',
    selectedHelmet: 'default_helm',
    selectedCloak: 'crimson_cloak',
    unlockedHelmets: ['default_helm'],
    unlockedCloaks: ['crimson_cloak'],
    forgedWeapons: [],
    clearedDuels: [],
    goldDuels: [],
    foxPets: 0,
    leaderboard: [...DEFAULT_LEADERBOARD],
  };
}

let save = loadSave();
function persistSave() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // ignore
  }
}

const $ = (id) => document.getElementById(id);

// Inject subtle full-screen flash / low-HP vignette layer + 3D floating combat text layer
const fxOverlay = document.createElement('div');
fxOverlay.id = 'screen-fx-overlay';
fxOverlay.className = 'screen-fx-overlay';
document.getElementById('app').appendChild(fxOverlay);

const worldFloatLayer = document.createElement('div');
worldFloatLayer.id = 'world-float-layer';
worldFloatLayer.className = 'world-float-layer';
document.getElementById('app').appendChild(worldFloatLayer);

const els = {
  canvas: $('game-canvas'),
  titleScreen: $('title-screen'),
  weaponGrid: $('weapon-grid'),
  weaponDesc: $('weapon-desc'),
  btnTestStrike: $('btn-test-strike'),
  testPips: $('test-pips'),
  testLabel: $('test-label'),
  bestScore: $('best-score'),
  best1s: $('best-1s'),
  pillHelmCount: $('pill-helm-count'),
  btnSound: $('btn-sound'),
  countdownOverlay: $('countdown-overlay'),
  countdownText: $('countdown-text'),
  countdownSub: $('countdown-sub'),
  hud: $('hud'),
  hudHpText: $('hud-hp-text'),
  hudHpFill: $('hud-hp-fill'),
  hudScore: $('hud-score'),
  hudProcs: $('hud-procs'),
  hudLevel: $('hud-level'),
  hudKills: $('hud-kills'),
  hudTimer: $('hud-timer'),
  hudWeaponGauge: $('hud-weapon-gauge'),
  bossBanner: $('boss-banner'),
  bossBannerTitle: $('boss-banner-title'),
  bossHpFill: $('boss-hp-fill'),
  bossTelegraphHint: $('boss-telegraph-hint'),
  bossTelegraphBarWrap: $('boss-telegraph-bar-wrap'),
  bossTelegraphBar: $('boss-telegraph-bar'),
  bossCallout: $('boss-action-callout'),
  bossCalloutMain: $('boss-callout-main'),
  bossCalloutSub: $('boss-callout-sub'),
  bossCalloutBar: $('boss-callout-bar'),
  comboBadge: $('combo-badge'),
  comboNum: $('combo-num'),
  comboMult: $('combo-mult'),
  floatingFeed: $('floating-feed'),
  multikillPopup: $('multikill-popup'),
  btnKeyAttack: $('btn-key-attack'),
  btnKeyDodge: $('btn-key-dodge'),
  btnKeyFever: $('btn-key-fever'),
  hudFeverFill: $('hud-fever-fill'),
  keycapFeverLabel: $('keycap-fever-label'),
  bossPartsPips: $('boss-parts-pips'),
  modalBackdrop: $('modal-backdrop'),
  modals: {
    howto: $('modal-howto'),
    equip: $('modal-equip'),
    fox: $('modal-fox'),
    duel: $('modal-duel'),
    records: $('modal-records'),
    blessings: $('modal-blessings'),
    settings: $('modal-settings'),
    pause: $('modal-pause'),
    result: $('modal-result'),
  },
};

let lastResult = null;
let lastRunConfig = { mode: 'arena', bossIndex: 0 };
let multiKillTimer = null;
let flashTimer = null;
let gamepadMgr = null;
let activeBlessingChoices = [];
let blessingFocusIdx = 0;
let blessingOpenedAt = 0;

let isGamepadInput = false;
let modalFocusIdx = 0;

function getActiveModalNode() {
  if (els.modalBackdrop.classList.contains('hidden')) return null;
  for (const node of Object.values(els.modals)) {
    if (node && !node.classList.contains('hidden')) return node;
  }
  return null;
}

function getModalButtons(modalNode) {
  if (!modalNode) return [];
  return [...modalNode.querySelectorAll('button:not([disabled]):not(.modal-close):not(.locked)')].filter(
    (b) => b.offsetParent !== null
  );
}

function updateModalGamepadFocus(reset = false) {
  document.querySelectorAll('.gp-focus').forEach((el) => el.classList.remove('gp-focus'));
  if (!isGamepadInput || game.choosingBlessing) return;
  const modal = getActiveModalNode();
  const btns = getModalButtons(modal);
  if (btns.length === 0) return;
  if (reset || modalFocusIdx >= btns.length) modalFocusIdx = 0;
  if (modalFocusIdx < 0) modalFocusIdx = btns.length - 1;
  const target = btns[modalFocusIdx];
  target.classList.add('gp-focus');
  target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function setInputPromptMode(isGamepad) {
  isGamepadInput = isGamepad;
  const moveKey = $('keycap-move-key');
  const atkKey = $('keycap-attack-key');
  const dodgeKey = $('keycap-dodge-key');
  const feverKey = $('keycap-fever-key');
  if (moveKey) moveKey.textContent = isGamepad ? 'Lスティック' : 'WASD / 矢印';
  if (atkKey) atkKey.textContent = isGamepad ? 'A / ×' : 'SPACE';
  if (dodgeKey) dodgeKey.textContent = isGamepad ? 'B / ○' : 'SHIFT';
  if (feverKey) feverKey.textContent = isGamepad ? 'Y / △' : 'E / Q';
  const tcMove = $('tc-move');
  const tcAtk = $('tc-attack');
  const tcDodge = $('tc-dodge');
  const tcFever = $('tc-fever');
  if (tcMove) tcMove.textContent = isGamepad ? 'Lスティック' : 'WASD / 矢印';
  if (tcAtk) tcAtk.textContent = isGamepad ? 'A / ×' : 'SPACE / クリック';
  if (tcDodge) tcDodge.textContent = isGamepad ? 'B / ○' : 'SHIFT';
  if (tcFever) tcFever.textContent = isGamepad ? 'Y / △' : 'E / △';
  if (!isGamepad) {
    document.querySelectorAll('.gp-focus').forEach((el) => el.classList.remove('gp-focus'));
  }
}

// Render genuine 3D lit weapon thumbnails once at startup
let weaponThumbs = {};
try {
  weaponThumbs = renderWeaponThumbnails();
} catch {
  weaponThumbs = {};
}

function openModal(name) {
  els.modalBackdrop.classList.remove('hidden');
  const isShowcase = name === 'equip' || name === 'fox' || name === 'duel';
  els.modalBackdrop.classList.toggle('showcase-open', isShowcase);
  Object.entries(els.modals).forEach(([k, node]) => {
    node.classList.toggle('hidden', k !== name);
  });
  if (name === 'equip') game.setShowcaseFocus('equip');
  else if (name === 'fox') game.setShowcaseFocus('fox');
  else if (name === 'duel') game.setShowcaseFocus('duel');
  updateModalGamepadFocus(true);
}

function closeModals() {
  els.modalBackdrop.classList.add('hidden');
  els.modalBackdrop.classList.remove('showcase-open');
  Object.values(els.modals).forEach((node) => node.classList.add('hidden'));
  game.setShowcaseFocus('title');
}

function triggerScreenFlash(kind) {
  fxOverlay.classList.remove('flash-gold', 'flash-cyan', 'flash-purple', 'flash-red');
  void fxOverlay.offsetWidth;
  fxOverlay.classList.add(`flash-${kind}`);
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => {
    fxOverlay.classList.remove(`flash-${kind}`);
  }, 260);
}

function addToast(text) {
  while (els.floatingFeed.children.length >= 2) {
    els.floatingFeed.firstElementChild.remove();
  }
  const div = document.createElement('div');
  div.className = 'feed-toast';
  div.textContent = text;
  els.floatingFeed.appendChild(div);
  setTimeout(() => div.remove(), 1180);
}

function showMultiKill(text) {
  els.multikillPopup.textContent = text;
  els.multikillPopup.classList.remove('hidden');
  clearTimeout(multiKillTimer);
  multiKillTimer = setTimeout(() => {
    els.multikillPopup.classList.add('hidden');
  }, 1900);
}

const game = new CrimsonCrestGame(els.canvas, {
  onStateChange(state) {
    const isTitle = state === 'title';
    els.titleScreen.classList.toggle('hidden', !isTitle);
    els.hud.classList.toggle('hidden', isTitle || state === 'countdown');
    if (isTitle) {
      fxOverlay.classList.remove('low-hp');
      closeModals();
      refreshTitleStats();
    }
  },
  onCountdown(text, sub) {
    if (!text) {
      els.countdownOverlay.classList.add('hidden');
      return;
    }
    els.countdownOverlay.classList.remove('hidden');
    els.countdownText.textContent = text;
    els.countdownSub.textContent = sub || '';
  },
  onPauseChange(paused) {
    if (paused) {
      syncSettingsLabels();
      openModal('pause');
    } else {
      closeModals();
    }
  },
  onKeyVisual(which, down) {
    const btn = which === 'attack' ? els.btnKeyAttack : els.btnKeyDodge;
    btn.classList.toggle('pressed', down);
  },
  onTestStrikeFeedback(filled, label) {
    const w = WEAPONS[save.selectedWeapon];
    const total = w.pips || 2;
    const clamped = Math.min(total, filled);
    els.testPips.textContent = '◆'.repeat(clamped) + '◇'.repeat(total - clamped);
    els.testLabel.textContent = label;
  },
  onToast(text) {
    addToast(text);
  },
  onMultiKill(text) {
    showMultiKill(text);
  },
  onScreenFlash(kind) {
    triggerScreenFlash(kind);
  },
  onFloatText(x, y, text, color) {
    const el = document.createElement('div');
    el.className = 'world-float-text';
    el.style.left = `${Math.max(40, Math.min(window.innerWidth - 40, x))}px`;
    el.style.top = `${Math.max(40, Math.min(window.innerHeight - 40, y))}px`;
    el.style.color = color;
    el.textContent = text;
    worldFloatLayer.appendChild(el);
    setTimeout(() => el.remove(), 960);
  },
  onRumble(strong, weak, duration) {
    gamepadMgr?.rumble(strong, weak, duration);
  },
  onPollGamepad(ctx) {
    gamepadMgr?.poll(ctx);
  },
  onShowBlessings(choices, level) {
    activeBlessingChoices = choices;
    blessingFocusIdx = 0;
    blessingOpenedAt = performance.now();
    $('blessing-title').textContent = `⛩ 御神託 — 段位 ${level}！ 力を選べ`;
    renderBlessingsModal();
    openModal('blessings');
  },
  onHudUpdate(h) {
    els.hudHpText.textContent = `${h.hp} / ${h.maxHp}`;
    const pct = Math.max(0, Math.min(100, (h.hp / h.maxHp) * 100));
    els.hudHpFill.style.width = `${pct}%`;
    const isLow = pct <= 28 && h.maxHp > 1;
    els.hudHpFill.classList.toggle('low', isLow);
    fxOverlay.classList.toggle('low-hp', isLow);

    els.hudScore.textContent = `${h.score.toLocaleString()}点`;
    els.hudLevel.textContent = `段位 ${h.level}`;
    els.hudKills.textContent = `${h.kills}体`;

    const mins = Math.floor(h.timer / 60);
    const secs = String(h.timer % 60).padStart(2, '0');
    const timerPrefix = game.mode === 'practice' ? '稽古中 ' : h.isCountdownTimer ? '大妖まで ' : '経過 ';
    els.hudTimer.textContent = `${timerPrefix}${mins}:${secs}`;

    const procs = [];
    if (h.armorBreak) procs.push('鎧破壊！ 追撃 ×2');
    if (h.fireLv > 0) procs.push(`🔥 紅蓮・爆ぜ Lv.${h.fireLv}`);
    if (h.lightningLv > 0) procs.push(`⚡ 鳴神・連鎖 Lv.${h.lightningLv}`);
    if (h.shadowLv > 0) procs.push(`👤 分身残像斬り Lv.${h.shadowLv}`);
    if (h.tornadoLv > 0) procs.push(`🌪️ 桜花竜巻 Lv.${h.tornadoLv}`);
    if (h.thunderCloakLv > 0) procs.push(`🔮 雷神の衣 Lv.${h.thunderCloakLv}`);
    if (h.soulDrainLv > 0) procs.push(`🌸 吸魂の陣 Lv.${h.soulDrainLv}`);
    els.hudProcs.innerHTML = procs.map((p) => `<div>${p}</div>`).join('');
    els.hudWeaponGauge.textContent = h.gauge || '';

    // Sakura Fever Gauge HUD
    if (els.hudFeverFill) {
      els.hudFeverFill.style.width = `${Math.max(0, Math.min(100, h.feverPct || 0))}%`;
      els.btnKeyFever.classList.toggle('ready', !h.feverActive && h.feverGauge >= 100);
      els.btnKeyFever.classList.toggle('active', !!h.feverActive);
      els.keycapFeverLabel.textContent = h.feverActive
        ? '🌸 乱舞中！'
        : h.feverGauge >= 100
          ? '🌸 桜花乱舞！'
          : `🌸 桜花 ${h.feverGauge || 0}%`;
    }

    if (h.combo >= 2) {
      els.comboBadge.classList.remove('hidden');
      els.comboNum.textContent = String(h.combo);
      els.comboMult.textContent = `×${h.comboMult}`;
    } else {
      els.comboBadge.classList.add('hidden');
    }

    if (h.boss) {
      els.bossBanner.classList.remove('hidden');
      const tg = h.boss.telegraph;
      const isClimax = h.boss.hp <= h.boss.maxHp * 0.3;
      els.bossBannerTitle.textContent = h.boss.staggered
        ? `💥 大ダウン！ 追撃 ×2.2！`
        : isClimax
          ? `最後の一枚！　紫は二段打ち・失敗で反撃`
          : h.boss.name;
      if (els.bossPartsPips) {
        const p1 = h.boss.leftBroken ? '◇' : '◆';
        const p2 = h.boss.rightBroken ? '◇' : '◆';
        els.bossPartsPips.textContent = `部位 ${p1}${p2}`;
      }
      els.bossHpFill.style.width = `${Math.max(0, (h.boss.hp / h.boss.maxHp) * 100)}%`;

      if (tg) {
        els.bossTelegraphHint.classList.remove('hidden');
        els.bossTelegraphBarWrap.classList.remove('hidden');
        const remPct = Math.max(0, (1 - tg.progress) * 100);
        els.bossTelegraphBar.style.width = `${remPct}%`;
        const atkBtn = isGamepadInput ? 'A / ×' : 'SPACE';
        const dodgeBtn = isGamepadInput ? 'B / ○' : 'SHIFT';
        let barGrad = 'linear-gradient(90deg, #ff6b6b, #ff922b)';
        let mainTxt = '';
        let subTxt = '';
        if (tg.kind === 'gold') {
          els.bossTelegraphHint.innerHTML = `<span class="tag-gold">⚡ 金色回避 — ${dodgeBtn}！</span>`;
          barGrad = 'linear-gradient(90deg, #ffd166, #ff9f43)';
          mainTxt = `⚡ ${dodgeBtn} で回避！`;
          subTxt = '金色の瞬間に受け流して反撃';
        } else if (tg.kind === 'cyan') {
          els.bossTelegraphHint.innerHTML = `<span class="tag-cyan">⚔ 反撃好機 — ${atkBtn}！</span>`;
          barGrad = 'linear-gradient(90deg, #5ce1e6, #22b8cf)';
          mainTxt = `⚔ ${atkBtn} で反撃！`;
          subTxt = 'カウンター一撃を叩き込め';
        } else if (tg.kind === 'purple') {
          els.bossTelegraphHint.innerHTML = `<span class="tag-purple">💥 勝負 +1万 (${atkBtn}×2)</span>`;
          barGrad = 'linear-gradient(90deg, #c77dff, #ff6b6b)';
          mainTxt = `💥 ${atkBtn} を2回連打！`;
          subTxt = '決まれば大ダメージ＆+1万点（右＋攻撃で安全反撃）';
        } else {
          els.bossTelegraphHint.innerHTML = `<span class="tag-red">🏃 危険地帯 — 歩いて外へ！</span>`;
          barGrad = 'linear-gradient(90deg, #ff6b6b, #ff922b)';
          mainTxt = '🏃 回避せず歩いて外へ！';
          subTxt = '赤い円から出ればボスが怯む';
        }
        els.bossTelegraphBar.style.background = barGrad;
        if (els.bossCallout) {
          els.bossCallout.classList.remove('hidden', 'kind-gold', 'kind-cyan', 'kind-purple', 'kind-red');
          els.bossCallout.classList.add(`kind-${tg.kind}`);
          els.bossCalloutMain.textContent = mainTxt;
          els.bossCalloutSub.textContent = subTxt;
          els.bossCalloutBar.style.width = `${remPct}%`;
          els.bossCalloutBar.style.background = barGrad;
        }
      } else {
        els.bossTelegraphHint.classList.add('hidden');
        els.bossTelegraphBarWrap.classList.add('hidden');
        els.bossCallout?.classList.add('hidden');
      }
    } else {
      els.bossBanner.classList.add('hidden');
      els.bossCallout?.classList.add('hidden');
    }
  },
  onBattleEnd(res) {
    lastResult = res;
    fxOverlay.classList.remove('low-hp');
    save.totalRuns++;
    if (res.mode !== 'practice') {
      if (res.totalScore > save.bestScore) save.bestScore = res.totalScore;
      if (res.max1s > save.best1s) save.best1s = res.max1s;
    }

    const unlocks = [];
    if (res.mode !== 'practice' && res.totalScore >= 50000 && !save.forgedWeapons.includes(res.weapon)) {
      save.forgedWeapons.push(res.weapon);
      unlocks.push(`鍛造得物「${WEAPONS[res.weapon].forgedName}」を解放！`);
    }
    if (res.victory) {
      const bossDef = BOSSES.find((b) => b.id === res.bossId);
      if (bossDef && bossDef.helmetReward && !save.unlockedHelmets.includes(bossDef.helmetReward)) {
        save.unlockedHelmets.push(bossDef.helmetReward);
        const hDef = HELMETS.find((h) => h.id === bossDef.helmetReward);
        if (hDef) unlocks.push(`お面「${hDef.name}」を解放！`);
      }
      if (res.mode === 'duel') {
        if (!save.clearedDuels.includes(res.bossId)) save.clearedDuels.push(res.bossId);
        if (res.goldEmblem && !save.goldDuels.includes(res.bossId)) {
          save.goldDuels.push(res.bossId);
          unlocks.push(`👑 金紋章（${res.bossName}）を獲得！`);
        }
        if (!save.forgedWeapons.includes(res.weapon)) {
          save.forgedWeapons.push(res.weapon);
          unlocks.push(`鍛造得物「${WEAPONS[res.weapon].forgedName}」を解放！`);
        }
        if (!save.unlockedCloaks.includes('starry_cloak')) {
          save.unlockedCloaks.push('starry_cloak');
          unlocks.push('「星月夜の羽織」を解放！');
        }
      }
    }
    persistSave();
    game.setWeapon(save.selectedWeapon, save.forgedWeapons.includes(save.selectedWeapon));
    showResultModal(res, unlocks);
  },
});

game.setWeapon(save.selectedWeapon, save.forgedWeapons.includes(save.selectedWeapon));
game.setHelmet(save.selectedHelmet);
game.setCloak(save.selectedCloak);

function renderWeapons() {
  els.weaponGrid.innerHTML = '';
  for (const id of WEAPON_ORDER) {
    const w = WEAPONS[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `weapon-tile${save.selectedWeapon === id ? ' active' : ''}`;
    const thumb = weaponThumbs[id]
      ? `<img class="weapon-thumb-3d" src="${weaponThumbs[id]}" alt="${w.name}" />`
      : w.iconSvg;
    btn.innerHTML = `${thumb}<span>${w.name}</span>`;
    btn.addEventListener('click', () => {
      sound.playUiClick();
      save.selectedWeapon = id;
      persistSave();
      game.setWeapon(id, save.forgedWeapons.includes(id));
      renderWeapons();
    });
    els.weaponGrid.appendChild(btn);
  }
  const active = WEAPONS[save.selectedWeapon];
  els.weaponDesc.textContent = active.shortDesc;
  els.testPips.textContent = '◇'.repeat(active.pips || 2);
  els.testLabel.textContent = active.testLabel;
}

function refreshTitleStats() {
  els.bestScore.textContent = save.bestScore.toLocaleString();
  els.best1s.textContent = String(save.best1s);
  els.pillHelmCount.textContent = `${save.unlockedHelmets.length}/${HELMETS.length}`;
}

function renderEquipModal() {
  const helmList = $('helmet-list');
  helmList.innerHTML = '';
  for (const h of HELMETS) {
    const unlocked = save.unlockedHelmets.includes(h.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `equip-item${save.selectedHelmet === h.id ? ' selected' : ''}${unlocked ? '' : ' locked'}`;
    btn.innerHTML = `
      <div class="equip-item-name">${unlocked ? '🦊 ' : '🔒 '}${h.name}</div>
      <div class="equip-item-desc">${unlocked ? h.desc : `解放条件: ${h.unlockText}`}</div>
    `;
    if (unlocked) {
      btn.addEventListener('click', () => {
        sound.playUiClick();
        save.selectedHelmet = h.id;
        persistSave();
        game.setHelmet(h.id);
        renderEquipModal();
      });
    }
    helmList.appendChild(btn);
  }

  const cloakList = $('cloak-list');
  cloakList.innerHTML = '';
  for (const c of CLOAKS) {
    const unlocked = save.unlockedCloaks.includes(c.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `equip-item${save.selectedCloak === c.id ? ' selected' : ''}${unlocked ? '' : ' locked'}`;
    btn.innerHTML = `
      <div class="equip-item-name">${unlocked ? '✨ ' : '🔒 '}${c.name}</div>
      <div class="equip-item-desc">${unlocked ? c.desc : `解放条件: ${c.unlockText}`}</div>
    `;
    if (unlocked) {
      btn.addEventListener('click', () => {
        sound.playUiClick();
        save.selectedCloak = c.id;
        persistSave();
        game.setCloak(c.id);
        renderEquipModal();
      });
    }
    cloakList.appendChild(btn);
  }

  const forgedList = $('forged-list');
  if (forgedList) {
    forgedList.innerHTML = '';
    for (const id of WEAPON_ORDER) {
      const w = WEAPONS[id];
      const unlocked = save.forgedWeapons.includes(id);
      const item = document.createElement('div');
      item.className = `equip-item${unlocked ? ' selected' : ' locked'}`;
      item.innerHTML = `
        <div class="equip-item-name">${unlocked ? '✨ ' : '🔒 '}${w.forgedName}</div>
        <div class="equip-item-desc">${unlocked ? '光輪を纏った鍛造済みの姿で自動装備中' : `解放条件: ${w.forgedUnlock}`}</div>
      `;
      forgedList.appendChild(item);
    }
  }
}

function renderFoxModal() {
  $('fox-pet-count').textContent = String(save.foxPets || 0);
  const list = $('fox-practice-list');
  list.innerHTML = '';
  BOSSES.forEach((b, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'boss-card-btn';
    btn.innerHTML = `
      <div>
        <div class="boss-card-title">${b.name}</div>
        <div class="boss-card-sub">${b.strategy}</div>
      </div>
      <span class="boss-card-badge">稽古</span>
    `;
    btn.addEventListener('click', () => {
      sound.playUiClick();
      closeModals();
      lastRunConfig = { mode: 'practice', bossIndex: idx };
      game.startPractice(idx);
    });
    list.appendChild(btn);
  });
}

function renderDuelModal() {
  const emblemBar = $('duel-emblem-bar');
  if (emblemBar) {
    emblemBar.innerHTML = `<span>制覇紋章 ${save.clearedDuels.length}/${BOSSES.length}</span><span>👑 金紋章 ${save.goldDuels.length}/${BOSSES.length}</span>`;
  }
  const list = $('boss-select-list');
  list.innerHTML = '';
  BOSSES.forEach((b, idx) => {
    const gold = save.goldDuels.includes(b.id);
    const cleared = save.clearedDuels.includes(b.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'boss-card-btn';
    btn.innerHTML = `
      <div>
        <div class="boss-card-title">${b.name}</div>
        <div class="boss-card-sub">${b.strategy}</div>
      </div>
      <span class="boss-card-badge${cleared ? ' cleared' : ''}">${gold ? '👑 金紋章' : cleared ? '★ 制覇済' : '挑む'}</span>
    `;
    btn.addEventListener('mouseenter', () => game.previewBoss(idx));
    btn.addEventListener('click', () => {
      sound.playUiClick();
      closeModals();
      lastRunConfig = { mode: 'duel', bossIndex: idx };
      game.startDuel(idx);
    });
    list.appendChild(btn);
  });
}

function renderBlessingsModal() {
  const grid = $('blessing-grid');
  if (!grid) return;
  grid.innerHTML = '';
  activeBlessingChoices.forEach((b, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `blessing-card${idx === blessingFocusIdx ? ' focused' : ''}`;
    btn.innerHTML = `
      <span class="blessing-key">${idx === blessingFocusIdx ? '▶ ' : ''}KEY ${idx + 1}</span>
      <div class="blessing-icon">${b.icon}</div>
      <div class="blessing-name">${b.name}</div>
      <div class="blessing-tag">${b.tag}</div>
      <div class="blessing-desc">${b.desc}</div>
    `;
    btn.addEventListener('mouseenter', () => {
      if (blessingFocusIdx !== idx) {
        blessingFocusIdx = idx;
        renderBlessingsModal();
      }
    });
    btn.addEventListener('click', () => chooseBlessing(idx, true));
    grid.appendChild(btn);
  });
}

function chooseBlessing(idx, force = false) {
  if (!force && performance.now() - blessingOpenedAt < 260) return;
  const chosen = activeBlessingChoices[idx];
  if (!chosen) return;
  activeBlessingChoices = [];
  closeModals();
  game.applyBlessing(chosen.id);
}

async function renderRecordsModal() {
  $('records-summary').innerHTML = `
    <div class="stat-pill"><div class="stat-pill-label">自己ベスト</div><div class="stat-pill-val">${save.bestScore.toLocaleString()}点</div></div>
    <div class="stat-pill"><div class="stat-pill-label">1秒最多撃破</div><div class="stat-pill-val">${save.best1s}体</div></div>
    <div class="stat-pill"><div class="stat-pill-label">総挑戦回数</div><div class="stat-pill-val">${save.totalRuns}戦</div></div>
  `;
  const statusEl = $('leaderboard-status');
  const lb = $('leaderboard-list');
  const renderRows = (rows) => {
    const sorted = [...rows].sort((a, b) => b.score - a.score).slice(0, 12);
    lb.innerHTML = sorted
      .map(
        (r, idx) => `
        <div class="lb-row">
          <div class="lb-rank">${idx + 1}位</div>
          <div class="lb-main">
            <div><strong>${escapeHtml(r.name)}</strong> <span class="muted-note">(${escapeHtml(r.weapon)}${r.rank ? `・${escapeHtml(r.rank)}` : ''})</span></div>
            ${r.comment ? `<div class="lb-comment">${escapeHtml(r.comment)}</div>` : ''}
          </div>
          <div class="lb-score">${Number(r.score || 0).toLocaleString()}点</div>
        </div>
      `
      )
      .join('');
  };

  renderRows(save.leaderboard);
  if (statusEl) statusEl.textContent = '🌐 全国オンライン番付を取得中…';
  try {
    const res = await fetch('/api/leaderboard');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.entries) && data.entries.length > 0) {
        renderRows(data.entries);
        if (statusEl) statusEl.textContent = `🌐 全国オンライン番付（最新 ${data.entries.length} 件）`;
        return;
      }
    }
  } catch {
    // offline or local dev without worker
  }
  if (statusEl) statusEl.textContent = '📜 ローカル番付を表示中';
}

function showResultModal(res, unlocks) {
  $('result-title').textContent = res.victory ? '🌸 勝利！ 大妖退治' : '⚔ 決闘終幕';
  $('result-cause').textContent = res.cause;
  $('result-total-score').textContent = `${res.totalScore.toLocaleString()}点`;
  $('result-breakdown').textContent = `妖の群れ ${res.hordeScore.toLocaleString()} ＋ 大妖 ${res.bossScore.toLocaleString()}`;
  const rank =
    res.totalScore >= 100000 || (res.victory && res.goldEmblem) ? '極'
      : res.totalScore >= 70000 || res.victory ? '秀'
        : res.totalScore >= 40000 ? '優'
          : res.totalScore >= 18000 ? '良' : '可';
  const stamp = $('result-rank-stamp');
  if (stamp) stamp.textContent = rank;

  const next1sGoal = Math.ceil((res.max1s + 5) / 5) * 5;
  $('result-stats').innerHTML = `
    <div class="stat-pill"><div class="stat-pill-label">総撃破 / 時間</div><div class="stat-pill-val">${res.kills}体 (${res.duration ?? 0}秒)</div></div>
    <div class="stat-pill"><div class="stat-pill-label">見切り / 部位破壊</div><div class="stat-pill-val">${res.perfectDodges || 0}回 / ${res.partsBroken || 0}箇所</div></div>
    <div class="stat-pill"><div class="stat-pill-label">1秒最多（次目標${next1sGoal}）</div><div class="stat-pill-val">${res.max1s}体</div></div>
  `;

  const tip = res.victory
    ? '見事な勝利！ 他の武器や「一騎討ち」の無傷クリアにも挑戦してみよう。'
    : res.mode === 'practice' || res.mode === 'duel'
      ? 'コツ：金色はSHIFT回避、水色はSPACE一撃、紫はSPACE二段打ち（右+SPACEで安全な一撃も可）！ 赤い円は回避せず歩いて出よう。'
      : 'コツ：重装鎧兵の鎧を砕くと「追撃 ×2」が発動！ 武器固有のタイミング技で大量得点を狙おう。';
  $('result-tip').textContent = tip;

  const unlockEl = $('result-unlock');
  if (unlocks.length > 0) {
    unlockEl.textContent = `🎉 ${unlocks.join(' / ')}`;
    unlockEl.classList.remove('hidden');
  } else {
    unlockEl.classList.add('hidden');
  }

  const saveForm = $('result-save-form');
  saveForm.classList.toggle('hidden', res.mode === 'practice');
  $('btn-save-record').disabled = false;
  $('btn-save-record').textContent = '記録を保存';

  openModal('result');
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function syncSettingsLabels() {
  const sText = sound.enabled ? 'ON' : 'OFF';
  const bText = sound.bgmEnabled ? 'ON' : 'OFF';
  const lText = game.liteMode ? 'ON' : 'OFF';
  const cText = game.cameraMode === 'action' ? '背後アクション' : '俯瞰ビュー';
  els.btnSound.textContent = `音 ♪ ${sText}`;
  $('btn-setting-sound').textContent = `効果音・全体音: ${sText}`;
  $('btn-pause-sound').textContent = `音 ♪ ${sText}`;
  $('btn-setting-bgm').textContent = `和風BGM: ${bText}`;
  $('btn-pause-bgm').textContent = `和風BGM: ${bText}`;
  $('btn-setting-lite').textContent = `軽量表示: ${lText}`;
  $('btn-pause-lite').textContent = `軽量表示: ${lText}`;
  $('btn-setting-cam').textContent = `カメラ視点: ${cText}`;
  $('btn-pause-cam').textContent = game.cameraMode === 'action' ? '視点を俯瞰に変更' : '視点を背後に変更';
}

// Button Bindings
els.btnTestStrike.addEventListener('click', () => game.triggerTestStrike());

$('btn-start-arena').addEventListener('click', () => {
  sound.playUiClick();
  lastRunConfig = { mode: 'arena', bossIndex: 0 };
  game.startArena();
});

$('btn-duel-mode').addEventListener('click', () => {
  sound.playUiClick();
  renderDuelModal();
  openModal('duel');
});

$('btn-practice-mode').addEventListener('click', () => {
  sound.playUiClick();
  lastRunConfig = { mode: 'practice', bossIndex: 0 };
  game.startPractice(0);
});

$('btn-records').addEventListener('click', () => {
  sound.playUiClick();
  renderRecordsModal();
  openModal('records');
});

$('btn-howto').addEventListener('click', () => {
  sound.playUiClick();
  openModal('howto');
});

$('btn-fox-shrine').addEventListener('click', () => {
  sound.playUiClick();
  renderFoxModal();
  openModal('fox');
});

$('btn-pet-fox').addEventListener('click', () => {
  save.foxPets = (save.foxPets || 0) + 1;
  persistSave();
  $('fox-pet-count').textContent = String(save.foxPets);
  game.petSpiritFox();
});

$('btn-fox-test').addEventListener('click', () => {
  game.triggerTestStrike();
});

$('btn-equip').addEventListener('click', () => {
  sound.playUiClick();
  renderEquipModal();
  openModal('equip');
});

$('btn-settings').addEventListener('click', () => {
  sound.playUiClick();
  syncSettingsLabels();
  openModal('settings');
});

const toggleSound = () => {
  sound.setEnabled(!sound.enabled);
  sound.playUiClick();
  syncSettingsLabels();
};
els.btnSound.addEventListener('click', toggleSound);
$('btn-setting-sound').addEventListener('click', toggleSound);
$('btn-pause-sound').addEventListener('click', toggleSound);

const toggleBgm = () => {
  sound.setBgmEnabled(!sound.bgmEnabled);
  sound.playUiClick();
  syncSettingsLabels();
};
$('btn-setting-bgm').addEventListener('click', toggleBgm);
$('btn-pause-bgm').addEventListener('click', toggleBgm);

const toggleLite = () => {
  sound.playUiClick();
  game.setLiteMode(!game.liteMode);
  syncSettingsLabels();
};
$('btn-setting-lite').addEventListener('click', toggleLite);
$('btn-pause-lite').addEventListener('click', toggleLite);

const toggleCam = () => {
  sound.playUiClick();
  game.setCameraMode(game.cameraMode === 'action' ? 'topdown' : 'action');
  syncSettingsLabels();
};
$('btn-setting-cam').addEventListener('click', toggleCam);
$('btn-pause-cam').addEventListener('click', toggleCam);

$('btn-setting-reset').addEventListener('click', () => {
  if (confirm('セーブデータと解放装備を初期化しますか？')) {
    localStorage.removeItem(SAVE_KEY);
    save = loadSave();
    game.setWeapon(save.selectedWeapon);
    game.setHelmet(save.selectedHelmet);
    game.setCloak(save.selectedCloak);
    renderWeapons();
    refreshTitleStats();
    closeModals();
  }
});

$('btn-pause').addEventListener('click', () => game.togglePause(true));
$('btn-resume').addEventListener('click', () => game.togglePause(false));
$('btn-pause-howto').addEventListener('click', () => openModal('howto'));
$('btn-pause-quit').addEventListener('click', () => {
  sound.playUiClick();
  game.returnToTitle();
});

$('btn-retry').addEventListener('click', () => {
  sound.playUiClick();
  closeModals();
  if (lastRunConfig.mode === 'duel') game.startDuel(lastRunConfig.bossIndex);
  else if (lastRunConfig.mode === 'practice') game.startPractice(lastRunConfig.bossIndex);
  else game.startArena();
});

$('btn-result-title').addEventListener('click', () => {
  sound.playUiClick();
  game.returnToTitle();
});

$('btn-save-record').addEventListener('click', async () => {
  if (!lastResult) return;
  const name = $('input-player-name').value.trim() || '名もなき剣士';
  const comment = $('input-player-comment').value.trim();
  const rank = $('result-rank-stamp')?.textContent || '優';
  const entry = {
    name,
    weapon: WEAPONS[lastResult.weapon].name,
    score: lastResult.totalScore,
    kills: lastResult.kills,
    max1s: lastResult.max1s,
    rank,
    comment,
  };
  save.leaderboard.push(entry);
  persistSave();
  $('btn-save-record').disabled = true;
  $('btn-save-record').textContent = '送信中…';
  try {
    const resp = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    $('btn-save-record').textContent = resp.ok ? '全国番付に保存 ✓' : 'ローカル保存 ✓';
  } catch {
    $('btn-save-record').textContent = 'ローカル保存 ✓';
  }
  sound.playUiClick();
});

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.playUiClick();
    if (game.paused) openModal('pause');
    else closeModals();
  });
});

// Keyboard & Pointer Controls
window.addEventListener('keydown', (e) => {
  setInputPromptMode(false);
  if (game.choosingBlessing && activeBlessingChoices.length > 0) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      blessingFocusIdx = (blessingFocusIdx - 1 + activeBlessingChoices.length) % activeBlessingChoices.length;
      sound.playUiClick();
      renderBlessingsModal();
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      blessingFocusIdx = (blessingFocusIdx + 1) % activeBlessingChoices.length;
      sound.playUiClick();
      renderBlessingsModal();
    } else if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      chooseBlessing(blessingFocusIdx);
    } else if (e.code === 'Digit1') {
      chooseBlessing(0);
    } else if (e.code === 'Digit2') {
      chooseBlessing(1);
    } else if (e.code === 'Digit3') {
      chooseBlessing(2);
    }
    return;
  }
  if (e.code === 'KeyR' && (game.state === 'gameover' || game.state === 'victory') && document.activeElement?.tagName !== 'INPUT') {
    $('btn-retry').click();
    return;
  }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    if (document.activeElement?.tagName !== 'INPUT') e.preventDefault();
  }
  if (document.activeElement?.tagName === 'INPUT') return;
  game.onKeyDown(e.code);
});

window.addEventListener('keyup', (e) => {
  game.onKeyUp(e.code);
});

els.btnKeyAttack.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  els.btnKeyAttack.classList.add('pressed');
  game.triggerAttackDown();
});
window.addEventListener('pointerup', () => {
  els.btnKeyAttack.classList.remove('pressed');
  game.triggerAttackUp();
});

els.btnKeyDodge.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  els.btnKeyDodge.classList.add('pressed');
  game.triggerDodge();
  setTimeout(() => els.btnKeyDodge.classList.remove('pressed'), 160);
});

els.btnKeyFever.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  game.triggerFever();
});

// Touch drag virtual stick on left half + click attack on desktop
let touchOrigin = null;
els.canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.55) {
    touchOrigin = { id: e.pointerId, x: e.clientX, y: e.clientY };
    return;
  }
  if (e.button === 2) {
    game.triggerDodge();
  } else if (e.button === 0) {
    game.triggerAttackDown();
  }
});

els.canvas.addEventListener('pointermove', (e) => {
  if (touchOrigin && e.pointerId === touchOrigin.id) {
    const dx = e.clientX - touchOrigin.x;
    const dy = e.clientY - touchOrigin.y;
    const len = Math.hypot(dx, dy);
    if (len > 8) {
      const clamped = Math.min(1, len / 46);
      game.setTouchMove((dx / len) * clamped, (dy / len) * clamped);
    } else {
      game.setTouchMove(0, 0);
    }
  }
});

const clearTouch = (e) => {
  if (touchOrigin && e.pointerId === touchOrigin.id) {
    touchOrigin = null;
    game.setTouchMove(0, 0);
  }
};
window.addEventListener('pointerup', clearTouch);
window.addEventListener('pointercancel', clearTouch);

els.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

renderWeapons();
refreshTitleStats();
syncSettingsLabels();

// Initialize Gamepad Controller Support
gamepadMgr = new GamepadManager({
  onConnectionChange(connected, id) {
    const pill = $('gamepad-pill');
    if (pill) {
      pill.classList.toggle('hidden', !connected);
      if (connected) pill.title = id || 'コントローラー接続中';
    }
    setInputPromptMode(connected);
    if (connected) {
      sound.playUiClick();
      addToast('🎮 コントローラー接続！ A/×で出陣・L1/R1で武器切替');
    }
  },
  onMove(x, y) {
    if (Math.abs(x) > 0.05 || Math.abs(y) > 0.05) setInputPromptMode(true);
    game.setGamepadMove(x, y);
  },
  onAttackDown() {
    setInputPromptMode(true);
    els.btnKeyAttack.classList.add('pressed');
    game.triggerAttackDown();
  },
  onAttackUp() {
    els.btnKeyAttack.classList.remove('pressed');
    game.triggerAttackUp();
  },
  onDodge() {
    setInputPromptMode(true);
    els.btnKeyDodge.classList.add('pressed');
    game.triggerDodge();
    setTimeout(() => els.btnKeyDodge.classList.remove('pressed'), 160);
  },
  onFever() {
    setInputPromptMode(true);
    game.triggerFever();
  },
  onMenuNav(dx, dy) {
    setInputPromptMode(true);
    if (game.choosingBlessing && activeBlessingChoices.length > 0) {
      const step = dx !== 0 ? dx : dy;
      if (step !== 0) {
        blessingFocusIdx = (blessingFocusIdx + step + activeBlessingChoices.length) % activeBlessingChoices.length;
        sound.playUiClick();
        renderBlessingsModal();
      }
      return;
    }
    const modal = getActiveModalNode();
    if (modal) {
      const btns = getModalButtons(modal);
      if (btns.length > 0) {
        const step = dy !== 0 ? dy : dx;
        modalFocusIdx = (modalFocusIdx + step + btns.length) % btns.length;
        sound.playUiClick();
        updateModalGamepadFocus(false);
      }
      return;
    }
    if (game.state === 'title' && dx !== 0) {
      const idx = WEAPON_ORDER.indexOf(save.selectedWeapon);
      const next = WEAPON_ORDER[(idx + dx + WEAPON_ORDER.length) % WEAPON_ORDER.length];
      sound.playUiClick();
      save.selectedWeapon = next;
      persistSave();
      game.setWeapon(next, save.forgedWeapons.includes(next));
      renderWeapons();
    }
  },
  onMenuTest() {
    setInputPromptMode(true);
    if (game.state === 'title' && els.modalBackdrop.classList.contains('hidden')) {
      game.triggerTestStrike();
    }
  },
  onMenuSecondary() {
    setInputPromptMode(true);
    if (game.state === 'title' && els.modalBackdrop.classList.contains('hidden')) {
      $('btn-duel-mode').click();
    }
  },
  onMenuSelect() {
    setInputPromptMode(true);
    if (game.state === 'title' && els.modalBackdrop.classList.contains('hidden')) {
      $('btn-fox-shrine').click();
    }
  },
  onMenuConfirm() {
    setInputPromptMode(true);
    if (game.choosingBlessing && activeBlessingChoices.length > 0) {
      chooseBlessing(blessingFocusIdx);
      return;
    }
    const modal = getActiveModalNode();
    if (modal) {
      const btns = getModalButtons(modal);
      if (btns.length > 0) {
        const target = btns[Math.max(0, Math.min(modalFocusIdx, btns.length - 1))];
        target.click();
        return;
      }
    }
    if (game.paused) {
      game.togglePause(false);
    } else if (game.state === 'gameover' || game.state === 'victory') {
      $('btn-retry').click();
    } else if (game.state === 'title' && els.modalBackdrop.classList.contains('hidden')) {
      $('btn-start-arena').click();
    }
  },
  onMenuCancel() {
    setInputPromptMode(true);
    if (game.choosingBlessing) return;
    if (!els.modalBackdrop.classList.contains('hidden')) {
      if (game.paused) {
        game.togglePause(false);
      } else if (game.state === 'gameover' || game.state === 'victory') {
        $('btn-result-title').click();
      } else {
        closeModals();
      }
    }
  },
  onStartButton() {
    setInputPromptMode(true);
    if (game.state === 'title' && els.modalBackdrop.classList.contains('hidden')) {
      $('btn-start-arena').click();
    } else if (game.state === 'gameover' || game.state === 'victory') {
      $('btn-retry').click();
    } else {
      game.togglePause();
    }
  },
});

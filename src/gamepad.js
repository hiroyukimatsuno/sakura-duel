/**
 * Standard HTML5 Gamepad API manager (Xbox, PlayStation DualSense/DualShock, Switch Pro, etc.)
 * Supports analog movement + D-pad, tap & hold attack, dodge, menu navigation, and haptic rumble.
 */
export class GamepadManager {
  constructor(callbacks) {
    this.cb = callbacks;
    this.connected = false;
    this.activeIndex = null;
    this.prevButtons = [];
    this.prevStickNav = 0;
    this.attackHeld = false;
    this.deadzone = 0.16;

    window.addEventListener('gamepadconnected', (e) => {
      this.activeIndex = e.gamepad.index;
      this.connected = true;
      this.cb.onConnectionChange?.(true, e.gamepad.id);
    });

    window.addEventListener('gamepaddisconnected', (e) => {
      if (this.activeIndex === e.gamepad.index) {
        this.activeIndex = null;
        this.connected = false;
        this.attackHeld = false;
        this.cb.onMove?.(0, 0);
        this.cb.onConnectionChange?.(false, '');
      }
    });
  }

  _getPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    if (this.activeIndex !== null && pads[this.activeIndex]) {
      return pads[this.activeIndex];
    }
    for (const p of pads) {
      if (p && p.connected) {
        this.activeIndex = p.index;
        if (!this.connected) {
          this.connected = true;
          this.cb.onConnectionChange?.(true, p.id);
        }
        return p;
      }
    }
    return null;
  }

  _pressed(pad, idx) {
    const b = pad.buttons[idx];
    return !!(b && (b.pressed || b.value > 0.45));
  }

  _justPressed(pad, idx) {
    return this._pressed(pad, idx) && !this.prevButtons[idx];
  }

  rumble(strong = 0.5, weak = 0.3, duration = 120) {
    const pad = this._getPad();
    if (!pad) return;
    const act = pad.vibrationActuator;
    if (act && typeof act.playEffect === 'function') {
      act.playEffect('dual-rumble', {
        startDelay: 0,
        duration,
        weakMagnitude: Math.min(1, Math.max(0, weak)),
        strongMagnitude: Math.min(1, Math.max(0, strong)),
      }).catch(() => {});
    }
  }

  poll(context) {
    const pad = this._getPad();
    if (!pad) return;

    // Movement: Left stick + D-pad
    let mx = pad.axes[0] || 0;
    let my = pad.axes[1] || 0;
    const mag = Math.hypot(mx, my);
    if (mag < this.deadzone) {
      mx = 0;
      my = 0;
    } else {
      const scaled = (Math.min(1, mag) - this.deadzone) / (1 - this.deadzone);
      mx = (mx / mag) * scaled;
      my = (my / mag) * scaled;
    }

    if (this._pressed(pad, 14)) mx = -1; // D-pad Left
    if (this._pressed(pad, 15)) mx = 1;  // D-pad Right
    if (this._pressed(pad, 12)) my = -1; // D-pad Up
    if (this._pressed(pad, 13)) my = 1;  // D-pad Down

    const isPlaying = context.isPlayable && !context.paused;

    if (isPlaying) {
      this.cb.onMove?.(mx, my);

      // Attack: A/Cross (0), X/Square (2), R1/RB (5), R2/RT (7)
      const atkNow =
        this._pressed(pad, 0) ||
        this._pressed(pad, 2) ||
        this._pressed(pad, 5) ||
        this._pressed(pad, 7);

      if (atkNow && !this.attackHeld) {
        this.attackHeld = true;
        this.cb.onAttackDown?.();
      } else if (!atkNow && this.attackHeld) {
        this.attackHeld = false;
        this.cb.onAttackUp?.();
      }

      // Dodge: B/Circle (1), L1/LB (4), L2/LT (6)
      if (
        this._justPressed(pad, 1) ||
        this._justPressed(pad, 4) ||
        this._justPressed(pad, 6)
      ) {
        this.cb.onDodge?.();
      }

      // Sakura Fever: Y/Triangle (3)
      if (this._justPressed(pad, 3)) {
        this.cb.onFever?.();
      }
    } else {
      this.cb.onMove?.(0, 0);
      if (this.attackHeld) {
        this.attackHeld = false;
        this.cb.onAttackUp?.();
      }

      // Title / Menu navigation
      const stickDir = mx < -0.55 ? -1 : mx > 0.55 ? 1 : 0;
      const navLeft = this._justPressed(pad, 14) || this._justPressed(pad, 4) || (stickDir === -1 && this.prevStickNav !== -1);
      const navRight = this._justPressed(pad, 15) || this._justPressed(pad, 5) || (stickDir === 1 && this.prevStickNav !== 1);
      this.prevStickNav = stickDir;

      if (navLeft) this.cb.onMenuNav?.(-1);
      if (navRight) this.cb.onMenuNav?.(1);

      if (this._justPressed(pad, 2) || this._justPressed(pad, 3)) {
        this.cb.onMenuTest?.();
      }
      if (this._justPressed(pad, 0)) {
        this.cb.onMenuConfirm?.();
      }
      if (this._justPressed(pad, 1)) {
        this.cb.onMenuCancel?.();
      }
    }

    // Start / Options (9): Pause / Resume / Start
    if (this._justPressed(pad, 9)) {
      this.cb.onStartButton?.();
    }

    // Snapshot button states for next frame edge detection
    this.prevButtons = pad.buttons.map((b) => !!(b && (b.pressed || b.value > 0.45)));
  }
}

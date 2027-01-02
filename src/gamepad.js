/**
 * Universal HTML5 Gamepad API manager (Xbox, DualSense/DualShock, Switch Pro, 8BitDo, Generic HID).
 * - Auto-selects whichever connected controller is actively receiving input (prevents virtual HID lockout)
 * - Supports standard buttons[12..15] AND macOS/HID HAT-switch axes[9] D-pad
 * - Full 2D menu navigation (up/down/left/right) + combat analog/D-pad, hold attack, dodge, fever & rumble
 */
export class GamepadManager {
  constructor(callbacks) {
    this.cb = callbacks;
    this.connected = false;
    this.activeIndex = null;
    this.activeId = '';
    this.prevButtons = [];
    this.prevNavX = 0;
    this.prevNavY = 0;
    this.navHoldTimer = 0;
    this.attackHeld = false;
    this.deadzone = 0.16;

    window.addEventListener('gamepadconnected', (e) => {
      this.activeIndex = e.gamepad.index;
      this.activeId = e.gamepad.id || '';
      this.connected = true;
      this.cb.onConnectionChange?.(true, this.activeId);
    });

    window.addEventListener('gamepaddisconnected', (e) => {
      if (this.activeIndex === e.gamepad.index) {
        this.activeIndex = null;
        this.activeId = '';
        this.connected = false;
        this.attackHeld = false;
        this.prevButtons = [];
        this.cb.onMove?.(0, 0);
        this.cb.onConnectionChange?.(false, '');
      }
    });
  }

  _hasActivity(pad) {
    if (!pad || !pad.connected) return false;
    for (let i = 0; i < pad.buttons.length; i++) {
      const b = pad.buttons[i];
      if (b && (b.pressed || b.value > 0.45)) return true;
    }
    if (pad.axes.length >= 2) {
      if (Math.abs(pad.axes[0] || 0) > 0.35 || Math.abs(pad.axes[1] || 0) > 0.35) return true;
    }
    return false;
  }

  _getPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    // Prefer whichever connected controller is actively sending input (solves multi-HID / virtual pad lockouts!)
    for (const p of pads) {
      if (p && p.connected && this._hasActivity(p)) {
        if (this.activeIndex !== p.index || !this.connected) {
          this.activeIndex = p.index;
          this.activeId = p.id || '';
          this.connected = true;
          this.prevButtons = [];
          this.cb.onConnectionChange?.(true, this.activeId);
        }
        return p;
      }
    }
    if (this.activeIndex !== null && pads[this.activeIndex] && pads[this.activeIndex].connected) {
      return pads[this.activeIndex];
    }
    for (const p of pads) {
      if (p && p.connected) {
        this.activeIndex = p.index;
        this.activeId = p.id || '';
        if (!this.connected) {
          this.connected = true;
          this.cb.onConnectionChange?.(true, this.activeId);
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

  _getDpad(pad) {
    let dx = 0;
    let dy = 0;
    if (this._pressed(pad, 14)) dx = -1;
    if (this._pressed(pad, 15)) dx = 1;
    if (this._pressed(pad, 12)) dy = -1;
    if (this._pressed(pad, 13)) dy = 1;

    // Fallback for non-standard macOS / Switch Pro / 8BitDo HAT-switch on axes[9]
    if (dx === 0 && dy === 0 && pad.mapping !== 'standard' && pad.axes.length > 9) {
      const hat = pad.axes[9];
      if (hat !== undefined && hat >= -1.05 && hat <= 1.05) {
        // Standard HID HAT values: Up=-1, UpRight=-0.71, Right=-0.43, DownRight=-0.14, Down=0.14, DownLeft=0.43, Left=0.71, UpLeft=1.0, Neutral>1.2
        if (hat < -0.85 || hat > 0.85) dy = -1;
        else if (hat > -0.25 && hat < 0.55) dy = 1;
        if (hat > -0.8 && hat < -0.05) dx = 1;
        else if (hat > 0.3 && hat < 1.05) dx = -1;
      }
    }
    return { dx, dy };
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

    // Analog stick + D-pad movement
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

    const dpad = this._getDpad(pad);
    if (dpad.dx !== 0) mx = dpad.dx;
    if (dpad.dy !== 0) my = dpad.dy;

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

      // 2D Menu Navigation (Left/Right + Up/Down)
      const navX = dpad.dx !== 0 ? dpad.dx : mx < -0.55 ? -1 : mx > 0.55 ? 1 : 0;
      const navY = dpad.dy !== 0 ? dpad.dy : my < -0.55 ? -1 : my > 0.55 ? 1 : 0;

      const trigLeft = this._justPressed(pad, 4) || (navX === -1 && this.prevNavX !== -1);
      const trigRight = this._justPressed(pad, 5) || (navX === 1 && this.prevNavX !== 1);
      const trigUp = navY === -1 && this.prevNavY !== -1;
      const trigDown = navY === 1 && this.prevNavY !== 1;

      this.prevNavX = navX;
      this.prevNavY = navY;

      if (trigLeft) this.cb.onMenuNav?.(-1, 0);
      if (trigRight) this.cb.onMenuNav?.(1, 0);
      if (trigUp) this.cb.onMenuNav?.(0, -1);
      if (trigDown) this.cb.onMenuNav?.(0, 1);

      // X / Square (2): Test Strike on title
      if (this._justPressed(pad, 2)) {
        this.cb.onMenuTest?.();
      }
      // Y / Triangle (3): Duel shortcut on title
      if (this._justPressed(pad, 3)) {
        this.cb.onMenuSecondary?.();
      }
      // Select / Share / Minus (8): Practice shortcut on title
      if (this._justPressed(pad, 8)) {
        this.cb.onMenuSelect?.();
      }
      // A / Cross (0): Confirm
      if (this._justPressed(pad, 0)) {
        this.cb.onMenuConfirm?.();
      }
      // B / Circle (1): Cancel / Back
      if (this._justPressed(pad, 1)) {
        this.cb.onMenuCancel?.();
      }
    }

    // Start / Options / Plus (9): Start / Pause / Resume
    if (this._justPressed(pad, 9)) {
      this.cb.onStartButton?.();
    }

    this.prevButtons = pad.buttons.map((b) => !!(b && (b.pressed || b.value > 0.45)));
  }
}

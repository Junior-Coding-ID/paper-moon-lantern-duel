// Keyboard input. P1: A/D move, S block, F/G/H quick/heavy/special.
// P2: arrows + Down block, numpad 1/2/3, plus laptop alternates K/L/; and ,/./.
// ENTER start/rematch, R range guide, ESC pause. No jumping by design.
// Input buffer: 1 slot per player, TTL 6 frames — a slightly-early attack press
// is held and fires the moment the fighter can act again.
import { CFG, KEYS } from './config.js';

const ATTACK_CODES = {
  KeyF: ['p1', 'quick'], KeyG: ['p1', 'heavy'], KeyH: ['p1', 'special'],
  Numpad1: ['p2', 'quick'], KeyK: ['p2', 'quick'], Comma: ['p2', 'quick'],
  Numpad2: ['p2', 'heavy'], KeyL: ['p2', 'heavy'], Period: ['p2', 'heavy'],
  Numpad3: ['p2', 'special'], Semicolon: ['p2', 'special'], Slash: ['p2', 'special'],
};

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set(); // edge-triggered, consumed once per frame
    this.buf = { p1: null, p2: null }; // { kind, ttl }
    this.onFirstKey = null;
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.pressed.add(e.code);
        const atk = ATTACK_CODES[e.code];
        if (atk) this.buf[atk[0]] = { kind: atk[1], ttl: CFG.INPUT_BUFFER_TTL };
      }
      this.down.add(e.code);
      if (this.onFirstKey) this.onFirstKey();
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => { this.down.clear(); this.pressed.clear(); });
  }
  has(code) { return this.down.has(code); }
  wasPressed(code) { return this.pressed.has(code); }
  wasPressedAny(codes) { return codes.some((c) => this.pressed.has(c)); }
  peekBuffered(who) {
    const b = this.buf[who];
    return b && b.ttl > 0 ? b.kind : null;
  }
  consumeBuffered(who) { this.buf[who] = null; }
  endFrame() {
    this.pressed.clear();
    for (const who of ['p1', 'p2']) {
      const b = this.buf[who];
      if (b) { b.ttl--; if (b.ttl <= 0) this.buf[who] = null; }
    }
  }

  // Returns per-player intent for this frame. Attacks are edge-triggered.
  player(p) {
    const k = KEYS[p];
    const move = (this.has(k.left) ? -1 : 0) + (this.has(k.right) ? 1 : 0);
    const block = this.has(k.block);
    let quick = false, heavy = false, special = false;
    if (p === 'p1') {
      quick = this.wasPressed(k.quick); heavy = this.wasPressed(k.heavy); special = this.wasPressed(k.special);
    } else {
      quick = this.wasPressedAny(k.quick); heavy = this.wasPressedAny(k.heavy); special = this.wasPressedAny(k.special);
    }
    return { move, block, quick, heavy, special };
  }
}

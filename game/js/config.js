// PAPER MOON: LANTERN DUEL — canonical config (FINAL LOCK, ChatGPT Belajae GPT-6.2 High).
// One lantern drifts left-right every 8 s. LIGHT zone (|x-lantern|<=245): normal reach +12 px,
// recovery +4f. SHADOW: reach -8 px, recovery -4f. Specials ignore the modifier.
export const CFG = {
  W: 1280, H: 720,
  FLOOR_Y: 596,
  STAGE_LEFT: 90, STAGE_RIGHT: 1190,   // arena x 90–1190 (lebar 1100 px)
  SPAWN: { p1: 410, p2: 870 },         // spawn netral, jarak 460 px
  FPS: 60,
  ROUND_TIME: 75,
  SUDDEN_DEATH_TIME: 10,
  HP_MAX: 1000,
  METER_MAX: 100,
  METER_HIT: 8, METER_BLOCKED: 5, SPECIAL_COST: 50,
  // Walk speed (px/frame @60fps; ×60 = px/s). Back-walk SELALU lebih lambat dari
  // forward-walk lawan — tidak ada bug "Mundur Selamanya":
  //   max back 2.9 px/f (P1) < min forward 3.3 px/f (P2), jadi siapa pun yang mundur
  //   selalu bisa dikejar. P1 fwd 3.4 (204 px/s), back 2.9 (174 px/s);
  //   P2 fwd 3.3 (198 px/s), back 2.8 (168 px/s).
  // Bamboo Thrust connect: reach 158 (+12 LIGHT = 170) + setengah lebar kedua fighter
  // (~23 + ~37) ≈ 218–230 px dari posisi netral — dari spawn (gap 460 px) kedua fighter
  // menutup jarak ~6.7 px/f gabungan dan Thrust connect dalam ~35 frame jalan kaki.
  WALK: { p1: { forward: 3.4, back: 2.9 }, p2: { forward: 3.3, back: 2.8 } },
  LANTERN_PERIOD: 8,          // seconds between shifts
  LANTERN_TELEGRAPH: 1,       // seconds of warning before a shift
  LANTERN_MOVE_MS: 350,
  LANTERN_X_LEFT: 320, LANTERN_X_RIGHT: 960,
  LIGHT_RADIUS: 245,
  INPUT_BUFFER_TTL: 6,        // frames: 1-slot input buffer (feel)
  MIN_GAP: 52,
  ROUNDS_TO_WIN: 2,
  HITSTOP: { light: 4, heavy: 6, special: 8, block: 2 },
  SHAKE: { heavy: 5, special: 7 },
  SPARKS: { light: 6, heavy: 10, special: 14 },
};

export const FIGHTERS = {
  ranting: {
    id: 'ranting', name: 'RANTING', title: 'The Bamboo Marionette',
    color: '#efe6cf', ink: '#17120e', accent: '#c8332b', thread: '#d42a24',
    height: 218, width: 46, reachNote: 'LONG RANGE',
    moves: {
      quick:   { name: 'Needle Jab',        reach: 72,  recovery: 10, dmg: 4,  kind: 'light',   label: 'F' },
      heavy:   { name: 'Bamboo Thrust',     reach: 158, recovery: 27, dmg: 10, kind: 'heavy',   label: 'G' },
      sweep:   { name: 'Paper Sweep',       reach: 104, recovery: 22, dmg: 7,  kind: 'heavy',   label: '—' },
      step:    { name: 'Thread Step',       reach: 112, recovery: 25, dmg: 8,  kind: 'heavy',   label: '—' },
      special: { name: 'Marionette Lance',  reach: 190, recovery: 42, dmg: 14, kind: 'special', label: 'H' },
    },
  },
  bulan: {
    id: 'bulan', name: 'BULAN', title: 'The Crescent Lantern',
    color: '#f5b942', ink: '#241a4d', accent: '#ffcf5e', thread: '#7a5cff',
    height: 196, width: 74, reachNote: 'CLOSE RANGE',
    moves: {
      quick:   { name: 'Paper Knuckle',  reach: 64,  recovery: 12, dmg: 5,  kind: 'light',   label: 'K' },
      heavy:   { name: 'Folded Elbow',   reach: 96,  recovery: 18, dmg: 7,  kind: 'heavy',   label: 'L' },
      sweep:   { name: 'Crescent Fan',   reach: 124, recovery: 29, dmg: 11, kind: 'heavy',   label: '—' },
      step:    { name: 'Lantern Bump',   reach: 82,  recovery: 24, dmg: 8,  kind: 'heavy',   label: '—' },
      special: { name: 'Veil Pulse',     reach: 108, recovery: 36, dmg: 13, kind: 'special', label: ';' },
    },
  },
};

// P2 alternates: numpad 1/2/3 AND K/L/; AND ,/./ — laptops have no numpad.
export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', block: 'KeyS', quick: 'KeyF', heavy: 'KeyG', special: 'KeyH' },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', block: 'ArrowDown',
    quick: ['Numpad1', 'KeyK', 'Comma'],
    heavy: ['Numpad2', 'KeyL', 'Period'],
    special: ['Numpad3', 'Semicolon', 'Slash'],
  },
};

// Combat: zone modifiers, attack start/strike, block, meter, pushback, round flow.
import { CFG } from './config.js';
import { fighterFront } from './fighters.js';

export function zoneOf(x, lanternX) {
  return Math.abs(x - lanternX) <= CFG.LIGHT_RADIUS ? 'LIGHT' : 'SHADOW';
}

// Normal attacks only: LIGHT reach +12 / recovery +4f; SHADOW reach -8 / recovery -4f.
// Specials are never modified.
export function modifiedMove(move, zone) {
  if (move.kind === 'special') return { reach: move.reach, recovery: move.recovery };
  if (zone === 'LIGHT') return { reach: move.reach + 12, recovery: move.recovery + 4 };
  return { reach: Math.max(20, move.reach - 8), recovery: Math.max(4, move.recovery - 4) };
}

// Combo mapping: the two extra moves per fighter live on directional inputs.
// forward+quick = Step move, back+heavy = Sweep move, plain = quick/heavy, special button = special.
export function resolveMoveKey(intent, facing) {
  if (intent.special) return 'special';
  const fwd = intent.move === facing;
  const back = intent.move === -facing;
  if (intent.quick && fwd) return 'step';
  if (intent.heavy && back) return 'sweep';
  if (intent.quick) return 'quick';
  if (intent.heavy) return 'heavy';
  return null;
}

export function canAct(f) { return f.state === 'idle' || f.state === 'walk'; }

export function startAttack(game, f, moveKey) {
  const move = f.def.moves[moveKey];
  if (!move) return false;
  if (moveKey === 'special' && f.meter < CFG.SPECIAL_COST) {
    game.fx.floatText(f.x, f.y - f.def.height - 24, 'NEED 50 METER', '#9a8fc0');
    return false;
  }
  const zone = zoneOf(f.x, game.lantern.x);
  const mod = modifiedMove(move, zone);
  if (moveKey === 'special') { f.meter -= CFG.SPECIAL_COST; game.audio.playSpecialSound(); }
  f.attack = { key: moveKey, move, timer: 0, struck: false, zone, reach: mod.reach, recovery: mod.recovery };
  f.state = 'attack'; f.stateT = 0; f.blocking = false;
  return true;
}

// Strike lands ~40% through the recovery window.
export function updateAttack(game, f, foe) {
  const a = f.attack;
  if (!a) { f.state = 'idle'; return; }
  a.timer++;
  const strikeAt = Math.max(2, Math.round(a.recovery * 0.4));
  if (!a.struck && a.timer >= strikeAt) {
    a.struck = true;
    tryHit(game, f, foe, a);
  }
  if (a.timer >= a.recovery) { f.attack = null; f.state = 'idle'; f.stateT = 0; }
}

function tryHit(game, atk, def, a) {
  const dist = Math.abs(fighterFront(def) - fighterFront(atk));
  const reach = a.reach + def.def.width / 2 + 6;
  const facingFoe = Math.sign(def.x - atk.x) === atk.facing || Math.abs(def.x - atk.x) < 4;
  if (dist > reach || !facingFoe) {
    game.fx.whoosh(atk.x + atk.facing * a.reach * 0.7, atk.y - atk.def.height * 0.55);
    return; // whiff
  }
  const blocked = def.state === 'block' || (def.blocking && (def.state === 'idle' || def.state === 'walk'));
  const isSpecial = a.move.kind === 'special';
  const counterHit = !blocked && def.state === 'attack';
  const sweetspot = !blocked && !isSpecial && a.key === 'heavy' && atk.def.id === 'ranting'
    && dist > a.reach * 0.8;
  let dmg = a.move.dmg;
  if (blocked) dmg = Math.max(1, Math.round(dmg * (isSpecial ? 0.5 : 0.25)));
  def.hp = Math.max(0, def.hp - dmg);
  const hitX = def.x - def.facing * (def.def.width / 2 + 4);
  const hitY = def.y - def.def.height * 0.55;
  if (blocked) {
    game.callout = { text: 'GUARD!', color: '#bcd6ff', t: 45 };
    def.meter = Math.min(CFG.METER_MAX, def.meter + CFG.METER_BLOCKED);
    def.x += atk.facing * 14; // pushback
    game.fx.spawnSparks(hitX, hitY, 'block');
    game.audio.playBlockSound();
    game.hitstop = CFG.HITSTOP.block;
    game.fx.floatText(hitX, hitY - 34, 'BLOCK', '#bcd6ff');
  } else {
    atk.meter = Math.min(CFG.METER_MAX, atk.meter + CFG.METER_HIT);
    def.state = 'hit'; def.stateT = 0; def.flash = 6;
    def.x += atk.facing * (isSpecial ? 26 : 16);
    game.fx.spawnSparks(hitX, hitY, a.move.kind);
    if (isSpecial) game.fx.spawnRing(hitX, hitY);
    game.audio.playHitSound(a.move.kind);
    game.hitstop = CFG.HITSTOP[a.move.kind] ?? CFG.HITSTOP.light;
    game.shake = CFG.SHAKE[a.move.kind] ?? 0;
    game.shakeT = game.shake > 0 ? 10 : 0;
    game.fx.floatText(hitX, hitY - 34, `-${dmg}`, '#ffffff');
    if (counterHit) game.callout = { text: 'COUNTER!', color: '#ffd25e', t: 50 };
    else if (sweetspot) game.callout = { text: 'SWEETSPOT!', color: '#ff8a5c', t: 50 };
    if (def.hp <= 0) {
      def.state = 'ko'; def.koT = 0;
      game.onKnockout(atk);
    }
  }
  clampStage(def);
}

export function clampStage(f) {
  f.x = Math.max(CFG.STAGE_LEFT, Math.min(CFG.STAGE_RIGHT, f.x));
}

// Keep fighters from passing through each other.
export function separate(a, b) {
  const gap = Math.abs(b.x - a.x);
  if (gap < CFG.MIN_GAP && gap > 0.01) {
    const push = (CFG.MIN_GAP - gap) / 2;
    const dir = b.x > a.x ? 1 : -1;
    a.x -= dir * push; b.x += dir * push;
    clampStage(a); clampStage(b);
  }
}

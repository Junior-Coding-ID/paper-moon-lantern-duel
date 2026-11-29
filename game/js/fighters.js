// Fighter state. One object per side; the def comes from config.js.
import { CFG } from './config.js';

export function makeFighter(def, x, facing) {
  return {
    def, x, facing, // facing: +1 looks right, -1 looks left
    y: CFG.FLOOR_Y,
    hp: CFG.HP_MAX, meter: 0, roundsWon: 0,
    state: 'idle',        // idle | walk | attack | block | hit | ko | win
    stateT: 0,            // frames in current state
    attack: null,         // { key, move, timer, struck, zone, reach, recovery }
    blocking: false,
    walkPhase: 0,
    flash: 0,             // white hit flash frames
    koT: 0,
  };
}

export function resetFighterForRound(f, x, facing) {
  f.x = x; f.facing = facing;
  f.hp = CFG.HP_MAX; f.meter = 0;
  f.state = 'idle'; f.stateT = 0; f.attack = null;
  f.blocking = false; f.flash = 0; f.koT = 0;
}

export function fighterCenter(f) { return { x: f.x, y: f.y - f.def.height * 0.55 }; }
export function fighterFront(f) { return f.x + f.facing * (f.def.width / 2); }

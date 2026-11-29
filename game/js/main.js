// PAPER MOON: LANTERN DUEL — main loop, state machine, shot poses.
// States: title → countdown → fight → roundEnd → countdown → ... → matchEnd → title(rematch)
import { CFG, FIGHTERS } from './config.js';
import { Input } from './input.js';
import { AudioSys } from './audio.js';
import { FX } from './effects.js';
import { Lantern, drawStage } from './stage.js';
import { makeFighter, resetFighterForRound } from './fighters.js';
import { startAttack, updateAttack, resolveMoveKey, canAct, clampStage, separate, zoneOf } from './combat.js';
import { drawFighter, drawHUD } from './render.js';
import { drawTitle, drawCountdown, drawRoundBanner, drawMatchResult, drawPause } from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const game = {
  p1: makeFighter(FIGHTERS.ranting, 430, 1),
  p2: makeFighter(FIGHTERS.bulan, 850, -1),
  lantern: new Lantern(),
  fx: new FX(),
  audio: new AudioSys(),
  input: new Input(),
  state: 'title',       // title | countdown | fight | roundEnd | matchEnd | paused
  prevState: null,
  round: 1,
  timer: CFG.ROUND_TIME,
  suddenDeath: false,
  countdown: 3, countdownT: 0,
  banner: { text: '', sub: '' }, bannerT: 0,
  matchWinner: null,
  roundWinner: null,
  hitstop: 0, shake: 0, shakeT: 0,
  showRange: false,
  callout: null,     // { text, color, t } — GUARD! / COUNTER! / SWEETSPOT! pill
  sdActive: false, sdHp: null,
  time: 0, blink: true, blinkT: 0,
  frozen: false,        // shot poses freeze the simulation but keep rendering
  frame: 0,
};

game.input.onFirstKey = () => game.audio.ensure();

function setStatus(text) { if (statusEl) statusEl.textContent = text; }

export function startGame() {
  game.audio.ensure();
  game.p1.roundsWon = 0; game.p2.roundsWon = 0;
  game.round = 1;
  startRound();
  setStatus('Round 1. Fight!');
}

function startRound() {
  game.lantern.reset();
  resetFighterForRound(game.p1, CFG.SPAWN.p1, 1);
  resetFighterForRound(game.p2, CFG.SPAWN.p2, -1);
  game.timer = CFG.ROUND_TIME;
  game.suddenDeath = false;
  game.countdown = 3; game.countdownT = 0;
  game.state = 'countdown';
  game.fx.particles = []; game.fx.texts = [];
}

export function onKnockout(winner) { endRound(winner, 'Knockout!'); }
game.onKnockout = onKnockout;

function endRound(winner, reason) {
  game.roundWinner = winner;
  winner.roundsWon++;
  game.state = 'roundEnd';
  game.bannerT = 0;
  game.banner = { text: `${winner.def.name} TAKES ROUND ${game.round}`, sub: reason };
  game.audio.playRoundWinSound();
  setStatus(`${winner.def.name} takes round ${game.round}. ${reason}`);
  if (winner.roundsWon >= CFG.ROUNDS_TO_WIN) {
    game.matchWinner = winner;
    game.state = 'matchEnd';
    game.audio.playMatchWinSound();
    setStatus(`${winner.def.name} wins the match!`);
  }
}

function timeoutRound() {
  const p1 = game.p1, p2 = game.p2;
  if (p1.hp === p2.hp) {
    if (!game.suddenDeath) {
      game.suddenDeath = true;
      game.timer = CFG.SUDDEN_DEATH_TIME;
      game.banner = { text: 'SUDDEN DEATH', sub: 'Next hit wins the round — 10 seconds' };
      game.bannerT = 0;
      game.state = 'roundEnd';
      setStatus('Sudden death! Next hit wins.');
      return;
    }
    // Still tied after sudden death: higher HP wins, else P1 by lot of the lantern.
    const winner = p1.hp >= p2.hp ? p1 : p2;
    endRound(winner, 'Sudden death — closest to the lantern takes it');
    return;
  }
  const winner = p1.hp > p2.hp ? p1 : p2;
  endRound(winner, 'Time! Higher health takes the round');
}

// ---- per-frame update ----
function update(dt) {
  game.time += dt;
  game.blinkT += dt;
  if (game.blinkT > 0.5) { game.blink = !game.blink; game.blinkT = 0; }

  if (game.hitstop > 0) { game.hitstop--; game.fx.update(); return; }
  if (game.callout && game.callout.t > 0) game.callout.t--;

  const inp = game.input;

  if (inp.wasPressed('Enter')) {
    if (game.state === 'title') startGame();
    else if (game.state === 'matchEnd') startGame();
  }
  if (inp.wasPressed('KeyR') && (game.state === 'fight' || game.state === 'countdown')) {
    game.showRange = !game.showRange;
  }
  if (inp.wasPressed('Escape')) {
    if (game.state === 'fight' || game.state === 'countdown') { game.prevState = game.state; game.state = 'paused'; }
    else if (game.state === 'paused') { game.state = game.prevState || 'fight'; }
  }

  if (game.state === 'title' || game.state === 'paused' || game.state === 'matchEnd') {
    game.lantern.update(dt, game);
    game.fx.update();
    return;
  }

  if (game.state === 'countdown') {
    game.countdownT += dt;
    game.lantern.update(dt, game);
    const n = 3 - Math.floor(game.countdownT);
    game.countdown = n;
    if (game.countdownT >= 3) { game.state = 'fight'; game.countdown = 0; setStatus('Fight!'); }
    return;
  }

  if (game.state === 'roundEnd') {
    game.bannerT += dt;
    game.fx.update();
    if (game.suddenDeath && game.banner.text === 'SUDDEN DEATH') {
      if (game.bannerT > 1.6) {
        game.suddenDeath = false; game.sdActive = true;
        game.sdHp = { p1: game.p1.hp, p2: game.p2.hp };
        game.state = 'fight'; game.timer = CFG.SUDDEN_DEATH_TIME;
      }
      return;
    }
    if (game.bannerT > 2.6) {
      if (game.matchWinner) { game.state = 'matchEnd'; return; }
      game.round++;
      startRound();
    }
    return;
  }

  if (game.state !== 'fight') return;

  // Fight.
  game.lantern.update(dt, game);
  game.timer -= dt;
  if (game.timer <= 0) { game.timer = 0; timeoutRound(); return; }

  for (const [f, foe, who] of [[game.p1, game.p2, 'p1'], [game.p2, game.p1, 'p2']]) {
    if (f.flash > 0) f.flash--;
    f.stateT++;
    if (f.state === 'ko') { f.koT++; continue; }
    if (f.state === 'hit') { if (f.stateT > 14) { f.state = 'idle'; f.stateT = 0; } continue; }
    if (f.state === 'attack') { updateAttack(game, f, foe); continue; }
    const intent = game.input.player(who);
    const wantBlock = intent.block && !intent.quick && !intent.heavy && !intent.special;
    if (wantBlock) {
      if (f.state !== 'block') { f.state = 'block'; f.stateT = 0; }
      f.blocking = true;
      continue;
    }
    f.blocking = false;
    if (f.state === 'block') { f.state = 'idle'; f.stateT = 0; }
    let moveKey = resolveMoveKey(intent, f.facing);
    // 1-slot input buffer (TTL 6f): a slightly-early attack still fires.
    if (!moveKey) {
      const bk = game.input.peekBuffered(who);
      if (bk) {
        if (bk === 'quick' && intent.move === f.facing) moveKey = 'step';
        else if (bk === 'heavy' && intent.move === -f.facing) moveKey = 'sweep';
        else moveKey = bk;
      }
    }
    if (moveKey && canAct(f)) {
      game.input.consumeBuffered(who);
      startAttack(game, f, moveKey);
      continue;
    }
    if (intent.move !== 0) {
      // Directional walk speed: forward faster than back — nobody can run away forever.
      const w = CFG.WALK[who];
      const speed = intent.move === f.facing ? w.forward : w.back;
      f.x += intent.move * speed;
      clampStage(f);
      f.walkPhase += 0.28;
      if (f.state !== 'walk') { f.state = 'walk'; f.stateT = 0; }
      if (game.frame % 24 === 0) game.audio.playStepSound();
    } else if (f.state === 'walk') { f.state = 'idle'; f.stateT = 0; }
  }

  // Face each other, keep apart.
  game.p1.facing = game.p1.x < game.p2.x ? 1 : -1;
  game.p2.facing = game.p2.x < game.p1.x ? 1 : -1;
  separate(game.p1, game.p2);
  game.fx.update();
  if (game.shakeT > 0) game.shakeT--;

  // Sudden-death: first damage ends the round — handled by KO/timeout; a hit during
  // sudden death also ends it at once via hp check below.
  if (game.sdActive && (game.p1.hp < game.sdHp.p1 || game.p2.hp < game.sdHp.p2)) {
    const winner = game.p1.hp < game.sdHp.p1 ? game.p2 : game.p1;
    game.sdActive = false;
    endRound(winner, 'Sudden death — first blood wins the round');
    return;
  }
  if (game.suddenDeath && game.timer <= 0) timeoutRound();
}

// ---- render ----
function render() {
  ctx.save();
  if (game.shakeT > 0 && game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawStage(ctx, game);
  // Ground shadows.
  for (const f of [game.p1, game.p2]) {
    ctx.fillStyle = 'rgba(20,10,40,.25)';
    ctx.beginPath(); ctx.ellipse(f.x, CFG.FLOOR_Y + 8, 52, 9, 0, 0, Math.PI * 2); ctx.fill();
  }
  drawFighter(ctx, game.p2, game);
  drawFighter(ctx, game.p1, game);
  game.fx.draw(ctx);
  drawHUD(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game);
  else if (game.state === 'countdown') drawCountdown(ctx, game);
  else if (game.state === 'roundEnd') drawRoundBanner(ctx, game);
  else if (game.state === 'matchEnd') drawMatchResult(ctx, game);
  else if (game.state === 'paused') drawPause(ctx, game);
  ctx.restore();
}

// ---- fixed-timestep loop ----
let last = performance.now();
let acc = 0;
const STEP = 1000 / CFG.FPS;
function loop(now) {
  requestAnimationFrame(loop);
  const dtMs = Math.min(100, now - last);
  last = now;
  if (!game.frozen) {
    acc += dtMs;
    while (acc >= STEP) {
      acc -= STEP;
      update(STEP / 1000);
      game.frame++;
      game.input.endFrame();
    }
  } else {
    game.input.endFrame();
  }
  render();
}

// ---- deterministic shot poses (?shot=cover|range|light|winner) ----
// Every shot is staged with exact round / score / timer / HP / x positions —
// never "play then screenshot". Staging table (also in tools/shots.mjs):
//   cover : R2, 1–0, t=44, Ranting x=500 Bamboo Thrust vs Bulan x=715 block, sparks at impact
//   range : R1, 0–0, t=71, spawn 410/870, range guide ON, lantern right
//   light : R2, 1–0, t=38, Ranting x=330 LIGHT vs Bulan x=940 SHADOW
//   winner: R2, 2–0, t=12, Ranting HP 412 vs Bulan KO 0, match result
function poseShot(name) {
  game.frozen = true;
  game.state = 'fight';
  game.showRange = name === 'range';
  game.lantern.reset();
  const p1 = game.p1, p2 = game.p2;
  resetFighterForRound(p1, CFG.SPAWN.p1, 1);
  resetFighterForRound(p2, CFG.SPAWN.p2, -1);
  if (name === 'cover') {
    // THE LANTERN CLASH: R2, 1–0, t=44. Ranting x=500 mid Bamboo Thrust (LIGHT, reach 170),
    // Bulan x=715 blocking, sparks + GUARD! pill at the impact point (x≈678).
    game.timer = 44; game.round = 2;
    p1.roundsWon = 1; p2.roundsWon = 0;
    p1.hp = 640; p2.hp = 705; p1.meter = 62; p2.meter = 48;
    p1.x = 500; p2.x = 715;
    p1.state = 'attack'; p1.attack = { key: 'heavy', move: p1.def.moves.heavy, timer: 11, struck: true, zone: 'LIGHT', reach: 170, recovery: 31 };
    p2.state = 'block'; p2.blocking = true;
    game.fx.spawnSparks(678, 380, 'heavy');
    game.fx.spawnSparks(672, 372, 'heavy');
    game.fx.spawnSparks(684, 388, 'light');
    game.fx.floatText(678, 330, 'BLOCK', '#bcd6ff');
    game.callout = { text: 'GUARD!', color: '#bcd6ff', t: 9999 };
    game.lantern.x = 320; game.lantern.side = 'left'; game.lantern.timer = 5.2;
  } else if (name === 'range') {
    // THE RANGE STUDY: R1, 0–0, t=71, spawn 410/870, range guide on, lantern right.
    game.timer = 71; game.round = 1;
    p1.hp = 1000; p2.hp = 1000; p1.meter = 20; p2.meter = 12;
    p1.x = 410; p2.x = 870;
    game.lantern.side = 'right'; game.lantern.x = 960; game.lantern.timer = 2.4;
  } else if (name === 'light') {
    // LIGHT VS SHADOW: R2, 1–0, t=38. Ranting x=330 in LIGHT, Bulan x=940 in SHADOW.
    game.timer = 38; game.round = 2;
    p1.roundsWon = 1; p2.roundsWon = 0;
    p1.hp = 640; p2.hp = 705; p1.meter = 88; p2.meter = 54;
    p1.x = 330; p2.x = 940;
    p1.state = 'attack'; p1.attack = { key: 'quick', move: p1.def.moves.quick, timer: 4, struck: false, zone: 'LIGHT', reach: 84, recovery: 14 };
    p2.state = 'walk'; p2.walkPhase = 1.2;
    game.lantern.x = 320; game.lantern.side = 'left'; game.lantern.timer = 6.8;
    game.fx.floatText(330, 250, 'LIGHT +12', '#ffd25e');
    game.fx.floatText(940, 250, 'SHADOW −8', '#9d8fd0');
  } else if (name === 'winner') {
    // THE WINNER: R2, 2–0, t=12. Ranting HP 412 vs Bulan KO 0, match result panel.
    game.timer = 12; game.round = 2;
    p1.roundsWon = 2; p2.roundsWon = 0;
    p1.hp = 412; p2.hp = 0; p1.meter = 30; p2.meter = 10;
    p2.state = 'ko';
    game.matchWinner = p1;
    game.state = 'matchEnd';
    game.fx.spawnSparks(640, 300, 'special');
  }
  window.__shotReady = true;
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) poseShot(shot);
requestAnimationFrame(loop);
window.__game = game;
window.__shotReady = window.__shotReady || false;

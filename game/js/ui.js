// Overlays: title, countdown, round banner, match result, pause.
import { CFG } from './config.js';

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(12,8,32,.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#f5b942'; ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.strokeStyle = 'rgba(245,185,66,.4)'; ctx.lineWidth = 1;
  ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
  ctx.restore();
}

export function drawTitle(ctx, game) {
  const { W, H } = CFG;
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,26,.45)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 420, 108, 840, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5b942'; ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('✦  P A P E R   M O O N  ✦', W / 2, 168);
  ctx.fillStyle = '#efe6cf'; ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText('LANTERN DUEL', W / 2, 232);
  ctx.fillStyle = '#ffd25e'; ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('— The Lantern Clash —', W / 2, 266);
  ctx.fillStyle = '#d8cde8'; ctx.font = '16px Georgia, serif';
  ctx.fillText('Two paper fighters. One wandering lantern.', W / 2, 302);
  ctx.fillText('Stand in its light to strike farther — or fight from the shadow, faster.', W / 2, 326);
  ctx.font = 'bold 15px Georgia, serif'; ctx.fillStyle = '#efe6cf';
  ctx.fillText('RANTING  ·  the bamboo marionette  —  long range', W / 2, 366);
  ctx.fillStyle = '#f5b942';
  ctx.fillText('BULAN  ·  the crescent lantern  —  close range', W / 2, 390);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(game.blink ? 'PRESS ENTER TO FIGHT' : 'PRESS ENTER TO FIGHT', W / 2, 440);
  ctx.fillStyle = '#b9aed8'; ctx.font = '13.5px Georgia, serif';
  ctx.fillText('P1: A/D move · S block · F quick · G heavy · H special', W / 2, 470);
  ctx.fillText('P2: ←/→ move · ↓ block · K/L/;  or  , . /  (numpad 1/2/3)', W / 2, 492);
  ctx.fillText('First to 2 rounds · 75 seconds a round · the lantern shifts every 8 seconds', W / 2, 522);
  ctx.restore();
}

export function drawCountdown(ctx, game) {
  const { W } = CFG;
  ctx.save();
  ctx.textAlign = 'center';
  const n = game.countdown;
  ctx.font = 'bold 92px Georgia, serif';
  ctx.fillStyle = '#ffd25e';
  ctx.shadowColor = '#c8332b'; ctx.shadowBlur = 24;
  ctx.fillText(n > 0 ? String(n) : 'FIGHT!', W / 2, 330);
  ctx.restore();
}

export function drawRoundBanner(ctx, game) {
  const { W } = CFG;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(12,8,32,.55)';
  ctx.fillRect(0, 250, W, 130);
  ctx.fillStyle = '#ffd25e'; ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText(game.banner.text, W / 2, 312);
  ctx.fillStyle = '#efe6cf'; ctx.font = '20px Georgia, serif';
  ctx.fillText(game.banner.sub, W / 2, 350);
  ctx.restore();
}

export function drawMatchResult(ctx, game) {
  const { W, H } = CFG;
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,26,.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 400, 130, 800, 360);
  const winner = game.matchWinner;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5b942'; ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('✦  MATCH RESULT  ✦', W / 2, 184);
  ctx.fillStyle = winner.def.id === 'ranting' ? '#efe6cf' : '#f5b942';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(`${winner.def.name} WINS!`, W / 2, 258);
  ctx.fillStyle = '#d8cde8'; ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText(winner.def.title, W / 2, 292);
  ctx.fillStyle = '#efe6cf'; ctx.font = '17px Georgia, serif';
  ctx.fillText(`Rounds  ${game.p1.roundsWon} — ${game.p2.roundsWon}      ·      Final HP  ${Math.max(0, Math.round(game.p1.hp))} — ${Math.max(0, Math.round(game.p2.hp))}`, W / 2, 330);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('PRESS ENTER FOR REMATCH', W / 2, 392);
  ctx.fillStyle = '#b9aed8'; ctx.font = '14px Georgia, serif';
  ctx.fillText('The lantern keeps wandering. The paper remembers every cut.', W / 2, 436);
  ctx.restore();
}

export function drawPause(ctx, game) {
  const { W, H } = CFG;
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,26,.6)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#efe6cf'; ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('PAUSED', W / 2, 330);
  ctx.fillStyle = '#b9aed8'; ctx.font = '18px Georgia, serif';
  ctx.fillText('Press ESC to resume · R toggles the range guide', W / 2, 372);
  ctx.restore();
}

// Rendering: paper-cut fighters and the HUD.
import { CFG } from './config.js';
import { zoneOf } from './combat.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ---- Fighters (paper-cut style, drawn fresh each frame) ----
export function drawFighter(ctx, f, game) {
  const d = f.def;
  const sway = Math.sin(game.time * 2.2 + (f.facing > 0 ? 0 : 2)) * 2;
  const bob = f.state === 'walk' ? Math.sin(f.walkPhase) * 3 : Math.sin(game.time * 2.2) * 1.5;
  const ctx2 = ctx;
  ctx2.save();
  ctx2.translate(f.x, f.y - bob);
  if (f.state === 'ko') { ctx2.rotate(f.facing * 1.45); ctx2.translate(0, -d.height * 0.28); }
  if (f.flash > 0) ctx2.globalAlpha = 0.75;
  const s = f.facing; // mirror via scale
  ctx2.scale(s, 1);

  if (d.id === 'ranting') drawRanting(ctx2, f, sway);
  else drawBulan(ctx2, f, sway);
  ctx2.restore();

  // Special aura
  if (f.attack && f.attack.key === 'special' && f.state === 'attack') {
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(game.time * 12);
    ctx.strokeStyle = f.def.id === 'ranting' ? '#d42a24' : '#ffd25e';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(f.x, f.y - d.height * 0.55, 62 + Math.sin(game.time * 12) * 5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

function attackPose(f) {
  // Returns extension 0..1 of the striking limb and vertical offset.
  if (f.state !== 'attack' || !f.attack) return 0;
  const t = f.attack.timer / f.attack.recovery;
  if (t < 0.25) return t / 0.25 * 0.55;          // wind-up
  if (t < 0.5) return 0.55 + (t - 0.25) / 0.25 * 0.45; // strike out
  return Math.max(0.15, 1 - (t - 0.5) / 0.5);  // recover
}

function drawRanting(ctx, f, sway) {
  const h = f.def.height;
  const ext = attackPose(f);
  const hit = f.state === 'hit';
  const lean = f.state === 'attack' ? 10 * ext : hit ? -12 : (f.state === 'block' ? -4 : 3);
  const flash = f.flash > 0;
  const body = flash ? '#ffffff' : '#17120e';
  const ivory = flash ? '#ffffff' : '#efe6cf';

  // Red threads (strings from above, marionette).
  ctx.strokeStyle = 'rgba(212,42,36,.75)'; ctx.lineWidth = 1.5;
  for (const tx of [-14, 0, 14]) {
    ctx.beginPath(); ctx.moveTo(tx + sway, -h - 40); ctx.lineTo(tx * 0.6 + sway, -h + 26); ctx.stroke();
  }
  // Back arm / bamboo staff held behind.
  ctx.strokeStyle = body; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-8, -h + 78); ctx.lineTo(-30 - ext * 6, -h + 128); ctx.stroke();
  // Legs: thin bamboo stalks.
  ctx.strokeStyle = body; ctx.lineWidth = 6;
  const step = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  ctx.beginPath(); ctx.moveTo(-4, -h + 118); ctx.lineTo(-12 + step, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -h + 118); ctx.lineTo(14 - step, 0); ctx.stroke();
  // Body: tall thin bamboo stalk, ivory with ink bands.
  ctx.fillStyle = ivory;
  ctx.beginPath(); ctx.ellipse(lean * 0.4, -h + 78, 17, 46, lean * 0.008, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = body; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(lean * 0.4, -h + 78, 17, 46, lean * 0.008, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = body; ctx.lineWidth = 2.5;
  for (const by of [-h + 52, -h + 78, -h + 104]) {
    ctx.beginPath(); ctx.moveTo(-15, by); ctx.lineTo(15, by); ctx.stroke();
  }
  // Red thread sash.
  ctx.strokeStyle = '#d42a24'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-16, -h + 92); ctx.lineTo(16, -h + 88); ctx.stroke();
  ctx.fillStyle = '#d42a24';
  ctx.beginPath(); ctx.moveTo(16, -h + 88); ctx.lineTo(26, -h + 78); ctx.lineTo(24, -h + 98); ctx.closePath(); ctx.fill();
  // Striking arm: bamboo pole extending forward.
  const armY = -h + 66;
  const armLen = 34 + ext * 78;
  ctx.strokeStyle = flash ? '#ffffff' : '#8a6d3b'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(6, armY); ctx.lineTo(6 + armLen, armY - 6 - ext * 8); ctx.stroke();
  // Needle tip.
  ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(6 + armLen, armY - 6 - ext * 8); ctx.lineTo(6 + armLen + 16, armY - 8 - ext * 8); ctx.stroke();
  // Head: small paper mask face, ink hair tuft.
  ctx.fillStyle = ivory;
  ctx.beginPath(); ctx.arc(4 + lean * 0.3, -h + 12, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = body; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(4 + lean * 0.3, -h + 12, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(4 + lean * 0.3, -h + 2, 15, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d42a24';
  ctx.fillRect(12 + lean * 0.3, -h + 8, 7, 2.5); // eye line
  // Block guard: paper fan shield.
  if (f.state === 'block') {
    ctx.fillStyle = 'rgba(239,230,207,.92)';
    ctx.beginPath(); ctx.moveTo(20, -h + 40); ctx.lineTo(58, -h + 20); ctx.lineTo(58, -h + 96); ctx.lineTo(20, -h + 76); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#17120e'; ctx.lineWidth = 2; ctx.stroke();
  }
}

function drawBulan(ctx, f, sway) {
  const h = f.def.height;
  const ext = attackPose(f);
  const hit = f.state === 'hit';
  const lean = f.state === 'attack' ? 12 * ext : hit ? -12 : (f.state === 'block' ? -4 : 4);
  const flash = f.flash > 0;
  const amber = flash ? '#ffffff' : '#f5b942';
  const indigo = flash ? '#ffffff' : '#241a4d';

  // Crescent body: big amber crescent, opening up-left so the face stays visible.
  ctx.save();
  ctx.translate(lean * 0.4, -h * 0.52);
  ctx.rotate(lean * 0.006);
  ctx.fillStyle = amber;
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e2360';
  ctx.beginPath(); ctx.arc(26, -16, 44, 0, Math.PI * 2); ctx.fill();
  // Face on the amber part of the crescent.
  ctx.fillStyle = '#241a4d';
  ctx.beginPath(); ctx.arc(-24, -14, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#241a4d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(-18, 2, 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.restore();
  // Lantern on the chest.
  ctx.fillStyle = '#ffb63d';
  ctx.beginPath(); ctx.ellipse(6, -h + 108, 10, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c8332b'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(6, -h + 108, 10, 13, 0, 0, Math.PI * 2); ctx.stroke();
  // Legs: short indigo stubs.
  ctx.strokeStyle = indigo; ctx.lineWidth = 9; ctx.lineCap = 'round';
  const step = f.state === 'walk' ? Math.sin(f.walkPhase) * 10 : 0;
  ctx.beginPath(); ctx.moveTo(-14, -h + 78); ctx.lineTo(-20 + step, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -h + 78); ctx.lineTo(16 - step, 0); ctx.stroke();
  // Striking arm: folded-paper fan arm extending forward.
  const armY = -h + 96;
  const armLen = 26 + ext * 62;
  ctx.strokeStyle = indigo; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(10, armY); ctx.lineTo(10 + armLen, armY - 4 - ext * 6); ctx.stroke();
  // Crescent fan blade at the fist.
  ctx.fillStyle = amber;
  ctx.beginPath();
  ctx.moveTo(10 + armLen, armY - 4 - ext * 6);
  ctx.arc(10 + armLen + 12, armY - 4 - ext * 6, 20, -Math.PI / 2.2, Math.PI / 2.2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#241a4d'; ctx.lineWidth = 2; ctx.stroke();
  // Back arm.
  ctx.strokeStyle = indigo; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-16, armY + 6); ctx.lineTo(-34 - ext * 4, armY + 30); ctx.stroke();
  // Block guard: veil shimmer.
  if (f.state === 'block') {
    ctx.fillStyle = 'rgba(122,92,255,.35)';
    ctx.beginPath(); ctx.ellipse(44, -h + 90, 26, 52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a5cff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(44, -h + 90, 26, 52, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

// ---- HUD ----
export function drawHUD(ctx, game) {
  const { W } = CFG;
  const p1 = game.p1, p2 = game.p2;
  ctx.save();
  // Health bars.
  drawHealthBar(ctx, 40, 26, 480, 26, p1.hp / CFG.HP_MAX, 'left', '#c8332b');
  drawHealthBar(ctx, W - 520, 26, 480, 26, p2.hp / CFG.HP_MAX, 'right', '#c8332b');
  ctx.font = 'bold 22px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#efe6cf'; ctx.fillText('P1 · RANTING', 40, 78);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f5b942'; ctx.fillText('BULAN · P2', W - 40, 78);
  ctx.font = '13px Georgia, serif'; ctx.fillStyle = '#b9aed8';
  ctx.textAlign = 'left'; ctx.fillText('The Bamboo Marionette — LONG RANGE', 40, 96);
  ctx.textAlign = 'right'; ctx.fillText('CLOSE RANGE — The Crescent Lantern', W - 40, 96);

  // Round pips under health.
  drawPips(ctx, 40, 106, p1.roundsWon, '#efe6cf');
  drawPips(ctx, W - 40, 106, p2.roundsWon, '#f5b942');

  // Timer in the middle.
  ctx.fillStyle = '#241a4d';
  ctx.beginPath(); ctx.arc(W / 2, 52, 40, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f5b942'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(game.timer)), W / 2, 62);

  // Meters under HP (label sits BELOW the bar so it never collides with the centre column).
  drawMeter(ctx, 40, 128, 300, 14, p1.meter, 'left');
  drawMeter(ctx, W - 340, 128, 300, 14, p2.meter, 'right');

  // Zone status under each meter.
  const z1 = zoneOf(p1.x, game.lantern.x), z2 = zoneOf(p2.x, game.lantern.x);
  drawZoneTag(ctx, 40, 158, 'P1', z1);
  drawZoneTag(ctx, W - 340, 158, 'P2', z2);

  // Lantern countdown, top center under timer.
  ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = game.lantern.telegraph ? '#ffd25e' : '#b9aed8';
  ctx.fillText(
    game.lantern.telegraph
      ? '◉ LANTERN SHIFT IN ' + game.lantern.secondsToShift().toFixed(1)
      : '◉ LANTERN IN ' + (game.lantern.secondsToShift().toFixed(1)) + 's',
    W / 2, 116,
  );
  ctx.font = '12px Georgia, serif'; ctx.fillStyle = '#8f84b8';
  ctx.fillText('LIGHT: reach +12 · recovery +4f   |   SHADOW: reach −8 · recovery −4f   |   Special ignores the lantern', W / 2, 190);

  // Callout pill (GUARD! / COUNTER! / SWEETSPOT!) — centre stage, above the fighters.
  if (game.callout && game.callout.t > 0) {
    const label = game.callout.text;
    ctx.save();
    ctx.font = 'bold 26px Georgia, serif';
    const w = ctx.measureText(label).width + 36;
    const pulse = 1 + 0.06 * Math.sin(game.time * 10);
    ctx.translate(W / 2, 282); ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(12,8,32,.85)';
    ctx.beginPath(); ctx.roundRect(-w / 2, -22, w, 44, 22); ctx.fill();
    ctx.strokeStyle = game.callout.color; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = game.callout.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 1);
    ctx.restore();
  }

  // Range guide overlay.
  if (game.showRange) drawRangeGuide(ctx, game);

  // Controls footer on a dark strip so it stays readable over the floor.
  ctx.fillStyle = 'rgba(12,8,32,.72)'; ctx.fillRect(0, 692, W, 28);
  ctx.font = '12.5px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#efe6cf';
  ctx.fillText(
    'P1  A/D move · S block · F quick · G heavy · H special      P2  ←/→ move · ↓ block · K/L/;  or  , . /  (numpad 1/2/3)      ENTER start · R range · ESC pause',
    W / 2, 710,
  );
  ctx.restore();
}

function drawHealthBar(ctx, x, y, w, h, frac, side, color) {
  ctx.fillStyle = 'rgba(10,6,26,.85)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#241a4d'; ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = frac > 0.3 ? color : '#ff5a3c';
  if (side === 'left') ctx.fillRect(x, y, fw, h);
  else ctx.fillRect(x + w - fw, y, fw, h);
  // Segment ticks every 100 HP.
  ctx.strokeStyle = 'rgba(20,10,40,.6)'; ctx.lineWidth = 1;
  for (let i = 1; i < 10; i++) {
    ctx.beginPath(); ctx.moveTo(x + (w / 10) * i, y); ctx.lineTo(x + (w / 10) * i, y + h); ctx.stroke();
  }
  ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
}

function drawPips(ctx, x, y, won, color) {
  const right = x > 640;
  for (let i = 0; i < CFG.ROUNDS_TO_WIN; i++) {
    const cx = right ? x - i * 26 : x + i * 26;
    ctx.beginPath(); ctx.arc(cx, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? color : 'rgba(239,230,207,.18)';
    ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.stroke();
  }
}

function drawMeter(ctx, x, y, w, h, meter, side) {
  ctx.fillStyle = 'rgba(10,6,26,.85)'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#241a4d'; ctx.fillRect(x, y, w, h);
  const ready = meter >= CFG.SPECIAL_COST;
  ctx.fillStyle = ready ? '#f5b942' : '#8a7cc0';
  ctx.fillRect(x, y, (w * meter) / CFG.METER_MAX, h);
  ctx.strokeStyle = ready ? '#ffd25e' : '#6a5c9e'; ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillStyle = ready ? '#ffd25e' : '#b9aed8';
  const label = `METER ${Math.floor(meter)}${ready ? ' — SPECIAL READY' : ''}`;
  if (side === 'left') { ctx.textAlign = 'left'; ctx.fillText(label, x, y + h + 13); }
  else { ctx.textAlign = 'right'; ctx.fillText(label, x + w, y + h + 13); }
}

function drawZoneTag(ctx, x, y, who, zone) {
  const light = zone === 'LIGHT';
  ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillStyle = light ? '#ffd25e' : '#9d8fd0';
  ctx.fillText(`${who} · ${zone}${light ? '  (+12 reach, +4f rec)' : '  (−8 reach, −4f rec)'}`, x, y + 12);
}

function drawRangeGuide(ctx, game) {
  ctx.save();
  ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  for (const f of [game.p1, game.p2]) {
    const zone = zoneOf(f.x, game.lantern.x);
    const cy = f.y - f.def.height * 0.55;
    for (const [key, move] of Object.entries(f.def.moves)) {
      if (key === 'sweep' || key === 'step') continue;
      const reach = move.kind === 'special'
        ? move.reach
        : zone === 'LIGHT' ? move.reach + 12 : move.reach - 8;
      const colors = { quick: '#7fd0ff', heavy: '#ffd25e', special: '#ff5a3c' };
      ctx.strokeStyle = colors[key] ?? '#ffffff';
      ctx.globalAlpha = 0.55; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(f.x, cy, reach, -Math.PI / 2.6, Math.PI / 2.6); ctx.stroke();
      ctx.globalAlpha = 0.9; ctx.fillStyle = colors[key] ?? '#ffffff';
      const lx = f.x + f.facing * reach * 0.86;
      const ly = cy - 66 + (key === 'quick' ? 0 : key === 'heavy' ? 20 : 40);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,10,40,.9)';
      ctx.strokeText(`${move.name} ${reach}px`, lx, ly);
      ctx.fillText(`${move.name} ${reach}px`, lx, ly);
    }
  }
  ctx.restore();
}

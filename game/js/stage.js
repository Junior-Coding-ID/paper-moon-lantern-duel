// Stage: The Folded Theatre — indigo curtains, cream paper floor, hanging lantern,
// amber light ellipse. The lantern drifts left/right every 8 s with a 1 s telegraph.
import { CFG } from './config.js';

export class Lantern {
  constructor() {
    this.side = 'left';           // lantern sits left first
    this.x = CFG.LANTERN_X_LEFT;
    this.fromX = this.x; this.toX = this.x;
    this.moveT = 1;               // 0..1 progress of the 350 ms slide (1 = settled)
    this.timer = 0;               // seconds since last shift
    this.telegraph = false;
    this.sway = 0;
  }
  get targetX() { return this.side === 'left' ? CFG.LANTERN_X_LEFT : CFG.LANTERN_X_RIGHT; }
  secondsToShift() { return Math.max(0, CFG.LANTERN_PERIOD - this.timer); }
  update(dt, game) {
    this.sway += dt;
    if (this.moveT < 1) {
      this.moveT = Math.min(1, this.moveT + (dt * 1000) / CFG.LANTERN_MOVE_MS);
      const e = 1 - Math.pow(1 - this.moveT, 3);
      this.x = this.fromX + (this.toX - this.fromX) * e;
      if (this.moveT >= 1) this.x = this.toX;
      return;
    }
    this.timer += dt;
    const remain = this.secondsToShift();
    const wasTele = this.telegraph;
    this.telegraph = remain <= CFG.LANTERN_TELEGRAPH && remain > 0;
    if (this.telegraph && !wasTele) game.audio.playLanternSound();
    if (remain <= 0) {
      this.side = this.side === 'left' ? 'right' : 'left';
      this.fromX = this.x; this.toX = this.targetX;
      this.moveT = 0; this.timer = 0; this.telegraph = false;
    }
  }
  reset() {
    this.side = 'left'; this.x = CFG.LANTERN_X_LEFT;
    this.fromX = this.x; this.toX = this.x; this.moveT = 1; this.timer = 0; this.telegraph = false;
  }
}

export function drawStage(ctx, game) {
  const { W, H, FLOOR_Y } = CFG;
  const lx = game.lantern.x;
  const swayX = Math.sin(game.lantern.sway * 1.4) * 6;

  // Back wall: deep indigo paper.
  const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  wall.addColorStop(0, '#241a4d'); wall.addColorStop(0.7, '#2e2360'); wall.addColorStop(1, '#3a2c6e');
  ctx.fillStyle = wall; ctx.fillRect(0, 0, W, FLOOR_Y);

  // Paper moon, centre stage high up — clear of the HUD.
  ctx.save();
  ctx.fillStyle = '#f7e9b8';
  ctx.beginPath(); ctx.arc(640, 218, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#241a4d';
  ctx.beginPath(); ctx.arc(658, 208, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(247,233,184,.25)';
  ctx.beginPath(); ctx.arc(640, 218, 58, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Curtains: folded indigo drapes left and right.
  drawCurtain(ctx, 0, 150, '#1b1340', '#332564');
  drawCurtain(ctx, W - 150, 150, '#1b1340', '#332564');
  // Top valance.
  ctx.fillStyle = '#170f36';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 46);
  for (let x = W; x >= 0; x -= 80) { ctx.quadraticCurveTo(x - 40, 78, x - 80, 46); }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c8332b'; ctx.fillRect(0, 44, W, 4);

  // Cream paper floor with fold lines.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, H);
  floor.addColorStop(0, '#efe3c2'); floor.addColorStop(1, '#d9c69a');
  ctx.fillStyle = floor; ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
  ctx.strokeStyle = 'rgba(120,90,40,.28)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) {
    const y = FLOOR_Y + 18 + i * 20;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y - 6); ctx.stroke();
  }
  // Fold creases (diagonal paper folds).
  ctx.strokeStyle = 'rgba(120,90,40,.16)';
  ctx.beginPath(); ctx.moveTo(300, FLOOR_Y); ctx.lineTo(180, H); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(980, FLOOR_Y); ctx.lineTo(1100, H); ctx.stroke();

  // Amber light ellipse on the floor under the lantern.
  const glow = ctx.createRadialGradient(lx, FLOOR_Y + 46, 10, lx, FLOOR_Y + 46, 300);
  glow.addColorStop(0, 'rgba(245,185,66,.55)');
  glow.addColorStop(0.55, 'rgba(245,185,66,.18)');
  glow.addColorStop(1, 'rgba(245,185,66,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.ellipse(lx, FLOOR_Y + 46, 300, 42, 0, 0, Math.PI * 2); ctx.fill();

  // Hanging lantern: cord, paper body, glow, tassel.
  const ly = 150 + Math.sin(game.lantern.sway * 1.4) * 4;
  ctx.strokeStyle = '#0f0b26'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(lx, 52); ctx.lineTo(lx + swayX, ly - 34); ctx.stroke();
  const tele = game.lantern.telegraph;
  const pulse = tele ? 0.65 + 0.35 * Math.sin(game.time * 14) : 1;
  const lg = ctx.createRadialGradient(lx + swayX, ly, 4, lx + swayX, ly, 90);
  lg.addColorStop(0, `rgba(255,205,90,${0.85 * pulse})`);
  lg.addColorStop(1, 'rgba(255,205,90,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(lx + swayX, ly, 90, 0, Math.PI * 2); ctx.fill();
  // Paper lantern body (ribbed).
  ctx.save();
  ctx.translate(lx + swayX, ly);
  ctx.fillStyle = '#ffb63d';
  ctx.beginPath(); ctx.ellipse(0, 0, 34, 42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(150,70,0,.55)'; ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(i) * 13 + 4, 42, 0, -Math.PI / 2.4, Math.PI / 2.4); ctx.stroke();
  }
  ctx.fillStyle = '#c8332b';
  ctx.fillRect(-14, -48, 28, 8); ctx.fillRect(-14, 40, 28, 8);
  ctx.fillStyle = '#d42a24';
  ctx.beginPath(); ctx.moveTo(-4, 48); ctx.lineTo(4, 48); ctx.lineTo(0, 66); ctx.closePath(); ctx.fill();
  ctx.restore();

  // Telegraph ring + countdown label under the lantern.
  if (tele) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,205,90,${0.55 + 0.4 * Math.sin(game.time * 14)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(lx, FLOOR_Y + 46, 120, 22, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd25e';
    ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('LANTERN SHIFT IN ' + game.lantern.secondsToShift().toFixed(1), lx, FLOOR_Y - 118);
    ctx.restore();
  }
}

function drawCurtain(ctx, x, w, dark, light) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, 0, w, 600); ctx.clip();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? dark : light;
    const fx = x + i * (w / 6);
    ctx.beginPath();
    ctx.moveTo(fx, 0);
    ctx.quadraticCurveTo(fx + w / 12, 300, fx + w / 12, 600);
    ctx.lineTo(fx + w / 6, 600);
    ctx.quadraticCurveTo(fx + w / 6, 300, fx + w / 6, 0);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

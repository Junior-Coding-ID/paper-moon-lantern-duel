// Effects: paper sparks, rings, whoosh puffs, floating text, screen shake / hitstop state.
import { CFG } from './config.js';

const SPARK_COLORS = {
  light: ['#ffffff', '#ffe9a8', '#f5b942'],
  heavy: ['#ffffff', '#ffd25e', '#c8332b'],
  special: ['#ffffff', '#ffd25e', '#ff5a3c', '#7a5cff'],
  block: ['#bcd6ff', '#ffffff', '#8fb4ff'],
};

export class FX {
  constructor() { this.particles = []; this.rings = []; this.texts = []; this.whooshes = []; }
  spawnSparks(x, y, kind) {
    const n = CFG.SPARKS[kind] ?? 6;
    const colors = SPARK_COLORS[kind] ?? SPARK_COLORS.light;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * (kind === 'special' ? 7 : 5);
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5,
        life: 14 + Math.random() * 12, max: 26,
        color: colors[i % colors.length], size: 2 + Math.random() * 3,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4, paper: true,
      });
    }
  }
  spawnRing(x, y) { this.rings.push({ x, y, r: 8, life: 18, max: 18 }); }
  whoosh(x, y) { this.whooshes.push({ x, y, life: 10, max: 10 }); }
  floatText(x, y, text, color) { this.texts.push({ x, y, text, color, life: 40, max: 40 }); }
  update() {
    for (const p of this.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.22; p.rot += p.vr; p.life--; }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const r of this.rings) { r.r += 6; r.life--; }
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const w of this.whooshes) { w.life--; }
    this.whooshes = this.whooshes.filter((w) => w.life > 0);
    for (const t of this.texts) { t.y -= 0.8; t.life--; }
    this.texts = this.texts.filter((t) => t.life > 0);
  }
  draw(ctx) {
    for (const w of this.whooshes) {
      ctx.save(); ctx.globalAlpha = w.life / w.max * 0.5;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(w.x, w.y, (w.max - w.life) * 3 + 6, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    for (const p of this.particles) {
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      // torn paper shard: a small rotated rectangle
      ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
      ctx.restore();
    }
    for (const r of this.rings) {
      ctx.save(); ctx.globalAlpha = r.life / r.max;
      ctx.strokeStyle = '#ffd25e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    for (const t of this.texts) {
      ctx.save(); ctx.globalAlpha = Math.min(1, t.life / 20);
      ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,10,40,.85)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }
}

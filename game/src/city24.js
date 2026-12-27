import { W, BUILDINGS_PER_ROW, makeRng } from './config60.js';

// The city IS the health bar: 12 hazy back towers + 12 lit front rooftops = 24.
// A miss smashes exactly one standing building (front row first, nearest the impact).
export function buildCity(seed = 7) {
  const rng = makeRng(seed);
  const rows = [];
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < BUILDINGS_PER_ROW; i++) {
      const bw = W / BUILDINGS_PER_ROW;
      const back = row === 0;
      const bh = back ? 265 + rng() * 135 : 120 + rng() * 80;
      rows.push({
        row, i, x: (i * bw + (back ? 3 : bw / 2)) % W, w: bw - 6, h: bh,
        top: 640 - 34 - bh, standing: true,
        hue: [186, 318, 44, 262][Math.floor(rng() * 4)],
        seed: Math.floor(rng() * 1e9),
        antenna: rng() < 0.45,
      });
    }
  }
  return rows;
}
export const standingCount = (city) => city.filter(b => b.standing).length;

export function smashNearest(city, impactX) {
  const alive = city.filter(b => b.standing);
  if (!alive.length) return null;
  alive.sort((a, b) => (b.row - a.row) ||
    Math.abs(a.x + a.w / 2 - impactX) - Math.abs(b.x + b.w / 2 - impactX));
  alive[0].standing = false;
  return alive[0];
}
export function patchRoofs(city, n) {
  let fixed = 0;
  for (const b of city) if (!b.standing && fixed < n) { b.standing = true; fixed++; }
  return fixed;
}

function windows(ctx, b, t, back) {
  const rng = makeRng(b.seed);
  const cols = 3, rowsN = Math.max(3, Math.floor(b.h / 34));
  for (let c = 0; c < cols; c++) for (let r = 0; r < rowsN; r++) {
    const lit = rng();
    if (lit < 0.38) continue;
    const flicker = 0.75 + 0.25 * Math.sin(t * 2 + b.seed % 17 + r * 1.7 + c);
    ctx.fillStyle = lit > 0.82
      ? `rgba(255,214,90,${(back ? 0.5 : 0.95) * flicker})`
      : `rgba(120,240,255,${(back ? 0.35 : 0.8) * flicker})`;
    ctx.fillRect(b.x + 10 + c * (b.w - 20) / cols, b.top + 16 + r * 30, 9, 13);
  }
}

export function drawCity(ctx, city, t) {
  for (const back of [true, false]) {
    for (const b of city.filter(x => (x.row === 0) === back)) {
      const base = 606;
      if (!b.standing) {
        // Cracked tower, not a stump: it keeps ~72% of its height with a
        // jagged broken top, dark facade, one big glowing crack down the
        // face and embers — the loss reads at thumbnail size, above the
        // shop bar, instead of hiding behind it.
        const rng = makeRng(b.seed);
        const topC = base - (base - b.top) * 0.72;
        ctx.fillStyle = back ? '#1a1033' : '#140a2c';
        ctx.beginPath();
        ctx.moveTo(b.x, base); ctx.lineTo(b.x, topC + 26);
        for (let s = 1; s <= 4; s++) ctx.lineTo(b.x + b.w * s / 4, topC + rng() * 34);
        ctx.lineTo(b.x + b.w, base); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,93,122,.85)'; ctx.lineWidth = 3;
        ctx.shadowColor = '#ff5d7a'; ctx.shadowBlur = 8; ctx.stroke(); ctx.shadowBlur = 0;
        // The crack: a bright jagged fault from broken top to street.
        ctx.strokeStyle = '#ffb02a'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
        ctx.shadowColor = '#ff7a3c'; ctx.shadowBlur = 12;
        ctx.beginPath();
        let cx = b.x + b.w * 0.55; ctx.moveTo(cx, topC + 12);
        for (let s = 1; s <= 5; s++) { cx += (rng() - 0.5) * 26; ctx.lineTo(cx, topC + 12 + (base - topC - 24) * s / 5); }
        ctx.stroke(); ctx.shadowBlur = 0;
        // A few dead windows + embers at the base.
        ctx.fillStyle = 'rgba(90,80,140,.5)';
        for (let e = 0; e < 5; e++) ctx.fillRect(b.x + 10 + ((b.seed >> (e * 3)) % 44), topC + 44 + e * 26, 9, 13);
        ctx.fillStyle = 'rgba(255,110,60,.95)';
        for (let e = 0; e < 4; e++) ctx.fillRect(b.x + 8 + ((b.seed >> e) % 50), base - 8 - (e * 7) % 22, 4, 4);
        continue;
      }
      const g = ctx.createLinearGradient(0, b.top, 0, base);
      if (back) { g.addColorStop(0, '#2b1b5e'); g.addColorStop(1, '#170d3d'); }
      else { g.addColorStop(0, '#3a1a78'); g.addColorStop(1, '#170a3d'); }
      ctx.fillStyle = g;
      ctx.fillRect(b.x, b.top, b.w, base - b.top);
      // Lit left face / shaded right side strip: buildings get volume
      // instead of reading as flat rectangles (cover depth).
      ctx.fillStyle = 'rgba(160,220,255,.10)';
      ctx.fillRect(b.x, b.top, 7, base - b.top);
      ctx.fillStyle = 'rgba(2,0,18,.42)';
      ctx.fillRect(b.x + b.w - 13, b.top, 13, base - b.top);
      // Neon roof edge — the readable silhouette line at thumbnail size.
      ctx.fillStyle = `hsl(${b.hue} 100% ${back ? 62 : 72}%)`;
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = back ? 6 : 14;
      ctx.fillRect(b.x - 1, b.top - 3, b.w + 2, back ? 3 : 5);
      ctx.shadowBlur = 0;
      if (b.antenna) {
        ctx.strokeStyle = 'rgba(180,220,255,.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(b.x + b.w / 2, b.top); ctx.lineTo(b.x + b.w / 2, b.top - 26); ctx.stroke();
        ctx.fillStyle = (Math.sin(t * 3 + b.seed) > 0) ? '#ff4d6d' : '#7a1f33';
        ctx.beginPath(); ctx.arc(b.x + b.w / 2, b.top - 29, 3.5, 0, 7); ctx.fill();
      }
      windows(ctx, b, t, back);
    }
    if (back) { // haze band between rows = depth separation
      const hz = ctx.createLinearGradient(0, 330, 0, 520);
      hz.addColorStop(0, 'rgba(90,60,190,0)'); hz.addColorStop(1, 'rgba(90,60,190,.28)');
      ctx.fillStyle = hz; ctx.fillRect(0, 330, W, 190);
    }
  }
}

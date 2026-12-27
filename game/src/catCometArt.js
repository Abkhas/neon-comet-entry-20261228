// Giant neon cat (the paddle) + flaming comet (the one glowing focal light).
// The forehead contact point is the mechanic: centre = perfect, edge = angled rebound.
export const HEAD_TOP = 428; // forehead line the comet bounces on

export function drawCat(ctx, x, headHalf, t, squash = 0, blink = 0) {
  const hw = headHalf, top = HEAD_TOP + squash * 10;
  const cy = top + 92;
  ctx.save();
  ctx.translate(x, 0);
  // Contact shadow / rooftop pool of light under the cat.
  const pool = ctx.createRadialGradient(0, 612, 10, 0, 612, hw * 1.7);
  pool.addColorStop(0, 'rgba(255,90,200,.34)'); pool.addColorStop(1, 'rgba(255,90,200,0)');
  ctx.fillStyle = pool; ctx.beginPath(); ctx.ellipse(0, 612, hw * 1.7, 26, 0, 0, 7); ctx.fill();
  // Shoulders / body cropped by the footer strip.
  ctx.fillStyle = '#160b38';
  ctx.beginPath(); ctx.ellipse(0, 648, hw * 1.28, 92, 0, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 5; ctx.shadowColor = '#ff4fd8'; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.ellipse(0, 648, hw * 1.28, 92, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  // Ears (big triangles read at 192px).
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * hw * 0.82, top + 34); ctx.lineTo(s * hw * 0.98, top - 74); ctx.lineTo(s * hw * 0.34, top + 2);
    ctx.closePath();
    ctx.fillStyle = '#1d0f4a'; ctx.fill();
    ctx.strokeStyle = '#37f4ff'; ctx.lineWidth = 6; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 20; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * hw * 0.72, top + 18); ctx.lineTo(s * hw * 0.84, top - 40); ctx.lineTo(s * hw * 0.48, top + 2);
    ctx.closePath(); ctx.fillStyle = '#ff4fd8'; ctx.shadowBlur = 12; ctx.fill();
  }
  // Head: lit depth — warm comet light from above, cool rim below.
  const g = ctx.createLinearGradient(0, top - 10, 0, cy + 110);
  g.addColorStop(0, '#4a2a8f'); g.addColorStop(0.35, '#2a1660'); g.addColorStop(1, '#12082e');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, cy, hw, 104 - squash * 8, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#37f4ff'; ctx.lineWidth = 6; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 22; ctx.stroke();
  ctx.shadowBlur = 0;
  // Forehead CENTRE marker: a gold target ring + centre dot + side ticks on
  // the sweet spot, so "centre = PERFECT" reads as a target in a still,
  // not just a stripe. Pulses gently to draw the eye.
  const pulse = 1 + Math.sin(t * 4) * 0.07;
  ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 5; ctx.shadowColor = '#ffe45e'; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.ellipse(0, top + 4, 44 * pulse, 17 * pulse, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = '#ffe45e';
  ctx.beginPath(); ctx.ellipse(0, top + 4, 26, 8, 0, 0, 7); ctx.fill();
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 54, top + 4); ctx.lineTo(s * 72, top + 4); ctx.stroke(); }
  ctx.shadowBlur = 0;
  // Forehead stripes.
  ctx.strokeStyle = 'rgba(55,244,255,.75)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const dx of [-52, 52]) { ctx.beginPath(); ctx.moveTo(dx, top + 16); ctx.lineTo(dx * 1.1, top + 44); ctx.stroke(); }
  // Eyes looking up at the comet (the decision), nose, mouth, whiskers.
  const look = Math.sin(t * 1.3) * 4;
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#aefcff'; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.ellipse(s * hw * 0.42 + look, cy - 8, 17, blink ? 3 : 24, 0, 0, 7); ctx.fill();
    if (!blink) { ctx.fillStyle = '#0a0430'; ctx.beginPath(); ctx.ellipse(s * hw * 0.42 + look, cy - 14, 6, 15, 0, 0, 7); ctx.fill(); }
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ff4fd8';
  ctx.beginPath(); ctx.moveTo(-11, cy + 34); ctx.lineTo(11, cy + 34); ctx.lineTo(0, cy + 47); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffd7f4'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-13, cy + 44, 13, 0.15 * Math.PI, 0.95 * Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.arc(13, cy + 44, 13, 0.05 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.strokeStyle = 'rgba(220,250,255,.85)'; ctx.lineWidth = 3;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(s * 34, cy + 30 + i * 9);
    ctx.quadraticCurveTo(s * hw * 0.8, cy + 18 + i * 14, s * hw * 1.12, cy + 8 + i * 17);
    ctx.stroke();
  }
  // Collar bell.
  ctx.fillStyle = '#ffe45e'; ctx.shadowColor = '#ffe45e'; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.arc(0, cy + 96, 13, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  ctx.restore();
}

export function drawComet(ctx, c, t, danger = false) {
  // Curved dotted trail behind + predicted arc ahead: the verb reads in a still.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,180,80,.95)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.setLineDash([1, 17]);
  ctx.beginPath();
  for (let i = 0; i <= 14; i++) {
    const dt = i * 0.055, px = c.x - c.vx * dt, py = c.y - c.vy * dt + 260 * dt * dt;
    if (py > HEAD_TOP - 6) break; // never draw the trail across the cat's face
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
  // Predicted trajectory ahead: thick cyan dots ending in an arrowhead, so
  // where the comet is GOING (onto the centre marker, or onto a roof) is
  // unmistakable in a still.
  ctx.setLineDash([2, 15]); ctx.strokeStyle = 'rgba(120,240,255,.95)'; ctx.lineWidth = 8;
  ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 8;
  ctx.beginPath();
  let ex = c.x, ey = c.y, pvx = c.vx, pvy = c.vy;
  for (let i = 0; i <= 16; i++) {
    const dt = i * 0.06, px = c.x + c.vx * dt, py = c.y + c.vy * dt + 260 * dt * dt;
    if (py > HEAD_TOP + 30) break;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    ex = px; ey = py; pvx = c.vx; pvy = c.vy + 520 * dt;
  }
  ctx.stroke(); ctx.setLineDash([]); ctx.shadowBlur = 0;
  const aa = Math.atan2(pvy, pvx);
  ctx.fillStyle = '#aefcff'; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(ex + Math.cos(aa) * 20, ey + Math.sin(aa) * 20);
  ctx.lineTo(ex + Math.cos(aa + 2.5) * 15, ey + Math.sin(aa + 2.5) * 15);
  ctx.lineTo(ex + Math.cos(aa - 2.5) * 15, ey + Math.sin(aa - 2.5) * 15);
  ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  // Flame tail opposite velocity.
  const ang = Math.atan2(c.vy, c.vx);
  for (let i = 0; i < 5; i++) {
    const d = 26 + i * 17 + Math.sin(t * 22 + i * 2) * 5;
    const fx = c.x - Math.cos(ang) * d, fy = c.y - Math.sin(ang) * d;
    const r = 30 - i * 5;
    const fg = ctx.createRadialGradient(fx, fy, 2, fx, fy, r);
    fg.addColorStop(0, `rgba(255,${190 - i * 28},60,${0.75 - i * 0.13})`);
    fg.addColorStop(1, 'rgba(255,60,120,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fx, fy, r, 0, 7); ctx.fill();
  }
  // Core: white-hot centre, orange shell, pink rim — the one glowing focal.
  const core = ctx.createRadialGradient(c.x - 8, c.y - 10, 3, c.x, c.y, c.r + 16);
  core.addColorStop(0, '#ffffff'); core.addColorStop(0.35, '#ffe45e');
  core.addColorStop(0.68, '#ff8a2a'); core.addColorStop(1, 'rgba(255,47,150,0)');
  ctx.fillStyle = core; ctx.shadowColor = '#ff8a2a'; ctx.shadowBlur = 42;
  ctx.beginPath(); ctx.arc(c.x, c.y, c.r + 14, 0, 7); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff7d6'; ctx.beginPath(); ctx.arc(c.x - 6, c.y - 8, 11, 0, 7); ctx.fill();
  // Hazard ring in play: a rotating dashed danger circle so each falling
  // comet reads as a threat at thumbnail size, distinct from sparks/moon.
  if (danger) {
    ctx.strokeStyle = 'rgba(255,93,122,.98)'; ctx.lineWidth = 8;
    ctx.shadowColor = '#ff5d7a'; ctx.shadowBlur = 16;
    ctx.setLineDash([22, 13]); ctx.lineDashOffset = -t * 60;
    ctx.beginPath(); ctx.arc(c.x, c.y, c.r + 30, 0, 7); ctx.stroke();
    ctx.setLineDash([]); ctx.shadowBlur = 0;
  }
  ctx.restore();
}

export function drawStarburst(ctx, x, y, t, big = false) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = '#ffe45e'; ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 18; ctx.lineCap = 'round';
  const n = big ? 12 : 9, R = big ? 62 : 46;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + t * 0.7, r1 = 20, r2 = R * (i % 2 ? 0.62 : 1);
    ctx.lineWidth = i % 2 ? 4 : 7;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, big ? 17 : 12, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawSpark(ctx, s, t) {
  const pulse = 1 + Math.sin(t * 5 + s.phase) * 0.18;
  ctx.save(); ctx.translate(s.x, s.y); ctx.scale(pulse, pulse); ctx.rotate(t * 1.6 + s.phase);
  ctx.fillStyle = '#ffe45e'; ctx.shadowColor = '#ffe45e'; ctx.shadowBlur = 16;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, r = i % 2 ? 6 : 15;
    i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}

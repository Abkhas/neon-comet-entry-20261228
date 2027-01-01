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
  alive[0].standing = false; alive[0].patched = false;
  return alive[0];
}
export function patchRoofs(city, n) {
  // Polish13 (gate16 fix 1): a patched building stays MARKED patched
  // (green repair plates in drawCity) so the end card's single
  // "17 OF 24 STANDING" pill (polish15, gate18 fix 2 — no patched
  // number beside the count) is visible in the city itself: the
  // 11/24 late → 17/24 end rise is the two PATCH ROOF buys.
  // Repair crew spreads across the skyline (evenly spaced smashed
  // buildings by x) instead of rebuilding one street — patched plates
  // read on both sides of the end card.
  const down = city.filter(b => !b.standing)
    .sort((a, b) => (a.x + a.w / 2) - (b.x + b.w / 2));
  let fixed = 0;
  for (let i = 0; i < Math.min(n, down.length); i++) {
    const b = down[Math.floor((i + 0.5) * down.length / n)];
    if (b && !b.standing) { b.standing = true; b.patched = true; fixed++; }
  }
  return fixed;
}
export const patchedCount = (city) =>
  city.filter(b => b.standing && b.patched).length;

function windows(ctx, b, t, back, cover = false) {
  // Polish17 (gate20 fix 2): denser, richer lit windows — 4 cols,
  // more lit, warm/cyan/pink mix — so facades read as a lived-in
  // city at 384 instead of plain flat blocks.
  const rng = makeRng(b.seed);
  const cols = 4, rowsN = Math.max(3, Math.floor(b.h / 30));
  for (let c = 0; c < cols; c++) for (let r = 0; r < rowsN; r++) {
    const lit = rng();
    if (lit < (cover ? 0.80 : 0.30)) continue; // polish121 quieter cover windows // polish80: cover windows thinned further (polish118 quiet behind type)
    const flicker = 0.75 + 0.25 * Math.sin(t * 2 + b.seed % 17 + r * 1.7 + c);
    const wx = b.x + 8 + c * (b.w - 16) / cols, wy = b.top + 16 + r * 28;
    if (wy > 592) continue;
    ctx.fillStyle = 'rgba(4,0,22,.65)'; // recessed frame behind the glass
    ctx.fillRect(wx - 1.5, wy - 1.5, 12, 16);
    ctx.fillStyle = lit > 0.93
      ? `rgba(255,140,220,${(cover ? 0.14 : back ? 0.7 : 0.95) * flicker})`
      : lit > 0.76
        ? `rgba(255,224,110,${(cover ? 0.18 : back ? 0.78 : 1) * flicker})`
        : `rgba(150,248,255,${(cover ? 0.19 : back ? 0.6 : 0.95) * flicker})`;
    ctx.fillRect(wx, wy, 9, 13);
    ctx.fillStyle = 'rgba(255,255,255,.4)'; // glass glint, top-left
    ctx.fillRect(wx, wy, 3.5, 3.5);
  }
}

export function drawCity(ctx, city, t, cover = false) {
  // Polish32 (gate40 flat purple-on-purple): on the cover the city
  // is a deep BLUE plane (facades/roofs/props) under the magenta
  // cat — hue + value separation. Play/end palette byte-identical.
  for (const back of [true, false]) {
    for (const b of city.filter(x => (x.row === 0) === back)) {
      const base = 606;
      if (!b.standing && b.collapsing) {
        // Polish12 (gate15 fix 1): a building MID-COLLAPSE — the whole
        // tower still near full height but tipping off its base, roof
        // chunk shearing away, debris + dust bursting out. This is the
        // late shot's verb-made-visible (a miss landing right now),
        // distinct from the settled cracked stumps around it. Real
        // misses set collapsing on the smashed building (game60.js);
        // it settles into the cracked stump below as collapseT → 1.
        const rng = makeRng(b.seed), p = Math.min(1, b.collapsing);
        const tilt = 0.16 * p, cxB = b.x + b.w / 2;
        ctx.save();
        ctx.translate(cxB, base); ctx.rotate(tilt); ctx.translate(-cxB, -base);
        const g = ctx.createLinearGradient(b.x, b.top, b.x + b.w, base);
        g.addColorStop(0, '#7a3fd0'); g.addColorStop(0.55, '#4a248f'); g.addColorStop(1, '#261447');
        ctx.fillStyle = g; ctx.fillRect(b.x, b.top + 14, b.w, base - b.top - 14);
        ctx.strokeStyle = '#ff5d7a'; ctx.lineWidth = 4;
        ctx.shadowColor = '#ff5d7a'; ctx.shadowBlur = 14;
        ctx.strokeRect(b.x, b.top + 14, b.w, base - b.top - 14); ctx.shadowBlur = 0;
        // Shearing roof chunk, offset further than the body.
        ctx.fillStyle = '#5a2ea6';
        ctx.beginPath();
        ctx.moveTo(b.x - 4 + p * 26, b.top + 16); ctx.lineTo(b.x + 10 + p * 34, b.top - 18);
        ctx.lineTo(b.x + b.w + 6 + p * 30, b.top - 8); ctx.lineTo(b.x + b.w + p * 22, b.top + 18);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#ffb02a'; ctx.lineWidth = 4; ctx.stroke();
        // One huge glowing fault zig-zagging the full face.
        ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 6; ctx.lineJoin = 'round';
        ctx.shadowColor = '#ff7a3c'; ctx.shadowBlur = 16;
        ctx.beginPath();
        let fx = b.x + b.w * 0.3; ctx.moveTo(fx, b.top + 20);
        for (let s = 1; s <= 6; s++) { fx += (s % 2 ? 22 : -18); ctx.lineTo(fx, b.top + 20 + (base - b.top - 30) * s / 6); }
        ctx.stroke(); ctx.shadowBlur = 0;
        // Lit windows still on in the falling tower.
        ctx.fillStyle = 'rgba(255,224,110,.95)';
        for (let e = 0; e < 8; e++)
          ctx.fillRect(b.x + 10 + (e % 3) * 24, b.top + 44 + Math.floor(e / 3) * 42, 11, 15);
        ctx.restore();
        // Debris chunks + dust burst outside the tilt, frozen mid-air.
        for (let e = 0; e < 9; e++) {
          const dx = b.x - 26 + rng() * (b.w + 72), dy = b.top + 10 + rng() * 190;
          ctx.save(); ctx.translate(dx, dy); ctx.rotate(rng() * 3);
          ctx.fillStyle = e % 3 ? '#8a5ae0' : '#ffb02a';
          ctx.shadowColor = '#ff7a3c'; ctx.shadowBlur = 8;
          const s = 9 + rng() * 15; ctx.fillRect(-s / 2, -s / 2, s, s * 0.7);
          ctx.restore();
        }
        for (let e = 0; e < 5; e++) {
          ctx.fillStyle = `rgba(210,190,240,${0.34 - e * 0.05})`;
          ctx.beginPath();
          ctx.ellipse(cxB - 40 + e * 24, base - 16 - (e % 2) * 26, 44, 20, 0, 0, 7); ctx.fill();
        }
        const ember = ctx.createRadialGradient(cxB, base, 4, cxB, base, 90);
        ember.addColorStop(0, 'rgba(255,110,60,.55)'); ember.addColorStop(1, 'rgba(255,110,60,0)');
        ctx.fillStyle = ember; ctx.fillRect(cxB - 90, base - 40, 180, 46);
        continue;
      }
      if (!b.standing) {
        // Cracked tower, not a stump: it keeps ~72% of its height with a
        // jagged broken top, dark facade, one big glowing crack down the
        // face and embers — the loss reads at thumbnail size, above the
        // shop bar, instead of hiding behind it.
        const rng = makeRng(b.seed);
        const topC = base - (base - b.top) * 0.72;
        ctx.fillStyle = back ? '#2e1c52' : '#261447';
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
        // Smoke drifting off the broken top + ember glow pooled at the
        // base: a smashed tower keeps burning, it does not just darken.
        for (let p = 0; p < 3; p++) {
          const px = b.x + b.w * (0.35 + p * 0.18) + Math.sin(t * 0.9 + b.seed % 7 + p) * 7;
          const py = topC - 14 - p * 22 - ((t * 9 + b.seed % 13) % 16);
          ctx.fillStyle = `rgba(150,140,190,${0.20 - p * 0.05})`;
          ctx.beginPath(); ctx.ellipse(px, py, 20 + p * 8, 11 + p * 4, 0, 0, 7); ctx.fill();
        }
        const ember = ctx.createRadialGradient(b.x + b.w / 2, base, 4, b.x + b.w / 2, base, 56);
        ember.addColorStop(0, 'rgba(255,110,60,.4)'); ember.addColorStop(1, 'rgba(255,110,60,0)');
        ctx.fillStyle = ember; ctx.fillRect(b.x - 24, base - 26, b.w + 48, 32);
        continue;
      }
      // Painted volume: diagonal facade gradient (lit top-left, sinking
      // to street shadow), a lighter roof slab seen from above, a dark
      // right side face, cornice shadow under the roofline, and a soft
      // contact shadow + neon reflection pooled at the base.
      const g = ctx.createLinearGradient(b.x, b.top, b.x + b.w, base);
      // Polish11 (gate14 fix 1): facades lifted ~one stop so the small
      // row reads as a lit city, not dark blocks, at thumbnail size.
      if (cover && back) { g.addColorStop(0, '#1a3a7c'); g.addColorStop(0.55, '#122a66'); g.addColorStop(1, '#0a1c46'); } // polish122 lighter cover city // polish80 dark navy
      else if (cover) { g.addColorStop(0, '#24509c'); g.addColorStop(0.55, '#183a7c'); g.addColorStop(1, '#0f285c'); }
      else if (back) { g.addColorStop(0, '#4c338e'); g.addColorStop(0.55, '#35206e'); g.addColorStop(1, '#1d1247'); }
      else { g.addColorStop(0, '#6834bc'); g.addColorStop(0.55, '#44208c'); g.addColorStop(1, '#23104f'); }
      ctx.fillStyle = g;
      ctx.fillRect(b.x, b.top, b.w, base - b.top);
      const side = ctx.createLinearGradient(b.x + b.w - 16, 0, b.x + b.w, 0);
      side.addColorStop(0, 'rgba(2,0,18,.18)'); side.addColorStop(1, 'rgba(2,0,18,.66)');
      ctx.fillStyle = side;
      ctx.fillRect(b.x + b.w - 16, b.top, 16, base - b.top);
      ctx.fillStyle = 'rgba(190,235,255,.16)'; // lit left edge
      ctx.fillRect(b.x, b.top, 5, base - b.top);
      // Polish17 facade richness: per-building hue wash, panel
      // seams and floor lines so no facade is one flat fill.
      ctx.fillStyle = cover ? `hsla(205 90% 60% / ${back ? 0.03 : 0.05})` : `hsla(${b.hue} 90% 60% / ${back ? 0.07 : 0.11})`;
      ctx.fillRect(b.x, b.top, b.w, Math.min(150, base - b.top));
      ctx.strokeStyle = 'rgba(6,0,28,.4)'; ctx.lineWidth = 2;
      for (const fx of [1 / 3, 2 / 3]) {
        ctx.beginPath(); ctx.moveTo(b.x + b.w * fx, b.top + 8);
        ctx.lineTo(b.x + b.w * fx, base); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(190,220,255,.10)';
      for (let fy = b.top + 44; fy < base - 10; fy += 42) {
        ctx.beginPath(); ctx.moveTo(b.x + 3, fy); ctx.lineTo(b.x + b.w - 3, fy); ctx.stroke();
      }
      // Rooftop props by seed: AC box / vent pipe / water tank —
      // skyline silhouette detail above the roofline.
      if (b.seed % 4 === 0) {
        ctx.fillStyle = back ? '#3a2470' : '#4a2a8c';
        ctx.fillRect(b.x + b.w * 0.18, b.top - 22, 26, 15);
        ctx.fillStyle = 'rgba(190,235,255,.35)'; ctx.fillRect(b.x + b.w * 0.18, b.top - 22, 26, 3);
      } else if (b.seed % 4 === 1) {
        ctx.fillStyle = back ? '#3a2470' : '#4a2a8c';
        ctx.fillRect(b.x + b.w * 0.62, b.top - 26, 9, 19);
        ctx.beginPath(); ctx.ellipse(b.x + b.w * 0.62 + 4.5, b.top - 26, 8, 4, 0, 0, 7); ctx.fill();
      } else if (b.seed % 4 === 2 && !back) {
        ctx.fillStyle = '#33196e';
        ctx.beginPath(); ctx.ellipse(b.x + b.w * 0.5, b.top - 20, 15, 12, 0, 0, 7); ctx.fill();
        ctx.fillRect(b.x + b.w * 0.5 - 12, b.top - 12, 4, 8);
        ctx.fillRect(b.x + b.w * 0.5 + 8, b.top - 12, 4, 8);
      }
      ctx.fillStyle = 'rgba(2,0,18,.38)'; // cornice shadow
      ctx.fillRect(b.x, b.top + 5, b.w, 9);
      // Roof slab: top face catching sky light, offset toward viewer.
      ctx.fillStyle = cover ? 'rgba(90,180,255,.18)' : back ? 'rgba(120,95,220,.5)' : 'rgba(165,125,255,.62)';
      ctx.beginPath();
      ctx.moveTo(b.x - 2, b.top); ctx.lineTo(b.x + 7, b.top - 9);
      ctx.lineTo(b.x + b.w + 2, b.top - 9); ctx.lineTo(b.x + b.w + 2, b.top);
      ctx.closePath(); ctx.fill();
      // Base contact shadow + faint neon reflection on the street.
      ctx.fillStyle = 'rgba(2,0,16,.55)';
      ctx.fillRect(b.x - 3, base - 4, b.w + 6, 8);
      ctx.fillStyle = `hsla(${b.hue} 100% 65% / ${cover ? 0.05 : back ? 0.10 : 0.20})`;
      ctx.fillRect(b.x + 4, base + 4, b.w - 8, 10);
      // Neon roof edge — the readable silhouette line at thumbnail size.
      ctx.fillStyle = cover ? `hsla(${b.hue} 85% 58% / .42)` : `hsl(${b.hue} 100% ${back ? 62 : 72}%)`; // polish80 cover scatter dimmed
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = cover ? 4 : back ? 6 : 14;
      ctx.fillRect(b.x - 1, b.top - 3, b.w + 2, back ? 3 : 5);
      ctx.shadowBlur = 0;
      // Painted neon sign strip down some front facades (no text — a
      // lit blade sign with segment ticks) + warm awning glow at street
      // level: the front row reads as a lived-in arcade street.
      if ((!back && b.seed % 2 === 0) || (back && b.seed % 5 === 0)) { // polish17: more blade signs
        const sx = b.x + b.w - 13;
        ctx.fillStyle = `hsla(${b.hue} 100% 68% / ${cover ? 0.36 : 0.9})`;
        ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = cover ? 5 : 14;
        ctx.fillRect(sx, b.top + 16, 7, Math.min(96, base - b.top - 40));
        ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(4,0,22,.8)';
        for (let sg = 0; sg < 5; sg++) ctx.fillRect(sx, b.top + 30 + sg * 18, 7, 3);
      }
      if (!back) {
        const awn = ctx.createLinearGradient(0, base - 34, 0, base);
        awn.addColorStop(0, `hsla(${b.hue} 100% 65% / 0)`);
        awn.addColorStop(1, `hsla(${b.hue} 100% 65% / ${cover ? 0.08 : 0.22})`);
        ctx.fillStyle = awn; ctx.fillRect(b.x + 3, base - 34, b.w - 6, 34);
      }
      if (b.antenna) {
        ctx.strokeStyle = 'rgba(180,220,255,.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(b.x + b.w / 2, b.top); ctx.lineTo(b.x + b.w / 2, b.top - 26); ctx.stroke();
        ctx.fillStyle = (Math.sin(t * 3 + b.seed) > 0) ? '#ff4d6d' : '#7a1f33';
        ctx.beginPath(); ctx.arc(b.x + b.w / 2, b.top - 29, 3.5, 0, 7); ctx.fill();
      }
      windows(ctx, b, t, back, cover);
      if (b.patched) {
        // Repair plates (polish13): mint-green steel plates bolted over
        // the old crack + a green roof line, so a patched building is
        // identifiable at thumbnail size and the end count reconciles
        // visually with the late shot's 11/24 (polish15: plates carry
        // the patch story; the count pill stays one plain number).
        ctx.fillStyle = '#5dff9d'; ctx.shadowColor = '#5dff9d'; ctx.shadowBlur = 12;
        ctx.fillRect(b.x - 1, b.top - 6, b.w + 2, 6);
        ctx.shadowBlur = 0;
        for (const [px, py] of [[0.14, 0.30], [0.52, 0.52], [0.20, 0.74]]) {
          const rx = b.x + b.w * px, ry2 = b.top + (base - b.top) * py;
          ctx.fillStyle = 'rgba(18,120,70,.92)';
          ctx.strokeStyle = '#5dff9d'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.roundRect(rx, ry2, 30, 22, 4); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#baffd6';
          for (const [dx, dy] of [[5, 5], [25, 5], [5, 17], [25, 17]]) {
            ctx.beginPath(); ctx.arc(rx + dx, ry2 + dy, 2.4, 0, 7); ctx.fill();
          }
        }
        // Diagonal brace across the facade — scaffolding shorthand.
        ctx.strokeStyle = 'rgba(93,255,157,.75)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x + 6, base - 14);
        ctx.lineTo(b.x + b.w - 6, b.top + (base - b.top) * 0.34);
        ctx.stroke();
      }
    }
    if (back) { // haze band between rows = depth separation
      const hz = ctx.createLinearGradient(0, 330, 0, 520);
      hz.addColorStop(0, 'rgba(90,60,190,0)'); hz.addColorStop(1, 'rgba(90,60,190,.28)');
      ctx.fillStyle = hz; ctx.fillRect(0, 330, W, 190);
    }
  }
}

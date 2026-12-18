// Canvas renderer for Nine Lanterns: the harbour table, both hands, the
// board, hero panels, title / win / loss screens and floating effects.
// Everything is drawn with paths and gradients — no image files.

import { SUITS, KEEPERS, hasKeyword } from './cards.js';

export const W = 1280;
export const H = 720;
const CENTER_X = 640;

export function boardSlotRect(side, i) {
  const w = 110, h = 154, gap = 20;
  const x = CENTER_X - (4 * w + 3 * gap) / 2 + i * (w + gap);
  return { x, y: side === 'foe' ? 86 : 282, w, h };
}
export function handCardRect(i, n, raised = false) {
  const w = 140, h = 198;
  const spacing = n <= 1 ? 0 : Math.min(118, 760 / n);
  const x = CENTER_X - ((n - 1) * spacing) / 2 - w / 2 + i * spacing;
  const arc = Math.abs(i - (n - 1) / 2) * 7;
  return { x, y: 494 + arc - (raised ? 34 : 0), w, h, rot: (i - (n - 1) / 2) * 0.05 };
}
export function heroRect(side) {
  return side === 'foe' ? { x: 1098, y: 14, w: 168, h: 196 } : { x: 1098, y: 496, w: 168, h: 196 };
}
export const END_TURN_RECT = { x: 1098, y: 300, w: 168, h: 74 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, str, x, y, size, color, align = 'center', weight = '700', font = 'Georgia, serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function wrap(ctx, str, x, y, maxWidth, lineHeight, size, color) {
  ctx.font = `600 ${size}px Georgia, serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, yy); yy += lineHeight; line = word;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

// Suit glyphs: wave, flame, leaf, spark — shape carries the suit, not text.
export function drawGlyph(ctx, glyph, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (glyph === 'wave') {
    ctx.lineWidth = s * 0.22;
    ctx.lineCap = 'round';
    for (const dy of [-0.32, 0.05, 0.42]) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.75, dy * s);
      ctx.bezierCurveTo(-s * 0.35, dy * s - s * 0.42, s * 0.1, dy * s + s * 0.42, s * 0.75, dy * s - s * 0.1);
      ctx.stroke();
    }
  } else if (glyph === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.bezierCurveTo(s * 0.55, -s * 0.25, s * 0.72, s * 0.15, s * 0.45, s * 0.55);
    ctx.bezierCurveTo(s * 0.2, s * 0.9, -s * 0.2, s * 0.9, -s * 0.45, s * 0.55);
    ctx.bezierCurveTo(-s * 0.72, s * 0.1, -s * 0.3, -s * 0.3, 0, -s * 0.85);
    ctx.fill();
  } else if (glyph === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.bezierCurveTo(s * 0.8, -s * 0.4, s * 0.75, s * 0.55, 0, s * 0.85);
    ctx.bezierCurveTo(-s * 0.75, s * 0.55, -s * 0.8, -s * 0.4, 0, -s * 0.85);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.28)';
    ctx.lineWidth = s * 0.12;
    ctx.beginPath(); ctx.moveTo(0, -s * 0.7); ctx.lineTo(0, s * 0.75); ctx.stroke();
  } else {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const rad = i % 2 === 0 ? s * 0.9 : s * 0.34;
      const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawLantern(ctx, x, y, s, lit, hue = '#ffca6a') {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 2.6);
    glow.addColorStop(0, 'rgba(255,196,96,.55)');
    glow.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-s * 2.6, -s * 2.6, s * 5.2, s * 5.2);
  }
  ctx.strokeStyle = '#2a1f14';
  ctx.lineWidth = Math.max(1.4, s * 0.1);
  ctx.beginPath(); ctx.moveTo(0, -s * 1.5); ctx.lineTo(0, -s * 0.95); ctx.stroke();
  const body = ctx.createLinearGradient(0, -s, 0, s);
  body.addColorStop(0, lit ? '#ffe3a1' : '#4a4a58');
  body.addColorStop(0.5, lit ? hue : '#33333f');
  body.addColorStop(1, lit ? '#e08a2e' : '#22222c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.72, s * 0.95, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(42,31,20,.75)';
  ctx.lineWidth = Math.max(1, s * 0.07);
  for (const f of [-0.45, 0, 0.45]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(1.5, s * 0.72 * Math.abs(f) + s * 0.08), s * 0.95, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#2a1f14';
  ctx.fillRect(-s * 0.4, -s * 1.08, s * 0.8, s * 0.2);
  ctx.fillRect(-s * 0.4, s * 0.88, s * 0.8, s * 0.2);
  ctx.restore();
}

// Procedural card art: a suit-coloured night window, its pattern, a lantern
// and a simple creature silhouette that varies with the card's art tag.
function drawCardArt(ctx, card, x, y, w, h) {
  const suit = SUITS[card.def.suit];
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, suit.deep);
  grad.addColorStop(1, '#10142e');
  ctx.save();
  rr(ctx, x, y, w, h, 7);
  ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 7; i++) {
    const px = x + ((i * 37 + card.def.name.length * 13) % Math.max(10, w - 14)) + 7;
    const py = y + ((i * 29 + card.def.cost * 17) % Math.max(10, h - 16)) + 8;
    drawGlyph(ctx, suit.glyph, px, py, 6, suit.pale);
  }
  ctx.globalAlpha = 1;
  // horizon + water line
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.78);
  ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.66, x + w, y + h * 0.8);
  ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill();
  // creature silhouette: body, head, ears/horns by art tag
  const cx = x + w / 2, cy = y + h * 0.58, s = Math.min(w, h) * 0.3;
  ctx.fillStyle = '#0b0e22';
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.45, s * 0.95, s * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy - s * 0.35, s * 0.62, 0, Math.PI * 2); ctx.fill();
  const art = card.def.art || '';
  ctx.beginPath();
  if (['fox', 'imp', 'moth', 'gull'].includes(art)) {
    ctx.moveTo(cx - s * 0.55, cy - s * 0.75); ctx.lineTo(cx - s * 0.85, cy - s * 1.35); ctx.lineTo(cx - s * 0.1, cy - s * 0.9);
    ctx.moveTo(cx + s * 0.55, cy - s * 0.75); ctx.lineTo(cx + s * 0.85, cy - s * 1.35); ctx.lineTo(cx + s * 0.1, cy - s * 0.9);
  } else if (['stag', 'elder', 'phoenix', 'oracle'].includes(art)) {
    ctx.moveTo(cx - s * 0.3, cy - s * 0.85); ctx.quadraticCurveTo(cx - s * 1.0, cy - s * 1.3, cx - s * 1.05, cy - s * 0.55);
    ctx.moveTo(cx + s * 0.3, cy - s * 0.85); ctx.quadraticCurveTo(cx + s * 1.0, cy - s * 1.3, cx + s * 1.05, cy - s * 0.55);
  } else if (['crab', 'serpent', 'whale'].includes(art)) {
    ctx.arc(cx - s * 0.95, cy + s * 0.1, s * 0.34, 0, Math.PI * 2);
    ctx.moveTo(cx + s * 1.29, cy + s * 0.1);
    ctx.arc(cx + s * 0.95, cy + s * 0.1, s * 0.34, 0, Math.PI * 2);
  }
  ctx.fill();
  // glowing eyes + held lantern
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(cx - s * 0.22, cy - s * 0.38, s * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + s * 0.22, cy - s * 0.38, s * 0.09, 0, Math.PI * 2); ctx.fill();
  drawLantern(ctx, cx + s * 1.05, cy + s * 0.25, s * 0.42, true, suit.color);
  ctx.restore();
}

export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUITS[card.def.suit];
  ctx.save();
  if (opts.rot) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.rot); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = opts.selected ? 22 : 10;
  ctx.shadowOffsetY = 5;
  const face = ctx.createLinearGradient(x, y, x, y + h);
  face.addColorStop(0, '#fdf6e3');
  face.addColorStop(1, '#ecd9ae');
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = face;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.selected ? 4 : 2.4;
  ctx.strokeStyle = opts.selected ? '#ffd34d' : suit.deep;
  ctx.stroke();
  // suit band
  ctx.save();
  rr(ctx, x, y, w, h, 11); ctx.clip();
  ctx.fillStyle = suit.color;
  ctx.fillRect(x, y, w, h * 0.16);
  ctx.restore();
  const nameSize = Math.max(11, w * 0.105);
  text(ctx, card.def.name, x + w / 2 + w * 0.06, y + h * 0.082, nameSize, '#ffffff', 'center', '800');
  // cost gem
  ctx.beginPath(); ctx.arc(x + w * 0.13, y + h * 0.082, w * 0.105, 0, Math.PI * 2);
  ctx.fillStyle = '#274b9f'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#bcd6ff'; ctx.stroke();
  text(ctx, String(card.def.cost), x + w * 0.13, y + h * 0.085, w * 0.13, '#fff', 'center', '900', 'Arial, sans-serif');
  drawCardArt(ctx, card, x + w * 0.07, y + h * 0.19, w * 0.86, h * 0.42);
  drawGlyph(ctx, suit.glyph, x + w * 0.88, y + h * 0.26, w * 0.09, suit.pale);
  // rules text
  const kw = (card.def.keywords || []).map((k) => k.startsWith('spark') ? `Spark ${k.slice(5)}` : k[0].toUpperCase() + k.slice(1)).join(' · ');
  if (kw) text(ctx, kw, x + w / 2, y + h * 0.665, Math.max(10, w * 0.09), suit.deep, 'center', '800', 'Arial, sans-serif');
  wrap(ctx, card.def.text, x + w / 2, y + h * (kw ? 0.735 : 0.71), w * 0.86, h * 0.075, Math.max(9.5, w * 0.082), '#3d2f18');
  if (card.def.kind === 'creature') {
    // attack (amber sword disc) and health (red heart disc)
    for (const [fx, value, color, hurt] of [[0.14, card.atk, '#d98a1f', false],
                                             [0.86, card.hp, '#c93b3b', card.hp < card.maxHp]]) {
      ctx.beginPath(); ctx.arc(x + w * fx, y + h * 0.925, w * 0.125, 0, Math.PI * 2);
      ctx.fillStyle = color; ctx.fill();
      ctx.lineWidth = 2.2; ctx.strokeStyle = '#fff3d6'; ctx.stroke();
      text(ctx, String(value), x + w * fx, y + h * 0.93, w * 0.15, hurt ? '#ffe08a' : '#ffffff', 'center', '900', 'Arial, sans-serif');
    }
    text(ctx, 'ATK', x + w * 0.14, y + h * 0.845, Math.max(8, w * 0.062), '#8a6a2a', 'center', '800', 'Arial, sans-serif');
    text(ctx, 'HP', x + w * 0.86, y + h * 0.845, Math.max(8, w * 0.062), '#8a4a4a', 'center', '800', 'Arial, sans-serif');
  } else {
    text(ctx, 'SPELL', x + w / 2, y + h * 0.925, Math.max(10, w * 0.095), suit.deep, 'center', '900', 'Arial, sans-serif');
  }
  if (opts.dim) { rr(ctx, x, y, w, h, 11); ctx.fillStyle = 'rgba(10,12,30,.48)'; ctx.fill(); }
  if (opts.readyGlow) {
    rr(ctx, x - 3, y - 3, w + 6, h + 6, 13);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,211,77,.95)'; ctx.stroke();
  }
  if (opts.targetGlow) {
    rr(ctx, x - 4, y - 4, w + 8, h + 8, 14);
    ctx.lineWidth = 4; ctx.strokeStyle = '#ff5d5d'; ctx.stroke();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h, rot = 0) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot); ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#232a5e'); grad.addColorStop(1, '#12173c');
  rr(ctx, 0, 0, w, h, 9);
  ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2.2; ctx.strokeStyle = '#c9a44a'; ctx.stroke();
  rr(ctx, 6, 6, w - 12, h - 12, 7);
  ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(201,164,74,.6)'; ctx.stroke();
  drawLantern(ctx, w / 2, h / 2, Math.min(w, h) * 0.26, true);
  ctx.restore();
}

function drawHarbour(ctx, time, dim = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a0e2c');
  sky.addColorStop(0.55, '#16204e');
  sky.addColorStop(1, '#0d2b3d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // stars
  ctx.fillStyle = 'rgba(255,246,214,.8)';
  for (let i = 0; i < 90; i++) {
    const sx = (i * 173) % W, sy = (i * 97) % 330;
    ctx.globalAlpha = 0.25 + ((i * 31) % 10) / 14;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // moon
  const moon = ctx.createRadialGradient(1140, 86, 8, 1140, 86, 90);
  moon.addColorStop(0, 'rgba(255,240,200,.9)');
  moon.addColorStop(0.35, 'rgba(255,240,200,.25)');
  moon.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(1030, -20, 230, 220);
  ctx.beginPath(); ctx.arc(1140, 86, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#f7ead0'; ctx.fill();
  ctx.beginPath(); ctx.arc(1126, 76, 30, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(22,32,78,.55)'; ctx.fill();
  // distant roofs and masts
  ctx.fillStyle = '#0b1230';
  for (let i = 0; i < 9; i++) {
    const bx = i * 152 - 30, bh = 60 + ((i * 53) % 70);
    ctx.fillRect(bx, 470 - bh, 130, bh + 250);
    ctx.beginPath();
    ctx.moveTo(bx - 6, 470 - bh); ctx.lineTo(bx + 65, 470 - bh - 34); ctx.lineTo(bx + 136, 470 - bh);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,196,96,.85)';
  for (let i = 0; i < 46; i++) {
    const wx = (i * 211) % W, wy = 400 + ((i * 67) % 210);
    ctx.globalAlpha = 0.35 + ((i * 17) % 10) / 16;
    ctx.fillRect(wx, wy, 7, 10);
  }
  ctx.globalAlpha = 1;
  // water shimmer at the foot
  ctx.strokeStyle = 'rgba(120,190,235,.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const wy = 648 + (i % 5) * 14;
    const wx = ((i * 263 + Math.floor(time * 24)) % (W + 160)) - 80;
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 54, wy); ctx.stroke();
  }
  if (dim) { ctx.fillStyle = `rgba(4,6,20,${dim})`; ctx.fillRect(0, 0, W, H); }
}

function drawLanternString(ctx, y, litCount, time) {
  ctx.strokeStyle = 'rgba(20,16,10,.85)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(60, y - 46);
  ctx.quadraticCurveTo(W / 2, y + 34, W - 60, y - 46);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const x = 60 + (W - 120) * t;
    const yy = (1 - t) * (1 - t) * (y - 46) + 2 * (1 - t) * t * (y + 34) + t * t * (y - 46);
    const sway = Math.sin(time * 1.3 + i * 1.7) * 3;
    drawLantern(ctx, x + sway, yy + 30, 21, i < litCount);
  }
}

function drawPortrait(ctx, face, suitKey, x, y, s) {
  const suit = SUITS[suitKey];
  ctx.save();
  ctx.translate(x, y);
  const bg = ctx.createRadialGradient(0, -s * 0.1, 4, 0, 0, s * 1.25);
  bg.addColorStop(0, suit.color);
  bg.addColorStop(1, '#10142e');
  ctx.beginPath(); ctx.arc(0, 0, s, 0, Math.PI * 2);
  ctx.fillStyle = bg; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#c9a44a'; ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, s - 2, 0, Math.PI * 2); ctx.clip();
  // cloak + hood
  ctx.fillStyle = '#141a3d';
  ctx.beginPath();
  ctx.moveTo(-s * 0.95, s);
  ctx.quadraticCurveTo(-s * 0.8, -s * 0.15, 0, -s * 0.28);
  ctx.quadraticCurveTo(s * 0.8, -s * 0.15, s * 0.95, s);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -s * 0.34, s * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = suit.deep; ctx.fill();
  ctx.beginPath(); ctx.arc(0, -s * 0.3, s * 0.4, 0, Math.PI * 2);
  ctx.fillStyle = '#0b0e22'; ctx.fill();
  if (face === 'cass' || face === 'ninth') { // horned hood
    ctx.fillStyle = suit.deep;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * s * 0.34, -s * 0.72);
      ctx.quadraticCurveTo(dir * s * 0.85, -s * 1.0, dir * s * 0.8, -s * 0.42);
      ctx.quadraticCurveTo(dir * s * 0.55, -s * 0.62, dir * s * 0.34, -s * 0.72);
      ctx.fill();
    }
  }
  if (face === 'ninth') drawGlyph(ctx, 'spark', 0, -s * 0.86, s * 0.22, '#ffd34d');
  if (face === 'mira') { // wave crest
    drawGlyph(ctx, 'wave', 0, -s * 0.82, s * 0.3, suit.pale);
  }
  // eyes
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(-s * 0.15, -s * 0.32, s * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.15, -s * 0.32, s * 0.055, 0, Math.PI * 2); ctx.fill();
  drawLantern(ctx, s * 0.52, s * 0.42, s * 0.3, true, suit.color);
  ctx.restore();
  ctx.restore();
}

function button(ctx, view, id, x, y, w, h, label, opts = {}) {
  const hover = view.hover && view.hover.x >= x && view.hover.x <= x + w &&
                view.hover.y >= y && view.hover.y <= y + h;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.disabled) { grad.addColorStop(0, '#3a3f55'); grad.addColorStop(1, '#262a3d'); }
  else if (opts.primary) { grad.addColorStop(0, hover ? '#ffc65e' : '#f2a93c'); grad.addColorStop(1, '#c97a1e'); }
  else { grad.addColorStop(0, hover ? '#33406e' : '#27335c'); grad.addColorStop(1, '#18224a'); }
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = opts.disabled ? '#565d7d' : '#e8c877';
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 21,
       opts.disabled ? '#9aa2c0' : (opts.primary ? '#2a1a05' : '#f4e8c8'), 'center', '800');
  ctx.restore();
  if (!opts.disabled) view.buttons.push({ id, x, y, w, h });
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = `rgba(13,17,42,${alpha})`;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(201,164,74,.55)';
  ctx.stroke();
}

function drawHeroPanel(ctx, view, side) {
  const duel = view.duel;
  const h = duel[side];
  const r = heroRect(side);
  const targetable = view.targets.some((t) => t.kind === 'hero' && t.side === side);
  panel(ctx, r.x, r.y, r.w, r.h, 0.88);
  if (targetable) {
    rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 16);
    ctx.lineWidth = 4; ctx.strokeStyle = '#ff5d5d'; ctx.stroke();
  }
  if (duel.active === side && !duel.winner) {
    rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 15);
    ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(255,211,77,.8)'; ctx.stroke();
  }
  drawPortrait(ctx, h.face, h.suit, r.x + r.w / 2, r.y + 58, 44);
  wrap(ctx, h.name, r.x + r.w / 2, r.y + 118, r.w - 14, 17, 15.5, '#f4e8c8');
  text(ctx, h.title, r.x + r.w / 2, r.y + 140, 12.5, '#aeb8dd', 'center', '600', 'Arial, sans-serif');
  // life: big heart + number
  ctx.save();
  ctx.translate(r.x + 42, r.y + 168);
  ctx.fillStyle = '#d63b4a';
  ctx.beginPath();
  ctx.moveTo(0, 13);
  ctx.bezierCurveTo(-20, -4, -12, -20, 0, -9);
  ctx.bezierCurveTo(12, -20, 20, -4, 0, 13);
  ctx.fill();
  ctx.restore();
  text(ctx, `${Math.max(0, h.hp)}`, r.x + 78, r.y + 168, 30, h.hp <= 7 ? '#ff8a8a' : '#ffffff', 'center', '900', 'Arial, sans-serif');
  text(ctx, `/ ${h.maxHp} LIFE`, r.x + 122, r.y + 170, 12, '#aeb8dd', 'center', '700', 'Arial, sans-serif');
  // mana gems
  for (let i = 0; i < 8; i++) {
    const gx = r.x + 22 + i * 16, gy = r.y + r.h - 12;
    ctx.save();
    ctx.translate(gx, gy); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i < h.mana ? '#4da3ff' : (i < h.manaMax ? '#24355e' : 'rgba(60,70,110,.35)');
    ctx.fillRect(-5, -5, 10, 10);
    ctx.strokeStyle = 'rgba(188,214,255,.7)'; ctx.lineWidth = 1; ctx.strokeRect(-5, -5, 10, 10);
    ctx.restore();
  }
}

function drawDeckPile(ctx, x, y, count, label) {
  for (let i = 2; i >= 0; i--) drawCardBack(ctx, x + i * 3, y - i * 3, 62, 88);
  ctx.beginPath(); ctx.arc(x + 34, y + 44, 19, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,14,38,.92)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#e8c877'; ctx.stroke();
  text(ctx, String(count), x + 34, y + 45, 24, '#ffffff', 'center', '900', 'Arial, sans-serif');
  text(ctx, label, x + 31, y + 102, 11.5, '#cdd6f4', 'center', '700', 'Arial, sans-serif');
}

function drawLeftRail(ctx, view) {
  const duel = view.duel;
  panel(ctx, 12, 12, 172, 696, 0.8);
  drawLantern(ctx, 98, 52, 17, true);
  text(ctx, 'NINE', 98, 92, 25, '#f4e8c8', 'center', '900');
  text(ctx, 'LANTERNS', 98, 118, 25, '#f4e8c8', 'center', '900');
  text(ctx, 'card duels', 98, 140, 14, '#aeb8dd', 'center', '600');
  // campaign ladder
  text(ctx, 'THE KEEPERS', 98, 166, 13, '#e8c877', 'center', '800', 'Arial, sans-serif');
  KEEPERS.forEach((keeper, i) => {
    const y = 204 + i * 60;
    const beaten = view.campaign.beaten.includes(i);
    const current = duel && duel.keeperIndex === i;
    rr(ctx, 24, y - 26, 148, 54, 10);
    ctx.fillStyle = current ? 'rgba(242,169,60,.22)' : 'rgba(30,38,80,.65)';
    ctx.fill();
    ctx.lineWidth = current ? 2.4 : 1.2;
    ctx.strokeStyle = current ? '#ffd34d' : 'rgba(201,164,74,.45)';
    ctx.stroke();
    drawPortrait(ctx, keeper.face, keeper.suit, 48, y + 1, 19);
    text(ctx, ['Mira', 'Cass', 'Ninth Keeper'][i], 112, y - 9, 13.5, '#f4e8c8', 'center', '800');
    text(ctx, beaten ? '✓ lantern lit' : `${keeper.hp} life · ${keeper.title.split(' ')[0]}`, 112, y + 11, 11.5,
         beaten ? '#8fe3a0' : '#aeb8dd', 'center', '600', 'Arial, sans-serif');
  });
  // duel log
  text(ctx, 'DUEL LOG', 98, 396, 13, '#e8c877', 'center', '800', 'Arial, sans-serif');
  panel(ctx, 22, 410, 152, 196, 0.55);
  const lines = duel ? duel.log.slice(-6) : [];
  lines.forEach((line, i) => {
    wrap(ctx, line, 98, 434 + i * 30, 140, 14, 11.5, i === lines.length - 1 ? '#ffffff' : '#b9c2e4');
  });
  button(ctx, view, 'help', 24, 618, 70, 36, 'Help', { size: 15 });
  button(ctx, view, 'mute', 102, 618, 70, 36, view.muted ? 'Unmute' : 'Mute', { size: 15 });
  button(ctx, view, 'pause', 24, 662, 148, 36, 'Pause  (P)', { size: 15 });
}

function drawTable(ctx, view) {
  const duel = view.duel;
  drawHarbour(ctx, view.time, 0.18);
  // felt table
  const felt = ctx.createRadialGradient(CENTER_X, 380, 80, CENTER_X, 380, 560);
  felt.addColorStop(0, 'rgba(24,74,66,.92)');
  felt.addColorStop(0.75, 'rgba(16,54,54,.94)');
  felt.addColorStop(1, 'rgba(10,34,44,.96)');
  rr(ctx, 196, 8, 888, 704, 26);
  ctx.fillStyle = felt;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(201,164,74,.7)';
  ctx.stroke();
  rr(ctx, 210, 22, 860, 676, 20);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(201,164,74,.35)';
  ctx.stroke();

  drawLeftRail(ctx, view);
  drawHeroPanel(ctx, view, 'foe');
  drawHeroPanel(ctx, view, 'you');

  // opponent hand: fanned card backs, count badge
  const foeHand = duel.foe.hand.length;
  text(ctx, `${duel.keeper.name.split(' ')[0]}'S HAND`, CENTER_X, 24, 13, '#cdd6f4', 'center', '800', 'Arial, sans-serif');
  for (let i = 0; i < foeHand; i++) {
    const spacing = Math.min(52, 420 / Math.max(1, foeHand));
    const x = CENTER_X - ((foeHand - 1) * spacing) / 2 - 26 + i * spacing;
    drawCardBack(ctx, x, 32 + Math.abs(i - (foeHand - 1) / 2) * 2, 52, 52, (i - (foeHand - 1) / 2) * 0.06);
  }
  ctx.beginPath(); ctx.arc(CENTER_X + 268, 52, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#c93b3b'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#fff3d6'; ctx.stroke();
  text(ctx, String(foeHand), CENTER_X + 268, 53, 17, '#fff', 'center', '900', 'Arial, sans-serif');
  drawDeckPile(ctx, 966, 92, duel.foe.deck.length, 'KEEPER DECK');
  drawDeckPile(ctx, 966, 288, duel.you.deck.length, 'YOUR DECK');

  // board rows
  for (const side of ['foe', 'you']) {
    for (let i = 0; i < 4; i++) {
      const r = boardSlotRect(side, i);
      const creature = duel[side].board[i];
      const slotGlow = side === 'you' && view.placingSlot && !creature;
      rr(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fillStyle = slotGlow ? 'rgba(255,211,77,.20)' : 'rgba(6,20,24,.45)';
      ctx.fill();
      ctx.lineWidth = slotGlow ? 3 : 1.6;
      ctx.strokeStyle = slotGlow ? '#ffd34d' : 'rgba(201,164,74,.4)';
      ctx.setLineDash(creature ? [] : [7, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (!creature && slotGlow) text(ctx, 'PLAY\nHERE', r.x + r.w / 2, r.y + r.h / 2, 17, '#ffd34d', 'center', '900', 'Arial, sans-serif');
      if (creature) {
        const isTarget = view.targets.some((t) => t.kind === 'creature' && t.uid === creature.uid);
        const isAttacker = view.selectedAttacker === creature.uid;
        drawCard(ctx, creature, r.x, r.y, r.w, r.h, {
          selected: isAttacker,
          targetGlow: isTarget,
          readyGlow: side === 'you' && creature.ready && duel.active === 'you' && !duel.winner,
          dim: side === 'you' && !creature.ready && duel.active === 'you' && !creature.justPlayed,
        });
        if (hasKeyword(creature.def, 'guard')) {
          ctx.beginPath(); ctx.arc(r.x + r.w - 4, r.y + 4, 15, 0, Math.PI * 2);
          ctx.fillStyle = '#8a6a10'; ctx.fill();
          ctx.lineWidth = 2; ctx.strokeStyle = '#ffd34d'; ctx.stroke();
          text(ctx, '🛡', r.x + r.w - 4, r.y + 5, 15, '#fff', 'center', '900', 'Arial, sans-serif');
        } else if (side === 'you' && creature.justPlayed && !creature.ready) {
          rr(ctx, r.x + 14, r.y + r.h - 24, r.w - 28, 18, 9);
          ctx.fillStyle = 'rgba(10,14,38,.88)'; ctx.fill();
          text(ctx, 'summoning…', r.x + r.w / 2, r.y + r.h - 14, 11.5, '#cdd6f4', 'center', '700', 'Arial, sans-serif');
        }
      }
    }
  }
  text(ctx, 'KEEPER BOARD', 300, 163, 12.5, 'rgba(205,214,244,.75)', 'center', '800', 'Arial, sans-serif');
  text(ctx, 'YOUR BOARD', 300, 359, 12.5, 'rgba(205,214,244,.75)', 'center', '800', 'Arial, sans-serif');

  // centre banner strip
  rr(ctx, 330, 248, 620, 30, 15);
  ctx.fillStyle = 'rgba(10,14,38,.88)';
  ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(232,200,119,.7)'; ctx.stroke();
  drawLantern(ctx, 362, 263, 9, true);
  drawLantern(ctx, 918, 263, 9, true);
  text(ctx, duel.winner ? (duel.winner === 'you' ? 'The lantern is yours!' : 'Your lanterns dim…')
                        : (view.hint || duel.banner),
       CENTER_X, 264, 17.5, '#f4e8c8', 'center', '800');

  // your hand
  text(ctx, 'YOUR HAND — click a glowing card, or press 1–8', CENTER_X, 458, 14, '#cdd6f4', 'center', '800', 'Arial, sans-serif');
  const n = duel.you.hand.length;
  duel.you.hand.forEach((card, i) => {
    const raised = view.hoverHand === i || view.selectedHand === i;
    const r = handCardRect(i, n, raised);
    const playable = duel.active === 'you' && !duel.winner && duel.you.mana >= card.def.cost;
    drawCard(ctx, card, r.x, r.y, r.w, r.h, {
      rot: r.rot, selected: view.selectedHand === i,
      readyGlow: playable && view.selectedHand !== i,
      dim: !playable,
    });
    ctx.beginPath(); ctx.arc(r.x + r.w / 2, 478, 11, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10,14,38,.9)'; ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = '#e8c877'; ctx.stroke();
    text(ctx, String(i + 1), r.x + r.w / 2, 479, 12, '#f4e8c8', 'center', '800', 'Arial, sans-serif');
  });

  // end turn + turn info on the right rail
  const canEnd = duel.active === 'you' && !duel.winner && !view.busy;
  button(ctx, view, 'endTurn', END_TURN_RECT.x, END_TURN_RECT.y, END_TURN_RECT.w, END_TURN_RECT.h,
         canEnd ? 'END TURN ▸' : (duel.winner ? 'DUEL OVER' : 'KEEPER…'),
         { primary: canEnd, disabled: !canEnd, size: 22 });
  text(ctx, `Turn ${duel.turn}`, 1182, 402, 19, '#f4e8c8', 'center', '800');
  text(ctx, `Mana ${duel.you.mana} / ${duel.you.manaMax}`, 1182, 428, 16, '#9fd0ff', 'center', '800', 'Arial, sans-serif');
  text(ctx, 'Space = end turn', 1182, 454, 12.5, '#aeb8dd', 'center', '600', 'Arial, sans-serif');
  text(ctx, 'Esc = cancel', 1182, 474, 12.5, '#aeb8dd', 'center', '600', 'Arial, sans-serif');

  drawFx(ctx, view);
}

function drawFx(ctx, view) {
  for (const fx of view.fx) {
    const age = view.time - fx.born;
    if (age < 0 || age > 1.25) continue;
    const alpha = age < 0.15 ? age / 0.15 : 1 - (age - 0.15) / 1.1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    text(ctx, fx.label, fx.x, fx.y - age * 46, fx.size || 30, fx.color, 'center', '900', 'Arial, sans-serif');
    ctx.restore();
  }
  for (const p of view.particles) {
    const age = view.time - p.born;
    if (age < 0 || age > p.life) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * age, p.y + p.vy * age + 130 * age * age, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawTitle(ctx, view) {
  drawHarbour(ctx, view.time, 0.08);
  drawLanternString(ctx, 108, 9, view.time);
  text(ctx, 'NINE LANTERNS', W / 2, 196, 84, '#f7ead0', 'center', '900');
  text(ctx, '— CARD DUELS OF THE NIGHT HARBOUR —', W / 2, 248, 21, '#e8c877', 'center', '800', 'Arial, sans-serif');
  wrap(ctx, 'Out-duel the three Keepers. Play creatures, guard your lanterns, and snuff the Keeper’s life to zero before yours goes dark.',
       W / 2, 292, 760, 26, 19, '#dbe2fa');
  KEEPERS.forEach((keeper, i) => {
    const x = W / 2 - 330 + i * 230, y = 336;
    const beaten = view.campaign.beaten.includes(i);
    const locked = i > view.campaign.unlocked;
    panel(ctx, x, y, 200, 196, 0.88);
    drawPortrait(ctx, keeper.face, keeper.suit, x + 100, y + 62, 42);
    wrap(ctx, keeper.name, x + 100, y + 122, 186, 19, 17, locked ? '#8b93b5' : '#f4e8c8');
    text(ctx, `${['First Keeper', 'Second Keeper', 'Last Keeper'][i]} · ${keeper.hp} life`, x + 100, y + 152, 13.5, '#aeb8dd', 'center', '600', 'Arial, sans-serif');
    text(ctx, beaten ? '✓ LANTERN LIT' : (locked ? '🔒 beat the Keeper before' : '▶ READY TO DUEL'),
         x + 100, y + 176, 13.5, beaten ? '#8fe3a0' : (locked ? '#8b93b5' : '#ffd34d'), 'center', '800', 'Arial, sans-serif');
    if (!locked) view.buttons.push({ id: `keeper${i}`, x, y, w: 200, h: 196 });
  });
  button(ctx, view, 'play', W / 2 - 150, 566, 300, 62, '▶  DUEL THE KEEPER', { primary: true, size: 24 });
  button(ctx, view, 'help', W / 2 + 170, 566, 170, 62, 'How to play', { size: 19 });
  text(ctx, 'Mouse + keyboard · 1–8 pick a card · Space ends turn · H help · M mute',
       W / 2, 668, 15, '#aeb8dd', 'center', '600', 'Arial, sans-serif');
}

function drawEndScreen(ctx, view, won) {
  drawTable(ctx, view);
  ctx.fillStyle = won ? 'rgba(20,26,10,.55)' : 'rgba(8,8,24,.68)';
  ctx.fillRect(0, 0, W, H);
  if (won) drawLanternString(ctx, 92, 9, view.time);
  else drawLanternString(ctx, 92, 2, view.time);
  panel(ctx, W / 2 - 330, 168, 660, 384, 0.94);
  const duel = view.duel;
  const champion = won && duel.keeperIndex === 2;
  text(ctx, champion ? '🏆 KEEPER OF NINE LANTERNS' : (won ? '✦ VICTORY ✦' : 'YOUR LANTERNS DIM'),
       W / 2, 232, champion ? 40 : 56, won ? '#ffd34d' : '#aeb8dd', 'center', '900');
  wrap(ctx, won
    ? (champion ? 'All nine lanterns burn for you. The harbour is yours, Keeper.'
                : `${duel.keeper.name} bows and lights your lantern. The next Keeper waits.`)
    : `${duel.keeper.name} keeps the light this time. Shuffle up and duel again — every hand is a new tide.`,
    W / 2, 292, 560, 27, 19, '#e6ebfc');
  const stats = [
    [`${duel.turn}`, 'turns'], [`${Math.max(0, duel.you.hp)}`, 'life left'],
    [`${duel.stats.played}`, 'cards played'], [`${duel.stats.damage}`, 'damage dealt'],
  ];
  stats.forEach(([value, label], i) => {
    const x = W / 2 - 240 + i * 160;
    text(ctx, value, x, 368, 40, '#ffffff', 'center', '900', 'Arial, sans-serif');
    text(ctx, label, x, 398, 14, '#aeb8dd', 'center', '700', 'Arial, sans-serif');
  });
  if (won && duel.keeperIndex < 2) {
    button(ctx, view, 'nextKeeper', W / 2 - 260, 448, 250, 58, 'Next Keeper ▸', { primary: true, size: 22 });
    button(ctx, view, 'title', W / 2 + 10, 448, 250, 58, 'Title screen', { size: 20 });
  } else {
    button(ctx, view, won ? 'playAgain' : 'retry', W / 2 - 260, 448, 250, 58,
           won ? 'Duel again' : '↻  Retry duel', { primary: true, size: 22 });
    button(ctx, view, 'title', W / 2 + 10, 448, 250, 58, 'Title screen', { size: 20 });
  }
}

function drawHelp(ctx, view) {
  ctx.fillStyle = 'rgba(5,7,22,.78)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 400, 74, 800, 572, 0.97);
  text(ctx, 'HOW TO DUEL', W / 2, 122, 38, '#ffd34d', 'center', '900');
  const lines = [
    ['Goal', 'Reduce the Keeper from full life to 0. If your life hits 0, your lanterns dim.'],
    ['Mana', 'You gain 1 mana crystal each turn (up to 8) and refill every turn. Cards cost the blue gem.'],
    ['Play', 'Click a glowing card in your hand (or press 1–8), then click a glowing slot or target.'],
    ['Attack', 'Click a creature ringed in gold, then click an enemy creature or the Keeper portrait.'],
    ['Guard 🛡', 'Enemy Guards must be attacked before anything else. Yours protect you the same way.'],
    ['Swift', 'Attacks the turn it is played.  Leech heals your hero.  Spark pings when played.'],
    ['Suits', 'Tide draws and bounces · Ember burns fast · Thorn guards and grows · Star strikes from above.'],
    ['Keys', '1–8 card · Q W E R board slot · Enter confirm · Space end turn · Esc cancel · P pause · M mute.'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 176 + i * 52;
    text(ctx, head, W / 2 - 356, y, 18, '#e8c877', 'left', '800');
    wrap(ctx, body, W / 2 + 86, y, 560, 21, 16.5, '#e6ebfc');
  });
  button(ctx, view, 'closeHelp', W / 2 - 110, 578, 220, 50, 'Back to the duel', { primary: true, size: 19 });
}

function drawPause(ctx, view) {
  ctx.fillStyle = 'rgba(5,7,22,.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 240, 210, 480, 300, 0.97);
  text(ctx, 'PAUSED', W / 2, 278, 48, '#f4e8c8', 'center', '900');
  text(ctx, 'The lanterns wait for you.', W / 2, 322, 18, '#aeb8dd', 'center', '600');
  button(ctx, view, 'resume', W / 2 - 150, 356, 300, 54, '▶  Resume', { primary: true, size: 21 });
  button(ctx, view, 'quitTitle', W / 2 - 150, 426, 300, 54, 'Quit to title', { size: 19 });
}

export function drawScene(ctx, view) {
  view.buttons = [];
  if (view.screen === 'title') drawTitle(ctx, view);
  else if (view.screen === 'win') drawEndScreen(ctx, view, true);
  else if (view.screen === 'loss') drawEndScreen(ctx, view, false);
  else drawTable(ctx, view);
  if (view.help) drawHelp(ctx, view);
  else if (view.paused && view.screen === 'duel') drawPause(ctx, view);
}

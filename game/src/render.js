// Sunset Strikers — everything the eye sees: stadium, pitch, players, ball, HUD,
// and the title / goal / full-time screens. Pure canvas, no images, no network.

import { DISPLAY_FONT, FIELD, FONT, GOAL_DEPTH, GOAL_MOUTH, PALETTE, PITCH, TEAMS } from './config.js';
import { clockText, resultText } from './world.js';
import { makeRng, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_GOAL = 'goal';
export const SCREEN_OVER = 'over';

const CY = PITCH.y + PITCH.h / 2;
const CX = PITCH.x + PITCH.w / 2;

/** Crowd dots, seeded once per match so the stands look the same every render. */
const crowdCache = new Map();
function crowdDots(seed) {
  if (crowdCache.has(seed)) return crowdCache.get(seed);
  const rng = makeRng(seed * 7919 + 13);
  const dots = [];
  const colors = ['#ffd166', '#ff8a3d', '#f4f6f8', '#7ef0d4', '#ff5a3c', '#9cc6ff', '#e8d9c8', '#c9b8ff'];
  const bands = [
    { x0: 8, y0: 8, x1: FIELD.width - 8, y1: PITCH.y - 14 },
    { x0: 8, y0: PITCH.y + PITCH.h + 14, x1: FIELD.width - 8, y1: FIELD.height - 8 },
    { x0: 8, y0: PITCH.y - 14, x1: PITCH.x - 14, y1: PITCH.y + PITCH.h + 14 },
    { x0: PITCH.x + PITCH.w + 14, y0: PITCH.y - 14, x1: FIELD.width - 8, y1: PITCH.y + PITCH.h + 14 },
  ];
  for (const b of bands) {
    for (let y = b.y0 + 5; y < b.y1; y += 11) {
      for (let x = b.x0 + 5; x < b.x1; x += 10) {
        if (rng() < 0.28) continue; // gaps keep the crowd from looking solid
        dots.push({
          x: x + range(rng, -2, 2),
          y: y + range(rng, -2, 2),
          r: range(rng, 2.1, 3.4),
          color: colors[Math.floor(rng() * colors.length)],
          wave: range(rng, 0, Math.PI * 2),
        });
      }
    }
  }
  crowdCache.set(seed, dots);
  return dots;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSkyAndStands(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.45, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Stands: a dark bowl around the pitch.
  ctx.fillStyle = PALETTE.stand;
  roundRect(ctx, 4, 4, FIELD.width - 8, FIELD.height - 8, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.standLine;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Crowd, with a slow Mexican wave rolling through the stands.
  const dots = crowdDots(world.seed);
  const t = world.crowdWave;
  for (const d of dots) {
    const lift = Math.sin(t * 2.2 + d.wave + d.x * 0.012) * 1.6;
    ctx.fillStyle = d.color;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(d.x, d.y + lift, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floodlight towers in the four corners, glowing over the pitch.
  for (const [fx, fy] of [
    [26, 22],
    [FIELD.width - 26, 22],
    [26, FIELD.height - 22],
    [FIELD.width - 26, FIELD.height - 22],
  ]) {
    const glow = ctx.createRadialGradient(fx, fy, 4, fx, fy, 90);
    glow.addColorStop(0, 'rgba(255,240,190,0.85)');
    glow.addColorStop(0.35, 'rgba(255,220,140,0.28)');
    glow.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 90, fy - 90, 180, 180);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(fx, fy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2b52';
    ctx.fillRect(fx - 2, fy + 6, 4, 16);
  }
}

function drawPitch(ctx) {
  // Mowed stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(PITCH.x + (i * PITCH.w) / stripes, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  // Soft sunset wash from the top of the pitch.
  const wash = ctx.createLinearGradient(0, PITCH.y, 0, PITCH.y + PITCH.h);
  wash.addColorStop(0, 'rgba(255,138,61,0.10)');
  wash.addColorStop(1, 'rgba(255,138,61,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(CX, PITCH.y);
  ctx.lineTo(CX, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CX, CY, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(CX, CY, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes, six-yard boxes, spots and arcs, both ends.
  for (const side of [1, -1]) {
    const x0 = side === 1 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 1 ? 1 : -1;
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 3;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), CY - 130, 150, 260);
    ctx.strokeRect(Math.min(x0, x0 + dir * 62), CY - 76, 62, 152);
    ctx.beginPath();
    ctx.arc(x0 + dir * 104, CY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x0 + dir * 104, CY, 72, side === 1 ? -0.93 : Math.PI - 0.93, side === 1 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [PITCH.y, PITCH.y + PITCH.h]) {
      ctx.beginPath();
      ctx.arc(x0, cy, 12, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  for (const side of [1, -1]) {
    const x0 = side === 1 ? PITCH.x : PITCH.x + PITCH.w;
    const gx0 = side === 1 ? x0 - GOAL_DEPTH : x0;
    // Net: a pale box behind the line with a mesh.
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(gx0, CY - GOAL_MOUTH / 2, GOAL_DEPTH, GOAL_MOUTH);
    ctx.strokeStyle = PALETTE.net;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i += 1) {
      const x = gx0 + (i * GOAL_DEPTH) / 6;
      ctx.beginPath();
      ctx.moveTo(x, CY - GOAL_MOUTH / 2);
      ctx.lineTo(x, CY + GOAL_MOUTH / 2);
      ctx.stroke();
    }
    for (let i = 0; i <= 10; i += 1) {
      const y = CY - GOAL_MOUTH / 2 + (i * GOAL_MOUTH) / 10;
      ctx.beginPath();
      ctx.moveTo(gx0, y);
      ctx.lineTo(gx0 + GOAL_DEPTH, y);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = PALETTE.post;
    for (const gy of [CY - GOAL_MOUTH / 2, CY + GOAL_MOUTH / 2]) {
      ctx.beginPath();
      ctx.arc(x0, gy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.post;
    ctx.fillRect(x0 - 3, CY - GOAL_MOUTH / 2 - 3, 6, 6);
    ctx.fillRect(x0 - 3, CY + GOAL_MOUTH / 2 - 3, 6, 6);
  }
}

function drawBall(ctx, world) {
  const ball = world.ball;
  // Motion trail.
  for (let i = 0; i < ball.trail.length; i += 1) {
    const p = ball.trail[i];
    const a = (i / ball.trail.length) * 0.35;
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8 * (i / ball.trail.length) + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow.
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(ball.x + 4, ball.y + 7, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself.
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(31,41,55,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ballPatch;
  ctx.beginPath();
  ctx.arc(ball.x - 2, ball.y - 2, 2.6, 0, Math.PI * 2);
  ctx.arc(ball.x + 3, ball.y + 3, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x + 3, ball.y - 3, 1.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayers(ctx, world) {
  // Ball carrier's team-mates and markers draw under the ball; order by y for depth.
  const sorted = [...world.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    const team = TEAMS[p.team];
    const isCaptain = p.team === 'ember' && p.number === 10;
    // Shadow.
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(p.x + 3, p.y + 9, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body.
    ctx.fillStyle = team.main;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.dark;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Trim ring.
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 9.5, 0, Math.PI * 2);
    ctx.stroke();
    // Facing tick.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(p.facing) * 13, p.y + Math.sin(p.facing) * 13);
    ctx.lineTo(p.x + Math.cos(p.facing) * 18, p.y + Math.sin(p.facing) * 18);
    ctx.stroke();
    // Number.
    ctx.fillStyle = '#fff';
    ctx.font = `900 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, p.y + 0.5);
    // Goalkeeper's white headband.
    if (p.role === 'gk') {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 2, 8, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    // Captain's gold star.
    if (isCaptain) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `16px ${FONT}`;
      ctx.fillText('★', p.x, p.y - 24);
    }
    // Ball at the carrier's feet is drawn by drawBall; ring the carrier instead.
    if (world.ball.owner === p) {
      ctx.strokeStyle = 'rgba(255,209,102,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 17, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawConfetti(ctx, world) {
  for (const c of world.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = Math.min(1, c.life);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawScoreboard(ctx, world) {
  const w = 460;
  const h = 70;
  const x = (FIELD.width - w) / 2;
  const y = 8;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `900 21px ${FONT}`;
  ctx.fillText('EMBER FC', x + 82, y + 23);
  ctx.fillText('AZURE FC', x + w - 82, y + 23);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 26px ${DISPLAY_FONT}`;
  ctx.fillText(`${world.score.ember} — ${world.score.azure}`, x + w / 2, y + 22);
  ctx.fillStyle = world.overtime ? '#ff8a3d' : PALETTE.muted;
  ctx.font = `800 14px ${FONT}`;
  const label = world.overtime ? `GOLDEN GOAL · ${clockText(world)}` : `${clockText(world)} · GOLDEN HOUR CUP`;
  ctx.fillText(label, FIELD.width / 2, y + 52);
}

function drawHints(ctx, world) {
  const label = 'WASD / arrows — move    SPACE — shoot    P — pass    SHIFT — sprint';
  ctx.font = `600 14px ${FONT}`;
  const w = ctx.measureText(label).width + 28;
  const x = (FIELD.width - w) / 2;
  const y = FIELD.height - 30;
  ctx.fillStyle = 'rgba(20,12,34,0.78)';
  roundRect(ctx, x, y, w, 24, 8);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,247,236,0.92)';
  ctx.fillText(label, FIELD.width / 2, y + 12.5);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(16,8,30,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText('★  THE GOLDEN HOUR CUP  ★', FIELD.width / 2, 168);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `900 84px ${DISPLAY_FONT}`;
  ctx.fillText('SUNSET', FIELD.width / 2, 252);
  ctx.fillText('STRIKERS', FIELD.width / 2, 336);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText('EMBER FC  vs  AZURE FC  ·  5-a-side  ·  90 seconds, golden goal if level', FIELD.width / 2, 402);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText('You are Ari #10 — the Ember captain. Dribble, pass, and shoot for the cup.', FIELD.width / 2, 446);
  const pulse = 0.65 + 0.35 * Math.sin(world.crowdWave * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 26px ${DISPLAY_FONT}`;
  ctx.fillText('PRESS ENTER TO KICK OFF', FIELD.width / 2, 512);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(232,217,200,0.85)';
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText('WASD / arrows move · SPACE shoot · P pass · SHIFT sprint · R restart after full time', FIELD.width / 2, 556);
}

function drawGoalBanner(ctx, world) {
  const scorer = world.scorer;
  const name = scorer ? `${scorer.name.toUpperCase()} #${scorer.number}` : '';
  const teamName = scorer ? TEAMS[scorer.team].name : '';
  ctx.fillStyle = 'rgba(16,8,30,0.35)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 96px ${DISPLAY_FONT}`;
  ctx.fillText('GOAL!', FIELD.width / 2, 300);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText(`${name}  ·  ${teamName}`, FIELD.width / 2, 372);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 40px ${DISPLAY_FONT}`;
  ctx.fillText(`${world.score.ember} — ${world.score.azure}`, FIELD.width / 2, 428);
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(16,8,30,0.68)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const w = 640;
  const h = 300;
  const x = (FIELD.width - w) / 2;
  const y = (FIELD.height - h) / 2 - 10;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 40px ${DISPLAY_FONT}`;
  ctx.fillText('FULL TIME', FIELD.width / 2, y + 52);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `900 64px ${DISPLAY_FONT}`;
  ctx.fillText(`EMBER ${world.score.ember} — ${world.score.azure} AZURE`, FIELD.width / 2, y + 128);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText(resultText(world), FIELD.width / 2, y + 188);
  const pulse = 0.65 + 0.35 * Math.sin(world.crowdWave * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 20px ${DISPLAY_FONT}`;
  ctx.fillText('PRESS R TO PLAY AGAIN', FIELD.width / 2, y + 248);
  ctx.globalAlpha = 1;
}

/** Draw one frame. `screen` is one of the SCREEN_* constants. */
export function drawScene(ctx, world, screen) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawSkyAndStands(ctx, world);
  drawPitch(ctx);
  drawGoals(ctx);
  drawPlayers(ctx, world);
  drawBall(ctx, world);
  drawConfetti(ctx, world);
  drawScoreboard(ctx, world);
  if (screen === SCREEN_PLAY) drawHints(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (screen === SCREEN_GOAL) drawGoalBanner(ctx, world);
  if (screen === SCREEN_OVER) drawFullTime(ctx, world);
}

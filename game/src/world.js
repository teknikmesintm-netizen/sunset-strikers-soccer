// Sunset Strikers — the match simulation: players, ball physics, AI, goals, clock.
// No DOM in here, so the same code runs in the browser and in a headless test.

import {
  BALL_FRICTION,
  BALL_R,
  CAPTAIN_SPEED,
  CLEAR_SPEED,
  GOAL_DEPTH,
  GOAL_HOLD,
  GOAL_MOUTH,
  KEEPER_SPEED,
  KICK_COOLDOWN,
  MATCH_SECONDS,
  PASS_SPEED,
  PITCH,
  PLAYER_R,
  SHOT_BASE,
  SHOT_POWER,
  SPRINT_MULT,
  SQUADS,
  TACKLE_COOLDOWN,
  TACKLE_RANGE,
  TEAM_SPEED,
  TEAMS,
} from './config.js';
import { angleTo, clamp, dist, makeRng, range } from './random.js';

export const EVENT_GOAL = 1;
export const EVENT_END = 2;
export const EVENT_KICKOFF = 4;

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_END = 'end';

const CY = PITCH.y + PITCH.h / 2;
const CX = PITCH.x + PITCH.w / 2;

/** Where a role lines up at kick-off, as a fraction across the pitch from its own goal. */
const ROLE_SPOT = {
  gk: { fx: 0.03, fy: 0.5 },
  df: { fx: 0.2, fy: 0.5 },
  mf: { fx: 0.38, fy: 0.5 },
  fw: { fx: 0.47, fy: 0.5 },
};
const ROLE_LANE = { df: 0.26, mf: 0.1, fw: 0.06 };

function makePlayer(teamKey, spec, index) {
  const team = TEAMS[teamKey];
  return {
    team: teamKey,
    number: spec.number,
    name: spec.name,
    role: spec.role,
    index,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: team.attackX > 0 ? 0 : Math.PI,
    speed: spec.role === 'gk' ? KEEPER_SPEED : spec.role === 'fw' && spec.number === 10 ? CAPTAIN_SPEED : TEAM_SPEED,
    kickCooldown: 0,
    tackleCooldown: 0,
    grace: 0,
    homeX: 0,
    homeY: 0,
  };
}

export function goalCenter(teamKey) {
  // The goal a team attacks.
  const attackRight = TEAMS[teamKey].attackX > 0;
  return { x: attackRight ? PITCH.x + PITCH.w : PITCH.x, y: CY };
}

export function ownGoalX(teamKey) {
  const attackRight = TEAMS[teamKey].attackX > 0;
  return attackRight ? PITCH.x : PITCH.x + PITCH.w;
}

export function createWorld(seed = 7) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    time: 0,
    phase: PHASE_TITLE,
    overtime: false,
    score: { ember: 0, azure: 0 },
    players: [],
    ball: { x: CX, y: CY, vx: 0, vy: 0, owner: null, lastTouch: null, trail: [] },
    goalHold: 0,
    scorer: null,
    conceding: null,
    confetti: [],
    crowdWave: 0,
    events: 0,
  };
  for (const teamKey of ['ember', 'azure']) {
    SQUADS[teamKey].forEach((spec, i) => world.players.push(makePlayer(teamKey, spec, i)));
  }
  resetKickoff(world, 'ember');
  return world;
}

function placeFormation(world, kickoffTeam) {
  for (const p of world.players) {
    const attackRight = TEAMS[p.team].attackX > 0;
    const spot = ROLE_SPOT[p.role];
    const lane = ROLE_LANE[p.role] ?? 0;
    // Lane offset: defenders split wide, midfielders narrow, forwards near centre.
    const laneSign = p.index % 2 === 0 ? -1 : 1;
    const fx = p.role === 'gk' ? spot.fx : spot.fx;
    let x = attackRight ? PITCH.x + fx * PITCH.w : PITCH.x + PITCH.w - fx * PITCH.w;
    let y = CY + laneSign * lane * PITCH.h;
    if (p.role === 'gk') y = CY;
    if (p.role === 'mf') y = CY + (p.index % 2 === 0 ? -1 : 1) * 0.08 * PITCH.h;
    if (p.role === 'fw') {
      // The kick-off team's forward stands beside the ball; the other drops back.
      x = p.team === kickoffTeam ? CX - (attackRight ? 26 : -26) : CX + (attackRight ? 150 : -150);
      y = CY + (attackRight ? 14 : -14);
    }
    p.homeX = x;
    p.homeY = y;
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
    p.facing = attackRight ? 0 : Math.PI;
    p.kickCooldown = 0;
    p.tackleCooldown = 0;
    p.grace = 0;
  }
}

export function resetKickoff(world, kickoffTeam) {
  placeFormation(world, kickoffTeam);
  world.ball.x = CX;
  world.ball.y = CY;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.owner = null;
  world.ball.lastTouch = null;
  world.ball.trail = [];
  world.scorer = null;
  world.goalHold = 0;
}

/** Spawn a burst of confetti at (x, y). */
function burstConfetti(world, x, y) {
  const colors = ['#ffd166', '#ff5a3c', '#2f7fe0', '#7ef0d4', '#ff8a3d', '#fff7ec'];
  for (let i = 0; i < 170; i += 1) {
    world.confetti.push({
      x,
      y,
      vx: range(world.rng, -260, 260),
      vy: range(world.rng, -420, -60),
      color: colors[Math.floor(world.rng() * colors.length)],
      life: range(world.rng, 1.2, 2.4),
      size: range(world.rng, 4, 9),
      rot: range(world.rng, 0, Math.PI * 2),
      vr: range(world.rng, -9, 9),
    });
  }
}

function updateConfetti(world, dt) {
  for (const c of world.confetti) {
    c.vy += 520 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
    c.life -= dt;
  }
  world.confetti = world.confetti.filter((c) => c.life > 0 && c.y < PITCH.y + PITCH.h + 60);
}

function movePlayer(p, tx, ty, dt, sprint) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    p.vx *= Math.exp(-6 * dt);
    p.vy *= Math.exp(-6 * dt);
  } else {
    const accel = 2400;
    p.vx += (dx / d) * accel * dt;
    p.vy += (dy / d) * accel * dt;
    const max = p.speed * (sprint ? SPRINT_MULT : 1);
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > max) {
      p.vx = (p.vx / sp) * max;
      p.vy = (p.vy / sp) * max;
    }
    p.facing = Math.atan2(p.vy, p.vx);
  }
  p.x = clamp(p.x + p.vx * dt, PITCH.x + PLAYER_R, PITCH.x + PITCH.w - PLAYER_R);
  p.y = clamp(p.y + p.vy * dt, PITCH.y + PLAYER_R, PITCH.y + PITCH.h - PLAYER_R);
}

function nearestTeammate(world, p, forwardOnly) {
  let best = null;
  let bestScore = -Infinity;
  const goal = goalCenter(p.team);
  for (const q of world.players) {
    if (q.team !== p.team || q === p) continue;
    const forward = (q.x - p.x) * TEAMS[p.team].attackX;
    if (forwardOnly && forward < -20) continue;
    const openness = nearestOpponentDist(world, q);
    const score = forward * 0.9 + openness * 1.4 - dist(p.x, p.y, q.x, q.y) * 0.3;
    if (score > bestScore) {
      bestScore = score;
      best = q;
    }
  }
  return best;
}

function nearestOpponentDist(world, p) {
  let best = Infinity;
  for (const q of world.players) {
    if (q.team === p.team) continue;
    best = Math.min(best, dist(p.x, p.y, q.x, q.y));
  }
  return best;
}

function nearestOpponent(world, p) {
  let best = null;
  let bestD = Infinity;
  for (const q of world.players) {
    if (q.team === p.team) continue;
    const d = dist(p.x, p.y, q.x, q.y);
    if (d < bestD) {
      bestD = d;
      best = q;
    }
  }
  return best;
}

function shootAtGoal(world, p, power) {
  const goal = goalCenter(p.team);
  const aimY = goal.y + range(world.rng, -GOAL_MOUTH * 0.28, GOAL_MOUTH * 0.28);
  const ang = angleTo(p.x, p.y, goal.x, aimY);
  const speed = SHOT_BASE + SHOT_POWER * power;
  world.ball.vx = Math.cos(ang) * speed;
  world.ball.vy = Math.sin(ang) * speed;
  world.ball.owner = null;
  world.ball.lastTouch = p;
  p.kickCooldown = KICK_COOLDOWN;
  p.grace = 0.25;
}

function passBall(world, p) {
  const mate = nearestTeammate(world, p, true) ?? nearestTeammate(world, p, false);
  if (!mate) return false;
  const lead = 0.22;
  const tx = mate.x + mate.vx * lead;
  const ty = mate.y + mate.vy * lead;
  const ang = angleTo(p.x, p.y, tx, ty);
  world.ball.vx = Math.cos(ang) * PASS_SPEED;
  world.ball.vy = Math.sin(ang) * PASS_SPEED;
  world.ball.owner = null;
  world.ball.lastTouch = p;
  p.kickCooldown = KICK_COOLDOWN;
  mate.grace = 0.35;
  return true;
}

function clearBall(world, p) {
  const goal = goalCenter(p.team);
  const ang = angleTo(p.x, p.y, CX + TEAMS[p.team].attackX * 260, CY + range(world.rng, -140, 140));
  void goal;
  world.ball.vx = Math.cos(ang) * CLEAR_SPEED;
  world.ball.vy = Math.sin(ang) * CLEAR_SPEED;
  world.ball.owner = null;
  world.ball.lastTouch = p;
  p.kickCooldown = KICK_COOLDOWN;
}

/** What the AI wants a non-captain player to do this step. Returns a move target. */
function aiTarget(world, p) {
  const ball = world.ball;
  const ownGoal = ownGoalX(p.team);
  const attackGoal = goalCenter(p.team);
  const ballOwnedByUs = ball.owner && ball.owner.team === p.team;
  const ballOwnedByThem = ball.owner && ball.owner.team !== p.team;
  const shiftX = clamp((ball.x - CX) * 0.28, -90, 90);
  const shiftY = clamp((ball.y - CY) * 0.18, -60, 60);
  const anchorX = clamp(p.homeX + shiftX * TEAMS[p.team].attackX * -1, PITCH.x + 20, PITCH.x + PITCH.w - 20);
  const anchorY = clamp(p.homeY + shiftY, PITCH.y + 20, PITCH.y + PITCH.h - 20);

  if (p.role === 'gk') {
    const gx = ownGoal === PITCH.x ? PITCH.x + 30 : PITCH.x + PITCH.w - 30;
    const inDanger = (p.team === 'ember' ? ball.x < CX : ball.x > CX) || dist(ball.x, ball.y, gx, CY) < 190;
    if (!ball.owner && dist(ball.x, ball.y, p.x, p.y) < 110 && Math.hypot(ball.vx, ball.vy) < 320) {
      return { x: ball.x, y: ball.y, sprint: true };
    }
    const ty = inDanger ? clamp(ball.y, CY - GOAL_MOUTH / 2 - 8, CY + GOAL_MOUTH / 2 + 8) : CY;
    return { x: gx, y: ty, sprint: false };
  }

  // Our ball: support the carrier, spread out upfield.
  if (ballOwnedByUs) {
    if (ball.owner === p) return null; // carrier handled below
    const ahead = clamp(p.homeX + TEAMS[p.team].attackX * 120, PITCH.x + 30, PITCH.x + PITCH.w - 30);
    return { x: ahead, y: clamp(p.homeY + shiftY, PITCH.y + 30, PITCH.y + PITCH.h - 30), sprint: false };
  }

  // Their ball or loose: the closest outfielder presses, the rest hold shape.
  const mates = world.players.filter((q) => q.team === p.team && q.role !== 'gk');
  const closest = mates.reduce((a, b) => (dist(a.x, a.y, ball.x, ball.y) < dist(b.x, b.y, ball.x, ball.y) ? a : b));
  if (closest === p) {
    const tx = ballOwnedByThem ? ball.owner.x : ball.x;
    const ty = ballOwnedByThem ? ball.owner.y : ball.y;
    return { x: tx, y: ty, sprint: true };
  }
  void anchorX;
  return { x: anchorX, y: anchorY, sprint: false };
}

/** The ball carrier's decisions: dribble, shoot, or pass. */
function carrierAct(world, p, dt, ctrl) {
  const goal = goalCenter(p.team);
  const dGoal = dist(p.x, p.y, goal.x, goal.y);
  const pressure = nearestOpponentDist(world, p);
  // Shoot in range: on the human's press, or — for an AI carrier — on a quick
  // random trigger once inside shooting distance.
  const wantShoot = ctrl ? ctrl.shootPressed : false;
  if (dGoal < 250 && (wantShoot || world.rng() < dt * 2.2)) {
    shootAtGoal(world, p, clamp(1 - dGoal / 600, 0.45, 1));
    return;
  }
  if (pressure < 34 && world.rng() < dt * 1.4) {
    passBall(world, p);
    return;
  }
  // Dribble at the goal, veering away from the nearest opponent.
  const foe = nearestOpponent(world, p);
  let ang = angleTo(p.x, p.y, goal.x, goal.y);
  if (foe) {
    const away = angleTo(foe.x, foe.y, p.x, p.y);
    const diff = Math.atan2(Math.sin(away - ang), Math.cos(away - ang));
    ang += clamp(diff, -0.5, 0.5) * 0.55;
  }
  const tx = p.x + Math.cos(ang) * 60;
  const ty = p.y + Math.sin(ang) * 60;
  movePlayer(p, tx, ty, dt, pressure < 60);
}

function updateBall(world, dt) {
  const ball = world.ball;
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + Math.cos(o.facing) * 24;
    ball.y = o.y + Math.sin(o.facing) * 24;
    ball.vx = o.vx;
    ball.vy = o.vy;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.exp(-BALL_FRICTION * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.hypot(ball.vx, ball.vy) < 8) {
    ball.vx = 0;
    ball.vy = 0;
  }
  // Top and bottom walls always bounce.
  if (ball.y < PITCH.y + BALL_R) {
    ball.y = PITCH.y + BALL_R;
    ball.vy = Math.abs(ball.vy) * 0.82;
  }
  if (ball.y > PITCH.y + PITCH.h - BALL_R) {
    ball.y = PITCH.y + PITCH.h - BALL_R;
    ball.vy = -Math.abs(ball.vy) * 0.82;
  }
  // Goal posts: small circles that bounce the ball.
  for (const gx of [PITCH.x, PITCH.x + PITCH.w]) {
    for (const gy of [CY - GOAL_MOUTH / 2, CY + GOAL_MOUTH / 2]) {
      const d = dist(ball.x, ball.y, gx, gy);
      if (d < BALL_R + 5 && d > 0.01) {
        const nx = (ball.x - gx) / d;
        const ny = (ball.y - gy) / d;
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 2 * dot * nx;
          ball.vy -= 2 * dot * ny;
        }
        ball.x = gx + nx * (BALL_R + 5);
        ball.y = gy + ny * (BALL_R + 5);
      }
    }
  }
  // Side walls bounce everywhere except the goal mouths.
  const inMouth = Math.abs(ball.y - CY) < GOAL_MOUTH / 2 - 2;
  if (ball.x < PITCH.x + BALL_R && !inMouth) {
    ball.x = PITCH.x + BALL_R;
    ball.vx = Math.abs(ball.vx) * 0.82;
  }
  if (ball.x > PITCH.x + PITCH.w - BALL_R && !inMouth) {
    ball.x = PITCH.x + PITCH.w - BALL_R;
    ball.vx = -Math.abs(ball.vx) * 0.82;
  }
}

function checkGoal(world) {
  const ball = world.ball;
  if (ball.owner) return false;
  if (ball.x < PITCH.x - GOAL_DEPTH && Math.abs(ball.y - CY) < GOAL_MOUTH / 2) {
    return onGoal(world, 'azure', ball.x, CY);
  }
  if (ball.x > PITCH.x + PITCH.w + GOAL_DEPTH && Math.abs(ball.y - CY) < GOAL_MOUTH / 2) {
    return onGoal(world, 'ember', ball.x, CY);
  }
  return false;
}

function onGoal(world, teamKey, x, y) {
  world.score[teamKey] += 1;
  world.scorer = world.ball.lastTouch;
  world.conceding = teamKey === 'ember' ? 'azure' : 'ember';
  world.phase = PHASE_GOAL;
  world.goalHold = GOAL_HOLD;
  world.ball.owner = null;
  world.ball.vx = 0;
  world.ball.vy = 0;
  burstConfetti(world, x, y);
  return true;
}

/**
 * One fixed step. `ctrl` drives the Ember captain (#10 Ari):
 * { mx, my, shootPressed, passPressed, sprint } — from the keyboard, or from the
 * autopilot in shots.js. Returns an events bitmask.
 */
export function stepWorld(world, dt, ctrl) {
  let events = 0;
  world.crowdWave += dt;
  if (world.phase === PHASE_GOAL) {
    updateConfetti(world, dt);
    world.goalHold -= dt;
    if (world.goalHold <= 0) {
      if (world.time >= MATCH_SECONDS && world.score.ember !== world.score.azure) {
        world.phase = PHASE_END;
        events |= EVENT_END;
      } else {
        if (world.time >= MATCH_SECONDS) world.overtime = true;
        resetKickoff(world, world.conceding ?? 'ember');
        world.phase = PHASE_PLAY;
        events |= EVENT_KICKOFF;
      }
    }
    return events;
  }
  if (world.phase !== PHASE_PLAY) {
    updateConfetti(world, dt);
    return events;
  }

  world.time += dt;
  const ball = world.ball;
  const captain = world.players.find((p) => p.team === 'ember' && p.number === 10);

  // Cooldowns tick down.
  for (const p of world.players) {
    p.kickCooldown = Math.max(0, p.kickCooldown - dt);
    p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);
    p.grace = Math.max(0, p.grace - dt);
  }

  // Captain: human or autopilot control.
  if (captain) {
    if (ctrl) {
      const mx = ctrl.mx ?? 0;
      const my = ctrl.my ?? 0;
      const len = Math.hypot(mx, my);
      if (len > 0.05) {
        const tx = captain.x + (mx / Math.max(1, len)) * 60;
        const ty = captain.y + (my / Math.max(1, len)) * 60;
        movePlayer(captain, tx, ty, dt, !!ctrl.sprint);
      } else {
        captain.vx *= Math.exp(-6 * dt);
        captain.vy *= Math.exp(-6 * dt);
        captain.x = clamp(captain.x + captain.vx * dt, PITCH.x + PLAYER_R, PITCH.x + PITCH.w - PLAYER_R);
        captain.y = clamp(captain.y + captain.vy * dt, PITCH.y + PLAYER_R, PITCH.y + PITCH.h - PLAYER_R);
      }
      if (ball.owner === captain) {
        if (ctrl.shootPressed) {
          shootAtGoal(world, captain, 0.85);
        } else if (ctrl.passPressed) {
          passBall(world, captain);
        }
      }
    } else if (ball.owner === captain) {
      carrierAct(world, captain, dt, null);
    } else {
      const t = aiTarget(world, captain);
      if (t) movePlayer(captain, t.x, t.y, dt, t.sprint);
    }
  }

  // Everyone else: AI.
  for (const p of world.players) {
    if (p === captain) continue;
    if (ball.owner === p) {
      if (p.role === 'gk') clearBall(world, p);
      else carrierAct(world, p, dt, null);
      continue;
    }
    const t = aiTarget(world, p);
    if (t) movePlayer(p, t.x, t.y, dt, t.sprint);
  }

  // Tackles: a defender touching the carrier steals the ball.
  if (ball.owner) {
    const owner = ball.owner;
    for (const p of world.players) {
      if (p.team === owner.team || p.tackleCooldown > 0 || owner.grace > 0) continue;
      if (dist(p.x, p.y, owner.x, owner.y) < TACKLE_RANGE) {
        ball.owner = p;
        ball.lastTouch = p;
        p.tackleCooldown = TACKLE_COOLDOWN;
        p.grace = 0.3;
        owner.kickCooldown = Math.max(owner.kickCooldown, 0.3);
        break;
      }
    }
  }

  // Pickups: a free ball is taken by the first player close enough.
  if (!ball.owner) {
    for (const p of world.players) {
      if (p.kickCooldown > 0) continue;
      if (dist(p.x, p.y, ball.x, ball.y) < PLAYER_R + BALL_R + 5) {
        ball.owner = p;
        ball.lastTouch = p;
        p.grace = 0.3;
        break;
      }
    }
  }

  updateBall(world, dt);

  // Ball trail for the renderer's motion streak.
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 10) ball.trail.shift();

  if (checkGoal(world)) {
    events |= EVENT_GOAL;
    return events;
  }

  if (world.time >= MATCH_SECONDS && !world.overtime && world.score.ember !== world.score.azure) {
    world.phase = PHASE_END;
    events |= EVENT_END;
  } else if (world.time >= MATCH_SECONDS && world.overtime) {
    // Golden goal: the next goal already ended it in checkGoal; a full-time whistle
    // only falls if play somehow reaches 30 seconds of overtime with no goal.
    if (world.time >= MATCH_SECONDS + 30) {
      world.phase = PHASE_END;
      events |= EVENT_END;
    }
  }
  return events;
}

/** Match clock as the scoreboard shows it: 0'..90', then 90'+ in golden-goal overtime. */
export function clockText(world) {
  if (world.overtime) return '90+';
  return `${Math.min(90, Math.floor(world.time))}'`;
}

/** Human-readable result line for the full-time screen. */
export function resultText(world) {
  const { ember, azure } = world.score;
  if (ember > azure) return 'EMBER FC WIN THE GOLDEN HOUR CUP';
  if (azure > ember) return 'AZURE FC TAKE IT AT THE DEATH';
  return 'DEAD LEVEL — SHARED GLORY';
}

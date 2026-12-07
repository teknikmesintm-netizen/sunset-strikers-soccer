// The screenshot scenes behind ?shot=start|play|goal|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by an autopilot that
// drives the Ember captain (chase the ball, dribble at goal, shoot in range), so the
// frame is what a short game really looks like and the same seed always gives the same frame.

import { STEP } from './config.js';
import { goalCenter } from './world.js';
import { EVENT_END, EVENT_GOAL, PHASE_END, PHASE_GOAL, PHASE_PLAY, createWorld, stepWorld } from './world.js';
import { SCREEN_GOAL, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { angleTo, clamp, dist } from './random.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const MATCH_CAP_SECONDS = 260;
const GOAL_HOLD_SECONDS = 0.9;

/** The autopilot's control for the captain this step. */
export function autopilot(world) {
  const captain = world.players.find((p) => p.team === 'ember' && p.number === 10);
  const ball = world.ball;
  const goal = goalCenter('ember');
  const ctrl = { mx: 0, my: 0, shootPressed: false, passPressed: false, sprint: false };
  if (!captain) return ctrl;
  if (ball.owner === captain) {
    const dGoal = dist(captain.x, captain.y, goal.x, goal.y);
    if (dGoal < 250) {
      ctrl.shootPressed = true;
      return ctrl;
    }
    const ang = angleTo(captain.x, captain.y, goal.x, goal.y);
    ctrl.mx = Math.cos(ang);
    ctrl.my = Math.sin(ang);
    ctrl.sprint = true;
    return ctrl;
  }
  // Chase the ball, or the carrier if the other team has it.
  const tx = ball.owner ? ball.owner.x : ball.x;
  const ty = ball.owner ? ball.owner.y : ball.y;
  const d = dist(captain.x, captain.y, tx, ty);
  if (d > 12) {
    const ang = angleTo(captain.x, captain.y, tx, ty);
    ctrl.mx = Math.cos(ang);
    ctrl.my = Math.sin(ang);
    ctrl.sprint = d > 140;
  }
  return ctrl;
}

function runSteps(world, seconds, untilEvent) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = stepWorld(world, STEP, autopilot(world));
    if (untilEvent && events & untilEvent) return events;
  }
  return 0;
}

/**
 * Set `world` to the named scene (start, play, goal or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    world.phase = PHASE_PLAY;
    runSteps(world, PLAY_SECONDS, 0);
    return { screen: world.phase === PHASE_GOAL ? SCREEN_GOAL : SCREEN_PLAY };
  }
  if (name === 'goal') {
    world.phase = PHASE_PLAY;
    const events = runSteps(world, MATCH_CAP_SECONDS, EVENT_GOAL);
    if (events & EVENT_GOAL) {
      // Hold the celebration a beat so the banner and confetti are in full flight.
      runSteps(world, GOAL_HOLD_SECONDS, 0);
      return { screen: SCREEN_GOAL };
    }
    // No goal fell in the cap: fall back to a lively play frame.
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    world.phase = PHASE_PLAY;
    runSteps(world, MATCH_CAP_SECONDS, EVENT_END);
    // If the match is still running (a draw dragged into golden goal), keep playing
    // until the whistle, in short bursts.
    let guard = 0;
    while (world.phase !== PHASE_END && guard < 8) {
      runSteps(world, 30, EVENT_END);
      guard += 1;
    }
    return { screen: SCREEN_OVER };
  }
  // start: a few seconds of kick-off drift under the title screen, then the
  // clock and score go back to 0 — the title always opens on a fresh match.
  world.phase = PHASE_PLAY;
  runSteps(world, START_SECONDS, 0);
  world.phase = 'title';
  world.time = 0;
  world.score = { ember: 0, azure: 0 };
  world.confetti = [];
  return { screen: SCREEN_TITLE };
}

export function createShotWorld(seed, name) {
  const world = createWorld(seed);
  void clamp;
  const staged = stageShot(name, world);
  return { world, screen: staged.screen };
}

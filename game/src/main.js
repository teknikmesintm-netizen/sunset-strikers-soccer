// Sunset Strikers — boot and game loop.
// ?shot=start|play|goal|end&seed=N renders one deterministic scene and stops, for
// screenshots. Without a shot query it runs the playable game.

import { FIELD, STEP } from './config.js';
import { attachInput, consumeEdges, createInput, moveAxis } from './input.js';
import { EVENT_END, EVENT_GOAL, PHASE_END, PHASE_GOAL, PHASE_PLAY, PHASE_TITLE, createWorld, stepWorld } from './world.js';
import { SCREEN_GOAL, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, drawScene } from './render.js';
import { createShotWorld } from './shots.js';
import { playGoal, playKick, playWhistle } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

if (shotName) {
  // Screenshot mode: stage the scene, draw one frame, and stop. The scene is fully
  // deterministic from the seed, so the shot is a real render of the game's own code.
  const { world, screen } = createShotWorld(seed, shotName);
  drawScene(ctx, world, screen);
  document.title = `Sunset Strikers — ${shotName}`;
} else {
  const input = createInput();
  attachInput(input, window);
  const world = createWorld(7);
  let screen = SCREEN_TITLE;
  let acc = 0;
  let last = performance.now();
  let shotFlash = 0;

  function kickOff() {
    world.phase = PHASE_PLAY;
    screen = SCREEN_PLAY;
    playWhistle(false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    const ctrl = {
      mx: 0,
      my: 0,
      shootPressed: input.shootPressed,
      passPressed: input.passPressed,
      sprint: input.sprint,
    };
    const axis = moveAxis(input);
    ctrl.mx = axis.x;
    ctrl.my = axis.y;

    if (screen === SCREEN_TITLE) {
      if (input.startPressed) kickOff();
      world.crowdWave += dt;
    } else if (screen === SCREEN_OVER) {
      if (input.restartPressed) {
        const fresh = createWorld(7 + Math.floor(Math.random() * 1000));
        world.time = fresh.time;
        world.score = fresh.score;
        world.players = fresh.players;
        world.ball = fresh.ball;
        world.confetti = fresh.confetti;
        world.phase = PHASE_PLAY;
        world.overtime = false;
        screen = SCREEN_PLAY;
        playWhistle(false);
      }
      world.crowdWave += dt;
    } else {
      let steps = 0;
      while (acc >= STEP && steps < 5) {
        const hadOwner = world.ball.owner;
        const events = stepWorld(world, STEP, screen === SCREEN_PLAY ? ctrl : null);
        if (events & EVENT_GOAL) {
          screen = SCREEN_GOAL;
          playGoal();
        } else if (events & EVENT_END) {
          screen = SCREEN_OVER;
          playWhistle(true);
        }
        if (!hadOwner && world.ball.owner) {
          // A fresh touch: a soft kick sound when the captain takes it.
          if (world.ball.owner.team === 'ember' && world.ball.owner.number === 10) playKick(0.4);
        }
        acc -= STEP;
        steps += 1;
      }
      if (acc > STEP * 5) acc = 0;
      if (screen === SCREEN_GOAL && world.phase === PHASE_PLAY) screen = SCREEN_PLAY;
      if (world.phase === PHASE_END) screen = SCREEN_OVER;
      void shotFlash;
    }
    consumeEdges(input);
    drawScene(ctx, world, screen);
  }
  requestAnimationFrame(frame);
}

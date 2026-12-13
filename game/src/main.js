// Boot, input and the fixed-step loop. Keyboard and mouse both drive the same inputs:
// hold to charge and reel, press to strike, lean against the surge, click the panels.

import { STEP, VIEW } from './config.js';
import { World } from './world.js';
import { drawScene } from './render.js';
import { drawHud, hudButtons } from './hud.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const world = new World(seed);
window.__dawnwater = world; // for play-tests and screenshot staging checks
const sound = new SoundBank();

const keys = new Set();
let mouseHold = false;
let pressedQueued = false;
let actionQueued = null;
let aimX = VIEW.width * 0.65;

function queueAction(action) {
  actionQueued = action;
}

function press() {
  pressedQueued = true;
  sound.unlock();
  if (world.phase === 'title' || world.phase === 'dayend') queueAction('start');
}

const KEY_ACTIONS = {
  Digit1: 'spot:reeds', Digit2: 'spot:deep', Digit3: 'spot:pier',
  KeyQ: 'bait-prev', KeyE: 'bait-next', KeyB: 'shop', Escape: 'close', KeyR: 'restart',
};

addEventListener('keydown', (event) => {
  if (event.repeat) return;
  keys.add(event.code);
  sound.unlock();
  if (event.code === 'Space') { event.preventDefault(); press(); }
  if (event.code === 'KeyM') {
    const muted = sound.toggleMute();
    world.say(muted ? 'Sound off.' : 'Sound on.');
  }
  if (KEY_ACTIONS[event.code]) queueAction(KEY_ACTIONS[event.code]);
  if (event.code === 'Enter' && (world.phase === 'title' || world.phase === 'dayend')) queueAction('start');
});
addEventListener('keyup', (event) => keys.delete(event.code));

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * VIEW.width / rect.width,
    y: (event.clientY - rect.top) * VIEW.height / rect.height,
  };
}

canvas.addEventListener('mousemove', (event) => { aimX = canvasPoint(event).x; });
canvas.addEventListener('mousedown', (event) => {
  sound.unlock();
  const point = canvasPoint(event);
  const button = hudButtons(world).find((b) => point.x >= b.x && point.x <= b.x + b.w
    && point.y >= b.y && point.y <= b.y + b.h);
  if (button) { queueAction(button.action); return; }
  mouseHold = true;
  press();
});
addEventListener('mouseup', () => { mouseHold = false; });
canvas.addEventListener('touchstart', (event) => { event.preventDefault(); mouseHold = true; press(); }, { passive: false });
canvas.addEventListener('touchend', (event) => { event.preventDefault(); mouseHold = false; }, { passive: false });

function currentInput() {
  const input = {
    hold: keys.has('Space') || mouseHold,
    pressed: pressedQueued,
    lean: (keys.has('KeyA') || keys.has('ArrowLeft') ? -1 : 0)
      + (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0),
    action: actionQueued,
    aimX,
  };
  pressedQueued = false;
  actionQueued = null;
  return input;
}

function render() {
  drawScene(ctx, world);
  drawHud(ctx, world);
}

const shot = params.get('shot');
if (shot) {
  // Screenshot mode: the autopilot plays to the named moment, then the frame holds still.
  window.__shotReport = stageShot(shot, world);
  render();
  window.__shotReady = true;
} else {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    accumulator += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (accumulator >= STEP) {
      world.step(STEP, currentInput());
      accumulator -= STEP;
    }
    for (const event of world.events) sound.play(event);
    world.events.length = 0;
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

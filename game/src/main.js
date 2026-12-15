// Twin Lanterns — a spot-the-difference campaign across eight streets.
// Click (or keyboard-mark) a difference in either picture. Find them all
// before the lanterns burn down; mistakes cost time, hints cost score.

import { THEMES } from "./themes.js";
import { buildScene, drawScene, SCENE_W, SCENE_H } from "./scene.js";
import { makeDifferences } from "./differences.js";
import { makeRng, clamp, distance } from "./rng.js";
import {
  setMuted, isMuted, soundFind, soundMistake, soundHint,
  soundWin, soundLose, soundTick,
} from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = 1280;
const H = 720;
const PANEL_Y = 148;
const PANEL_X = [36, W - 36 - SCENE_W];
const INK = "#f6ead2";
const GOLD = "#ffd93d";
const CORAL = "#ff7e67";

const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");

const game = {
  state: "title", // title | playing | paused | levelDone | timeUp | campaignDone
  level: 0,
  theme: THEMES[0],
  left: [],
  right: [],
  diffs: [],
  timeLeft: 0,
  timeTotal: 1,
  score: 0,
  levelScore: 0,
  mistakes: 0,
  streak: 0,
  hints: 3,
  hintPulse: null,
  toast: "",
  toastUntil: 0,
  particles: [],
  wrongMarks: [],
  shake: 0,
  cursor: { panel: 0, x: SCENE_W / 2, y: SCENE_H / 2, visible: false },
  lastTickSecond: -1,
  startedAt: performance.now(),
  unlocked: loadUnlocked(),
};

function loadUnlocked() {
  try {
    return clamp(parseInt(localStorage.getItem("twin-lanterns-unlocked") || "1", 10) || 1, 1, THEMES.length);
  } catch {
    return THEMES.length;
  }
}

function saveUnlocked() {
  try {
    localStorage.setItem("twin-lanterns-unlocked", String(game.unlocked));
  } catch { /* private mode: progress simply does not persist */ }
}

function startLevel(index, seedOverride) {
  game.level = index;
  game.theme = THEMES[index];
  const seed = seedOverride ?? (1000 + index * 7919 + Math.floor(Math.random() * 100000));
  const rng = makeRng(seed);
  game.left = buildScene(game.theme, rng);
  const made = makeDifferences(game.theme, game.left, rng, game.theme.differences);
  game.right = made.right;
  game.diffs = made.diffs;
  game.timeTotal = game.theme.seconds;
  game.timeLeft = game.theme.seconds;
  game.levelScore = 0;
  game.mistakes = 0;
  game.streak = 0;
  game.hints = 3;
  game.hintPulse = null;
  game.particles = [];
  game.wrongMarks = [];
  game.lastTickSecond = -1;
  game.state = "playing";
  showToast(`${game.theme.name} — find ${game.diffs.length} differences`);
}

function remaining() {
  return game.diffs.filter((d) => !d.found).length;
}

function foundCount() {
  return game.diffs.length - remaining();
}

function showToast(text) {
  game.toast = text;
  game.toastUntil = performance.now() + 2600;
}

function burst(panelX, x, y, color) {
  for (let i = 0; i < 22; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = 40 + Math.random() * 130;
    game.particles.push({
      x: panelX + x, y: PANEL_Y + y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50,
      life: 0.75, maxLife: 0.75, color, r: 2 + Math.random() * 3,
    });
  }
}

function markAt(panel, x, y) {
  if (game.state !== "playing") return;
  const hit = game.diffs.find((d) => !d.found && distance(x, y, d.x, d.y) <= d.r + 8);
  if (hit) {
    hit.found = true;
    game.streak += 1;
    const gained = 100 + (game.streak - 1) * 25;
    game.levelScore += gained;
    game.score += gained;
    soundFind(game.streak);
    burst(PANEL_X[0], hit.x, hit.y, GOLD);
    burst(PANEL_X[1], hit.x, hit.y, GOLD);
    showToast(`Found — ${hit.label}. +${gained}${game.streak > 2 ? `  (streak x${game.streak})` : ""}`);
    if (remaining() === 0) finishLevel();
  } else {
    game.mistakes += 1;
    game.streak = 0;
    game.timeLeft = Math.max(0, game.timeLeft - 5);
    game.levelScore = Math.max(0, game.levelScore - 30);
    game.shake = 7;
    game.wrongMarks.push({ panel, x, y, until: performance.now() + 650 });
    soundMistake();
    showToast("Not a difference. −5 seconds.");
    if (game.timeLeft <= 0) timeUp();
  }
}

function useHint() {
  if (game.state !== "playing" || game.hints <= 0) return;
  const open = game.diffs.filter((d) => !d.found);
  if (!open.length) return;
  const target = open[Math.floor(Math.random() * open.length)];
  game.hints -= 1;
  game.levelScore = Math.max(0, game.levelScore - 50);
  game.hintPulse = { x: target.x, y: target.y, started: performance.now() };
  soundHint();
  showToast("A lantern flickers near one of them…");
}

function finishLevel() {
  const bonus = Math.round(game.timeLeft) * 5;
  game.levelScore += bonus;
  game.score += bonus;
  game.unlocked = Math.max(game.unlocked, Math.min(THEMES.length, game.level + 2));
  saveUnlocked();
  game.state = game.level === THEMES.length - 1 ? "campaignDone" : "levelDone";
  soundWin();
  showToast(`Street cleared. Time bonus +${bonus}.`);
}

function timeUp() {
  game.state = "timeUp";
  soundLose();
  showToast(`The lanterns burned down with ${remaining()} still hiding.`);
}

// ---- layout helpers -------------------------------------------------------

function panelAt(mx, my) {
  for (let p = 0; p < 2; p += 1) {
    if (mx >= PANEL_X[p] && mx <= PANEL_X[p] + SCENE_W
      && my >= PANEL_Y && my <= PANEL_Y + SCENE_H) {
      return { panel: p, x: mx - PANEL_X[p], y: my - PANEL_Y };
    }
  }
  return null;
}

const buttons = [
  { id: "hint", label: () => `Hint (${game.hints})`, x: 872, y: 640, w: 118, h: 44 },
  { id: "pause", label: () => (game.state === "paused" ? "Resume" : "Pause"), x: 1002, y: 640, w: 104, h: 44 },
  { id: "restart", label: () => "Restart", x: 1118, y: 640, w: 104, h: 44 },
];

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawButton(b) {
  ctx.fillStyle = "rgba(246,234,210,0.10)";
  roundRect(b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(246,234,210,0.45)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = "600 19px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(b.label(), b.x + b.w / 2, b.y + b.h / 2 + 1);
}

// ---- drawing --------------------------------------------------------------

function drawPanel(panel, objects, time) {
  const x = PANEL_X[panel];
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#000";
  roundRect(x, PANEL_Y, SCENE_W, SCENE_H, 16);
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(x, PANEL_Y, SCENE_W, SCENE_H, 16);
  ctx.clip();
  ctx.translate(x, PANEL_Y);
  drawScene(ctx, game.theme, objects, time);

  // Found markers: a gold ring in both pictures.
  game.diffs.filter((d) => d.found).forEach((d) => {
    const pulse = 1 + Math.sin(time * 3 + d.x) * 0.05;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(d.x, d.y, (d.r * 0.82 + 6) * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,217,61,0.35)";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(d.x, d.y, (d.r * 0.82 + 6) * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(d.x, d.y - (d.r * 0.82 + 6) * pulse, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Hint pulse: expanding rings around one unfound difference.
  if (game.hintPulse) {
    const age = (performance.now() - game.hintPulse.started) / 1000;
    if (age < 2.4) {
      for (let i = 0; i < 3; i += 1) {
        const t = ((age * 0.9 + i / 3) % 1);
        ctx.strokeStyle = `rgba(110,231,200,${0.85 * (1 - t)})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(game.hintPulse.x, game.hintPulse.y, 12 + t * 52, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // Wrong-click crosses.
  const now = performance.now();
  game.wrongMarks.filter((m) => m.panel === panel && m.until > now).forEach((m) => {
    ctx.strokeStyle = CORAL;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(m.x - 13, m.y - 13);
    ctx.lineTo(m.x + 13, m.y + 13);
    ctx.moveTo(m.x + 13, m.y - 13);
    ctx.lineTo(m.x - 13, m.y + 13);
    ctx.stroke();
  });

  // Keyboard crosshair.
  if (game.cursor.visible && game.cursor.panel === panel && game.state === "playing") {
    ctx.strokeStyle = "#6ee7c8";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(game.cursor.x, game.cursor.y, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(game.cursor.x - 25, game.cursor.y);
    ctx.lineTo(game.cursor.x - 10, game.cursor.y);
    ctx.moveTo(game.cursor.x + 10, game.cursor.y);
    ctx.lineTo(game.cursor.x + 25, game.cursor.y);
    ctx.moveTo(game.cursor.x, game.cursor.y - 25);
    ctx.lineTo(game.cursor.x, game.cursor.y - 10);
    ctx.moveTo(game.cursor.x, game.cursor.y + 10);
    ctx.lineTo(game.cursor.x, game.cursor.y + 25);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(246,234,210,0.5)";
  ctx.lineWidth = 2;
  roundRect(x, PANEL_Y, SCENE_W, SCENE_H, 16);
  ctx.stroke();
}

function drawHeader(time) {
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = INK;
  ctx.font = "700 30px Georgia, serif";
  ctx.fillText("Twin Lanterns", 36, 40);
  ctx.font = "italic 16px Georgia, serif";
  ctx.fillStyle = "rgba(246,234,210,0.75)";
  ctx.fillText(game.theme.tagline, 36, 70);

  // The counter the whole game hangs on.
  const left = remaining();
  ctx.save();
  ctx.fillStyle = "rgba(255,217,61,0.14)";
  roundRect(W / 2 - 128, 16, 256, 62, 31);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = "700 34px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(left === 1 ? "1 to find" : `${left} to find`, W / 2, 48);
  ctx.restore();

  ctx.textAlign = "right";
  ctx.fillStyle = INK;
  ctx.font = "700 24px Georgia, serif";
  ctx.fillText(`Score ${game.score}`, W - 36, 36);
  ctx.font = "16px Georgia, serif";
  ctx.fillStyle = "rgba(246,234,210,0.75)";
  ctx.fillText(`Street ${game.level + 1} of ${THEMES.length} · ${game.theme.name}`, W - 36, 64);

  // Timer bar.
  const frac = clamp(game.timeLeft / game.timeTotal, 0, 1);
  ctx.fillStyle = "rgba(246,234,210,0.14)";
  roundRect(36, 102, W - 72, 14, 7);
  ctx.fill();
  const urgent = game.timeLeft <= 20 && game.state === "playing";
  ctx.fillStyle = urgent && Math.sin(time * 8) > 0 ? CORAL : frac > 0.35 ? "#6ee7c8" : CORAL;
  if (frac > 0) {
    roundRect(36, 102, (W - 72) * frac, 14, 7);
    ctx.fill();
  }
  ctx.fillStyle = INK;
  ctx.font = "700 17px Georgia, serif";
  ctx.textAlign = "center";
  const secs = Math.max(0, Math.ceil(game.timeLeft));
  ctx.fillText(`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`, W / 2, 132);
}

function drawFooter() {
  // Found pips.
  const total = game.diffs.length;
  const startX = 36;
  for (let i = 0; i < total; i += 1) {
    const x = startX + i * 34;
    ctx.beginPath();
    ctx.arc(x + 12, 628, 11, 0, Math.PI * 2);
    if (i < foundCount()) {
      ctx.fillStyle = GOLD;
      ctx.fill();
      ctx.strokeStyle = "#8a6d1f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 6, 628);
      ctx.lineTo(x + 10, 633);
      ctx.lineTo(x + 18, 622);
      ctx.stroke();
    } else {
      ctx.strokeStyle = "rgba(246,234,210,0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(246,234,210,0.85)";
  ctx.font = "17px Georgia, serif";
  ctx.fillText(
    `${foundCount()} of ${total} found · mistakes ${game.mistakes}${game.streak > 1 ? ` · streak x${game.streak}` : ""}`,
    startX, 662,
  );
  ctx.font = "15px Georgia, serif";
  ctx.fillStyle = "rgba(246,234,210,0.6)";
  ctx.fillText("Click a difference in either picture · Arrows + Enter also mark · H hint · P pause · M mute", startX, 692);

  buttons.forEach(drawButton);

  if (performance.now() < game.toastUntil && game.toast) {
    ctx.font = "600 20px Georgia, serif";
    const w = ctx.measureText(game.toast).width + 44;
    ctx.fillStyle = "rgba(23,18,51,0.88)";
    roundRect(W / 2 - w / 2, 596, w, 40, 20);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,217,61,0.6)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.fillText(game.toast, W / 2, 617);
  }
}

function drawOverlay(title, lines, actionLabel) {
  ctx.fillStyle = "rgba(13,10,36,0.72)";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(29,23,69,0.96)";
  roundRect(W / 2 - 330, 168, 660, 384, 22);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = GOLD;
  ctx.font = "700 46px Georgia, serif";
  ctx.fillText(title, W / 2, 238);
  ctx.fillStyle = INK;
  ctx.font = "20px Georgia, serif";
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 302 + i * 34));
  // Action button.
  ctx.fillStyle = GOLD;
  roundRect(W / 2 - 150, 452, 300, 58, 29);
  ctx.fill();
  ctx.fillStyle = "#2b1d05";
  ctx.font = "700 24px Georgia, serif";
  ctx.fillText(actionLabel, W / 2, 482);
  return { x: W / 2 - 150, y: 452, w: 300, h: 58 };
}

let overlayButton = null;

function draw(time) {
  ctx.save();
  if (game.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
    game.shake *= 0.82;
  }
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#241a52");
  bg.addColorStop(1, "#171233");
  ctx.fillStyle = bg;
  ctx.fillRect(-12, -12, W + 24, H + 24);

  drawHeader(time);
  drawPanel(0, game.left, time);
  drawPanel(1, game.right, time);

  // Particles above both panels.
  game.particles.forEach((p) => {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  drawFooter();
  ctx.restore();

  overlayButton = null;
  if (game.state === "title") {
    overlayButton = drawOverlay("Twin Lanterns", [
      "Two pictures of the same little street.",
      "One of them is lying — in 5 places, then 6, then 12.",
      "Click a difference in either picture to ring it in gold.",
      "Mistakes burn 5 seconds. Hints cost 50. Streaks pay extra.",
      `Eight streets await · best unlocked: street ${game.unlocked}`,
    ], "Light the lanterns");
  } else if (game.state === "paused") {
    overlayButton = drawOverlay("Paused", [
      `${remaining()} differences still hiding on ${game.theme.name}.`,
      "The lanterns hold their breath.",
    ], "Keep looking");
  } else if (game.state === "levelDone") {
    overlayButton = drawOverlay("Street Cleared", [
      `Every lie on ${game.theme.name} found.`,
      `Level score ${game.levelScore} · mistakes ${game.mistakes}`,
      `Next: ${THEMES[game.level + 1].name} — ${THEMES[game.level + 1].differences} differences.`,
    ], "Next street");
  } else if (game.state === "timeUp") {
    overlayButton = drawOverlay("Out of Light", [
      `${remaining()} of ${game.diffs.length} differences were still hiding.`,
      "They are ringed in coral now — study them, then retry.",
    ], "Retry this street");
  } else if (game.state === "campaignDone") {
    overlayButton = drawOverlay("All Eight Streets", [
      "Every lantern honest, every cat accounted for.",
      `Final score ${game.score}.`,
      "The pictures agree at last. Almost suspiciously well.",
    ], "Play again");
  }

  if (game.state === "timeUp") {
    // Reveal the missed ones in coral over the dimmed panels.
    [0, 1].forEach((panel) => {
      game.diffs.filter((d) => !d.found).forEach((d) => {
        ctx.strokeStyle = CORAL;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(PANEL_X[panel] + d.x, PANEL_Y + d.y, d.r * 0.82 + 6, 0, Math.PI * 2);
        ctx.stroke();
      });
    });
  }
}

// ---- input ----------------------------------------------------------------

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w
    && point.y >= rect.y && point.y <= rect.y + rect.h;
}

canvas.addEventListener("pointerdown", (event) => {
  const point = canvasPoint(event);
  if (overlayButton && inside(point, overlayButton)) {
    if (game.state === "title") startLevel(0);
    else if (game.state === "paused") game.state = "playing";
    else if (game.state === "levelDone") startLevel(game.level + 1);
    else if (game.state === "timeUp") startLevel(game.level);
    else if (game.state === "campaignDone") { game.score = 0; startLevel(0); }
    return;
  }
  if (game.state === "playing" || game.state === "paused") {
    const hitButton = buttons.find((b) => inside(point, b));
    if (hitButton) {
      if (hitButton.id === "hint") useHint();
      if (hitButton.id === "pause") game.state = game.state === "paused" ? "playing" : "paused";
      if (hitButton.id === "restart") startLevel(game.level);
      return;
    }
  }
  const hit = panelAt(point.x, point.y);
  if (hit) markAt(hit.panel, hit.x, hit.y);
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "m") {
    setMuted(!isMuted());
    showToast(isMuted() ? "Sound off" : "Sound on");
    return;
  }
  if (game.state === "title" && (key === "enter" || key === " ")) {
    startLevel(0);
    return;
  }
  if (key === "p" && (game.state === "playing" || game.state === "paused")) {
    game.state = game.state === "paused" ? "playing" : "paused";
    return;
  }
  if (game.state !== "playing") {
    if (key === "enter" && game.state === "levelDone") startLevel(game.level + 1);
    if (key === "enter" && game.state === "timeUp") startLevel(game.level);
    if (key === "enter" && game.state === "campaignDone") { game.score = 0; startLevel(0); }
    return;
  }
  const step = event.shiftKey ? 26 : 11;
  if (key === "arrowleft") { game.cursor.x = clamp(game.cursor.x - step, 8, SCENE_W - 8); game.cursor.visible = true; }
  if (key === "arrowright") { game.cursor.x = clamp(game.cursor.x + step, 8, SCENE_W - 8); game.cursor.visible = true; }
  if (key === "arrowup") { game.cursor.y = clamp(game.cursor.y - step, 8, SCENE_H - 8); game.cursor.visible = true; }
  if (key === "arrowdown") { game.cursor.y = clamp(game.cursor.y + step, 8, SCENE_H - 8); game.cursor.visible = true; }
  if (key === "tab") {
    event.preventDefault();
    game.cursor.panel = 1 - game.cursor.panel;
    game.cursor.visible = true;
  }
  if (key === "enter" || key === " ") {
    event.preventDefault();
    markAt(game.cursor.panel, game.cursor.x, game.cursor.y);
  }
  if (key === "h") useHint();
  if (key === "r") startLevel(game.level);
});

// ---- main loop --------------------------------------------------------------

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const time = (now - game.startedAt) / 1000;

  if (game.state === "playing" && !shotMode) {
    game.timeLeft -= dt;
    const second = Math.ceil(game.timeLeft);
    if (second !== game.lastTickSecond) {
      game.lastTickSecond = second;
      if (second <= 10 && second > 0) soundTick();
    }
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      timeUp();
    }
  }
  game.particles = game.particles.filter((p) => (p.life -= dt) > 0);
  game.particles.forEach((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
  });

  draw(time);
  requestAnimationFrame(frame);
}

// Screenshot staging: deterministic scenes with some differences already
// ringed, so the cover shows the game mid-hunt exactly as players see it.
function stageShot(kind) {
  const setups = {
    cover: { level: 0, seed: 424242, found: 2, score: 225, timeLeft: 141 },
    play: { level: 4, seed: 777001, found: 4, score: 1180, timeLeft: 96 },
    hint: { level: 2, seed: 31337, found: 3, score: 640, timeLeft: 118 },
    win: { level: 1, seed: 20261215, found: 99, score: 1490, timeLeft: 63 },
  };
  const setup = setups[kind] || setups.cover;
  startLevel(setup.level, setup.seed);
  game.score = setup.score;
  game.timeLeft = setup.timeLeft;
  game.diffs.slice(0, setup.found).forEach((d) => { d.found = true; });
  game.streak = 3;
  if (kind === "hint") {
    const open = game.diffs.find((d) => !d.found);
    game.hintPulse = { x: open.x, y: open.y, started: performance.now() - 500 };
    game.hints = 2;
    showToast("A lantern flickers near one of them…");
  }
  if (kind === "win") {
    game.levelScore = 890;
    game.state = "levelDone";
  }
  if (kind === "cover" || kind === "play") {
    showToast(`Found — ${game.diffs[setup.found - 1].label}.`);
  }
}

if (shotMode) {
  stageShot(shotMode);
} else {
  startLevel(0, 424242);
  game.state = "title";
}
requestAnimationFrame(frame);

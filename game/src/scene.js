// The little street both pictures share. buildScene lays out ~70 small
// objects (houses, lanterns, cats, crates...) from a seed; drawScene paints
// them in a theme's palette. The right-hand picture is the same object list
// with a few mutations applied (see differences.js).

export const SCENE_W = 560;
export const SCENE_H = 440;

let nextId = 1;
function obj(kind, x, y, s, color, extra = {}) {
  return { id: nextId++, kind, x, y, s, color, flip: false, lit: true, label: "", ...extra };
}

export function buildScene(theme, rng) {
  nextId = 1;
  const items = [];
  const accent = () => rng.pick(theme.accent);
  const leaf = () => rng.pick(theme.foliage);

  // Sky furniture.
  for (let i = 0; i < 26; i += 1) {
    items.push(obj("star", rng.range(14, SCENE_W - 14), rng.range(12, 150), rng.range(0.5, 1.1), "#ffe9a8"));
  }
  items.push(obj(theme.celestial, rng.range(452, 512), rng.range(44, 66), 1, "#f7e3ac"));
  for (let i = 0; i < 4; i += 1) {
    items.push(obj("cloud", rng.range(50, SCENE_W - 60), rng.range(34, 104), rng.range(0.7, 1.25), "#ffffff"));
  }
  for (let i = 0; i < 5; i += 1) {
    items.push(obj("bird", rng.range(40, SCENE_W - 40), rng.range(46, 140), rng.range(0.7, 1.1), "#2e2a4a", { flip: rng.chance(0.5) }));
  }
  items.push(obj("balloon", rng.range(70, 150), rng.range(70, 110), 1, accent()));
  items.push(obj("kite", rng.range(360, 450), rng.range(60, 100), 1, accent(), { flip: rng.chance(0.5) }));

  // Lantern string sagging across the street.
  for (let i = 0; i < 9; i += 1) {
    const t = i / 8;
    const x = 34 + t * (SCENE_W - 68);
    const y = 96 + Math.sin(t * Math.PI) * 30;
    items.push(obj("lantern", x, y, rng.range(0.85, 1.05), theme.accent[i % theme.accent.length]));
  }

  // Houses along the back of the street, with lit windows and signs.
  const houseXs = [26, 142, 258, 374];
  const signWords = ["TEA", "BOOKS", "BAKERY", "INN", "TOYS", "CAFE", "FISH", "HATS"];
  houseXs.forEach((hx, hi) => {
    const w = rng.range(96, 108);
    const h = rng.range(118, 142);
    const baseY = 336;
    items.push(obj("house", hx + w / 2, baseY, 1, rng.pick(theme.roofs), {
      w, h, wall: theme.walls[hi % theme.walls.length], chimney: rng.chance(0.75),
    }));
    const cols = 2;
    const rows = 2;
    for (let cx = 0; cx < cols; cx += 1) {
      for (let cy = 0; cy < rows; cy += 1) {
        items.push(obj("window",
          hx + w * (0.28 + cx * 0.44),
          baseY - h + 34 + cy * 42,
          1, "#ffd93d", { lit: rng.chance(0.72) }));
      }
    }
    items.push(obj("door", hx + w / 2, baseY, 1, accent()));
    if (hi % 2 === 0) {
      items.push(obj("sign", hx + w / 2, baseY - h - 6, 1, accent(), { label: rng.pick(signWords) }));
    }
    items.push(obj("tree", hx - 8 + rng.range(-4, 4), baseY + 4, rng.range(0.85, 1.15), leaf()));
  });
  items.push(obj("tree", SCENE_W - 22, 340, 1.1, leaf()));

  // Street props in the foreground.
  items.push(obj("lamppost", 66, 402, 1, "#3a3358"));
  items.push(obj("lamppost", SCENE_W - 66, 402, 1, "#3a3358"));
  items.push(obj("cat", rng.range(150, 240), 398, 1, rng.pick(["#2e2a4a", "#8a5a3b", "#e8e2d4", "#c96f2e"]), { flip: rng.chance(0.5) }));
  items.push(obj("boat", rng.range(400, 480), 404, 0.9, accent(), { flip: rng.chance(0.5) }));
  for (let i = 0; i < 4; i += 1) {
    items.push(obj(rng.pick(["crate", "barrel"]), rng.range(30, SCENE_W - 30), rng.range(382, 414), rng.range(0.8, 1.1), rng.pick(["#a97c50", "#8a6642", "#b98d5e"])));
  }
  for (let i = 0; i < 7; i += 1) {
    items.push(obj("flower", rng.range(18, SCENE_W - 18), rng.range(356, 428), rng.range(0.7, 1.1), accent()));
  }
  for (let i = 0; i < 3; i += 1) {
    items.push(obj("mushroom", rng.range(24, SCENE_W - 24), rng.range(368, 420), rng.range(0.7, 1), accent()));
  }
  items.push(obj("umbrella", rng.range(270, 340), 392, 1, accent()));
  items.push(obj("bicycle", rng.range(90, 150), 406, 1, accent(), { flip: rng.chance(0.5) }));
  return items;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, theme, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  sky.addColorStop(0, theme.sky[0]);
  sky.addColorStop(0.55, theme.sky[1]);
  sky.addColorStop(1, theme.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  ctx.fillStyle = theme.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 268);
  for (let x = 0; x <= SCENE_W; x += 40) ctx.lineTo(x, 268 - Math.sin(x * 0.011 + 1.4) * 34);
  ctx.lineTo(SCENE_W, 340);
  ctx.lineTo(0, 340);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = theme.hill;
  ctx.beginPath();
  ctx.moveTo(0, 306);
  for (let x = 0; x <= SCENE_W; x += 40) ctx.lineTo(x, 306 - Math.sin(x * 0.014 + 4) * 20);
  ctx.lineTo(SCENE_W, 346);
  ctx.lineTo(0, 346);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = theme.ground;
  ctx.fillRect(0, 336, SCENE_W, SCENE_H - 336);
  ctx.fillStyle = theme.street;
  ctx.beginPath();
  ctx.moveTo(0, SCENE_H);
  ctx.lineTo(70, 352);
  ctx.lineTo(SCENE_W - 70, 352);
  ctx.lineTo(SCENE_W, SCENE_H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 14]);
  ctx.beginPath();
  ctx.moveTo(SCENE_W / 2, 356);
  ctx.lineTo(SCENE_W / 2, SCENE_H);
  ctx.stroke();
  ctx.setLineDash([]);

  // Puddle sheen / water strip along the very front.
  ctx.fillStyle = theme.water;
  ctx.globalAlpha = 0.35 + Math.sin(time * 1.6) * 0.06;
  ctx.fillRect(0, SCENE_H - 16, SCENE_W, 16);
  ctx.globalAlpha = 1;
}

const DRAW = {
  star(ctx, o, time) {
    const tw = 0.55 + 0.45 * Math.sin(time * 2.4 + o.x * 0.7 + o.y);
    ctx.save();
    ctx.globalAlpha = tw;
    ctx.fillStyle = o.color;
    ctx.translate(o.x, o.y);
    ctx.scale(o.s, o.s);
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const r = i % 2 === 0 ? 5 : 2;
      const a = (i / 8) * Math.PI * 2;
      ctx[i === 0 ? "moveTo" : "lineTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
  moon(ctx, o) {
    ctx.save();
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.arc(o.x, o.y, 24 * o.s, 0, Math.PI * 2);
    ctx.arc(o.x + 11 * o.s, o.y - 6 * o.s, 20 * o.s, 0, Math.PI * 2);
    ctx.fill("evenodd");
    ctx.restore();
  },
  sun(ctx, o, time) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.strokeStyle = "#ffd93d";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + time * 0.05;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
      ctx.lineTo(Math.cos(a) * 40, Math.sin(a) * 40);
      ctx.stroke();
    }
    ctx.fillStyle = "#ffe74c";
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4b942";
    ctx.beginPath();
    ctx.arc(-8, -4, 3, 0, Math.PI * 2);
    ctx.arc(8, -4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f4b942";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 3, 9, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  },
  cloud(ctx, o, time) {
    ctx.save();
    ctx.translate(o.x + Math.sin(time * 0.12 + o.y) * 6, o.y);
    ctx.scale(o.s, o.s);
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = o.color;
    [[0, 0, 26], [-24, 6, 18], [24, 6, 20], [2, -12, 20]].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  },
  bird(ctx, o, time) {
    const flap = Math.sin(time * 6 + o.x) * 4;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale((o.flip ? -1 : 1) * o.s, o.s);
    ctx.strokeStyle = o.color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-13, flap);
    ctx.quadraticCurveTo(-5, -6, 0, 0);
    ctx.quadraticCurveTo(5, -6, 13, flap);
    ctx.stroke();
    ctx.restore();
  },
  balloon(ctx, o, time) {
    ctx.save();
    ctx.translate(o.x, o.y + Math.sin(time * 0.9 + o.x) * 4);
    ctx.scale(o.s, o.s);
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.ellipse(-6, -8, 5, 8, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(40,30,60,0.7)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 21);
    ctx.quadraticCurveTo(6, 34, 0, 48);
    ctx.stroke();
    ctx.restore();
  },
  kite(ctx, o, time) {
    ctx.save();
    ctx.translate(o.x, o.y + Math.sin(time * 1.1 + o.y) * 5);
    ctx.scale((o.flip ? -1 : 1) * o.s, o.s);
    ctx.rotate(0.18);
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(16, 0);
    ctx.lineTo(0, 28);
    ctx.lineTo(-16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(16, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(40,30,60,0.65)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 28);
    ctx.quadraticCurveTo(-12, 48, -4, 66);
    ctx.stroke();
    ctx.restore();
  },
  lantern(ctx, o, time) {
    const sway = Math.sin(time * 1.4 + o.x * 0.05) * 2.5;
    ctx.save();
    ctx.translate(o.x + sway, o.y);
    ctx.scale(o.s, o.s);
    if (o.lit) {
      const glow = ctx.createRadialGradient(0, 8, 2, 0, 8, 30);
      glow.addColorStop(0, "rgba(255,214,120,0.55)");
      glow.addColorStop(1, "rgba(255,214,120,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 8, 30, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(30,24,52,0.8)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, -4);
    ctx.stroke();
    ctx.fillStyle = o.lit ? o.color : "#6b6480";
    ctx.beginPath();
    ctx.ellipse(0, 8, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(60,30,20,0.35)";
    ctx.lineWidth = 1.2;
    [-6, 0, 6].forEach((dx) => {
      ctx.beginPath();
      ctx.moveTo(dx, -3);
      ctx.quadraticCurveTo(dx * 1.5, 8, dx, 19);
      ctx.stroke();
    });
    ctx.fillStyle = "#3a2c20";
    ctx.fillRect(-5, -6, 10, 3);
    ctx.fillRect(-5, 19, 10, 3);
    ctx.restore();
  },
  house(ctx, o) {
    const w = o.w * o.s;
    const h = o.h * o.s;
    const x = o.x - w / 2;
    const y = o.y - h;
    ctx.save();
    ctx.fillStyle = o.wall;
    ctx.fillRect(x, y + 22, w, h - 22);
    ctx.fillStyle = "rgba(0,0,0,0.10)";
    ctx.fillRect(x, o.y - 8, w, 8);
    if (o.chimney) {
      ctx.fillStyle = "#8a5a4a";
      ctx.fillRect(x + w - 26, y - 16, 13, 30);
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.arc(x + w - 19, y - 24, 6, 0, Math.PI * 2);
      ctx.arc(x + w - 13, y - 34, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 26);
    ctx.lineTo(o.x, y - 8);
    ctx.lineTo(x + w + 9, y + 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.20)";
    ctx.beginPath();
    ctx.moveTo(o.x, y - 8);
    ctx.lineTo(x + w + 9, y + 26);
    ctx.lineTo(o.x, y + 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
  window(ctx, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(o.s, o.s);
    ctx.fillStyle = "#5d4a3a";
    rr(ctx, -11, -14, 22, 28, 3);
    ctx.fill();
    ctx.fillStyle = o.lit ? o.color : "#39415e";
    rr(ctx, -8, -11, 16, 22, 2);
    ctx.fill();
    if (o.lit) {
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.fillRect(-6, -9, 5, 9);
    }
    ctx.strokeStyle = "#5d4a3a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(0, 11);
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.stroke();
    ctx.restore();
  },
  door(ctx, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(o.s, o.s);
    ctx.fillStyle = o.color;
    rr(ctx, -13, -42, 26, 42, 9);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    rr(ctx, -9, -36, 18, 14, 5);
    ctx.fill();
    ctx.fillStyle = "#3a2c20";
    ctx.beginPath();
    ctx.arc(7, -18, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
  sign(ctx, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(o.s, o.s);
    ctx.fillStyle = "#4a3826";
    rr(ctx, -34, -13, 68, 26, 6);
    ctx.fill();
    ctx.strokeStyle = o.color;
    ctx.lineWidth = 2.4;
    rr(ctx, -30, -9, 60, 18, 4);
    ctx.stroke();
    ctx.fillStyle = "#f7ead2";
    ctx.font = "bold 13px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(o.label, 0, 1);
    ctx.restore();
  },
  tree(ctx, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(o.s, o.s);
    ctx.fillStyle = "#5d4030";
    ctx.fillRect(-4, -34, 8, 34);
    ctx.fillStyle = o.color;
    [[0, -62, 30], [-22, -42, 21], [22, -42, 21], [0, -38, 24]].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.arc(-10, -70, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
  lamppost(ctx, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(o.s, o.s);
    if (o.lit) {
      const glow = ctx.createRadialGradient(0, -72, 2, 0, -72, 42);
      glow.addColorStop(0, "rgba(255,222,140,0.6)");
      glow.addColorStop(1, "rgba(255,222,140,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -72, 42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = o.color;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -64);
    ctx.stroke();
    ctx.fillStyle = o.lit ? "#ffe9a8" : "#6b6480";
    ctx.beginPath();
    ctx.arc(0, -72, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = o.color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-12, -80);
    ctx.lineTo(0, -90);
    ctx.lineTo(12, -80);
    ctx.stroke();
    ctx.restore();
  },
  cat(ctx, o, time) {
    const tail = Math.sin(time * 2 + o.x) * 5;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale((o.flip ? -1 : 1) * o.s, o.s);
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.ellipse(0, -11, 17, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(15, -20, 9.5, 0, Math.PI * 2);
    ctx.fill();
    [[8, -27], [20, -27]].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.moveTo(x - 4, y + 3);
      ctx.lineTo(x, y - 6);
      ctx.lineTo(x + 5, y + 3);
      ctx.closePath();
      ctx.fill();
    });
    ctx.strokeStyle = o.color;
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-15, -14);
    ctx.quadraticCurveTo(-27, -22 + tail, -24, -36 + tail);
    ctx.stroke();
    ctx.fillStyle = "#ffd93d";
    ctx.beginPath();
    ctx.arc(18, -21, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
  boat(ctx, o, time) {
    ctx.save();
    ctx.translate(o.x, o.y + Math.sin(time * 1.3 + o.x) * 2);
    ctx.scale((o.flip ? -1 : 1) * o.s, o.s);
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(-34, -8);
    ctx.lineTo(34, -8);
    ctx.lineTo(24, 8);
    ctx.lineTo(-24, 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#5d4030";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, -46);
    ctx.stroke();
    ctx.fillStyle = "#fdf6e3";
    ctx.beginPath();
    ctx.moveTo(2, -45);
    ctx.lineTo(2, -12);
    ctx.lineTo(26, -12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.beginPath();
    ctx.moveTo(-2, -40);
    ctx.lineTo(-2, -12);
    ctx.lineTo(-19, -12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
  crate(ctx, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(o.s, o.s);
    ctx.fillStyle = o.color;
    ctx.fillRect(-16, -30, 32, 30);
    ctx.strokeStyle = "rgba(70,45,25,0.75)";
    ctx.lineWidth = 2.6;
    ctx.strokeRect(-16, -30, 32, 30);
    ctx.beginPath();
    ctx.moveTo(-16, -30);
    ctx.lineTo(16, 0);
    ctx.moveTo(16, -30);
    ctx.lineTo(-16, 0);
    ctx.stroke();
    ctx.restore();
  },
  barrel(ctx, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(o.s, o.s);
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(-13, -34);
    ctx.quadraticCurveTo(-18, -17, -13, 0);
    ctx.lineTo(13, 0);
    ctx.quadraticCurveTo(18, -17, 13, -34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(60,40,25,0.8)";
    ctx.lineWidth = 3;
    [-27, -8].forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(-15, y);
      ctx.quadraticCurveTo(0, y + 3, 15, y);
      ctx.stroke();
    });
    ctx.restore();
  },
  flower(ctx, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(o.s, o.s);
    ctx.strokeStyle = "#2f7d44";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -14);
    ctx.stroke();
    ctx.fillStyle = o.color;
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 6, -18 + Math.sin(a) * 6, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fff3b0";
    ctx.beginPath();
    ctx.arc(0, -18, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
  mushroom(ctx, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(o.s, o.s);
    ctx.fillStyle = "#f2e6cf";
    rr(ctx, -5, -14, 10, 14, 4);
    ctx.fill();
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.arc(0, -13, 15, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    [[-7, -20, 3], [4, -25, 2.6], [9, -17, 2.2]].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  },
  umbrella(ctx, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(o.s, o.s);
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.arc(0, -26, 34, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.beginPath();
    ctx.moveTo(0, -60);
    ctx.lineTo(12, -26);
    ctx.lineTo(-12, -26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#4a3826";
    ctx.lineWidth = 3.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -60);
    ctx.lineTo(0, 0);
    ctx.quadraticCurveTo(0, 8, 9, 6);
    ctx.stroke();
    ctx.restore();
  },
  bicycle(ctx, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale((o.flip ? -1 : 1) * o.s, o.s);
    ctx.strokeStyle = "#33304f";
    ctx.lineWidth = 2.8;
    [-22, 22].forEach((x) => {
      ctx.beginPath();
      ctx.arc(x, -13, 13, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.strokeStyle = o.color;
    ctx.lineWidth = 3.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-22, -13);
    ctx.lineTo(-6, -32);
    ctx.lineTo(14, -32);
    ctx.lineTo(22, -13);
    ctx.moveTo(-6, -32);
    ctx.lineTo(2, -13);
    ctx.lineTo(14, -32);
    ctx.moveTo(-12, -36);
    ctx.lineTo(-2, -36);
    ctx.moveTo(14, -32);
    ctx.lineTo(18, -40);
    ctx.stroke();
    ctx.restore();
  },
};

export const HIT_RADIUS = {
  star: 20, moon: 34, sun: 40, cloud: 42, bird: 26, balloon: 32, kite: 36,
  lantern: 28, house: 58, window: 26, door: 32, sign: 42, tree: 46,
  lamppost: 36, cat: 34, boat: 44, crate: 30, barrel: 30, flower: 24,
  mushroom: 26, umbrella: 40, bicycle: 40,
};

function drawWeather(ctx, theme, time) {
  const kind = theme.weather;
  if (kind === "clear") return;
  ctx.save();
  for (let i = 0; i < 70; i += 1) {
    const seed = i * 137.5;
    const speed = kind === "rain" ? 340 : kind === "fireflies" ? 14 : 46;
    const x = ((seed * 7.3) % SCENE_W) + Math.sin(time * 0.8 + i) * (kind === "fireflies" ? 22 : 9);
    const y = ((seed + time * speed) % (SCENE_H + 30)) - 15;
    if (kind === "rain") {
      ctx.strokeStyle = "rgba(200,220,245,0.55)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 15);
      ctx.stroke();
    } else if (kind === "fireflies") {
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.7 + i * 2.1));
      ctx.globalAlpha = glow;
      ctx.fillStyle = "#ffe98a";
      ctx.beginPath();
      ctx.arc(x, 200 + ((seed * 3.1) % 210) + Math.sin(time + i) * 12, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = kind === "snow" ? "rgba(255,255,255,0.9)"
        : kind === "leaves" ? "rgba(232,140,60,0.85)" : "rgba(255,183,213,0.85)";
      ctx.beginPath();
      ctx.ellipse(x, y, kind === "snow" ? 2.6 : 4.4, kind === "snow" ? 2.6 : 2.6, time + i, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawScene(ctx, theme, objects, time) {
  drawBackground(ctx, theme, time);
  // Lantern string wire behind the lanterns.
  ctx.strokeStyle = "rgba(30,24,52,0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 24; i += 1) {
    const t = i / 24;
    const x = 34 + t * (SCENE_W - 68);
    const y = 82 + Math.sin(t * Math.PI) * 30;
    ctx[i === 0 ? "moveTo" : "lineTo"](x, y);
  }
  ctx.stroke();

  const order = ["star", "moon", "sun", "cloud", "bird", "balloon", "kite",
    "house", "window", "door", "sign", "tree", "lantern", "lamppost",
    "crate", "barrel", "boat", "umbrella", "bicycle", "cat", "flower", "mushroom"];
  const rank = (o) => order.indexOf(o.kind);
  objects.slice().sort((a, b) => rank(a) - rank(b)).forEach((o) => {
    const draw = DRAW[o.kind];
    if (draw) draw(ctx, o, time);
  });
  drawWeather(ctx, theme, time);
}

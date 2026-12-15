// Choosing and applying the lies. Each difference mutates one object in
// the right-hand picture: recolored, vanished, appeared, resized, flipped,
// nudged, relit or renamed. Targets are kept apart so finds never overlap.

import { HIT_RADIUS, SCENE_W } from "./scene.js";
import { distance } from "./rng.js";

const MUTATIONS = {
  star: ["vanish", "recolor"],
  moon: ["recolor", "resize"],
  sun: ["resize", "recolor"],
  cloud: ["vanish", "resize", "move"],
  bird: ["vanish", "flip", "move"],
  balloon: ["recolor", "vanish", "resize"],
  kite: ["recolor", "flip", "vanish"],
  lantern: ["recolor", "relit", "vanish"],
  house: ["recolor"],
  window: ["relit"],
  door: ["recolor"],
  sign: ["rename", "recolor"],
  tree: ["recolor", "resize"],
  lamppost: ["relit"],
  cat: ["flip", "recolor", "move"],
  boat: ["recolor", "flip"],
  crate: ["vanish", "move"],
  barrel: ["vanish", "recolor"],
  flower: ["recolor", "vanish"],
  mushroom: ["recolor", "resize", "vanish"],
  umbrella: ["recolor", "vanish"],
  bicycle: ["recolor", "flip"],
};

const NAMES = {
  star: "a star", moon: "the moon", sun: "the sun", cloud: "a cloud",
  bird: "a bird", balloon: "the balloon", kite: "the kite",
  lantern: "a lantern", house: "a rooftop", window: "a window",
  door: "a door", sign: "the sign", tree: "a tree", lamppost: "a lamp",
  cat: "the cat", boat: "the boat", crate: "a crate", barrel: "a barrel",
  flower: "a flower", mushroom: "a mushroom", umbrella: "the umbrella",
  bicycle: "the bicycle",
};

const VERBS = {
  recolor: "changed colour",
  vanish: "is missing",
  appear: "appeared from nowhere",
  resize: "grew",
  flip: "turned around",
  move: "wandered off",
  relit: "switched its light",
  rename: "says something else",
};

const SIGN_WORDS = ["TEA", "BOOKS", "BAKERY", "INN", "TOYS", "CAFE", "FISH", "HATS", "SOUP", "MAPS"];

function anchorOf(o) {
  // Where the marker ring sits for each kind (rough visual centre).
  const dy = {
    house: -70, tree: -52, lamppost: -52, door: -22, crate: -16, barrel: -18,
    cat: -16, boat: -18, umbrella: -34, bicycle: -22, flower: -14,
    mushroom: -14, lantern: 6,
  }[o.kind] || 0;
  return { x: o.x, y: o.y + dy };
}

export function makeDifferences(theme, objects, rng, count) {
  const right = objects.map((o) => ({ ...o }));
  const byId = new Map(right.map((o) => [o.id, o]));
  const pool = rng.shuffle(objects.filter((o) => MUTATIONS[o.kind]));
  const diffs = [];

  for (const target of pool) {
    if (diffs.length >= count) break;
    const anchor = anchorOf(target);
    if (diffs.some((d) => distance(d.x, d.y, anchor.x, anchor.y) < 78)) continue;
    // One difference per house keeps the hunt fair and spread out.
    if (["window", "door", "sign", "house"].includes(target.kind)
      && diffs.some((d) => Math.abs(d.x - anchor.x) < 60 && d.y > 150)) continue;

    const mutation = rng.pick(MUTATIONS[target.kind]);
    const twin = byId.get(target.id);
    let { x, y } = anchor;

    if (mutation === "recolor") {
      const choices = [...theme.accent, ...theme.roofs, ...theme.foliage]
        .filter((c) => c !== target.color);
      twin.color = rng.pick(choices);
      if (target.kind === "tree") twin.color = rng.pick(theme.foliage.filter((c) => c !== target.color));
      if (target.kind === "house") twin.color = rng.pick(theme.roofs.filter((c) => c !== target.color));
    } else if (mutation === "vanish") {
      right.splice(right.indexOf(twin), 1);
    } else if (mutation === "resize") {
      twin.s = target.s * rng.pick([1.38, 0.68]);
    } else if (mutation === "flip") {
      twin.flip = !target.flip;
    } else if (mutation === "move") {
      const dx = rng.pick([-26, 26]);
      twin.x = Math.max(24, Math.min(SCENE_W - 24, target.x + dx));
      x = (target.x + twin.x) / 2;
    } else if (mutation === "relit") {
      twin.lit = !target.lit;
    } else if (mutation === "rename") {
      twin.label = rng.pick(SIGN_WORDS.filter((w) => w !== target.label));
    }

    diffs.push({
      id: target.id,
      kind: target.kind,
      mutation,
      x,
      y,
      r: HIT_RADIUS[target.kind] || 30,
      found: false,
      label: `${NAMES[target.kind]} ${VERBS[mutation]}`,
    });
  }

  // If spacing starved us, top up with an appeared object or two.
  let guard = 0;
  while (diffs.length < count && guard < 40) {
    guard += 1;
    const kind = rng.pick(["flower", "mushroom", "bird", "star", "lantern"]);
    const extra = {
      id: 9000 + guard, kind,
      x: rng.range(40, SCENE_W - 40),
      y: kind === "bird" || kind === "star" ? rng.range(40, 130)
        : kind === "lantern" ? rng.range(100, 140) : rng.range(380, 420),
      s: 1, color: rng.pick(theme.accent), flip: false, lit: true, label: "",
    };
    const anchor = anchorOf(extra);
    if (diffs.some((d) => distance(d.x, d.y, anchor.x, anchor.y) < 78)) continue;
    right.push(extra);
    diffs.push({
      id: extra.id, kind, mutation: "appear",
      x: anchor.x, y: anchor.y, r: HIT_RADIUS[kind] || 30,
      found: false, label: `${NAMES[kind]} ${VERBS.appear}`,
    });
  }

  return { right, diffs };
}

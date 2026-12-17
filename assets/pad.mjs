/* Gzowo Labs launch site: Starship on its booster, the mount, the tower, the catch arms and the crew arm, kept together as one place on the plot.
   Every part is placed in the site's own units, so the flight only has to move the ship, the booster and the arms. */

import { PAD, SPRITES } from "/assets/scene.mjs";

const img = (n, cls = "") => { const i = new Image(); i.src = `/assets/map/${n}.webp`; i.alt = ""; i.draggable = false; i.decoding = "async"; i.className = "pt " + cls; return i; };
export function createPad(spot) {
  const box = document.createElement("span"); box.className = "pad"; spot.prepend(box);
  const E = { gantry: img("gantry"), back: img("stick", "dim"), olm: img("olm"), booster: img("booster"), ship: img("ship"), rim: img("olm", "rim2"), front: img("stick"), carm: img("carm") };
  box.append(...Object.values(E));
  let g = null;
  const R = { booster: 0, bx: 0, bt: 0, ship: 0, sx: 0, st: 0, arms: PAD.arms, open: 1, crew: 1 };
  const base = (el, x, h, w, hh) => { const s = g.pad.s; el.style.left = x * s + "px"; el.style.bottom = h * s + "px"; el.style.width = w * s + "px"; el.style.height = hh * s + "px"; };
  /* moves: heights above their seat in units, sideways in units, tilt in degrees, arms 0 closed .. 1 open, crew arm 1 out .. 0 swung away */
  function draw() {
    const s = g.pad.s;
    E.booster.style.transform = `translate(${R.bx * s}px,${-R.booster * s}px) rotate(${R.bt}deg)`;
    E.ship.style.transform = `translate(${R.sx * s}px,${-R.ship * s}px) rotate(${R.st}deg)`;
    const y = -(R.arms - PAD.arms) * s;
    E.front.style.transform = `translateY(${y + (3 + R.open * 13) * s}px) rotate(${-R.open * 5}deg)`;
    E.back.style.transform = `translateY(${y - (3 + R.open * 9) * s}px) rotate(${R.open * 4}deg)`;
    E.carm.style.transform = `scaleX(${0.16 + 0.84 * R.crew})`;
  }
  return {
    E, R, box, draw,
    reset() { Object.assign(R, { booster: 0, bx: 0, bt: 0, ship: 0, sx: 0, st: 0, arms: PAD.arms, open: 1, crew: 1 }); draw(); },
    layout(geo) {
      g = geo; const P = PAD, B = SPRITES.booster, S = SPRITES.ship, bw = (P.booster * B.w) / B.h, sw = (P.ship * S.w) / S.h;
      base(E.gantry, 0.3445 * P.w, 0, 125, 520); base(E.olm, -8, -10, 85, 79); base(E.rim, -8, -10, 85, 79); base(E.carm, 0.0182 * P.w, 406.5, 0.566 * P.w, 38);
      base(E.booster, P.cx - bw * 0.5025, P.seat, bw, P.booster); base(E.ship, P.cx - sw * 0.511, P.seat + P.booster - P.dock, sw, P.ship);
      base(E.front, 4, P.arms, 118, 26); base(E.back, 4, P.arms, 118, 26); draw();
    },
  };
}

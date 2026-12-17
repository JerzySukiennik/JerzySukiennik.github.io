/* Gzowo Labs sprites: the baked characters. One element shows one frame of a sheet, scaled from art pixels to the plot. */

let meta = null;
const act = () => meta || (meta = fetch("/assets/act/act.json").then((r) => r.json()));
export async function sheet(name) { const [m] = await Promise.all([act(), (() => { const i = new Image(); i.src = `/assets/act/${name}.webp`; return i.decode(); })()]); return { name, ...m[name] }; }

export class Sprite {
  constructor(S, host, cls = "") { this.S = S; this.el = document.createElement("i"); this.el.className = "act " + cls; this.el.style.backgroundImage = `url(/assets/act/${S.name}.webp)`; host.append(this.el); this.k = 1; this.anim = ""; this.t = 0; this.x = this.y = 0; this.fps = 14; this.z = null; }
  scale(k) { this.k = k; this.el.style.backgroundSize = `${this.S.w * k}px ${this.S.h * k}px`; this.shape(); }
  play(n, fps, loop = true) { if (fps) this.fps = fps; this.loop = loop; if (this.anim === n || !this.S.a[n]) return this; this.anim = n; this.t = 0; this.shown = -1; this.shape(); return this; }
  shape() { const a = this.S.a[this.anim]; if (!a) return; this.a = a; this.el.style.width = a.w * this.k + "px"; this.el.style.height = a.h * this.k + "px"; this.shown = -1; this.draw(); if (this.placed) this.at(this.x, this.y, this.z); }
  step(dt) { this.t += dt * this.fps; this.draw(); }
  get frame() { const n = this.a ? this.a.n : 1; return this.loop === false ? Math.min(n - 1, Math.floor(this.t)) : Math.floor(this.t) % n; }
  get ended() { return this.loop === false && this.a && this.t >= this.a.n; }
  draw() { if (!this.a) return; const f = this.frame; if (f === this.shown) return; this.shown = f; this.el.style.backgroundPosition = `${-f * this.a.w * this.k}px ${-this.a.y * this.k}px`; }
  at(x, y, z) { this.placed = true; this.x = x; this.y = y; if (this.a) this.el.style.transform = `translate(${(x - this.a.ax * this.k).toFixed(1)}px,${(y - this.a.ay * this.k).toFixed(1)}px)`; const q = Math.round(z ?? y); if (q !== this.z) { this.z = q; this.el.style.zIndex = q; } }
  remove() { this.el.remove(); }
}

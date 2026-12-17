/* Gzowo Labs film player: one set of controls, used on the billboard itself and on the big screen. */

import { icon } from "/assets/views.mjs";

const P = { play: "M3 1h2v1h2v1h2v1h2v1h2v2h-2v1h-2v1h-2v1h-2v1h-2z", pause: "M2 1h4v10h-4zM8 1h4v10h-4z", big: "M1 1h5v2h-3v3h-2zM8 1h5v5h-2v-3h-3zM1 8h2v3h3v2h-5zM11 8h2v5h-5v-2h3z", next: "M1 1h2v1h2v1h2v1h1v-3h2v10h-2v-3h-1v1h-2v1h-2v1h-2z", loud: "M1 5h2v-1h1v-1h1v-1h2v10h-2v-1h-1v-1h-1v-1h-2zM9 4h1v1h1v4h-1v1h-1v-2h1v-2h-1zM12 2h1v1h1v8h-1v1h-1v-2h1v-6h-1z", mute: "M1 5h2v-1h1v-1h1v-1h2v10h-2v-1h-1v-1h-1v-1h-2zM9 5h1v1h1v-1h1v1h-1v1h1v1h-1v-1h-1v1h-1v-1h1v-1h-1z" };
const svg = (n) => `<svg viewBox="0 0 14 14" width="100%" height="100%" shape-rendering="crispEdges" aria-hidden="true"><path d="${P[n]}" fill="currentColor"/></svg>`;
const mmss = (s) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

/* o: { small, onOpen, onNext, label() } */
export function controls(video, host, o = {}) {
  const c = document.createElement("span"); c.className = "pl" + (o.small ? " pl-s" : "");
  const b = (k, name) => `<button type="button" data-pl="${k}" aria-label="${name}">${svg(k === "toggle" ? "play" : k === "mute" ? "loud" : k)}</button>`;
  c.innerHTML = o.small ? `${b("toggle", "Play or pause")}${b("big", "Open on the big screen")}<span class="pl-l"></span><span class="pl-bar"><i></i></span>` : `${b("toggle", "Play or pause")}${b("next", "Next film")}<input class="pl-seek" type="range" min="0" max="1000" value="0" aria-label="Position"><span class="pl-t">0:00</span>${b("mute", "Sound")}${b("big", "Full screen")}`;
  host.append(c);
  const q = (s) => c.querySelector(s), tog = q('[data-pl="toggle"]'), bar = q(".pl-bar i"), seek = q(".pl-seek"), time = q(".pl-t"), lab = q(".pl-l"); let drag = false;
  const state = () => { tog.innerHTML = svg(video.paused ? "play" : "pause"); tog.setAttribute("aria-label", video.paused ? "Play" : "Pause"); c.classList.toggle("is-paused", video.paused); };
  const run = () => { const u = video.duration ? video.currentTime / video.duration : 0; if (bar) bar.style.transform = `scaleX(${u})`; if (seek && !drag) { seek.value = u * 1000; seek.style.setProperty("--u", u * 100 + "%"); } if (time) time.textContent = `${mmss(video.currentTime)} / ${mmss(video.duration)}`; if (lab && o.label) { const t = o.label(); if (lab.textContent !== t) lab.textContent = t; } };
  ["play", "pause"].forEach((e) => video.addEventListener(e, state)); video.addEventListener("timeupdate", run); video.addEventListener("loadedmetadata", run); state();
  const toggle = () => { if (video.paused) { video.dataset.held = ""; video.play().catch(() => {}); } else { video.dataset.held = "1"; video.pause(); } };
  c.addEventListener("click", (e) => {
    const k = e.target.closest("[data-pl]"); if (!k) return; e.preventDefault();
    if (k.dataset.pl === "toggle") toggle(); else if (k.dataset.pl === "next") o.onNext(); else if (k.dataset.pl === "mute") { video.muted = !video.muted; k.innerHTML = svg(video.muted ? "mute" : "loud"); }
    else if (o.onOpen) { e.stopPropagation(); o.onOpen(); } else if (document.fullscreenElement) document.exitFullscreen(); else if (host.requestFullscreen) host.requestFullscreen().catch(() => {}); else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
  });
  if (seek) { seek.addEventListener("input", () => { drag = true; seek.style.setProperty("--u", seek.value / 10 + "%"); if (video.duration) video.currentTime = (seek.value / 1000) * video.duration; }); seek.addEventListener("change", () => { drag = false; }); video.addEventListener("click", toggle); }
  return { toggle };
}

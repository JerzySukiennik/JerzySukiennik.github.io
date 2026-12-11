/* Planet Gzowo 3D wall: the round brick wall as an object you turn with the mouse or a finger. Three shapes to compare: a globe,
   a two-sided coin with a brick rim and a drum. The paint comes from the real wall. Drawn only while it moves. */

import * as THREE from "three";

export const SHAPES = [["flat", "Flat"], ["globe", "Globe"], ["coin", "Coin"], ["drum", "Drum"]];

export function createOrb(host, { texture }) {
  const cv = document.createElement("canvas");
  cv.className = "pl-orb";
  cv.setAttribute("aria-hidden", "true");
  host.append(cv);
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
  cam.position.set(0, 0, 4);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3046, 1.5));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.1);
  sun.position.set(-2, 2.4, 3);
  scene.add(sun);
  const pivot = new THREE.Group();
  scene.add(pivot);
  const tex = new THREE.CanvasTexture(texture());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  let maps = [tex];
  const copy = (f) => { const t = tex.clone(); f(t); t.needsUpdate = true; maps.push(t); return t; };
  const rimTex = brickStrip();
  let shape = "flat", mesh = null, size = 0, raf = 0, vx = 0, vy = 0, last = 0, idle = 0;
  const q = new THREE.Quaternion();

  function brickStrip() {
    const c = document.createElement("canvas"), x = c.getContext("2d");
    c.width = 256; c.height = 16;
    x.fillStyle = "#c79a7c"; x.fillRect(0, 0, 256, 16);
    for (let r = 0; r < 2; r++) for (let i = -1; i < 17; i++) {
      x.fillStyle = ["#b9472b", "#c4512f", "#ad4127", "#bf4e2e"][(i * 3 + r) & 3];
      x.fillRect(i * 16 + (r ? 8 : 0) + 1, r * 8 + 1, 14, 6);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter;
    return t;
  }

  function build() {
    if (mesh) { pivot.remove(mesh); mesh.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); mesh = null; }
    pivot.quaternion.identity();
    maps = [tex];
    if (shape === "flat") return;
    const paint = new THREE.MeshLambertMaterial({ map: tex });
    if (shape === "globe") {
      mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), paint);
    } else if (shape === "coin") {
      const rim = rimTex.clone();
      rim.repeat.set(10, 1);
      rim.needsUpdate = true;
      const face = new THREE.MeshLambertMaterial({ map: copy((t) => { t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; }) });
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.22, 72, 1), [new THREE.MeshLambertMaterial({ map: rim }), face, face]);
      mesh.rotation.x = Math.PI / 2;
      const g = new THREE.Group();
      g.add(mesh);
      mesh = g;
    } else {
      const side = copy((t) => { t.wrapS = THREE.RepeatWrapping; t.repeat.set(2, 1); });
      const top = rimTex.clone();
      top.repeat.set(4, 4);
      top.needsUpdate = true;
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.5, 72, 1, false), [new THREE.MeshLambertMaterial({ map: side }), new THREE.MeshLambertMaterial({ map: top }), new THREE.MeshLambertMaterial({ map: top })]);
    }
    pivot.add(mesh);
    if (shape === "drum") pivot.rotation.x = 0.28;
  }

  function draw() {
    raf = 0;
    if (shape === "flat" || cv.hidden) return;
    const now = performance.now(), dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    const spinning = Math.abs(vx) + Math.abs(vy) > 0.0004;
    if (spinning) { turn(vx * dt * 60, vy * dt * 60); vx *= Math.pow(0.9, dt * 60); vy *= Math.pow(0.9, dt * 60); }
    else if (now > idle) turn(0.0018 * dt * 60, 0);
    renderer.render(scene, cam);
    raf = requestAnimationFrame(draw);
  }
  function turn(dx, dy) {
    if (shape === "drum") { mesh.rotation.y += dx; return; }
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), dx);
    pivot.quaternion.premultiply(q);
    q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), dy);
    pivot.quaternion.premultiply(q);
  }
  const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(draw); } };

  return {
    get shape() { return shape; },
    set(s) { shape = s; cv.hidden = s === "flat"; build(); if (s !== "flat") wake(); },
    place(x, y, r) {
      const d = Math.ceil(r * 2.3), dpr = Math.min(2, devicePixelRatio || 1);
      if (size !== d) { size = d; renderer.setPixelRatio(dpr); renderer.setSize(d, d, false); }
      Object.assign(cv.style, { left: x - d / 2 + "px", top: y - d / 2 + "px", width: d + "px", height: d + "px" });
      cam.position.z = 1 / Math.tan((15 * Math.PI) / 180) * (d / 2) / r * (shape === "drum" ? 1.05 : 1);
      cam.updateProjectionMatrix();
      wake();
    },
    drag(dx, dy, r) { const k = 1 / r; turn(dx * k, dy * k); vx = dx * k * 0.35; vy = dy * k * 0.35; idle = performance.now() + 4000; wake(); },
    release() { idle = performance.now() + 3000; wake(); },
    refresh() { const im = texture(); maps.forEach((t) => { t.image = im; t.needsUpdate = true; }); wake(); },
    show(on) { cv.style.opacity = on ? "1" : "0"; if (on) wake(); },
  };
}

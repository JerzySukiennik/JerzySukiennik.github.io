/* The old wall: the endless spray wall from before the tower, kept as a look-only archive. Drag to move around, the wheel or a pinch
   zooms, Replay shows how it got painted. Nothing can be painted, peeled or sold here any more. */

import { createMural, wallSpace } from "/assets/mural.mjs";

wallSpace({ far: "muralWall", bin: "muralWallTrash", live: "muralLive", gallery: true, readOnly: true, title: "The Old Wall" });
const el = document.querySelector("[data-mural]");
const wall = createMural(el, { onExit: () => { location.href = "/tower/"; } });
wall.enter(0);
addEventListener("resize", () => wall.resize());

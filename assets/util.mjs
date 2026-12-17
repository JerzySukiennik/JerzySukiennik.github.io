/* Gzowo Labs helpers shared by the browser modules: the database address, safe text, local storage and the word filter. */

export const LOCAL = ["localhost", "127.0.0.1", "0.0.0.0", "[::1]"].includes(location.hostname) || location.protocol === "file:";
export const DB = "https://raft-e8d47-default-rtdb.firebaseio.com";
export const PLOT = LOCAL ? "plotDev" : "plot";
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const esc = (v = "") => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const R = (a, b) => a + Math.random() * (b - a);
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const emit = (name, detail) => dispatchEvent(new CustomEvent(name, { detail }));

export function store(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value);
  } catch (e) {}
  return null;
}

const BAD = /(kurw|chuj|huj|pierdol|spierdal|wypierd|zajeb|jebac|jebi|jeban|jebn|pizd|fuck|shit|bitch|nigg|fagg|cunt|porn|hitler|nazi|cwel|kutas|szmat|dziwk)/;
const LEET = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b", "@": "a", $: "s", "!": "i" };
export const bad = (s) => BAD.test(String(s).toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[0134578@$!]/g, (c) => LEET[c]).replace(/[^a-z]/g, ""));

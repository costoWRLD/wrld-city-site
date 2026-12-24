/* A small taste of the game: the same van on the real city map, seen from above. */
import { roads } from "./roads.js";

const LEFT = -626, TOP = -159;            // the map picture's corner, in metres
const WIDE = 160, HIGH = 120;
const FAST = 21, BACK = -7;               // metres a second
const PAY = 200;
const STOPS = [[-560, -170], [-614.8, -222], [-545, -258], [-504.8, -215], [-480, -170]];

const load = src => { const i = new Image(); i.src = src; return i; };

export function startDrive({ canvas, pad, score, section }) {
  const pen = canvas.getContext("2d");
  const map = load("/img/map.webp"), vanArt = load("/img/van-top.webp?v=2");
  const held = new Set();
  const van = { x: -500, y: -170, turn: -Math.PI / 2, speed: 0 };   // facing west
  let stop = 0, credits = 0, seen = false, last = 0, frame = 0, flash = 0, spin = 0;

  const onRoad = (x, y) => roads.some(r => x > r[0] - 1.2 && x < r[2] + 1.2 && y > r[1] - 1.2 && y < r[3] + 1.2);

  // ---- keys and buttons
  const NAMES = { w: "w", a: "a", s: "s", d: "d", arrowup: "w", arrowleft: "a", arrowdown: "s", arrowright: "d" };
  const press = (k, down) => {
    down ? held.add(k) : held.delete(k);
    pad.find(b => b.dataset.key === k)?.classList.toggle("down", down);
  };
  addEventListener("keydown", e => {
    const name = e.key.toLowerCase(), k = NAMES[name];
    if (!k || !seen || e.ctrlKey || e.metaKey || e.altKey) return;
    // The arrow keys scroll the page unless the small game has been clicked.
    if (name.startsWith("arrow")) { if (document.activeElement !== canvas) return; e.preventDefault(); }
    press(k, true);
  });
  addEventListener("keyup", e => { const k = NAMES[e.key.toLowerCase()]; if (k) press(k, false); });
  addEventListener("blur", () => [...held].forEach(k => press(k, false)));
  pad.forEach(b => {
    b.addEventListener("pointerdown", e => { e.preventDefault(); b.setPointerCapture(e.pointerId); press(b.dataset.key, true); });
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(t, () => press(b.dataset.key, false));
    b.addEventListener("contextmenu", e => e.preventDefault());
    // Enter and Space give a short push, for people who use the keyboard to reach the buttons.
    b.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(b.dataset.key, true); setTimeout(() => press(b.dataset.key, false), 450); } });
  });

  // ---- driving
  function move(dt) {
    const gas = held.has("w") ? 1 : held.has("s") ? -1 : 0;
    const steer = (held.has("d") ? 1 : 0) - (held.has("a") ? 1 : 0);
    if (gas > 0) van.speed = Math.min(FAST, van.speed + 17 * dt);
    else if (gas < 0) van.speed = Math.max(BACK, van.speed - 30 * dt);
    else van.speed *= Math.exp(-1.6 * dt);
    van.turn += steer * dt * 2.1 * Math.max(-1, Math.min(1, van.speed / 9));
    const x = van.x + Math.sin(van.turn) * van.speed * dt, y = van.y + Math.cos(van.turn) * van.speed * dt;
    if (onRoad(x, y)) { van.x = x; van.y = y; }
    else if (onRoad(x, van.y)) { van.x = x; van.speed *= Math.exp(-5 * dt); }   // slide along the kerb
    else if (onRoad(van.x, y)) { van.y = y; van.speed *= Math.exp(-5 * dt); }
    else van.speed *= -.3;

    const [tx, ty] = STOPS[stop];
    if (Math.hypot(tx - van.x, ty - van.y) < 7.5) {
      flash = 1;
      if (stop === STOPS.length - 1) { credits += PAY; score.textContent = credits.toLocaleString("en"); }
      stop = (stop + 1) % STOPS.length;
    }
    flash = Math.max(0, flash - dt * 2);
    spin += dt;
  }

  // ---- drawing
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight, sharp = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * sharp) || canvas.height !== Math.round(h * sharp)) { canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp); }
    const zoom = Math.max(w / WIDE, h / HIGH, Math.min(13, Math.max(8.5, w / 88)));      // pixels a metre
    const keep = (v, room, size) => Math.min(0, Math.max(room - size, v));
    const ox = keep(w / 2 - (van.x - LEFT) * zoom, w, WIDE * zoom), oy = keep(h / 2 - (TOP - van.y) * zoom, h, HIGH * zoom);
    const at = (x, y) => [ox + (x - LEFT) * zoom, oy + (TOP - y) * zoom];

    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    pen.fillStyle = "#7FC06A";
    pen.fillRect(0, 0, w, h);
    if (map.complete && map.naturalWidth) pen.drawImage(map, ox, oy, WIDE * zoom, HIGH * zoom);

    const bread = stop === 0, colour = bread ? "#FFC629" : "#36D66B";
    const [sx, sy] = at(...STOPS[stop]), r = 6 * zoom * (1 + .07 * Math.sin(spin * 5));
    pen.fillStyle = colour; pen.globalAlpha = .38; circle(sx, sy, r); pen.fill();
    pen.globalAlpha = 1; pen.lineWidth = Math.max(6, zoom * .8); pen.strokeStyle = colour; pen.stroke();
    label(bread ? "" : String(stop), sx, sy, zoom);
    if (bread) loaf(sx, sy, zoom * .085);

    const [vx, vy] = at(van.x, van.y), size = 8 * 1.9 * zoom;
    pen.save(); pen.translate(vx, vy); pen.rotate(van.turn);
    if (vanArt.complete && vanArt.naturalWidth) pen.drawImage(vanArt, -size / 2, -size / 2, size, size);
    pen.restore();

    // A big arrow round the van always points to the next stop.
    const a = Math.atan2(sy - vy, sx - vx);
    if (Math.hypot(sx - vx, sy - vy) > r * 1.7) {
      pen.save(); pen.translate(vx, vy); pen.rotate(a); pen.translate(zoom * 7.4 + 5 * Math.sin(spin * 6), 0);
      pen.beginPath(); pen.moveTo(24, 0); pen.lineTo(-12, 22); pen.lineTo(-3, 0); pen.lineTo(-12, -22); pen.closePath();
      pen.lineWidth = 9; pen.lineJoin = "round"; pen.strokeStyle = "#190F36"; pen.stroke(); pen.fillStyle = colour; pen.fill(); pen.restore();
    }
    if (flash > 0) { pen.fillStyle = `rgb(255 255 255 / ${flash * .35})`; pen.fillRect(0, 0, w, h); }
  }
  const circle = (x, y, r) => { pen.beginPath(); pen.arc(x, y, r, 0, Math.PI * 2); };
  function label(t, x, y, zoom) {
    if (!t) return;
    pen.font = `italic 900 ${zoom * 7}px "Sofia Sans Extra Condensed", sans-serif`; pen.textAlign = "center"; pen.textBaseline = "middle";
    pen.lineWidth = 10; pen.lineJoin = "round"; pen.strokeStyle = "#190F36"; pen.strokeText(t, x, y); pen.fillStyle = "#fff"; pen.fillText(t, x, y);
  }
  const crust = new Path2D("M6 22C2 10 14 4 32 4s30 6 26 18l-2 2v16a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V24z"), cuts = new Path2D("M22 13l-5 9M34 12l-5 10M46 13l-5 9");
  function loaf(x, y, k) {
    pen.save(); pen.translate(x, y); pen.scale(k, k); pen.translate(-32, -24);
    pen.lineWidth = 5; pen.lineJoin = pen.lineCap = "round"; pen.fillStyle = "#F2A541"; pen.strokeStyle = "#190F36"; pen.fill(crust); pen.stroke(crust); pen.stroke(cuts); pen.restore();
  }

  const tick = t => {
    frame = requestAnimationFrame(tick);
    move(Math.min(.05, (t - last) / 1000)); last = t; draw();
  };
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    cancelAnimationFrame(frame);
    if (seen) { last = performance.now(); frame = requestAnimationFrame(tick); }
    else [...held].forEach(k => press(k, false));
  }, { threshold: .25 }).observe(section);
}

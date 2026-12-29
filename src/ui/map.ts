import type { Game } from "../game/Game";
import { CH, NX } from "../game/world";
const RC = ["#ffb54a", "#ffcf6b", "#ffe08a", "#fff0b8", "#fff", "#fff", "#fff", "#f6f3ec", "#eee9de", "#d6c7a5", "#d9cdb4", "#d9cdb4", "#ffe08a"];
export function drawMap(g: CanvasRenderingContext2D, W: number, H: number, cx: number, cz: number, s: number, game: Game, big: boolean, dpr: number) {
  const w = game.w, X = (x: number) => (x - cx) * s + W / 2, Z = (z: number) => (z - cz) * s + H / 2, m = game.mapCanvas, f = m.width / (NX * CH);
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = "#3285b2"; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = true;
  g.drawImage(m, X(w.X0), Z(w.Z0), m.width * s / f, m.height * s / f); g.lineJoin = g.lineCap = "round";
  const x0 = cx - W / 2 / s, x1 = cx + W / 2 / s, z0 = cz - H / 2 / s, z1 = cz + H / 2 / s;
  if (s > 0.2) {
    const rs = new Set<number>(), bs: number[] = []; w.eachBin(x0, z0, x1, z1, (b) => { const l = w.roadBin[b]; for (let i = 0; i < l.length; i += 2) rs.add(l[i]); if (s > 0.35) bs.push(...w.bldBin[b]); });
    if (bs.length) { g.fillStyle = "rgba(196,140,112,.9)"; g.beginPath(); for (const i of bs) { const a = w.bs[i], e = w.bs[i + 1]; g.moveTo(X(w.bp[a * 2]), Z(w.bp[a * 2 + 1])); for (let k = a + 1; k < e; k++) g.lineTo(X(w.bp[k * 2]), Z(w.bp[k * 2 + 1])); g.closePath(); } g.fill(); }
    const list = [...rs].map((i) => w.roads[i]).sort((a, b) => b.c % 12 - (a.c % 12));
    for (const r of list) { if (s < 0.3 && r.c > 8 && r.c < 12) continue; g.beginPath(); g.moveTo(X(r.p[0]), Z(r.p[1])); for (let i = 2; i < r.p.length; i += 2) g.lineTo(X(r.p[i]), Z(r.p[i + 1])); g.strokeStyle = RC[r.c]; g.lineWidth = Math.max(r.c < 5 ? 2.4 : 1, r.w * s); g.stroke(); }
  }
  const line = (p: Float32Array | number[], c: string, lw: number, dash: number[] = []) => { g.beginPath(); g.moveTo(X(p[0]), Z(p[1])); for (let i = 2; i < p.length; i += 2) g.lineTo(X(p[i]), Z(p[i + 1])); g.setLineDash(dash); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); g.setLineDash([]); };
  if (s <= 0.2) for (const d of w.decks) { const r = w.roads[d.r]; if (r.c === 0) line(r.p, "#ffb54a", 2); }
  if (big) for (const a of w.adm) line(a.p, a.l === 6 ? "#fff" : "rgba(255,255,255,.7)", a.l === 6 ? 2.5 : 1.2, a.l === 6 ? [] : [5, 5]);
  if (game.route) { line(game.route, "#fff", 8); line(game.route, "#ee5f86", 4.5); }
  const label = (t: string, x: number, y: number, c: string, fs: number) => { g.font = `700 ${fs}px "Grandstander Variable", sans-serif`; g.textAlign = "center"; g.lineWidth = 4; g.strokeStyle = c === "#fff" ? "#14244b" : "#fff"; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
  if (big && s < 0.35) for (const [n, x, z] of [["Pecatu", -5000, 2500], ["Ungasan", -600, 3700], ["Jimbaran", -900, -500], ["Kutuh", 2900, 3900], ["Benoa", 5000, 700], ["Tanjung Benoa", 6150, -2700], ["Kedonganan", 1350, -3500], ["Tuban", 1500, -6050]] as [string, number, number][]) label(n, X(x), Z(z), "#fff", 15);
  if (s > 0.55) for (const p of w.pois) { if (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) continue; g.fillStyle = { r: "#ee7b3a", h: "#6b7fd6", p: "#b8453a", w: "#7a6b9e", s: "#3b9a72", f: "#444", u: "#2f86a8", a: "#d9487a" }[p.k] || "#666"; g.beginPath(); g.arc(X(p.x), Z(p.z), big ? 4 : 2.8, 0, 7); g.fill(); if (big && s > 1.2) label(p.n, X(p.x), Z(p.z) - 8, "#1f3568", 11); }
  for (const p of game.places) { const x = X(p.x), y = Z(p.z); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue; const d = game.stamps.includes(p.id); g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * 0.6283 - 1.57, q = (k % 2 ? 4.4 : 9) * (big ? 1.1 : 0.85); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.lineWidth = 5; g.strokeStyle = "#fff"; g.stroke(); g.fillStyle = d ? "#ffc93c" : "#ee5f86"; g.fill(); }
  if (game.goal) { const r = Math.min(W, H) / 2 - 9; let x = X(game.goal.x), y = Z(game.goal.z); if (!big) { const dx = x - W / 2, dy = y - H / 2, d = Math.hypot(dx, dy); if (d > r) { x = W / 2 + dx / d * r; y = H / 2 + dy / d * r; } } g.beginPath(); g.arc(x, y, 8, 0, 7); g.fillStyle = "#ffc93c"; g.strokeStyle = "#6b4210"; g.lineWidth = 3; g.fill(); g.stroke(); }
  g.save(); g.translate(X(game.pos.x), Z(game.pos.z)); g.rotate(Math.PI - game.yaw); g.beginPath(); g.moveTo(0, -12); g.lineTo(8.5, 9); g.lineTo(0, 4.5); g.lineTo(-8.5, 9); g.closePath(); g.lineWidth = 5; g.strokeStyle = "#fff"; g.lineJoin = "round"; g.stroke(); g.fillStyle = "#1f3568"; g.fill(); g.restore();
}

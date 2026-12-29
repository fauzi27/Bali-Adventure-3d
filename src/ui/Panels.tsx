import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import type { Game, Snap, WeatherMode } from "../game/Game";
import { GFX_OPTIONS, GFX_PROFILES } from "../game/graphics";
import { VEHICLES, VehicleId } from "../game/vehicles";
import { drawMap } from "./map";

export const Icon = ({ n, s = 22 }: { n: string; s?: number }) => {
  const p: Record<string, ReactNode> = {
    map: <><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" /><path d="M9 4v13.5M15 6.5V20" /></>, pass: <><rect x="4.5" y="3" width="15" height="18" rx="2.5" /><circle cx="12" cy="10" r="3.2" /><path d="M8.5 17h7" /></>, set: <><path d="M4 7h9M18 7h2M4 17h2M11 17h9" /><circle cx="15.5" cy="7" r="2.4" /><circle cx="8.5" cy="17" r="2.4" /></>,
    garage: <><path d="M3 10.5 12 4l9 6.5V20H3z" /><path d="M7 20v-7h10v7M7 16h10" /></>,
    car: <><path d="M4 14l2-5h12l2 5v4h-2.5v-1.5h-11V18H4z" /><circle cx="7.5" cy="14" r="1.2" /><circle cx="16.5" cy="14" r="1.2" /></>,
    moto: <><circle cx="6" cy="17" r="3" /><circle cx="18" cy="17" r="3" /><path d="M8.8 16l3.2-5h4l2 6M10 11h3.5l1.5-2.5" /></>,
    plane: <><path d="M21 15l-8-4V5a1.5 1.5 0 0 0-3 0v6l-7 4v2l7-2v4l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-4l8 2z" /></>,
    heli: <><path d="M4 6h16M12 6v4M7 10h8l3 4H7a3 3 0 0 1 0-4zM18 14h3v-2M8 17h8M10 14v3M14 14v3" /></>,
    down: <path d="M12 5v14M6 13l6 6 6-6" />,
    x: <path d="M6 6l12 12M18 6 6 18" />, box: <><path d="M4 8.5h16V20H4zM4 8.5 6.5 4h11L20 8.5" /><path d="M12 4v8" /></>, moon: <path d="M19.5 14.5A8 8 0 1 1 10 4.6a6.4 6.4 0 0 0 9.500 9.900z" />, plus: <path d="M12 5v14M5 12h14" />, minus: <path d="M5 12h14" />, aim: <><circle cx="12" cy="12" r="5" /><path d="M12 3v4M12 17v4M3 12h4M17 12h4" /></>,
    scoot: <><circle cx="6" cy="17.500" r="2.700" /><circle cx="18" cy="17.500" r="2.700" /><path d="M8.700 17.500h5L16 7h-2.500M15 11.500c2.200.500 3 2 3 3.300M4 12.500h5.500l2 5" /></>, pan: <><circle cx="9" cy="9" r="5.500" /><path d="m13 13 7 7" strokeWidth="3.500" /></>, up: <path d="M12 19V5M6 11l6-6 6 6" />, dance: <><circle cx="12.500" cy="4.500" r="2.200" /><path d="M5 8l5 2.500 5-1 4-4M10 10.500l.5 4.500 4 2 .5 4M10.500 15 7 20.500" /></>, horn: <><path d="M4 10v4l3 .5L15 19V5L7 9.500z" /><path d="M18.500 9a4 4 0 0 1 0 6" /></>, eat: <><path d="M4 11h16a8 8 0 0 1-16 0z" /><path d="M9 7c0-1.500 1.200-1.500 1.200-3M14 7c0-1.500 1.200-1.500 1.200-3" /></>, run: <path d="m5 6 6 6-6 6M12 6l6 6-6 6" />,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" /></>,
    more: <><circle cx="6" cy="12" r="1.5" fill="currentColor" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /><circle cx="18" cy="12" r="1.5" fill="currentColor" /></>,
  };
  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.300" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{p[n]}</svg>;
};
export const Sticker = ({ t, f = "#fff", s = "#1f3568", c = "" }: { t: string; f?: string; s?: string; c?: string }) => <span className={`st ${c}`} data-t={t} style={{ "--f": f, "--s": s } as React.CSSProperties}>{t}</span>;
export const rp = (n: number) => "Rp" + n.toLocaleString("id-ID");
export const clock = (h: number) => `${String(Math.floor(h) % 24).padStart(2, "0")}.${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
export const km = (m: number) => (m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`);

export function Minimap({ game, open }: { game: Game; open: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = ref.current!, d = Math.min(devicePixelRatio || 1, 2); const f = () => { const n = c.clientWidth; if (!n) return; if (c.width !== n * d) c.width = c.height = n * d; drawMap(c.getContext("2d")!, n, n, game.pos.x, game.pos.z, game.riding ? 0.36 : 0.62, game, false, d); }; f(); const id = setInterval(f, 110); return () => clearInterval(id); }, [game]);
  return <button onClick={open} aria-label="Buka peta" className="pointer-events-auto relative block size-20 rounded-full bg-white p-[3px] shadow-[0_3px_14px_rgb(20_36_75/.35)] sm:size-28 lg:size-32 [@media(orientation:landscape)_and_(max-height:520px)]:max-h-[28vh] [@media(orientation:landscape)_and_(max-height:520px)]:max-w-[28vh]"><canvas ref={ref} className="size-full rounded-full" /><span className="hud absolute -top-1 left-1/2 -translate-x-1/2 text-xs font-extrabold sm:text-sm">U</span></button>;
}

function Sheet({ title, close, children, wide }: { title: string; close: () => void; children: ReactNode; wide?: boolean }) {
  const r = useRef<HTMLDivElement>(null); useEffect(() => r.current?.focus(), []);
  return <div className="fade fixed inset-0 z-30 grid place-items-center bg-night/45 p-3" onClick={close}><div ref={r} tabIndex={-1} role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()} className={`cut pop flex max-h-[92dvh] w-full flex-col outline-none ${wide ? "max-w-4xl" : "max-w-xl"}`}><header className="flex items-center justify-between px-6 pb-2 pt-5"><h2 className="text-2xl font-extrabold">{title}</h2><button className="btn soft !px-3" onClick={close} aria-label="Tutup"><Icon n="x" /></button></header><div className="scroll overflow-y-auto px-6 pb-6">{children}</div></div></div>;
}

export function Passport({ game, snap, close, go }: { game: Game; snap: Snap; close: () => void; go: () => void }) {
  return <Sheet title="Paspor Kuta Selatan" close={close} wide>
    <p className="mb-4 text-ink/75">{snap.stamps.length} dari {game.places.length} cap terkumpul. Datangi lokasinya untuk mendapat cap dan Rp20.000.</p>
    <ul className="grid gap-x-6 sm:grid-cols-2">{game.places.map((p) => { const d = snap.stamps.includes(p.id); return <li key={p.id} className="flex items-center gap-3 border-t border-mist py-3">
      <span className={`grid size-12 shrink-0 place-items-center rounded-full border-[3px] ${d ? "-rotate-12 border-plum bg-rose/25 text-plum" : "border-dashed border-ink/25 text-ink/25"}`}><Icon n={d ? "pass" : "aim"} /></span>
      <span className="min-w-0 flex-1"><b className="block leading-tight">{p.name}</b><span className="block text-sm leading-snug text-ink/70">{d ? p.note : `${p.area}, ${km(Math.hypot(p.x - snap.x, p.z - snap.z))}`}</span></span>
      {!d && <button className="btn soft !px-3 text-sm" onClick={() => { game.setGoal(p.x, p.z, p.name); go(); }}>Rute</button>}</li>; })}</ul>
  </Sheet>;
}

const Seg = <T extends string>({ v, set, o, label }: { v: T; set: (v: T) => void; o: [T, string][]; label: string }) => <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">{o.map(([k, t]) => <button key={k} aria-pressed={v === k} onClick={() => set(k)} className={`btn !px-3.5 text-[15px] ${v === k ? "bg-ink text-white" : "soft"}`}>{t}</button>)}</div>;
export function WorldOptions({ game }: { game: Game }) {
  const [, f] = useState(0), re = () => f((n) => n + 1), t = game.live ? "live" : game.hour < 8 ? "6.4" : game.hour < 15 ? "10" : game.hour < 18.8 ? "17.9" : "21";
  return <div className="grid gap-4"><div><p className="mb-1.5 font-bold">Waktu</p><Seg label="Waktu" v={t} set={(v) => { game.live = v === "live"; if (v !== "live") game.hour = +v; re(); }} o={[["live", "Jam WITA asli"], ["6.4", "Pagi"], ["10", "Siang"], ["17.9", "Senja"], ["21", "Malam"]]} /></div>
    <div><p className="mb-1.5 font-bold">Cuaca</p><Seg<WeatherMode> label="Cuaca" v={game.weather} set={(v) => { game.weather = v; re(); }} o={[["live", "Cuaca asli"], ["clear", "Cerah"], ["rain", "Hujan"]]} /></div></div>;
}
const VEH_ICON: Record<VehicleId, string> = { scooter: "scoot", sports: "car", motogp: "moto", garuda: "plane", heli: "heli" };
export function Garage({ game, snap, close }: { game: Game; snap: Snap; close: () => void }) {
  return <Sheet title="Garasi Kendaraan" close={close} wide>
    <p className="mb-4 text-ink/75">Pilih kendaraan darat atau udara untuk menjelajahi Bukit Badung dan langit Nusa Dua.</p>
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {VEHICLES.map((v) => {
        const active = snap.vehicleId === v.id;
        return <li key={v.id} className={`flex flex-col gap-2.5 rounded-2xl border-2 p-4 ${active ? "border-ink bg-butter/20" : "border-mist bg-white/75"}`}>
          <div className="flex items-start gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl text-white shadow-sm" style={{ backgroundColor: v.accent }}>
              <Icon n={VEH_ICON[v.id]} s={24} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <b className="text-lg leading-tight">{v.name}</b>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${v.air ? "bg-ink/10 text-ink" : "bg-butter/40 text-cocoa"}`}>{v.category}</span>
              </div>
              <p className="mt-0.5 text-xs font-bold text-ink/60">Maks. {Math.round(v.vmaxBoost * 3.6)} km/jam</p>
            </div>
          </div>
          <p className="flex-1 text-sm leading-snug text-ink/75">{v.desc}</p>
          <button
            className={`btn w-full ${active && snap.riding ? "soft" : "go"}`}
            onClick={() => { game.switchVehicle(v.id, true); close(); }}
          >
            {active && snap.riding ? "Sedang dipakai" : v.air ? "Terbangkan" : "Pakai & naik"}
          </button>
        </li>;
      })}
      <li className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-dashed border-ink/20 bg-mist/70 p-4 sm:col-span-2 lg:col-span-1">
        <div className="flex items-start gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-ink text-white shadow-sm">
            <Icon n="heli" s={24} />
          </span>
          <div className="min-w-0 flex-1">
            <b className="block text-lg leading-tight">Helipad Peninsula</b>
            <p className="mt-1 text-sm leading-snug text-ink/70">Helikopter wisata selalu tersedia di landasan H sebelah utara patung Kresna–Arjuna.</p>
          </div>
        </div>
        <button className="btn w-full bg-ink text-white" onClick={() => { game.goHelipad(); close(); }}>Ke Helipad</button>
      </li>
    </ul>
  </Sheet>;
}

const KEYS = [["W A S D", "jalan, setir, atau terbang"], ["Tetikus", "lihat sekitar"], ["Shift", "lari atau ngebut"], ["Spasi / E", "lompat, rem, atau naik (udara)"], ["C", "turun (helikopter/pesawat)"], ["F", "naik atau turun kendaraan"], ["Q", "panggil kendaraan"], ["V", "buka garasi"], ["Klik / X", "pukul wajan"], ["E", "makan di warung"], ["R", "istirahat"], ["J", "ambil atau batalkan pesanan"], ["H", "klakson"], ["G", "joget"], ["M", "peta"], ["P", "paspor"], ["Esc", "lepas tetikus, pengaturan"]];
export function Settings({ game, close }: { game: Game; close: () => void }) {
  const [, f] = useState(0), re = () => f((n) => n + 1), s = game.snd;
  return <Sheet title="Pengaturan" close={close}><WorldOptions game={game} />
    <div className="mt-4 flex flex-wrap gap-1.5"><button className={`btn ${s.on ? "bg-ink text-white" : "soft"}`} aria-pressed={s.on} onClick={() => { s.setOn(!s.on); re(); }}>Suara {s.on ? "nyala" : "mati"}</button><button className={`btn ${s.musicOn ? "bg-ink text-white" : "soft"}`} aria-pressed={s.musicOn} onClick={() => { s.musicOn = !s.musicOn; re(); }}>Gamelan {s.musicOn ? "nyala" : "mati"}</button><button className={`btn ${game.touchUi ? "bg-ink text-white" : "soft"}`} aria-pressed={game.touchUi} onClick={() => { game.setTouchUi(!game.touchUi); re(); }}>Joystik sentuh {game.touchUi ? "nyala" : "mati"}</button></div>
    <div className="mt-4"><p className="mb-1.5 font-bold">Grafik</p><Seg label="Grafik" v={game.gfx} set={(v) => { game.setGfx(v); re(); }} o={GFX_OPTIONS} /><p className="mt-2 text-sm text-ink/75">{game.gfx === "auto" ? `Aktif: ${GFX_PROFILES[game.gfxProfile.id].label} — ` : ""}{GFX_PROFILES[game.gfxProfile.id].desc}</p></div>
    <h3 className="mb-2 mt-6 text-lg font-extrabold">Kontrol</h3><dl className="grid gap-x-6 sm:grid-cols-2">{KEYS.map(([k, v]) => <div key={k} className="flex items-baseline justify-between gap-3 border-t border-mist py-1.5"><dt className="font-bold">{k}</dt><dd className="text-right text-ink/75">{v}</dd></div>)}</dl>
    <h3 className="mb-1 mt-6 text-lg font-extrabold">Sumber data</h3><p className="text-[15px] leading-relaxed text-ink/75">Jalan, bangunan, dan garis pantai © kontributor OpenStreetMap (ODbL). Elevasi dari Terrain Tiles (Mapzen, SRTM). Cuaca dari Open-Meteo. Tekstur permukaan dari Poly Haven (CC0). Posisi dan denah bangunan mengikuti peta; tinggi, warna, dan bentuk fasadnya sebagian besar perkiraan.</p></Sheet>;
}

export function BigMap({ game, close }: { game: Game; close: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null), inputRef = useRef<HTMLInputElement>(null), v = useRef({ x: game.pos.x, z: game.pos.z, s: 0.13 }), [sel, setSel] = useState<{ x: number; z: number; name: string; id?: string } | null>(null), [q, setQ] = useState(""), [searchOpen, setSearchOpen] = useState(false);
  const draw = () => { const c = ref.current; if (!c) return; const d = Math.min(devicePixelRatio || 1, 2), W = c.clientWidth, H = c.clientHeight; if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); } const g = c.getContext("2d")!; drawMap(g, W, H, v.current.x, v.current.z, v.current.s, game, true, d); if (sel) { const x = (sel.x - v.current.x) * v.current.s + W / 2, y = (sel.z - v.current.z) * v.current.s + H / 2; g.beginPath(); g.arc(x, y, 15, 0, 7); g.strokeStyle = "#fff"; g.lineWidth = 7; g.stroke(); g.strokeStyle = "#1f3568"; g.lineWidth = 3; g.stroke(); } };
  useEffect(() => { const c = ref.current!; v.current.s = Math.max(0.06, Math.min(c.clientWidth / 18400, c.clientHeight / 12600)); if (c.clientWidth > 600) { v.current.x = 0; v.current.z = 0; } else v.current.s = 0.09; }, []);
  useEffect(() => { draw(); const f = () => draw(); addEventListener("resize", f); return () => removeEventListener("resize", f); });
  useEffect(() => { if (searchOpen) setTimeout(() => inputRef.current?.focus(), 40); }, [searchOpen]);
  const zoom = (k: number, mx = 0, my = 0) => { const o = v.current, s = Math.max(0.03, Math.min(4, o.s * k)); o.x += mx / o.s - mx / s; o.z += my / o.s - my / s; o.s = s; draw(); };
  const ptr = useRef(new Map<number, { x: number; y: number }>()), moved = useRef(0);
  const pick = (cx: number, cy: number) => { const r = ref.current!.getBoundingClientRect(), o = v.current, x = (cx - r.left - r.width / 2) / o.s + o.x, z = (cy - r.top - r.height / 2) / o.s + o.z, p = game.places.find((p) => Math.hypot(p.x - x, p.z - z) * o.s < 16); if (p) { setSel({ x: p.x, z: p.z, name: p.name, id: p.id }); setSearchOpen(false); return; } const poi = o.s > 0.55 ? game.w.pois.find((p) => Math.hypot(p.x - x, p.z - z) * o.s < 10) : null; if (poi) { setSel({ x: poi.x, z: poi.z, name: poi.n }); setSearchOpen(false); return; } const n = game.w.nearestRoad(x, z, 120, true); setSel({ x, z, name: (n && game.w.names[game.w.roads[n.r].n]) || (game.w.terrain(x, z) < 0 ? "Laut" : `Titik di ${game.w.village(x, z) || "Kuta Selatan"}`) }); setSearchOpen(false); };
  const found = useMemo(() => { const t = q.trim().toLowerCase(); if (t.length < 2) return game.places.map((p) => ({ x: p.x, z: p.z, name: p.name, sub: p.area, id: p.id as string | undefined })); return [...game.places.filter((p) => p.name.toLowerCase().includes(t)).map((p) => ({ x: p.x, z: p.z, name: p.name, sub: p.area, id: p.id as string | undefined })), ...game.w.pois.filter((p) => p.n.toLowerCase().includes(t)).slice(0, 40).map((p) => ({ x: p.x, z: p.z, name: p.n, sub: game.w.village(p.x, p.z), id: undefined }))]; }, [q, game]);
  return <div className="fade fixed inset-0 z-30 flex flex-col bg-night">
    <div className="relative min-h-0 flex-1"><canvas ref={ref} className="size-full touch-none cursor-crosshair" onWheel={(e) => { const r = ref.current!.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.18 : 0.85, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); }}
      onPointerDown={(e) => { ref.current!.setPointerCapture(e.pointerId); ptr.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.current.size === 1) moved.current = 0; }}
      onPointerMove={(e) => { const m = ptr.current, a = m.get(e.pointerId); if (!a) return; const n = { x: e.clientX, y: e.clientY }; if (m.size === 2) { const b = [...m].find(([k]) => k !== e.pointerId)![1]; zoom(Math.hypot(n.x - b.x, n.y - b.y) / Math.max(10, Math.hypot(a.x - b.x, a.y - b.y))); moved.current = 99; } else { moved.current += Math.abs(n.x - a.x) + Math.abs(n.y - a.y); v.current.x -= (n.x - a.x) / v.current.s; v.current.z -= (n.y - a.y) / v.current.s; draw(); } m.set(e.pointerId, n); }}
      onPointerUp={(e) => { ptr.current.delete(e.pointerId); if (moved.current < 7) pick(e.clientX, e.clientY); }} onPointerCancel={(e) => ptr.current.delete(e.pointerId)} />
      {/* Zoom controls (kiri atas) */}
      <div className="absolute left-3 top-3 flex flex-col gap-1.5">{([["plus", "Perbesar", () => zoom(1.5)], ["minus", "Perkecil", () => zoom(0.66)], ["aim", "Posisiku", () => { v.current.x = game.pos.x; v.current.z = game.pos.z; v.current.s = Math.max(0.6, v.current.s); draw(); }]] as [string, string, () => void][]).map(([i, l, f]) => <button key={i} onClick={f} aria-label={l} className="btn bg-paper/95 !min-h-10 !px-2.5 shadow-lg"><Icon n={i} s={20} /></button>)}</div>
      {/* Ikon pencarian & tutup (kanan atas) */}
      <div className="absolute right-3 top-3 flex items-center gap-2">
        <button aria-label="Cari tempat" aria-expanded={searchOpen} onClick={() => setSearchOpen((o) => !o)} className={`btn !min-h-10 !px-2.5 shadow-lg ${searchOpen ? "bg-ink text-white" : "bg-paper/95"}`}><Icon n="search" s={20} /></button>
        <button className="btn bg-paper/95 !min-h-10 !px-2.5 shadow-lg" onClick={close} aria-label="Tutup peta"><Icon n="x" s={20} /></button>
      </div>
      {/* Kolom pencarian mengambang saat ikon diklik */}
      {searchOpen && <div className="cut pop absolute right-3 top-16 flex max-h-[60dvh] w-[min(92vw,20rem)] flex-col overflow-hidden p-2.5 shadow-xl">
        <div className="flex items-center gap-1.5">
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari pantai, warung, tempat" aria-label="Cari tempat" className="min-h-10 min-w-0 flex-1 select-text rounded-xl bg-mist px-3 text-sm placeholder:text-ink/55" />
          {q && <button className="btn soft !min-h-10 !px-2" aria-label="Hapus pencarian" onClick={() => setQ("")}><Icon n="x" s={16} /></button>}
        </div>
        <ul className="scroll mt-2 max-h-[46dvh] overflow-y-auto">{found.map((p, i) => <li key={p.name + i}><button onClick={() => { v.current.x = p.x; v.current.z = p.z; v.current.s = Math.max(v.current.s, 0.4); setSel(p); setSearchOpen(false); }} className="w-full rounded-xl px-2.5 py-2 text-left hover:bg-mist"><b className="block text-sm leading-tight">{p.name}</b><span className="text-xs text-ink/65">{p.sub}</span></button></li>)}{!found.length && <li className="px-2.5 py-3 text-sm text-ink/65">Tidak ada tempat dengan nama itu.</li>}</ul>
      </div>}
      {sel && <div className="cut pop absolute inset-x-3 bottom-3 mx-auto flex max-w-xl flex-wrap items-center gap-2 px-4 py-3"><div className="min-w-0 flex-1 basis-40"><b className="block text-base leading-tight">{sel.name}</b><span className="text-xs text-ink/70">{km(Math.hypot(sel.x - game.pos.x, sel.z - game.pos.z))} garis lurus</span></div><div className="flex flex-wrap gap-1.5"><button className="btn soft !min-h-10 !px-3 text-sm" onClick={() => { game.mission = null; game.autoPilot = false; game.setGoal(sel.x, sel.z, sel.name); close(); }}>GPS</button><button className="btn bg-ink !min-h-10 !px-3 text-sm text-white" onClick={() => { game.startAutoPilot(sel.x, sel.z, sel.name); close(); }}>Auto pilot</button><button className="btn go !min-h-10 !px-3 text-sm" onClick={() => { if (sel.id) game.visit(sel.id); else game.teleport(sel.x, sel.z); close(); }}>Langsung lokasi</button></div></div>}
    </div>
  </div>;
}

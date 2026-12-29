import { useCallback, useEffect, useRef, useState } from "react";
import { Game, Snap } from "./game/Game";
import { BigMap, clock, Garage, Icon, km, Minimap, Passport, rp, Settings, Sticker, WorldOptions } from "./ui/Panels";

import { clampOrigin, computeStickVector, followOrigin } from "./game/joystick";

type Panel = "" | "map" | "pass" | "gar" | "set";
interface Toast { id: number; m: string; big?: string }
const touchDev = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;

function Pad({ game, riding }: { game: Game; riding: boolean }) {
  const MAX = 44;
  const [st, setSt] = useState({ active: false, cx: 0, cy: 0, kx: 0, ky: 0, sprint: false, mag: 0 });
  const drag = useRef<{ id: number; cx: number; cy: number; rect: DOMRect } | null>(null);

  const reset = useCallback(() => {
    drag.current = null;
    game.stick = { x: 0, y: 0 };
    game.stickSprint = false;
    setSt({ active: false, cx: 0, cy: 0, kx: 0, ky: 0, sprint: false, mag: 0 });
  }, [game]);

  useEffect(() => {
    const onBlur = () => reset();
    addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onBlur);
    return () => { removeEventListener("blur", onBlur); document.removeEventListener("visibilitychange", onBlur); reset(); };
  }, [reset]);

  const apply = (clientX: number, clientY: number) => {
    const d = drag.current;
    if (!d) return;
    const next = followOrigin(d.cx, d.cy, clientX, clientY, MAX, 1.15);
    const padX = Math.min(d.rect.width * 0.36, 48);
    const padY = Math.min(d.rect.height * 0.36, 48);
    const clamped = clampOrigin(next.cx, next.cy, d.rect.left + padX, d.rect.right - padX, d.rect.top + padY, d.rect.bottom - padY);
    d.cx = clamped.cx;
    d.cy = clamped.cy;
    const v = computeStickVector(clientX - d.cx, clientY - d.cy, MAX, 0.14, 1.35, 0.94);
    game.stick = { x: v.x, y: v.y };
    game.stickSprint = v.sprint;
    setSt({
      active: true,
      cx: d.cx - (d.rect.left + d.rect.width / 2),
      cy: d.cy - (d.rect.top + d.rect.height / 2),
      kx: v.kx,
      ky: v.ky,
      sprint: v.sprint,
      mag: v.mag,
    });
  };

  return (
    <div
      role="application"
      aria-label="Joystik gerak"
      data-testid="touch-joystick"
      className="pointer-events-auto absolute bottom-2 left-2 h-36 w-36 touch-none select-none overflow-visible [@media(orientation:landscape)_and_(max-height:520px)]:bottom-1.5 [@media(orientation:landscape)_and_(max-height:520px)]:h-32 [@media(orientation:landscape)_and_(max-height:520px)]:w-32"
      onPointerDown={(e) => {
        if (drag.current !== null) return;
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        const rect = e.currentTarget.getBoundingClientRect();
        const defX = rect.left + rect.width / 2;
        const defY = rect.top + rect.height / 2;
        const padX = Math.min(rect.width * 0.36, 48);
        const padY = Math.min(rect.height * 0.36, 48);
        const clamped = clampOrigin(e.clientX, e.clientY, rect.left + padX, rect.right - padX, rect.top + padY, rect.bottom - padY);
        const near = Math.hypot(clamped.cx - defX, clamped.cy - defY) < 34;
        drag.current = { id: e.pointerId, cx: near ? clamped.cx : defX, cy: near ? clamped.cy : defY, rect };
        apply(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (!drag.current || drag.current.id !== e.pointerId) return;
        e.stopPropagation();
        apply(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => { if (drag.current?.id === e.pointerId) { e.stopPropagation(); reset(); } }}
      onPointerCancel={reset}
      onLostPointerCapture={reset}
    >
      <div
        className={`absolute left-1/2 top-1/2 size-28 rounded-full border-[3px] transition-[border-color,background-color] duration-150 [@media(orientation:landscape)_and_(max-height:520px)]:size-24 ${
          st.sprint ? "border-butter bg-night/45" : st.active ? "border-white bg-night/35" : "border-white/70 bg-night/20"
        }`}
        style={{
          transform: `translate(calc(-50% + ${st.cx}px), calc(-50% + ${st.cy}px))`,
          transition: st.active ? "border-color 120ms, background-color 120ms" : "transform 160ms ease-out, border-color 150ms, background-color 150ms",
        }}
      >
        <span className="pointer-events-none absolute left-1/2 top-1.5 h-2 w-0.5 -translate-x-1/2 rounded-full bg-white/50" />
        <span className="pointer-events-none absolute bottom-1.5 left-1/2 h-2 w-0.5 -translate-x-1/2 rounded-full bg-white/50" />
        <span className="pointer-events-none absolute left-1.5 top-1/2 h-0.5 w-2 -translate-y-1/2 rounded-full bg-white/50" />
        <span className="pointer-events-none absolute right-1.5 top-1/2 h-0.5 w-2 -translate-y-1/2 rounded-full bg-white/50" />
        <span
          className={`pointer-events-none absolute left-1/2 top-1/2 grid size-12 place-items-center rounded-full shadow-lg [@media(orientation:landscape)_and_(max-height:520px)]:size-11 ${
            st.sprint ? "bg-butter text-cocoa" : "bg-white/95 text-ink"
          }`}
          style={{
            transform: `translate(calc(-50% + ${st.kx}px), calc(-50% + ${st.ky}px)) scale(${st.active ? 1.06 : 1})`,
            transition: st.active ? "none" : "transform 160ms cubic-bezier(.2, 1.25, .4, 1)",
          }}
        >
          {st.sprint && <span className="text-[10px] font-extrabold leading-none">{riding ? "GAS" : "LARI"}</span>}
        </span>
      </div>
    </div>
  );
}

export default function App() {
  const cv = useRef<HTMLCanvasElement>(null), [game, setGame] = useState<Game | null>(null), [load, setLoad] = useState({ m: "Membuka peta Kuta Selatan", f: 0.02 }), [err, setErr] = useState(""), [s, setS] = useState<Snap | null>(null), [panel, setP] = useState<Panel>(""), [toasts, setT] = useState<Toast[]>([]), [ready, setReady] = useState(false), [opts, setOpts] = useState(false), [more, setMore] = useState(false);
  const panelRef = useRef<Panel>(""); const setPanel = useCallback((p: Panel) => { panelRef.current = p; setP(p); if (p) { setMore(false); if (document.pointerLockElement) document.exitPointerLock(); } }, []);
  useEffect(() => {
    let g: Game; let id = 0, dead = false;
    try { g = new Game(cv.current!); } catch { setErr("Browser ini tidak mendukung WebGL 2. Coba Chrome, Edge, atau Firefox versi terbaru."); return; }
    g.onSnap = (x) => { if (!dead) setS(x); }; g.onToast = (m, big) => { const t = { id: ++id, m, big }; setT([t]); setTimeout(() => setT((l) => l.filter((q) => q.id !== t.id)), big ? 5200 : 3600); };
    (window as unknown as { game: Game }).game = g; void document.fonts.load("800 40px 'Grandstander Variable'");
    g.load((m, f) => !dead && setLoad({ m, f })).then(() => { if (!dead) { setGame(g); setReady(true); } }).catch((e) => { console.error(e); setErr("Dunia gagal dimuat. Muat ulang halaman, atau tutup tab lain untuk melegakan memori."); });
    return () => { dead = true; g.dispose(); };
  }, []);
  useEffect(() => { if (game) { game.paused = !!panel; if (panel) game.keys.clear(); } }, [game, panel]);
  useEffect(() => { setMore(false); }, [s?.riding, s?.autoPilot]);
  useEffect(() => {
    if (!game) return; const c = cv.current!;
    const key = (e: KeyboardEvent) => { if (game.phase !== "play" || (e.target as HTMLElement).tagName === "INPUT") { if (e.code === "Escape") setPanel(""); return; } const p = panelRef.current; if (e.code === "Escape") setPanel(p ? "" : "set"); else if (e.code === "KeyM") setPanel(p === "map" ? "" : "map"); else if (e.code === "KeyP") setPanel(p === "pass" ? "" : "pass"); else if (e.code === "KeyV") setPanel(p === "gar" ? "" : "gar"); };
    let drag: { id: number; x: number; y: number; m: number } | null = null, locked = false;
    const lock = () => { const n = document.pointerLockElement === c; locked = n; };
    const down = (e: PointerEvent) => { if (game.phase !== "play") return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 }; if (e.pointerType === "mouse") { if (document.pointerLockElement === c) game.pan(); else { const q = c.requestPointerLock?.() as unknown as Promise<void> | undefined; q?.catch?.(() => {}); } } };
    const move = (e: PointerEvent) => { if (game.phase !== "play" || panelRef.current) return; if (locked) { game.look(Math.max(-120, Math.min(120, e.movementX)), e.movementY); return; } if (drag?.id === e.pointerId) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; game.look(dx * (touchDev ? 1.7 : 1.2), dy * 1.2); } };
    const up = () => { drag = null; }, wheel = (e: WheelEvent) => { if (game.phase === "play") game.zoom(e.deltaY); };
    addEventListener("keydown", key); document.addEventListener("pointerlockchange", lock); c.addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); c.addEventListener("wheel", wheel, { passive: true });
    return () => { removeEventListener("keydown", key); document.removeEventListener("pointerlockchange", lock); c.removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", up); c.removeEventListener("wheel", wheel); };
  }, [game, setPanel]);

  const play = s?.phase === "play", m = s?.mission, showTouch = s ? s.touchUi : touchDev;
  const vehIcon = s ? (s.vehicleId === "garuda" ? "plane" : s.vehicleId === "heli" || s.nearHeli ? "heli" : s.vehicleId === "sports" ? "car" : s.vehicleId === "motogp" ? "moto" : "scoot") : "scoot";
  const roundBtn = (n: string, l: string, f: () => void, c = "bg-white/90 text-ink", sz = "size-11", ic = 20) => (
    <button key={l} aria-label={l} title={l} onPointerDown={(e) => { e.preventDefault(); f(); }} className={`pointer-events-auto grid ${sz} touch-none place-items-center rounded-full shadow-md backdrop-blur-sm active:scale-90 ${c}`}>
      <Icon n={n} s={ic} />
    </button>
  );
  const holdBtn = (n: string, l: string, dir: 1 | -1, c: string) => (
    <button
      key={l}
      aria-label={l}
      onPointerDown={(e) => { e.preventDefault(); if (game) game.climbBtn = dir; }}
      onPointerUp={() => { if (game) game.climbBtn = 0; }}
      onPointerCancel={() => { if (game) game.climbBtn = 0; }}
      onPointerLeave={() => { if (game) game.climbBtn = 0; }}
      className={`pointer-events-auto grid size-11 touch-none place-items-center rounded-full shadow-md backdrop-blur-sm active:scale-90 ${c}`}
    >
      <Icon n={n} s={20} />
    </button>
  );

  return <main className="relative h-full overflow-hidden">
    <canvas ref={cv} className="absolute inset-0 size-full touch-none" />

    {!ready && <div className="absolute inset-0 z-40 grid place-items-center bg-night p-6 text-center text-white"><div className="w-full max-w-sm">{err ? <p className="text-lg leading-relaxed">{err}</p> : <><p className="mb-8 text-6xl"><Sticker t="Kuta Selatan" /></p><div className="h-5 overflow-hidden rounded-full border-4 border-white bg-ink"><div className="h-full rounded-full bg-butter transition-[width] duration-500" style={{ width: `${load.f * 100}%` }} /></div><p className="mt-4 text-lg" aria-live="polite">{load.m}</p></>}</div></div>}

    {ready && game && !play && <section className="fade absolute inset-0 z-10 flex flex-col justify-end p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] sm:p-10 md:justify-center lg:pl-[max(5rem,env(safe-area-inset-left))]"><div className="flex max-w-xl flex-col items-start">
      <h1 className="flex -rotate-3 flex-col items-start pl-2 text-[clamp(3.2rem,9vw,8rem)] landscape:text-[clamp(2.4rem,10vh,5.2rem)]"><Sticker t="Kuta" /><Sticker t="Selatan" c="-mt-[.1em] ml-[.32em]" /><span className="ml-[1.6em] mt-1 text-[.42em]"><Sticker t="skala" f="#f9a3b7" s="#8d2f50" /> <Sticker t="1:1" f="#ffd25e" s="#6b4210" c="ml-1 text-[1.35em]" /></span></h1>
      <p className="hud mt-5 hidden max-w-md text-lg font-semibold leading-snug sm:block landscape:hidden lg:landscape:block">Jelajahi Bukit Badung seukuran aslinya: 77 ribu bangunan, 16 ribu ruas jalan, dan tebing sampai Uluwatu.</p>
      <div className="mt-5 flex flex-wrap gap-3"><button className="btn go !min-h-12 !px-8 text-xl !font-extrabold shadow-lg ring-4 ring-white sm:!min-h-14 sm:!px-9 sm:text-2xl" onClick={() => game.play()}>Main</button><button className="btn bg-paper !min-h-12 shadow-lg sm:!min-h-14" aria-expanded={opts} onClick={() => setOpts(!opts)}>Waktu dan cuaca</button></div>
      {opts && <div className="cut pop mt-3 p-4 sm:p-5"><WorldOptions game={game} /></div>}
      {s && !opts && <p className="hud mt-3 text-sm font-semibold sm:text-base">Di sana sekarang {clock(game.wita().h)} WITA{s.temp !== null && `, ${Math.round(s.temp)}°C, ${s.sky.toLowerCase()}`}</p>}
      <p className="hud mt-2 text-xs font-medium sm:text-sm">Data peta © kontributor OpenStreetMap</p></div></section>}

    {play && game && s && <div className="pointer-events-none absolute inset-x-[env(safe-area-inset-left)] bottom-[env(safe-area-inset-bottom)] top-[env(safe-area-inset-top)] z-10">
      {/* Info lokasi, waktu, cuaca & pill Auto pilot tepat di bawahnya (kiri atas) */}
      <div className="pointer-events-none absolute left-2.5 top-2.5 flex max-w-[68vw] flex-col items-start gap-1.5 sm:left-4 sm:top-3 sm:max-w-[23rem]">
        <div className="max-w-full rounded-2xl border border-white/15 bg-night/45 px-2.5 py-1.5 text-white shadow-md backdrop-blur-sm">
          <p className="truncate text-xs font-bold leading-tight sm:text-sm">{s.road}</p>
          <p className="truncate text-[10px] leading-tight text-white/85 sm:text-[11px]">
            {s.village || "Laut Badung"} · {clock(s.hour)}{s.temp !== null && s.live ? ` · ${Math.round(s.temp)}°C` : ""} · {s.sky.toLowerCase()}
          </p>
        </div>
        {s.goalName && (
          <div className="pointer-events-auto flex max-w-full items-center gap-1.5 rounded-full border border-white/25 bg-night/60 py-1 pl-2.5 pr-1.5 text-white shadow-lg backdrop-blur-md">
            <span className={`size-2 shrink-0 rounded-full ${s.autoPilot ? "bg-butter" : m ? "bg-rose" : "bg-sky"}`} />
            <p className="min-w-0 flex-1 truncate text-[10px] font-semibold leading-tight sm:text-xs">
              {m ? (m.stage === "pickup" ? "Ambil " : "Antar ") : s.autoPilot ? "Auto · " : "GPS · "}
              <b className="font-bold">{s.goalName}</b>
              <span className="text-white/80"> · {km(s.goalDist)}</span>
              {m?.stage === "drop" && <span className="text-butter"> · {m.left > 0 ? `${Math.floor(m.left / 60)}.${String(Math.floor(m.left % 60)).padStart(2, "0")}` : "telat"}</span>}
            </p>
            {!m && (s.autoPilot ? (
              <button className="min-h-6 shrink-0 rounded-full bg-white/90 px-2 text-[10px] font-bold text-ink active:scale-95 sm:px-2.5 sm:text-[11px]" onClick={() => game.stopAutoPilot("Auto pilot dimatikan — kendali manual.")}>Manual</button>
            ) : (
              <button className="min-h-6 shrink-0 rounded-full bg-butter px-2 text-[10px] font-bold text-cocoa active:scale-95 sm:px-2.5 sm:text-[11px]" onClick={() => game.startAutoPilot(game.goal!.x, game.goal!.z, s.goalName)}>Auto</button>
            ))}
            <button aria-label="Batalkan tujuan" className="grid size-6 shrink-0 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25 active:scale-90" onClick={() => (m ? game.order() : game.clearGoal())}>
              <Icon n="x" s={12} />
            </button>
          </div>
        )}
      </div>

      {/* Minimap (ketuk untuk peta) + 3 ikon ringkas (kanan atas) */}
      <div className="absolute right-2.5 top-2.5 flex flex-col items-end gap-1.5 sm:right-4 sm:top-3">
        <Minimap game={game} open={() => setPanel("map")} />
        <div className="flex gap-1">
          {([["garage", "Garasi", "V", "gar"], ["pass", "Paspor", "P", "pass"], ["set", "Pengaturan", "Esc", "set"]] as [string, string, string, Panel][]).map(([i, l, k, p]) => (
            <button
              key={l}
              title={`${l} (${k})`}
              aria-label={l}
              onClick={() => setPanel(p)}
              className="pointer-events-auto grid size-8 place-items-center rounded-full border border-white/40 bg-paper/90 text-ink shadow-md backdrop-blur-sm active:scale-90 sm:size-9"
            >
              <Icon n={i} s={16} />
            </button>
          ))}
        </div>
      </div>

      {/* Notifikasi (toast) di tengah atas, aman dari tumpukan kiri atas pada mode horizontal */}
      <div className="pointer-events-none absolute inset-x-0 top-[5.6rem] flex flex-col items-center gap-1.5 px-3 [@media(orientation:landscape)_and_(max-height:520px)]:top-[5.1rem] lg:top-4" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="pop max-w-sm text-center">
            {t.big && <p className="mb-1 mt-1 text-2xl leading-tight sm:text-4xl [@media(orientation:landscape)_and_(max-height:520px)]:text-2xl"><Sticker t={t.big} f={t.big.startsWith("+") ? "#ffd25e" : "#fff"} s={t.big.startsWith("+") ? "#6b4210" : "#1f3568"} /></p>}
            <p className="hud text-sm font-semibold leading-snug sm:text-base [@media(orientation:landscape)_and_(max-height:520px)]:text-xs">{t.m}</p>
          </div>
        ))}
      </div>

      {/* Saldo & energi ramping (kiri bawah) */}
      <div className={`pointer-events-none absolute left-2.5 flex items-center gap-2 rounded-full border border-white/15 bg-night/40 px-2.5 py-1 text-white shadow-md backdrop-blur-sm sm:left-4 ${showTouch ? "bottom-[9.8rem] [@media(orientation:landscape)_and_(max-height:520px)]:bottom-[8.8rem]" : "bottom-4"}`}>
        <p className="text-xs font-extrabold leading-none sm:text-sm">{rp(s.money)}</p>
        <span className="h-3 w-px bg-white/25" />
        <div role="meter" aria-label="Energi" aria-valuenow={Math.round(s.energy)} aria-valuemin={0} aria-valuemax={100} className="h-2 w-14 overflow-hidden rounded-full bg-white/25 sm:w-20">
          <div className={`h-full rounded-full transition-[width] duration-300 ${s.energy < 25 ? "bg-rose" : "bg-butter"}`} style={{ width: `${s.energy}%` }} />
        </div>
      </div>

      {/* Speedometer ringkas di pojok kanan bawah (desktop saja; mode sentuh menumpuk tepat di atas tombol kanan bawah) */}
      {s.riding && !showTouch && (
        <div className="pointer-events-none absolute bottom-4 right-2.5 flex items-baseline gap-1.5 rounded-full border border-white/15 bg-night/45 px-2.5 py-1 text-white shadow-md backdrop-blur-sm sm:right-4">
          <span className="text-lg font-extrabold leading-none tabular-nums sm:text-2xl">{Math.round(s.speed)}</span>
          <span className="text-[10px] font-bold text-white/80">km/j</span>
          {s.isAir && <span className="text-[10px] font-bold text-butter">· {Math.round(s.alt)} m</span>}
        </div>
      )}

      {/* Petunjuk keyboard ringkas untuk desktop */}
      {!showTouch && (
        <div className="absolute inset-x-0 bottom-4 flex flex-col items-center gap-1.5 text-center">
          {(s.near || s.canRide) && <p className="rounded-full bg-paper/95 px-3.5 py-1 text-sm font-bold text-ink shadow-md">{s.near ? <>E&ensp;{s.near}</> : <>F&ensp;Naik {s.nearHeli ? "helikopter" : s.vehicleName.toLowerCase()}</>}</p>}
          <p className="hud text-xs font-semibold">{s.sleeping ? "Tekan apa saja untuk bangun" : s.energy < 20 ? "Energi menipis · R istirahat" : s.riding ? (s.isAir ? "Spasi/E naik · C turun · Shift ngebut · F turun" : "Shift ngebut · Spasi rem · F turun") : !s.goalName ? "V garasi · J pesanan · Q kendaraan · G joget · R istirahat" : ""}</p>
        </div>
      )}

      {/* Kontrol sentuh minimalis */}
      {showTouch && <>
        <Pad game={game} riding={s.riding} />
        {s.near && <button onClick={() => game.interact()} className="btn go pointer-events-auto absolute bottom-3 left-1/2 max-w-[44vw] -translate-x-1/2 !min-h-10 !whitespace-normal !px-3.5 text-xs shadow-lg">{s.near}</button>}
        <div className="absolute bottom-3 right-2.5 flex flex-col items-end gap-2 sm:right-4">
          {more && (
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/25 bg-night/55 p-1 shadow-lg backdrop-blur-md">
              {roundBtn("moon", "Istirahat", () => { game.rest(); setMore(false); }, "bg-white/95 text-ink", "size-9", 17)}
              {roundBtn("box", "Ambil pesanan", () => { game.order(); setMore(false); }, "bg-white/95 text-ink", "size-9", 17)}
              {s.riding
                ? roundBtn("horn", "Klakson", () => game.snd.horn(), "bg-rose/95 text-plum", "size-9", 17)
                : <>
                    {roundBtn("pan", "Pukul wajan", () => game.pan(), "bg-rose/95 text-plum", "size-9", 17)}
                    {roundBtn("dance", "Joget", () => { game.dance(); setMore(false); }, "bg-white/95 text-ink", "size-9", 17)}
                  </>}
            </div>
          )}
          {s.riding && (
            <div className="pointer-events-none flex items-baseline gap-1.5 rounded-full border border-white/15 bg-night/45 px-2.5 py-1 text-white shadow-md backdrop-blur-sm">
              <span className="text-lg font-extrabold leading-none tabular-nums sm:text-2xl">{Math.round(s.speed)}</span>
              <span className="text-[10px] font-bold text-white/80">km/j</span>
              {s.isAir && <span className="text-[10px] font-bold text-butter">· {Math.round(s.alt)} m</span>}
            </div>
          )}
          <div className="flex items-center gap-2">
            {s.riding && s.isAir && !s.autoPilot && holdBtn("up", "Naik ketinggian", 1, "bg-butter/95 text-cocoa")}
            {s.riding && s.isAir && !s.autoPilot && holdBtn("down", "Turun ketinggian", -1, "bg-white/90 text-ink")}
            {s.riding && !s.isAir && roundBtn("horn", "Klakson", () => game.snd.horn(), "bg-rose/95 text-plum")}
            {!s.riding && roundBtn("up", "Lompat", () => game.jump(), "bg-white/90 text-ink")}
            {roundBtn(
              vehIcon,
              s.riding ? "Turun kendaraan" : s.canRide ? `Naik ${s.nearHeli ? "helikopter" : s.vehicleName}` : `Panggil ${s.vehicleName}`,
              () => (s.riding || s.canRide ? game.mount() : game.callScooter()),
              "bg-butter/95 text-cocoa",
              "size-12",
              22
            )}
            <button
              aria-label="Menu aksi lainnya"
              aria-expanded={more}
              onPointerDown={(e) => { e.preventDefault(); setMore((v) => !v); }}
              className={`pointer-events-auto grid size-10 touch-none place-items-center rounded-full shadow-md backdrop-blur-sm active:scale-90 ${more ? "bg-ink text-white" : "bg-paper/90 text-ink"}`}
            >
              <Icon n={more ? "x" : "more"} s={18} />
            </button>
          </div>
        </div>
      </>}
    </div>}

    {game && panel === "map" && <BigMap game={game} close={() => setPanel("")} />}
    {game && s && panel === "pass" && <Passport game={game} snap={s} close={() => setPanel("")} go={() => setPanel("")} />}
    {game && s && panel === "gar" && <Garage game={game} snap={s} close={() => setPanel("")} />}
    {game && panel === "set" && <Settings game={game} close={() => setPanel("")} />}
  </main>;
}

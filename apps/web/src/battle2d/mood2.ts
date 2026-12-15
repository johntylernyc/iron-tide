// @ts-nocheck
// Dev-only: "the battle happens on the real territory" concept images (not shipped).
import { demo } from "../combat3d/demo";
import { RULES } from "@game/engine";
import { buildScene2D, actorSize, posAt, aliveAt, rng, W, H } from "./scene2d";
import { drawShot } from "./draw2d";
import { PIECE_DEFS, PIECE_W, PIECE_H } from "../pieces";
import world from "../data/world.json";
import reliefUrl from "../data/relief.jpg";
import biomeData from "@game/design/biomes.json";

const mk = (w = W, h = H) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const loadImg = (src: string) => new Promise<HTMLImageElement>((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(i); i.src = src; });
let relief: HTMLImageElement;
const svgCache = new Map<string, HTMLImageElement>();
async function piece(type: string, color: string) {
  const k = type + color; if (svgCache.has(k)) return svgCache.get(k)!;
  const w = PIECE_W[type], S = 4;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * S}" height="${PIECE_H * S}" viewBox="0 0 ${w} ${PIECE_H}"><defs>${PIECE_DEFS}</defs><use href="#pc-${type}" style="color:${color}"/></svg>`;
  const img = await loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)); svgCache.set(k, img); return img;
}
function bbox(d: string) {
  const subs = d.split("M").filter(Boolean).map((q) => { const n = [...q.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]); const xs = n.map((p) => p[0]), ys = n.map((p) => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; });
  const area = (q) => (q.x1 - q.x0) * (q.y1 - q.y0), big = Math.max(...subs.map(area)), keep = subs.filter((q) => area(q) >= big * 0.1);
  const x0 = Math.min(...keep.map((q) => q.x0)), x1 = Math.max(...keep.map((q) => q.x1)), y0 = Math.min(...keep.map((q) => q.y0)), y1 = Math.max(...keep.map((q) => q.y1));
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}
function noise(w: number, h: number, seed: number, oct = [6, 14, 34, 80, 190]) { const c = mk(w, h), x = c.getContext("2d")!, R = rng(seed); x.fillStyle = "#808080"; x.fillRect(0, 0, w, h); oct.forEach((n, i) => { const sm = mk(n, Math.max(2, Math.round((n * h) / w))), sx = sm.getContext("2d")!, id = sx.createImageData(sm.width, sm.height); for (let q = 0; q < id.data.length; q += 4) { const v = R() * 255; id.data[q] = id.data[q + 1] = id.data[q + 2] = v; id.data[q + 3] = 255; } sx.putImageData(id, 0, 0); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.globalAlpha = 0.5 / (1 + i * 0.35); x.drawImage(sm, 0, 0, w, h); }); x.globalAlpha = 1; return c; }
function grain(ctx, amt, seed = 5) { const d = ctx.getImageData(0, 0, W, H), R = rng(seed); for (let i = 0; i < d.data.length; i += 4) { const n = (R() - 0.5) * amt; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } ctx.putImageData(d, 0, 0); }
function vig(ctx, a, col = "0,0,0") { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 1.05); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
function label(ctx, n, title, sub, dark = true) { ctx.save(); ctx.fillStyle = dark ? "rgba(10,8,5,.8)" : "rgba(245,236,214,.9)"; ctx.fillRect(0, H - 76, W, 76); ctx.fillStyle = dark ? "#f3e4b8" : "#2a2114"; ctx.font = "700 30px Georgia, serif"; ctx.fillText(`${n} · ${title}`, 28, H - 42); ctx.font = "400 19px system-ui, sans-serif"; ctx.fillStyle = dark ? "#d8cfb8" : "#4a3d28"; ctx.fillText(sub, 28, H - 16); ctx.restore(); }

const ALL_LAND = new Path2D(Object.values(world.regions).map((r) => r.d).join("") + world.land);
const MAT = biomeData.mats, REG_BIOME = biomeData.regions;

/** View window in map units that frames `loc` with `pad` of room around it (aspect 16:9 of the frame). */
function view(loc: string, region: number, fillW = 0.5) {
  const b = bbox(world.regions[loc].d), cx = b.x + b.width / 2, cy = b.y + b.height / 2;
  const w = Math.max(b.width / fillW, (b.height / 0.66) * (W / H)), h = w * (H / W);
  return { x: cx - w / 2, y: cy - h / 2, w, h, b, s: W / w };
}
/** Relief of the window, upscaled, with fractal detail added so a 100-pixel territory holds up full screen. */
function terrain(loc: string, v, seed: number, opts = {}) {
  const c = mk(), x = c.getContext("2d")!; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
  x.drawImage(relief, v.x * 2, v.y * 2, v.w * 2, v.h * 2, 0, 0, W, H);
  const n = noise(W, H, seed); x.globalCompositeOperation = "overlay"; x.globalAlpha = opts.detail ?? 0.55; x.drawImage(n, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
  return c;
}
const toScreen = (v) => (x: number, y: number) => [(x - v.x) * v.s, (y - v.y) * v.s];
function mapPath(d: string, v) { const p = new Path2D(); p.addPath(new Path2D(d), new DOMMatrix([v.s, 0, 0, v.s, -v.x * v.s, -v.y * v.s])); return p; }

/** Places the scene's units inside the territory outline, attackers on the side they came from. */
async function units(sc, loc, v, regionPath, ctx, t, opts = {}) {
  const ps = sc.actors.map((a) => posAt(a, t)); const lo = { x0: Math.min(...ps.map((q) => q.x)), x1: Math.max(...ps.map((q) => q.x)), y0: Math.min(...ps.map((q) => q.y)), y1: Math.max(...ps.map((q) => q.y)) }; const b = v.b, bx = (b.x - v.x) * v.s, by = (b.y - v.y) * v.s, bw = b.width * v.s, bh = b.height * v.s;
  const hit = (px, py) => ctx.isPointInPath(regionPath, px, py);
  const out = [];
  for (const a of sc.actors) {
    const p = posAt(a, t), nx = (p.x - lo.x0) / Math.max(1, lo.x1 - lo.x0), ny = (p.y - lo.y0) / Math.max(1, lo.y1 - lo.y0);
    let px = bx + bw * (0.12 + 0.76 * nx), py = by + bh * (0.18 + 0.64 * ny); const cx = bx + bw / 2, cy = by + bh / 2;
    for (let k = 0; k < 30 && !hit(px, py); k++) { px += (cx - px) * 0.12; py += (cy - py) * 0.12; }
    out.push({ a, px, py, img: await piece(a.type, a.color), alive: aliveAt(a, t) });
  }
  return out;
}
const scale = (a) => 0.78 * (a.air ? 1.1 : 1) * (a.sc ?? 1);

function drawUnits(ctx, list, o = {}) {
  for (const u of list.sort((a, b) => (a.a.air ? 1 : 0) - (b.a.air ? 1 : 0) || a.py - b.py)) {
    const w = PIECE_W[u.a.type] * (o.k ?? 3.2) * (u.a.sc ?? 1) * (o.air && u.a.air ? 1.1 : 1), h = w * PIECE_H / PIECE_W[u.a.type], lift = u.a.air ? 18 : 0;
    ctx.save(); ctx.translate(u.px, u.py); if (!u.alive) ctx.globalAlpha = 0.5;
    if (o.shadow) { ctx.save(); ctx.translate(o.shadow[0] * (1 + lift / 20), o.shadow[1] * (1 + lift / 20) + lift); ctx.globalAlpha *= o.shadow[2]; ctx.filter = "brightness(0) blur(3px)"; ctx.rotate(u.a.face < 0 ? Math.PI : 0); ctx.drawImage(u.img, -w / 2, -h / 2, w, h); ctx.restore(); }
    ctx.translate(0, -lift); ctx.rotate((u.a.face < 0 ? Math.PI : 0) + Math.sin(u.px * 12.9 + u.py) * 0.12); ctx.drawImage(u.img, -w / 2, -h / 2, w, h); ctx.restore();
    if (!u.alive) { ctx.fillStyle = "rgba(15,10,5,.5)"; ctx.beginPath(); ctx.ellipse(u.px, u.py, 22, 14, 0, 0, 7); ctx.fill(); }
  }
}
function fireFx(ctx, sc, list, t) {
  const pos = new Map(list.map((u) => [u.a.id, u])); const sh = sc.shots.map((s) => ({ ...s }));
  for (const s of sh) { const a = pos.get(s.shooter), b = pos.get(s.target); if (!a || !b) continue; s.from = [a.px, a.py]; s.to = s.hit ? [b.px, b.py] : [b.px + 40, b.py + 30]; }
  for (const s of sh) if (t >= s.t0 - 0.01 && t < s.t1 + 1.5) drawShot(ctx, s, t);
}
function tileFrame(ctx, regionPath, v, colEdge, depth = 14) {
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 36; ctx.shadowOffsetX = 14; ctx.shadowOffsetY = 20; ctx.fillStyle = colEdge; ctx.fill(regionPath); ctx.restore();
  for (let i = depth; i > 0; i--) { ctx.save(); ctx.translate(i * 0.8, i * 1.1); ctx.fillStyle = i > depth - 3 ? "#1d130a" : "#6b4a2b"; ctx.fill(regionPath); ctx.restore(); }
}

const T = 3.1;
const VARIANTS = [
  { id: "A", title: "The territory as a game tile, on the table", sub: "The battle is fought on the real shape and relief of the territory, lifted off the map as a board piece. Top-down miniatures, real cast shadows.", loc: "rhineland", make: async (sc, loc) => { const c = mk(), x = c.getContext("2d")!, v = view(loc, 0, 0.62); const R = rng(8);
      x.fillStyle = "#2d4a38"; x.fillRect(0, 0, W, H); const fe = noise(W, H, 3); x.globalCompositeOperation = "overlay"; x.globalAlpha = 0.6; x.drawImage(fe, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
      const rp = mapPath(world.regions[loc].d, v); tileFrame(x, rp, v, "#2a1a0e"); x.save(); x.clip(rp); const tr = terrain(loc, v, 4, { detail: 0.7 }); x.drawImage(tr, 0, 0); const m = MAT[REG_BIOME[loc]]; x.globalCompositeOperation = "multiply"; x.fillStyle = m ? m.base : "#aab57a"; x.fillRect(0, 0, W, H); x.globalCompositeOperation = "hard-light"; x.globalAlpha = 0.55; x.drawImage(tr, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
      const sunl = x.createLinearGradient(0, 0, W, H); sunl.addColorStop(0, "rgba(255,240,200,.25)"); sunl.addColorStop(1, "rgba(0,0,0,.25)"); x.fillStyle = sunl; x.fillRect(0, 0, W, H); const u = await units(sc, loc, v, rp, x, T); x.restore(); x.strokeStyle = "rgba(255,240,200,.9)"; x.lineWidth = 3; x.stroke(rp); x.save(); x.clip(rp); drawUnits(x, u, { shadow: [-8, 10, 0.5], k: 2.5 }); fireFx(x, sc, u, T); x.restore(); vig(x, 0.5); grain(x, 8); return c; } },
  { id: "B", title: "The territory as a tile, floating on the atlas", sub: "Same idea in the game's own atlas look: the rest of the world stays as a dimmed map, the fought-over territory rises out of it, relief true to the real ground.", loc: "boot", make: async (sc, loc) => { const c = mk(), x = c.getContext("2d")!, v = view(loc, 0, 0.5);
      x.drawImage(terrain(loc, v, 5, { detail: 0.3 }), 0, 0); x.fillStyle = "#cdbf98"; x.globalCompositeOperation = "multiply"; x.fillRect(0, 0, W, H); x.globalCompositeOperation = "source-over";
      const land = mapPath(Object.values(world.regions).map((r) => r.d).join("") + world.land, v); x.save(); x.globalCompositeOperation = "destination-over"; x.restore();
      const sea = mk(), sx = sea.getContext("2d")!; sx.fillStyle = "#6f98ad"; sx.fillRect(0, 0, W, H); const sn = noise(W, H, 9); sx.globalCompositeOperation = "overlay"; sx.globalAlpha = 0.4; sx.drawImage(sn, 0, 0); sx.globalCompositeOperation = "source-over"; sx.globalAlpha = 1; sx.save(); sx.shadowColor = "rgba(30,60,80,.9)"; sx.shadowBlur = 30; sx.fillStyle = "#000"; sx.fill(land); sx.restore();
      x.save(); x.globalCompositeOperation = "source-over"; const lc = mk(), lx = lc.getContext("2d")!; lx.drawImage(c, 0, 0); lx.globalCompositeOperation = "destination-in"; lx.fill(land); const out = mk(), ox = out.getContext("2d")!; ox.drawImage(sea, 0, 0); ox.save(); ox.globalCompositeOperation = "destination-out"; ox.fill(land); ox.restore(); ox.drawImage(lc, 0, 0); x.restore(); x.clearRect(0, 0, W, H); x.drawImage(out, 0, 0);
      x.fillStyle = "rgba(240,230,205,.0)"; const rp = mapPath(world.regions[loc].d, v); x.fillStyle = "rgba(20,14,8,.35)"; x.fillRect(0, 0, W, H); tileFrame(x, rp, v, "#2a1a0e", 18); x.save(); x.clip(rp); const tr = terrain(loc, v, 4, { detail: 0.75 }); x.drawImage(tr, 0, 0); const m = MAT[REG_BIOME[loc]]; x.globalCompositeOperation = "multiply"; x.fillStyle = m ? m.base : "#aab57a"; x.fillRect(0, 0, W, H); x.globalCompositeOperation = "hard-light"; x.globalAlpha = 0.55; x.drawImage(tr, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; const u = await units(sc, loc, v, rp, x, T); drawUnits(x, u, { shadow: [-7, 9, 0.5], k: 2.4 }); fireFx(x, sc, u, T); x.restore(); x.strokeStyle = "#f3e4b8"; x.lineWidth = 3; x.stroke(rp); vig(x, 0.35, "40,25,10"); grain(x, 7); return c; } },
  { id: "C", title: "Newsreel map: the battle drawn on the real ground", sub: "Like a 1940s animated war map: sepia relief, the territory lit, bold arrows from the real direction of attack, top-down pieces, ink explosions.", loc: "baltic_coast", make: async (sc, loc) => { const c = mk(), x = c.getContext("2d")!, v = view(loc, 0, 0.42);
      const tr = terrain(loc, v, 6, { detail: 0.5 }); x.filter = "sepia(.85) contrast(1.15) brightness(1.08)"; x.drawImage(tr, 0, 0); x.filter = "none"; x.globalCompositeOperation = "multiply"; x.fillStyle = "#e9d6a8"; x.fillRect(0, 0, W, H); x.globalCompositeOperation = "source-over";
      const land = mapPath(Object.values(world.regions).map((r) => r.d).join("") + world.land, v); const rp = mapPath(world.regions[loc].d, v);
      const sea = mk(), sx = sea.getContext("2d")!; sx.fillStyle = "#b9c9c4"; sx.fillRect(0, 0, W, H); sx.strokeStyle = "rgba(60,90,100,.35)"; sx.lineWidth = 1.5; for (let y = 6; y < H; y += 14) { sx.beginPath(); for (let px = 0; px <= W; px += 20) sx.lineTo(px, y + Math.sin(px * 0.05 + y) * 2.5); sx.stroke(); } sx.globalCompositeOperation = "destination-out"; sx.fill(land); x.drawImage(sea, 0, 0);
      x.save(); x.fillStyle = "rgba(60,40,15,.28)"; x.fillRect(0, 0, W, H); x.globalCompositeOperation = "destination-out"; x.fill(rp); x.restore(); x.fillStyle = "rgba(60,40,15,.28)"; const dim = mk(), dx = dim.getContext("2d")!; dx.fillStyle = "rgba(70,45,15,.38)"; dx.fillRect(0, 0, W, H); dx.globalCompositeOperation = "destination-out"; dx.fill(rp); x.drawImage(dim, 0, 0);
      x.strokeStyle = "#2a1a0a"; x.lineWidth = 5; x.setLineDash([16, 8]); x.stroke(rp); x.setLineDash([]);
      const u = await units(sc, loc, v, rp, x, T); const b = v.b, bx = (b.x - v.x) * v.s, by = (b.y - v.y) * v.s, bw = b.width * v.s, bh = b.height * v.s;
      const arrow = (x0, y0, x1, y1, col) => { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, wd = 34; x.save(); x.beginPath(); x.moveTo(x0 + nx * wd * 0.5, y0 + ny * wd * 0.5); x.lineTo(x1 - dx / L * 60 + nx * wd * 0.5, y1 - dy / L * 60 + ny * wd * 0.5); x.lineTo(x1 - dx / L * 60 + nx * wd, y1 - dy / L * 60 + ny * wd); x.lineTo(x1, y1); x.lineTo(x1 - dx / L * 60 - nx * wd, y1 - dy / L * 60 - ny * wd); x.lineTo(x1 - dx / L * 60 - nx * wd * 0.5, y1 - dy / L * 60 - ny * wd * 0.5); x.lineTo(x0 - nx * wd * 0.5, y0 - ny * wd * 0.5); x.closePath(); x.fillStyle = col; x.globalAlpha = 0.9; x.fill(); x.globalAlpha = 1; x.lineWidth = 4; x.strokeStyle = "#1a0f06"; x.stroke(); x.restore(); };
      const atkW = !sc.atkEast, ay = by + bh * 0.45; arrow(atkW ? bx - 160 : bx + bw + 160, ay, atkW ? bx + bw * 0.45 : bx + bw * 0.55, ay + 20, "#c43a2a"); arrow(atkW ? bx - 120 : bx + bw + 120, ay + bh * 0.28, atkW ? bx + bw * 0.35 : bx + bw * 0.65, ay + bh * 0.2, "#c43a2a");
      x.save(); x.clip(rp); drawUnits(x, u, { shadow: [-4, 5, 0.45], k: 2.3 }); x.restore();
      for (const s of sc.shots) if (s.hit && T >= s.t1 - 0.3 && T < s.t1 + 1.2) { const t = u.find((q) => q.a.id === s.target); if (!t) continue; x.save(); x.translate(t.px, t.py); x.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 22 : 46; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fillStyle = "#ffd23a"; x.fill(); x.lineWidth = 3.5; x.strokeStyle = "#1a0f06"; x.stroke(); x.beginPath(); x.arc(0, 0, 14, 0, 7); x.fillStyle = "#fff6c8"; x.fill(); x.restore(); }
      x.fillStyle = "#1a0f06"; x.font = "900 54px Impact, 'Arial Black', sans-serif"; x.textAlign = "center"; x.fillText("THE BATTLE FOR " + (RULES.regions[loc]?.name ?? loc).toUpperCase(), W / 2, 76); x.textAlign = "left"; vig(x, 0.45, "60,35,10"); grain(x, 20); return c; } },
  { id: "D", title: "True-colour satellite: the real ground, full bleed", sub: "No tile, no frame: the territory's actual relief fills the screen with land-cover colour, hard top-down shadows and fire effects. Border shown as a thin line.", loc: "iberian_mesa", make: async (sc, loc) => { const c = mk(), x = c.getContext("2d")!, v = view(loc, 0, 0.78); const tr = terrain(loc, v, 7, { detail: 0.85 });
      x.drawImage(tr, 0, 0); const m = MAT[REG_BIOME[loc]] ?? MAT.farmland; x.globalCompositeOperation = "multiply"; x.fillStyle = m.base; x.fillRect(0, 0, W, H); x.globalCompositeOperation = "soft-light"; x.globalAlpha = 0.9; x.drawImage(tr, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
      const land = mapPath(Object.values(world.regions).map((r) => r.d).join("") + world.land, v), rp = mapPath(world.regions[loc].d, v);
      const sea = mk(), sx = sea.getContext("2d")!; sx.fillStyle = "#1f4b66"; sx.fillRect(0, 0, W, H); const sn = noise(W, H, 12); sx.globalCompositeOperation = "overlay"; sx.globalAlpha = 0.5; sx.drawImage(sn, 0, 0); sx.globalAlpha = 1; sx.globalCompositeOperation = "destination-out"; sx.fill(land); sx.save(); sx.globalCompositeOperation = "source-over"; sx.restore(); x.save(); x.shadowColor = "rgba(150,210,220,.6)"; x.shadowBlur = 24; x.drawImage(sea, 0, 0); x.restore(); x.drawImage(sea, 0, 0);
      x.strokeStyle = "rgba(255,245,220,.85)"; x.lineWidth = 2.5; x.setLineDash([14, 8]); x.stroke(rp); x.setLineDash([]); const u = await units(sc, loc, v, rp, x, T);
      drawUnits(x, u, { shadow: [-10, 12, 0.6], k: 2.5 }); fireFx(x, sc, u, T); for (const q of u) if (!q.alive) { for (let i = 0; i < 5; i++) { const k = (i / 5 + T * 0.2) % 1; x.fillStyle = `rgba(30,28,26,${(1 - k) * 0.5})`; x.beginPath(); x.arc(q.px + k * 40, q.py - k * 120, 10 + k * 30, 0, 7); x.fill(); } }
      vig(x, 0.5, "5,10,20"); grain(x, 12); return c; } },
  { id: "E", title: "Game tile, second territory (long, thin)", sub: "Same tile idea on a hard shape: Britain's long coast and the sea around it stay visible; attackers come in over the water.", loc: "brit_isles", make: async (sc, loc) => { return await VARIANTS[0].make(sc, loc); } },
];
(window as any).__m2 = async (i: number) => { relief = relief ?? (await loadImg(reliefUrl)); const V = VARIANTS[i]; const r = demo("land", 3); r.loc = V.loc; r.terrain = RULES.regions[V.loc]?.terrain ?? "plains"; r.name = RULES.regions[V.loc]?.name ?? V.loc; const sc = buildScene2D(r); const c = await V.make(sc, V.loc); label(c.getContext("2d")!, V.id, V.title, V.sub); return c.toDataURL("image/jpeg", 0.92); };

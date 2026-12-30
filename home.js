// 방과 정원: 배경, 가구, 하늘, 꾸미기 화면. app.js가 넘겨주는 api로 저장과 알림을 쓴다.
import * as G from "./game.js";
import * as D from "./data.js";
import { KINDS, DESIGNS, art, paperCSS } from "./furniture.js";
import { drawPub } from "./pub.js";
const $ = id => document.getElementById(id), stage = $("stage"), now = () => Date.now();
const el = (tag, cls = "", text = "") => { const e = document.createElement(tag); e.className = cls; e.textContent = text; if (tag === "button") e.type = "button"; return e; };
const NAMES = { room: D.PROPS, yard: D.YARD }, PAPER_NAMES = { wall: "벽지", floor: "바닥", ground: "땅" };
let api, view = "room", edit = false, tab = "items", kind = 0, design = 0, picked = null, shown = "";

new ResizeObserver(() => stage.style.setProperty("--w", stage.clientWidth / 1000 + "px")).observe(stage);

/* ---- 장면 ---- */
function scene() {
  const s = api.s, k = G.sky(now()), box = $("scene"), sky = `<div class="sky ${k.phase}"><i class="orb"></i>${k.weather === "clear" ? "" : `<i class="${k.weather}"></i>`}</div>`;
  shown = [view, k.phase, k.weather, G.starUp(s, now())].join();
  box.innerHTML = view === "room" ? `<div class="wall"></div><div class="floor"></div><div class="window">${sky}</div><div class="shade ${k.phase}"></div>` : `${sky}<div class="ground"></div><div class="shade ${k.phase}"></div>`;
  if (view === "room") { box.querySelector(".wall").style.background = paperCSS("wall", s.room.wall); box.querySelector(".floor").style.background = paperCSS("floor", s.room.floor); }
  else box.querySelector(".ground").style.background = paperCSS("ground", s.yard.ground);
  s[view].items.forEach(t => box.append(thing(t)));
  if (view === "yard") s.garden.slice(-12).forEach((g, i) => { // 많아지면 최근 12마리만 나온다
    const b = el("button", "pub friend"); b.ariaLabel = `${g.name} 만나기`; drawPub(b, g.look);
    const y = 90 + i * 173 % 380; b.style.cssText += `left:calc(var(--w)*${130 + i * 311 % 740});bottom:calc(var(--w)*${y});z-index:${3002 - y};animation-delay:-${i * 1.7}s;animation-duration:${7 + i % 4}s`;
    const day = t => new Date(t).toLocaleDateString("ko-KR", { month: "long", day: "numeric" });
    b.onclick = () => { api.chat(g.look, b); api.say(`${g.name} · ${day(g.born)}에 만나 ${day(g.done)}에 완성`); }; box.append(b);
  });
  if (G.starUp(s, now()) && !edit) {
    const b = el("button", "meteor", "🌟"); b.ariaLabel = "별똥별 잡기";
    b.onclick = () => { if (!G.catchStar(api.s, now())) return; api.save(); api.render(); api.sing(784, 1047, 1319); b.remove(); api.say(`별똥별이다! 별가루 ${G.STAR_DUST}개를 받았어요.`); }; box.append(b);
  }
  stage.classList.toggle("yard", view === "yard"); stage.classList.toggle("editing", edit);
}
function place(e, t) { const flat = KINDS[view][t.k][3]; e.style.left = `calc(var(--w)*${t.x})`; e.style.bottom = `calc(var(--w)*${t.y})`; e.style.zIndex = flat ? 1 : 3002 - t.y; }
function thing(t) {
  const e = el("button", "thing"); e.innerHTML = art(view, t.k, t.d); e.ariaLabel = `${NAMES[view][t.k]} 옮기기`; e.style.width = `calc(var(--w)*${KINDS[view][t.k][0] * 2.5})`; e.disabled = !edit; place(e, t);
  e.classList.toggle("picked", edit && t === picked);
  let from = null;
  const choose = () => { picked = t; kind = t.k; design = t.d; tab = "items"; for (const o of $("scene").querySelectorAll(".thing")) o.classList.toggle("picked", o === e); drawDeco(); };
  const slide = (x, y) => { G.moveTo(t, x, Math.min(y, stage.clientHeight / stage.clientWidth * 1000 - 60)); place(e, t); }; // 위로 화면 밖까지 나가지 않게
  e.onpointerdown = ev => { if (!edit) return; ev.preventDefault(); e.focus({ preventScroll: true }); try { e.setPointerCapture(ev.pointerId); } catch {} from = { x: ev.clientX, y: ev.clientY, tx: t.x, ty: t.y }; choose(); };
  e.onpointermove = ev => { if (from) { const k = 1000 / stage.clientWidth; slide(from.tx + (ev.clientX - from.x) * k, from.ty - (ev.clientY - from.y) * k); } };
  e.onpointerup = e.onpointercancel = () => { if (from) { from = null; api.save(); } };
  e.onfocus = () => { if (edit && picked !== t) choose(); };
  e.onkeydown = ev => { const m = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, 20], ArrowDown: [0, -20] }[ev.key]; if (m && edit) { ev.preventDefault(); slide(t.x + m[0], t.y + m[1]); api.save(); } };
  return e;
}
stage.addEventListener("pointerdown", e => { if (edit && picked && !e.target.closest(".thing")) { picked = null; scene(); drawDeco(); } });

/* ---- 꾸미기 ---- */
export function decorate() { if (edit) return; $("bubble").hidden = true; const h = $("panel").offsetHeight; $("panel").style.height = Math.max(300, h) + "px"; edit = true; tab = "items"; picked = null; design = 0; scene(); drawPanel(); drawDeco(); api.say("가구를 끌어서 원하는 곳에 놓아 보세요."); }
function drawPanel() {
  $("careBox").hidden = edit || view !== "room"; $("yardBox").hidden = edit || view !== "yard"; $("deco").hidden = !edit;
  if (view === "yard" && !edit) {
    const n = api.s.garden.length, g = G.yardGifts(api.s, now());
    $("yardText").textContent = !n ? "펍을 완성하면 여기서 함께 지내요. 정원은 지금부터 꾸밀 수 있어요." : g ? `펍들이 특별 먹이 ${g}개를 모아 두었어요.` : `완성한 펍 ${n}마리가 지내고 있어요. 선물은 하루에 하나씩 모아 둬요.`;
    $("yardGift").hidden = !g; $("yardGift").textContent = `선물 ${g}개 받기`;
  }
}
const swatch = (part, i) => { const d = el("span", "swatch"); d.style.background = paperCSS(part, i); return d; };
const drawing = (k, d) => { const e = el("span", "thumb"); e.innerHTML = art(view, k, d); return e; };
function chip(pic, name, small, on, click) { const b = el("button", "chip"); b.append(pic, el("span", "", name), el("small", "", small)); b.ariaPressed = on; b.onclick = click; return b; }
function fill(id, chips) { const at = $(id).scrollLeft; $(id).replaceChildren(...chips); $(id).scrollLeft = at; }
function drawDeco() {
  const s = api.s, parts = view === "room" ? ["wall", "floor"] : ["ground"];
  $("decoDust").textContent = `별가루 ${s.dust}`;
  $("decoTabs").replaceChildren(...["items", ...parts].map(p => { const b = el("button", "", p === "items" ? "가구" : PAPER_NAMES[p]); b.ariaPressed = p === tab; b.onclick = () => { tab = p; picked = null; scene(); drawDeco(); }; return b; }));
  $("decoKinds").hidden = tab !== "items";
  const act = $("decoAct"), off = $("decoOff"); off.hidden = !(tab === "items" && picked);
  if (tab !== "items") {
    const cur = s[view][tab];
    fill("decoDesigns", DESIGNS.map((d, i) => chip(swatch(tab, i), d.name, i === cur ? "사용 중" : s.papers[tab][i] ? "보유" : `💫 ${G.PAPER_PRICE}`, i === design, () => { design = i; if (s.papers[tab][i]) { G.paper(s, tab, i); api.save(); scene(); } drawDeco(); })));
    const has = s.papers[tab][design], short = G.PAPER_PRICE - s.dust;
    act.textContent = design === cur ? "사용 중이에요" : has ? "바르기" : short > 0 ? `별가루 ${short} 부족` : `별가루 ${G.PAPER_PRICE}로 바르기`; act.disabled = design === cur || !has && short > 0;
    act.onclick = () => { if (G.paper(s, tab, design)) { api.save(); api.render(); api.sing(659, 784); scene(); drawDeco(); } };
    return;
  }
  fill("decoKinds", KINDS[view].map((_, k) => { const n = G.owned(s, view, k); return chip(drawing(k, k === kind ? design : 0), NAMES[view][k], n ? `${n - G.spare(s, view, k)} / ${n} 배치` : `💫 ${G.PRICE[view][k]}`, k === kind, () => { kind = k; picked = null; scene(); drawDeco(); }); }));
  fill("decoDesigns", DESIGNS.map((d, i) => chip(drawing(kind, i), d.name, "", i === design, () => { design = i; if (picked) { picked.d = i; api.save(); scene(); } drawDeco(); })));
  const free = G.spare(s, view, kind), price = G.PRICE[view][kind], full = G.owned(s, view, kind) >= G.MAX_SAME, short = price - s.dust;
  act.textContent = free ? (picked ? "하나 더 놓기" : "놓기") : full ? `최대 ${G.MAX_SAME}개까지예요` : short > 0 ? `별가루 ${short} 부족` : `별가루 ${price}로 ${G.owned(s, view, kind) ? "하나 더 " : ""}사서 놓기`; act.disabled = !free && (full || short > 0);
  act.onclick = async () => {
    if (!G.spare(s, view, kind) && !G.buy(s, view, kind)) return;
    const n = s[view].items.length; picked = G.put(s, view, kind, design, 500 + (n * 137 % 400 - 200), view === "room" ? 60 + n * 53 % 120 : 60 + n * 71 % 260);
    const gift = G.decoGift(s); api.save(); api.render(); api.sing(523, 784); scene(); drawDeco();
    if (gift) { await api.showGift(`가구 ${s.decoGifts * G.DECO_STEP}개 배치!`, gift); drawDeco(); }
  };
  off.onclick = () => { s[view].items.splice(s[view].items.indexOf(picked), 1); picked = null; api.save(); scene(); drawDeco(); };
}
function done() { edit = false; picked = null; $("panel").style.height = ""; scene(); drawPanel(); api.render(); api.speak(view === "room" ? "우와, 멋진 방이에요!" : "정원이 더 예뻐졌어요!"); }

/* ---- 오가기 ---- */
export function go(v) { $("bubble").hidden = true; view = v; edit = false; picked = null; kind = 0; $("panel").style.height = ""; scene(); drawPanel(); api.render(); }
export function refresh() { // 시각이나 날씨가 바뀌었을 때만 다시 그린다
  if (!edit) { const s = api.s, k = G.sky(now()); if (shown !== [view, k.phase, k.weather, G.starUp(s, now())].join()) scene(); drawPanel(); }
}
export function reset() { edit = false; picked = null; $("panel").style.height = ""; scene(); drawPanel(); } // 다른 기록을 불러왔을 때
export function init(a) {
  api = a;
  $("decoBtn").onclick = $("yardDeco").onclick = decorate; $("decoDone").onclick = done;
  $("yardBtn").onclick = () => { go("yard"); api.say(api.s.garden.length ? "정원에 놀러 왔어요." : "아직 조용한 정원이에요."); };
  $("homeBtn").onclick = () => { go("room"); api.speak("집에 왔다!"); };
  $("yardGift").onclick = async () => { const r = G.takeYardGifts(api.s, now()); if (!r) return; api.save(); drawPanel(); await api.showGift("정원 친구들의 선물", r); };
  scene(); drawPanel();
}

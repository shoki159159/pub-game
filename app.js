import * as G from "./game.js";
import * as D from "./data.js";
import { play } from "./games.js";
import * as home from "./home.js";
import { speakSound, linesOf } from "./voice.js";
import { TABLES, PART_NAMES, DEFS, drawPub } from "./pub.js";
const $ = id => document.getElementById(id), KEY = "pub-game-2", OLD = "pub-game", now = () => Date.now();
const calm = matchMedia("(prefers-reduced-motion: reduce)");
document.body.insertAdjacentHTML("afterbegin", DEFS);

/* ---- 저장 ---- */
let s;
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY) ?? localStorage.getItem(OLD); if (raw) return G.parse(JSON.parse(raw)); }
  catch { try { localStorage.setItem(KEY + "-broken", raw); } catch {} } // 못 읽은 기록은 지우지 않고 따로 둔다
  return G.newGame(now());
}
function save() {
  s.last = now();
  try { localStorage.setItem(KEY, JSON.stringify(s)); }
  catch { say("저장 공간이 막혀 있어요. 메뉴에서 백업 코드를 복사해 두세요."); }
}

/* ---- 소리 ---- */
let audio;
function sing(...notes) {
  if (!s.sound) return;
  try {
    audio ??= new AudioContext(); audio.resume();
    notes.forEach((f, i) => {
      const t = audio.currentTime + i * .11, o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .7);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .75);
    });
  } catch {} // 소리가 안 나와도 게임은 계속
}

function voice(look) { if (!s.sound) return; try { audio ??= new AudioContext(); audio.resume(); speakSound(audio, look); } catch {} }

/* ---- 화면 ---- */
const CARE = {
  full: { name: "배부름", act: "먹이", item: "간식", bit: "🍪", say: ["냠냠, 맛있다!", "오물오물", "한 입 더!"], notes: [392, 523], icon: '<path d="M3 12h18a9 9 0 0 1-6 7H9a9 9 0 0 1-6-7ZM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4"/>' },
  happy: { name: "행복", act: "놀기", item: "장난감", bit: "⭐", say: ["신난다!", "또 하자!", "데굴데굴"], notes: [523, 659, 784], icon: '<circle cx="12" cy="12" r="9"/><path d="M4 8c5 1 11 6 12 12M9 3.500c1 5 6 9 12 9"/>' },
  shine: { name: "반짝임", act: "닦기", item: "거품비누", bit: "✨", say: ["뽀득뽀득", "반짝반짝!", "개운해"], notes: [784, 988], icon: '<path d="M12 3c4 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11ZM9.500 15a2.500 2.500 0 0 0 2.500 2.500"/>' },
};
const pick = a => a[Math.floor(Math.random() * a.length)];
const say = t => { $("say").textContent = t; }; // 안내 글
let quiet;
function speak(text, who = $("pub")) { // 펍이 하는 말: 머리 위 말풍선
  const box = $("bubble"), st = $("stage").getBoundingClientRect(), r = who.getBoundingClientRect();
  if (!r.width) return say(text); // 정원에 있어서 키우는 펍이 안 보일 때
  say(""); clearTimeout(quiet); box.hidden = false; box.firstChild.textContent = text;
  const w = box.offsetWidth, x = r.x - st.x + r.width / 2, left = Math.max(10, Math.min(st.width - w - 10, x - w / 2)), ears = who.querySelector(".back").childElementCount ? r.height * .3 : 0;
  const top = document.querySelector("header").getBoundingClientRect().bottom - st.y + 8;
  box.style.left = left + "px"; box.style.top = Math.max(top, r.y - st.y - ears - box.offsetHeight - 14) + "px"; box.style.setProperty("--tail", Math.max(18, Math.min(w - 18, x - left)) + "px");
  if (!calm.matches) box.animate([{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1.05)", opacity: 1, offset: .7 }, { transform: "none" }], { duration: 260, easing: "ease-out" });
  quiet = setTimeout(() => { box.hidden = true; }, 2200 + text.length * 70);
}
let lastLine;
function chat(look, who) { // 만졌을 때: 모습에 맞는 목소리와 말. 같은 말을 연달아 하지 않는다
  lastLine = pick(linesOf(look).filter(t => t !== lastLine)); voice(look); speak(lastLine, who);
}

for (const k of G.CARE) {
  const c = CARE[k], el = document.createElement("div"); el.className = "care"; el.id = k;
  el.innerHTML = `<b>${c.name} <span></span></b><div class="bar"><i></i></div><button class="act"><svg viewBox="0 0 24 24">${c.icon}</svg>${c.act}<small></small></button><button class="item"></button>`;
  el.querySelector(".act").onclick = () => {
    if (G.care(s, k, now())) return cared(k);
    say(G.isFull(s, k) ? `${c.name}은 가득 찼어요.` : `${c.act}는 조금 뒤에 다시 할 수 있어요.`);
  };
  el.querySelector(".item").onclick = () => {
    if (k === "full") return openFood();
    if (G.useItem(s, k)) return cared(k);
    say(G.isFull(s, k) ? `${c.name}은 가득 찼어요.` : `${c.item}${k === "shine" ? "는" : "은"} 미니게임에서 받을 수 있어요.`);
  };
  $("cares").append(el);
}
function cared(k, words = pick(CARE[k].say), bit = CARE[k].bit) {
  wake(); save(); render(); sing(...CARE[k].notes);
  speak(G.canEvolve(s) ? "몸이 간질간질해요. 진화할 수 있어요!" : words);
  hop(); burst(bit); dexBonus();
}
function hop() { if (!calm.matches) $("pub").animate([{ transform: "none" }, { transform: "scale(1.06,.92)" }, { transform: "translateY(-9%) scale(.97,1.04)" }, { transform: "none" }], { duration: 480, easing: "ease-out" }); }
function burst(ch) {
  if (calm.matches) return;
  for (let i = 0; i < 6; i++) {
    const b = document.createElement("span"), a = Math.PI * (1.1 + i * .16); b.className = "bit"; b.textContent = ch; b.ariaHidden = true;
    $("stage").append(b);
    b.animate([{ transform: "translate(-50%,-50%) scale(.3)", opacity: 0 }, { opacity: 1, offset: .3 }, { transform: `translate(calc(-50% + ${Math.cos(a) * 130}px), calc(-50% + ${Math.sin(a) * 130}px)) scale(1)`, opacity: 0 }], { duration: 900, delay: i * 40, fill: "both", easing: "ease-out" }).onfinish = () => b.remove();
  }
}
function render() {
  G.refill(s, now());
  const done = s.stage === G.FINAL;
  $("name").textContent = s.name;
  $("stageName").textContent = done ? "완성" : `진화 ${s.stage} / ${G.FINAL}`;
  $("dust").textContent = `별가루 ${s.dust}`;
  $("sound").ariaLabel = s.sound ? "소리 끄기" : "소리 켜기";
  $("sound").innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6l-5 4ZM${s.sound ? "16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11" : "17 10l4 4M21 10l-4 4"}"/></svg>`;
  $("cares").hidden = done;
  for (const k of G.CARE) {
    const el = $(k), need = G.NEED[s.stage] ?? 1, full = G.isFull(s, k), c = s.charge[k];
    const left = Math.max(1, Math.ceil((c.at + G.CHARGE_MS - now()) / 60e3));
    el.querySelector("b span").textContent = `${Math.round(s.fill[k] / need * 100)}%`;
    el.querySelector(".bar i").style.transform = `scaleX(${s.fill[k] / need})`;
    el.querySelector("small").textContent = full ? "가득!" : c.n ? `${c.n}번 가능` : `${left}분 뒤`;
    el.querySelector(".act").ariaDisabled = full || !c.n;
    const have = k === "full" ? sum(s.foods) : s.items[k], item = el.querySelector(".item"); item.textContent = `${CARE[k].item} ${have}`; item.ariaDisabled = k !== "full" && (full || !have);
  }
  const left = s.walk && G.walkLeft(s, now());
  $("walkBtn").lastChild.textContent = !s.walk ? "산책" : !left ? "선물 도착" : left > 3600e3 ? `${Math.ceil(left / 3600e3)}시간 뒤` : `${Math.ceil(left / 60e3)}분 뒤`;
  $("walkBtn").classList.toggle("ready", left === 0);
  $("evolveBtn").hidden = !done && !G.canEvolve(s);
  $("evolveBtn").textContent = done ? "새 펍 맞이하기" : "진화하기";
}
const sum = a => a.reduce((x, y) => x + y, 0);
const span = ms => { const m = Math.ceil(ms / 60e3); return m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""}`; };
const redraw = () => drawPub($("pub"), s.look);

/* ---- 시선, 쓰다듬기, 잠 ---- */
let tx = 0, ty = 0, x = 0, y = 0, last = 0, running = false;
function look(nx, ny) {
  const d = Math.max(1, Math.hypot(nx, ny)); tx = nx / d; ty = ny / d;
  if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
}
function tick(t) {
  const k = 1 - Math.exp(-(t - last) / 110); last = t; x += (tx - x) * k; y += (ty - y) * k;
  running = Math.hypot(tx - x, ty - y) > .001; if (!running) { x = tx; y = ty; }
  $("pub").style.setProperty("--x", x); $("pub").style.setProperty("--y", y);
  if (running) requestAnimationFrame(tick);
}
function lookAt(e) { const r = $("pub").getBoundingClientRect(); look((e.clientX - r.x - r.width / 2) / (innerWidth / 2), (e.clientY - r.y - r.height / 2) / (innerHeight / 2)); }
addEventListener("pointermove", lookAt); addEventListener("pointerdown", lookAt);
for (const n of ["pointerup", "pointercancel"]) addEventListener(n, e => { if (e.pointerType !== "mouse") look(0, 0); });

const asleep = () => $("pub").classList.contains("sleep");
function wake() { $("pub").classList.remove("sleep"); }
function hello() {
  if (now() - s.last >= G.SLEEP_MS) { $("pub").classList.add("sleep"); say("새근새근 자고 있어요. 톡 만져 보세요."); }
  else speak(s.walk && !G.walkLeft(s, now()) ? "산책에서 선물을 가져왔어요!" : G.canEvolve(s) ? "몸이 간질간질해요. 진화할 수 있어요!" : "안녕! 만나서 반가워요.");
}
$("pub").onclick = () => {
  if (asleep()) { wake(); save(); hop(); voice(s.look); return speak("잘 잤다! 와 줘서 기뻐요."); }
  hop(); chat(s.look);
};

/* ---- 진화 ---- */
let draft, tab, busy = false;
$("evolveBtn").onclick = async () => {
  if (busy) return;
  if (s.stage === G.FINAL) {
    if (await ask("새 펍을 맞이할까요?", `${s.name}은 정원에서 지내고, 아이템과 별가루는 도감도 그대로 이어집니다.`, "맞이하기") && G.nextPub(s, now())) { save(); await reveal(); voice(s.look); speak("처음 뵙겠습니다! 이름을 지어 주세요."); }
    return;
  }
  if (!G.canEvolve(s)) return;
  draft = { ...s.look }; tab = G.PARTS[s.stage];
  $("evoTitle").textContent = `${s.stage + 1}번째 진화: ${PART_NAMES[tab]}${tab === "wing" ? "를" : tab === "horn" ? "을" : tab === "pattern" ? "를" : "을"} 골라 주세요`;
  drawPub($("evoPub"), draft); drawPicks(); $("evo").showModal();
};
function drawPicks() {
  $("tabs").replaceChildren(...G.PARTS.slice(0, s.stage + 1).map(p => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = PART_NAMES[p]; b.ariaPressed = p === tab;
    b.onclick = () => { tab = p; drawPicks(); $("picks").scrollTop = 0; }; return b;
  }));
  $("picks").replaceChildren(...TABLES[tab].map(([name], i) => {
    const b = document.createElement("button"), d = document.createElement("span"); b.type = "button"; b.ariaPressed = draft[tab] === i;
    d.className = "pub"; drawPub(d, { ...draft, [tab]: i }); b.append(d, name);
    b.onclick = () => { draft[tab] = i; drawPub($("evoPub"), draft); for (const o of $("picks").children) o.ariaPressed = o === b; voice(draft); }; return b; // 고를 때 목소리도 미리 듣는다
  }));
}
$("evoOk").onclick = async () => {
  const gift = G.evolve(s, draft); if (!gift) return;
  save(); $("evo").close(); await reveal();
  voice(s.look); speak(s.stage === G.FINAL ? "완성! 저는 세상에 하나뿐이에요." : "짠! 새 목소리 어때요?");
  await new Promise(r => setTimeout(r, 1600)); // 새 목소리를 듣고 나서 선물
  await showGift(`${s.stage}번째 진화 선물`, gift);
};
async function reveal() { // 기록은 이미 저장됐다. 여기는 빛에 싸였다가 나타나는 연출만
  busy = true; wake(); say("");
  const anim = async f => { if (!calm.matches && !document.hidden) await $("pub").animate(f, { duration: 850, easing: "ease-in-out", fill: "forwards" }).finished; };
  sing(392, 523, 659, 784, 1047);
  const a = { filter: "brightness(1) blur(0px)", transform: "none" }, b = { filter: "brightness(4) blur(8px)", transform: "scale(.72)" };
  await anim([a, b]); redraw(); render(); await anim([b, a]);
  $("pub").getAnimations().forEach(n => n.cancel()); burst("✨"); busy = false;
}
function ask(title, text, yes) {
  $("askTitle").textContent = title; $("askText").textContent = text; $("askYes").textContent = yes;
  $("ask").returnValue = ""; $("ask").showModal();
  return new Promise(r => $("ask").addEventListener("close", () => r($("ask").returnValue === "yes"), { once: true }));
}

/* ---- 보상 ---- */
const closed = id => new Promise(r => $(id).addEventListener("close", r, { once: true }));
const row = ([icon, name], more = "") => { const li = document.createElement("li"), i = document.createElement("span"); i.textContent = icon; i.ariaHidden = true; li.append(i, name + more); return li; };
async function showGift(title, r, note = "") {
  const rows = [], n = {};
  if (r.souvenir !== undefined) rows.push(row(D.SOUVENIRS[r.souvenir], r.isNew ? " (새로 발견!)" : ` (${s.souvenirs[r.souvenir]}개째)`));
  if (r.prop !== undefined) { rows.push(row(["🛋️", D.PROPS[r.prop]], " (방 소품)")); note ||= "꾸미기에서 방에 놓아 보세요."; }
  for (const f of r.foods ?? []) n[f] = (n[f] ?? 0) + 1;
  for (const f in n) rows.push(row(D.FOODS[f], ` ${n[f]}개`));
  if (r.happy) rows.push(row(["🧸", "장난감"], ` ${r.happy}개`));
  if (r.shine) rows.push(row(["🧼", "거품비누"], ` ${r.shine}개`));
  if (r.dust) rows.push(row(["💫", "별가루"], ` ${r.dust}`));
  $("giftTitle").textContent = title; $("giftList").replaceChildren(...rows); $("giftNote").textContent = note; $("giftNote").hidden = !note;
  render(); sing(659, 784, 1047); $("gift").showModal(); await closed("gift"); return dexBonus();
}
function dexBonus() { // 도감 10칸마다. 앱이 꺼져서 못 받았어도 다음에 켤 때 받는다
  if ($("gift").open) return;
  const r = G.dexGift(s); if (!r) return;
  save(); return showGift(`도감 ${s.dexGifts * G.DEX_STEP}칸 달성!`, r);
}

/* ---- 특별 먹이 ---- */
const cell = (icon, name, small, tag = "div") => { const e = document.createElement(tag), i = document.createElement("span"), t = document.createElement("small"); i.className = "pic"; i.textContent = icon; t.textContent = small; e.append(i, name, t); return e; };
function openFood() {
  const full = G.isFull(s, "full");
  $("foodText").textContent = full ? "배부름이 가득 찼어요." : !sum(s.foods) ? "산책이나 별 받기에서 얻을 수 있어요." : s.found ? `제일 좋아하는 맛: ${D.FOODS[s.taste][1]} (두 배로 배불러요)` : "좋아하는 맛을 찾아 주세요. 두 배로 배부르고 선물도 있어요.";
  $("foods").replaceChildren(...D.FOODS.map(([icon, name], i) => {
    const b = cell(icon, name, `${s.foods[i]}개${s.found && i === s.taste ? " ♥" : ""}`, "button"); b.type = "button"; b.disabled = full || !s.foods[i];
    b.onclick = async () => {
      const r = G.feed(s, i); if (!r) return;
      $("food").close(); cared("full", r.love ? "이거야! 제일 좋아하는 맛!" : pick(["맛있다! 그런데 더 좋아하는 게 있어요.", "음, 괜찮은 맛이에요.", "냠냠, 고마워요!"]), r.love ? "💜" : icon);
      if (r.gift) await showGift("좋아하는 맛을 찾았어요!", r.gift);
    };
    return b;
  }));
  $("food").showModal();
}

/* ---- 미니게임 ---- */
let stop; const chosen = [];
const openGames = () => { D.GAMES.forEach((_, i) => { chosen[i] = G.openStage(s, i); }); drawGames(); $("games").showModal(); };
$("gamesBtn").onclick = openGames;
function drawGames() {
  render(); const n = s.charge.happy.n;
  $("gamesText").textContent = n ? `놀기 ${n}번 가능. 한 판에 1번을 쓰고 행복도 올라요.` : "지금은 연습이에요. 보상은 놀기가 다시 차면 받고, 단계는 연습으로도 열려요.";
  $("gameList").replaceChildren(...D.GAMES.map((g, i) => {
    const card = document.createElement("section"), top = cell(g.icon, "", g.how), t = document.createElement("b"), w = document.createElement("small"), bar = document.createElement("div");
    const stage = chosen[i], max = G.openStage(s, i), goal = G.level(i, stage).goal, box = stage % G.BOX_STEP === 0 && stage > s.cleared[i];
    card.className = "gameCard"; top.className = "wide"; bar.className = "stages"; t.textContent = g.name; w.className = "prize"; w.textContent = box ? "첫 통과 선물 상자" : n ? `${g.item} + 별가루` : "연습"; top.children[0].after(t, w);
    const move = (text, label, d) => { const b = document.createElement("button"); b.type = "button"; b.textContent = text; b.ariaLabel = `${g.name} ${label}`; b.disabled = stage + d < 1 || stage + d > max; b.onclick = () => { chosen[i] += d; drawGames(); }; return b; };
    const now = document.createElement("span"), go = document.createElement("button"); now.textContent = `${stage}단계`; now.append(Object.assign(document.createElement("small"), { textContent: ` 목표 ${goal}${stage <= s.cleared[i] ? " ✓" : ""}` }));
    go.type = "button"; go.className = "go"; go.textContent = "시작"; go.ariaLabel = `${g.name} ${stage}단계 시작`; go.onclick = () => { $("games").close(); startGame(i, stage); };
    bar.append(move("−", "이전 단계", -1), now, move("+", "다음 단계", 1), go); card.append(top, bar); return card;
  }));
}
function startGame(i, stage) {
  wake(); $("play").showModal(); const g = D.GAMES[i], lv = G.level(i, stage);
  stop = play(i, $("field"), lv, {
    look: s.look, sing, news: g.news[stage], score: n => { $("score").textContent = `${stage}단계  ${Math.min(n, lv.goal)} / ${lv.goal}`; }, time: t => { $("time").style.transform = `scaleX(${t})`; },
    end: async score => {
      stop = null; const r = G.finishGame(s, i, stage, score, now()); save(); $("play").close(); render(); if (r?.clear) burst("🎉");
      const next = r?.first && stage < G.STAGES;
      await showGift(r?.clear ? `${g.name} ${stage}단계 통과!` : `${g.name} ${score}점, 잘 놀았어요!`, r?.gift ?? {},
        next ? `${stage + 1}단계가 열렸어요.` : r?.clear ? (stage === G.STAGES ? "마지막 단계까지 해냈어요!" : "") : `${lv.goal}점을 모으면 통과예요. 보상은 그대로 받아요.`.replace(r?.gift ? "" : " 보상은 그대로 받아요.", ""));
      if (G.canEvolve(s)) return speak("몸이 간질간질해요. 진화할 수 있어요!");
      openGames();
    },
  });
}
$("quit").onclick = () => $("play").close();
$("play").addEventListener("close", () => { if (stop) { stop(); stop = null; speak("다음에 또 놀아요!"); } });

/* ---- 산책 ---- */
let place = 0, len = 0;
$("walkBtn").onclick = async () => {
  const r = G.endWalk(s, now());
  if (r) { save(); return showGift("산책 다녀왔어요!", r); }
  drawWalk(); $("walk").showModal();
};
function drawWalk() {
  $("walkPick").hidden = !!s.walk;
  $("walkText").textContent = s.walk ? `${D.PLACES[s.walk.place][1]}에 다니는 중이에요. ${span(G.walkLeft(s, now()))} 뒤에 선물을 가져와요. 그동안에도 돌볼 수 있어요.` : "어디로 갈까요? 오래 다녀올수록 선물이 많아요.";
  $("places").replaceChildren(...D.PLACES.map(([icon, name], i) => {
    const got = s.souvenirs.slice(i * G.PER_PLACE, (i + 1) * G.PER_PLACE).filter(Boolean).length, b = cell(icon, name, `기념품 ${got} / ${G.PER_PLACE}`, "button");
    b.type = "button"; b.className = "line"; b.ariaPressed = i === place; b.onclick = () => { place = i; drawWalk(); $("places").children[i].focus(); }; return b;
  }));
  $("lens").replaceChildren(...G.WALKS.map((w, i) => {
    const b = document.createElement("button"), t = document.createElement("small"); b.type = "button"; b.ariaPressed = i === len; t.textContent = `먹이 ${w.foods}개`; b.append(span(w.ms), t);
    b.onclick = () => { len = i; drawWalk(); $("lens").children[i].focus(); }; return b;
  }));
}
$("walkGo").onclick = () => { if (!G.startWalk(s, place, len, now())) return; save(); render(); $("walk").close(); sing(523, 659, 784); hop(); voice(s.look); speak(`${D.PLACES[place][1]}에 다녀올게요!`); };

/* ---- 도감 ---- */
$("dexBtn").onclick = () => {
  const all = s.ate.length + s.souvenirs.length, got = G.dexCount(s), list = [], h = t => { const e = document.createElement("h3"); e.textContent = t; return e; };
  const grid = cells => { const g = document.createElement("div"); g.className = "grid"; g.append(...cells); return g; };
  const slot = (has, [icon, name], small, how) => { const c = has ? cell(icon, name, small) : cell("?", "", how); if (!has) c.className = "unknown"; return c; };
  $("dexTitle").textContent = `도감 ${got} / ${all}`;
  $("dexText").textContent = got === all ? "모두 모았어요! 정말 대단해요." : `${G.DEX_STEP - got % G.DEX_STEP}칸 더 채우면 선물 상자를 받아요.`;
  list.push(h("먹이"), grid([slot(s.ate[G.FOOD_N], D.BASIC, "", "아직 안 먹음"), ...D.FOODS.map((f, i) => slot(s.ate[i], f, s.loved[i] ? "♥ 좋아한 펍 있음" : "", "아직 안 먹음"))]));
  D.PLACES.forEach(([icon, name], p) => list.push(h(`${icon} ${name}`), grid(D.SOUVENIRS.slice(p * G.PER_PLACE, (p + 1) * G.PER_PLACE).map((v, i) => { const n = s.souvenirs[p * G.PER_PLACE + i]; return slot(n, v, `${n}개`, "아직 못 찾음"); }))));
  $("dexList").replaceChildren(...list); $("dex").showModal(); $("dex").scrollTop = 0;
};

/* ---- 메뉴 ---- */
$("sound").onclick = () => { s.sound = !s.sound; save(); render(); sing(659); };
$("menuBtn").onclick = () => {
  $("nameIn").value = s.name; $("code").value = ""; $("menuMsg").textContent = "";
  $("menu").showModal();
};
const rename = () => { s.name = G.cleanName($("nameIn").value); $("nameIn").value = s.name; save(); render(); $("menu").close(); speak(`${s.name}! 마음에 들어요.`); };
$("nameOk").onclick = rename;
$("nameIn").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); if (!e.isComposing) rename(); } };
$("copy").onclick = async () => {
  const code = G.toCode(s);
  try { await navigator.clipboard.writeText(code); $("menuMsg").textContent = "복사했어요. 메모장이나 나에게 보내기에 붙여넣어 두세요."; }
  catch { $("code").value = code; $("code").select(); $("menuMsg").textContent = "위 칸의 코드를 길게 눌러 복사해 주세요."; }
};
$("restore").onclick = async () => {
  let got; try { got = G.fromCode($("code").value); } catch { $("menuMsg").textContent = "코드가 맞지 않아요. 처음부터 끝까지 복사했는지 확인해 주세요."; return; }
  if (!await ask("이 기록으로 바꿀까요?", `지금 키우는 ${s.name} 대신 ${got.name}(진화 ${got.stage}번)을 불러옵니다. 지금 기록은 사라집니다.`, "불러오기")) return;
  s = got; save(); redraw(); render(); $("menu").close(); home.reset(); speak("다시 만나서 반가워요!"); dexBonus();
};

/* ---- 설치 안내 ---- */
const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
let prompt;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); prompt = e; $("insBtn").hidden = false; });
$("insBtn").onclick = () => { prompt?.prompt(); $("install").close(); };
function guide() {
  const ios = /iPhone|iPad/.test(navigator.userAgent), android = /Android/.test(navigator.userAgent);
  if (installed || !(ios || android) || localStorage.getItem(KEY) || localStorage.getItem(OLD)) return;
  $("insText").textContent = ios ? "Safari 아래쪽 공유 버튼을 누르고 '홈 화면에 추가'를 고르세요. 아이폰은 여기서 키운 기록이 홈 화면 앱으로 옮겨지지 않으니 먼저 추가하는 게 좋아요."
    : "브라우저 메뉴(⋮)에서 '홈 화면에 추가'를 고르면 앱처럼 열리고 인터넷 없이도 할 수 있어요.";
  $("install").showModal();
}

/* ---- 시작 ---- */
s = load(); redraw(); render();
home.init({ get s() { return s; }, save, render, say, speak, chat, sing, showGift });
hello();
try { guide(); } catch {}
save(); navigator.storage?.persist?.(); if (!document.querySelector("dialog[open]")) dexBonus();
setInterval(() => { if (!document.hidden) { render(); home.refresh(); } }, 5000);
document.addEventListener("visibilitychange", () => { if (document.hidden) { if (!asleep()) save(); } else { render(); home.refresh(); hello(); } });
addEventListener("storage", e => { if (e.key === KEY) { try { s = G.parse(JSON.parse(e.newValue)); redraw(); render(); home.reset(); } catch { location.reload(); } } }); // 다른 탭에서 한 돌봄을 덮어쓰지 않게
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

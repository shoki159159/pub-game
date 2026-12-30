// 게임 규칙. 화면 코드는 없다. 시각은 모두 밀리초.
export const CARE = ["full", "happy", "shine"];
export const PARTS = ["color", "pattern", "horn", "wing"]; // 진화할 때마다 앞에서부터 하나씩 열린다
export const COUNTS = { color: 12, pattern: 11, horn: 11, wing: 9 }; // color 외에는 0 = 없음
export const NEED = [5, 10, 20, 30];
export const FINAL = NEED.length;
export const MAX_CHARGE = 3, CHARGE_MS = 20 * 60e3, SLEEP_MS = 8 * 3600e3;
export const GIFT = 2, EVOLVE_DUST = 30, TASTE_DUST = 20, SAME_DUST = 5, DEX_STEP = 10;
export const FOOD_N = 9, PLACE_N = 5, PER_PLACE = 6, PROP_N = 20;
export const WALKS = [{ ms: 30 * 60e3, foods: 1, dust: 10 }, { ms: 2 * 3600e3, foods: 2, dust: 25 }, { ms: 6 * 3600e3, foods: 3, dust: 60 }];
export const PLAY = ["food", "shine", "happy"], STAGES = 30, BOX_STEP = 5; // 미니게임 보상, 단계 수, 선물 상자 간격

// 꾸미기: 방(room)과 정원(yard). 가구를 하나 사면 디자인 8가지는 언제든 바꿀 수 있다
export const DESIGN_N = 8, MAX_SAME = 5, PAPER_PRICE = 80, STAR_DUST = 10, DAY_MS = 24 * 3600e3, DECO_STEP = 5;
export const PRICE = {
  room: [80, 40, 110, 90, 50, 50, 40, 60, 80, 60, 50, 90, 100, 150, 140, 70, 90, 60, 50, 120],
  yard: [80, 130, 180, 150, 60, 90, 100, 60, 130, 70, 70, 110],
};
const OWN = { room: "props", yard: "yardProps" };
export const PAPERS = { wall: "room", floor: "room", ground: "yard" };

const each = f => Object.fromEntries(CARE.map(k => [k, f(k)]));
const zeros = n => Array(n).fill(0), dice = (n, rnd) => Math.min(n - 1, Math.floor(rnd() * n));
const freshPub = (now, rnd) => ({ taste: dice(FOOD_N, rnd), found: false, name: "펍", born: now, stage: 0, fill: each(() => 0), look: { color: 0, pattern: 0, horn: 0, wing: 0 } });

const newHome = () => ({
  yardProps: zeros(PRICE.yard.length), papers: { wall: [1, 0, 0, 0, 0, 0, 0, 0], floor: [1, 0, 0, 0, 0, 0, 0, 0], ground: [1, 0, 0, 0, 0, 0, 0, 0] },
  room: { wall: 0, floor: 0, items: [] }, yard: { ground: 0, items: [] }, decoGifts: 0, star: 0,
});
export const newGame = (now, rnd = Math.random) => ({
  v: 4, ...freshPub(now, rnd), charge: each(() => ({ n: MAX_CHARGE, at: now })),
  items: { happy: 0, shine: 0 }, foods: zeros(FOOD_N), dust: 0, garden: [],
  ate: zeros(FOOD_N + 1), loved: zeros(FOOD_N), souvenirs: zeros(PLACE_N * PER_PLACE), props: zeros(PROP_N), dexGifts: 0, walk: null, cleared: zeros(3), ...newHome(), last: now, sound: true,
});

export function refill(s, now) {
  for (const k of CARE) {
    const c = s.charge[k];
    if (now < c.at) c.at = now; // 시계를 뒤로 돌려도 멈추지 않게
    const got = Math.floor((now - c.at) / CHARGE_MS);
    c.n = Math.min(MAX_CHARGE, c.n + got);
    c.at = c.n === MAX_CHARGE ? now : c.at + got * CHARGE_MS;
  }
}
export const isFull = (s, k) => s.stage === FINAL || s.fill[k] >= NEED[s.stage];
export const canEvolve = s => s.stage < FINAL && CARE.every(k => isFull(s, k));

export function care(s, k, now) {
  refill(s, now);
  if (isFull(s, k) || s.charge[k].n < 1) return false;
  s.charge[k].n--; s.fill[k]++;
  if (k === "full") s.ate[FOOD_N] = 1; // 마지막 칸이 기본 사료
  return true;
}
export function useItem(s, k) { // 장난감, 거품비누. 먹이는 feed
  if (isFull(s, k) || !(s.items[k] > 0)) return false;
  s.items[k]--; s.fill[k]++;
  return true;
}

/* ---- 보상: 주고 나서 무엇을 줬는지 돌려준다 { dust, foods: [번호], happy, shine, prop, souvenir, isNew } ---- */
function give(s, r) {
  s.dust += r.dust ?? 0;
  for (const f of r.foods ?? []) s.foods[f]++;
  for (const k of ["happy", "shine"]) s.items[k] += r[k] ?? 0;
  if (r.prop !== undefined) s.props[r.prop] = 1;
  return r;
}
const someFoods = (n, rnd) => Array.from({ length: n }, () => dice(FOOD_N, rnd));
const box = rnd => ({ foods: someFoods(GIFT, rnd), happy: GIFT, shine: GIFT });

export function feed(s, i, rnd = Math.random) {
  if (isFull(s, "full") || !(s.foods[i] > 0)) return null;
  const love = i === s.taste, first = love && !s.found;
  s.foods[i]--; s.ate[i] = 1;
  s.fill.full = Math.min(NEED[s.stage], s.fill.full + (love ? 2 : 1));
  if (!first) return { love };
  s.found = true; s.loved[i] = 1;
  const left = s.props.flatMap((n, p) => n ? [] : [p]);
  return { love, gift: give(s, left.length ? { dust: TASTE_DUST, prop: left[dice(left.length, rnd)] } : { dust: TASTE_DUST * 2 }) };
}
// 단계별 난이도. goal점을 모으면 통과. 화면(games.js)은 이 값대로만 움직인다
export function level(g, stage) {
  const t = (stage - 1) / (STAGES - 1), mix = (a, b) => a + (b - a) * t;
  if (g === 0) { // 별 받기: gap초마다 하나씩, 1초에 화면 높이의 speed만큼 떨어진다
    const gap = mix(.9, .45); return { time: 30, gap, speed: mix(.24, .5), goal: Math.round(30 / gap * mix(.35, .6)), gold: stage >= 3, sway: stage >= 6, cloud: stage >= 10 };
  }
  if (g === 1) { // 비눗방울
    const gap = mix(.75, .4); return { time: 30, gap, speed: mix(.12, .24), size: mix(78, 52), goal: Math.round(30 / gap * mix(.4, .7)), gold: stage >= 3, sway: stage >= 6, tough: stage >= 10 };
  }
  return { time: 35, notes: 2 + Math.floor((stage - 1) / 6), beat: mix(.55, .32), goal: stage > 15 ? 4 : 3, pads: stage >= 10 ? 6 : 4 };
}
export const openStage = (s, g) => Math.min(STAGES, s.cleared[g] + 1);
// 끝까지 했을 때만 놀기 1회분을 쓴다. 회분이 없으면 연습(gift가 null)이지만 단계는 열린다
export function finishGame(s, g, stage, score, now, rnd = Math.random) {
  if (!isInt(stage, 1, openStage(s, g))) return null;
  refill(s, now);
  const { goal } = level(g, stage), clear = score >= goal, first = clear && stage > s.cleared[g], paid = s.charge.happy.n > 0;
  if (first) s.cleared[g] = stage;
  const r = first && stage % BOX_STEP === 0 ? box(rnd) : {};
  if (paid) {
    s.charge.happy.n--;
    if (!isFull(s, "happy")) s.fill.happy++;
    if (PLAY[g] === "food") r.foods = [...r.foods ?? [], ...someFoods(1, rnd)]; else r[PLAY[g]] = (r[PLAY[g]] ?? 0) + 1;
    r.dust = 5 + Math.floor(10 * Math.min(1, score / goal)) + (clear ? 5 + Math.floor(stage / 2) : 0);
  }
  return { clear, first, gift: Object.keys(r).length ? give(s, r) : null };
}
export function startWalk(s, place, len, now) {
  if (s.walk || !isInt(place, 0, PLACE_N - 1) || !WALKS[len]) return false;
  s.walk = { place, len, end: now + WALKS[len].ms };
  return true;
}
export function walkLeft(s, now) {
  s.walk.end = Math.min(s.walk.end, now + WALKS[s.walk.len].ms); // 시계를 뒤로 돌려도 정한 시간보다 길어지지 않게
  return Math.max(0, s.walk.end - now);
}
export function endWalk(s, now, rnd = Math.random) {
  if (!s.walk || walkLeft(s, now) > 0) return null;
  const { place, len } = s.walk, all = Array.from({ length: PER_PLACE }, (_, i) => place * PER_PLACE + i), fresh = all.filter(i => !s.souvenirs[i]);
  const from = fresh.length && rnd() < .7 ? fresh : all, souvenir = from[dice(from.length, rnd)], isNew = !s.souvenirs[souvenir];
  s.souvenirs[souvenir]++; s.walk = null;
  return give(s, { souvenir, isNew, foods: someFoods(WALKS[len].foods, rnd), dust: WALKS[len].dust + (isNew ? 0 : SAME_DUST) });
}
export const dexCount = s => [...s.ate, ...s.souvenirs].filter(Boolean).length;
export function dexGift(s, rnd = Math.random) {
  if (Math.floor(dexCount(s) / DEX_STEP) <= s.dexGifts) return null;
  s.dexGifts++;
  return give(s, box(rnd));
}

/* ---- 꾸미기. 좌표는 화면 너비를 1000으로 본 값이고 y는 바닥에서 잰 높이라, 화면 크기가 달라도 가구끼리의 자리가 어긋나지 않는다 ---- */
export const owned = (s, w, k) => s[OWN[w]][k];
export const spare = (s, w, k) => owned(s, w, k) - s[w].items.filter(t => t.k === k).length;
const pay = (s, n) => s.dust >= n && (s.dust -= n, true);
export const buy = (s, w, k) => owned(s, w, k) < MAX_SAME && pay(s, PRICE[w][k]) && !!++s[OWN[w]][k];
const within = (n, max) => Math.round(Math.max(0, Math.min(max, n)));
export function moveTo(t, x, y) { t.x = within(x, 1000); t.y = within(y, 3000); return t; }
export function put(s, w, k, d, x, y) {
  if (!(spare(s, w, k) > 0)) return null;
  const t = moveTo({ k, d }, x, y); s[w].items.push(t); return t;
}
export function paper(s, p, i) { // 없으면 사서 바른다
  if (!s.papers[p][i] && !pay(s, PAPER_PRICE)) return false;
  s.papers[p][i] = 1; s[PAPERS[p]][p] = i; return true;
}
export function decoGift(s) { // 5개 배치할 때마다, 첫 달성만
  if (Math.floor((s.room.items.length + s.yard.items.length) / DECO_STEP) <= s.decoGifts) return null;
  s.decoGifts++; return give(s, { happy: 2 });
}
const gifts = (g, now) => Math.max(0, Math.min(3, Math.floor((now - g.at) / DAY_MS)));
export const yardGifts = (s, now) => s.garden.reduce((n, g) => n + gifts(g, now), 0);
export function takeYardGifts(s, now, rnd = Math.random) {
  const n = yardGifts(s, now);
  for (const g of s.garden) { const c = gifts(g, now); g.at = c === 3 || now < g.at ? now : g.at + c * DAY_MS; }
  return n ? give(s, { foods: someFoods(n, rnd) }) : null;
}
// 하늘: 휴대폰의 현재 시각을 따르고, 날씨는 3시간마다 바뀐다
export function sky(now) {
  const d = new Date(now), h = d.getHours(), block = Math.floor((now - d.getTimezoneOffset() * 60e3) / (3 * 3600e3));
  const luck = Math.abs(Math.sin(block * 12.9898) * 43758.5453) % 1, cold = [11, 0, 1].includes(d.getMonth());
  return { phase: h < 5 || h >= 20 ? "night" : h < 9 ? "morning" : h < 17 ? "day" : "sunset", weather: luck < .22 ? (cold ? "snow" : "rain") : "clear", block };
}
export const starUp = (s, now) => { const k = sky(now); return k.weather !== "clear" && s.star !== k.block; };
export function catchStar(s, now) {
  if (!starUp(s, now)) return false;
  s.star = sky(now).block; s.dust += STAR_DUST; return true;
}

const isInt = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const okLook = (look, stage) => PARTS.every((p, i) => isInt(look?.[p], 0, i < stage ? COUNTS[p] - 1 : 0));

export function evolve(s, look, rnd = Math.random) {
  if (!canEvolve(s) || !okLook(look, s.stage + 1)) return null;
  s.stage++; s.look = { ...look }; s.fill = each(() => 0);
  return give(s, { ...box(rnd), dust: EVOLVE_DUST });
}
export function nextPub(s, now, rnd = Math.random) {
  if (s.stage !== FINAL) return false;
  s.garden.push({ name: s.name, born: s.born, done: now, at: now, look: s.look });
  Object.assign(s, freshPub(now, rnd));
  return true;
}
export const cleanName = t => [...String(t).trim()].slice(0, 8).join("") || "펍";

// 저장 데이터와 백업 코드는 믿지 않는다: 아는 값만 검사해서 옮기고, 틀리면 예외
export function parse(d, rnd = Math.random) {
  const must = ok => { if (!ok) throw new Error("형식이 맞지 않는 저장 데이터"); };
  const time = t => (must(isInt(t, 0, 8.64e15)), t);
  const count = (n, max = 1e9) => (must(isInt(n, 0, max)), n);
  const name = t => (must(typeof t === "string"), cleanName(t));
  const look = (l, stage) => (must(okLook(l, stage)), Object.fromEntries(PARTS.map(p => [p, l[p]])));
  if (d?.v === 1) { // 1차 기록 옮기기: 종류가 없던 간식을 아홉 가지에 나눠 담는다
    const n = count(d.items?.full), { v, taste, found, items, foods, ...fresh } = newGame(0, rnd);
    d = { ...fresh, taste, found, ...d, v: 4, foods: foods.map((_, i) => Math.floor((n + FOOD_N - 1 - i) / FOOD_N)) };
  }
  if (d?.v === 2) d = { ...d, v: 3, cleared: zeros(3) }; // 미니게임 단계가 생기기 전 기록
  if (d?.v === 3) d = { ...d, v: 4, ...newHome() }; // 꾸미기가 생기기 전 기록
  const list = (a, n, max) => (must(Array.isArray(a) && a.length === n), a.map(x => count(x, max)));
  must(d?.v === 4 && isInt(d.stage, 0, FINAL) && Array.isArray(d.garden));
  const props = list(d.props, PROP_N, MAX_SAME), yardProps = list(d.yardProps, PRICE.yard.length, MAX_SAME), papers = {}, home = { room: { items: [] }, yard: { items: [] } };
  for (const p in PAPERS) { papers[p] = list(d.papers?.[p], DESIGN_N, 1); const i = count(d[PAPERS[p]]?.[p], DESIGN_N - 1); must(papers[p][i]); home[PAPERS[p]][p] = i; }
  for (const w in PRICE) {
    must(Array.isArray(d[w].items));
    home[w].items = d[w].items.map(t => ({ k: count(t?.k, PRICE[w].length - 1), d: count(t.d, DESIGN_N - 1), x: count(t.x, 1000), y: count(t.y, 3000) }));
    const own = w === "room" ? props : yardProps; must(own.every((n, k) => home[w].items.filter(t => t.k === k).length <= n));
  }
  return {
    ...home, props, yardProps, papers, decoGifts: count(d.decoGifts), star: count(d.star),
    v: 4, cleared: list(d.cleared, 3, STAGES), taste: count(d.taste, FOOD_N - 1), found: d.found === true, name: name(d.name), born: time(d.born), stage: d.stage,
    fill: each(k => count(d.fill?.[k], NEED[d.stage] ?? 0)), look: look(d.look, d.stage),
    charge: each(k => ({ n: count(d.charge?.[k]?.n, MAX_CHARGE), at: time(d.charge[k].at) })),
    items: { happy: count(d.items?.happy), shine: count(d.items?.shine) }, foods: list(d.foods, FOOD_N),
    ate: list(d.ate, FOOD_N + 1, 1), loved: list(d.loved, FOOD_N, 1), souvenirs: list(d.souvenirs, PLACE_N * PER_PLACE), dexGifts: count(d.dexGifts),
    walk: d.walk === null ? null : { place: count(d.walk?.place, PLACE_N - 1), len: count(d.walk?.len, WALKS.length - 1), end: time(d.walk?.end) },
    dust: count(d.dust),
    garden: d.garden.map(g => ({ name: name(g?.name), born: time(g.born), done: time(g.done), at: time(g.at ?? g.done), look: look(g.look, FINAL) })),
    last: time(d.last), sound: d.sound !== false,
  };
}
export const toCode = s => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(s))));
export const fromCode = c => parse(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.replace(/\s/g, "")), x => x.charCodeAt(0)))));

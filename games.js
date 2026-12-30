// 미니게임 3종. 목표를 채우거나 시간이 다 되면 끝난다. 난이도는 game.js의 level이 정한다. 화면을 벗어나면 시간도 멈춘다.
import { drawPub } from "./pub.js";
const make = (field, tag, cls) => { const e = document.createElement(tag); e.className = cls; field.append(e); return e; };
const put = (e, x, y, more = "") => { e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) ${more}`; };

const oneIn = n => Math.random() * n < 1;

function stars(field, lv, { look, sing, add, on }) {
  const size = 84, pub = make(field, "div", "pub runner"), drops = []; drawPub(pub, look);
  let W = field.clientWidth, H = field.clientHeight, x = W / 2, goal = x, wait = 0, key = 0, wet = 0;
  const aim = e => { goal = e.clientX - field.getBoundingClientRect().x; };
  on(field, "pointerdown", aim); on(field, "pointermove", aim);
  on(window, "keydown", e => { key = { ArrowLeft: -1, ArrowRight: 1 }[e.key] ?? key; }); on(window, "keyup", () => { key = 0; });
  return dt => {
    W = field.clientWidth; H = field.clientHeight; wet = Math.max(0, wet - dt);
    goal = Math.max(size / 2, Math.min(W - size / 2, goal + key * W * dt));
    const before = x; x += (goal - x) * (1 - Math.exp(-dt * (wet ? 2.5 : 14)));
    put(pub, x, H - size * .62); pub.classList.toggle("sleep", wet > 0); pub.style.setProperty("--x", Math.max(-1, Math.min(1, (x - before) / (W * dt || 1) * 1.5)));
    if ((wait -= dt) <= 0) {
      wait = lv.gap; const kind = lv.cloud && oneIn(7) ? "cloud" : lv.gold && oneIn(8) ? "gold" : "star", e = make(field, "span", "drop " + kind);
      e.textContent = { cloud: "🌧️", gold: "🌟", star: "⭐" }[kind];
      const m = lv.sway ? 56 : 24; drops.push({ e, kind, x: m + Math.random() * (W - m * 2), y: -20, v: H * lv.speed * (.85 + Math.random() * .3), t: Math.random() * 6 });
    }
    for (const d of [...drops]) {
      d.y += d.v * dt; d.t += dt; const at = d.x + (lv.sway ? Math.sin(d.t * 2.2) * 34 : 0); put(d.e, at, d.y, d.kind === "cloud" ? "" : `rotate(${d.y * .4}deg)`);
      const got = Math.abs(at - x) < size * .62 && Math.abs(d.y - (H - size * .62)) < size * .5;
      if (got || d.y > H + 30) { d.e.remove(); drops.splice(drops.indexOf(d), 1); }
      if (got && d.kind === "cloud") { wet = 1.2; sing(262); } // 점수는 깎지 않고 잠깐 느려지기만
      else if (got) { sing(d.kind === "gold" ? 1047 : [523, 587, 659, 784, 880][Math.floor(Math.random() * 5)]); if (add(d.kind === "gold" ? 3 : 1)) return; }
    }
  };
}
function bubbles(field, lv, { sing, add, on }) {
  const all = new Set(); let wait = 0;
  return dt => {
    const W = field.clientWidth, H = field.clientHeight;
    if ((wait -= dt) <= 0 && all.size < 20) {
      wait = lv.gap; const kind = lv.tough && oneIn(6) ? "tough" : lv.gold && oneIn(8) ? "gold" : "", size = lv.size * (.85 + Math.random() * .4), m = size / 2 + (lv.sway ? 26 : 12);
      const e = make(field, "button", "bubble " + kind); e.type = "button"; e.ariaLabel = { tough: "두 겹 방울", gold: "금빛 방울" }[kind] ?? "비눗방울"; e.style.width = e.style.height = size + "px";
      const b = { e, size, hp: kind === "tough" ? 2 : 1, x: m + Math.random() * (W - m * 2), y: H + size / 2, v: H * lv.speed * (.8 + Math.random() * .4), t: Math.random() * 6 }; all.add(b);
      let touched = 0;
      const hit = () => {
        if (!all.has(b)) return;
        if (--b.hp) { sing(440); e.classList.remove("tough"); return; }
        all.delete(b); sing(kind === "gold" ? 1047 : 1200 - size * 7); e.classList.add("pop"); setTimeout(() => e.remove(), 180); add(kind ? { gold: 3, tough: 2 }[kind] : 1);
      };
      on(e, "pointerdown", () => { touched = performance.now(); hit(); });
      on(e, "click", () => { if (performance.now() - touched > 700) hit(); }); // 키보드용. 손가락 한 번이 두 번으로 세지지 않게
    }
    for (const b of all) { b.t += dt; b.y -= b.v * dt; put(b.e, b.x + Math.sin(b.t * 1.8) * (lv.sway ? 26 : 10), b.y); if (b.y < -b.size) { all.delete(b); b.e.remove(); } }
  };
}
function melody(field, lv, { sing, add, on }) {
  const notes = [523, 659, 784, 1047, 1175, 1319].slice(0, lv.pads), any = () => Math.floor(Math.random() * lv.pads), box = make(field, "div", "pads"), tip = make(field, "p", "tip");
  const seq = Array.from({ length: lv.notes }, any); let mode = "show", at = 0, step = 0, wait = .7;
  const pads = notes.map((f, i) => { const b = make(box, "button", "pad pad" + i); b.type = "button"; b.ariaLabel = `${i + 1}번 소리`; on(b, "click", () => press(i)); return b; });
  const light = i => { sing(notes[i]); pads[i].classList.add("on"); setTimeout(() => pads[i].classList.remove("on"), lv.beat * 550); };
  const show = (text, after) => { mode = "show"; at = 0; wait = after; tip.textContent = text; };
  function press(i) {
    if (mode !== "play") return;
    light(i);
    if (i !== seq[step]) return show("괜찮아요, 한 번 더 들어 봐요", 1.1);
    if (++step < seq.length) return;
    if (add(1)) return;
    seq.push(any()); show("좋아요! 하나 더", 1);
  }
  show("잘 들어 보세요", .8);
  return dt => {
    if (mode !== "show" || (wait -= dt) > 0) return;
    if (at < seq.length) { light(seq[at++]); wait = lv.beat; } else { mode = "play"; step = 0; tip.textContent = "이제 따라 눌러요"; }
  };
}
const KINDS = [stars, bubbles, melody];
// 멈추는 함수를 돌려준다. 끝까지 하면 end(점수)
export function play(kind, field, lv, { look, sing, news, score, time, end }) {
  field.replaceChildren();
  const ears = new AbortController(); let left = lv.time, points = 0, last = performance.now(), raf, over = false;
  const stop = () => { over = true; cancelAnimationFrame(raf); ears.abort(); field.replaceChildren(); };
  const finish = () => { stop(); end(points); };
  const add = n => { points += n; score(points); if (points >= lv.goal && !over) finish(); return over; };
  const step = KINDS[kind](field, lv, { look, sing, add, on: (el, n, f) => el.addEventListener(n, f, { signal: ears.signal }) });
  if (news) { const p = make(field, "p", "news"); p.textContent = news; setTimeout(() => p.remove(), 3500); }
  const loop = t => {
    const dt = Math.min(.05, Math.max(0, (t - last) / 1000)); last = t; left -= dt; time(Math.max(0, left / lv.time));
    if (left <= 0) return finish();
    step(dt); if (!over) raf = requestAnimationFrame(loop);
  };
  score(0); raf = requestAnimationFrame(loop);
  return stop;
}

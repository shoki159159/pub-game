// 펍 그림. 순서가 저장 데이터의 번호이므로 중간에 끼워 넣지 말고 뒤에만 추가한다.
export const COLORS = [
  ["보라", "none"], ["딸기", "hue-rotate(85deg) brightness(1.15)"], ["귤", "hue-rotate(125deg) brightness(1.5) saturate(1.3)"],
  ["레몬", "hue-rotate(145deg) brightness(2) saturate(1.1)"], ["라임", "hue-rotate(200deg) brightness(1.6)"], ["숲", "hue-rotate(235deg) brightness(1.1)"],
  ["민트", "hue-rotate(265deg) brightness(1.5)"], ["하늘", "hue-rotate(300deg) brightness(1.5)"], ["바다", "hue-rotate(330deg) brightness(1.1)"],
  ["벚꽃", "hue-rotate(50deg) brightness(1.6) saturate(.8)"], ["달빛", "saturate(.25) brightness(1.8)"], ["밤하늘", "saturate(.45) brightness(.65)"],
];
const SPOTS = [[19, 26, 1], [37, 13, .8], [61, 15, 1.1], [80, 27, .8], [11, 49, .8], [89, 50, 1], [21, 70, 1.1], [40, 80, .9], [61, 79, 1.1], [79, 69, .9]];
const spots = d => SPOTS.map(([x, y, k], i) => `<g transform="translate(${x} ${y}) rotate(${i * 37 % 50 - 25}) scale(${k})">${d}</g>`).join("");
const p = (d, a = "") => `<path d="${d}" ${a}/>`, line = (w = 1.4) => `fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const PATTERNS = [
  ["없음", ""],
  ["별", spots(p("M0-5 1.4-1.6 5-1.5 2.2.8 3.1 4.4 0 2.4-3.1 4.4-2.2.8-5-1.5-1.4-1.6Z"))],
  ["물방울", spots(`<circle r="3.6"/>`)],
  ["줄무늬", [-6, 12, 30, 64, 82, 100].map(x => p(`M${x} -5Q${x + (50 - x) * -.18} 45 ${x} 95`, line(5))).join("")],
  ["하트", spots(p("M0 4.5C-7-.5-4.5-5 0-2 4.5-5 7-.5 0 4.5Z"))],
  ["초승달", spots(p("M2-4.5A4.7 4.7 0 1 0 4 3 4 4 0 0 1 2-4.5Z"))],
  ["꽃", spots([0, 72, 144, 216, 288].map(a => `<ellipse cy="-3" rx="1.7" ry="2.4" transform="rotate(${a})"/>`).join(""))],
  ["물결", [12, 22, 72, 82].map(y => p(`M-5 ${y}q5-6 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0`, line(2))).join("")],
  ["별자리", p("M19 26 37 13 61 15 80 27 89 50M11 49 21 70 40 80 61 79 79 69", line(.8)) + spots(`<circle r="2"/>`)],
  ["눈송이", spots([0, 60, 120].map(a => p("M0-5V5M-1.6-4 0-2.6 1.6-4M-1.6 4 0 2.6 1.6 4", `${line(1)} transform="rotate(${a})"`)).join(""))],
  ["소용돌이", spots(p("M0 0C1-1.5 2.6 0 1.6 1.6 0 3.6-3 2-2.8-.8-2.4-4.6 3-5 4.4-1.4", line(1.3)))],
];
const both = d => d + `<g transform="translate(100 0) scale(-1 1)">${d}</g>`;
const glass = 'fill="url(#glass)"', inner = 'fill="#ffb3e6" opacity=".75"', rod = (c, w) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
// [이름, 그림, 몸 색을 따라가는지]
const HORNS = [
  ["없음", "", 0],
  ["고양이 귀", both(p("M9 32Q8-2 15-6 20-8 42 12Z", glass) + p("M15 22Q14 4 17 2 21 2 31 12Z", inner)), 1],
  ["토끼 귀", both(`<g transform="rotate(-12 34 0)"><ellipse cx="34" cy="-10" rx="8.5" ry="25" ${glass}/><ellipse cx="34" cy="-11" rx="4" ry="17" ${inner}/></g>`), 1],
  ["곰 귀", both(`<circle cx="18" cy="10" r="13" ${glass}/><circle cx="18" cy="9" r="7" ${inner}/>`), 1],
  ["꼬마 뿔", both(p("M20 18Q14 0 24-10 25 2 38 8Z", 'fill="url(#gold)"')), 0],
  ["유니콘 뿔", p("M41 5 50-30 59 5Z", 'fill="url(#gold)" stroke="url(#gold)" stroke-width="2" stroke-linejoin="round"') + p("M44-3 57-7M46-12 55-15M48-20 53-22", rod("#fff", 1.4)), 0],
  ["사슴 뿔", both(p("M32 10Q30-6 18-18M29-3Q22-4 14-2M25-10Q27-18 25-26", rod("#b98563", 4))), 0],
  ["새싹", p("M50 6V-12", rod("#5fbf6a", 3)) + p("M50-11Q48-28 28-25 30-9 50-11Z", 'fill="#7ddb7f"') + p("M50-11Q53-25 70-22 68-8 50-11Z", 'fill="#5fc96f"'), 0],
  ["더듬이", both(p("M38 8Q36-12 22-18", rod("#6d4bd8", 2.6)) + `<circle cx="22" cy="-18" r="5" ${glass}/>`), 1],
  ["왕관", p("M30 8 26-15 39-5 50-21 61-5 74-15 70 8Z", 'fill="url(#gold)" stroke="url(#gold)" stroke-width="3" stroke-linejoin="round"') + '<circle cx="50" cy="-3" r="3" fill="#ff6fd0"/><circle cx="38" cy="0" r="2" fill="#6d8bff"/><circle cx="62" cy="0" r="2" fill="#6d8bff"/>', 0],
  ["양 뿔", both(p("M28 8C8-8-10 8-6 24-2 38 14 34 11 23 9 17 2 20 4 25", rod("#e8c39a", 7))), 0],
];
const flap = d => both(`<g class="flap">${d}</g>`);
const WINGS = [
  ["없음", "", 0],
  ["천사", flap(p("M14 52C-6 54-34 40-36 8-26 18-20 18-12 18-4 18 8 26 16 34Z", 'fill="#fff"') + p("M-31 22Q-20 34 0 36M-24 34Q-12 43 6 44", rod("#cfc8ee", 2))), 0],
  ["나비", flap(p("M12 46C-2 10-34-2-36 16-37 34-14 44 12 48Z", glass) + p("M12 48C-14 48-30 58-24 72-16 84 4 68 14 54Z", glass) + `<circle cx="-22" cy="19" r="5" ${inner}/><circle cx="-13" cy="65" r="4" ${inner}/>`), 1],
  ["박쥐", flap(p("M14 34C2 24-8 10-14 8-24 12-34 22-37 38-30 34-25 36-22 43-15 38-9 41-6 50 0 46 8 48 14 54Z", 'fill="#4a3a78"') + p("M-14 9-22 42M-14 9-6 49", rod("#7a66b8", 1.6))), 0],
  ["잠자리", flap(`<g fill="#bdf3ff" fill-opacity=".75" stroke="#7fd0ea" stroke-width="1"><ellipse cx="-13" cy="30" rx="26" ry="6.5" transform="rotate(18 -13 30)"/><ellipse cx="-11" cy="52" rx="23" ry="6" transform="rotate(-10 -11 52)"/></g>`), 0],
  ["요정", flap(p("M12 44C-6 34-22 4-34-2-38 22-20 46 12 48Z", 'fill="url(#fairy)"') + p("M12 48C-6 50-22 62-28 76-10 78 8 66 14 54Z", 'fill="url(#fairy)"')), 0],
  ["나뭇잎", flap(p("M14 48C2 18-20 10-37 12-36 34-18 52 14 48Z", 'fill="#7ddb7f"') + p("M12 47Q-8 28-28 18M0 37-4 22M-10 29-20 34", rod("#4aa85a", 1.6))), 0],
  ["구름", flap('<g fill="#fff"><circle cx="2" cy="42" r="12"/><circle cx="-13" cy="34" r="13"/><circle cx="-27" cy="43" r="9"/><rect x="-35" y="42" width="46" height="11" rx="5.5"/></g>'), 0],
  ["별빛", flap(p("M12 44Q-14 40-34 10M12 48Q-14 52-36 38M14 52Q-8 62-28 66", rod("url(#gold)", 2.4)) + [[-34, 10, 1.7], [-36, 38, 1.3], [-28, 66, 1.4], [-14, 32, .9]].map(([x, y, k]) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0-5 1.4-1.6 5-1.5 2.2.8 3.1 4.4 0 2.4-3.1 4.4-2.2.8-5-1.5-1.4-1.6Z" fill="#ffe08a"/>`).join("")), 0],
];
export const TABLES = { color: COLORS, pattern: PATTERNS, horn: HORNS, wing: WINGS };
export const PART_NAMES = { color: "색", pattern: "무늬", horn: "귀·뿔", wing: "날개" };
// 여러 펍이 함께 쓰는 그라데이션. 페이지에 한 번만 넣는다
export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8fe9ff"/><stop offset=".35" stop-color="#6d6bff"/><stop offset=".7" stop-color="#a04dff"/><stop offset="1" stop-color="#ff6fd0"/></linearGradient>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff2b8"/><stop offset="1" stop-color="#ffb43d"/></linearGradient>
<linearGradient id="fairy" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff9fe2" stop-opacity=".95"/><stop offset="1" stop-color="#7fd2ff" stop-opacity=".8"/></linearGradient></defs></svg>`;

export function pubHTML(look) {
  const part = ([, d, tint]) => d && `<svg class="${tint ? "tint" : ""}" viewBox="0 0 100 90">${d}</svg>`;
  return `<div class="shadow tint"></div><div class="back">${part(WINGS[look.wing])}${part(HORNS[look.horn])}</div>
<div class="body tint"><div class="rim"></div><div class="core"></div><svg class="pattern" viewBox="0 0 100 90">${PATTERNS[look.pattern][1]}</svg><div class="glow"></div><div class="shine"></div></div><div class="front"><div class="eyes"><i></i><i></i></div></div>`;
}
export function drawPub(el, look) {
  el.style.setProperty("--tint", COLORS[look.color][1]);
  el.innerHTML = pubHTML(look);
}

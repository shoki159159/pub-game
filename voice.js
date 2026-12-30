// 진화 모습마다 다른 목소리와 말. 귀·뿔 = 울음소리, 색 = 높낮이, 무늬 = 함께 울리는 화음, 날개 = 끝소리.
// 한 음은 [시작, 끝, 길이(초)]이고 시작과 끝은 반음 단위
const CALLS = [ // 귀·뿔 순서
  { wave: "sine", notes: [[0, 7, .12], [7, 5, .16]], say: ["뿅!", "헤헤", "간지러워요!", "또 만져 줘요"] },
  { wave: "sawtooth", soft: 1500, notes: [[0, 9, .15], [9, 1, .36]], say: ["야옹~", "냐아앙", "골골골…", "거기 좋다냥!"] },
  { wave: "sine", notes: [[12, 16, .07], [12, 17, .07], [15, 21, .1]], say: ["깡총!", "귀는 살살이요!", "당근 있어요?", "폴짝폴짝"] },
  { wave: "triangle", low: 7, notes: [[0, -3, .26], [-2, -6, .36]], say: ["우웅~", "꿀 냄새가 나요", "포근하다곰", "안아 줘요"] },
  { wave: "square", soft: 1800, notes: [[8, 3, .07], [3, 11, .14]], say: ["키득키득", "장난칠까요?", "히히, 잡았다!", "메롱!"] },
  { wave: "sine", notes: [[0, 0, .09], [4, 4, .09], [7, 7, .09], [12, 12, .3]], say: ["반짝~ 소원을 빌어요", "히이잉!", "마법 같은 날이에요", "무지개가 보여요"] },
  { wave: "triangle", notes: [[0, 6, .3], [6, 5, .3]], say: ["숲 바람이 좋아요", "사뿐사뿐", "뿔은 조심조심!", "같이 걸을래요?"] },
  { wave: "sine", notes: [[-3, 5, .1], [12, 12, .14]], say: ["쏙!", "쑥쑥 크는 중이에요", "햇살이 좋아요", "물 주세요~"] },
  { wave: "square", soft: 2600, notes: [[12, 12, .06], [7, 7, .06], [12, 12, .06], [16, 16, .1]], say: ["삐리삐리!", "신호가 잡혔어요", "교신 성공!", "지직… 좋아해요"] },
  { wave: "triangle", notes: [[0, 0, .11], [0, 0, .07], [7, 7, .4]], say: ["에헴!", "쓰다듬는 걸 허락하노라", "왕관 멋지죠?", "오늘은 잔칫날!"] },
  { wave: "sawtooth", soft: 1300, shake: 9, notes: [[2, 0, .55]], say: ["메에에~", "복슬복슬하죠?", "한 마리, 두 마리…", "졸리다메에"] },
];
const CHORD = [0, 12, 7, 14, 4, 5, 3, 9, 16, 19, 24]; // 무늬 순서, 0은 홑소리
const ENDS = [ // 날개 순서
  { notes: [], say: [] },
  { notes: [[12, 12, .12], [19, 19, .3]], say: ["좋은 일이 생길 거예요", "깃털처럼 가벼워요"] },
  { notes: [[9, 11, .06], [11, 9, .06], [9, 11, .06]], say: ["팔랑팔랑~", "꽃향기가 나요"] },
  { notes: [[5, -10, .28]], say: ["밤 산책 갈래요?", "박쥐처럼 휘익!"] },
  { notes: [[14, 14, .03], [13, 13, .03], [14, 14, .03], [13, 13, .03], [14, 14, .03]], say: ["붕붕붕!", "물가로 놀러 가요"] },
  { notes: [[7, 24, .3]], say: ["요정 가루 솔솔~", "비밀 하나 알려 줄까요?"] },
  { notes: [[4, 2, .16], [2, 0, .2]], say: ["사각사각", "숲 냄새가 나죠?"] },
  { notes: [[-5, -4, .45]], say: ["둥실둥실~", "구름 위에 있는 것 같아요"] },
  { notes: [[24, 24, .07], [19, 19, .07], [26, 26, .3]], say: ["별이 총총!", "별똥별을 봤어요"] },
];
export function voiceOf(look) {
  const c = CALLS[look.horn];
  return { wave: c.wave, soft: c.soft ?? 0, shake: c.shake ?? 0, base: 440 * 2 ** ((look.color - 4 - (c.low ?? 0)) / 12), chord: CHORD[look.pattern], notes: [...c.notes, ...ENDS[look.wing].notes] };
}
export const linesOf = look => [...CALLS[look.horn].say, ...ENDS[look.wing].say];

let before; // 연타하면 앞 소리를 줄여서 겹치지 않게
export function speakSound(ctx, look) {
  const v = voiceOf(look), out = ctx.createGain(), start = ctx.currentTime + .01; let end = ctx.destination, t = start;
  if (v.soft) { end = ctx.createBiquadFilter(); end.type = "lowpass"; end.frequency.value = v.soft; end.connect(ctx.destination); }
  before?.gain.setTargetAtTime(0, ctx.currentTime, .02); before = out;
  out.gain.value = { sine: .16, triangle: .2, sawtooth: .14, square: .09 }[v.wave]; out.connect(end);
  for (const [from, to, len] of v.notes) {
    for (const [add, loud] of v.chord ? [[0, 1], [v.chord, .4]] : [[0, 1]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), hz = n => v.base * 2 ** ((n + add) / 12);
      o.type = v.wave; o.frequency.setValueAtTime(hz(from), t); o.frequency.exponentialRampToValueAtTime(hz(to), t + len);
      if (v.shake) { const l = ctx.createOscillator(), d = ctx.createGain(); l.frequency.value = v.shake; d.gain.value = 60; l.connect(d).connect(o.detune); l.start(t); l.stop(t + len + .1); }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + Math.min(.02, len / 3)); g.gain.setValueAtTime(loud, t + len * .7); g.gain.exponentialRampToValueAtTime(.001, t + len + .08);
      o.connect(g).connect(out); o.start(t); o.stop(t + len + .1);
    }
    t += len;
  }
  return t - start;
}

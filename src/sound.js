// 효과음: 파일 없이 브라우저에서 8비트 소리를 만들어요. 게임 안에서는 ctx.sound('이름')으로 써요.
// 이름: tap(놓기) flip(뒤집기) roll(주사위) step(한 칸) good(좋은 일) bad(나쁜 일) win(이김) lose(짐)
let ac = null;
let muted = localStorage.getItem('bg_mute') === '1';

export const isMuted = () => muted;
export function setMuted(v) { muted = !!v; localStorage.setItem('bg_mute', muted ? '1' : '0'); }

// 브라우저 정책 때문에 사람이 처음 누를 때 소리를 깨워요
export function unlock() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; } }
  if (ac && ac.state === 'suspended') ac.resume();
}

const NOTES = {
  tap:  [[660, 0.05]],
  flip: [[880, 0.04], [1175, 0.05]],
  roll: [[300, 0.03], [420, 0.03], [360, 0.03], [520, 0.04]],
  step: [[740, 0.035]],
  good: [[784, 0.07], [988, 0.07], [1318, 0.1]],
  bad:  [[392, 0.09], [311, 0.14]],
  win:  [[523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.22]],
  lose: [[440, 0.14], [392, 0.14], [330, 0.26]],
};

export function play(name) {
  if (muted || !ac || !NOTES[name]) return;
  let t = ac.currentTime;
  for (const [f, d] of NOTES[name]) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g).connect(ac.destination);
    o.start(t); o.stop(t + d + 0.02);
    t += d;
  }
}

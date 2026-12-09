// 같은 씨앗이면 어느 폰에서나 같은 무작위 수가 나와요. 친구랑 하는 게임(multi.js)과 자동 점검(tools/check.mjs)이 같이 써요.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

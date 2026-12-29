// 야간 기차: 데구리들이 칸을 나눠 맡아 해 뜨기 전에 역까지 달리는 2~4명 협동 게임이에요.
//  - 기차는 방장 폰 하나가 굴리고(step), 전체 모습을 ctx.peek로 보내요. 다른 폰은 누른 것만 보내요.
//    방장 폰이 조용해지면 다음 사람 폰이 마지막 모습에서 이어서 굴려요.
//  - 서버에 저장되는 수는 "단계 시작, 단계 끝, 부품 고르기"뿐이에요.
//  - 이 파일은 '33. 야간 기차'의 src 를 묶어서 만들어요 (tools/build.py).

// ---------- 단계 ----------
const COACH = 0, COAL = 1, ENGINE = 2, ROOF = 3;
const CARS = ['객실', '석탄칸', '기관실', '지붕'];
const SEE = 95;                       // 기관실에서 앞이 보이는 거리
const FOODS = ['주먹밥', '달걀', '우유'];
const COLS = ['빨강', '노랑', '초록'];
// mix: 선로에서 만나는 것의 비율, pas·cf·bird·bag: 몇 초마다 생기는지(셋이 할 때)
const STAGES = [
  { nm: '첫 출발', area: 0, goal: 640, gap: 118, mix: { sw: 1 }, how: '기관실은 갈림길 방향을 외치고, 지붕은 레버를 당겨요. 석탄도 잊지 마요!' },
  { nm: '배고픈 손님', area: 0, goal: 800, gap: 112, mix: { sw: 1 }, pas: 9, how: '객실 손님이 원하는 도시락을 골라서 갖다줘요. 늦으면 화내요!' },
  { nm: '터널', area: 0, goal: 900, gap: 96, mix: { sw: 5, tun: 5 }, pas: 14, bird: 26, how: '터널이 보이면 외쳐요! 지붕에 있는 사람은 엎드려야 안 부딪혀요.' },
  { nm: '소 떼', area: 0, boss: 1, goal: 1000, gap: 100, mix: { cow: 6, sw: 3, tun: 2 }, pas: 16, bird: 30, how: '선로에 소가 있어요! 도착하기 전에 경적을 마구 울려서 쫓아요.' },
  { nm: '눈보라', area: 1, goal: 950, gap: 100, mix: { sw: 5, tun: 3, cow: 2 }, pas: 18, snow: 2.3, cold: 1.3, how: '불이 빨리 식어요. 지붕에 쌓인 눈은 문질러 치워요. 가득 차면 무너져요!' },
  { nm: '급경사', area: 1, goal: 1050, gap: 112, mix: { up: 4, down: 5, sw: 3 }, pas: 18, bird: 30, how: '오르막엔 불을 세게! 내리막에선 다 같이 브레이크를 꾹 눌러요.' },
  { nm: '정전', area: 1, goal: 950, gap: 104, mix: { sw: 5, tun: 3, cow: 1 }, pas: 15, cf: 30, dark: 1, how: '등불이 하나뿐이에요. 등불 든 사람 칸만 보여요. 필요한 친구에게 넘겨요!' },
  { nm: '열차 강도', area: 1, boss: 1, goal: 1000, gap: 122, mix: { sw: 4, tun: 3 }, pas: 22, rob: 3, how: '강도가 칸을 옮겨 다니며 훔쳐요. 둘이 같은 칸에 있으면 못 도망가요!' },
  { nm: '신호등', area: 2, goal: 1000, gap: 118, mix: { sig: 6, sw: 3 }, pas: 17, bird: 28, how: '신호 색 순서는 금방 사라져요. 외워서 외치면 지붕에서 순서대로 눌러요.' },
  { nm: '폭탄 가방', area: 2, goal: 1000, gap: 116, mix: { sw: 5, tun: 3 }, pas: 24, bag: 24, how: '똑딱 소리가 나면 가방을 찾아요! 지붕으로 던지고, 지붕에선 다른 사람이 밖으로 던져요.' },
  { nm: '마주 오는 기차', area: 2, goal: 1050, gap: 74, mix: { opp: 6, sw: 4 }, pas: 26, bird: 34, how: '마주 오는 기차가 있는 쪽 말고 반대쪽으로! 쉴 틈이 없어요.' },
  { nm: '브레이크 고장', area: 2, boss: 1, goal: 1350, gap: 102, mix: { opp: 3, sw: 3, tun: 3, cow: 2, sig: 2, down: 2 }, pas: 24, bird: 34, cf: 48, bag: 60, wild: 1, how: '속도를 못 줄여요! 지금까지 나온 게 다 나와요. 마지막엔 다 같이 멈춰 세워요.' },
];
// 단계마다 일이 몰려오는 정도 (tools/tune.mjs 로 맞춘 값)
const PACE = [1, 1.3, 1.5, 2.2, 1.9, 2.2, 2.2, 2.4, 1.85, 2, 1.25, 2.8];
const AREAS = ['들판', '산', '도시'];

// ---------- 부품 ----------
const PARTS = {
  shovel: ['큰 삽', '석탄을 한 번에 더 많이 넣어요'], coat: ['두꺼운 화로', '불이 천천히 식어요'],
  armor: ['튼튼한 철판', '사고가 나도 덜 부서져요'], lunch: ['주전부리', '손님이 더 오래 기다려요'],
  light: ['큰 전조등', '앞이 더 멀리 보여요'], horn: ['왕경적', '소가 두 배로 놀라요'],
  cushion: ['지붕 방석', '터널에 부딪혀도 덜 아파요'], broom: ['긴 빗자루', '눈과 새를 빨리 치워요'],
  hose: ['소방 호스', '불을 빨리 꺼요'], aid: ['수리 상자', '달리는 동안 조금씩 고쳐요'],
  shoes: ['운동화', '칸을 빨리 옮겨요'], clock: ['느린 해', '해가 늦게 떠요'],
};
const PKEYS = Object.keys(PARTS);

// ---------- 기차 굴리기 (방장 폰) ----------
function rnd(w) { w.r = (w.r + 0x6d2b79f5) | 0; let t = Math.imul(w.r ^ (w.r >>> 15), 1 | w.r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const has = (w, k) => w.parts.includes(k);
const sight = (w) => SEE * (has(w, 'light') ? 1.35 : 1);
const pickMix = (w, mix) => { let s = Object.values(mix).reduce((a, b) => a + b, 0) * rnd(w); for (const k in mix) { s -= mix[k]; if (s < 0) return k; } return Object.keys(mix)[0]; };
const crew = (n) => ({ 2: 1.32, 3: 1, 4: 0.86 })[n] || 1;       // 사람이 적으면 일이 덜 생겨요

function newWorld(run, st, n, parts, seed) {
  const S = STAGES[st];
  const w = {
    run, st, n, parts, r: (seed ^ (run * 7919) ^ (st * 104729)) | 0, t: -7, dist: 0, v: 0, lever: 2, fire: 62, hp: 100, sw: 'L',
    goal: S.goal, lim: 0, ev: [], pas: [null, null, null, null], cf: [], bird: 0, snow: 0, bag: null, rob: null, robLeft: S.rob || 0,
    lamp: S.dark ? 0 : -1, heard: { sw: '', tun: 0, sig: [] }, col: [], nx: {}, fx: [], nid: 1, over: 0, halt: 0,
    P: Array.from({ length: n }, (_, i) => ({ c: [ENGINE, ROOF, COAL, COACH][i], mv: 0, prone: 0, stun: 0, br: 0, cd: 0, th: 1 + i * 0.2 })),
    st8: { hit: 0, dmg: 0 },
  };
  const pace = PACE[st];
  const gap = Math.max(58, S.gap * (0.55 + 0.45 * crew(n)) / Math.sqrt(pace));
  let at = 115, last = '';
  while (at < S.goal - 70) {
    let k = pickMix(w, S.mix); if (k === last && k !== 'sw' && k !== 'opp' && rnd(w) < 0.6) k = pickMix(w, S.mix);
    last = k;
    const e = { id: w.nid++, k, at: Math.round(at) };
    if (k === 'sw' || k === 'opp') e.side = rnd(w) < 0.5 ? 'L' : 'R';
    if (k === 'tun') e.len = 40;
    if (k === 'cow') { e.need = 8 + Math.floor(rnd(w) * 4) + (S.boss ? 2 : 0); e.max = e.need; }
    if (k === 'up') e.len = 80;
    if (k === 'down') { e.len = 80; e.b = 0; }
    if (k === 'sig') e.seq = Array.from({ length: st > 9 ? 4 : 3 }, () => Math.floor(rnd(w) * 3));
    w.ev.push(e);
    at += gap * (0.85 + rnd(w) * 0.35) + (e.len || 0) * 0.6 + (k === 'cow' ? 12 : 0) + (k === 'sig' ? 16 : 0);
  }
  if (S.wild) w.ev = w.ev.filter((e) => e.at + (e.len || 0) < S.goal - 130).concat({ id: w.nid++, k: 'down', at: S.goal - 85, len: 80, b: 0, last: 1 });
  w.lim = Math.round((S.goal / 7.3) * (has(w, 'clock') ? 1.15 : 1));
  for (const k of ['pas', 'cf', 'bird', 'bag']) if (S[k]) w.nx[k] = 5 + S[k] * crew(n) / pace * (0.3 + rnd(w) * 0.5);
  if (S.rob) w.nx.rob = 8;
  return w;
}
function fx(w, k, txt, c = -1) { w.fx.push({ id: w.nid++, k, txt, c }); if (w.fx.length > 6) w.fx.shift(); }
function hurt(w, d, txt, c = -1) {
  const v = d * (0.85 + 0.15 * PACE[w.st]) * (has(w, 'armor') ? 0.8 : 1);
  w.hp = Math.max(0, w.hp - v); w.st8.dmg += v; w.st8.hit++;
  if (txt) fx(w, 'hurt', txt, c);
}
const inCar = (w, c) => w.P.filter((p) => p.c === c && p.mv <= 0 && p.stun <= 0).length;
const later = (w, k) => { w.nx[k] = STAGES[w.st][k] * crew(w.n) / PACE[w.st] * (0.75 + rnd(w) * 0.5); };
const brakeNeed = (n) => (n < 4 ? 2 : 3);
const right = (e) => (e.k === 'opp' ? (e.side === 'L' ? 'R' : 'L') : e.side);
const nextOf = (w, ...ks) => w.ev.find((e) => ks.includes(e.k) && e.at > w.dist);

function step(w, dt, bots) {
  if (w.over) return;
  w.t += dt;
  for (const p of w.P) { p.mv = Math.max(0, p.mv - dt); p.stun = Math.max(0, p.stun - dt); p.cd = Math.max(0, p.cd - dt); }
  if (w.t < 0) return;
  const S = STAGES[w.st];
  // 불과 속도
  const blocked = w.bird > 0;
  w.fire = Math.max(0, w.fire - dt * 1.9 * [0, 0.75, 1, 1.45][w.lever] * (S.cold || 1) * (blocked ? 2.4 : 1) * (has(w, 'coat') ? 0.78 : 1));
  if (w.fire > 93) { w.hot = (w.hot || 0) + dt; if (w.hot > 1.2) { w.hot = 0; hurt(w, 3, '너무 뜨거워! 물 부어!', COAL); } } else w.hot = 0;
  const slope = w.ev.find((e) => (e.k === 'up' || e.k === 'down') && w.dist >= e.at && w.dist < e.at + e.len);
  let want = S.wild ? 8.6 + 2.6 * (w.dist / w.goal) : [0, 6, 9, 12][w.lever];
  want *= w.fire < 6 ? 0.15 : w.fire < 25 ? 0.55 : w.fire < 40 ? 0.85 : 1;
  if (slope && slope.k === 'up') want *= w.fire > 65 ? 0.9 : 0.4;
  if (slope && slope.k === 'down') {
    const h = w.P.filter((p) => p.br && p.stun <= 0).length;
    want = 15;
    if (h >= brakeNeed(w.n)) { slope.b += dt; want = 11; }
  }
  if (w.halt > 0) { w.halt -= dt; want = 0; }
  w.v += (want - w.v) * Math.min(1, dt * 1.6);
  w.dist += w.v * dt;
  if (has(w, 'aid')) w.hp = Math.min(100, w.hp + dt * 0.12);
  // 선로에서 만나는 것
  for (const e of w.ev) {
    if (!e.ok && w.dist >= e.at + (e.k === 'down' || e.k === 'up' ? e.len : 0)) {
      e.ok = 1;
      if (e.k === 'sw' || e.k === 'opp') {
        if (w.sw !== right(e)) hurt(w, e.k === 'opp' ? 20 : 14, e.k === 'opp' ? '꽈광! 기차랑 부딪혔어!' : '덜컹! 잘못된 길이야!');
        else fx(w, 'good', e.k === 'opp' ? '휴, 비켰다!' : '갈림길 통과!');
        w.heard.sw = '';
      } else if (e.k === 'tun') {
        const hit = w.P.filter((p) => p.c === ROOF && !p.prone);
        hit.forEach((p) => { p.stun = has(w, 'cushion') ? 1 : 3; p.c = COACH; p.mv = 0; });
        if (hit.length) hurt(w, hit.length * (has(w, 'cushion') ? 4 : 9), '쿵!! 터널에 부딪혔어!');
        w.heard.tun = 0;
      } else if (e.k === 'cow') {
        if (e.need > 0) { hurt(w, 16, '음머!! 소랑 부딪혔어!'); w.halt = 1.6; } else fx(w, 'good', '소들이 비켜 줬어!');
      } else if (e.k === 'down') {
        if (e.b < 2.4) hurt(w, e.last ? 30 : 18, '으악, 너무 빨라! 브레이크!'); else fx(w, 'good', '잘 멈췄어!');
      } else if (e.k === 'sig') {
        if (w.col.length < e.seq.length) hurt(w, 15, '삐익! 신호를 어겼어!'); else fx(w, 'good', '신호 통과!');
        w.col = []; w.heard.sig = [];
      }
    }
  }
  w.ev = w.ev.filter((e) => w.dist < e.at + (e.len || 0) + 25);
  const tun = w.ev.find((e) => e.k === 'tun' && w.dist >= e.at && w.dist < e.at + e.len);
  w.inTun = tun ? 1 : 0;
  // 칸마다 생기는 일
  for (const k in w.nx) {
    w.nx[k] -= dt; if (w.nx[k] > 0) continue;
    if (k === 'pas') { const free = [0, 1, 2, 3].filter((i) => !w.pas[i]); if (free.length) { const m = has(w, 'lunch') ? 30 : 21; w.pas[free[Math.floor(rnd(w) * free.length)]] = { f: Math.floor(rnd(w) * 3), t: m, m }; } later(w, 'pas'); }
    if (k === 'cf') { if (w.cf.length < 2) w.cf.push({ id: w.nid++, x: rnd(w), hp: has(w, 'hose') ? 2 : 4, t: 0 }); later(w, 'cf'); }
    if (k === 'bird') { if (!w.bird) w.bird = has(w, 'broom') ? 2 : 4; later(w, 'bird'); }
    if (k === 'bag') { if (!w.bag) { w.bag = { c: Math.floor(rnd(w) * 3), f: 17, last: -1 }; fx(w, 'warn', '똑딱… 어디서 나는 소리지?'); } later(w, 'bag'); }
    if (k === 'rob') { if (!w.rob && w.robLeft > 0) { w.robLeft--; w.rob = { c: Math.floor(rnd(w) * 3), hp: 9 + 2 * w.n, hit: 0, t: 0, s: 0 }; fx(w, 'warn', '강도가 탔다! 어느 칸이지?'); } w.nx.rob = 7; }
  }
  w.pas.forEach((q, i) => { if (!q) return; q.t -= dt; if (q.t <= 0) { w.pas[i] = null; hurt(w, 7, '손님이 화났어!', COACH); } });
  for (const f of w.cf) { f.t += dt; if (f.t > 5) { f.b = (f.b || 0) + dt; if (f.b > 3) { f.b = 0; hurt(w, 4, '객실이 타고 있어!', COACH); } } }
  if (S.snow) { w.snow += dt * S.snow * PACE[w.st] * crew(3) / (0.5 + crew(w.n) / 2); if (w.snow >= 100) { w.snow = 25; hurt(w, 15, '와르르! 눈이 쏟아졌어!', ROOF); } }
  if (w.bag) { w.bag.f -= dt; if (w.bag.f <= 0) { hurt(w, 24, '펑!!! 가방이 터졌어!', w.bag.c); w.bag = null; } }
  if (w.rob) {
    const r = w.rob; r.t += dt; r.s += dt;
    if (r.s > 4.5) { r.s = 0; hurt(w, 4, '강도가 훔쳐 갔어!'); }
    if ((r.hit >= 4 && inCar(w, r.c) < 2) || r.t > 10) {
      const free = [0, 1, 2, 3].filter((c) => c !== r.c && !(c === ROOF && w.inTun)); const e = free.filter((c) => !inCar(w, c)); const list = e.length ? e : free;
      r.c = list[Math.floor(rnd(w) * list.length)]; r.hit = 0; r.t = 0; r.s = 1.5;
    }
  }
  for (let i = 0; i < w.n; i++) if (bots[i]) think(w, i, dt);
  if (w.hp <= 0) { w.over = 2; w.why = '기차가 부서졌어'; } else if (w.dist >= w.goal) w.over = 1; else if (w.t >= w.lim) { w.over = 2; w.why = '해가 떠 버렸어'; }
}

// 누른 것 하나 적용하기
const SHOUTS = { L: '⬅️ 왼쪽!', R: '오른쪽! ➡️', T: '🙇 엎드려!', C: '🔥 석탄!', P: '🍙 객실 봐!', U: '🐦 지붕 봐!', E: '👀 앞 봐!', H: '🆘 도와줘!' };
function input(w, i, a) {
  const p = w.P[i]; if (!p || w.over) return;
  // 멈춤: 아무나 멈추고 아무나 풀어요. 풀면 3초 세고 출발 (pz.go 가 남은 초, 0이면 멈춰 있는 중)
  if (a.k === 'ps') { if (a.v) { if (!w.pz || w.pz.go > 0) w.pz = { by: i, go: 0 }; } else if (w.pz && !w.pz.go) w.pz.go = 3; return; }
  if (w.pz && a.k !== 'br') return;
  if (a.k === 'sh') {
    const s = String(a.v);
    if (!SHOUTS[s] && !/^[012]$/.test(s)) return;
    w.sh = w.sh || {}; w.sh[i] = { id: w.nid++, v: s };
    if (s === 'L' || s === 'R') w.heard.sw = s;
    if (s === 'T') w.heard.tun = 1;
    if (/^[012]$/.test(s)) { w.heard.sig.push(+s); if (w.heard.sig.length > 5) w.heard.sig.shift(); }
    if (s === 'C') w.call = { c: COAL, t: w.t }; if (s === 'P') w.call = { c: COACH, t: w.t }; if (s === 'U') w.call = { c: ROOF, t: w.t }; if (s === 'E') w.call = { c: ENGINE, t: w.t }; if (s === 'H') w.call = { c: p.c, t: w.t };
    return;
  }
  if (a.k === 'br') { p.br = a.v ? 1 : 0; return; }
  if (p.stun > 0 || p.mv > 0) return;
  if (a.k === 'mv') {
    if (!(a.v >= 0 && a.v <= 3) || a.v === p.c) return;
    p.c = a.v | 0; p.prone = 0; p.br = 0; p.mv = has(w, 'shoes') ? 0.3 : 0.65;
    if (p.c === ROOF && w.inTun) { p.c = COACH; p.stun = 2.5; hurt(w, 6, '쿵! 터널 안에서 올라가면 안 돼!'); }
    return;
  }
  if (a.k === 'lamp') { if (w.lamp === i && a.v >= 0 && a.v < w.n) w.lamp = a.v | 0; return; }
  if (a.k === 'rob') { if (w.rob && w.rob.c === p.c && !p.prone) { const d = inCar(w, p.c) >= 2 ? 2 : 1; w.rob.hp -= d; w.rob.hit++; if (w.rob.hp <= 0) { w.rob = null; w.nx.rob = 9; fx(w, 'good', '강도를 잡았다!!'); } } return; }
  if (a.k === 'bag') {
    const b = w.bag; if (!b || b.c !== p.c || p.prone) return;
    if (b.last === i) return;
    if (p.c === ROOF) { w.bag = null; fx(w, 'good', '가방을 멀리 던졌어!'); return; }
    if (a.v >= 0 && a.v <= 3 && a.v !== p.c) { b.c = a.v | 0; b.last = i; }
    return;
  }
  if (w.t < 0) return;
  if (p.c === ENGINE) {
    if (a.k === 'lv' && a.v >= 1 && a.v <= 3 && !STAGES[w.st].wild) w.lever = a.v | 0;
    if (a.k === 'horn' && p.cd <= 0) { p.cd = 0.32; w.honk = w.nid++; const e = nextOf(w, 'cow'); if (e && e.need > 0 && e.at - w.dist < sight(w)) e.need = Math.max(0, e.need - (has(w, 'horn') ? 2 : 1)); }
  } else if (p.c === COAL) {
    if (a.k === 'coal' && p.cd <= 0) { p.cd = 0.4; w.fire = Math.min(100, w.fire + (has(w, 'shovel') ? 13 : 9)); }
    if (a.k === 'water' && p.cd <= 0) { p.cd = 0.5; w.fire = Math.max(0, w.fire - 18); }
  } else if (p.c === COACH) {
    if (a.k === 'feed') { const q = w.pas[a.s]; if (q) { if (q.f === a.v) { w.pas[a.s] = null; fx(w, 'yum', '냠냠! 고마워!', COACH); } else { q.t -= 4; fx(w, 'no', '이거 말고요!', COACH); } } }
    if (a.k === 'dz') { const f = w.cf.find((x) => x.id === a.v); if (f && --f.hp <= 0) w.cf = w.cf.filter((x) => x !== f); }
  } else if (p.c === ROOF) {
    if (a.k === 'prone') { p.prone = a.v ? 1 : 0; return; }
    if (p.prone) return;
    if (a.k === 'sw' && (a.v === 'L' || a.v === 'R')) w.sw = a.v;
    if (a.k === 'bird' && w.bird > 0) w.bird--;
    if (a.k === 'snow') w.snow = Math.max(0, w.snow - (has(w, 'broom') ? 9 : 5));
    if (a.k === 'col') { const e = nextOf(w, 'sig'); if (e && e.at - w.dist < sight(w) * 1.1 && w.col.length < e.seq.length) { if (e.seq[w.col.length] === a.v) w.col.push(a.v); else { w.col = []; fx(w, 'no', '삑! 처음부터 다시!', ROOF); } } }
  }
}

// ---------- 데구리 ----------
// 사람이 외친 말을 듣고 움직여요. 기관실에 사람이 있으면 그 사람이 외쳐 줘야 알아요
function think(w, i, dt) {
  const p = w.P[i], S = STAGES[w.st];
  const slope = w.ev.find((e) => e.k === 'down' && w.dist >= e.at - 4 && w.dist < e.at + e.len);
  p.br = slope && p.th < 0.5 ? 1 : slope ? p.br : 0;
  p.th -= dt; if (p.th > 0 || p.stun > 0 || p.mv > 0) return;
  p.th = 0.7 + rnd(w) * 0.7;
  if (rnd(w) < 0.05) { p.th = 2.2; return; }          // 가끔 멍때려요
  if (slope) { p.br = 1; p.th = 0.3; return; }
  const act = (k, v, more) => input(w, i, { k, v, ...more });
  const near = (e, d = 1) => e && e.at - w.dist < sight(w) * d;
  const tun = nextOf(w, 'tun'), cow = nextOf(w, 'cow'), sig = nextOf(w, 'sig');
  const tunSoon = near(tun) && w.heard.tun;
  if (w.lamp === i && rnd(w) < 0.25) {      // 등불은 사람에게, 그중 앞을 보는 사람에게 먼저
    const e = w.P.findIndex((q, j) => j !== i && q.c === ENGINE); if (e >= 0 && p.c !== ENGINE) { act('lamp', e); return; }
  }
  const crowd = (c) => w.P.some((q, j) => j !== i && q.c === c);
  const need = [0, 0, 0, 0];
  need[ENGINE] = 24 + (near(cow) && cow.need > 0 ? 62 : 0) + (w.ev.some((e) => !e.told && near(e) && e.at > w.dist && e.k !== 'up' && e.k !== 'down') ? 42 : 0);
  need[COAL] = w.fire < 30 ? 70 : w.fire < 48 ? 44 : w.fire > 92 ? 55 : 10;
  const up = nextOf(w, 'up'); if (near(up) && w.fire < 78) need[COAL] += 35;
  need[COACH] = 6 + w.cf.length * 45 + w.pas.reduce((t, q) => Math.max(t, q ? 26 + (q.m - q.t) * 2 : 0), 0);
  need[ROOF] = 12 + (w.bird ? 44 : 0) + (S.snow ? Math.max(0, w.snow - 25) * 0.9 : 0) + (w.heard.sw && w.heard.sw !== w.sw ? 78 : 0) + (sig && near(sig) && w.heard.sig.length ? 80 : 0);
  if ((tunSoon && !(p.c === ROOF)) || w.inTun) need[ROOF] = -50;
  for (let c = 0; c < 4; c++) if (crowd(c)) need[c] *= 0.22;
  if (w.rob) need[w.rob.c] += 48;
  if (w.bag) { if (w.bag.last !== i) need[w.bag.c] += crowd(w.bag.c) ? 25 : 85; if (w.bag.c !== ROOF && !crowd(ROOF)) need[ROOF] += 20; }
  if (w.call && w.t - w.call.t < 4 && !crowd(w.call.c)) need[w.call.c] += 60;
  need[p.c] += 9;
  const best = need.indexOf(Math.max(...need));
  if (best !== p.c && need[best] > need[p.c] + 6 && !p.prone) { act('mv', best); return; }
  if (w.rob && w.rob.c === p.c) { act('rob'); p.th = 0.3; return; }
  if (w.bag && w.bag.c === p.c && w.bag.last !== i) { act('bag', p.c === ROOF ? 9 : ROOF); return; }
  if (p.c === ENGINE) {
    const e = w.ev.find((x) => !x.told && x.at > w.dist && near(x));
    if (e && e.k !== 'cow' && e.k !== 'up' && e.k !== 'down') {
      if (e.k === 'sig') { act('sh', String(e.seq[e.said || 0])); e.said = (e.said || 0) + 1; if (e.said >= e.seq.length) e.told = 1; p.th = 0.6; } else { e.told = 1; act('sh', e.k === 'tun' ? 'T' : right(e)); }
      return;
    }
    if (near(cow) && cow.need > 0) { act('horn'); p.th = 0.42; return; }
    const late = w.t / w.lim > w.dist / w.goal + 0.02, want = late ? 3 : 2;
    if (w.lever !== want) act('lv', want);
  } else if (p.c === COAL) {
    if (w.fire > 90) act('water'); else if (w.fire < 76) act('coal');
  } else if (p.c === COACH) {
    if (w.cf.length) { act('dz', w.cf[0].id); p.th = 0.35; return; }
    let s = -1; w.pas.forEach((q, j) => { if (q && (s < 0 || q.t < w.pas[s].t)) s = j; });
    if (s >= 0) act('feed', rnd(w) < 0.12 ? Math.floor(rnd(w) * 3) : w.pas[s].f, { s });
  } else {
    if (tunSoon && tun.at - w.dist < 50 && !p.prone) { act('prone', 1); return; }
    if (p.prone) { if (!w.inTun && !tunSoon) act('prone', 0); return; }
    if (w.heard.sw && w.heard.sw !== w.sw) { act('sw', w.heard.sw); return; }
    if (sig && near(sig) && w.heard.sig.length > w.col.length) { const c = w.heard.sig[w.col.length], b = w.col.length; act('col', c); if (w.col.length <= b) w.heard.sig = []; return; }
    if (w.bird) { act('bird'); return; }
    if (S.snow && w.snow > 8) { act('snow'); p.th = 0.24; }
  }
}

// ---------- 그림 (캔버스, 가로 360 기준) ----------
const FACES = ['#ff7a59', '#5b7cff', '#2fae86', '#f0a020'];
const LN = '#191c33', TAU = Math.PI * 2;
const SKY = [
  [['#0d1436', '#26346e', '#4a4f8c'], ['#3a4a8c', '#c9708a', '#ffc27a']],
  [['#0c1a30', '#23405f', '#55718c'], ['#4a6796', '#c98aa0', '#ffd9a8']],
  [['#120f2c', '#30235a', '#6b3a76'], ['#4c4590', '#d0688a', '#ffb870']],
];
const mixc = (a, b, t) => { const p = (h, i) => parseInt(h.slice(i, i + 2), 16); return '#' + [1, 3, 5].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join(''); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

function painter(g) {
  const A = {};
  A.rr = (x, y, w, h, r, fill, line = LN, lw = 2.5) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } };
  A.ci = (x, y, r, fill, line = LN, lw = 2.5) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } };
  A.po = (pts, fill, line = LN, lw = 2.5, close = true) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); } };
  A.tx = (t, x, y, size, fill = '#fff', line = LN, align = 'center') => { g.font = `700 ${size}px Galmuri11, "Apple SD Gothic Neo", sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; if (line) { g.strokeStyle = line; g.lineWidth = Math.max(3, size / 4); g.lineJoin = 'round'; g.strokeText(t, x, y); } g.fillStyle = fill; g.fillText(t, x, y); };
  const glow = (x, y, r, c) => { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, c); k.addColorStop(1, c.slice(0, 7) + '00'); g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); };
  A.glow = glow;

  // 데구리: 사람 색 기관사 모자를 썼어요
  A.deg = (x, y, s, col, o = {}) => {
    g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1);
    const b = o.bob ? Math.abs(Math.sin(o.bob)) * s * 0.07 : 0; g.translate(0, -b);
    A.rr(-s * 0.3, -s * 0.12, s * 0.2, s * 0.16, 3, col); A.rr(s * 0.1, -s * 0.12, s * 0.2, s * 0.16, 3, col);
    A.rr(-s * 0.44, -s * 0.86, s * 0.88, s * 0.78, s * 0.17, o.skin || '#fff');
    if (o.mask) { g.fillStyle = '#2b2b3f'; g.fillRect(-s * 0.43, -s * 0.62, s * 0.86, s * 0.22); }
    const ey = -s * 0.52, e = o.mask ? '#fff' : LN;
    if (o.stun) { A.tx('×', -s * 0.17, ey, s * 0.3, LN, null); A.tx('×', s * 0.21, ey, s * 0.3, LN, null); } else { g.fillStyle = e; g.fillRect(-s * 0.23, ey - s * 0.07, s * 0.11, s * 0.15); g.fillRect(s * 0.17, ey - s * 0.07, s * 0.11, s * 0.15); }
    if (!o.mask) { g.fillStyle = '#ffb3c7'; g.fillRect(-s * 0.35, -s * 0.35, s * 0.12, s * 0.08); g.fillRect(s * 0.27, -s * 0.35, s * 0.12, s * 0.08); }
    g.beginPath(); if (o.stun) g.arc(s * 0.02, -s * 0.24, s * 0.06, 0, TAU); else g.arc(s * 0.02, -s * 0.36, s * 0.09, 0.2, Math.PI - 0.2); g.strokeStyle = o.mask ? '#fff' : LN; g.lineWidth = 2; g.stroke();
    if (!o.mask && !o.bare) { A.rr(-s * 0.4, -s * 1.08, s * 0.8, s * 0.26, [s * 0.14, s * 0.14, 3, 3], col); A.rr(-s * 0.1, -s * 0.89, s * 0.66, s * 0.1, 3, LN, null); }
    g.restore();
  };
  A.name = (t, x, y, col) => { g.font = '700 10px Galmuri11, sans-serif'; const w = g.measureText(t).width + 10; A.rr(x - w / 2, y - 7, w, 14, 3, col, null); A.tx(t, x, y + 0.5, 10, '#fff', null); };

  // 하늘과 지나가는 풍경
  A.sky = (W, H, area, dawn, hy) => {
    const [n, d] = SKY[area], q = clamp((dawn - 0.45) / 0.55, 0, 1), k = g.createLinearGradient(0, 0, 0, hy);
    n.forEach((c, i) => k.addColorStop(i / 2, mixc(c, d[i], q))); g.fillStyle = k; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; for (let i = 0; i < 34; i++) { g.globalAlpha = (1 - q) * (0.35 + 0.5 * hash(i + 9)); const s = hash(i + 50) > 0.8 ? 2.4 : 1.4; g.fillRect(hash(i) * W, hash(i + 99) * hy * 0.85, s, s); } g.globalAlpha = 1;
    if (q < 0.9) { g.globalAlpha = 1 - q; glow(W * 0.8, hy * 0.25, 46, '#fff3c477'); A.ci(W * 0.8, hy * 0.25, 13, '#fff3c4', null); A.ci(W * 0.8 + 6, hy * 0.25 - 4, 11, mixc(n[0], d[0], q), null); g.globalAlpha = 1; }
    if (q > 0.35) glow(W * 0.3, hy, 130 * q, '#ffe08a99');
  };
  A.far = (W, H, area, base, sc, tone) => {
    const cols = [['#1c2a55', '#16213f'], ['#2c4560', '#1b2e45'], ['#251f4a', '#191539']][area];
    for (let L = 0; L < 2; L++) {
      const sp = sc * (L ? 1.6 : 0.6), step = area === 2 ? 34 : area === 1 ? 110 : 130, o = Math.floor(sp / step);
      g.fillStyle = cols[L];
      for (let i = -1; i < W / step + 2; i++) {
        const id = i + o, x = i * step - (sp % step), h = (area === 2 ? 26 + hash(id + L * 40) * 60 : area === 1 ? 46 + hash(id + L * 40) * 46 : 20 + hash(id + L * 40) * 20) * (L ? 0.75 : 1) * tone;
        if (area === 2) { g.fillRect(x, base - h, step + 1, h); g.fillStyle = '#ffd98a'; for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) if (hash(id * 13 + a * 7 + b + L) > 0.6 && 8 + b * 12 < h - 5) g.fillRect(x + 6 + a * 9, base - h + 8 + b * 12, 4, 5); g.fillStyle = cols[L]; } else if (area === 1) { g.beginPath(); g.moveTo(x - 30, base); g.lineTo(x + 55, base - h); g.lineTo(x + 140, base); g.fill(); g.fillStyle = '#c9dbe8'; g.beginPath(); g.moveTo(x + 55, base - h); g.lineTo(x + 36, base - h + 17); g.lineTo(x + 52, base - h + 13); g.lineTo(x + 62, base - h + 20); g.lineTo(x + 75, base - h + 18); g.fill(); g.fillStyle = cols[L]; } else { g.beginPath(); g.ellipse(x + 65, base, 92, h, 0, Math.PI, TAU); g.fill(); }
      }
    }
  };
  A.food = (f, x, y, s) => {
    if (f === 0) { A.po([[x, y - s * 0.5], [x + s * 0.52, y + s * 0.4], [x - s * 0.52, y + s * 0.4]], '#fff', LN, 2.2); g.fillStyle = '#26352d'; g.fillRect(x - s * 0.2, y + s * 0.02, s * 0.4, s * 0.37); } else if (f === 1) { g.beginPath(); g.ellipse(x, y, s * 0.4, s * 0.5, 0, 0, TAU); g.fillStyle = '#f2c48d'; g.fill(); g.strokeStyle = LN; g.lineWidth = 2.2; g.stroke(); g.fillStyle = '#fff8'; g.fillRect(x - s * 0.18, y - s * 0.25, s * 0.1, s * 0.2); } else { A.rr(x - s * 0.32, y - s * 0.26, s * 0.64, s * 0.74, 3, '#eaf6ff', LN, 2.2); A.po([[x - s * 0.32, y - s * 0.26], [x - s * 0.12, y - s * 0.54], [x + s * 0.12, y - s * 0.54], [x + s * 0.32, y - s * 0.26]], '#5bb8e8', LN, 2.2); g.fillStyle = '#5bb8e8'; g.fillRect(x - s * 0.24, y + s * 0.06, s * 0.48, s * 0.18); }
  };
  A.flame = (x, y, s, t) => {
    glow(x, y - s * 0.4, s * 1.3, '#ff9a3c66');
    [['#e8432e', 1], ['#ff9a3c', 0.7], ['#ffe27a', 0.4]].forEach(([c, k], i) => { const w = s * 0.42 * k, h = s * k * (0.9 + 0.14 * Math.sin(t * 9 + i * 2 + x)); g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 1.2, y - h * 0.5, x - w * 0.2 + Math.sin(t * 7 + i) * 2, y - h); g.quadraticCurveTo(x + w * 0.1, y - h * 0.6, x + w * 0.6, y - h * 0.72); g.quadraticCurveTo(x + w * 1.3, y - h * 0.3, x + w, y); g.closePath(); g.fillStyle = c; g.fill(); });
  };
  A.cow = (x, y, s, run) => {
    g.save(); g.translate(x + (run ? Math.sin(run) * 2 : 0), y);
    g.fillStyle = LN; [-0.36, -0.16, 0.14, 0.32].forEach((k) => g.fillRect(k * s, -s * 0.24, s * 0.09, s * 0.24));
    A.rr(-s * 0.46, -s * 0.66, s * 0.92, s * 0.46, s * 0.15, '#fff', LN, 2); g.fillStyle = '#4b4258'; g.beginPath(); g.ellipse(-s * 0.2, -s * 0.5, s * 0.13, s * 0.1, 0, 0, TAU); g.ellipse(s * 0.2, -s * 0.36, s * 0.14, s * 0.09, 0, 0, TAU); g.fill();
    A.rr(s * 0.24, -s * 0.94, s * 0.4, s * 0.38, s * 0.1, '#fff', LN, 2); A.rr(s * 0.27, -s * 0.7, s * 0.36, s * 0.16, s * 0.07, '#ffb3c7', LN, 1.6); g.fillStyle = LN; g.fillRect(s * 0.34, -s * 0.86, s * 0.06, s * 0.09); g.fillRect(s * 0.5, -s * 0.86, s * 0.06, s * 0.09);
    g.restore();
  };
  return A;
}

// ---------- 칸 그리기: 누를 수 있는 곳은 hits 에 담아요 ----------
const CC = ['#f0483e', '#ffc93c', '#3ecf7a'];
function drawScene(g, A, W, H, w, T, info) {
  const { car, me, names, hits, food, puff } = info, S = STAGES[w.st], dawn = clamp(w.t / w.lim, 0, 1), sc = w.dist * 5;
  const people = w.P.map((p, i) => ({ ...p, i })).filter((p) => (p.i === me ? car : p.c) === car);
  const hit = (x, y, ww, hh, a) => hits.push({ x, y, w: ww, h: hh, a });
  const guests = (x0, y, gap, s, dir = 1) => people.forEach((p, j) => {
    const x = x0 + j * gap * dir, lie = p.prone && car === ROOF;
    if (p.i === w.lamp) { A.glow(x + s * 0.55, y - s * 0.35, 70, '#ffd98a88'); }
    A.deg(x, y + (lie ? 1 : 0), s, FACES[p.i], { rot: lie ? -Math.PI / 2 : 0, bob: p.mv > 0 ? T * 14 : p.i === me && puff > 0 ? puff * 9 : 0, stun: p.stun > 0 });
    if (p.i === w.lamp) { A.rr(x + s * 0.44, y - s * 0.46, s * 0.26, s * 0.34, 3, '#ffe27a'); }
    if (!lie) A.name(names[p.i].slice(0, 5), x, y + 11, FACES[p.i]);
  });

  if (car === ENGINE) {
    const hy = H * 0.34, bot = H * 0.8, cx = W / 2;
    A.sky(W, H, S.area, dawn, hy); A.far(W, H, S.area, hy + 2, w.dist * 0.4, 0.75);
    const gr = g.createLinearGradient(0, hy, 0, bot); const gc = [['#1d2f3a', '#31543f'], ['#5d7a92', '#dbe8f0'], ['#241f3e', '#3f3a58']][S.area]; gr.addColorStop(0, gc[0]); gr.addColorStop(1, gc[1]); g.fillStyle = gr; g.fillRect(0, hy, W, H - hy);
    const Z = (z) => 1 / (1 + Math.max(-2, z) / 9), py = (z) => hy + (bot - hy + 24) * Z(z), px = (x, z) => cx + x * Z(z);
    // 침목과 선로
    for (let i = 26; i >= 0; i--) { const z = i * 4 - (w.dist % 4); if (z < -1.5) continue; const k = Z(z); g.fillStyle = '#5d4337'; g.fillRect(px(-86, z), py(z), 172 * k, 9 * k + 0.6); }
    const fork = w.ev.find((e) => (e.k === 'sw' || e.k === 'opp') && e.at > w.dist);
    const rail = (sg, from, to, bend) => { for (const s of [-62, 62]) { g.beginPath(); for (let z = from; z <= to; z += 3) { const off = bend ? sg * Math.pow(Math.max(0, z - from) / 26, 1.6) * 260 : 0, X = px(s + off, z), Y = py(z); if (z === from) g.moveTo(X, Y); else g.lineTo(X, Y); } g.strokeStyle = '#c8d3e6'; g.lineWidth = 3; g.stroke(); } };
    const fz = fork ? fork.at - w.dist : 999;
    rail(0, -1.5, Math.min(110, fz), 0); if (fork && fz < 100) { rail(-1, fz, fz + 60, 1); rail(1, fz, fz + 60, 1); }
    // 옆으로 지나가는 것
    for (let i = 9; i >= 0; i--) { const id = i + Math.floor(w.dist / 13), z = i * 13 - (w.dist % 13); if (z < -1) continue; const k = Z(z), sd = id % 2 ? 1 : -1, X = px(sd * (190 + hash(id) * 120), z), Y = py(z); if (S.area === 2) { g.fillStyle = '#1b1833'; g.fillRect(X - 3 * k, Y - 170 * k, 6 * k, 170 * k); A.glow(X, Y - 170 * k, 40 * k + 2, '#ffd98a99'); } else { g.fillStyle = S.area ? '#2f4c4a' : '#1d3a33'; for (let a = 0; a < 3; a++) { g.beginPath(); g.moveTo(X, Y - (190 - a * 30) * k); g.lineTo(X + (30 + a * 14) * k, Y - (110 - a * 40) * k); g.lineTo(X - (30 + a * 14) * k, Y - (110 - a * 40) * k); g.fill(); } if (S.area) { g.fillStyle = '#e8f2f8'; g.beginPath(); g.moveTo(X, Y - 190 * k); g.lineTo(X + 16 * k, Y - 148 * k); g.lineTo(X - 16 * k, Y - 148 * k); g.fill(); } } }
    A.glow(cx, hy + 26, 130, '#ffe9a855');
    // 앞에 보이는 것 (먼 것부터)
    const far = sight(w);
    let plate = null;
    [...w.ev].reverse().forEach((e) => {
      const z = e.at - w.dist; if (z > far || z < -1) return;
      const k = Z(z), kk = Math.max(0.3, k), Y = py(z); if (z > 0) plate = e;
      if (e.k === 'sw' || e.k === 'opp') {
        const dir = right(e) === 'L' ? -1 : 1;
        if (e.k === 'opp') { const X = px(-dir * 150, z + 6), s = 88 * kk; A.glow(X, Y - s * 0.6, s, '#fff3c4cc'); A.rr(X - s / 2, Y - s * 1.1, s, s * 1.1, s * 0.2, '#b23a48'); A.ci(X, Y - s * 0.62, s * 0.2, '#fff8d6'); A.rr(X - s * 0.32, Y - s * 0.98, s * 0.64, s * 0.2, 3, '#8fd0f0'); } else {
          const s = 74 * kk; g.fillStyle = LN; g.fillRect(cx - 3 * kk, Y - s * 1.3, 6 * kk, s * 1.3); A.rr(cx - s * 0.72, Y - s * 2, s * 1.44, s * 0.82, 5, '#2f9e5f'); const ay = Y - s * 1.59; A.po([[cx + dir * s * 0.5, ay], [cx + dir * s * 0.08, ay - s * 0.3], [cx + dir * s * 0.08, ay - s * 0.11], [cx - dir * s * 0.5, ay - s * 0.11], [cx - dir * s * 0.5, ay + s * 0.11], [cx + dir * s * 0.08, ay + s * 0.11], [cx + dir * s * 0.08, ay + s * 0.3]], '#fff', null);
          const X = px(-dir * 170, z + 6); A.rr(X - s * 0.4, Y - s * 0.7, s * 0.8, s * 0.42, 3, '#e8432e'); A.tx('공사', X, Y - s * 0.48, s * 0.24, '#fff', null);
        }
      } else if (e.k === 'tun') {
        const s = 330 * k; g.fillStyle = S.area ? '#3c5064' : '#2b3550'; g.beginPath(); g.ellipse(cx, Y, s * 1.5 + 20, s * 1.15 + 14, 0, Math.PI, TAU); g.fill(); A.rr(cx - s * 0.52, Y - s * 0.86, s * 1.04, s * 0.88, [s * 0.5, s * 0.5, 0, 0], '#07080f', '#a89a90', 7 * kk);
      } else if (e.k === 'cow') { const c = Math.ceil(3 * e.need / e.max); for (let i = 0; i < c; i++) A.cow(px((i - 1) * 74, z), Y + (i % 2) * 5 * k, 92 * kk, info.honk > 0 ? T * 40 : 0); if (!c) A.cow(px(250, z), Y, 70 * kk, T * 30); } else if (e.k === 'sig') {
        const s = 56 * kk, X = cx + 100 * kk, n = e.seq.length, seen = z > 42; g.fillStyle = LN; g.fillRect(X - 3 * kk, Y - s, 6 * kk, s); A.rr(X - s * 0.42, Y - s * (1 + n * 0.72), s * 0.84, s * n * 0.72, 6, '#23273f'); e.seq.forEach((c, i) => A.ci(X, Y - s * (1 + (n - i - 0.5) * 0.72), s * 0.26, seen ? CC[c] : '#555b78'));
      } else if (e.k === 'up' || e.k === 'down') { const s = 62 * kk, X = px(130, z); g.fillStyle = LN; g.fillRect(X - 3 * kk, Y - s, 6 * kk, s); A.po([[X, Y - s * 1.95], [X + s * 0.6, Y - s], [X - s * 0.6, Y - s]], '#ffc93c'); A.tx(e.k === 'up' ? '↗' : '↘', X, Y - s * 1.28, s * 0.45, LN, null); }
    });
    if (w.inTun) { g.fillStyle = '#05060df0'; g.fillRect(0, 0, W, bot); A.glow(cx, hy + 20, 90, '#ffe9a855'); A.tx('터널 안…', cx, hy, 16, '#8a90b5', null); }
    // 창틀과 계기판
    g.fillStyle = '#3a2f3d'; g.fillRect(0, 0, 13, H); g.fillRect(W - 13, 0, 13, H); g.fillRect(0, 0, W, 10);
    A.rr(-6, bot, W + 12, H - bot + 10, 0, '#6b4636'); g.fillStyle = '#8a5d45'; g.fillRect(0, bot + 2, W, 6);
    const gx = 52, gy = bot + (H - bot) * 0.56, gr2 = Math.min(30, (H - bot) * 0.4); A.ci(gx, gy, gr2, '#fff8e6', '#d8a544', 4); const an = Math.PI * (0.8 + 1.4 * clamp(w.v / 16, 0, 1)); g.strokeStyle = '#e8432e'; g.lineWidth = 3; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + Math.cos(an) * gr2 * 0.75, gy + Math.sin(an) * gr2 * 0.75); g.stroke(); A.tx(Math.round(w.v * 8) + 'km', gx, gy + gr2 * 0.5, 10, LN, null);
    guests(W - 54, H - 18, 62, 44, -1);
    // 무엇이 오는지 알려 주는 안내판
    if (plate && !w.inTun) {
      const z = Math.round(plate.at - w.dist), L = { sw: () => (plate.side === 'L' ? '← 왼쪽 길로!' : '오른쪽 길로! →'), opp: () => (plate.side === 'L' ? '왼쪽에서 기차가!' : '오른쪽에서 기차가!'), tun: () => '터널이다!', cow: () => (plate.need > 0 ? '소 떼! 경적 울려!' : '소가 비켰어'), up: () => '오르막이다!', down: () => '내리막이다!', sig: () => (z > 42 ? '신호를 외워!' : '무슨 색이었지?') }[plate.k]();
      A.rr(W / 2 - 96, 16, 192, 40, 5, plate.k === 'opp' || plate.k === 'cow' ? '#b23a48' : '#23315f', '#ffe9a8', 2.5); A.tx(L, W / 2, 30, 14, '#fff', null); A.tx(z + 'm 앞', W / 2, 46, 11, '#ffe27a', null);
      if (plate.k === 'cow' && plate.need > 0) { A.rr(W / 2 - 60, 60, 120, 9, 4, '#0006', LN, 2); A.rr(W / 2 - 58, 62, 116 * (plate.need / plate.max), 5, 2, '#ff8a6b', null); }
    }
  } else if (car === COAL) {
    g.fillStyle = '#2b2430'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#3a303d' : '#423643'; g.fillRect(i * 40, 0, 40, H * 0.78); } g.fillStyle = '#1d1822'; for (let i = 0; i < 10; i++) { A.ci(i * 40, 14, 2.5, '#6a5866', null); A.ci(i * 40, H * 0.74, 2.5, '#6a5866', null); }
    const f = w.fire / 100, fy = H * 0.78; A.glow(118, fy - 80, 190 * (0.45 + f), f > 0.9 ? '#ff5a3caa' : '#ff9a3c77');
    g.fillStyle = '#4a3a35'; g.fillRect(0, fy, W, H - fy); g.fillStyle = '#5d4840'; for (let i = 0; i < 6; i++) g.fillRect(0, fy + i * 18, W, 2);
    A.rr(28, fy - 176, 180, 180, 24, '#54495c', LN, 4); A.rr(28, fy - 176, 180, 26, [24, 24, 0, 0], '#6a5d73', LN, 3); for (let i = 0; i < 5; i++) A.ci(48 + i * 35, fy - 163, 3, '#c9a24a', null);
    A.rr(52, fy - 126, 132, 104, 52, '#140d12', '#c9a24a', 6); g.save(); g.beginPath(); g.roundRect(55, fy - 123, 126, 98, 49); g.clip(); for (let i = 0; i < 5; i++) A.flame(74 + i * 22, fy - 22, 22 + 88 * f * (0.8 + 0.3 * hash(i)), T + i); g.fillStyle = '#2a1a18'; g.fillRect(52, fy - 32, 132, 12); g.restore();
    A.rr(90, fy - 220, 56, 46, 5, '#54495c', LN, 4);
    // 온도계
    const tx = 236, ty = fy - 176; A.rr(tx, ty, 26, 150, 13, '#fff8e6', LN, 3); const zone = (a, b, c) => { g.fillStyle = c; g.fillRect(tx + 18, ty + 8 + 134 * (1 - b), 6, 134 * (b - a)); }; zone(0, 0.25, '#7fb8e8'); zone(0.4, 0.9, '#6fcf8a'); zone(0.93, 1, '#e8432e'); A.rr(tx + 6, ty + 8 + 134 * (1 - f), 9, 134 * f, 4, f > 0.9 ? '#e8432e' : f < 0.25 ? '#5b9be0' : '#ff9a3c', null);
    A.tx(f > 0.93 ? '뜨거워!!' : f < 0.06 ? '불 꺼졌어!' : f < 0.25 ? '추워…' : f < 0.4 ? '약해' : f > 0.65 ? '활활!' : '좋아', tx + 13, ty - 14, 14, f > 0.93 || f < 0.25 ? '#ff8a6b' : '#ffe27a');
    if (w.bird > 0) A.tx('연기가 안 빠져! 지붕 굴뚝이…', 118, fy - 236, 11, '#ffd9a8');
    for (let i = 0; i < 15; i++) { const x = 278 + hash(i) * 74, y = fy + 6 - hash(i + 30) * 42 * (1 - Math.abs(x - 318) / 60); A.po([[x - 11, y], [x - 5, y - 11], [x + 7, y - 10], [x + 12, y + 1], [x + 2, y + 7]], '#262230', '#4d4659', 1.8); }
    if (puff > 0.3) for (let i = 0; i < 4; i++) A.ci(214 - (1 - puff) * 80 + i * 7, fy - 66 - Math.sin(puff * 3) * 26 + i * 4, 6, '#262230');
    guests(230, H - 24, 62, 52, people.length > 2 ? -0.9 : 1);
  } else if (car === COACH) {
    g.fillStyle = '#7a4b3a'; g.fillRect(0, 0, W, H); const wy = H * 0.1, wh = H * 0.26;
    g.save(); g.beginPath(); for (let i = 0; i < 4; i++) g.roundRect(10 + i * 87, wy, 78, wh, 8); g.clip(); A.sky(W, H, S.area, dawn, wy + wh); A.far(W, H, S.area, wy + wh + 2, sc * 0.3, 0.8); for (let i = 0; i < 3; i++) { const x = W - ((sc * 1.6 + i * 170) % 510); g.fillStyle = '#131a30'; g.fillRect(x, 0, 6, H); } if (w.inTun) { g.fillStyle = '#05060d'; g.fillRect(0, 0, W, H); } g.restore();
    for (let i = 0; i < 4; i++) { A.rr(10 + i * 87, wy, 78, wh, 8, null, '#4a2c24', 5); A.po([[10 + i * 87, wy], [32 + i * 87, wy], [14 + i * 87, wy + wh * 0.8], [10 + i * 87, wy + wh * 0.8]], '#c94f4f', '#4a2c24', 2); }
    A.rr(0, 0, W, H * 0.06, 0, '#5d3529', null); [90, 270].forEach((x) => { A.glow(x, H * 0.08, 95, '#ffe09a66'); A.rr(x - 13, H * 0.05, 26, 9, 4, '#ffe9a8'); });
    const fy = H * 0.79; g.fillStyle = '#5a3a30'; g.fillRect(0, fy, W, H - fy); g.fillStyle = '#a03c46'; g.fillRect(0, fy + (H - fy) * 0.32, W, (H - fy) * 0.4); g.fillStyle = '#d8a544'; g.fillRect(0, fy + (H - fy) * 0.32, W, 2.5); g.fillRect(0, fy + (H - fy) * 0.72, W, 2.5);
    const AN = [['#c98a5b', 'bear'], ['#f2c46b', 'cat'], ['#f4e8ee', 'rab'], ['#f7a8b8', 'pig']];
    w.pas.forEach((q, i) => {
      const x = 49 + i * 87, y = fy + 4; A.rr(x - 37, y - 82, 74, 84, 12, '#3f7a70', LN, 3); A.rr(x - 41, y - 24, 82, 28, 8, '#4f9184', LN, 3);
      const [c, kd] = AN[i], hy = y - 54 + (q ? Math.sin(T * 5 + i) * 1.5 : 0); A.rr(x - 21, y - 40, 42, 30, 10, ['#5b7cb8', '#b85b7c', '#7c6bb8', '#5ba08a'][i]);
      if (kd === 'rab') { A.rr(x - 15, hy - 46, 10, 32, 5, c); A.rr(x + 5, hy - 46, 10, 32, 5, c); } else if (kd === 'bear') { A.ci(x - 17, hy - 15, 8, c); A.ci(x + 17, hy - 15, 8, c); } else { A.po([[x - 23, hy - 4], [x - 19, hy - 27], [x - 5, hy - 17]], c); A.po([[x + 23, hy - 4], [x + 19, hy - 27], [x + 5, hy - 17]], c); }
      A.ci(x, hy, 23, c); const mad = q && q.t < q.m * 0.35; g.strokeStyle = LN; g.lineWidth = 2.6;
      if (!q) { g.beginPath(); g.moveTo(x - 13, hy - 1); g.lineTo(x - 6, hy - 1); g.moveTo(x + 6, hy - 1); g.lineTo(x + 13, hy - 1); g.stroke(); A.tx('z', x + 25, hy - 22 - (T * 6 + i * 3) % 9, 12, '#fff', null); } else { g.fillStyle = LN; g.fillRect(x - 12, hy - 5, 5, 7); g.fillRect(x + 7, hy - 5, 5, 7); if (mad) { g.beginPath(); g.moveTo(x - 15, hy - 12); g.lineTo(x - 5, hy - 8); g.moveTo(x + 15, hy - 12); g.lineTo(x + 5, hy - 8); g.stroke(); } }
      if (kd === 'pig') A.rr(x - 7, hy + 4, 14, 9, 4, '#ef8aa0', LN, 1.8); else { g.beginPath(); if (mad) g.arc(x, hy + 13, 4, Math.PI, TAU); else g.arc(x, hy + 7, 4, 0, Math.PI); g.stroke(); }
      if (q) { const by = y - 122, r = 23; A.ci(x, by, r, '#fff'); A.po([[x - 6, by + r - 2], [x + 6, by + r - 2], [x, by + r + 9]], '#fff', null); A.food(q.f, x, by, 25); g.beginPath(); g.arc(x, by, r + 1, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(q.t / q.m, 0, 1)); g.strokeStyle = mad ? '#e8432e' : '#3ecf7a'; g.lineWidth = 5; g.stroke(); hit(x - 43, by - 26, 86, 150, { k: 'feed', s: i, v: food }); }
    });
    w.cf.forEach((f) => { const x = 40 + f.x * 280, y = H - 12, s = 66 + Math.min(34, f.t * 4); A.flame(x, y, s, T); A.tx('톡톡!', x, y - s - 8, 12, '#ffe27a'); hit(x - 42, y - s - 20, 84, s + 30, { k: 'dz', v: f.id }); });
    guests(44, H - 16, 62, 42);
  } else {
    const ry = H * 0.7; A.sky(W, H, S.area, dawn, ry); A.far(W, H, S.area, ry + 8, sc * 0.35, 1.3);
    if (S.snow) { g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { const x = W - ((hash(i) * W + T * (120 + 90 * hash(i + 5))) % (W + 20)); g.fillRect(x, (hash(i + 70) * H + T * 60 * (0.6 + hash(i + 3))) % H, 3, 3); } }
    // 굴뚝과 연기
    const chx = W - 62; for (let i = 0; i < 9; i++) { const q = ((T * 0.7 + i / 9) % 1); if (w.bird > 0 && i % 4) continue; g.globalAlpha = (1 - q) * 0.55; A.ci(chx - q * 290, ry - 104 - q * 62 + Math.sin(i * 2) * 7, 8 + q * 28, '#c9cede', null); } g.globalAlpha = 1;
    A.rr(-8, ry, W + 16, H - ry + 8, 0, '#5a4668', LN, 3); g.fillStyle = '#6d5780'; g.fillRect(0, ry + 2, W, 9); for (let i = 0; i < 6; i++) { g.fillStyle = '#473652'; g.fillRect(i * 66 + 18, ry + 14, 3, H); }
    g.fillStyle = '#ffe09a'; for (let i = 0; i < 4; i++) A.rr(28 + i * 87, ry + (H - ry) * 0.55, 54, H, 6, '#ffe09a', LN, 3);
    A.rr(chx - 20, ry - 66, 40, 70, 4, '#3d3548', LN, 3); A.rr(chx - 27, ry - 80, 54, 18, 5, '#54495c', LN, 3);
    if (w.bird > 0) { const by = ry - 82, fl = Math.sin(T * 6) * 3; A.rr(chx - 33, by - 12, 66, 15, 7, '#8a6242'); A.ci(chx, by - 25 + fl * 0.3, 18, '#5b6b9b'); A.po([[chx - 16, by - 27], [chx - 32, by - 24 + fl], [chx - 14, by - 15]], '#48568a'); A.po([[chx + 16, by - 29], [chx + 28, by - 25], [chx + 15, by - 21]], '#ffc93c'); A.ci(chx + 6, by - 30, 3.4, '#fff', LN, 2); A.tx('톡톡! ' + w.bird, chx - 4, by - 56, 13, '#ffe27a'); hit(chx - 48, by - 72, 96, 90, { k: 'bird' }); }
    // 갈림길 레버
    const lx = 62, d = w.sw === 'L' ? -1 : 1; A.rr(lx - 34, ry - 12, 68, 15, 5, '#3d3548', LN, 3); g.strokeStyle = LN; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(lx, ry - 10); g.lineTo(lx + d * 27, ry - 66); g.stroke(); g.strokeStyle = '#d8a544'; g.lineWidth = 6; g.stroke(); A.ci(lx + d * 27, ry - 68, 11, '#e8432e'); A.rr(lx - 44, ry - 122, 88, 28, 5, '#2f9e5f', '#fff', 2.5); A.tx(w.sw === 'L' ? '← 왼쪽' : '오른쪽 →', lx, ry - 107.5, 14, '#fff', null);
    if (S.snow) { const h = w.snow * 0.62; g.beginPath(); g.moveTo(112, ry + 3); for (let i = 0; i <= 12; i++) g.lineTo(112 + i * 13.6, ry + 3 - h * Math.sin(Math.PI * i / 12) * (0.85 + 0.15 * Math.sin(i * 2.3))); g.lineTo(276, ry + 3); g.closePath(); g.fillStyle = '#f4faff'; g.fill(); g.strokeStyle = LN; g.lineWidth = 2.5; g.stroke(); if (w.snow > 25) A.tx(w.snow > 75 ? '무너진다!! 문질러!' : '눈 문지르기', 226, ry - h - 16, 13, w.snow > 75 ? '#ff8a6b' : '#fff'); hit(104, ry - h - 30, 180, h + 60, { k: 'snow', rub: 1 }); }
    if (S.mix.sig) { const e = w.ev.find((x) => x.k === 'sig' && x.at > w.dist); if (e && e.at - w.dist < sight(w) * 1.1) { const n = e.seq.length; A.rr(W / 2 - n * 15 - 5, 40, n * 30 + 10, 34, 8, '#23273f', '#fff', 2); for (let i = 0; i < n; i++) { A.ci(W / 2 + (i - (n - 1) / 2) * 30, 57, 11, w.col[i] >= 0 ? CC[w.col[i]] : '#555b78'); if (!(w.col[i] >= 0)) A.tx('?', W / 2 + (i - (n - 1) / 2) * 30, 58, 13, '#fff', null); } A.tx('신호다! 기관실에 색을 물어봐', W / 2, 86, 11, '#ffe27a'); } }
    guests(150, ry + 2, 54, 44);
    if (w.inTun) { g.fillStyle = '#05060dd8'; g.fillRect(0, 0, W, H); A.tx('터널 안! 일어나지 마!', W / 2, H * 0.3, 16, '#ff8a6b'); }
  }

  // 어느 칸에나 있을 수 있는 것
  if (w.rob && w.rob.c === car) { const r = w.rob, x = W * 0.6 + Math.sin(T * 3) * 34, y = (car === ROOF ? H * 0.7 : H) - (car === ROOF ? 0 : 34), jump = info.robHit > 0 ? Math.sin(info.robHit * 9) * 8 : 0; A.ci(x - 34, y - 34, 22, '#c9a06a'); A.tx('₩', x - 34, y - 33, 18, LN, null); A.deg(x, y - jump, 72, '#2b2b3f', { mask: 1, bob: T * 8 }); A.rr(x - 38, y - 86, 76, 10, 5, '#0008', LN, 2); A.rr(x - 36, y - 84, 72 * clamp(r.hp / (9 + 2 * w.n), 0, 1), 6, 3, '#ff6b57', null); A.tx('강도다! 톡톡톡!', x, y - 100, 14, '#ffe27a'); hit(x - 72, y - 110, 130, 125, { k: 'rob' }); }
  if (w.bag && w.bag.c === car) { const b = w.bag, x = W * 0.44, y = (car === ROOF ? H * 0.69 : H - 26), s = 1 + (b.f < 6 ? Math.abs(Math.sin(T * 9)) * 0.12 : 0), bw = 62 * s; A.glow(x, y - 25, 74, '#ff5a3c66'); A.rr(x - 13, y - 58 * s, 26, 18, 8, null, LN, 5); A.rr(x - bw / 2, y - 46 * s, bw, 46 * s, 9, '#8a4b32', LN, 3); A.rr(x - 19, y - 37, 38, 20, 4, '#1a0d0d'); A.tx(Math.ceil(b.f) + '', x, y - 26.5, 16, '#ff5a4a', null); A.tx(b.last === me ? '난 방금 만졌어! 다른 사람이!' : '폭탄 가방이다!', x, y - 72, 14, '#ffe27a'); }
  // 정전: 등불 든 사람 칸만 보여요
  if (w.lamp >= 0) {
    const lc = w.lamp === me ? car : w.P[w.lamp].c;
    if (lc !== car) { hits.length = 0; g.fillStyle = '#04050cf5'; g.fillRect(0, 0, W, H); people.forEach((p, j) => { const x = 110 + j * 60, bl = Math.sin(T * 1.7 + p.i) > 0.96; if (!bl) { g.fillStyle = '#fff'; g.fillRect(x, H * 0.55, 6, 8); g.fillRect(x + 15, H * 0.55, 6, 8); } }); A.tx('깜깜해… 등불 좀!', W / 2, H * 0.4, 16, '#8a90b5', null); } else { const v = g.createRadialGradient(W / 2, H * 0.6, W * 0.3, W / 2, H * 0.6, W * 0.85); v.addColorStop(0, '#04050c00'); v.addColorStop(1, '#04050cb0'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
  }
}

// ---------- 화면 ----------
const THEME = {
  '--bg': '#1c2547', '--check': '#24305a88', '--card': '#2f3b6b', '--ink': '#f5ecd6', '--soft': '#a9b4dc', '--shade': '#10162f',
  '--chip': '#414f88', '--line': '#46548c', '--accent': '#e8593a', '--on': '#4a5590',
};
const CSS = `
.nt{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;position:relative;color:var(--ink);touch-action:none}
.nt button{touch-action:manipulation}
.nt-hud{flex:none;display:grid;grid-template-columns:auto 1fr 38px;gap:3px 10px;align-items:center;font-size:12px;font-weight:700;margin:0 3px}
.nt-bar{position:relative;height:14px;background:#10162f;box-shadow:0 0 0 2px #46548c}
.nt-bar i{position:absolute;left:0;top:0;bottom:0;display:block}
.nt-tr i{background:linear-gradient(90deg,#4a5fae,#7e93e8)}
.nt-tr span{position:absolute;top:-3px;width:20px;height:20px;margin-left:-10px}
.nt-hp i{background:#3ecf7a}.nt-hp.mid i{background:#ffc93c}.nt-hp.low i{background:#e8432e}
.nt-hud .nt-pb{grid-column:3;grid-row:1/3;height:34px;padding:0;margin:0;display:grid;place-items:center;background:var(--chip)}.nt-pb svg{width:16px;height:16px;display:block}
.nt-ps{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;gap:12px;justify-content:center;background:#1c2547f2;text-align:center}
.nt-ps[hidden]{display:none}.nt-ps.go{background:#1c254766;pointer-events:none}
.nt-ps b{font-size:24px}.nt-ps p{margin:0;font-size:14px;color:var(--soft);line-height:1.5}.nt-ps u{text-decoration:none;font:700 72px var(--font);color:#ffe27a;text-shadow:0 0 0 #191c33,3px 3px 0 #191c33}
.nt-scene{flex:1;min-height:200px;position:relative;margin:3px;overflow:hidden;background:#111;box-shadow:0 -3px 0 var(--ink),0 3px 0 var(--ink),-3px 0 0 var(--ink),3px 0 0 var(--ink),6px 6px 0 var(--shade)}
.nt-scene canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.nt-scene.shake{animation:ntshake .4s}
.nt-red{position:absolute;inset:0;background:#e8432e;opacity:0;pointer-events:none}.nt-scene.shake .nt-red{animation:ntred .5s}
.nt-feed{position:absolute;left:6px;right:6px;top:66px;display:flex;flex-direction:column;gap:4px;align-items:center;pointer-events:none}
.nt-feed div{padding:4px 11px;font-size:14px;font-weight:700;background:#fffaf0;color:#191c33;box-shadow:0 0 0 2px #191c33;border-left:7px solid var(--c);animation:ntpop .2s ease-out;white-space:nowrap}
.nt-feed div small{font-size:10px;color:#6a6f92;margin-right:5px}
.nt-feed .hurt{background:#e8432e;color:#fff;border-color:#8f1f12;font-size:15px}.nt-feed .good{background:#2f9e5f;color:#fff;border-color:#1c6b3e;font-size:12px}.nt-feed .warn{background:#ffc93c;border-color:#b07c10}
.nt-lamp{position:absolute;right:6px;bottom:6px;display:flex;gap:5px;align-items:center;font-size:11px;font-weight:700;background:#191c33dd;padding:5px 7px;color:#ffe27a}
.nt-lamp button{padding:6px 8px;color:#fff;font-size:12px;font-weight:700}
.nt-act{flex:none;display:grid;gap:9px;height:58px;margin:0 3px;grid-template-columns:var(--g)}
.nt-act button{margin:0;font-size:16px;font-weight:700;line-height:1.15;color:#fff;background:#4a5fae;overflow:hidden}
.nt-act button small{display:block;font-size:10px;font-weight:400}
.nt-act button svg,.nt-act button canvas{width:32px;height:32px;display:block;margin:0 auto}
.nt-act button.on{background:#ffc93c;color:#191c33}
.nt-act button.hot{background:var(--accent)}.nt-act button.cool{background:#3a86c4}
.nt-act button:disabled{opacity:.4}
.nt-act .note{grid-column:1/-1;display:grid;place-items:center;font-size:14px;font-weight:700;color:var(--soft);text-align:center}
.nt-act .brake{position:relative;font-size:20px;background:#e8432e;animation:ntpulse .5s infinite alternate}
.nt-act .brake.on{background:#2f9e5f;color:#fff;animation:none}
.nt-col{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);display:flex;gap:12px}
.nt-col button{width:58px;height:46px;font-size:13px;font-weight:700;color:#191c33;box-shadow:0 0 0 3px #191c33,0 0 0 5px #fff}
.nt-map{flex:none;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:31px 38px;gap:4px;margin:0 3px}
.nt-map button{position:relative;display:flex;align-items:center;justify-content:center;gap:5px;font-size:13px;font-weight:700;background:#3a477c;box-shadow:inset 0 0 0 2px #56649e}
.nt-map button[data-c="3"]{grid-column:1/-1;grid-row:1;margin:0 12px;border-radius:9px 9px 0 0;background:#54466b}
.nt-map button.me{background:#ffc93c;color:#191c33;box-shadow:inset 0 0 0 2px #fff}
.nt-map i{display:inline-grid;place-items:center;width:19px;height:19px;border-radius:50%;font:700 10px var(--font);color:#fff;background:var(--c);box-shadow:0 0 0 1.5px #fff}
.nt-map i.lamp{box-shadow:0 0 0 2px #ffe27a,0 0 8px 3px #ffe27a}.nt-map i.stun{opacity:.4}
.nt-sh{flex:none;display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:0 3px 2px}
.nt-sh button{height:31px;font-size:12px;font-weight:700;background:var(--chip);white-space:nowrap}
.nt-sh button:active{transform:scale(.94)}
.nt-ov{position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;gap:10px;justify-content:center;background:#1c2547f7;padding:4px 3px;overflow:auto}
.nt-ov h3{font:700 20px var(--font);text-align:center;margin:0}.nt-ov p{margin:0;text-align:center;font-size:13px;color:var(--soft);line-height:1.5}
.nt-ar{font-size:13px;font-weight:700;color:#ffe27a;margin:2px 4px -4px}
.nt-st{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:0 3px}
.nt-st button{min-height:74px;padding:6px 2px;font-size:11px;line-height:1.25;font-weight:700;margin:0}
.nt-st button b{display:block;font-size:20px;line-height:1.1}.nt-st button em{display:block;font-style:normal;color:#ffc93c;font-size:12px;height:15px}
.nt-st button.boss{background:#7a3344}.nt-st button.now{background:var(--accent)}.nt-st button:disabled{opacity:.38}
.nt-star{text-align:center;font-size:44px;line-height:1;color:#ffc93c;letter-spacing:6px}.nt-star s{text-decoration:none;color:#46548c}
.nt-pt{display:flex;flex-direction:column;gap:11px;margin:0 3px}
.nt-pt button{display:flex;align-items:center;gap:12px;padding:9px 12px;text-align:left;margin:0}
.nt-pt button span{width:44px;height:44px;flex:none}.nt-pt b{display:block;font-size:15px}.nt-pt small{color:var(--soft);font-size:12px}
.nt-go{padding:13px;font-weight:700;font-size:16px;margin:3px;background:var(--accent);color:#fff}.nt-go.q{background:var(--chip);font-size:14px;padding:10px}
.nt-in{position:absolute;left:12px;right:12px;top:50%;transform:translateY(-50%);background:#fffaf0;color:#191c33;padding:14px 12px;text-align:center;box-shadow:0 0 0 3px #191c33,0 0 0 6px #ffc93c;pointer-events:none}
.nt-in small{font-size:12px;color:#8a6a3a;font-weight:700}.nt-in b{display:block;font-size:24px;line-height:1.3}.nt-in p{margin:5px 0;font-size:13.5px;line-height:1.5}.nt-in u{display:block;text-decoration:none;font:700 26px var(--font);color:#e8432e}
@keyframes ntpop{from{scale:.5;opacity:0}}@keyframes ntred{0%{opacity:.6}100%{opacity:0}}
@keyframes ntshake{20%{transform:translate(-6px,3px)}40%{transform:translate(6px,-3px)}60%{transform:translate(-4px,-2px)}80%{transform:translate(3px,2px)}}
@keyframes ntpulse{to{background:#ff8a4a}}`;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const SAVE = 'bg_night_train';
const load = () => { try { const s = JSON.parse(localStorage.getItem(SAVE)) || {}; return { stars: Array.from({ length: 12 }, (_, i) => clamp((s.stars || [])[i] | 0, 0, 3)), parts: (s.parts || []).filter((k) => PARTS[k]) }; } catch { return { stars: Array(12).fill(0), parts: [] }; } };
const starOf = (hp) => (hp >= 70 ? 3 : hp >= 35 ? 2 : 1);
const PIC = (b) => `<svg viewBox="0 0 48 48" fill="none" stroke="#191c33" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${b}</svg>`;
const PART_ART = {
  shovel: '<path d="M30 6l10 10M35 11L19 27" stroke="#d8a544" stroke-width="5"/><path d="M12 22l14 14-5 7Q8 44 5 40 3 32 7 26z" fill="#b9c4dc"/>',
  coat: '<rect x="8" y="8" width="32" height="34" rx="7" fill="#8a5a6a"/><path d="M15 37q-4-11 5-18 0 6 4 8 1-7 5-9 7 9 2 19z" fill="#ff9a3c"/>',
  armor: '<path d="M24 5l16 6v12q0 14-16 20Q8 37 8 23V11z" fill="#8fa3c8"/><path d="M24 12v24M15 21h18" stroke="#fff" stroke-width="3"/>',
  lunch: '<path d="M6 20h36l-4 21H10z" fill="#d8a544"/><circle cx="17" cy="16" r="7" fill="#f2c48d"/><circle cx="30" cy="15" r="8" fill="#ff9a8a"/><path d="M6 20h36v6H7z" fill="#e8593a"/>',
  light: '<path d="M8 16h12l6-5v26l-6-5H8z" fill="#b9c4dc"/><path d="M26 11L44 5v38L26 37z" fill="#ffe27a"/>',
  horn: '<path d="M6 19h9L36 8v32L15 29H6z" fill="#ffc93c"/><path d="M41 17q4 7 0 14M17 30l3 11"/>',
  cushion: '<path d="M7 14q17-8 34 0 4 11 0 22-17 7-34 0-4-11 0-22z" fill="#ff9ab0"/><circle cx="24" cy="25" r="3" fill="#fff"/>',
  broom: '<path d="M38 6L23 23" stroke="#d8a544" stroke-width="5"/><path d="M18 19l12 12-8 12L5 34z" fill="#ffc93c"/><path d="M12 32l5 6M17 27l7 9"/>',
  hose: '<circle cx="20" cy="26" r="14" fill="#e8432e"/><circle cx="20" cy="26" r="6" fill="#fffaf0"/><path d="M31 17l9-8" stroke-width="5"/><path d="M42 14v5M37 4h-5" stroke="#5bb8e8" stroke-width="3"/>',
  aid: '<rect x="6" y="15" width="36" height="26" rx="5" fill="#e8432e"/><path d="M17 15V8h14v7"/><path d="M24 21v14M17 28h14" stroke="#fff" stroke-width="5"/>',
  shoes: '<path d="M7 14h13l5 9 13 5q5 2 4 9H7z" fill="#5bb8e8"/><path d="M7 37h36" stroke="#fff" stroke-width="4"/><path d="M22 20l-4 3M26 25l-4 3"/>',
  clock: '<circle cx="24" cy="26" r="16" fill="#ffe27a"/><path d="M24 16v10l7 4M10 10l5-4M38 10l-5-4"/>',
};
const TRAIN = `<svg viewBox="0 0 24 24" stroke="#191c33" stroke-width="1.6"><path d="M3 9h11V4h7v13H3z" fill="#e8593a"/><path d="M5 4h4v5H5z" fill="#ffc93c"/><circle cx="7" cy="18" r="3.500" fill="#fff"/><circle cx="17" cy="18" r="3.500" fill="#fff"/></svg>`;
const SUN = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="#ffe27a"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3" stroke="#ffe27a" stroke-width="2.4"/></svg>`;
const pack = (w) => JSON.parse(JSON.stringify(w, (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v)));

function view(ctx) {
  const { me, names } = ctx, N = names.length, solo = !ctx.chat;
  const bots = names.map((_, i) => ctx.isBot(i));
  ctx.theme(THEME);
  ctx.board.innerHTML = `<style>${CSS}</style><div class="nt">
    <div class="nt-hud"><span class="nt-nm"></span><div class="nt-bar nt-tr"><i></i><span class="s">${SUN}</span><span class="t">${TRAIN}</span></div><span>기차 체력</span><div class="nt-bar nt-hp"><i></i></div>${me < 0 ? '' : '<button class="pb nt-pb" type="button" data-ps="1" aria-label="일시정지"><svg viewBox="0 0 16 16" fill="#f5ecd6"><path d="M2 1h4v14H2zM10 1h4v14h-4z"/></svg></button>'}</div>
    <div class="nt-scene"><canvas></canvas><div class="nt-red"></div><div class="nt-col" hidden>${COLS.map((c, i) => `<button type="button" data-col="${i}" style="background:${CC[i]}">${c}</button>`).join('')}</div><div class="nt-feed"></div><div class="nt-lamp" hidden></div><div class="nt-in" hidden></div></div>
    <div class="nt-act"></div>
    <div class="nt-map">${[3, 0, 1, 2].map((c) => `<button type="button" data-c="${c}"></button>`).join('')}</div>
    <div class="nt-sh"></div>
    <div class="nt-ps" hidden></div>
    <div class="nt-ov" hidden></div></div>`;
  const $ = (q) => ctx.board.querySelector(q);
  const root = $('.nt'), cv = $('canvas'), g = cv.getContext('2d'), A = painter(g), act = $('.nt-act'), feed = $('.nt-feed'), scene = $('.nt-scene'), ov = $('.nt-ov'), lampEl = $('.nt-lamp');
  let S = null, w = null, host = false, ep = 0, dead = false, raf = 0, lastT = 0, acc = 0, lastSnap = 0, lastOut = 0, sentDone = '';
  let qs = 0, Q = [], ack = {}, mvc = -1, mvUntil = 0, food = 0, puff = 0, honk = 0, robHit = 0, hits = [], keys = {}, lastFx = 0, shSeen = {}, tickSec = 0, brk = false, W = 360, H = 360, lastRub = 0, artT = Date.now() / 1000 % 10000;

  // ----- 폰끼리 맞추기 -----
  const setWorld = (nw) => { w = nw; lastSnap = Date.now(); };
  const outw = () => { lastOut = Date.now(); ctx.peek({ e: ep, w: pack(w), k: ack }, 120); };
  function doInput(a) {
    if (me < 0 || !w || !S || S.phase !== 'play') return;
    if (host) input(w, me, a);
    else { Q.push([++qs, a]); if (Q.length > 40) Q.shift(); ctx.peek({ q: Q }, 100); }
  }
  function takeOver() { host = true; ep++; acc = 0; Q.forEach(([, a]) => input(w, me, a)); Q = []; }
  function received(p, d) {
    if (!d || !S || S.phase !== 'play') return;
    if (d.w) {
      if (d.w.run !== S.run) return;
      if (d.e < ep || (d.e === ep && host && me < p)) return;
      if (host && (d.e > ep || p < me)) host = false;
      if (host) return;
      ep = d.e; ack = d.k || {}; setWorld(d.w); Q = Q.filter(([n]) => n > (ack[me] || 0));
    } else if (d.q && host) {
      for (const [n, a] of d.q) if (n > (ack[p] || 0)) { ack[p] = n; input(w, p, a); }
    }
  }
  const firstHuman = bots.indexOf(false);
  function net(now) {
    if (!w || S.phase !== 'play') return;
    if (host) {
      if (!solo && document.hidden) return;
      const dt = Math.min(0.3, (now - lastT) / 1000); lastT = now;
      if (!w.pz) acc += dt; else if (w.pz.go > 0) { w.pz.go -= dt; if (w.pz.go <= 0) w.pz = null; }
      while (acc >= 0.05) { step(w, 0.05, bots); acc -= 0.05; }
      if (now - lastOut > 150) outw();
      if (w.over) { const k = S.run + ':' + w.over; if (sentDone !== k || now - (net.at || 0) > 1200) { sentDone = k; net.at = now; ctx.send({ t: 'done', run: S.run, ok: w.over === 1 ? 1 : 0, hp: Math.round(w.hp), why: w.why || '' }, { quiet: true }); } }
    } else {
      const dt = Math.min(0.3, (now - lastT) / 1000); lastT = now;
      if (w.pz) { if (w.pz.go > 0) w.pz.go = Math.max(0.01, w.pz.go - dt); } else if (now - lastSnap < 900 && w.t > 0 && !w.over) { w.dist += w.v * dt; } if (!w.pz && now - lastSnap < 900) w.t += dt;
      if (Q.length && now - (net.q || 0) > 260) { net.q = now; ctx.peek({ q: Q }, 100); }
      if (me >= 0 && !document.hidden && now - lastSnap > 5000 + 2500 * me) takeOver();
    }
  }

  // ----- 그리기 -----
  const myCar = () => (me < 0 ? ENGINE : mvUntil > Date.now() && mvc >= 0 ? mvc : w.P[me].c);
  function size() {
    const r = scene.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); if (!r.width) return;
    const pw = Math.round(r.width * d), ph = Math.round(r.height * d); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    H = (360 * r.height) / r.width; const s = pw / 360; g.setTransform(s, 0, 0, s, 0, 0);
  }
  function toast(html, cls, c, ms = 1900) { const d = document.createElement('div'); d.className = cls || ''; if (c) d.style.setProperty('--c', c); d.innerHTML = html; feed.append(d); while (feed.children.length > 4) feed.firstChild.remove(); ctx.later(ms, () => d.remove()); }
  const setIf = (key, val, fn) => { if (keys[key] !== val) { keys[key] = val; fn(); } };
  function frame() {
    if (dead) return; raf = requestAnimationFrame(frame);
    if (!w || !S || S.phase !== 'play') return;
    const now = Date.now(), dt = Math.min(0.1, (now - (frame.t || now)) / 1000); frame.t = now;
    if (!w.pz) artT += dt; const T = artT;
    puff = Math.max(0, puff - dt * 2.6); honk = Math.max(0, honk - dt * 2); robHit = Math.max(0, robHit - dt * 4);
    size(); hits = []; const car = myCar();
    drawScene(g, A, W, H, w, T, { car, me, names, hits, food, puff, honk, robHit });
    hud(car);
  }
  // 멈춤 화면
  function paused() {
    const z = w.pz, go = z ? Math.ceil(z.go) : 0;
    setIf('ps', z ? z.by + ':' + go : '', () => {
      const el = $('.nt-ps'); el.hidden = !z; el.classList.toggle('go', go > 0); if (!z) return;
      el.innerHTML = go ? `<u>${go}</u>` : `<b>잠깐 멈췄어요</b><p>멈춘 사람: ${esc(names[z.by])}</p>${me < 0 ? '' : '<button class="pb nt-go" type="button" data-ps="0">다시 달리기</button><p>아무나 누르면 3초 뒤에 출발해요</p>'}`;
      ctx.sound(go ? 'step' : 'tap');
    });
  }
  function hud(car) {
    const St = STAGES[w.st]; paused();
    setIf('nm', w.st, () => { $('.nt-nm').textContent = `${w.st + 1}. ${St.nm}`; });
    $('.nt-tr i').style.width = $('.nt-tr .t').style.left = clamp(w.dist / w.goal * 100, 0, 100) + '%'; $('.nt-tr .s').style.left = clamp(w.t / w.lim * 100, 0, 100) + '%';
    const hb = $('.nt-hp'); hb.firstElementChild.style.width = w.hp + '%'; hb.className = 'nt-bar nt-hp' + (w.hp < 35 ? ' low' : w.hp < 70 ? ' mid' : '');
    // 새 소식
    for (const f of w.fx) if (f.id > lastFx) {
      lastFx = f.id; if (f.c >= 0 && f.k !== 'hurt' && f.c !== car) continue;
      if (f.k === 'hurt') { scene.classList.remove('shake'); void scene.offsetWidth; scene.classList.add('shake'); ctx.sound('bad'); } else ctx.sound(f.k === 'no' ? 'bad' : f.k === 'warn' ? 'roll' : 'good');
      toast(esc(f.txt), f.k === 'yum' ? 'good' : f.k === 'no' ? 'warn' : f.k);
    }
    for (const i in w.sh || {}) if ((shSeen[i] || 0) < w.sh[i].id) { shSeen[i] = w.sh[i].id; const v = w.sh[i].v; toast(`<small>${esc(names[i])}</small>${SHOUTS[v] || ['🔴', '🟡', '🟢'][v] + ' ' + COLS[v] + '!'}`, '', FACES[i], 2300); ctx.sound('flip'); }
    if (w.honk && w.honk !== keys.honk) { keys.honk = w.honk; honk = 1; if (car !== ENGINE) ctx.sound('roll'); }
    if (w.bag) { const s = Math.ceil(w.bag.f * (w.bag.f < 6 ? 2 : 1)); if (s !== tickSec) { tickSec = s; ctx.sound('step'); } }
    // 시작 전 안내
    const inn = $('.nt-in'), wait = w.t < 0; inn.hidden = !wait;
    if (wait) setIf('in', w.run + ':' + Math.ceil(-w.t), () => { inn.innerHTML = `<small>${AREAS[St.area]} · ${w.st + 1}단계${St.boss ? ' · 고비!' : ''}</small><b>${St.nm}</b><p>${St.how}</p><u>${Math.ceil(-w.t)}</u>`; });
    if (me < 0) { setIf('act', 'x', () => { act.innerHTML = '<div class="note">구경하는 중</div>'; }); map(car); return; }
    const p = w.P[me], slope = w.ev.find((e) => e.k === 'down' && w.dist >= e.at - 5 && w.dist < e.at + e.len);
    const bag = w.bag && w.bag.c === car ? (w.bag.last === me ? 2 : 1) : 0;
    const mode = slope ? 'br' : p.stun > 0 ? 'stun' : bag === 1 && !p.prone ? 'bag' : car;
    if (!slope && brk) { brk = false; doInput({ k: 'br', v: 0 }); }
    setIf('act', [mode, w.lever, w.sw, p.prone, food, brk].join(), () => drawAct(mode, p));
    if (slope) { const b = act.querySelector('.brake small'); if (b) b.textContent = `${w.P.filter((q) => q.br).length}명 당기는 중 (${brakeNeed(N)}명 필요) ${'■'.repeat(Math.min(5, Math.floor(slope.b / 0.48)))}${'□'.repeat(5 - Math.min(5, Math.floor(slope.b / 0.48)))}`; }
    $('.nt-col').hidden = !(car === ROOF && St.mix.sig && !w.inTun && !slope);
    const lampMine = w.lamp === me; lampEl.hidden = !lampMine;
    if (lampMine) setIf('lamp', 'on', () => { lampEl.innerHTML = '등불 넘기기' + names.map((nm, i) => (i === me ? '' : `<button type="button" data-l="${i}" style="background:${FACES[i]}">${esc(nm.slice(0, 5))}</button>`)).join(''); });
    lampEl.style.cssText = car === ENGINE ? '' : 'top:6px;bottom:auto';
    setIf('sh', car === ENGINE && St.mix.sig ? 1 : 0, () => { const L = car === ENGINE && St.mix.sig ? ['L', 'R', 'T', 'C', '0', '1', '2', 'H'] : ['L', 'R', 'T', 'H', 'C', 'P', 'U', 'E']; $('.nt-sh').innerHTML = L.map((k) => `<button type="button" data-s="${k}">${SHOUTS[k] || ['🔴', '🟡', '🟢'][k] + ' ' + COLS[k]}</button>`).join(''); });
    map(car);
  }
  function map(car) {
    setIf('map', car + JSON.stringify(w.P.map((p, i) => [i === me ? car : p.c, p.stun > 0])) + w.lamp, () => {
      ctx.board.querySelectorAll('.nt-map button').forEach((b) => { const c = +b.dataset.c; b.classList.toggle('me', c === car && me >= 0); b.innerHTML = CARS[c] + w.P.map((p, i) => ((i === me ? car : p.c) === c ? `<i class="${w.lamp === i ? 'lamp' : ''}${p.stun > 0 ? ' stun' : ''}" style="--c:${FACES[i]}">${esc(bots[i] ? String(i) : names[i][0])}</i>` : '')).join(''); });
    });
  }
  const foodPic = (i) => ['<path d="M24 6l19 35H5z" fill="#fff"/><path d="M17 25h14v16H17z" fill="#26352d"/>', '<ellipse cx="24" cy="25" rx="15" ry="19" fill="#f2c48d"/><path d="M17 16q-3 5-2 9" stroke="#fff"/>', '<path d="M12 17l7-11h10l7 11v26H12z" fill="#eaf6ff"/><path d="M12 17h24M19 6v0" /><path d="M14 27h20v8H14z" fill="#5bb8e8"/>'][i];
  function drawAct(mode, p) {
    const B = (k, t, cls = '', sub = '') => `<button class="pb ${cls}" type="button" data-k="${k}">${t}${sub ? `<small>${sub}</small>` : ''}</button>`;
    let h = '', gc = '1fr';
    if (mode === 'br') h = `<button class="pb brake${brk ? ' on' : ''}" type="button" data-hold="1">${brk ? '버텨!!!' : '브레이크 꾹!!'}<small></small></button>`;
    else if (mode === 'stun') h = '<div class="note">어질어질… @_@</div>';
    else if (mode === 'bag') { const c = myCar(); if (c === ROOF) h = B('bag:9', '밖으로 던져!!', 'hot'); else { gc = '1.6fr 1fr 1fr'; h = B('bag:3', '지붕으로 던져!', 'hot') + [0, 1, 2].filter((x) => x !== c).map((x) => B('bag:' + x, CARS[x])).join(''); } }
    else if (mode === ENGINE) { gc = '1fr 1fr 1fr 1.5fr'; h = STAGES[w.st].wild ? '<div class="note" style="grid-column:span 3">속도 레버가 안 움직여!</div>' : [1, 2, 3].map((v) => B('lv:' + v, ['', '천천히', '보통', '빨리'][v], w.lever === v ? 'on' : '')).join(''); h += B('horn', '빵빵!', 'hot', '경적'); } else if (mode === COAL) { gc = '1.7fr 1fr'; h = B('coal', '석탄 넣기', 'hot', '마구 눌러!') + B('water', '물 붓기', 'cool', '너무 뜨거울 때'); } else if (mode === COACH) { gc = '1fr 1fr 1fr'; h = FOODS.map((f, i) => `<button class="pb${food === i ? ' on' : ''}" type="button" data-k="food:${i}"><svg viewBox="0 0 48 48" fill="none" stroke="#191c33" stroke-width="3" stroke-linejoin="round" style="width:30px;height:30px">${foodPic(i)}</svg><small>${f}</small></button>`).join(''); } else { gc = '1fr 1fr 1.2fr'; h = p.prone ? '' : B('sw:L', '← 왼쪽', w.sw === 'L' ? 'on' : '') + B('sw:R', '오른쪽 →', w.sw === 'R' ? 'on' : ''); if (p.prone) gc = '1fr'; h += B('prone:' + (p.prone ? 0 : 1), p.prone ? '일어나기' : '엎드리기', p.prone ? 'on' : 'cool'); }
    act.style.setProperty('--g', gc); act.innerHTML = h;
  }

  // ----- 누르기 -----
  act.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button'); if (!b || !w || (w.pz && !b.dataset.hold)) return; e.preventDefault();
    if (b.dataset.hold) { brk = true; doInput({ k: 'br', v: 1 }); ctx.sound('tap'); return; }
    const [k, v] = b.dataset.k.split(':'); ctx.sound(k === 'horn' ? 'roll' : 'tap');
    if (k === 'food') { food = +v; return; }
    if (k === 'coal' || k === 'water') puff = 1; if (k === 'horn') honk = 1;
    doInput({ k, v: k === 'sw' ? v : v === undefined ? 1 : +v });
  });
  const release = () => { if (brk) { brk = false; doInput({ k: 'br', v: 0 }); } };
  window.addEventListener('pointerup', release); window.addEventListener('pointercancel', release);
  const onKey = (e) => { if (e.key !== 'Escape' || e.repeat || !w || !S || S.phase !== 'play') return; e.preventDefault(); doInput({ k: 'ps', v: w.pz && !w.pz.go ? 0 : 1 }); };
  window.addEventListener('keydown', onKey);
  const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 360, (e.clientY - r.top) / r.height * H]; };
  function touch(e, rub) {
    if (!w || w.pz) return;
    const [x, y] = at(e), h = [...hits].reverse().find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h && (!rub || b.a.rub)); if (!h || me < 0) return;
    if (rub && Date.now() - lastRub < 110) return; lastRub = Date.now();
    const { rub: _, ...a } = h.a; doInput(a); if (a.k === 'rob') robHit = 1; if (!rub) ctx.sound('tap');
  }
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); touch(e, false); });
  cv.addEventListener('pointermove', (e) => { if (e.buttons) touch(e, true); });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || me < 0) return; const d = b.dataset;
    if (d.ps) { doInput({ k: 'ps', v: +d.ps }); return; }
    if (w && w.pz && S.phase === 'play') return;
    if (d.c !== undefined && w) { if (w.P[me].stun <= 0 && +d.c !== myCar()) { mvc = +d.c; mvUntil = Date.now() + 700; doInput({ k: 'mv', v: mvc }); ctx.sound('step'); } } else if (d.s) doInput({ k: 'sh', v: d.s }); else if (d.col) { doInput({ k: 'col', v: +d.col }); ctx.sound('tap'); } else if (d.l) doInput({ k: 'lamp', v: +d.l });
    else if (d.go) { const sv = load(), st = +d.go; ctx.send({ t: 'go', st, parts: sv.parts.slice(0, st), stars: sv.stars }, { quiet: true }); } else if (d.part) ctx.send({ t: 'part', run: S.run, x: d.part }, { quiet: true }); else if (d.a) ctx.send({ t: d.a, run: S.run }, { quiet: true });
  });

  // ----- 단계 지도, 결과, 부품 -----
  function overlay(s) {
    ov.hidden = s.phase === 'play'; if (s.phase === 'play') return;
    if (s.phase === 'menu') {
      const sv = load(), open = sv.stars.findIndex((x) => !x), top = open < 0 ? 11 : open;
      ov.innerHTML = `<h3>어디서부터 달릴까?</h3><p>아무나 한 명이 골라요. 깬 단계는 저장돼요.</p>` + AREAS.map((a, r) => `<div class="nt-ar">${a}</div><div class="nt-st">${STAGES.slice(r * 4, r * 4 + 4).map((x, j) => { const i = r * 4 + j, n = sv.stars[i]; return `<button class="pb${x.boss ? ' boss' : ''}${i === top ? ' now' : ''}" type="button" data-go="${i}"${i > top || me < 0 ? ' disabled' : ''}><b>${i + 1}</b>${i > top ? '?' : x.nm}<em>${'★'.repeat(n)}</em></button>`; }).join('')}</div>`).join('');
    } else if (s.phase === 'win') {
      const n = starOf(s.last.hp), all = s.st === 11;
      ov.innerHTML = `<h3>${all ? '종점 도착!! 해가 떴어!' : `${s.st + 1}단계 도착!`}</h3><div class="nt-star">${'★'.repeat(n)}<s>${'★'.repeat(3 - n)}</s></div><p>기차 체력 ${s.last.hp} 남음${n < 3 ? ' · 70 넘게 남기면 별 세 개!' : ''}</p>` + (all ? '<button class="pb nt-go" type="button" data-a="quit">다 같이 만세!</button>' : `<p style="color:#ffe27a;font-weight:700">부품을 하나 달고 다음 역으로! (아무나 골라요)</p><div class="nt-pt">${s.offer.map((k) => `<button class="pb" type="button" data-part="${k}"><span>${PIC(PART_ART[k])}</span><div><b>${PARTS[k][0]}</b><small>${PARTS[k][1]}</small></div></button>`).join('')}</div><button class="pb nt-go q" type="button" data-a="quit">오늘은 여기까지</button>`);
    } else if (s.phase === 'fail') ov.innerHTML = `<h3>${esc(s.last.why || '기차가 멈췄어')}…</h3><p>${s.st + 1}단계 ${STAGES[s.st].nm}<br>${/해가/.test(s.last.why) ? '불을 더 세게, 속도는 "빨리"로!' : STAGES[s.st].how}</p><button class="pb nt-go" type="button" data-a="again">다시 해 보자!</button><button class="pb nt-go q" type="button" data-a="quit">오늘은 여기까지</button>`;
    else ov.innerHTML = '<h3>수고했어!</h3>';
  }
  function draw(s) {
    const prev = S; S = s;
    if (s.phase === 'play' && (!w || w.run !== s.run)) {
      setWorld(newWorld(s.run, s.st, N, s.parts, s.seed)); ep = 0; host = me >= 0 && me === firstHuman; lastT = Date.now(); acc = 0; Q = []; qs = 0; ack = {}; lastFx = 0; shSeen = {}; keys = {}; brk = false; mvUntil = 0; food = 0; feed.innerHTML = '';
    }
    if (s.phase === 'win' && (!prev || prev.phase !== 'win') && prev) {
      const sv = load(); sv.stars[s.st] = Math.max(sv.stars[s.st], starOf(s.last.hp)); try { localStorage.setItem(SAVE, JSON.stringify(sv)); } catch { /* 저장이 막힌 브라우저 */ } ctx.sound('win');
    }
    if (prev && prev.phase === 'win' && s.phase === 'play') { const sv = load(); if (s.parts.length >= sv.parts.length) { sv.parts = s.parts; try { localStorage.setItem(SAVE, JSON.stringify(sv)); } catch { /* 저장이 막힌 브라우저 */ } } }
    if (s.phase === 'fail' && prev && prev.phase === 'play') ctx.sound('lose');
    overlay(s);
  }
  (function loop() { ctx.later(50, loop); if (S) net(Date.now()); })();
  raf = requestAnimationFrame(frame);
  const look = () => ({ w, host, ep, S, me });
  if (/[?&]test\b/.test(location.search)) window.__nt = { look, doInput };       // 시험용
  return { draw, peek: received, dispose() { dead = true; cancelAnimationFrame(raf); window.removeEventListener('pointerup', release); window.removeEventListener('pointercancel', release); window.removeEventListener('keydown', onKey); } };
}

// ---------- 판 전체 규칙 (순수 함수, 서버에 저장되는 수) ----------
function offerOf(s) {
  const left = PKEYS.filter((k) => !s.parts.includes(k)), w = { r: (s.seed ^ (s.run * 65537)) | 0 }, out = [];
  while (out.length < 3 && left.length) out.push(left.splice(Math.floor(rnd(w) * left.length), 1)[0]);
  return out;
}
function play(state, p, a) {
  if (!a || p < 0 || p >= state.n) return null;
  const s = structuredClone(state);
  if (a.t === 'go') {
    if (s.phase !== 'menu' || !Number.isInteger(a.st) || a.st < 0 || a.st > 11 || !Array.isArray(a.parts)) return null;
    s.parts = [...new Set(a.parts.filter((k) => PARTS[k]))].slice(0, a.st); s.st = a.st; s.run = 1; s.phase = 'play'; return s;
  }
  if (a.run !== s.run) return null;
  if (a.t === 'done') {
    if (s.phase !== 'play') return null;
    s.last = { hp: clamp(a.hp | 0, 0, 100), why: String(a.why || '').slice(0, 30) }; s.phase = a.ok ? 'win' : 'fail';
    if (a.ok) { s.top = Math.max(s.top, s.st + 1); s.offer = offerOf(s); } return s;
  }
  if (a.t === 'part') { if (s.phase !== 'win' || s.st >= 11 || !s.offer.includes(a.x)) return null; s.parts.push(a.x); s.st++; s.run++; s.phase = 'play'; return s; }
  if (a.t === 'again') { if (s.phase !== 'fail') return null; s.run++; s.phase = 'play'; return s; }
  if (a.t === 'quit') { if (s.phase !== 'fail' && s.phase !== 'win') return null; s.phase = 'end'; return s; }
  return null;
}
export default {
  id: 'night-train',
  name: '야간 기차',
  desc: '내 폰엔 내가 탄 칸만 보여요! 서로 소리쳐 알려 주며 해 뜨기 전에 역까지 달리는 12단계 협동 게임',
  author: '지닝',
  mode: '다 같이 협동',
  minutes: '단계당 2분',
  players: { min: 2, max: 4 },
  rules: [
    '다 같이 기차 하나를 몰아요. 내 화면에는 내가 있는 칸만 보이니까, 보이는 걸 친구에게 외쳐 줘요!',
    '기관실: 앞이 보여요. 갈림길 방향을 외치고, 속도를 바꾸고, 소가 있으면 경적을 울려요.',
    '석탄칸: 석탄을 넣어 불을 살려요. 불이 약하면 기차가 느려져요. 너무 뜨거우면 물!',
    '객실: 손님이 원하는 도시락을 아래에서 고르고 손님을 눌러요. 불이 나면 톡톡 꺼요.',
    '지붕: 갈림길 레버를 당기고 굴뚝의 새를 쫓아요. 터널에선 꼭 엎드려요!',
    '아래 기차 그림을 누르면 칸을 옮겨요. 해가 기차를 앞지르면 늦고 있다는 뜻이에요.',
    '급한 일이 생기면 오른쪽 위 멈춤 버튼(컴퓨터는 esc)! 아무나 멈추고, 아무나 다시 출발할 수 있어요.',
    '단계를 깰 때마다 부품을 하나 달아요. 기차 체력이 많이 남을수록 별을 많이 받아요.',
  ],
  score: { label: '가장 멀리 간 단계', order: 'high', format: (v) => v + '단계' },
  thumb() { return `<svg viewBox="0 0 64 64" width="64" height="64" stroke="#191c33" stroke-width="2.400" stroke-linejoin="round"><path d="M1 1h62v62H1z" fill="#26346e" stroke="none"/><circle cx="50" cy="14" r="7" fill="#fff3c4" stroke="none"/><path d="M10 9h2M24 15h2M36 7h2" stroke="#fff"/><path d="M4 50h56" stroke="#c8d3e6" stroke-width="3"/><path d="M8 26h20v18H8z" fill="#e8593a"/><path d="M28 31h26v13H28z" fill="#3f7a70"/><path d="M42 20h8v11h-8z" fill="#54495c"/><path d="M12 30h11v8H12z" fill="#ffe27a"/><circle cx="16" cy="47" r="5" fill="#fff"/><circle cx="33" cy="47" r="5" fill="#fff"/><circle cx="47" cy="47" r="5" fill="#fff"/><path d="M54 36l7-3v9l-7-2z" fill="#ffe27a"/></svg>`; },
  setup: (n, r) => ({ n, seed: Math.floor(r() * 2 ** 31), phase: 'menu', run: 0, st: 0, parts: [], top: 0, offer: [], last: { hp: 0, why: '' } }),
  play,
  current: () => -1,
  actors: (s) => (s.phase === 'end' ? [] : Array.from({ length: s.n }, (_, i) => i)),
  // 달리는 동안의 데구리는 방장 폰이 직접 움직여요. 이건 점검(check.mjs)용이라 진짜 판에서는 불리지 않아요
  bot(s, p, r) {
    if (s.phase === 'menu') return { t: 'go', st: 0, parts: [], stars: [] };
    if (s.phase === 'play') return { t: 'done', run: s.run, ok: r() < 0.8 ? 1 : 0, hp: 60, why: '' };
    if (s.phase === 'fail') return { t: 'again', run: s.run };
    return s.st >= 11 ? { t: 'quit', run: s.run } : { t: 'part', run: s.run, x: s.offer[0] };
  },
  botDelay: () => 2e9,
  botKey: (s) => s.phase + s.run,
  result(s) { if (s.phase !== 'end') return null; const all = Array.from({ length: s.n }, (_, i) => i); return { winners: s.top ? all : [], scores: all.map(() => s.top) }; },
  points: () => '',
  view,
};

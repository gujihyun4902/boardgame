// 데구리 가면무도회: 카드에 가면을 씌워 다른 숫자인 척 내고, 친구의 거짓말은 '가면 벗겨!'로 잡아내는 블러핑 카드 게임이에요.
// 친구랑 하는 게임이라 규칙은 화면과 상관없는 순수 함수로 써요(docs/게임-만들기.md 6번).
// 바닥 카드: { p 낸 사람, d 보이는 숫자, v 진짜 숫자, m 가면이면 1 }

const MAXV = 9;
const HAND = (n) => (n <= 4 ? 6 : 5);
const COPIES = (n) => (n <= 3 ? 4 : n === 4 ? 5 : 6);
const STICKERS = ['돼지코', '콧수염', '울보'];

// ---------- 규칙 (순수 함수) ----------
const top = (s) => (s.pile.length ? s.pile[s.pile.length - 1].d : 0);
// 상태 안에 씨앗을 들고 다니는 무작위 (버린 카드를 다시 섞을 때만 써요)
function rnd(s) {
  s.rs = (s.rs + 0x6D2B79F5) >>> 0;
  let t = s.rs;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function drawCards(s, p, k) {
  for (let j = 0; j < k; j++) {
    if (!s.deck.length && s.disc.length) {
      s.deck = s.disc;
      s.disc = [];
      for (let i = s.deck.length - 1; i > 0; i--) { const r = Math.floor(rnd(s) * (i + 1)); [s.deck[i], s.deck[r]] = [s.deck[r], s.deck[i]]; }
    }
    if (s.deck.length) s.hands[p].push(s.deck.pop());
  }
  s.hands[p].sort((a, b) => a - b);
}
function clearPile(s) {
  s.disc.push(...s.pile.map((c) => c.v));
  s.pile = [];
  s.passes = 0;
  s.lastP = -1;
}
// 낸 카드가 통과됐어요: 다 털었으면 끝, 9면 바닥을 치우고 낸 사람이 다시 시작
function stand(s) {
  const cp = s.cur;
  s.lastP = cp;
  s.passes = 0;
  s.phase = 'play';
  if (!s.hands[cp].length) { s.over = true; s.win = cp; s.phase = 'over'; return; }
  if (top(s) >= MAXV) { clearPile(s); s.turn = cp; s.ev.nine = 1; return; }
  s.turn = (cp + 1) % s.n;
}
const current = (s) => (s.over ? -1 : s.phase === 'doubt' ? s.cur : s.phase === 'sticker' ? s.stkBy : s.turn);

// ---------- 데구리 (컴퓨터) ----------
function botPlay(s, p, rng) {
  const hand = s.hands[p], t = top(s), canMask = s.masks[p] > 0;
  if (!t) {
    if (canMask && hand.length >= 3 && rng() < 0.18) return { t: 'p', i: 0, d: Math.min(MAXV, hand[0] + 2 + Math.floor(rng() * 3)) };
    return { t: 'p', i: 0, d: hand[0] };
  }
  const honest = hand.map((v, i) => (v > t ? i : -1)).filter((i) => i >= 0);
  if (honest.length) {
    if (canMask && hand.length > 1 && hand[0] <= t && rng() < 0.15) return { t: 'p', i: 0, d: t + 1 };
    return { t: 'p', i: honest[0], d: hand[honest[0]] };
  }
  if (canMask && t < MAXV && rng() < 0.75) return { t: 'p', i: 0, d: Math.min(MAXV, t + 1 + (rng() < 0.3 ? 1 : 0)) };
  return { t: 'pass' };
}
function botDoubt(s, p, rng) {
  const cp = s.cur, card = s.pile[s.pile.length - 1];
  if (s.masks[cp] <= 0) return { t: 'ok' };   // 가면이 다 찢어졌으면 진짜일 수밖에 없어요
  const d = card.d, prev = s.pile.length > 1 ? s.pile[s.pile.length - 2].d : 0;
  // 내가 아는 진짜 카드만 세요: 내 손 + 내가 낸 바닥 카드
  const known = s.hands[p].filter((v) => v === d).length + s.pile.filter((c) => c.p === p && c.v === d).length;
  if (known >= s.copies) return { t: 'b' };
  const pr = 0.04 + 0.14 * Math.max(0, d - prev - 1) + (s.hands[cp].length ? 0 : 0.3) + (d >= 8 ? 0.08 : 0) + 0.08 * known;
  return rng() < Math.min(0.9, pr) / Math.sqrt(s.n - 1) ? { t: 'b' } : { t: 'ok' };
}

export default {
  id: 'deguri-mask',
  name: '데구리 가면무도회',
  desc: '카드에 가면을 씌워서 더 큰 숫자인 척! 친구의 거짓말은 "가면 벗겨!"로 잡고, 진 사람 얼굴엔 놀림 스티커를 붙여요.',
  author: '지닝',
  minutes: '10분',
  players: { min: 2, max: 6 },
  rules: [
    '카드는 1~9예요. 2~4명은 6장, 5~6명은 5장씩 받아요. 내 카드는 나만 봐요.',
    '내 차례에는 카드 한 장을 앞면이 보이게 내요. 바닥 맨 위 숫자보다 커야 해요. 바닥이 비었으면 아무거나 내요.',
    '가면을 씌우면 다른 숫자인 척 낼 수 있어요. 진짜 숫자는 나만 알아요. 내기 싫거나 낼 게 없으면 패스해요.',
    '카드가 나오면 다른 사람들은 불씨가 다 타기 전에 "믿어줄게"나 "가면 벗겨!"를 골라요.',
    '가면이 맞으면 낸 사람이 그 카드를 돌려받고 벌칙 카드 2장을 가져가요. 가면 하나도 찢어져요. 잡은 사람이 바닥을 치우고 새로 시작해요.',
    '진짜였으면 의심한 사람이 벌칙 카드 2장을 가져가요.',
    '이긴 쪽은 진 쪽 얼굴에 놀림 스티커(돼지코·콧수염·울보)를 붙여요. 진 사람이 다음에 카드를 낼 때까지 붙어 있어요.',
    '모두 패스하면 바닥을 치우고, 마지막에 카드를 낸 사람이 다시 시작해요. 9가 통과돼도 바닥을 치우고 낸 사람이 다시 시작해요.',
    '가면은 3개예요. 다 찢어지면 더는 못 속여요. 손에 든 카드를 먼저 다 털면 이겨요!',
  ],
  score: { label: '이겼을 때 친구들 손에 남은 카드', order: 'high', format: (v) => (v >= 0 ? `친구들 ${v}장` : `${-v}장 남음`) },
  thumb() {
    return `<div style="width:66px;height:66px;background:#e6f7dc;display:grid;place-items:center"><div style="width:38px;height:52px;background:repeating-linear-gradient(-35deg,#efe6ff 0 5px,#fff 5px 10px);border:2.5px solid #2b2b3a;border-radius:7px;display:grid;place-items:center;transform:rotate(-8deg);position:relative">
      <b style="font:700 24px Gaegu,'Malgun Gothic',sans-serif;color:#2b2b3a">9</b>
      <i style="position:absolute;left:3px;right:3px;top:7px;height:9px;background:#9b6bff;border:2px solid #2b2b3a;border-radius:6px 6px 9px 9px"></i></div></div>`;
  },

  setup(n, rng) {
    const deck = [];
    for (let v = 1; v <= MAXV; v++) for (let c = 0; c < COPIES(n); c++) deck.push(v);
    for (let i = deck.length - 1; i > 0; i--) { const k = Math.floor(rng() * (i + 1)); [deck[i], deck[k]] = [deck[k], deck[i]]; }
    const hands = Array.from({ length: n }, () => deck.splice(0, HAND(n)).sort((a, b) => a - b));
    // phase: play 카드 내기 · doubt 믿을까 벗길까 · sticker 놀림 스티커 고르기 · over
    return {
      n, copies: COPIES(n), deck, disc: [], hands, masks: Array(n).fill(3), turn: Math.floor(rng() * n),
      pile: [], passes: 0, lastP: -1, phase: 'play', cur: -1, wait: [], stkBy: -1, stkTo: -1, stk: Array(n).fill(-1),
      ev: null, mv: 0, over: false, win: -1, rs: Math.floor(rng() * 2 ** 31),
    };
  },
  current,
  actors(s) {
    if (s.over) return [];
    if (s.phase === 'doubt') return [...s.wait.map((w, i) => (w ? -1 : i)).filter((i) => i >= 0), s.cur];
    return [current(s)];
  },

  // action: { t:'p', i, d } 내 i번째 카드를 d로 내기 · { t:'pass' } · { t:'ok' } 믿기 · { t:'b' } 가면 벗기기
  //         { t:'go' } (낸 사람) 시간이 다 됐으니 넘어가기 · { t:'st', k } 놀림 스티커
  play(s0, p, a) {
    if (!s0 || s0.over || !a || typeof a !== 'object' || !Number.isInteger(p) || p < 0 || p >= s0.n) return null;
    const s = structuredClone(s0);
    if (a.t === 'p') {
      if (s.phase !== 'play' || p !== s.turn || !Number.isInteger(a.i) || !Number.isInteger(a.d)) return null;
      const v = s.hands[p][a.i];
      if (v === undefined || a.d < 1 || a.d > MAXV || a.d <= top(s)) return null;
      const m = a.d !== v;
      if (m && s.masks[p] <= 0) return null;
      s.hands[p].splice(a.i, 1);
      s.pile.push({ p, d: a.d, v, m: m ? 1 : 0 });
      s.stk[p] = -1;
      s.mv++;
      s.phase = 'doubt';
      s.cur = p;
      s.wait = Array(s.n).fill(0);
      s.wait[p] = 1;
      s.ev = { k: 'play', p, d: a.d, mv: s.mv };
      return s;
    }
    if (a.t === 'pass') {
      if (s.phase !== 'play' || p !== s.turn || !s.pile.length) return null;
      s.stk[p] = -1;
      s.passes++;
      s.mv++;
      s.ev = { k: 'pass', p, mv: s.mv };
      if (s.passes >= s.n - 1) { const lead = s.lastP >= 0 ? s.lastP : (p + 1) % s.n; clearPile(s); s.turn = lead; s.ev.clear = 1; }
      else s.turn = (p + 1) % s.n;
      return s;
    }
    if (a.t === 'ok' || a.t === 'go') {
      if (s.phase !== 'doubt') return null;
      if (a.t === 'ok') {
        if (p === s.cur || s.wait[p]) return null;
        s.wait[p] = 1;
        if (s.wait.some((w) => !w)) return s;
      } else if (p !== s.cur) return null;
      s.mv++;
      s.ev = { k: 'ok', p: s.cur, d: top(s), mv: s.mv };
      stand(s);
      return s;
    }
    if (a.t === 'b') {
      if (s.phase !== 'doubt' || p === s.cur || s.wait[p]) return null;
      const card = s.pile[s.pile.length - 1], cp = s.cur;
      s.mv++;
      s.ev = { k: card.m ? 'caught' : 'wrong', p: cp, q: p, v: card.v, d: card.d, mv: s.mv, st: -1 };
      if (card.m) {
        s.pile.pop();
        s.hands[cp].push(card.v);
        s.masks[cp]--;
        drawCards(s, cp, 2);
        clearPile(s);
        s.turn = p;
        s.stkBy = p; s.stkTo = cp;
        s.phase = 'sticker';
      } else {
        drawCards(s, p, 2);
        stand(s);
        if (!s.over) { s.stkBy = cp; s.stkTo = p; s.phase = 'sticker'; }
      }
      return s;
    }
    if (a.t === 'st') {
      // 고르는 사람이 안 고르면 다른 폰이 대신 넘길 수 있게 누구나 받아요 (먼저 들어간 하나만)
      if (s.phase !== 'sticker' || !Number.isInteger(a.k) || a.k < 0 || a.k >= STICKERS.length) return null;
      s.stk[s.stkTo] = a.k;
      s.ev.st = a.k;
      s.phase = 'play';
      return s;
    }
    return null;
  },
  result(s) {
    if (!s.over) return null;
    const left = s.hands.map((h) => h.length), sum = left.reduce((a, b) => a + b, 0);
    return { winners: [s.win], scores: left.map((c, i) => (i === s.win ? sum : -c)) };
  },
  points(s, i) { return s.hands[i].length + '장'; },
  bot(s, p, rng) {
    if (s.over) return null;
    if (s.phase === 'play') return p === s.turn ? botPlay(s, p, rng) : null;
    if (s.phase === 'doubt') return p === s.cur ? { t: 'go' } : s.wait[p] ? null : botDoubt(s, p, rng);
    if (s.phase === 'sticker') return p === s.stkBy ? { t: 'st', k: Math.floor(rng() * STICKERS.length) } : null;
    return null;
  },
  botKey(s) { return s.mv + s.phase; },
  botDelay(s, p, rng) {
    if (s.phase === 'doubt') return p === s.cur ? 9500 : 900 + Math.floor(rng() * 2200);
    if (s.phase === 'sticker') return 1600 + Math.floor(rng() * 600);
    return (s.ev && (s.ev.k === 'caught' || s.ev.k === 'wrong') ? 2200 : 1200) + Math.floor(rng() * 900);
  },

  // ---------- 화면 ----------
  view(ctx) {
    const { me } = ctx, n = ctx.names.length;
    ctx.theme(THEME);
    const order = Array.from({ length: n }, (_, k) => (Math.max(me, 0) + (me < 0 ? k : k + 1)) % n).filter((i) => i !== me);
    ctx.board.innerHTML = `<style>${CSS}</style>
      <svg width="0" height="0" style="position:absolute"><filter id="mq-boil"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="1"><animate attributeName="seed" values="1;5;9" dur="0.36s" repeatCount="indefinite" calcMode="discrete"/></feTurbulence><feDisplacementMap in="SourceGraphic" scale="2.6"/></filter></svg>
      <div class="mq">
        <div class="mq-stage sk f${order.length}">
          <div class="mq-foes">${order.map((i) => `<div class="mq-foe" data-p="${i}"></div>`).join('')}</div>
          <div class="mq-pile"></div>
          <div class="mq-me"></div>
          <div class="mq-drama" hidden></div>
        </div>
        <div class="mq-panel"></div>
      </div>`;
    const root = ctx.board.querySelector('.mq'), $ = (q) => root.querySelector(q);
    const drama = $('.mq-drama');
    let S = null, selI = -1, selD = 0, busy = false, dramaMv = -1, dramaUntil = 0, doubtAt = 0, doubtMv = -1;
    const timers = new Set();
    const nm = (i) => (i === me ? '나' : ctx.names[i]);
    const subj = (i) => (i === me ? '내가' : ctx.names[i] + jo(ctx.names[i], '이', '가'));   // 누가
    const poss = (i) => (i === me ? '내' : ctx.names[i] + '의');   // 누구의

    root.addEventListener('click', (e) => {
      const el = e.target.closest('[data-a]');
      if (!el || !S || me < 0 || S.over) return;
      const a = el.dataset.a;
      if (a === 'drama') { hideDrama(true); return; }
      if (busy) return;
      if (a === 'card') {
        if (S.phase !== 'play' || S.turn !== me) return;
        const i = +el.dataset.i, v = S.hands[me][i], t = top(S);
        if (selI === i) { selI = -1; } else { selI = i; selD = v > t ? v : S.masks[me] > 0 && t < MAXV ? t + 1 : 0; }
        ctx.sound('tap');
        paint();
      } else if (a === 'num') { if (selI >= 0) { selD = +el.dataset.v; ctx.sound('tap'); paint(); } }
      else if (a === 'put' && selI >= 0 && selD) go({ t: 'p', i: selI, d: selD });
      else if (a === 'pass') go({ t: 'pass' });
      else if (a === 'ok') go({ t: 'ok' });
      else if (a === 'bust') go({ t: 'b' });
      else if (a === 'st') go({ t: 'st', k: +el.dataset.k });
    });
    async function go(action, quiet) {
      busy = true;
      paint();
      await ctx.send(action, quiet ? { quiet: true } : undefined);
      busy = false;
      paint();
    }
    // 같은 장면에 한 번만 걸리는 자동 타이머 (불씨가 다 타면 믿기, 시간이 다 되면 넘기기 등)
    function once(key, ms, fn) {
      if (timers.has(key)) return;
      timers.add(key);
      ctx.later(ms, fn);
    }

    // ----- 그림 -----
    function stageHtml() {
      const s = S;
      order.forEach((i) => {
        const el = root.querySelector(`.mq-foe[data-p="${i}"]`);
        const [face, say, cls] = mood(i);
        el.className = 'mq-foe' + (current(s) === i && !s.over ? ' on' : '');
        el.innerHTML = `<div class="ch ${cls}">${deguri(i, face, { stk: s.stk[i] })}</div>
          <b>${esc(ctx.names[i])}</b><small>${s.hands[i].length}장 <i>${'●'.repeat(s.masks[i])}${'○'.repeat(3 - s.masks[i])}</i></small>${say ? `<span class="mb">${esc(say)}</span>` : ''}`;
      });
      const t = top(s), shown = s.pile.slice(-3);
      const cards = shown.map((c, k) => {
        const idx = s.pile.length - shown.length + k, last = k === shown.length - 1;
        const rot = [-14, 8, -5, 12, -9, 4][idx % 6];
        return cardHtml(c.d, { mk: c.m && c.p === me, real: c.m && c.p === me ? c.v : 0, cls: last ? 'top' + (s.phase === 'doubt' ? ' wig' : '') : 'under', style: `left:${18 + k * 40}px;transform:rotate(${rot}deg)` });
      }).join('');
      const label = s.over ? '끝!' : !t ? (s.phase === 'play' ? `${nm(s.turn)}부터 아무거나!` : '') : s.phase === 'doubt' ? `${t}?! 진짜야…?` : `${t}보다 큰 거!`;
      $('.mq-pile').innerHTML = `<div class="cards" style="width:${Math.max(1, shown.length) * 40 + 80}px">${cards || '<div class="mq-empty">바닥이 비었어요</div>'}</div><div class="lb">${esc(label)}</div>`;
      if (me < 0) { $('.mq-me').innerHTML = ''; return; }
      const [face, think, cls] = myMood();
      $('.mq-me').innerHTML = `<div class="ch ${cls}">${deguri(me, face, { stk: s.stk[me], mask: think.mask })}</div>${think.t ? `<span class="mb think">${esc(think.t)}</span>` : ''}`;
    }
    function mood(i) {
      const s = S, e = s.ev;
      if (s.over) return i === s.win ? ['laugh', '다 털었다~!', 'dance'] : ['cry', '', ''];
      if (s.phase === 'doubt') {
        if (i === s.cur) return ['whistle', pick(['진짜라니깐~', '믿어 줘~', '후훗', '휘휘~'], s.mv), 'wig'];
        return s.wait[i] ? ['happy', '믿어줄게', ''] : ['squint', pick(['흐으음~?', '수상해…', '진짜야?', '음…'], s.mv + i), ''];
      }
      if (e && e.k === 'pass' && e.p === i && s.mv === e.mv) return ['happy', '패스~', ''];
      if (s.phase === 'play' && s.turn === i) return ['happy', '음…', 'bob'];
      if (s.stk[i] === 2) return ['cry', '', ''];
      return ['happy', '', ''];
    }
    function myMood() {
      const s = S;
      if (s.over) return s.win === me ? ['laugh', { t: '내가 다 털었다!' }, 'dance'] : ['cry', { t: '' }, ''];
      if (s.phase === 'play' && s.turn === me && selI >= 0 && selD && selD !== s.hands[me][selI]) return ['smug', { t: `히히 진짜는 ${s.hands[me][selI]}인데… ${selD}인 척 해야지~`, mask: 1 }, 'bob'];
      if (s.phase === 'doubt' && s.cur === me) {
        const c = s.pile[s.pile.length - 1];
        return c.m ? ['panic', { t: '두근두근… 들키지 마라…', mask: 1 }, 'shake'] : ['smug', { t: '진짜니까 당당하게~' }, 'bob'];
      }
      if (s.phase === 'doubt') return s.wait[me] ? ['happy', { t: '' }, ''] : ['squint', { t: '흐음… 가면 쓴 거 아냐?' }, ''];
      if (s.phase === 'play' && s.turn === me) return ['happy', { t: '' }, 'bob'];
      return [s.stk[me] === 2 ? 'cry' : 'happy', { t: '' }, ''];
    }

    function panelHtml() {
      const s = S, el = $('.mq-panel');
      if (me < 0) { el.innerHTML = `<div class="msg">${esc(message())}</div>`; return; }
      const hand = s.hands[me], t = top(s), myTurn = s.phase === 'play' && s.turn === me && !s.over;
      const handRow = `<div class="hand" style="--k:${Math.max(hand.length, 2)}">${hand.map((v, i) => cardHtml(v, { mk: myTurn && i === selI && selD && selD !== v, cls: (myTurn ? 'can' : '') + (i === selI && myTurn ? ' sel' : '') + (myTurn && v <= t && !(s.masks[me] > 0 && t < MAXV) ? ' dm' : ''), a: myTurn ? `data-a="card" data-i="${i}"` : '' })).join('') || '<div class="mq-empty">카드가 없어요</div>'}</div>`;
      let mid = '', btns = '';
      const dis = busy ? ' disabled' : '';
      if (myTurn) {
        if (selI >= 0) {
          const v = hand[selI], nums = [];
          for (let d = Math.max(1, t + 1); d <= MAXV; d++) {
            const fake = d !== v, no = fake && s.masks[me] <= 0;
            nums.push(`<button type="button" class="nb${d === selD ? ' on' : ''}${fake ? ' fake' : ' real'}" data-a="num" data-v="${d}"${no || busy ? ' disabled' : ''}>${d}</button>`);
          }
          mid = `<div class="pick"><span>보일 숫자</span>${nums.join('')}</div>`;
          const fake = selD && selD !== v;
          btns = `${s.pile.length ? `<button type="button" class="b" data-a="pass"${dis}>패스</button>` : ''}
            <button type="button" class="b main ${fake ? 'mkb' : 'go'}" data-a="put"${!selD || busy ? ' disabled' : ''}>${!selD ? '이 카드는 못 내요' : fake ? `가면 내기<small>${v} → ${selD}인 척</small>` : `그냥 내기<small>진짜 ${v}</small>`}</button>`;
        } else {
          mid = `<div class="hint">${t ? `${t}보다 큰 카드를 골라. 작은 카드도 가면을 씌우면 낼 수 있어!` : '아무 카드나 골라서 내!'}</div>`;
          btns = s.pile.length ? `<button type="button" class="b" data-a="pass"${dis}>패스</button><button type="button" class="b main go" disabled>카드를 골라 줘</button>` : '<button type="button" class="b main go" disabled>카드를 골라 줘</button>';
        }
      } else if (s.phase === 'doubt' && s.cur !== me && !s.wait[me]) {
        const left = Math.max(0, FUSE - (Date.now() - doubtAt));
        mid = `<div class="fuse"><i style="animation-duration:${FUSE}ms;animation-delay:-${FUSE - left}ms"></i><b style="animation-duration:${FUSE}ms;animation-delay:-${FUSE - left}ms">✸</b></div>`;
        btns = `<button type="button" class="b" data-a="ok"${dis}>믿어줄게<small>그냥 넘어가요</small></button><button type="button" class="b main bust" data-a="bust"${dis}>가면 벗겨!<small>거짓말이지?</small></button>`;
      } else if (s.phase === 'sticker' && s.stkBy === me) {
        mid = `<div class="hint"><b>${esc(ctx.names[s.stkTo])}</b> 얼굴에 붙일 놀림 스티커를 골라!</div>`;
        btns = STICKERS.map((x, k) => `<button type="button" class="b st" data-a="st" data-k="${k}"${dis}>${stickerIcon(k)}${x}</button>`).join('');
      } else {
        mid = `<div class="hint">${esc(sub())}</div>`;
      }
      el.innerHTML = `<div class="msg">${esc(message())}</div>${mid}${handRow}${btns ? `<div class="mq-btns">${btns}</div>` : ''}`;
    }
    function message() {
      const s = S, e = s.ev;
      if (s.over) return s.win === me ? '이겼다! 가면무도회의 주인공은 나야~' : `${ctx.names[s.win]} 승리! 카드를 다 털었어`;
      if (s.phase === 'doubt') {
        if (s.cur === me) return '다들 내 카드를 노려보는 중…';
        if (s.wait[me]) return '다른 친구들이 고민 중이야';
        return `${ctx.names[s.cur]}${jo(ctx.names[s.cur], '이', '가')} ${s.pile[s.pile.length - 1].d}${jo(String(s.pile[s.pile.length - 1].d), '을', '를')} 냈어! 진짜일까?`;
      }
      if (s.phase === 'sticker') return s.stkBy === me ? '이겼다! 놀려 줄 차례야' : `${ctx.names[s.stkBy]}${jo(ctx.names[s.stkBy], '이', '가')} 놀림 스티커를 고르는 중…`;
      if (s.turn === me) return top(s) ? `내 차례! ${top(s)}보다 큰 걸 내` : '내 차례! 내가 새로 시작해';
      return `${ctx.names[s.turn]} 차례야`;
    }
    function sub() {
      const e = S.ev;
      if (!e) return '카드는 앞면이 보이게 내요. 가면은 아무도 몰라요';
      if (e.k === 'pass') return e.clear ? '다들 패스! 바닥을 치우고 새로 시작해요' : `${nm(e.p)} 패스`;
      if (e.k === 'ok') return e.nine ? `${poss(e.p)} 9 통과! 아무도 못 넘으니 바닥을 치웠어요` : `${poss(e.p)} ${e.d} 통과!`;
      if (e.k === 'caught') return `${poss(e.p)} 가면이 찢어졌어요! (${e.d}인 척한 ${e.v})`;
      if (e.k === 'wrong') return `${poss(e.q)} 헛다리! ${poss(e.p)} ${e.d}${jo(String(e.d), '은', '는')} 진짜였어요`;
      return '';
    }

    // ----- 얄미운 장면 (들켰을 때 / 헛짚었을 때) -----
    function showDrama() {
      const s = S, e = s.ev, caught = e.k === 'caught';
      const winP = caught ? e.q : e.p, loseP = caught ? e.p : e.q;
      const taunt = caught ? pick(['딱 걸렸지롱~', '내 눈은 못 속이지~', '어딜 감히~', '거짓말 들켰대요~'], e.mv) : pick(['의심했어? 메롱~', '나 정직한 데구리야~', '헛다리 짚었네~', '쯧쯧 의심병~'], e.mv);
      const whine = caught ? pick(['아 그게…', '히잉 실수야', '어, 어떻게 알았지?!'], e.mv + 1) : pick(['마, 말도 안 돼', '분명 가면이었는데…', '으아악'], e.mv + 1);
      const crowd = caught ? ['ㅋㅋㅋㅋ', '거짓말쟁이래요~'] : ['헛다리~', 'ㅋㅋㅋ 쯧쯧'];
      const cardPart = caught
        ? `${cardHtml(e.v, { cls: 'flip', style: 'left:16px;top:14px' })}
           <div class="rip l" style="left:16px;top:14px">${cardHtml(e.d, { mk: 1, cls: 'half' })}</div>
           <div class="rip r" style="left:16px;top:14px">${cardHtml(e.d, { mk: 1, cls: 'half' })}</div>
           <div class="big" style="left:110px;top:16px">찌이익!<small>${e.d}${jo(String(e.d), '은', '는')} 무슨, <em>${e.v}</em>였잖아!</small></div>`
        : `${cardHtml(e.d, { style: 'left:16px;top:14px;transform:rotate(-6deg)' })}
           <div class="big" style="left:110px;top:16px">어라?<small>가면 없는 <em>진짜 ${e.d}</em>!</small></div>`;
      drama.innerHTML = `<div class="dz" data-a="drama">${cardPart}
        <div class="who w"><div class="ch ${caught ? 'dance' : 'wig'}">${deguri(winP, caught ? 'smug' : 'tongue', { point: caught })}</div><span class="mb pop">${esc(taunt)}</span><b>${esc(nm(winP))}</b></div>
        <div class="who l"><div class="ch shake">${deguri(loseP, caught ? 'cry' : 'stunned', { stk: -1 })}</div><span class="mb">${esc(whine)}</span><b>${esc(nm(loseP))}</b>
          <div class="pen thump" style="--r:-18deg;--fx:-80px">+1</div><div class="pen thump" style="--r:14deg;--fx:110px;animation-delay:.15s;left:44px">+1</div></div>
        <div class="stamp">${caught ? '거짓말쟁이' : '의심병'}</div>
        <div class="hah h1">${crowd[0]}</div><div class="hah h2">${crowd[1]}</div>
        <div class="ft"></div></div>`;
      drama.hidden = false;
      dramaMv = e.mv;
      dramaUntil = Date.now() + 3400;
      stickerFoot();
      ctx.sound('bad');
      if (me === winP) ctx.later(500, () => ctx.sound('good'));
    }
    function stickerFoot() {
      const s = S, e = s.ev, foot = drama.querySelector('.ft');
      if (!foot || !e) return;
      const winP = e.k === 'caught' ? e.q : e.p, loseP = e.k === 'caught' ? e.p : e.q;
      if (e.st >= 0) {
        foot.textContent = `${subj(winP)} ${loseP === me ? '내' : nm(loseP)} 얼굴에 ${STICKERS[e.st]} 뿅!`;
        const l = drama.querySelector('.who.l .ch');
        if (l && !l.dataset.st) { l.dataset.st = 1; l.innerHTML = deguri(loseP, e.k === 'caught' ? 'cry' : 'stunned', { stk: e.st }); }
        dramaUntil = Math.max(dramaUntil, Date.now() + 1800);
        ctx.later(1900, () => hideDrama());
      } else foot.textContent = winP === me ? '아래에서 놀림 스티커를 골라!' : `${subj(winP)} 놀림 스티커 고르는 중…`;
    }
    function hideDrama(force) {
      if (drama.hidden) return;
      if (!force && (Date.now() < dramaUntil - 50 || (S.phase === 'sticker' && S.ev && S.ev.mv === dramaMv))) {
        ctx.later(Math.max(200, dramaUntil - Date.now()), () => hideDrama());
        return;
      }
      if (force && S.phase === 'sticker' && S.stkBy === me && S.ev && S.ev.mv === dramaMv) return;   // 내가 고를 차례면 닫지 않아요
      drama.hidden = true;
      drama.innerHTML = '';
    }

    function paint() {
      if (!S) return;
      stageHtml();
      panelHtml();
    }

    return {
      draw(s) {
        const old = S;
        S = s;
        if (!old || old.mv !== s.mv) { selI = -1; selD = 0; }
        const e = s.ev;
        if (old && e && e.mv !== (old.ev && old.ev.mv)) {
          if (e.k === 'play') ctx.sound('flip');
          if (e.k === 'ok') ctx.sound('step');
        }
        if (e && (e.k === 'caught' || e.k === 'wrong') && e.mv !== dramaMv && old) showDrama();
        else if (e && e.mv === dramaMv) stickerFoot();
        else if (!drama.hidden) hideDrama(true);
        if (s.phase === 'doubt' && doubtMv !== s.mv) { doubtMv = s.mv; doubtAt = Date.now(); }
        paint();
        if (s.over || me < 0) return;
        const m = s.mv;
        // 불씨가 다 타면 저절로 믿어요. 낸 사람 폰은 조금 더 기다렸다가 넘겨요(나간 친구가 있어도 멈추지 않게)
        if (s.phase === 'doubt' && s.cur !== me && !s.wait[me]) once('ok' + m, FUSE + 300 - (Date.now() - doubtAt), () => { if (S.mv === m && S.phase === 'doubt' && !S.wait[me]) go({ t: 'ok' }, true); });
        if (s.phase === 'doubt' && s.cur === me) once('go' + m, FUSE + 3500, () => { if (S.mv === m && S.phase === 'doubt') go({ t: 'go' }, true); });
        if (s.phase === 'sticker') once('st' + m, s.stkBy === me ? 9000 : 16000, () => { if (S.mv === m && S.phase === 'sticker') go({ t: 'st', k: Math.floor(Math.random() * STICKERS.length) }, true); });
      },
    };
  },
};

// ---------- 화면에서 쓰는 작은 도구 ----------
const FUSE = 6000;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = (list, k) => list[((k % list.length) + list.length) % list.length];
// 받침이 있으면 a, 없으면 b (숫자는 읽는 소리로)
function jo(word, a, b) {
  const w = String(word), last = w[w.length - 1] || '';
  if (/[0-9]/.test(last)) return '013678'.includes(last) ? a : b;
  const c = last.charCodeAt(0);
  if (c < 0xac00 || c > 0xd7a3) return b;
  return (c - 0xac00) % 28 ? a : b;
}

const INK = '#2b2b3a';
const COL = ['#ff8a65', '#6f8cff', '#5fcf8e', '#ffb84d', '#b892ff', '#ff7aa2'];   // 엔진 사람 칸 색과 같은 순서
const CARDCOL = ['#ff8a65', '#6f8cff', '#5fcf8e', '#ffb84d', '#b892ff', '#ff7aa2', '#4fc3d9', '#f2c94c', '#9bd36a'];
const ST = `stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
const FACE = {
  happy: `<circle cx="23" cy="27" r="2.6" fill="${INK}"/><circle cx="37" cy="27" r="2.6" fill="${INK}"/><path d="M24 35 q6 6 12 0" fill="none" ${ST}/>`,
  smug: `<path d="M18 25 l9 1" ${ST}/><path d="M33 26 l9 -1" ${ST}/><path d="M19 28 q4 3 8 0" fill="${INK}" ${ST}/><path d="M33 28 q4 3 8 0" fill="${INK}" ${ST}/><path d="M23 37 q9 4 15 -4" fill="none" ${ST}/><path d="M17 20 l8 2 M43 20 l-8 2" ${ST}/>`,
  whistle: `<circle cx="26" cy="26" r="2.6" fill="${INK}"/><circle cx="40" cy="26" r="2.6" fill="${INK}"/><circle cx="33" cy="37" r="3" fill="none" ${ST}/><path d="M44 42 q6 2 6 -3" fill="none" stroke="#4aa3ff" stroke-width="3" stroke-linecap="round"/>`,
  squint: `<path d="M18 27 h9 M33 27 h9" ${ST}/><path d="M33 19 l9 -3" ${ST}/><path d="M24 37 h12" ${ST}/>`,
  panic: `<circle cx="23" cy="27" r="5" fill="#fff" ${ST}/><circle cx="37" cy="27" r="5" fill="#fff" ${ST}/><circle cx="23" cy="27" r="1.4" fill="${INK}"/><circle cx="37" cy="27" r="1.4" fill="${INK}"/><path d="M20 39 q3 -3 5 0 q3 3 5 0 q3 -3 5 0 q3 3 5 0" fill="none" ${ST}/><path d="M48 14 q4 6 0 8 q-4 -2 0 -8z" fill="#7cc4ff" ${ST}/>`,
  cry: `<path d="M18 25 l8 4 M42 25 l-8 4" ${ST}/><path d="M22 41 q8 -8 16 0" fill="none" ${ST}/><path d="M20 31 v10 M40 31 v10" stroke="#4aa3ff" stroke-width="4" stroke-linecap="round"/>`,
  laugh: `<path d="M18 28 q4 -6 8 0 M34 28 q4 -6 8 0" fill="none" ${ST}/><path d="M22 34 h16 q0 10 -8 10 q-8 0 -8 -10z" fill="#c2405a" ${ST}/>`,
  tongue: `<path d="M18 24 l7 3 l-7 3" fill="none" ${ST}/><circle cx="38" cy="27" r="2.6" fill="${INK}"/><path d="M23 35 q7 4 14 0" fill="none" ${ST}/><path d="M27 36 q0 10 5 10 q5 0 5 -10" fill="#ff7aa2" ${ST}/><path d="M32 38 v5" stroke="#c2405a" stroke-width="2" stroke-linecap="round"/>`,
  stunned: `<circle cx="23" cy="26" r="4" fill="#fff" ${ST}/><circle cx="37" cy="26" r="4" fill="#fff" ${ST}/><circle cx="23" cy="26" r="1" fill="${INK}"/><circle cx="37" cy="26" r="1" fill="${INK}"/><ellipse cx="30" cy="39" rx="4" ry="5" fill="${INK}"/><path d="M16 16 l4 4 M44 16 l-4 4" ${ST}/>`,
};
const MASK = `<path d="M13 22 q17 -6 34 0 q1 9 -6 10 q-6 0 -11 -4 q-5 4 -11 4 q-7 -1 -6 -10z" fill="#9b6bff" ${ST}/><circle cx="23" cy="26" r="2" fill="${INK}"/><circle cx="37" cy="26" r="2" fill="${INK}"/><path d="M47 22 q6 -2 9 3" fill="none" ${ST}/>`;
const STK = [
  `<ellipse cx="30" cy="34" rx="7" ry="5" fill="#ffa6c1" ${ST}/><circle cx="27.5" cy="34" r="1.3" fill="${INK}"/><circle cx="32.5" cy="34" r="1.3" fill="${INK}"/>`,
  `<path d="M30 33 q-6 -3 -10 1 q-3 3 -7 0 q3 6 9 4 q5 -1 8 -3 q3 2 8 3 q6 2 9 -4 q-4 3 -7 0 q-4 -4 -10 -1z" fill="${INK}" ${ST}/>`,
  `<path d="M20 31 v14 M40 31 v14" stroke="#4aa3ff" stroke-width="5" stroke-linecap="round"/><path d="M14 18 q4 -4 8 0" fill="none" ${ST}/>`,
];
function deguri(c, face, o = {}) {
  const col = o.col || COL[c % COL.length];
  return `<svg viewBox="0 0 60 64" aria-hidden="true">
    <path d="M18 54 q-2 7 4 7 M42 54 q2 7 -4 7" fill="none" ${ST}/>
    <path d="M9 31 C8 13 19 6 31 6 C44 5 52 15 51 31 C51 46 43 54 30 54 C17 55 9 46 9 31Z" fill="${col}" ${ST}/>
    <path d="M14 22 q3 -8 10 -11" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>
    ${o.point ? `<path d="M50 34 q8 -2 12 -8" fill="none" ${ST}/><circle cx="62" cy="25" r="2.5" fill="${col}" ${ST}/>` : `<path d="M9 36 q-6 2 -6 8 M51 36 q6 2 6 8" fill="none" ${ST}/>`}
    ${FACE[face] || FACE.happy}${o.mask ? MASK : ''}${o.stk >= 0 ? STK[o.stk] : ''}</svg>`;
}
const stickerIcon = (k) => `<svg viewBox="8 14 44 36" aria-hidden="true">${STK[k]}</svg>`;
// 카드 한 장: 큰 숫자 + 숫자마다 다른 색 데구리. mk면 가면 줄무늬, real이면 '진짜 n' 꼬리표(내 카드에만)
function cardHtml(v, o = {}) {
  return `<div class="cd ${o.mk ? 'mk ' : ''}${o.cls || ''}"${o.style ? ` style="${o.style}"` : ''}${o.a ? ' ' + o.a : ''}><b>${v}</b>${deguri(0, 'happy', { mask: o.mk, col: CARDCOL[(v - 1) % CARDCOL.length] })}${o.real ? `<i class="real">진짜 ${o.real}</i>` : ''}</div>`;
}

const THEME = {
  '--bg': '#f4efe2', '--check': '#ece5d3', '--card': '#fffdf6', '--ink': '#2b2b3a', '--soft': '#7d7b8c', '--shade': '#d8cfb8',
  '--chip': '#fff3c4', '--line': '#e4dcc8', '--accent': '#ff4d6d', '--on': '#fff3a8', '--felt': '#e6f7dc', '--cell': '#fffdf6', '--cell2': '#f4efe2', '--hint': '#ff4d6d',
};

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Gaegu:wght@400;700&display=swap');
.mq{--mf:Gaegu,"Malgun Gothic","Apple SD Gothic Neo",sans-serif;--mask:#9b6bff;--red:#ff4d6d;flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;font-family:var(--mf);color:${INK};-webkit-user-select:none;user-select:none}
.mq button{font-family:inherit;color:inherit;margin:0;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.mq button:disabled{cursor:default}
.mq .sk{border:3px solid ${INK};border-radius:255px 15px 225px 15px/15px 225px 15px 255px}
.mq-stage{flex:1 1 0;min-height:0;position:relative;overflow:hidden;background:#e6f7dc;display:flex;flex-direction:column;filter:url(#mq-boil)}
.mq-foes{flex:none;display:flex;justify-content:space-around;padding:6px 4px 0}
.mq-foe{position:relative;width:70px;text-align:center;line-height:1.05;padding:2px 0 4px;border-radius:14px 18px 12px 16px}
.mq-foe.on{background:#fff3a8;box-shadow:0 0 0 2.5px ${INK}}
.mq-foe .ch{width:52px;height:54px;margin:0 auto}
.mq-foe b{display:block;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mq-foe small{display:block;font-size:13px;color:#6b6a7a;white-space:nowrap}
.mq-foe small i{font-style:normal;color:#9b6bff;font-size:10px;letter-spacing:-1px}
.mq-stage.f4 .mq-foe,.mq-stage.f5 .mq-foe{width:62px}
.mq-stage.f5 .mq-foe .ch{width:44px;height:46px}
.mq .ch svg{width:100%;height:100%;overflow:visible;display:block}
.mq .mb{position:absolute;z-index:3;background:#fff;border:2.5px solid ${INK};border-radius:16px 20px 14px 18px/18px 14px 20px 16px;padding:1px 8px;font-weight:700;font-size:16px;white-space:nowrap;line-height:1.2}
.mq-foe .mb{left:50%;top:100%;transform:translateX(-50%) rotate(-3deg);margin-top:2px}
.mq-pile{flex:1 1 0;min-height:0;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding-top:18px}
.mq-pile .cards{position:relative;height:118px}
.mq-pile .lb{font-weight:700;font-size:24px;transform:rotate(-3deg);line-height:1}
.mq .mq-empty{color:#8b8a99;font-size:17px;padding-top:40px;text-align:center;white-space:nowrap}
.mq-me{flex:none;height:88px;position:relative;padding:0 0 6px 12px}
.mq-me .ch{width:78px;height:80px}
.mq-me .mb{left:96px;top:10px;max-width:calc(100% - 104px);white-space:normal}
.mq .mb.think{border-style:dashed;color:#5e4e96;font-size:17px}
.mq .cd{position:absolute;width:74px;height:104px;background:#fff;border:3px solid ${INK};border-radius:10px 14px 9px 13px/13px 9px 14px 10px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:4px 2px 6px}
.mq .cd b{font:700 40px/1 var(--mf)}
.mq .cd svg{width:42px;height:44px}
.mq .cd.mk{background:repeating-linear-gradient(-35deg,#efe6ff 0 7px,#fff 7px 14px)}
.mq .cd.under{filter:brightness(.97)}
.mq .cd .real{position:absolute;top:-14px;right:-12px;background:var(--mask);color:#fff;font:700 14px/1.2 var(--mf);font-style:normal;padding:1px 7px;border:2.5px solid ${INK};border-radius:12px;transform:rotate(10deg);white-space:nowrap}
.mq-panel{flex:none;display:flex;flex-direction:column;gap:6px}
.mq-panel .msg{font-weight:700;font-size:20px;line-height:1.15;padding:0 4px}
.mq-panel .hint{font-size:16px;line-height:1.2;color:#5d5c6c;min-height:40px;padding:0 4px;display:flex;align-items:center}
.mq-panel .hint b{color:var(--red);margin-right:3px}
.mq .pick{display:flex;align-items:center;gap:4px;min-height:40px;font-weight:700;font-size:15px;flex-wrap:nowrap}
.mq .pick span{flex:none;margin-right:2px}
.mq .nb{flex:1;max-width:38px;height:38px;border:2.5px solid ${INK};border-radius:50% 46% 52% 44%/48% 54% 44% 52%;background:#fff;font:700 21px/1 var(--mf);padding:0}
.mq .nb.real{background:#fff3a8}
.mq .nb.on{background:var(--mask);color:#fff;transform:rotate(-8deg) scale(1.12)}
.mq .nb.real.on{background:#ffd84d;color:${INK}}
.mq .nb:disabled{opacity:.3}
.mq .hand{position:relative;display:flex;justify-content:center;padding:8px 6px 2px;height:96px;container-type:inline-size}
.mq .hand .cd{position:relative;flex:none;width:58px;height:82px;margin-left:min(-4px,calc((100cqw - var(--k) * 58px) / (var(--k) - 1)));transition:transform .12s;align-items:flex-start;padding-left:5px}
.mq .hand .cd:first-child{margin-left:0}
.mq .hand .cd svg{align-self:center}
.mq .hand .cd b{font-size:30px}
.mq .hand .cd svg{width:32px;height:34px}
.mq .hand .cd:nth-child(odd){transform:rotate(-4deg)}
.mq .hand .cd:nth-child(even){transform:rotate(3deg)}
.mq .hand .cd.can{cursor:pointer}
.mq .hand .cd.sel{transform:translateY(-10px) rotate(-2deg);z-index:2;box-shadow:0 0 0 3px #ffd84d}
.mq .hand .cd.dm{opacity:.45}
.mq .mq-btns{display:flex;gap:8px}
.mq .b{flex:1;min-height:58px;font:700 22px/1.05 var(--mf);background:#fff;border:3px solid ${INK};border-radius:255px 18px 225px 18px/18px 225px 18px 255px;box-shadow:3px 4px 0 ${INK};padding:2px 6px}
.mq .b small{display:block;font-size:14px;font-weight:400}
.mq .b.main{flex:2}
.mq .b.go{background:#ffd84d}
.mq .b.mkb{background:var(--mask);color:#fff}
.mq .b.bust{background:var(--red);color:#fff;font-size:26px}
.mq .b.st{display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:18px;gap:0}
.mq .b.st svg{width:40px;height:30px}
.mq .b:disabled{opacity:.5;box-shadow:1px 2px 0 ${INK}}
.mq .b:not(:disabled):active{transform:translate(2px,3px);box-shadow:1px 1px 0 ${INK}}
.mq .fuse{position:relative;height:40px;display:flex;align-items:center}
.mq .fuse::before{content:"";position:absolute;left:6px;right:6px;top:50%;border-top:4px dotted ${INK}}
.mq .fuse i{position:absolute;right:6px;top:calc(50% - 6px);height:12px;background:#e6f7dc;animation:mq-burn linear forwards;width:0}
.mq .fuse b{position:absolute;top:calc(50% - 16px);font-size:26px;color:#ff8a3d;-webkit-text-stroke:1.5px ${INK};animation:mq-spark linear forwards;left:calc(100% - 26px)}
@keyframes mq-burn{from{width:0}to{width:calc(100% - 12px)}}
@keyframes mq-spark{from{left:calc(100% - 26px)}to{left:0}}
.mq-drama{position:absolute;inset:0;z-index:5;background:#e6f7dc}
.mq .dz{position:absolute;inset:0;cursor:pointer}
.mq .dz .big{position:absolute;font-weight:700;font-size:30px;line-height:1.05;transform:rotate(-4deg)}
.mq .dz .big small{display:block;font-size:21px}
.mq .dz .big em{font-style:normal;color:var(--red)}
.mq .dz .rip{position:absolute;width:74px;height:104px;overflow:hidden;animation:mq-rip 1.6s ease-out forwards}
.mq .dz .rip .cd{left:0;top:0}
.mq .dz .rip.l{clip-path:polygon(0 0,52% 0,40% 30%,55% 55%,42% 100%,0 100%);--dx:-50px;--dy:-70px;--dr:-80deg}
.mq .dz .rip.r{clip-path:polygon(52% 0,100% 0,100% 100%,42% 100%,55% 55%,40% 30%);--dx:70px;--dy:-50px;--dr:90deg}
.mq .dz .flip{animation:mq-flip 1.6s ease-out both}
.mq .dz .who{position:absolute;text-align:center;font-size:17px}
.mq .dz .who b{display:block}
.mq .dz .who .ch{width:104px;height:106px}
.mq .dz .who.w{left:10px;top:46%}
.mq .dz .who.l{right:14px;top:52%}
.mq .dz .who .mb{left:50%;top:-34px;transform:translateX(-50%) rotate(-3deg);font-size:18px}
.mq .dz .who.w .mb{font-size:20px}
.mq .dz .pen{position:absolute;left:20px;top:-10px;width:46px;height:64px;background:var(--red);color:#fff;border:3px solid ${INK};border-radius:8px;display:grid;place-items:center;font:700 20px var(--mf)}
.mq .dz .stamp{position:absolute;right:14px;bottom:44px;font-weight:700;color:var(--red);border:4px solid var(--red);border-radius:8px;padding:0 10px;font-size:26px;background:#fff8;--r:-10deg;animation:mq-stamp 1.2s ease-out .5s both}
.mq .dz .hah{position:absolute;font-weight:700;color:#8a8aa0;font-size:21px;animation:mq-pop 2.4s ease-out both}
.mq .dz .h1{left:38%;top:40%;--r:-12deg;animation-delay:.4s}
.mq .dz .h2{left:8px;bottom:44px;--r:6deg;animation-delay:.8s}
.mq .dz .ft{position:absolute;left:8px;right:8px;bottom:8px;text-align:center;font-weight:700;font-size:18px}
.mq .dance{animation:mq-dance .7s ease-in-out infinite;transform-origin:50% 90%}
.mq .wig{animation:mq-wig .5s ease-in-out infinite;transform-origin:50% 90%}
.mq .bob{animation:mq-bob 1.1s ease-in-out infinite}
.mq .shake{animation:mq-shake .25s linear infinite}
.mq .cd.top.wig{transform-origin:50% 100%}
.mq .thump{animation:mq-thump 1.4s cubic-bezier(.3,1.4,.6,1) both}
.mq .pop{animation:mq-pop 2.4s ease-out both;--r:-3deg}
@keyframes mq-bob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-6px) rotate(4deg)}}
@keyframes mq-dance{0%,100%{transform:rotate(-14deg) translateY(0)}25%{transform:rotate(0) translateY(-14px)}50%{transform:rotate(14deg) translateY(0)}75%{transform:rotate(0) translateY(-14px)}}
@keyframes mq-shake{0%,100%{transform:translateX(0) rotate(0)}20%{transform:translateX(-4px) rotate(-3deg)}60%{transform:translateX(4px) rotate(3deg)}}
@keyframes mq-wig{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}
@keyframes mq-pop{0%{transform:translateX(var(--tx,0)) scale(0) rotate(var(--r,0deg))}15%{transform:translateX(var(--tx,0)) scale(1.3) rotate(var(--r,0deg))}25%,100%{transform:translateX(var(--tx,0)) scale(1) rotate(var(--r,0deg))}}
.mq .dz .who .mb.pop{--tx:-50%}
@keyframes mq-thump{0%{transform:translate(var(--fx),-260px) rotate(-260deg);opacity:0}15%{opacity:1}60%,100%{transform:translate(0,0) rotate(var(--r));opacity:1}}
@keyframes mq-stamp{0%{transform:scale(4) rotate(var(--r));opacity:0}40%{transform:scale(.9) rotate(var(--r));opacity:1}60%,100%{transform:scale(1) rotate(var(--r));opacity:1}}
@keyframes mq-rip{0%,15%{transform:translate(0,0) rotate(0);opacity:1}100%{transform:translate(var(--dx),var(--dy)) rotate(var(--dr));opacity:0}}
@keyframes mq-flip{0%,15%{transform:rotateY(90deg)}35%,100%{transform:rotateY(0)}}
@media (max-height:760px){.mq-me{height:72px}.mq-me .ch{width:64px;height:66px}.mq .hand{height:84px}.mq .hand .cd{width:50px;height:72px}.mq .b{min-height:50px}.mq-pile .cards{height:108px}}
@media (prefers-reduced-motion:reduce){.mq *{animation:none!important}.mq-stage{filter:none}}
`;

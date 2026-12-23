// 친구랑 하는 게임(여럿이 하는 게임): 방 고르기 창, 방 화면, 한 판 진행을 맡아요.
// 게임 파일은 규칙을 순수 함수로만 적어요(setup/current/play/result/bot). 모든 폰이 같은 수 목록을
// 같은 순서로 적용해서 같은 판을 만들어요. 연습(데구리들이랑)은 서버 없이 이 기기 안에서만 돌아요.
// (공용 파일이에요. 저장소 주인이 요청할 때만 고쳐요.)
import * as kit from './kit.js';
import * as sound from './sound.js';
import * as net from './online.js';
import { rng } from './rng.js';
import * as chat from './chat.js';

let ui = null;          // main.js가 넘겨주는 화면 도구
let match = null;       // 지금 하는 판
let lobby = null;       // 지금 있는 방(시작 전)
let keepChat = false;   // 같은 멤버로 다시 하기: 다음 대기실에서 대화를 이어 가요
const $ = (id) => document.getElementById(id);
const FACES = ['#ff7a59', '#5b7cff', '#4fcfa6', '#f6a821', '#b892ff', '#ff6f91'];
const ROOM_KEY = 'bg_room';

export function initMulti(tools) { ui = tools; }
export const isMulti = (g) => !!(g && g.players && typeof g.setup === 'function');

// ---------- 방 고르기 창 ----------
export async function openMulti(g) {
  if (!ui.getNick()) await ui.askNick(true);
  const saved = savedRoom(g);
  ui.openDialog(`<h2>${ui.esc(g.name)}</h2><p class="small">어떻게 할까?</p>
    <div class="modes">
      ${saved ? `<button class="pb mode" data-m="back"><span class="mi">↩</span><span><b>하던 방 ${saved}로 돌아가기</b><small>나갔던 판에 다시 들어가요</small></span></button>` : ''}
      <button class="pb mode" data-m="make"><span class="mi">${kit.mascot(3)}</span><span><b>방 만들기</b><small>방 번호를 친구들에게 알려 줘요</small></span></button>
      <button class="pb mode" data-m="join"><span class="mi" style="font:700 22px var(--font)">#</span><span><b>방 번호로 들어가기</b><small>친구가 알려 준 4자리 번호</small></span></button>
      <button class="pb mode" data-m="solo"><span class="mi">${kit.mascot(3, 'wow')}</span><span><b>데구리들이랑 연습</b><small>혼자 컴퓨터와 해요 (순위표 안 올라가요)</small></span></button>
    </div>
    <div class="btns"><button class="pb btn" data-x>닫기</button></div>`);
  const dlg = $('dlg');
  dlg.querySelector('[data-x]').onclick = ui.closeDialog;
  dlg.querySelectorAll('[data-m]').forEach((b) => {
    b.onclick = () => ({ back: () => enterRoom(g, saved), make: () => makeRoom(g), join: () => askCode(g), solo: () => askSolo(g) })[b.dataset.m]();
  });
}

function savedRoom(g) {
  try { const r = JSON.parse(localStorage.getItem(ROOM_KEY) || 'null'); return r && r.game === g.id ? r.code : null; } catch { return null; }
}
const saveRoom = (g, code) => localStorage.setItem(ROOM_KEY, JSON.stringify({ game: g.id, code }));
const forgetRoom = () => localStorage.removeItem(ROOM_KEY);

function askCode(g) {
  ui.openDialog(`<h2>방 번호</h2><p class="small">친구가 알려 준 4자리 숫자</p>
    <input id="codeIn" class="codein" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="0000">
    <div class="btns"><button class="pb btn" data-x>그만두기</button><button class="pb btn main" data-ok>들어가기</button></div>`);
  const inp = $('codeIn');
  setTimeout(() => inp.focus(), 50);
  const go = () => { const c = inp.value.replace(/\D/g, ''); if (c.length === 4) enterRoom(g, c); else inp.focus(); };
  inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 4); if (inp.value.length === 4) go(); };
  inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  $('dlg').querySelector('[data-ok]').onclick = go;
  $('dlg').querySelector('[data-x]').onclick = ui.closeDialog;
}

function askSolo(g) {
  const ns = [];
  for (let n = Math.max(2, g.players.min); n <= g.players.max; n++) ns.push(n);
  ui.openDialog(`<h2>몇 명이서 할까?</h2><p class="small">나 + 데구리들</p>
    <div class="btns" style="flex-wrap:wrap">${ns.map((n) => `<button class="pb btn${n === 3 ? ' main' : ''}" data-n="${n}">${n}명</button>`).join('')}</div>
    <div class="btns"><button class="pb btn" data-x>그만두기</button></div>`);
  $('dlg').querySelector('[data-x]').onclick = ui.closeDialog;
  $('dlg').querySelectorAll('[data-n]').forEach((b) => {
    b.onclick = () => {
      ui.closeDialog();
      const n = +b.dataset.n;
      const names = [ui.getNick(), ...Array.from({ length: n - 1 }, (_, i) => '데구리' + (n > 2 ? ' ' + (i + 1) : ''))];
      startMatch(g, { names, bots: names.map((_, i) => i > 0), me: 0, seed: Math.floor(Math.random() * 2 ** 31), net: null });
    };
  });
}

// ---------- 방 (시작 전) ----------
async function makeRoom(g) {
  ui.closeDialog(); ui.toast('방을 만드는 중…');
  try { const code = await net.createRoom(g.id, ui.getNick()); enterRoom(g, code); }
  catch (e) { ui.toast(e.message); }
}

async function enterRoom(g, code) {
  ui.closeDialog();
  try {
    const room = await net.joinRoom(code, ui.getNick(), g.players.max);
    if (room.game !== g.id) { ui.toast('다른 게임의 방이에요'); return; }
    saveRoom(g, code);
    if (room.status === 'wait') return showLobby(g, room);
    if (room.status === 'play') return playRoom(g, room);
    forgetRoom(); ui.toast('이미 끝난 방이에요');
  } catch (e) {
    if (savedRoom(g) === code) forgetRoom();
    ui.toast(e.message);
  }
}

async function showLobby(g, room) {
  closeLobby();
  ui.showScreen('room');
  const me = net.clientId(), host = room.host === me;
  const L = lobby = { g, room, seats: [], stop: null };
  $('roomTitle').textContent = g.name + ' · 방';
  $('roomMascot').innerHTML = kit.mascot(7);
  $('roomStart').disabled = false;
  $('roomCode').textContent = room.code;
  $('roomRules').innerHTML = (g.rules || []).slice(0, 4).map((r) => `<li>${ui.esc(r)}</li>`).join('');
  $('roomBack').onclick = async () => { closeLobby(); forgetRoom(); chat.chatLeave(); await net.leaveRoom(room.code).catch(() => {}); ui.showHome(); };
  $('roomCopy').onclick = async () => {
    const text = `보드게임 방 '${g.name}' 같이 하자! 방 번호 ${room.code}\n${location.origin + location.pathname}`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); ui.toast('복사했어요'); } } catch {}
  };
  $('botMinus').onclick = () => setBots(-1);
  $('botPlus').onclick = () => setBots(1);
  $('roomStart').onclick = async () => {
    // 누르는 순간 자리를 다시 읽어요 (들어온 친구 알림을 놓쳤어도 시작할 수 있게)
    try { L.seats = await net.getSeats(room.code); draw(); } catch {}
    const n = L.seats.length + L.room.bots;
    if (n < g.players.min) return ui.toast(`${g.players.min}명이 모여야 시작할 수 있어요`);
    $('roomStart').disabled = true;
    try { await net.updateRoom(room.code, { status: 'play' }); } catch (e) { ui.toast(e.message); $('roomStart').disabled = false; return; }
    checkStart();   // 실시간 알림이 늦거나 빠져도 방장은 바로 시작해요
  };
  // 방이 시작됐는지, 누가 들어왔는지 직접 물어봐요. 실시간 알림을 놓친 폰도 몇 초 안에 맞춰져요
  async function checkStart() {
    if (lobby !== L) return;
    const r = await net.getRoom(room.code).catch(() => null);
    if (lobby !== L) return;
    if (r && r.status === 'play') { closeLobby(); playRoom(g, r); return; }
    if (r && !host) L.room = r;
    loadSeats();
  }
  L.poll = setInterval(checkStart, 3000);
  async function setBots(d) {
    if (!host) return;
    const v = Math.max(0, Math.min(g.players.max - L.seats.length, L.room.bots + d));
    if (v === L.room.bots) return;
    L.room.bots = v; draw();
    try { await net.updateRoom(room.code, { bots: v }); } catch (e) { ui.toast(e.message); }
  }
  function draw() {
    if (lobby !== L) return;
    const rows = [];
    for (const s of L.seats) rows.push(`<div class="pb seat"><div class="av" style="background:${FACES[rows.length % 6]};color:#fff">${ui.esc(s.name[0])}</div><div><b>${ui.esc(s.name)}</b><small>${s.client === L.room.host ? '방장' : '친구'}${s.client === me ? ' · 나' : ''}</small></div></div>`);
    for (let i = 0; i < L.room.bots; i++) rows.push(`<div class="pb seat"><div class="av">${kit.mascot(2)}</div><div><b>데구리 ${i + 1}</b><small>컴퓨터</small></div></div>`);
    while (rows.length < g.players.max) rows.push(`<div class="seat wait"><div class="av">?</div><div><b>기다리는 중…</b><small>방 번호로 들어올 수 있어요</small></div></div>`);
    $('seatList').innerHTML = rows.join('');
    $('botCount').textContent = L.room.bots + '명';
    $('botMinus').disabled = $('botPlus').disabled = !host;
    $('roomStart').hidden = !host;
    const n = L.seats.length + L.room.bots;
    $('roomSay').textContent = host ? (n < g.players.min ? '친구를 기다리는 중이야' : '다 모이면 시작을 눌러!') : '방장이 시작하길 기다리는 중이야';
    $('roomSub').textContent = `${g.players.min}~${g.players.max}명이 할 수 있어 · 지금 ${n}명`;
  }
  const loadSeats = async () => { try { L.seats = await net.getSeats(room.code); draw(); } catch {} };
  draw();
  L.stop = await net.listen(room.code, {
    chat: chat.chatReceive,
    seats: loadSeats,
    room: (r) => { if (lobby !== L || !r) return; L.room = r; if (r.status === 'play') { closeLobby(); playRoom(g, r); } else draw(); },
    ready: loadSeats,
  });
  if (lobby === L) chat.chatJoin(room.code, ui.getNick(), (m) => L.stop.chat(m), keepChat);
  keepChat = false;
  // 듣기 시작하기 전에 시작됐을 수도 있어요
  const fresh = await net.getRoom(room.code).catch(() => null);
  if (fresh && fresh.status === 'play' && lobby === L) { closeLobby(); playRoom(g, fresh); }
}

function closeLobby() { if (lobby) { const s = lobby.stop; clearInterval(lobby.poll); lobby = null; chat.chatPause(); if (s) s(); } }

async function playRoom(g, room) {
  const seats = await net.getSeats(room.code);
  const names = [...seats.map((s) => s.name), ...Array.from({ length: room.bots }, (_, i) => '데구리 ' + (i + 1))];
  const bots = names.map((_, i) => i >= seats.length);
  const me = seats.findIndex((s) => s.client === net.clientId());
  startMatch(g, { names, bots, me, seed: room.seed, net: room.code, humans: seats.length, host: room.host === net.clientId(), hostId: room.host, roomBots: room.bots });
}

// ---------- 한 판 ----------
export function stopMatch() {
  closeLobby();
  chat.closeSheet();
  if (!match) return;
  if (match.net) chat.chatLeave();
  match.alive = false;
  match.timers.forEach(clearTimeout);
  if (match.stop) match.stop();
  try { match.handle && match.handle.dispose && match.handle.dispose(); } catch {}
  match = null;
}

async function startMatch(g, opt) {
  stopMatch();
  const M = match = { g, ...opt, alive: true, timers: [], applied: 0, pending: new Map(), done: false, stop: null, sending: false, botTimers: new Map(), peekAt: 0 };
  const n = opt.names.length;
  M.state = g.setup(n, rng(opt.seed));
  ui.showScreen('play', { free: true, wide: !!g.wide, title: g.name });

  // 위쪽 사람 칸: 누르면 그 사람 자세히(게임이 detail을 주면)
  $('scorebar').innerHTML = opt.names.map((nm, i) => `<button class="pb pl" type="button" data-p="${i}"><span class="face" style="background:${FACES[i % 6]}">${opt.bots[i] ? kit.mascot(1.6) : ui.esc(nm[0])}</span><div><div class="n">${ui.esc(nm)}${i === opt.me ? ' (나)' : ''}</div><div class="v">-</div></div></button>`).join('');
  $('scorebar').querySelectorAll('[data-p]').forEach((b) => {
    b.onclick = () => {
      if (!g.detail) return;
      const i = +b.dataset.p;
      ui.openDialog(`<h2>${ui.esc(opt.names[i])}</h2>${g.detail(M.state, i, kit)}<div class="btns"><button class="pb btn main" data-x>닫기</button></div>`);
      $('dlg').querySelector('[data-x]').onclick = ui.closeDialog;
    };
  });

  const ctx = {
    board: $('board'),
    kit,
    me: opt.me,
    names: opt.names,
    isBot: (i) => !!opt.bots[i],
    sound: (name) => M.alive && sound.play(name),
    toast: (msg) => M.alive && ui.toast(msg),
    choose: (title, options, text) => ui.choose(title, options, text, () => M.alive),
    // 내 수 보내기: 내 차례이고 규칙에 맞으면 보내요. 보낸 뒤 판이 바뀌면 draw가 다시 불려요
    // opt.quiet: 안 되는 수여도 알림을 띄우지 않아요 (여럿이 동시에 보낼 수 있는 수에 써요)
    send: (action, sendOpt = {}) => send(M, action, M.me, sendOpt),
    // 게임을 나가면 저절로 취소되는 타이머
    later: (ms, fn) => later(M, ms, fn),
    // 서버에 저장하지 않고 방의 다른 폰들에 잠깐 보여 줄 것(만드는 중인 모습 등). 받는 쪽은 view가 돌려준 peek(p, data)
    // ms: 최대 몇 ms마다 보낼지 (기본 250, 가장 짧게 100). 그사이 여러 번 부르면 마지막 것만 가요
    peek: (data, ms = 250) => {
      if (!M.alive || !M.net || !M.stop || !M.stop.broadcast) return;
      M.peekData = data;
      if (M.peekTimer) return;
      M.peekTimer = later(M, Math.max(100, +ms || 250), () => { M.peekTimer = 0; M.stop.broadcast({ p: M.me, d: M.peekData }); });
    },
    // 게임 화면에 있는 동안만 테마 색 바꾸기: { '--bg': '#123', '--felt': '#456' } 처럼 CSS 변수만. 나가면 엔진이 되돌려요
    theme: (vars) => M.alive && ui.theme(vars),
    // 방 대화 (연습 판에서는 null): mount(el)로 게임 안 칸을 대화창으로, system(글)로 게임 소식 한 줄
    // lock(글)로 대화 잠그기(말하면 안 되는 게임), lock(null)로 다시 열기
    chat: opt.net ? { mount: (el) => M.alive && chat.chatMount(el), system: (t) => M.alive && chat.chatSystem(t), lock: (t) => M.alive && chat.chatLock(t) } : null,
  };
  if (opt.net) chat.chatJoin(opt.net, ui.getNick(), null);   // 게임 화면이 대화창을 붙일 수 있게 먼저 들어가 둬요
  try { M.handle = g.view(ctx) || {}; } catch (e) { console.error(e); ui.toast('이 게임 화면에 오류가 있어요'); return ui.showHome(); }

  chat.showPlayButton(!!opt.net && !chat.chatHasPanel());
  if (opt.net) {
    M.stop = await net.listen(opt.net, {
      chat: chat.chatReceive,
      again: (msg) => { if (M.alive && msg && /^\d{4}$/.test(msg.code)) { ui.toast(`${msg.by || '방장'}이(가) 새 판을 열었어요!`); goAgain(M, msg.code); } },
      move: (m) => ingest(M, [m]),
      reconnect: () => refetch(M),
      room: (r) => { if (r && r.status === 'done' && M.alive) refetch(M); },
      peek: (msg) => { if (M.alive && msg && msg.p !== M.me && M.handle.peek) try { M.handle.peek(msg.p, msg.d); } catch (e) { console.error(e); } },
    });
    if (M.alive) chat.chatJoin(opt.net, ui.getNick(), (m) => M.stop.chat(m));
    await refetch(M);
  }
  changed(M, true);
}

async function refetch(M) {
  if (!M.alive || !M.net) return;
  try { ingest(M, await net.getMoves(M.net)); } catch (e) { M.alive && ui.toast(e.message); }
}

// 수 받아들이기: 번호 순서대로만 적용해요. 비어 있는 번호가 있으면 잠깐 기다렸다 다시 받아요
function ingest(M, moves) {
  if (!M.alive) return;
  for (const m of moves) if (m.seq >= M.applied) M.pending.set(m.seq, m);
  let any = false;
  while (M.pending.has(M.applied)) {
    const m = M.pending.get(M.applied);
    M.pending.delete(M.applied);
    // 받아 줄지는 게임의 play가 정해요 (차례가 아닌 사람의 수도 게임이 허락하면 들어가요)
    const next = M.g.play(M.state, m.seat, m.action);
    if (next) M.state = next;
    M.applied++;
    any = true;
  }
  if (M.pending.size && !M.gapTimer) M.gapTimer = later(M, 1500, () => { M.gapTimer = 0; if (M.pending.size) refetch(M); });
  if (any) changed(M, false);
}

async function send(M, action, seat = M.me, opt = {}) {
  if (!M.alive || M.done || M.sending) return false;
  const legal = () => !!M.g.play(M.state, seat, action);
  if (!legal()) {
    if (seat === M.me && !opt.quiet) ui.toast(M.g.current(M.state) !== seat ? '지금은 내 차례가 아니야' : '그렇게는 못 해');
    return false;
  }
  if (!M.net) { ingest(M, [{ seq: M.applied, seat, action }]); return true; }
  M.sending = true;
  try {
    // 같은 번호를 다른 폰이 먼저 썼으면, 새 판을 받아 보고 아직 둘 수 있는 수면 다음 번호로 다시 보내요
    for (let tries = 0; tries < 4; tries++) {
      const seq = M.applied;
      if (await net.sendMove(M.net, seq, seat, action)) { ingest(M, [{ seq, seat, action }]); return true; }
      await refetch(M);
      if (!M.alive || M.done || !legal()) return false;
    }
    return false;
  } catch (e) { ui.toast(e.message); return false; } finally { M.sending = false; }
}

function later(M, ms, fn) { const id = setTimeout(() => { if (M.alive) fn(); }, ms); M.timers.push(id); return id; }

function changed(M, first) {
  if (!M.alive) return;
  const { g } = M;
  const cur = g.current(M.state);
  // 둘 수 있는 사람들: 차례대로 하는 게임은 current 한 명, 동시에 하는 게임은 game.actors(state)
  const actors = g.actors ? g.actors(M.state) : [cur];
  $('scorebar').querySelectorAll('.pl').forEach((b) => {
    const i = +b.dataset.p;
    b.classList.toggle('on', !g.actors && i === cur);
    b.querySelector('.v').textContent = g.points ? g.points(M.state, i) : '';
  });
  try { M.handle.draw && M.handle.draw(M.state); } catch (e) { console.error(e); ui.toast('화면을 그리다 오류가 났어요'); }
  if (!first) sound.play(cur === M.me ? 'tap' : 'step');
  const res = g.result(M.state);
  if (res) return finish(M, res);
  // 데구리: 연습이면 이 기기가, 방이면 사람 중 가장 앞 번호 폰이 둬요(그 폰이 없으면 다른 폰이 조금 뒤에)
  // 기다리는 시간은 game.botDelay(state, p, rng) (없으면 0.9초). game.botKey가 같은 동안은 타이머를 새로 걸지 않아요
  const firstHuman = M.bots.indexOf(false);
  for (const p of actors) {
    if (!M.bots[p]) continue;
    const key = g.botKey ? String(g.botKey(M.state, p)) : 'a' + M.applied;
    const had = M.botTimers.get(p);
    if (had && had.key === key) continue;
    if (had) clearTimeout(had.id);
    const r = rng((M.seed ^ (M.applied * 7919 + p * 104729 + 17)) >>> 0);
    let wait = g.botDelay ? g.botDelay(M.state, p, r) : 900;
    if (M.net && M.me !== firstHuman) wait += 3000 + 700 * Math.max(0, M.me);
    const t = { key, id: 0 };
    t.id = later(M, wait, () => {
      if (M.botTimers.get(p) !== t || M.done) return;
      const nowKey = g.botKey ? String(g.botKey(M.state, p)) : 'a' + M.applied;
      if (nowKey !== key) return;
      M.botTimers.delete(p);
      const action = g.bot(M.state, p, r);
      if (!action) return;
      send(M, action, p).then((ok) => { if (!ok && M.alive && !M.done) later(M, 400, () => changed(M, true)); });
    });
    M.botTimers.set(p, t);
  }
}

function finish(M, res) {
  if (M.done) return;
  M.done = true;
  const { g } = M;
  const win = M.me >= 0 && res.winners.includes(M.me);
  const score = M.me >= 0 && res.scores ? res.scores[M.me] : undefined;
  if (M.me >= 0) ui.recordResult(g, win, M.net && win && Number.isFinite(score) ? score : undefined);
  if (M.net) { forgetRoom(); net.updateRoom(M.net, { status: 'done' }).catch(() => {}); }
  sound.play(win ? 'win' : 'lose');
  const order = M.names.map((nm, i) => i).sort((a, b) => (res.scores ? res.scores[b] - res.scores[a] : 0));
  $('timer').textContent = '결과';
  M.showResult = () => {
    ui.openDialog(`<div class="art">${kit.mascot(6, win ? 'wow' : 'sad')}</div>
      <h2>${win ? '이겼다!' : M.me < 0 ? '끝났어!' : '아쉬워!'}</h2>
      <ol class="rank-list">${order.map((i) => `<li${res.winners.includes(i) ? ' class="win"' : ''}><span>${ui.esc(M.names[i])}${i === M.me ? ' (나)' : ''}</span><b>${res.scores ? ui.esc(g.score && g.score.format ? g.score.format(res.scores[i]) : res.scores[i]) : ''}</b></li>`).join('')}</ol>
      <p class="small">${M.net ? (win ? '순위표에 올렸어요' : '이긴 사람만 순위표에 올라가요') : '연습 판은 순위표에 안 올라가요'}</p>
      <div class="btns"><button class="pb btn main" data-again style="flex-basis:100%">${!M.net ? '한 판 더' : M.host ? '같은 멤버로 다시 하기' : '방장이 다시 열면 같이 가요'}</button></div>
      <div class="btns"><button class="pb btn" data-x>판 보기</button><button class="pb btn" data-home>목록으로</button></div>`);
    $('dlg').querySelector('[data-x]').onclick = ui.closeDialog;
    $('dlg').querySelector('[data-home]').onclick = () => { ui.closeDialog(); stopMatch(); ui.showHome(); };
    const again = $('dlg').querySelector('[data-again]');
    if (M.net && !M.host) again.disabled = true;
    again.onclick = () => playAgain(M);
  };
  later(M, 900, M.showResult);
  // 방장이 아닌 폰: 실시간 알림을 놓쳐도(화면이 꺼졌다 켜졌을 때 등) 방장이 새로 연 방을 몇 초마다 찾아 따라가요
  if (M.net && !M.host && M.hostId) {
    const since = new Date(Date.now() - 60000).toISOString();
    const poll = async () => {
      if (!M.alive || M.going) return;
      const r = await net.findNewRoom(M.hostId, M.g.id, since, M.net).catch(() => null);
      if (r && M.alive && !M.going) { ui.toast('방장이 새 판을 열었어요!'); return goAgain(M, r.code); }
      later(M, 3000, poll);
    };
    later(M, 3000, poll);
  }
}

// 같은 멤버로 다시 하기. 연습은 바로 새 판, 방은 방장이 새 방을 만들고 모두에게 알려서 같이 대기실로 가요
async function playAgain(M) {
  if (!M.net) {
    ui.closeDialog();
    return startMatch(M.g, { names: M.names, bots: M.bots, me: M.me, seed: Math.floor(Math.random() * 2 ** 31), net: null });
  }
  if (!M.host || M.againBusy) return;
  M.againBusy = true;
  try {
    const code = await net.createRoom(M.g.id, ui.getNick());
    if (M.roomBots) await net.updateRoom(code, { bots: Math.min(M.roomBots, M.g.players.max - 1) });
    try { await M.stop.again({ code, by: ui.getNick() }); } catch {}
    goAgain(M, code);
  } catch (e) { ui.toast(e.message); M.againBusy = false; }
}
function goAgain(M, code) {
  if (M.going) return;
  M.going = true;
  keepChat = true;
  ui.closeDialog();
  stopMatchKeepChat();
  enterRoom(M.g, code);
}
// 판을 닫되 대화는 남겨요 (다음 대기실에서 이어 가요)
function stopMatchKeepChat() {
  if (!match) return;
  match.alive = false;
  match.timers.forEach(clearTimeout);
  if (match.stop) match.stop();
  try { match.handle && match.handle.dispose && match.handle.dispose(); } catch {}
  match = null;
  chat.chatPause();
}

// 머리글 '규칙/결과' 버튼: 끝난 판이면 결과 창을 다시 열어요
export function timerClick() {
  if (match && match.done && match.showResult) { match.showResult(); return true; }
  return false;
}

// 시험용(?test): 지금 판 상태 보기
export const debug = () => match && { state: match.state, applied: match.applied, me: match.me, done: match.done, names: match.names };

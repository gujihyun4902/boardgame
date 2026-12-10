// 보드게임 방 엔진: 게임 목록, 닉네임, 타이머, 데구리 말풍선, 규칙·결과 창, 순위표를 맡아요.
// 게임 하나는 src/games/<id>.js 파일 하나이고, start(ctx)에 넘겨주는 ctx로 화면을 그려요.
// (공용 파일이에요. 저장소 주인이 요청할 때만 고쳐요.)
import * as kit from './kit.js';
import * as sound from './sound.js';
import * as board from './leaderboard.js';
import { REPO_URL } from './config.js';
import { loadGames, GAME_FILES } from './games/index.js';
import { initMulti, openMulti, isMulti, stopMatch, timerClick, debug as multiDebug } from './multi.js';
import { initChat, showPlayButton } from './chat.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const TEST = Q.has('test');
const ID_RULE = /^[a-z0-9][a-z0-9-]{1,29}$/;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

let games = [];
let rankIdx = 0;
let run = null; // 지금 하고 있는 판 (혼자 하는 게임)
let current = null; // 지금 화면의 게임 (규칙 보기용)

// ---------- 닉네임 ----------
const getNick = () => localStorage.getItem('bg_nick') || '';
function showNick() { $('nickBtn').textContent = getNick() || '이름 정하기'; }
function askNick(first = false) {
  return new Promise((resolve) => {
    openDialog(`<div class="art">${kit.mascot(5, 'wink')}</div>
      <h2>${first ? '반가워! 이름이 뭐야?' : '이름 바꾸기'}</h2>
      <p class="small">순위표에 이 이름으로 올라가요 (12자까지)</p>
      <input id="nickIn" maxlength="12" autocomplete="off" value="${esc(getNick())}" placeholder="닉네임">
      <div class="btns">${first ? '' : '<button class="pb btn" data-x>그만두기</button>'}<button class="pb btn main" data-ok>좋아</button></div>`);
    const inp = $('nickIn');
    setTimeout(() => inp.focus(), 50);
    const ok = () => {
      const v = inp.value.trim().slice(0, 12);
      if (!v) { inp.focus(); return; }
      localStorage.setItem('bg_nick', v); showNick(); closeDialog(); resolve(v);
    };
    $('dlg').querySelector('[data-ok]').onclick = ok;
    inp.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
    const x = $('dlg').querySelector('[data-x]');
    if (x) x.onclick = () => { closeDialog(); resolve(getNick()); };
  });
}

// ---------- 창, 알림 ----------
let dialogDone = null;
function openDialog(html) { $('dlg').innerHTML = html; $('dim').hidden = false; }
function closeDialog() { $('dim').hidden = true; $('dlg').innerHTML = ''; if (dialogDone) { const f = dialogDone; dialogDone = null; f(); } }
let toastTimer = 0;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}

// ---------- 기록 (이 기기) ----------
const fmtScore = (g, v) => (g.score && g.score.format ? g.score.format(v) : String(v) + ((g.score && g.score.unit) || '점'));
const order = (g) => (g.score && g.score.order === 'low' ? 'low' : 'high');
function getToday(g) {
  try { const t = JSON.parse(localStorage.getItem('bg_today_' + g.id) || 'null'); if (t && t.date === today()) return t; } catch {}
  return { date: today(), plays: 0, wins: 0 };
}
function getBest(g) { const v = localStorage.getItem('bg_best_' + g.id); return v === null ? null : Number(v); }

// ---------- 첫 화면 ----------
function renderList() {
  const list = $('list');
  list.innerHTML = games.map((g, i) => {
    if (g.broken) return `<div class="pb card off"><div class="thumb">${kit.mascot(4, 'sad')}</div><div><h3>${esc(g.name)}</h3><p>${esc(g.desc)}</p></div></div>`;
    let thumb = '';
    try { thumb = g.thumb ? g.thumb(kit) : ''; } catch { thumb = ''; }
    const tags = [g.mode || (isMulti(g) ? `친구랑 ${g.players.min}~${g.players.max}명` : ''), g.wide && '컴퓨터 전용', g.minutes, g.author && '만든 사람 ' + g.author].filter(Boolean).map((t) => `<span class="tag">${esc(t)}</span>`).join('');
    return `<button class="pb card" type="button" data-i="${i}"><div class="thumb">${thumb || kit.mascot(4)}</div><div><h3>${esc(g.name)}</h3><p>${esc(g.desc || '')}</p><div class="meta">${tags}</div></div></button>`;
  }).join('') + `<button class="empty" type="button" id="makeBtn">+ 내 보드게임 만들어 넣기<br>문서를 AI에게 읽히면 만들어 줘요</button>`;
  list.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => openGame(games[+b.dataset.i]); });
  $('makeBtn').onclick = showMakeGuide;
}

function playable() { return games.filter((g) => !g.broken); }

async function renderRank() {
  const ok = playable();
  if (!ok.length) { $('rTitle').textContent = '순위표'; $('rRows').innerHTML = '<div class="rnote">게임이 없어요</div>'; return; }
  rankIdx = (rankIdx + ok.length) % ok.length;
  const g = ok[rankIdx];
  $('rTitle').textContent = '♛ ' + g.name + ' 순위표';
  $('rRows').innerHTML = '<div class="rnote">불러오는 중…</div>';
  try {
    const rows = await board.list(g.id, order(g));
    if (playable()[rankIdx] !== g) return; // 그사이 다른 게임으로 넘겼어요
    const me = getNick();
    $('rRows').innerHTML = rows.length
      ? rows.slice(0, 10).map((r, i) => `<div class="rrow${r.name === me ? ' me' : ''}"><b>${i + 1}</b><span class="who">${esc(r.name)}</span><span class="val">${esc(fmtScore(g, r.score))} · ${r.count}판</span></div>`).join('')
      : `<div class="rnote">아직 기록이 없어요<br>첫 번째로 이름을 올려 봐!</div>`;
  } catch {
    $('rRows').innerHTML = '<div class="rnote">순위표를 불러오지 못했어요</div>';
  }
}

function showMakeGuide() {
  openDialog(`<div class="art">${kit.mascot(5, 'wow')}</div><h2>내 보드게임 넣기</h2>
    <ol><li>저장소 주인에게 GitHub 협업자 초대를 받아요.</li>
    <li>Claude Code나 제미나이에게 <b>docs/게임-만들기.md를 읽고 ○○ 게임을 만들어 줘</b>라고 시켜요.</li>
    <li>점검이 통과하면 올려요. 몇 분 뒤 여기 목록에 나와요.</li></ol>
    <div class="btns"><button class="pb btn" data-x>닫기</button><a class="pb btn main" style="text-decoration:none" href="${REPO_URL}/blob/main/docs/%EA%B2%8C%EC%9E%84-%EB%A7%8C%EB%93%A4%EA%B8%B0.md" target="_blank" rel="noopener">문서 보기</a></div>`);
  $('dlg').querySelector('[data-x]').onclick = closeDialog;
}

// 화면 바꾸기: home | play | room. play의 free는 여럿이 하는 게임처럼 판을 게임이 통째로 그리는 모양이에요
// 게임이 잠깐 바꾼 테마 색(CSS 변수). 화면을 바꾸면 되돌려요
let themed = [];
function theme(vars) {
  clearTheme();
  for (const [k, v] of Object.entries(vars || {})) {
    if (!/^--[a-z0-9-]+$/i.test(k) || /[;{}<>]/.test(String(v))) continue;
    document.documentElement.style.setProperty(k, String(v));
    themed.push(k);
  }
}
function clearTheme() { themed.forEach((k) => document.documentElement.style.removeProperty(k)); themed = []; }

function showScreen(name, opt = {}) {
  clearTheme();
  for (const id of ['home', 'play', 'room']) $(id).hidden = id !== name;
  document.body.classList.toggle('wide', name === 'play' && !!opt.wide);
  if (name !== 'play') return;
  $('play').classList.toggle('free', !!opt.free);
  $('gTitle').textContent = opt.title || '';
  $('board').innerHTML = ''; $('board').style.pointerEvents = '';
  $('scorebar').innerHTML = '';
  $('timer').textContent = opt.free ? '규칙' : '00:00';
  showPlayButton(false);
}

function openGame(g) {
  sound.unlock();
  current = g;
  if (isMulti(g)) return openMulti(g);
  return startGame(g);
}

// 고르기 창: 버튼 중 하나를 누를 때까지 기다려요. 고른 번호(0부터)를 돌려줘요. alive()가 거짓이 되면 답하지 않아요
function choose(title, options, text = '', alive = () => true) {
  return new Promise((res) => {
    openDialog(`<h2>${esc(title)}</h2>${text ? `<p class="small">${esc(text)}</p>` : ''}<div class="btns" style="flex-wrap:wrap">${options.map((o, i) => `<button class="pb btn${i === 0 ? ' main' : ''}" data-c="${i}">${o}</button>`).join('')}</div>`);
    $('dlg').querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { $('dim').hidden = true; if (alive()) res(+b.dataset.c); }; });
  });
}

// 이 기기의 오늘 기록과 최고 기록, 순위표 올리기 (여럿이 하는 게임용)
function recordResult(g, win, score) {
  const t = getToday(g); t.plays++; if (win) t.wins++;
  localStorage.setItem('bg_today_' + g.id, JSON.stringify(t));
  if (!Number.isFinite(score)) return;
  const best = getBest(g);
  if (best === null || (order(g) === 'low' ? score < best : score > best)) localStorage.setItem('bg_best_' + g.id, String(score));
  board.submit({ game: g.id, name: getNick(), score, time: 60 }).catch(() => {});
}

function showHome() {
  stopRun(); stopMatch(); closeDialog();
  showScreen('home');
  $('homeMascot').innerHTML = kit.mascot(5);
  renderRank();
}

// ---------- 게임 한 판 ----------
function say(text, sub = '', mood = 'smile') {
  $('sayText').textContent = text || '';
  $('saySub').textContent = sub || '';
  const m = $('playMascot');
  m.innerHTML = kit.mascot(8, mood);
  m.classList.remove('bounce'); void m.offsetWidth; m.classList.add('bounce');
}

function updateRec(g) {
  const best = getBest(g), t = getToday(g);
  $('recBest').textContent = best === null ? '-' : fmtScore(g, best);
  $('recToday').textContent = g.solo ? `${t.plays}판` : `${t.plays}판 ${t.wins}승`;
}
async function updateRank(g) {
  $('recRank').textContent = '-';
  try {
    const rows = await board.list(g.id, order(g));
    const i = rows.findIndex((r) => r.name === getNick());
    if (run && run.game === g) $('recRank').textContent = i < 0 ? '-' : (i + 1) + '등';
  } catch {}
}

function stopRun() {
  if (!run) return;
  run.alive = false;
  clearInterval(run.tick);
  run.timers.forEach(clearTimeout);
  try { run.handle && run.handle.dispose && run.handle.dispose(); } catch (e) { console.error(e); }
  closeDialog();
  run = null;
}

async function startGame(g) {
  sound.unlock();
  if (!getNick()) await askNick(true);
  stopRun(); stopMatch();
  current = g;
  showScreen('play', { title: g.name });
  const el = $('board');
  const r = run = { game: g, alive: true, ended: false, timers: [], t0: Date.now(), tick: 0, handle: null };
  const timerText = () => board.formatTime((Date.now() - r.t0) / 1000);
  $('timer').textContent = '00:00';
  r.tick = setInterval(() => { if (r.alive && !r.ended) $('timer').textContent = timerText(); }, 500);
  updateRec(g); updateRank(g);
  say('준비됐어?', '');

  const ctx = {
    board: el,
    kit,
    player: getNick(),
    random: Math.random,
    sound: (name) => r.alive && sound.play(name),
    say: (text, sub, mood) => { if (r.alive) say(text, sub, mood); },
    toast: (msg) => r.alive && toast(msg),
    // 컴퓨터가 생각하는 동안 판을 못 누르게 해요
    busy: (on) => { if (r.alive) el.style.pointerEvents = on ? 'none' : ''; },
    // 기다리기: 게임을 나가면 다시 깨어나지 않아요(그래서 그 뒤 코드는 실행되지 않아요)
    wait: (ms) => new Promise((res) => { const id = setTimeout(() => { if (r.alive) res(); }, ms); r.timers.push(id); }),
    // 점수판: items = [{ icon: html, name: '나' }, ...]
    scoreboard(items) {
      $('scorebar').innerHTML = items.map((it, i) => `<div class="pb pl" data-p="${i}"><div class="ic">${it.icon || ''}</div><div><div class="n">${esc(it.name || '')}</div><div class="v">${esc(it.value ?? 0)}</div></div></div>`).join('');
      const box = (i) => $('scorebar').querySelector(`[data-p="${i}"]`);
      return {
        set(i, v) { const b = box(i); if (b) b.querySelector('.v').textContent = v; },
        turn(i) { $('scorebar').querySelectorAll('.pl').forEach((b) => b.classList.toggle('on', +b.dataset.p === i)); },
      };
    },
    // 고르기 창: 버튼 중 하나를 누를 때까지 기다려요. 고른 번호(0부터)를 돌려줘요.
    choose: (title, options, text = '') => choose(title, options, text, () => r.alive),
    theme: (vars) => r.alive && theme(vars),
    // 판 끝: win(이겼는지), score(순위표 점수, 이겼을 때만 올라가요), text(한 줄)
    finish({ win = true, score, text = '' } = {}) {
      if (!r.alive || r.ended) return;
      r.ended = true;
      el.style.pointerEvents = 'none';
      const sec = (Date.now() - r.t0) / 1000;
      $('timer').textContent = board.formatTime(sec);
      const t = getToday(g); t.plays++; if (win) t.wins++;
      localStorage.setItem('bg_today_' + g.id, JSON.stringify(t));
      const has = win && Number.isFinite(score);
      let newBest = false;
      if (has) {
        const best = getBest(g);
        newBest = best === null || (order(g) === 'low' ? score < best : score > best);
        if (newBest) localStorage.setItem('bg_best_' + g.id, String(score));
      }
      updateRec(g);
      sound.play(win ? 'win' : 'lose');
      say(win ? '이겼다!' : '아쉬워!', text, win ? 'wow' : 'sad');
      r.timers.push(setTimeout(() => {
        if (!r.alive) return;
        openDialog(`<div class="art">${kit.mascot(6, win ? 'wow' : 'sad')}</div>
          <h2>${win ? (g.solo ? '다 했다!' : '이겼다!') : '아쉬워! 다시 해 볼래?'}</h2>
          ${has ? `<div class="big">${esc(fmtScore(g, score))}</div>` : ''}
          <p class="small">${esc(text)}${text ? ' · ' : ''}걸린 시간 ${board.formatTime(sec)}</p>
          <p class="small" id="sent">${has ? '순위표에 올리는 중…' : '이긴 판만 순위표에 올라가요'}</p>
          <div class="btns"><button class="pb btn" data-home>목록으로</button><button class="pb btn main" data-again>한 판 더</button></div>`);
        $('dlg').querySelector('[data-home]').onclick = showHome;
        $('dlg').querySelector('[data-again]').onclick = () => startGame(g);
        if (has) {
          board.submit({ game: g.id, name: getNick(), score, time: Math.round(sec) }).then(async (res) => {
            const rows = await board.list(g.id, order(g)).catch(() => []);
            const i = rows.findIndex((x) => x.name === getNick());
            const s = $('sent');
            if (s) s.textContent = (newBest ? '내 최고 기록! ' : '') + (i >= 0 ? `지금 ${i + 1}등이에요` : '') + (res.shared ? '' : ' (이 기기에만 저장)');
            if (run === r && i >= 0) $('recRank').textContent = (i + 1) + '등';
          });
        }
      }, 900));
    },
  };

  try {
    r.handle = (await g.start(ctx)) || null;
  } catch (e) {
    console.error(e);
    if (run === r) { stopRun(); showHome(); toast('이 게임에 오류가 있어요'); }
  }
}

function showRules() {
  const g = current; if (!g) return;
  const rules = Array.isArray(g.rules) ? g.rules : [String(g.rules || '')];
  openDialog(`<div class="art">${kit.mascot(5, 'wink')}</div><h2>${esc(g.name)} 규칙</h2><ol>${rules.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
    ${g.score && g.score.label ? `<p class="small">순위표: ${esc(g.score.label)} (${order(g) === 'low' ? '작을수록' : '클수록'} 좋아요)</p>` : ''}
    <div class="btns"><button class="pb btn main" data-x>알겠어</button></div>`);
  $('dlg').querySelector('[data-x]').onclick = () => { $('dim').hidden = true; };
}

// ---------- 시작 ----------
async function boot() {
  $('homeMascot').innerHTML = kit.mascot(5);
  showNick();
  $('nickBtn').onclick = () => askNick(false).then(renderRank);
  $('rPrev').onclick = () => { rankIdx--; renderRank(); };
  $('rNext').onclick = () => { rankIdx++; renderRank(); };
  $('backBtn').onclick = showHome;
  $('timer').onclick = () => { if (timerClick()) return; if ($('play').classList.contains('free')) showRules(); };
  initChat();
  initMulti({ openDialog, closeDialog, toast, showHome, showScreen, getNick, askNick, esc, choose, recordResult, theme });
  $('againBtn').onclick = () => run && startGame(run.game);
  $('rulesBtn').onclick = showRules;
  document.addEventListener('pointerdown', () => sound.unlock(), { once: true });
  // 모바일 확대 막기: iOS 사파리는 user-scalable=no를 무시해서 두 손가락 확대(gesture)를 직접 막아요.
  // 두 번 톡 확대는 CSS touch-action: manipulation으로 막아요(연타는 그대로 돼요. touchend를 막으면 연타가 씹혀요)
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  window.addEventListener('unhandledrejection', (e) => { if (run) { console.error(e.reason); toast('게임에 오류가 났어요'); } });

  // ?game=./파일.js 를 붙이면 목록에 없는 게임도 열 수 있어요 (만드는 중인 게임 확인용)
  const extra = Q.getAll('game');
  games = await loadGames([...GAME_FILES, ...extra.filter((f) => !GAME_FILES.includes(f))]);
  const seen = new Set();
  games = games.map((g) => {
    if (g.broken) return g;
    const why = !ID_RULE.test(g.id) ? 'id 규칙이 틀렸어요' : seen.has(g.id) ? 'id가 다른 게임과 겹쳐요' : '';
    seen.add(g.id);
    return why ? { id: 'bad-' + g.id, name: g.name || g.id, desc: why, broken: true } : g;
  });
  renderList();
  showHome();
  if (TEST) window.__test = { games, start: (id) => openGame(games.find((g) => g.id === id)), get run() { return run; }, get match() { return multiDebug(); } };
  const direct = Q.get('play');
  if (direct) { const g = games.find((x) => x.id === direct && !x.broken); if (g) openGame(g); }
}
boot();

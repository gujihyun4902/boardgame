// 방 안 대화: Supabase Realtime broadcast로 보내서 서버에 저장되지 않아요. 지금 방에 있는 사람만 봐요.
// 방 화면과 게임 화면 머리글의 💬 버튼으로 아래 대화창을 열고, 넓은 화면 게임은 게임 안 칸에 대화창을 붙여요(mount).
// (공용 파일이에요. 저장소 주인이 요청할 때만 고쳐요.)
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FACES = ['#ff7a59', '#5b7cff', '#4fcfa6', '#f6a821', '#b892ff', '#ff6f91'];
const QUICK = ['ㅋㅋㅋ', '아깝다!', '빨리 해~', '잘했어 👍', '한 판 더?'];
const MAX = 100;

const chat = { code: null, me: '', send: null, msgs: [], unread: 0, panels: new Set(), lastSent: 0, bubTimer: 0, buttons: [], lock: null };

const colorOf = (name) => { let h = 0; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return FACES[h % FACES.length]; };

// 방에 들어갈 때(방 화면, 게임 화면 모두). 같은 방이면 대화가 이어져요
// keep: 방 번호가 바뀌어도 대화를 이어 가요(같은 멤버로 다시 하기)
export function chatJoin(code, myName, sendFn, keep = false) {
  if (chat.code !== code && !(keep && chat.code)) { chat.msgs = [{ sys: true, t: '대화는 저장되지 않아요 · 지금 방에 있는 사람만 봐요' }]; chat.unread = 0; }
  chat.code = code; chat.me = myName; chat.send = sendFn;
  renderAll();
}
// 방 연결이 바뀌는 동안(방 화면 → 게임 화면) 잠깐 보낼 곳이 없어요
export function chatPause() { chat.send = null; chatLock(null); }
// 방을 아주 나갈 때
export const chatCode = () => chat.code;
export function chatLeave() {
  chat.code = null; chat.send = null; chat.msgs = []; chat.unread = 0; chat.panels.clear(); chat.lock = null;
  closeSheet(); hideBubble(); renderAll();
}
export const chatActive = () => !!chat.code;

// 받은 메시지
export function chatReceive(m) {
  if (!chat.code || !m || typeof m.t !== 'string' || typeof m.n !== 'string') return;
  const msg = { n: m.n.slice(0, 12), t: m.t.slice(0, MAX) };
  chat.msgs.push(msg);
  if (chat.msgs.length > 120) chat.msgs.splice(1, chat.msgs.length - 120);
  if ($('chatSheet').hidden) chat.unread++;
  showBubble(msg);
  renderAll();
}
// 게임 소식 한 줄 (작은 글씨, 이 기기에만)
export function chatSystem(text) {
  if (!chat.code) return;
  chat.msgs.push({ sys: true, t: String(text).slice(0, 120) });
  renderAll();
}

function sendText(text) {
  text = String(text || '').trim().slice(0, MAX);
  if (!text || !chat.code) return false;
  if (chat.lock) { toastLike(chat.lock); return false; }
  if (!chat.send) { toastLike('연결 중이에요. 잠깐 뒤에 보내 줘요'); return false; }
  if (Date.now() - chat.lastSent < 700) return false;   // 너무 빨리 연달아 보내지 않게
  chat.lastSent = Date.now();
  chat.send({ n: chat.me, t: text });
  chat.msgs.push({ n: chat.me, t: text, me: true });
  renderAll();
  return true;
}
function toastLike(msg) { const t = $('toast'); if (!t) return; t.textContent = msg; t.hidden = false; setTimeout(() => { t.hidden = true; }, 1800); }

// ---------- 그리기 ----------
function listHTML() {
  return chat.msgs.slice(-60).map((m) => {
    if (m.sys) return `<div class="ct-sys">${esc(m.t)}</div>`;
    if (m.me) return `<div class="ct-m me"><div class="t">${esc(m.t)}</div></div>`;
    return `<div class="ct-m"><span class="f" style="background:${colorOf(m.n)}">${esc(m.n[0] || '?')}</span><div class="t"><span class="n">${esc(m.n)}</span>${esc(m.t)}</div></div>`;
  }).join('');
}
function panelHTML(withClose) {
  return `<div class="ct-hd">💬 대화 <small>저장 안 돼요</small>${withClose ? '<button class="x" type="button" data-ct-close>닫기 ✕</button>' : ''}</div>
    <div class="ct-list" data-ct-list></div>
    <div class="ct-quick">${QUICK.map((q) => `<button type="button" data-ct-q>${esc(q)}</button>`).join('')}</div>
    <div class="ct-lock" data-ct-lock></div>
    <form class="ct-in" data-ct-form><input maxlength="${MAX}" autocomplete="off" placeholder="메시지 보내기…" enterkeyhint="send"><button type="submit">보내기</button></form>`;
}
function wire(el) {
  el.querySelectorAll('[data-ct-q]').forEach((b) => { b.onclick = () => sendText(b.textContent); });
  const f = el.querySelector('[data-ct-form]');
  f.onsubmit = (e) => { e.preventDefault(); const inp = f.querySelector('input'); if (sendText(inp.value)) inp.value = ''; inp.focus(); };
  const x = el.querySelector('[data-ct-close]');
  if (x) x.onclick = closeSheet;
  // 게임 화면의 끌기·단축키와 섞이지 않게
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  el.addEventListener('keydown', (e) => e.stopPropagation());
}
function fillList(el) {
  el.classList.toggle('locked', !!chat.lock);
  const lk = el.querySelector('[data-ct-lock]');
  if (lk) lk.textContent = chat.lock ? '🤫 ' + chat.lock : '';
  const list = el.querySelector('[data-ct-list]');
  if (!list) return;
  list.innerHTML = listHTML();
  list.scrollTop = list.scrollHeight;
}
function renderAll() {
  const sheet = $('chatSheet');
  if (sheet && !sheet.hidden) fillList(sheet);
  for (const el of chat.panels) { if (el.isConnected) fillList(el); else chat.panels.delete(el); }
  for (const id of ['roomChatBtn', 'playChatBtn']) {
    const b = $(id); if (!b) continue;
    if (b.firstChild && b.firstChild.nodeType === 3) b.firstChild.nodeValue = chat.lock ? '🤫' : '💬';
    const dot = b.querySelector('.ct-dot');
    dot.hidden = !chat.unread; dot.textContent = chat.unread > 9 ? '9+' : chat.unread;
  }
}

// 게임이 대화를 잠가요(말하면 안 되는 게임). msg: 잠긴 이유 한 줄, null이면 다시 열어요
// 받은 메시지는 그대로 보여요. 방을 나가거나 판이 바뀌면 저절로 풀려요
export function chatLock(msg) {
  const was = chat.lock;
  chat.lock = msg ? String(msg).slice(0, 60) : null;
  if (was !== chat.lock) renderAll();
}

// 넓은 화면 게임: 게임 안 칸을 대화창으로
export function chatMount(el) {
  if (!chat.code || !el) return false;
  el.classList.add('ct-panel');
  el.innerHTML = panelHTML(false);
  wire(el);
  chat.panels.add(el);
  chat.unread = 0;
  fillList(el);
  return true;
}
export const chatHasPanel = () => [...chat.panels].some((el) => el.isConnected);

export function openSheet() {
  if (!chat.code) return;
  const sheet = $('chatSheet');
  sheet.innerHTML = panelHTML(true);
  wire(sheet);
  sheet.hidden = false; $('chatDim').hidden = false;
  chat.unread = 0; hideBubble();
  renderAll();
  setTimeout(() => { const i = sheet.querySelector('input'); if (i && matchMedia('(pointer:fine)').matches) i.focus(); }, 50);
}
export function closeSheet() {
  const sheet = $('chatSheet');
  if (!sheet) return;
  sheet.hidden = true; $('chatDim').hidden = true; sheet.innerHTML = '';
  renderAll();
}

function showBubble(m) {
  if (!$('chatSheet').hidden) return;
  const b = $('chatBub');
  b.innerHTML = `<b>${esc(m.n)}</b> ${esc(m.t)}`;
  b.hidden = false;
  clearTimeout(chat.bubTimer);
  chat.bubTimer = setTimeout(hideBubble, 2600);
}
function hideBubble() { const b = $('chatBub'); if (b) b.hidden = true; }

export function initChat() {
  $('roomChatBtn').onclick = openSheet;
  $('playChatBtn').onclick = openSheet;
  $('chatDim').onclick = closeSheet;
  $('chatBub').onclick = () => { hideBubble(); if (!chatHasPanel()) openSheet(); };
}
// 게임 화면 머리글 💬 버튼: 방 게임이고, 게임 안에 대화창이 없을 때만
export function showPlayButton(on) { $('playChatBtn').hidden = !on; }

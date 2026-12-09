// 순위표: 구글 시트(SHEET_URL)가 있으면 거기에, 없으면 이 브라우저(localStorage)에 저장해요.
// 사람마다 가장 좋은 기록 하나만 순위에 올리고, 기록을 남긴 횟수(판)를 같이 보여 줘요.
import { SHEET_URL as CONFIG_URL } from './config.js';

// 자동 점검(?test)일 때는 진짜 순위표를 더럽히지 않게 이 브라우저에만 저장해요
const SHEET_URL = new URLSearchParams(location.search).has('test') ? '' : CONFIG_URL;
const LOCAL_KEY = (game) => 'bg_board_' + game;
const TOP = 20;

export const isShared = () => !!SHEET_URL;

// order: 'high'(점수가 클수록 좋음) | 'low'(작을수록 좋음). 점수가 같으면 시간이 짧은 쪽이 위예요.
export function rankRows(rows, order) {
  const sign = order === 'low' ? 1 : -1;
  const better = (a, b) => sign * (a.score - b.score) || a.time - b.time;
  const best = new Map();
  for (const r of rows) {
    const row = { name: String(r.name || '').trim(), score: Number(r.score), time: Number(r.time), count: Number(r.count) || 1 };
    if (!row.name || !Number.isFinite(row.score) || !Number.isFinite(row.time)) continue;
    const had = best.get(row.name);
    if (!had) { best.set(row.name, row); continue; }
    const count = had.count + row.count;
    best.set(row.name, { ...(better(row, had) < 0 ? row : had), count });
  }
  return [...best.values()].sort(better);
}

function readLocal(game) {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY(game)) || '[]'); } catch { return []; }
}

export async function list(game, order) {
  if (!SHEET_URL) return rankRows(readLocal(game), order).slice(0, TOP);
  const res = await fetch(SHEET_URL + '?game=' + encodeURIComponent(game) + '&order=' + order, { cache: 'no-store' });
  if (!res.ok) throw new Error('순위표를 불러오지 못했어요');
  const data = await res.json();
  return rankRows(data.rows || [], order).slice(0, TOP);
}

// entry: { game, name, score, time }   반환: { shared: 시트에 저장됐는지 }
export async function submit(entry) {
  const row = { ...entry, at: new Date().toISOString() };
  if (SHEET_URL) {
    try {
      // text/plain으로 보내야 구글 웹 앱이 사전 확인(CORS preflight) 없이 받아요
      const res = await fetch(SHEET_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(row) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) return { shared: true };
    } catch { /* 아래에서 이 브라우저에 대신 저장 */ }
  }
  const rows = readLocal(entry.game);
  rows.push(row);
  localStorage.setItem(LOCAL_KEY(entry.game), JSON.stringify(rows.slice(-300)));
  return { shared: false };
}

export function formatTime(sec) {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

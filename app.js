'use strict';

const STORAGE_KEY = 'medication-journal-v1';
const byId = id => document.getElementById(id);
const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
const pad = n => String(n).padStart(2, '0');
const dateKey = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const monthStart = date => new Date(date.getFullYear(), date.getMonth(), 1, 12);
const makeDate = (year, month, day) => new Date(year, month, day, 12);

function readRecords() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return {};
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
  return Object.fromEntries(Object.entries(parsed).filter(([key, value]) =>
    /^\d{4}-\d{2}-\d{2}$/.test(key) && typeof value === 'string' && !Number.isNaN(Date.parse(value))
  ));
}

let records = {};
let storageAvailable = true;
let today = new Date();
let displayedMonth = monthStart(today);
let undoPending = false;

try {
  records = readRecords();
} catch {
  storageAvailable = false;
}

function renderCalendar() {
  const year = displayedMonth.getFullYear();
  const month = displayedMonth.getMonth();
  const first = makeDate(year, month, 1);
  const last = makeDate(year, month + 1, 0).getDate();
  const offset = first.getDay();
  const cellCount = Math.ceil((offset + last) / 7) * 7;
  byId('month-title').textContent = `${year}年${month + 1}月`;
  byId('go-today').disabled = year === today.getFullYear() && month === today.getMonth();
  const fragment = document.createDocumentFragment();
  let row;
  for (let i = 0; i < cellCount; i++) {
    if (i % 7 === 0) {
      row = document.createElement('div');
      row.className = 'calendar-row';
      row.setAttribute('role', 'row');
      fragment.append(row);
    }
    const date = makeDate(year, month, i - offset + 1);
    const key = dateKey(date);
    const outside = date.getMonth() !== month;
    const recorded = Boolean(records[key]);
    const isToday = key === dateKey(today);
    const cell = document.createElement('div');
    cell.className = ['day', outside && 'outside', recorded && 'is-recorded', isToday && 'is-today'].filter(Boolean).join(' ');
    cell.setAttribute('role', 'cell');
    cell.setAttribute('aria-label', `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日${isToday ? '、今日' : ''}、${recorded ? '服薬済み' : '未記録'}`);
    if (isToday) cell.setAttribute('aria-current', 'date');
    const number = document.createElement('span');
    number.className = 'day-number';
    number.textContent = date.getDate();
    cell.append(number);
    row.append(cell);
  }
  byId('calendar-days').replaceChildren(fragment);
}

function render() {
  const key = dateKey(today);
  const done = Boolean(records[key]);
  byId('today-date').textContent = `${today.getFullYear()}年${today.getMonth() + 1}月${today.getDate()}日（${weekdays[today.getDay()]}）`;
  byId('status').classList.toggle('done', done);
  byId('status-text').textContent = done ? '服薬済み' : '未記録';
  byId('status-description').textContent = done
    ? `今日の服薬を ${new Date(records[key]).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })} に記録しました。`
    : '薬を飲んだら、下のボタンを押してください。';
  byId('check-button').disabled = done || !storageAvailable;
  byId('check-label').textContent = done ? '記録済み' : '服薬を記録する';
  byId('undo-button').hidden = !done || !storageAvailable;
  byId('undo-button').textContent = undoPending ? '取り消しを確定する' : '記録を取り消す';
  byId('cancel-undo').hidden = !undoPending || !done;
  const prefix = key.slice(0, 7);
  byId('month-count').textContent = Object.keys(records).filter(day => day.startsWith(prefix)).length;
  renderCalendar();
  if (!storageAvailable) {
    byId('feedback').textContent = 'ブラウザの保存機能を利用できません。設定をご確認ください。';
  }
}

function saveChange(remove) {
  try {
    const latest = readRecords();
    const now = new Date();
    if (dateKey(now) !== dateKey(today)) {
      today = now;
      records = latest;
      undoPending = false;
      render();
      byId('feedback').textContent = '日付が変わりました。今日の状態をご確認ください。';
      return;
    }
    const key = dateKey(now);
    if (remove) delete latest[key];
    else if (!latest[key]) latest[key] = now.toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(latest));
    records = latest;
    undoPending = false;
    render();
    byId('feedback').textContent = remove ? '今日の記録を取り消しました。' : '今日の服薬を記録しました。';
  } catch {
    byId('feedback').textContent = '保存できませんでした。ブラウザの保存設定をご確認ください。';
  }
}

byId('prev-month').addEventListener('click', () => {
  displayedMonth = makeDate(displayedMonth.getFullYear(), displayedMonth.getMonth() - 1, 1);
  renderCalendar();
});
byId('next-month').addEventListener('click', () => {
  displayedMonth = makeDate(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 1);
  renderCalendar();
});
byId('go-today').addEventListener('click', () => {
  displayedMonth = monthStart(new Date());
  refreshDate();
  renderCalendar();
});
byId('check-button').addEventListener('click', () => saveChange(false));
byId('undo-button').addEventListener('click', () => {
  if (undoPending) saveChange(true);
  else {
    undoPending = true;
    byId('feedback').textContent = '今日の記録を取り消しますか？';
    render();
  }
});
byId('cancel-undo').addEventListener('click', () => {
  undoPending = false;
  byId('feedback').textContent = '';
  render();
});

function refreshDate() {
  const now = new Date();
  if (dateKey(now) !== dateKey(today)) {
    const wasCurrentMonth = dateKey(displayedMonth).slice(0, 7) === dateKey(today).slice(0, 7);
    today = now;
    if (wasCurrentMonth) displayedMonth = monthStart(now);
    undoPending = false;
    byId('feedback').textContent = '';
    render();
  }
}
window.addEventListener('storage', event => {
  if (event.key === STORAGE_KEY || event.key === null) {
    try {
      records = readRecords();
      storageAvailable = true;
      undoPending = false;
      byId('feedback').textContent = '';
      render();
    } catch {
      storageAvailable = false;
      render();
    }
  }
});
window.addEventListener('focus', refreshDate);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshDate(); });
setInterval(refreshDate, 30000);
render();

// Offline readiness is reported only after the service worker is active.
let offlineReady = false;
function updatePwaStatus() {
  const status = byId('pwa-status');
  status.textContent = !navigator.onLine
    ? (offlineReady ? 'オフラインで使用中' : 'オフラインです。接続時に再度お試しください。')
    : (offlineReady ? 'オフライン利用の準備完了' : '');
}
window.addEventListener('online', updatePwaStatus);
window.addEventListener('offline', updatePwaStatus);
if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
      // Check for a new complete shell when the app returns to the foreground.
      let lastUpdateCheck = Date.now();
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && navigator.onLine && Date.now() - lastUpdateCheck > 3600000) {
          lastUpdateCheck = Date.now();
          registration.update().catch(() => { /* Keep the installed shell offline. */ });
        }
      });
      await navigator.serviceWorker.ready;
      offlineReady = true;
      updatePwaStatus();
    } catch (error) {
      byId('pwa-status').textContent = 'オフライン機能を準備できませんでした。接続を確認してください。';
      console.warn('Offline support could not be enabled:', error);
    }
  });
}

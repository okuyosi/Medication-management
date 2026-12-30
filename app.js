'use strict';

const STORAGE_KEY = 'medication-journal-v1';
const byId = id => document.getElementById(id);
const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
const pad = n => String(n).padStart(2, '0');
const dateKey = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const makeDate = (year, month, day) => new Date(year, month, day, 12);
const monthStart = date => makeDate(date.getFullYear(), date.getMonth(), 1);
const dateFromKey = key => {
  const [year, month, day] = key.split('-').map(Number);
  return makeDate(year, month - 1, day);
};
const dateLabel = date => `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日（${weekdays[date.getDay()]}）`;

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
let editingKey = null;
let editorTrigger = null;
let toastTimer;
try { records = readRecords(); } catch { storageAvailable = false; }

function notify(message) {
  byId('feedback').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { byId('feedback').textContent = ''; }, 3500);
}

function renderCalendar() {
  const year = displayedMonth.getFullYear();
  const month = displayedMonth.getMonth();
  const offset = makeDate(year, month, 1).getDay();
  const last = makeDate(year, month + 1, 0).getDate();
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
    const recorded = Boolean(records[key]);
    const isToday = key === dateKey(today);
    const cell = document.createElement('div');
    cell.className = 'day';
    cell.setAttribute('role', 'cell');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = ['day-button', date.getMonth() !== month && 'outside',
      recorded && 'is-recorded', isToday && 'is-today'].filter(Boolean).join(' ');
    button.setAttribute('aria-label', `${dateLabel(date)}${isToday ? '、今日' : ''}、${recorded ? '服薬済み' : '未記録'}、編集`);
    if (isToday) button.setAttribute('aria-current', 'date');
    const number = document.createElement('span');
    number.className = 'day-number';
    number.textContent = date.getDate();
    button.append(number);
    button.addEventListener('click', () => openEditor(key, button));
    cell.append(button);
    row.append(cell);
  }
  byId('calendar-days').replaceChildren(fragment);
}

function render() {
  const done = Boolean(records[dateKey(today)]);
  const prefix = dateKey(today).slice(0, 7);
  byId('month-count').textContent = Object.keys(records).filter(day => day.startsWith(prefix)).length;
  byId('check-label').textContent = done ? '今日の記録を編集' : '今日の服薬を記録';
  byId('check-button').disabled = !storageAvailable;
  renderCalendar();
  if (!storageAvailable) notify('ブラウザの保存機能を利用できません。設定をご確認ください。');
}

function saveRecord(key, remove) {
  try {
    const latest = readRecords();
    if (remove) delete latest[key];
    else if (!latest[key]) {
      const date = dateFromKey(key);
      const now = new Date();
      date.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds());
      latest[key] = date.toISOString();
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(latest));
    records = latest;
    if (editingKey) displayedMonth = monthStart(dateFromKey(key));
    render();
    notify(remove ? '記録を取り消しました。' : '服薬を記録しました。');
    return true;
  } catch {
    const message = '保存できませんでした。ブラウザの保存設定をご確認ください。';
    if (editingKey) byId('editor-error').textContent = message;
    else notify(message);
    return false;
  }
}

function openEditor(key, trigger) {
  editingKey = key;
  editorTrigger = trigger;
  byId('editor-error').textContent = '';
  const recorded = Boolean(records[key]);
  byId('editor-title').textContent = dateLabel(dateFromKey(key));
  byId('editor-description').textContent = recorded
    ? 'この日は服薬済みです。記録を取り消せます。'
    : 'この日の服薬を記録できます。';
  byId('editor-save').textContent = recorded ? '記録を取り消す' : '服薬を記録する';
  byId('editor-save').disabled = !storageAvailable;
  byId('record-dialog').showModal();
}

byId('editor-save').addEventListener('click', () => {
  if (editingKey && saveRecord(editingKey, Boolean(records[editingKey]))) byId('record-dialog').close();
});
byId('editor-cancel').addEventListener('click', () => byId('record-dialog').close());
byId('record-dialog').addEventListener('close', () => {
  editingKey = null;
  if (editorTrigger && editorTrigger.isConnected) editorTrigger.focus();
  else byId('check-button').focus();
  editorTrigger = null;
});
byId('check-button').addEventListener('click', () => {
  refreshDate();
  const key = dateKey(today);
  if (records[key]) openEditor(key, byId('check-button'));
  else saveRecord(key, false);
});
byId('prev-month').addEventListener('click', () => {
  displayedMonth = makeDate(displayedMonth.getFullYear(), displayedMonth.getMonth() - 1, 1);
  renderCalendar();
});
byId('next-month').addEventListener('click', () => {
  displayedMonth = makeDate(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 1);
  renderCalendar();
});
byId('go-today').addEventListener('click', () => {
  refreshDate();
  displayedMonth = monthStart(today);
  renderCalendar();
});

function refreshDate() {
  const now = new Date();
  if (dateKey(now) !== dateKey(today)) {
    const wasCurrentMonth = dateKey(displayedMonth).slice(0, 7) === dateKey(today).slice(0, 7);
    today = now;
    if (wasCurrentMonth) displayedMonth = monthStart(now);
    render();
  }
}
window.addEventListener('storage', event => {
  if (event.key === STORAGE_KEY || event.key === null) {
    try {
      records = readRecords();
      storageAvailable = true;
      if (byId('record-dialog').open) byId('record-dialog').close();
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

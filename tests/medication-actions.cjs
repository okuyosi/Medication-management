// Exercise calendar editing in an isolated DOM/storage model.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
class Element {
  constructor() {
    this.listeners = {};
    this.children = [];
    this.textContent = '';
    this.isConnected = false;
  }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  setAttribute() {}
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  click() { if (!this.disabled) this.listeners.click?.(); }
  focus() {}
  showModal() { this.open = true; }
  close() { this.open = false; this.listeners.close?.(); }
}
const elements = new Map();
const element = id => {
  if (!elements.has(id)) elements.set(id, new Element());
  return elements.get(id);
};
const storage = new Map();
const context = {
  document: {
    getElementById: element,
    createElement: () => new Element(),
    createDocumentFragment: () => new Element(),
    addEventListener() {}
  },
  window: { addEventListener() {}, isSecureContext: false },
  navigator: { onLine: true },
  location: { protocol: 'http:' },
  localStorage: {
    getItem: key => storage.get(key) || null,
    setItem: (key, value) => storage.set(key, value)
  },
  setInterval() {}, setTimeout() {}, clearTimeout() {}, console
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8'), context);
const key = 'medication-journal-v1';
const records = () => JSON.parse(storage.get(key) || '{}');
element('check-button').click();
assert.equal(Object.keys(records()).length, 1);
assert.equal(element('month-count').textContent, 1);
const saved = storage.get(key);
element('check-button').click();
assert.equal(element('record-dialog').open, true);
element('editor-cancel').click();
assert.equal(storage.get(key), saved);
const today = new Date();
const dateKey = date => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'),
  String(date.getDate()).padStart(2, '0')].join('-');
const past = dateKey(new Date(today.getFullYear(), today.getMonth() - 1, 15));
const future = dateKey(new Date(today.getFullYear(), today.getMonth() + 1, 15));
for (const day of [past, future]) {
  context.openEditor(day, new Element());
  element('editor-save').click();
  assert.ok(records()[day]);
  context.openEditor(day, new Element());
  element('editor-save').click();
  assert.equal(records()[day], undefined);
}
context.openEditor(dateKey(today), new Element());
element('editor-save').click();
assert.equal(Object.keys(records()).length, 0);
const month = element('month-title').textContent;
element('next-month').click();
assert.notEqual(element('month-title').textContent, month);
element('go-today').click();
assert.equal(element('month-title').textContent, month);
console.log('Medication action tests passed.');

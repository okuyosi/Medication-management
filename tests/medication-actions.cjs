// Exercise the dashboard in an isolated DOM/storage model.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
class Element {
  constructor() {
    this.listeners = {};
    this.classList = { toggle() {} };
    this.textContent = '';
  }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  setAttribute() {}
  append() {}
  replaceChildren() {}
  click() { this.listeners.click(); }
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
  setInterval() {},
  console
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8'), context);
const key = 'medication-journal-v1';
assert.equal(element('check-button').disabled, false);
element('check-button').click();
assert.equal(element('check-button').disabled, true);
assert.equal(element('month-count').textContent, 1);
const saved = storage.get(key);
element('check-button').click();
assert.equal(storage.get(key), saved);
element('undo-button').click();
element('cancel-undo').click();
assert.equal(storage.get(key), saved);
element('undo-button').click();
element('undo-button').click();
assert.equal(Object.keys(JSON.parse(storage.get(key))).length, 0);
assert.equal(element('check-button').disabled, false);
const month = element('month-title').textContent;
element('next-month').click();
assert.notEqual(element('month-title').textContent, month);
element('go-today').click();
assert.equal(element('month-title').textContent, month);
console.log('Medication action tests passed.');

// Direction: content.css does the work, this only tells it which mode is active.
const applyMode = (mode) => {
  document.documentElement.dataset.rtlForClockify = mode;
};

// Dates: only the text on screen changes. Fields, pickers, charts and
// descriptions keep Clockify's own text.
const SKIP = [
  'input', 'textarea', 'select', 'script', 'style', 'svg', '[contenteditable]',
  '[data-cy="time-entry-description"]', '.daterangepicker', '.cl-datepickerrange',
  'single-date-picker2', 'input-single-date', 'datepicker-range', 'datepicker-single-with-list',
  'ui-date-picker', 'ui-date-input', 'app-forecasting-datepicker', 'app-date-format',
].join();
const changed = new WeakMap(); // text node -> { original, shown, titled }

let userJson, dateFormat;
const accountDateFormat = () => {
  const json = localStorage.getItem('user');
  if (json !== userJson) {
    userJson = json;
    try {
      dateFormat = JSON.parse(json)?.settings?.dateFormat;
    } catch {
      dateFormat = undefined;
    }
  }
  return dateFormat;
};

const forget = (node) => {
  const { original, titled } = changed.get(node);
  if (titled?.title === original.trim()) titled.removeAttribute('title');
  changed.delete(node);
};

const convert = (node) => {
  const before = changed.get(node);
  if (before) {
    if (node.data === before.shown) return;
    forget(node); // Clockify wrote a new value
  }
  const text = node.data.trim();
  if (!text || text.length > 60) return;
  const parent = node.parentElement;
  const result = toJalali(text, accountDateFormat());
  if (!result || !parent || parent.closest(SKIP)) return;

  const original = node.data;
  const shown = original.replace(text, result);
  const titled = parent.title ? null : parent;
  if (titled) titled.title = text;
  changed.set(node, { original, shown, titled });
  node.data = shown;
};

const restore = (node) => {
  const before = changed.get(node);
  if (!before) return;
  if (node.data === before.shown) node.data = before.original;
  forget(node);
};

const eachText = (root, fn) => {
  if (root.nodeType === Node.TEXT_NODE) return fn(root);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) fn(walker.currentNode);
};

const observer = new MutationObserver((records) => {
  for (const { type, target, addedNodes } of records) {
    if (type === 'characterData') eachText(target, convert);
    else for (const node of addedNodes) eachText(node, convert);
  }
});

const applyJalali = (on) => {
  observer.disconnect();
  if (on) observer.observe(document, { subtree: true, childList: true, characterData: true });
  eachText(document, on ? convert : restore);
};

chrome.storage.local.get(DEFAULTS).then(({ mode, jalali }) => {
  applyMode(mode);
  if (jalali) applyJalali(true);
});
chrome.storage.onChanged.addListener(({ mode, jalali }) => {
  if (mode) applyMode(mode.newValue);
  if (jalali) applyJalali(jalali.newValue);
});

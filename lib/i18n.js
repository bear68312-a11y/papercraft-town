import { localeRows } from './locale-text.js';

const languages = new Map([['zh-Hant', '繁體中文'], ['en', 'English'], ['ja', '日本語']]);
const key = 'papercraft-town-language';
const rows = new Map(localeRows.trim().split('\n').map((line) => {
  const [source, en, ja] = line.trim().split('|');
  return [source, { en, ja }];
}));
// 具名參數保留玩家姓名與數值，詞條可以依語序交換位置。
const templates = [...rows].filter(([source]) => /\{\w+\}/.test(source)).map(([source, row]) => {
  const parts = source.split(/\{(\w+)\}/);
  const parameters = parts.filter((_, i) => i % 2);
  const pattern = parts.map((part, i) => i % 2 ? '(.+?)' : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('');
  return [new RegExp(`^${pattern}$`), parameters, row];
});

let language = 'zh-Hant';
try {
  const saved = localStorage.getItem(key);
  if (languages.has(saved)) language = saved;
} catch {}
document.documentElement.lang = language;
document.title = t('紙雕異世界小鎮');

export function getLanguage() {
  return language;
}

export function setLanguage(value) {
  if (!languages.has(value)) return;
  language = value;
  document.documentElement.lang = value;
  document.title = t('紙雕異世界小鎮');
  try { localStorage.setItem(key, value); } catch {}
}

export function languageSelect() {
  const options = [...languages].map(([code, name]) =>
    `<option value="${code}" lang="${code}"${language === code ? ' selected' : ''}>${name}</option>`);
  return `<label class="paper-language"><span>語言</span> <select data-language>${options.join('')}</select></label>`;
}

export function t(value) {
  if (language === 'zh-Hant' || typeof value !== 'string' || !/[\u3400-\u9fff]/.test(value)) return value;
  const exact = rows.get(value.trim())?.[language];
  if (exact) return value.replace(value.trim(), () => exact);
  const parts = value.match(/^([^\u3400-\u9fff\w]*?)([\u3400-\u9fff][\s\S]*?)(\s*)$/);
  const source = parts?.[2] ?? value;
  const direct = rows.get(source)?.[language];
  if (direct) return (parts?.[1] ?? '') + direct + (parts?.[3] ?? '');
  for (const [pattern, parameters, row] of templates) {
    const match = pattern.exec(value.trim());
    if (!match || !row[language]) continue;
    return value.replace(value.trim(), () => row[language].replace(/\{(\w+)\}/g, (_, name) => {
      const input = match[parameters.indexOf(name) + 1];
      return name === 'player' ? input : (input === value.trim() ? input : t(input));
    }));
  }
  const day = source.match(/^第 (\d+) 天 (.+)$/);
  if (day) return language === 'en' ? `Day ${day[1]} ${day[2]}` : `${day[1]}日目 ${day[2]}`;
  const binding = source.match(/^(.+?)　(.+)$/);
  if (binding && rows.get(binding[1])?.[language]) {
    const hint = rows.get(binding[2])?.[language] ?? binding[2];
    return `${rows.get(binding[1])[language]}　${hint}`;
  }
  const action = source.match(/^(進入|離開)\s*(.+)$/) ?? source.match(/^和\s*(.+?)\s*說話$/);
  if (!action) return value;
  const target = t(action[2] ?? action[1]);
  const phrase = action[2]
    ? (language === 'en'
      ? `${action[1] === '進入' ? 'Enter' : 'Leave'} ${target}`
      : `${target}${action[1] === '進入' ? 'に入る' : 'を出る'}`)
    : (language === 'en' ? `Talk to ${target}` : `${target}と話す`);
  return (parts?.[1] ?? '') + phrase + (parts?.[3] ?? '');
}

const markup = new WeakMap();
export function setMarkup(el, html) {
  if (!el || markup.get(el) === html) return;
  markup.set(el, html);
  el.innerHTML = html;
}

const attributes = ['title', 'alt', 'placeholder', 'aria-label'];
const ignored = 'script, style, select, textarea, [contenteditable], [data-no-i18n], .pc-talk .txt';

export function watchLanguage(root) {
  if (language === 'zh-Hant') return () => {};
  const localizeText = (node) => {
    if (!node.parentElement || node.parentElement.closest(ignored)) return;
    const translated = t(node.data);
    if (translated !== node.data) node.data = translated;
  };
  const localizeAttrs = (el) => {
    for (const attr of attributes) {
      const current = el.getAttribute(attr);
      const translated = t(current);
      if (translated !== current) el.setAttribute(attr, translated);
    }
  };
  const localizeTree = (node) => {
    if (node.nodeType === Node.TEXT_NODE) localizeText(node);
    if (node.nodeType !== Node.ELEMENT_NODE || node.closest(ignored)) return;
    localizeAttrs(node);
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const child = walker.currentNode;
      if (child.nodeType === Node.TEXT_NODE) localizeText(child);
      else if (!child.closest(ignored)) localizeAttrs(child);
    }
  };
  localizeTree(root);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (!root.contains(record.target)) continue;
      if (record.type === 'characterData') localizeText(record.target);
      else if (record.type === 'attributes') {
        if (!record.target.closest(ignored)) localizeAttrs(record.target);
      } else for (const node of record.addedNodes) {
        if (root.contains(node)) localizeTree(node);
      }
    }
  });
  observer.observe(root, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: attributes });
  return () => observer.disconnect();
}

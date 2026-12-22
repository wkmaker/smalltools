/**
 * FaqSection 靜態輸出契約：收合時答案與延伸閱讀連結仍要留在 HTML（以 hidden 隱藏），
 * 搜尋引擎不會點開手風琴，條件渲染會讓內容只存在 JS 裡。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function loadFaqSection() {
  const source = readFileSync(new URL('../../app/components/FaqSection.tsx', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const styles = new Proxy({}, { get: (_, key) => (key === '__esModule' ? false : String(key)) });
  const exportsObject = {};
  const localRequire = (id) => (id.endsWith('.module.css') ? styles : require(id));
  new Function('require', 'exports', outputText)(localRequire, exportsObject);
  return exportsObject.default;
}

const FaqSection = loadFaqSection();
const items = [
  { q: '第一題', a: '第一題答案' },
  { q: '第二題', a: '第二題答案\n\n延伸閱讀：[攻略文](https://www.cjkuo.net/example/)' },
];
const render = (props) => renderToStaticMarkup(React.createElement(FaqSection, { items, ...props }));

test('FaqSection: 預設收合時，所有答案與連結仍輸出到 HTML', () => {
  const html = render({});
  assert.match(html, /第一題答案/);
  assert.match(html, /第二題答案/);
  assert.match(html, /<a href="https:\/\/www\.cjkuo\.net\/example\/"[^>]*>攻略文<\/a>/);
});

test('FaqSection: 預設收合時，問答列表以 hidden 隱藏', () => {
  assert.match(render({}), /<div[^>]*class="faqList"[^>]*hidden=""/);
});

test('FaqSection: 展開時列表可見，只有第一題的答案顯示', () => {
  const html = render({ defaultExpanded: true });
  assert.doesNotMatch(html, /<div[^>]*class="faqList"[^>]*hidden=""/);
  const answers = html.match(/<div[^>]*class="faqAnswer"[^>]*>/g);
  assert.deepEqual(answers.map((tag) => tag.includes('hidden=""')), [false, true]);
});

test('FaqSection: 樣式表讓 hidden 優先於 display 設定', () => {
  const css = readFileSync(new URL('../../app/components/FaqSection.module.css', import.meta.url), 'utf8');
  assert.match(css, /\.faqList\[hidden\],\s*\.faqAnswer\[hidden\]\s*\{\s*display:\s*none;/);
});

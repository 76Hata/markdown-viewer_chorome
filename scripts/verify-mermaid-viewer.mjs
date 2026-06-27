/**
 * Headless Chromium verification for viewer.html Mermaid persistence
 * after Toolbar/ThemeManager initialization.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const viewerUrl = `file://${path.join(root, 'viewer.html')}`;
const testMd = fs.readFileSync(
  path.join(root, 'tests/test-files/test-mermaid.md'),
  'utf8'
);

const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium-browser',
  headless: true,
});
const page = await browser.newPage();

page.on('console', msg => {
  if (msg.type() === 'error') {
    console.log(`[browser error]`, msg.text());
  }
});

await page.goto(viewerUrl);

await page.evaluate(async content => {
  const welcomeArea = document.getElementById('welcome-area');
  const container = document.getElementById('container');
  const markdownContent = document.getElementById('markdown-content');
  welcomeArea.style.display = 'none';
  container.style.display = 'block';
  document.body.dataset.originalMarkdown = content;

  if (typeof window.updateMarkdownPreview === 'function') {
    await window.updateMarkdownPreview(content);
  }

  if (typeof Toolbar !== 'undefined') {
    window.markdownViewerToolbar = new Toolbar();
  }
}, testMd);

await page.waitForTimeout(400);

const result = await page.evaluate(() => {
  const elements = Array.from(document.querySelectorAll('.mermaid'));
  return elements.map((el, i) => ({
    index: i,
    hasSvg: el.querySelector('svg') !== null,
    innerLen: el.innerHTML.length,
    viewBox: el.querySelector('svg')?.getAttribute('viewBox') || null,
  }));
});

console.log(JSON.stringify(result, null, 2));

const failed = result.filter(r => !r.hasSvg || r.innerLen < 50);
if (failed.length) {
  console.error('FAILED: mermaid diagrams missing SVG after Toolbar init');
  process.exit(1);
}

console.log('PASS: all mermaid diagrams retained SVG after Toolbar init');
await browser.close();

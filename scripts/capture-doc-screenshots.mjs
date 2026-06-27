#!/usr/bin/env node
/**
 * doc/images/demo-ui.html からユーザーガイド用スクリーンショットを生成する
 */
import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const demoHtml = path.join(root, 'doc/images/demo-ui.html');
const outDir = path.join(root, 'doc/images');

const scenes = [
  { id: 'scene-toolbar', file: '01-toolbar.png' },
  { id: 'scene-viewer', file: '02-viewer-with-toc.png' },
  { id: 'scene-settings', file: '03-settings-toolbar-config.png' },
  { id: 'scene-setup', file: '04-file-access-setup.png' },
  { id: 'scene-edit', file: '05-edit-mode.png' },
];

async function main() {
  if (!fs.existsSync(demoHtml)) {
    console.error('demo-ui.html not found:', demoHtml);
    process.exit(1);
  }

  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  await page.goto(`file://${demoHtml}`);

  for (const scene of scenes) {
    const el = page.locator(`#${scene.id}`);
    await el.waitFor({ state: 'visible' });
    await el.screenshot({ path: path.join(outDir, scene.file) });
    console.log('saved:', scene.file);
  }

  await browser.close();
  console.log('done');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

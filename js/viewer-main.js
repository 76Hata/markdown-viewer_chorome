/**
 * viewer-main.js - ファイル選択ビューアのメインスクリプト
 *
 * viewer.html（Extension Page）専用。
 * input[type=file] で選択した Markdown ファイルを表示する。
 * content.jsと同一のモジュール群（Toolbar, TOC, テーマ等）を使ってレンダリングする。
 */

(function () {
  'use strict';

  const fileInput = document.getElementById('file-input');
  const welcomeArea = document.getElementById('welcome-area');
  const container = document.getElementById('container');
  const markdownContent = document.getElementById('markdown-content');

  let mermaidInitialized = false;
  let featuresInitialized = false;
  const FEATURE_INIT_DELAY_MS = 100;

  function initMermaid() {
    if (mermaidInitialized || typeof mermaid === 'undefined') {
      return;
    }
    mermaid.initialize({
      startOnLoad: false,
      theme: 'default',
      securityLevel: 'loose',
    });
    mermaidInitialized = true;
  }

  async function renderMermaidDiagrams() {
    if (!window.MermaidRender) {
      console.error('MermaidRender module is not loaded');
      return;
    }

    initMermaid();
    await window.MermaidRender.renderMermaidElements(markdownContent);
  }

  async function applyMarkdown(text, filename) {
    if (typeof marked === 'undefined') {
      markdownContent.textContent = 'marked.js が読み込まれていません';
      return;
    }

    marked.setOptions({ breaks: true, gfm: true });
    markdownContent.innerHTML = marked.parse(text);
    document.title = filename + ' - Markdown Viewer';
    document.body.dataset.originalMarkdown = text;

    await renderMermaidDiagrams();

    if (typeof TaskListStyler !== 'undefined') {
      try {
        new TaskListStyler();
      } catch {
        // Optional enhancement failed; Markdown rendering should continue.
      }
    }
    if (window.SyntaxHighlighter) {
      try {
        window.SyntaxHighlighter.highlightAll();
        window.SyntaxHighlighter.addCopyButtons();
      } catch {
        // Optional enhancement failed; Markdown rendering should continue.
      }
    }
    if (typeof ImageLightbox !== 'undefined') {
      try {
        new ImageLightbox();
      } catch {
        // Optional enhancement failed; Markdown rendering should continue.
      }
    }
    if (typeof MermaidLightbox !== 'undefined') {
      try {
        new MermaidLightbox();
      } catch {
        // Optional enhancement failed; Markdown rendering should continue.
      }
    }
    if (typeof HeadingAnchors !== 'undefined') {
      try {
        new HeadingAnchors();
      } catch {
        // Optional enhancement failed; Markdown rendering should continue.
      }
    }
    if (window.markdownViewerToolbar?.refreshAfterMarkdownUpdate) {
      window.markdownViewerToolbar.refreshAfterMarkdownUpdate();
    }
  }

  function initFeatures() {
    if (featuresInitialized) {
      if (window.markdownViewerToolbar?.refreshAfterMarkdownUpdate) {
        window.markdownViewerToolbar.refreshAfterMarkdownUpdate();
      }
      return;
    }
    if (typeof BackToTop !== 'undefined') {
      try {
        new BackToTop();
      } catch {
        // Optional enhancement failed; viewer startup should continue.
      }
    }
    if (typeof window.Toolbar !== 'undefined') {
      try {
        window.markdownViewerToolbar = new window.Toolbar();
      } catch (e) {
        console.error('Toolbar init error:', e);
      }
    }
    featuresInitialized = true;
  }

  async function showFile(text, filename) {
    welcomeArea.style.display = 'none';
    container.style.display = 'block';

    await applyMarkdown(text, filename);
    setTimeout(initFeatures, FEATURE_INIT_DELAY_MS);
  }

  window.updateMarkdownPreview = async function (markdown) {
    const filename =
      document.title.replace(/ - Markdown Viewer$/, '') || 'document.md';
    await applyMarkdown(markdown, filename);
  };

  fileInput.addEventListener('change', async function (e) {
    const file = e.target.files[0];
    if (!file) {
      return;
    }

    try {
      const text = await file.text();
      await showFile(text, file.name);
    } catch (err) {
      console.error('File read error:', err);
      welcomeArea.style.display = 'none';
      container.style.display = 'block';
      markdownContent.innerHTML =
        '<div style="color:#dc3545;padding:20px;">' +
        '<strong>エラー</strong><br>' +
        'ファイルの読み込みに失敗しました: ' +
        err.message +
        '</div>';
    }

    fileInput.value = '';
  });

  fileInput.click();
})();

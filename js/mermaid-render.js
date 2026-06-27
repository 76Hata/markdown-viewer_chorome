/**
 * Shared Mermaid rendering helpers for viewer.html and ThemeManager.
 */
(function () {
  'use strict';

  let renderSequence = 0;

  function getRenderedMermaidSvg(renderResult) {
    if (typeof renderResult === 'string' && renderResult.includes('<svg')) {
      return renderResult;
    }
    if (renderResult && typeof renderResult.svg === 'string') {
      return renderResult.svg;
    }
    throw new Error('MermaidのSVG出力を取得できませんでした');
  }

  function createMermaidRenderContainer() {
    const renderContainer = document.createElement('div');
    renderContainer.setAttribute('aria-hidden', 'true');
    Object.assign(renderContainer.style, {
      position: 'absolute',
      left: '-10000px',
      top: '0',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      pointerEvents: 'none',
    });
    document.body.appendChild(renderContainer);
    return renderContainer;
  }

  async function waitForNextFrame() {
    return new Promise(resolve => {
      const schedule =
        typeof window.requestAnimationFrame === 'function'
          ? window.requestAnimationFrame.bind(window)
          : callback => window.setTimeout(callback, 0);

      schedule(() => {
        schedule(resolve);
      });
    });
  }

  async function renderMermaidToSvg(id, source) {
    if (typeof mermaid === 'undefined') {
      throw new Error('mermaid.js が読み込まれていません');
    }

    const renderContainer = createMermaidRenderContainer();
    try {
      const result = await mermaid.render(id, source, renderContainer);
      return getRenderedMermaidSvg(result);
    } finally {
      renderContainer.remove();
    }
  }

  function showMermaidError(element, err) {
    const errorPre = document.createElement('pre');
    errorPre.className = 'mermaid-error';
    errorPre.textContent =
      'Mermaidエラー: ' + (err && err.message ? err.message : String(err));
    element.replaceChildren(errorPre);
  }

  function applyMermaidSvg(element, svg, previousHtml) {
    if (svg && svg.includes('<svg')) {
      element.innerHTML = svg;
      return true;
    }

    if (previousHtml && previousHtml.includes('<svg')) {
      return false;
    }

    element.innerHTML = svg || '';
    return Boolean(svg);
  }

  async function renderMermaidElements(container) {
    const root = container || document;
    const blocks = root.querySelectorAll(
      'code.language-mermaid, code.lang-mermaid, pre code.language-mermaid, pre code.lang-mermaid'
    );

    blocks.forEach(function (block) {
      const pre = block.closest('pre') || block;
      const code = (block.textContent || '').trim();
      const div = document.createElement('div');
      div.className = 'mermaid';
      div.dataset.mermaidCode = encodeURIComponent(code);
      div.textContent = code;
      pre.replaceWith(div);
    });

    const divs = root.querySelectorAll('.mermaid');
    if (typeof mermaid === 'undefined') {
      divs.forEach(function (element) {
        showMermaidError(element, new Error('mermaid.js が読み込まれていません'));
      });
      return;
    }

    await waitForNextFrame();

    for (let i = 0; i < divs.length; i++) {
      const element = divs[i];
      const previousHtml = element.innerHTML;
      try {
        const source = element.dataset.mermaidCode
          ? decodeURIComponent(element.dataset.mermaidCode)
          : (element.textContent || '').trim();
        const id = 'mermaid-shared-' + Date.now() + '-' + renderSequence++;
        const svg = await renderMermaidToSvg(id, source);
        applyMermaidSvg(element, svg, previousHtml);
      } catch (err) {
        console.warn('Mermaid render error:', err);
        if (!previousHtml || !previousHtml.includes('<svg')) {
          showMermaidError(element, err);
        }
      }
    }
  }

  window.MermaidRender = {
    getRenderedMermaidSvg,
    createMermaidRenderContainer,
    waitForNextFrame,
    renderMermaidToSvg,
    showMermaidError,
    applyMermaidSvg,
    renderMermaidElements,
  };
})();

import fs from 'fs';
import path from 'path';

describe('viewer-main Mermaid rendering', () => {
  const waitForViewerRender = async () => {
    await Promise.resolve();
    await Promise.resolve();
    await new Promise(resolve => setTimeout(resolve, 0));
    await new Promise(resolve => setTimeout(resolve, 0));
    await Promise.resolve();
  };

  const loadViewerMain = () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'js', 'viewer-main.js'),
      'utf8'
    );
    const script = new Function(source);
    script();
  };

  beforeEach(() => {
    window.requestAnimationFrame = ((callback: FrameRequestCallback) =>
      window.setTimeout(
        () => callback(Date.now()),
        0
      )) as typeof window.requestAnimationFrame;

    document.body.innerHTML = `
      <input id="file-input" type="file">
      <div id="welcome-area"></div>
      <div id="container" style="display:none;">
        <div id="markdown-content"></div>
      </div>
    `;

    (global.marked.parse as jest.Mock).mockReturnValue(`
      <h1>Test</h1>
      <pre><code class="language-mermaid">flowchart TD
  A["開始"] --> B["終了"]</code></pre>
    `);
    (global.mermaid.render as jest.Mock).mockResolvedValue({
      svg: '<svg role="img"><text>diagram</text></svg>',
    });
  });

  test('renders Mermaid code blocks to SVG and preserves original source', async () => {
    loadViewerMain();

    const input = document.getElementById('file-input') as HTMLInputElement;
    const file = {
      name: 'diagram.md',
      text: jest.fn().mockResolvedValue('```mermaid\nflowchart TD\n```'),
    };

    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [file],
    });

    input.dispatchEvent(new Event('change'));
    await waitForViewerRender();

    const mermaidElement = document.querySelector('.mermaid') as HTMLElement;

    expect(global.marked.parse).toHaveBeenCalled();
    expect(global.mermaid.render).toHaveBeenCalledWith(
      expect.stringMatching(/^mermaid-shared-\d+-0$/),
      'flowchart TD\n  A["開始"] --> B["終了"]',
      expect.any(HTMLElement)
    );
    expect((global.mermaid.render as jest.Mock).mock.calls[0][2]).not.toBe(
      mermaidElement
    );
    expect(global.mermaid.run).not.toHaveBeenCalled();
    expect(mermaidElement.innerHTML).toContain('<svg');
    expect(
      document.querySelector('[aria-hidden="true"]')?.innerHTML || ''
    ).toBe('');
    expect(decodeURIComponent(mermaidElement.dataset.mermaidCode || '')).toBe(
      'flowchart TD\n  A["開始"] --> B["終了"]'
    );
  });

  test('does not blank the visible Mermaid element while render is pending', async () => {
    let resolveRender: (value: { svg: string }) => void = () => {};
    (global.mermaid.render as jest.Mock).mockImplementation(
      (_id: string, _source: string, renderContainer: HTMLElement) => {
        renderContainer.innerHTML = '';
        return new Promise(resolve => {
          resolveRender = resolve;
        });
      }
    );

    loadViewerMain();

    const input = document.getElementById('file-input') as HTMLInputElement;
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [
        {
          name: 'slow.md',
          text: jest.fn().mockResolvedValue('```mermaid\nflowchart TD\n```'),
        },
      ],
    });

    input.dispatchEvent(new Event('change'));
    await Promise.resolve();
    await Promise.resolve();
    await new Promise(resolve => setTimeout(resolve, 0));
    await new Promise(resolve => setTimeout(resolve, 0));

    const mermaidElement = document.querySelector('.mermaid') as HTMLElement;
    expect(mermaidElement.textContent).toContain('flowchart TD');
    expect(mermaidElement.innerHTML).not.toBe('');

    resolveRender({ svg: '<svg role="img"><text>slow-diagram</text></svg>' });
    await waitForViewerRender();

    expect(mermaidElement.innerHTML).toContain('slow-diagram');
    expect(document.querySelectorAll('[aria-hidden="true"]').length).toBe(0);
  });

  test('shows a readable Mermaid error instead of an empty diagram box', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    (global.mermaid.render as jest.Mock).mockRejectedValueOnce(
      new Error('Parse failed')
    );

    loadViewerMain();

    const input = document.getElementById('file-input') as HTMLInputElement;
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [
        {
          name: 'broken.md',
          text: jest.fn().mockResolvedValue('```mermaid\nbroken\n```'),
        },
      ],
    });

    input.dispatchEvent(new Event('change'));
    await waitForViewerRender();

    expect(document.querySelector('.mermaid-error')?.textContent).toContain(
      'Mermaidエラー: Parse failed'
    );
    warnSpy.mockRestore();
  });

  test('accepts Mermaid render results returned as a raw SVG string', async () => {
    (global.mermaid.render as jest.Mock).mockResolvedValueOnce(
      '<svg role="img"><text>legacy-result</text></svg>'
    );

    loadViewerMain();

    const input = document.getElementById('file-input') as HTMLInputElement;
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [
        {
          name: 'legacy.md',
          text: jest.fn().mockResolvedValue('```mermaid\nflowchart TD\n```'),
        },
      ],
    });

    input.dispatchEvent(new Event('change'));
    await waitForViewerRender();

    expect(document.querySelector('.mermaid')?.innerHTML).toContain(
      'legacy-result'
    );
  });

  test('shows a readable error when mermaid.js is not loaded', async () => {
    const originalMermaid = global.mermaid;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    delete (global as any).mermaid;

    try {
      loadViewerMain();

      const input = document.getElementById('file-input') as HTMLInputElement;
      Object.defineProperty(input, 'files', {
        configurable: true,
        value: [
          {
            name: 'missing-library.md',
            text: jest.fn().mockResolvedValue('```mermaid\nflowchart TD\n```'),
          },
        ],
      });

      input.dispatchEvent(new Event('change'));
      await waitForViewerRender();

      expect(document.querySelector('.mermaid-error')?.textContent).toContain(
        'mermaid.js が読み込まれていません'
      );
      expect(document.querySelector('code.language-mermaid')).toBeNull();
    } finally {
      global.mermaid = originalMermaid;
    }
  });
});

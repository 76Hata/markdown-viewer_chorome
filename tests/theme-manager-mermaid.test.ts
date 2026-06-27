import fs from 'fs';
import path from 'path';

describe('ThemeManager Mermaid rerendering', () => {
  const loadThemeManager = () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'js', 'theme-manager.js'),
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
    (chrome.storage.sync.get as jest.Mock).mockResolvedValue({});
    (chrome.storage.sync.set as jest.Mock).mockResolvedValue(undefined);
  });

  test('does not rerender when mermaid theme is unchanged', async () => {
    loadThemeManager();

    document.body.innerHTML = `
      <div id="markdown-content">
        <div class="mermaid" data-mermaid-code="flowchart%20TD">
          <svg><text>stable diagram</text></svg>
        </div>
      </div>
    `;

    const manager = new (window as any).ThemeManager();
    await manager.init();
    (global.mermaid.render as jest.Mock).mockClear();

    await manager.applyMermaidTheme('default');

    expect(global.mermaid.render).not.toHaveBeenCalled();
    expect(document.querySelector('.mermaid')?.innerHTML).toContain(
      'stable diagram'
    );
  });

  test('rerenders through a temporary container without clearing the visible diagram first', async () => {
    loadThemeManager();

    document.body.innerHTML = `
      <div id="markdown-content">
        <div class="mermaid" data-mermaid-code="flowchart%20TD%0A%20%20A%20--%3E%20B">
          <svg><text>existing diagram</text></svg>
        </div>
      </div>
    `;

    let resolveRender: (value: string) => void = () => {};
    (global.mermaid.render as jest.Mock).mockImplementation(
      (_id: string, _source: string, renderContainer: HTMLElement) => {
        renderContainer.innerHTML = '';
        return new Promise(resolve => {
          resolveRender = resolve;
        });
      }
    );

    const manager = new (window as any).ThemeManager();
    const rerenderPromise = manager.rerenderMermaidDiagrams();

    await Promise.resolve();
    await new Promise(resolve => setTimeout(resolve, 0));
    await new Promise(resolve => setTimeout(resolve, 0));

    const mermaidElement = document.querySelector('.mermaid') as HTMLElement;
    expect(mermaidElement.innerHTML).toContain('existing diagram');
    expect((global.mermaid.render as jest.Mock).mock.calls[0][2]).not.toBe(
      mermaidElement
    );

    resolveRender('<svg><text>updated diagram</text></svg>');
    await rerenderPromise;

    expect(mermaidElement.innerHTML).toContain('updated diagram');
  });
});

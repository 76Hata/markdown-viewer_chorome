/**
 * SearchEngine 編集/プレビュー別検索テスト
 */

// eslint-disable-next-line @typescript-eslint/no-require-imports
require('../js/search-engine.js');

declare const SearchEngine: new () => {
  activeTarget: 'preview' | 'editor';
  currentQuery: string;
  currentResults: Array<{ index: number; length: number; text?: string }>;
  currentIndex: number;
  isVisible: boolean;
  setEditModeActive: (active: boolean) => void;
  setActiveTarget: (
    target: 'preview' | 'editor',
    options?: { rerunSearch?: boolean }
  ) => void;
  performSearch: (query: string) => void;
  show: () => void;
  hide: () => void;
  navigateResults: (direction: 'next' | 'prev') => void;
  refreshPreviewSearchIfActive: () => void;
  destroy: () => void;
};

describe('SearchEngine dual target search', () => {
  let searchEngine: InstanceType<typeof SearchEngine>;

  beforeEach(() => {
    document.body.innerHTML = `
      <div id="container">
        <div id="edit-view-container" class="edit-view-container active">
          <div class="edit-pane edit-code-pane">
            <textarea id="markdown-editor-input">Hello editor world</textarea>
          </div>
          <div class="edit-pane edit-preview-pane">
            <div id="markdown-content"><p>Hello preview world</p></div>
          </div>
        </div>
      </div>
    `;
    document.body.classList.add('edit-mode-active');
    searchEngine = new SearchEngine();
    searchEngine.setEditModeActive(true);
  });

  afterEach(() => {
    searchEngine.hide();
    searchEngine.destroy();
    document.body.innerHTML = '';
    document.body.classList.remove('edit-mode-active');
  });

  test('編集モードで検索対象切替UIが表示される', () => {
    searchEngine.show();
    const targets = document.querySelector('.search-targets') as HTMLElement;
    expect(targets.hidden).toBe(false);
  });

  test('プレビュー検索でハイライトが付く', () => {
    searchEngine.setActiveTarget('preview');
    searchEngine.performSearch('preview');
    expect(document.querySelectorAll('.search-highlight').length).toBeGreaterThan(
      0
    );
  });

  test('編集検索でtextarea内の一致が選択される', () => {
    const textarea = document.getElementById(
      'markdown-editor-input'
    ) as HTMLTextAreaElement;

    searchEngine.setActiveTarget('editor');
    searchEngine.performSearch('editor');

    expect(searchEngine.currentResults.length).toBe(1);
    expect(textarea.selectionStart).toBe(6);
    expect(textarea.selectionEnd).toBe(12);
  });

  test('検索対象ごとにクエリが独立して保持される', () => {
    searchEngine.setActiveTarget('preview', { rerunSearch: false });
    searchEngine.performSearch('preview');

    searchEngine.setActiveTarget('editor', { rerunSearch: false });
    searchEngine.performSearch('editor');

    searchEngine.setActiveTarget('preview', { rerunSearch: false });
    const input = document.querySelector('.search-input') as HTMLInputElement;
    expect(input.value).toBe('preview');
    expect(searchEngine.currentResults.length).toBe(1);
  });

  test('編集検索結果を次へ移動できる', () => {
    const textarea = document.getElementById(
      'markdown-editor-input'
    ) as HTMLTextAreaElement;
    textarea.value = 'test test test';

    searchEngine.setActiveTarget('editor');
    searchEngine.performSearch('test');
    expect(searchEngine.currentResults.length).toBe(3);

    searchEngine.navigateResults('next');
    expect(textarea.selectionStart).toBe(5);
  });
});

export {};

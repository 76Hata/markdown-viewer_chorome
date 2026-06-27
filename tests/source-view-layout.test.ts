/**
 * ソース表示レイアウトのテスト
 */

require('../js/toolbar.js');

describe('Source View Layout', () => {
  beforeEach(() => {
    (window as any).SIZES = { MARGIN_LARGE: 20 };
  });

  const createToolbar = () => {
    const Toolbar = (window as any).Toolbar;
    const toolbar = Object.create(Toolbar.prototype);
    toolbar.toolbarElement = document.createElement('div');
    toolbar.toolbarElement.className = 'main-toolbar';
    toolbar.toolbarElement.getBoundingClientRect = jest.fn(() => ({
      bottom: 70,
      height: 50,
      left: 0,
      right: 200,
      top: 20,
      width: 200,
      x: 0,
      y: 20,
      toJSON: jest.fn(),
    }));
    toolbar.container = document.body;
    toolbar._editUpdateSequence = 0;
    toolbar._editUpdateTimer = null;
    document.body.appendChild(toolbar.toolbarElement);
    return toolbar;
  };

  test('目次補正後の左右余白と最大幅をソース表示へ反映する', () => {
    const toolbar = createToolbar();
    const contentEl = document.createElement('div');
    const sourceEl = document.createElement('pre');

    toolbar.tocGenerator = {
      adjustContentMargin: jest.fn(() => {
        contentEl.style.marginLeft = 'calc(250px + 20px)';
        contentEl.style.marginRight = '20px';
      }),
    };

    toolbar.syncSourceViewLayout(contentEl, sourceEl);

    expect(toolbar.tocGenerator.adjustContentMargin).toHaveBeenCalled();
    expect(sourceEl.style.marginLeft).toBe('calc(270px)');
    expect(sourceEl.style.marginRight).toBe('20px');
    expect(sourceEl.style.width).toBe('auto');
    expect(sourceEl.style.maxWidth).toBe(
      'calc(100vw - (calc(270px)) - (20px) - 40px)'
    );
  });

  test('本文に上余白がない場合はフォールバックで0pxを使用する', () => {
    const toolbar = createToolbar();
    const contentEl = document.createElement('div');
    const sourceEl = document.createElement('pre');

    toolbar.syncSourceViewLayout(contentEl, sourceEl);

    expect(sourceEl.style.marginTop).toBe('0px');
  });

  test('本文の上余白が設定済みの場合はその値を優先する', () => {
    const toolbar = createToolbar();
    const contentEl = document.createElement('div');
    const sourceEl = document.createElement('pre');
    contentEl.style.marginTop = '12px';

    toolbar.syncSourceViewLayout(contentEl, sourceEl);

    expect(sourceEl.style.marginTop).toBe('12px');
  });

  test('編集モードを開くとコード編集とプレビューの2ペイン表示になる', () => {
    const toolbar = createToolbar();
    document.body.dataset.originalMarkdown = '# Before';
    document.body.innerHTML += `
      <div id="container">
        <div id="markdown-content"><h1>Before</h1></div>
      </div>
    `;

    toolbar.openEditView();

    const editEl = document.getElementById('edit-view-container');
    const editorEl = document.getElementById(
      'markdown-editor-input'
    ) as HTMLTextAreaElement;

    expect(editEl?.classList.contains('active')).toBe(true);
    expect(editorEl.value).toBe('# Before');
    expect(editEl?.querySelector('#markdown-content')).not.toBeNull();
    expect(
      document
        .getElementById('markdown-content')
        ?.classList.contains('edit-preview-content')
    ).toBe(true);
  });

  test('コード編集の入力はプレビュー更新APIへ連携する', async () => {
    jest.useFakeTimers();
    const toolbar = createToolbar();
    const updateMarkdownPreview = jest.fn().mockResolvedValue(undefined);
    (window as any).updateMarkdownPreview = updateMarkdownPreview;
    document.body.dataset.originalMarkdown = '# Before';
    document.body.innerHTML += `
      <div id="container">
        <div id="markdown-content"><h1>Before</h1></div>
      </div>
    `;

    toolbar.openEditView();
    const editorEl = document.getElementById(
      'markdown-editor-input'
    ) as HTMLTextAreaElement;
    editorEl.value = '# After';
    editorEl.dispatchEvent(new Event('input'));

    expect(document.body.dataset.originalMarkdown).toBe('# After');
    expect(updateMarkdownPreview).not.toHaveBeenCalled();

    jest.runOnlyPendingTimers();
    await Promise.resolve();

    expect(updateMarkdownPreview).toHaveBeenCalledWith('# After');
    jest.useRealTimers();
  });

  test('保存ボタンは現在のMarkdownをダウンロード保存する', async () => {
    jest.useFakeTimers();
    const toolbar = createToolbar();
    document.body.dataset.originalMarkdown = '# Before';
    toolbar.toolbarElement.innerHTML = '<button id="save-markdown-btn"></button>';

    if (!URL.createObjectURL) {
      Object.defineProperty(URL, 'createObjectURL', {
        value: jest.fn(),
        writable: true,
      });
    }
    if (!URL.revokeObjectURL) {
      Object.defineProperty(URL, 'revokeObjectURL', {
        value: jest.fn(),
        writable: true,
      });
    }

    const createObjectURL = jest
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:markdown');
    const revokeObjectURL = jest
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => undefined);
    const click = jest
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    await toolbar.saveMarkdownFile();

    expect(createObjectURL).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:markdown');

    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    createObjectURL.mockRestore();
    revokeObjectURL.mockRestore();
    click.mockRestore();
  });

  test('編集モードはメニュー領域の余白を使わず全幅表示にする', () => {
    const toolbar = createToolbar();
    const contentEl = document.createElement('div');
    const editEl = document.createElement('div');
    contentEl.style.marginLeft = 'calc(250px + 20px)';
    contentEl.style.marginRight = '20px';

    toolbar.tocGenerator = {
      adjustContentMargin: jest.fn(),
    };

    toolbar.syncEditViewLayout(contentEl, editEl);

    expect(toolbar.tocGenerator.adjustContentMargin).not.toHaveBeenCalled();
    expect(editEl.style.marginLeft).toBe('0px');
    expect(editEl.style.marginRight).toBe('0px');
    expect(editEl.style.width).toBe('100%');
    expect(editEl.style.maxWidth).toBe('none');
  });

  test('編集モードを閉じるとプレビューを通常位置へ戻す', () => {
    const toolbar = createToolbar();
    document.body.dataset.originalMarkdown = '# Before';
    document.body.innerHTML += `
      <div id="container">
        <div id="markdown-content"><h1>Before</h1></div>
      </div>
    `;

    toolbar.openEditView();
    toolbar.closeEditView();

    expect(document.getElementById('edit-view-container')).toBeNull();
    expect(
      document
        .getElementById('markdown-content')
        ?.classList.contains('edit-preview-content')
    ).toBe(false);
    expect(
      document.querySelector('#container > #markdown-content')
    ).not.toBeNull();
    expect(document.body.classList.contains('edit-mode-active')).toBe(false);
  });
});

export {};

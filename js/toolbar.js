/**
 * @fileoverview ツールバークラス - Markdown Viewerのメインツールバー機能を提供
 *
 * このファイルは、Chrome拡張機能「Markdown Viewer with Mermaid」のツールバー管理を実装します。
 * 検索、テーマ切り替え、印刷、エクスポート、設定などの機能へのアクセスを提供します。
 *
 * @author 76Hata
 * @version 2.0.0
 * @since 1.0.0
 */

/**
 * ツールバークラス
 * Markdownビューアーのメインツールバーインターフェースを作成・管理します
 *
 * @class Toolbar
 * @description このクラスは以下の機能を提供します：
 * - フローティングツールバーの作成と配置
 * - 検索機能へのアクセス
 * - テーマ切り替え機能
 * - 印刷機能
 * - エクスポート機能（HTML）
 * - 設定パネルへのアクセス
 * - ツールバーのドラッグ移動
 * - キーボードショートカット
 *
 * @example
 * // ツールバーを初期化
 * const toolbar = new Toolbar(document.body);
 *
 * // 特定のコンテナにツールバーを作成
 * const toolbar = new Toolbar(document.getElementById('content'));
 *
 * @author 76Hata
 * @since 1.0.0
 */
class Toolbar {
  /**
   * Toolbarクラスのコンストラクタ
   *
   * @constructor
   * @param {Element} container - ツールバーを配置するコンテナ要素
   * @description ツールバーインスタンスを初期化します。
   *              各種プロパティを設定し、init()メソッドを呼び出します。
   * @since 1.0.0
   */
  constructor(container) {
    /** @type {Element} ツールバーを配置するコンテナ要素 */
    this.container = container || document.body;

    /** @type {HTMLElement|null} ツールバーのDOM要素 */
    this.toolbarElement = null;

    /** @type {ThemeManager|null} テーマ管理インスタンス */
    this.themeManager = null;

    /** @type {SearchEngine|null} 検索エンジンインスタンス */
    this.searchEngine = null;

    /** @type {TOCGenerator|null} 目次生成インスタンス */
    this.tocGenerator = null;

    /** @type {ReturnType<typeof setTimeout>|null} 編集プレビュー更新タイマー */
    this._editUpdateTimer = null;

    /** @type {number} 編集プレビュー更新の競合防止用シーケンス */
    this._editUpdateSequence = 0;

    /** @type {Map<string, HTMLElement>} ツールバーボタン要素 */
    this.buttonElements = new Map();

    /** @type {Array<{id: string, visible: boolean}>} 現在のツールバー設定 */
    this.toolbarConfig =
      typeof ToolbarConfig !== 'undefined'
        ? ToolbarConfig.getDefaultConfig()
        : [];

    this.init();
  }

  /**
   * ツールバーの初期化処理
   *
   * @method init
   * @description ツールバーの初期化を行います。以下の順序で処理を実行します：
   *              1. コンテナ要素の存在確認
   *              2. ツールバー要素の作成
   *              3. イベントバインディング
   *              4. 関連コンポーネントの初期化
   * @returns {void} 戻り値なし
   * @since 1.0.0
   */
  init() {
    // DOM要素の存在確認
    if (!this.container) {
      console.error('Toolbar container not found');
      return;
    }

    this.createToolbar();
    this.bindEvents();
    this.initializeComponents();
  }

  createToolbar() {
    this.toolbarElement = document.createElement('div');
    this.toolbarElement.className = 'main-toolbar';
    this.toolbarElement.title = 'ドラッグで移動可能';

    this.buildToolbarButtonElements();
    this.applyToolbarLayout(this.toolbarConfig);

    this.container.appendChild(this.toolbarElement);
    this.createShowButton();
    this.makeDraggable(this.toolbarElement);
    this.restoreToolbarPosition();
    this.loadAndApplyToolbarConfig();
  }

  /**
   * ツールバー内の各ボタン要素を生成して Map に保持
   * @returns {void}
   */
  buildToolbarButtonElements() {
    this.buttonElements.clear();

    const getButtonTitle = id => {
      if (typeof ToolbarConfig !== 'undefined') {
        const def = ToolbarConfig.getDefinition(id);
        if (def) {
          return def.description;
        }
      }
      return '';
    };

    const dragHandle = document.createElement('div');
    dragHandle.className = 'toolbar-drag-handle';
    dragHandle.title = 'ツールバーをドラッグして移動';
    dragHandle.textContent = '⋮⋮';
    this.buttonElements.set('drag-handle', dragHandle);

    const searchBtn = document.createElement('button');
    searchBtn.className = 'toolbar-btn';
    searchBtn.id = 'search-btn';
    searchBtn.title = getButtonTitle('search');
    searchBtn.textContent = '🔍';
    this.buttonElements.set('search', searchBtn);

    const themeSelectorContainer = document.createElement('div');
    themeSelectorContainer.className = 'theme-selector-container';
    this.buttonElements.set('theme', themeSelectorContainer);

    const printBtn = document.createElement('button');
    printBtn.className = 'toolbar-btn';
    printBtn.id = 'print-btn';
    printBtn.title = getButtonTitle('print');
    printBtn.textContent = '🖨️';
    this.buttonElements.set('print', printBtn);

    const fontDecreaseBtn = document.createElement('button');
    fontDecreaseBtn.className = 'toolbar-btn';
    fontDecreaseBtn.id = 'font-decrease-btn';
    fontDecreaseBtn.title = getButtonTitle('font-decrease');
    fontDecreaseBtn.textContent = 'A-';
    this.buttonElements.set('font-decrease', fontDecreaseBtn);

    const fontIncreaseBtn = document.createElement('button');
    fontIncreaseBtn.className = 'toolbar-btn';
    fontIncreaseBtn.id = 'font-increase-btn';
    fontIncreaseBtn.title = getButtonTitle('font-increase');
    fontIncreaseBtn.textContent = 'A+';
    this.buttonElements.set('font-increase', fontIncreaseBtn);

    const editToggleBtn = document.createElement('button');
    editToggleBtn.className = 'toolbar-btn';
    editToggleBtn.id = 'edit-toggle-btn';
    editToggleBtn.title = getButtonTitle('edit');
    editToggleBtn.textContent = '✎';
    this.buttonElements.set('edit', editToggleBtn);

    const saveMarkdownBtn = document.createElement('button');
    saveMarkdownBtn.className = 'toolbar-btn';
    saveMarkdownBtn.id = 'save-markdown-btn';
    saveMarkdownBtn.title = getButtonTitle('save');
    saveMarkdownBtn.textContent = '💾';
    this.buttonElements.set('save', saveMarkdownBtn);

    const sourceToggleBtn = document.createElement('button');
    sourceToggleBtn.className = 'toolbar-btn';
    sourceToggleBtn.id = 'source-toggle-btn';
    sourceToggleBtn.title = getButtonTitle('source');
    sourceToggleBtn.textContent = '</>';
    this.buttonElements.set('source', sourceToggleBtn);

    const autoReloadBtn = document.createElement('button');
    autoReloadBtn.className = 'toolbar-btn';
    autoReloadBtn.id = 'auto-reload-btn';
    autoReloadBtn.title = getButtonTitle('auto-reload');
    autoReloadBtn.textContent = '🔄';
    this.buttonElements.set('auto-reload', autoReloadBtn);

    const exportSelector = document.createElement('div');
    exportSelector.className = 'export-selector';
    const exportBtn = document.createElement('button');
    exportBtn.className = 'toolbar-btn';
    exportBtn.id = 'export-btn';
    exportBtn.title = getButtonTitle('export');
    exportBtn.textContent = '📤';
    exportSelector.appendChild(exportBtn);
    this.buttonElements.set('export', exportSelector);

    const settingsBtn = document.createElement('button');
    settingsBtn.className = 'toolbar-btn';
    settingsBtn.id = 'settings-btn';
    settingsBtn.title = getButtonTitle('settings');
    settingsBtn.textContent = '⚙️';
    this.buttonElements.set('settings', settingsBtn);

    const hideBtn = document.createElement('button');
    hideBtn.className = 'toolbar-btn';
    hideBtn.id = 'hide-toolbar-btn';
    hideBtn.title = getButtonTitle('hide');
    hideBtn.textContent = '✕';
    this.buttonElements.set('hide', hideBtn);
  }

  /**
   * 保存済み設定に基づきツールバー要素の順序と表示を反映
   * @param {Array<{id: string, visible: boolean}>} config
   * @returns {void}
   */
  applyToolbarLayout(config) {
    if (!this.toolbarElement || typeof ToolbarConfig === 'undefined') {
      return;
    }

    this.toolbarConfig = ToolbarConfig.normalizeConfig(config);

    while (this.toolbarElement.firstChild) {
      this.toolbarElement.removeChild(this.toolbarElement.firstChild);
    }

    const dragHandle = this.buttonElements.get('drag-handle');
    if (dragHandle) {
      this.toolbarElement.appendChild(dragHandle);
    }

    this.toolbarConfig.forEach(item => {
      if (!item.visible) {
        return;
      }
      const element = this.buttonElements.get(item.id);
      if (element) {
        this.toolbarElement.appendChild(element);
      }
    });
  }

  /**
   * ストレージからツールバー設定を読み込んで反映
   * @returns {void}
   */
  loadAndApplyToolbarConfig() {
    if (typeof ToolbarConfig === 'undefined') {
      return;
    }

    ToolbarConfig.loadConfig(config => {
      this.applyToolbarLayout(config);
    });
  }

  /**
   * ツールバー設定を保存して即時反映
   * @param {Array<{id: string, visible: boolean}>} config
   * @returns {void}
   */
  persistToolbarConfig(config) {
    if (typeof ToolbarConfig === 'undefined') {
      return;
    }

    const normalized = ToolbarConfig.normalizeConfig(config);
    this.applyToolbarLayout(normalized);
    ToolbarConfig.saveConfig(normalized);
  }

  initializeComponents() {
    try {
      // Restore saved font size from SafeStorage
      this.restoreFontSize();

      // Theme Manager
      if (typeof ThemeManager !== 'undefined') {
        this.themeManager = new ThemeManager();
      } else {
        console.warn('ThemeManager not available');
      }

      // Theme Selector
      const themeContainer = this.toolbarElement?.querySelector(
        '.theme-selector-container'
      );
      if (themeContainer) {
        this.createThemeSelector(themeContainer);
        // テーマセレクター作成後にイベントをバインド
        setTimeout(() => {
          this.bindThemeEvents();
        }, window.SIZES?.SMALL || window.FALLBACK?.SMALL);
      }

      // Search Engine (using fixed version)
      if (typeof SearchEngine !== 'undefined') {
        this.searchEngine = new SearchEngine();
      } else {
        console.warn('SearchEngine not available');
      }

      // TOC Generator (if headings exist)
      setTimeout(() => {
        const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
        console.log(`Found ${headings.length} headings for TOC`);

        if (headings.length > 0 && typeof TOCGenerator !== 'undefined') {
          try {
            this.tocGenerator = new TOCGenerator();
            console.log('✅ TOC Generator initialized');
          } catch (error) {
            console.error('❌ TOC Generator initialization failed:', error);
          }
        } else {
          console.warn(
            'TOC Generator disabled: no headings or class not available'
          );
        }
      }, window.SIZES?.MEDIUM || window.FALLBACK?.MEDIUM);
    } catch (error) {
      console.error('Error initializing components:', error);
    }
  }

  createThemeSelector(container) {
    const themeSelector = document.createElement('div');
    themeSelector.className = 'theme-selector';

    // Create theme selector button safely
    const themeSelectorBtn = document.createElement('button');
    themeSelectorBtn.className = 'toolbar-btn theme-selector-button';
    themeSelectorBtn.title = 'テーマを選択 (Ctrl+Shift+U)';
    themeSelectorBtn.textContent = '🎨 ';

    const themeNameSpan = document.createElement('span');
    themeNameSpan.className = 'theme-name';
    themeNameSpan.textContent = 'Light';
    themeSelectorBtn.appendChild(themeNameSpan);

    // Create dropdown
    const themeDropdown = document.createElement('div');
    themeDropdown.className = 'theme-dropdown';
    themeDropdown.style.display = 'none';

    const themeOptions = document.createElement('div');
    themeOptions.className = 'theme-options';

    // Create theme options
    const themes = [
      { key: 'light', label: 'Light', preview: 'light-preview' },
      { key: 'dark', label: 'Dark', preview: 'dark-preview' },
      { key: 'sepia', label: 'Sepia', preview: 'sepia-preview' },
    ];

    themes.forEach(theme => {
      const themeOption = document.createElement('div');
      themeOption.className = 'theme-option';
      themeOption.dataset.theme = theme.key;

      const themePreview = document.createElement('div');
      themePreview.className = `theme-preview ${theme.preview}`;

      const previewText = document.createElement('div');
      previewText.className = 'preview-text';
      previewText.textContent = 'Aa';
      themePreview.appendChild(previewText);

      const themeLabel = document.createElement('span');
      themeLabel.className = 'theme-label';
      themeLabel.textContent = theme.label;

      themeOption.appendChild(themePreview);
      themeOption.appendChild(themeLabel);
      themeOptions.appendChild(themeOption);
    });

    themeDropdown.appendChild(themeOptions);
    themeSelector.appendChild(themeSelectorBtn);
    themeSelector.appendChild(themeDropdown);

    container.appendChild(themeSelector);
  }

  /**
   * ツールバーのイベントリスナーをバインド
   *
   * @method bindEvents
   * @description ツールバーの各ボタンおよびキーボードショートカットのイベントハンドラーを設定します：
   * - 検索ボタン: 検索パネルを表示
   * - 印刷ボタン: 印刷ダイアログを開く
   * - エクスポートセレクター: 形式選択とエクスポート実行
   * - 設定ボタン: 設定パネルを開く
   * - 非表示ボタン: ツールバーを隠す
   * - キーボードショートカット: 各種操作の高速実行
   *
   * @example
   * // イベントリスナーのバインド例
   * this.bindEvents();
   *
   * // 設定されるキーボードショートカット：
   * // - Ctrl/Cmd + Shift + P → 印刷実行
   * // - Ctrl/Cmd + T → 目次トグル
   * // - F11 → ツールバー表示/非表示
   * // - Escape → ツールバー表示（非表示時のみ）
   *
   * @since 1.0.0
   */
  bindEvents() {
    // 検索ボタンのクリックイベントハンドラー
    const searchBtn = this.toolbarElement.querySelector('#search-btn');
    if (searchBtn) {
      searchBtn.addEventListener('click', () => {
        console.log('Search button clicked');
        if (this.searchEngine) {
          this.searchEngine.show();
        } else {
          console.warn('Search Engine not available');
        }
      });
    }

    // 印刷ボタンのクリックイベントハンドラー
    const printBtn = this.toolbarElement.querySelector('#print-btn');
    printBtn.addEventListener('click', () => {
      this.handlePrint();
    });

    // 文字サイズ縮小ボタンのクリックイベントハンドラー
    const fontDecreaseBtn =
      this.toolbarElement.querySelector('#font-decrease-btn');
    if (fontDecreaseBtn) {
      fontDecreaseBtn.addEventListener('click', () => {
        this.decreaseFontSize();
      });
    }

    // 文字サイズ拡大ボタンのクリックイベントハンドラー
    const fontIncreaseBtn =
      this.toolbarElement.querySelector('#font-increase-btn');
    if (fontIncreaseBtn) {
      fontIncreaseBtn.addEventListener('click', () => {
        this.increaseFontSize();
      });
    }

    // ソース表示切替ボタン
    const sourceToggleBtn =
      this.toolbarElement.querySelector('#source-toggle-btn');
    if (sourceToggleBtn) {
      sourceToggleBtn.addEventListener('click', () => {
        this.toggleSourceView();
      });
    }

    // 編集モード切替ボタン
    const editToggleBtn = this.toolbarElement.querySelector('#edit-toggle-btn');
    if (editToggleBtn) {
      editToggleBtn.addEventListener('click', () => {
        this.toggleEditView();
      });
    }

    // Markdown保存ボタン
    const saveMarkdownBtn =
      this.toolbarElement.querySelector('#save-markdown-btn');
    if (saveMarkdownBtn) {
      saveMarkdownBtn.addEventListener('click', () => {
        this.saveMarkdownFile();
      });
    }

    // 自動リロードボタン
    const autoReloadBtn = this.toolbarElement.querySelector('#auto-reload-btn');
    if (autoReloadBtn) {
      autoReloadBtn.addEventListener('click', () => {
        this.toggleAutoReload(autoReloadBtn);
      });
    }

    // エクスポートセレクターのイベントバインディング
    // エクスポートボタンのイベントリスナーを設定
    this.bindExportEvents();

    // 設定ボタンのクリックイベントハンドラー
    const settingsBtn = this.toolbarElement.querySelector('#settings-btn');
    settingsBtn.addEventListener('click', () => {
      this.openSettings();
    });

    // ツールバー非表示ボタンのクリックイベントハンドラー
    const hideBtn = this.toolbarElement.querySelector('#hide-toolbar-btn');
    hideBtn.addEventListener('click', () => {
      this.hideToolbar();
    });

    // テーマセレクターのイベントは作成後に別途バインドされます

    // ドキュメント全体のキーボードショートカットハンドラー
    document.addEventListener('keydown', e => {
      if (this.handleToolbarKeyboardShortcut(e)) {
        e.preventDefault();
      }
    });
  }

  /**
   * 入力中コンテキストかどうか（ショートカット抑制用）
   * @param {Event} e
   * @returns {boolean}
   */
  isShortcutTypingContext(e) {
    const target = e.target;
    if (!(target instanceof HTMLElement)) {
      return false;
    }
    if (target.isContentEditable) {
      return true;
    }
    if (target.tagName === 'TEXTAREA') {
      return true;
    }
    if (target.tagName === 'INPUT') {
      const type = (target.getAttribute('type') || 'text').toLowerCase();
      return !['checkbox', 'radio', 'button', 'submit', 'reset'].includes(type);
    }
    return false;
  }

  /**
   * ツールバーボタンに対応するキーボードショートカットを処理
   * @param {KeyboardEvent} e
   * @returns {boolean} preventDefault すべき場合 true
   */
  handleToolbarKeyboardShortcut(e) {
    if (e.key === 'Escape' && this.isToolbarHidden()) {
      this.showToolbar();
      return true;
    }

    if (
      (e.ctrlKey || e.metaKey) &&
      !e.shiftKey &&
      e.key.toLowerCase() === 't'
    ) {
      e.preventDefault();
      this.toggleTOC();
      return true;
    }

    if (typeof ToolbarConfig === 'undefined') {
      return false;
    }

    const actionId = ToolbarConfig.getShortcutActionId(e);
    if (!actionId) {
      return false;
    }

    if (actionId === 'search') {
      return false;
    }

    const typing = this.isShortcutTypingContext(e);
    if (typing && actionId !== 'save') {
      return false;
    }

    return this.executeToolbarShortcutAction(actionId);
  }

  /**
   * ショートカットに対応するツールバー操作を実行
   * @param {string} actionId
   * @returns {boolean}
   */
  executeToolbarShortcutAction(actionId) {
    switch (actionId) {
      case 'theme': {
        const themeButton = this.toolbarElement?.querySelector(
          '.theme-selector-button'
        );
        if (themeButton) {
          themeButton.click();
        } else {
          this.toggleThemeDropdown();
        }
        return true;
      }
      case 'print':
        this.handlePrint();
        return true;
      case 'font-decrease':
        this.decreaseFontSize();
        return true;
      case 'font-increase':
        this.increaseFontSize();
        return true;
      case 'edit':
        this.toggleEditView();
        return true;
      case 'save':
        this.saveMarkdownFile();
        return true;
      case 'source':
        this.toggleSourceView();
        return true;
      case 'auto-reload': {
        const autoReloadBtn =
          this.toolbarElement?.querySelector('#auto-reload-btn');
        this.toggleAutoReload(autoReloadBtn || undefined);
        return true;
      }
      case 'export':
        this.exportAsHTML();
        return true;
      case 'settings':
        this.openSettings();
        return true;
      case 'hide':
        this.toggleToolbar();
        return true;
      default:
        return false;
    }
  }

  bindThemeEvents() {
    const themeSelector = this.toolbarElement.querySelector('.theme-selector');
    if (!themeSelector) {
      console.warn('Theme selector not found');
      return;
    }

    const button = themeSelector.querySelector('.theme-selector-button');
    const dropdown = themeSelector.querySelector('.theme-dropdown');

    if (!button || !dropdown) {
      console.warn('Theme selector components not found');
      return;
    }

    button.addEventListener('click', e => {
      e.stopPropagation();
      this.toggleThemeDropdown();
    });

    dropdown.addEventListener('click', e => {
      if (e.target.closest('.theme-option')) {
        const themeKey = e.target.closest('.theme-option').dataset.theme;
        this.selectTheme(themeKey);
      }

      // 自動切り替えボタンのイベントハンドラを削除
    });

    document.addEventListener('click', e => {
      if (!themeSelector.contains(e.target)) {
        this.closeThemeDropdown();
      }
    });

    // Theme change observer
    this.themeManager.addObserver((event, data) => {
      if (event === 'themeChanged') {
        this.updateThemeDisplay(data.theme);
      }
    });
  }

  toggleThemeDropdown() {
    const dropdown = this.toolbarElement.querySelector('.theme-dropdown');
    const isVisible = dropdown.style.display !== 'none';
    dropdown.style.display = isVisible ? 'none' : 'block';
  }

  closeThemeDropdown() {
    const dropdown = this.toolbarElement.querySelector('.theme-dropdown');
    dropdown.style.display = 'none';
  }

  async selectTheme(themeKey) {
    if (this.themeManager) {
      await this.themeManager.applyTheme(themeKey);
      this.closeThemeDropdown();
    }
  }

  // toggleAutoTheme関数を削除

  updateThemeDisplay(themeName) {
    const themeNameElement = this.toolbarElement.querySelector('.theme-name');
    const themeNames = {
      light: 'Light',
      dark: 'Dark',
      sepia: 'Sepia',
    };

    themeNameElement.textContent = themeNames[themeName] || themeName;

    // Update active state
    this.toolbarElement.querySelectorAll('.theme-option').forEach(option => {
      option.classList.toggle('active', option.dataset.theme === themeName);
    });

    // 自動切り替えボタンの更新コードを削除
  }

  // エクスポートボタンのイベントリスナーを設定
  bindExportEvents() {
    const exportBtn = this.toolbarElement.querySelector('#export-btn');
    if (!exportBtn) {
      console.warn('Export button not found');
      return;
    }

    exportBtn.addEventListener('click', e => {
      e.stopPropagation();
      console.log('Export button clicked - executing HTML export');
      this.exportAsHTML();
    });
  }

  // ドロップダウン関連メソッドを削除（直接エクスポートに変更）

  toggleTOC() {
    if (!this.tocGenerator) {
      return;
    }

    const tocPanel = document.querySelector('.toc-panel');
    if (tocPanel) {
      const isVisible = tocPanel.style.display !== 'none';
      tocPanel.style.display = isVisible ? 'none' : 'block';

      // Update content margin
      const content =
        document.querySelector('#markdown-content') || document.body;
      if (isVisible) {
        content.style.marginLeft = '';
      } else {
        content.style.marginLeft = 'calc(250px + 20px)';
      }
    }
  }

  handlePrint() {
    // サンドボックス環境の検出
    const isSandboxed = this.detectSandboxEnvironment();

    if (isSandboxed) {
      // サンドボックス環境では直接エラーメッセージを表示
      console.log('Print blocked in sandbox environment');
      this.showPrintErrorToast();
      return;
    }

    try {
      window.print();
      console.log('Print dialog opened');

      // コンソールエラーを監視（短時間）
      this.monitorPrintErrors();
    } catch (error) {
      console.error('Print failed:', error);
      this.showPrintErrorToast();
    }
  }

  safePrint() {
    // サンドボックス環境の検出
    const isSandboxed = this.detectSandboxEnvironment();

    if (isSandboxed) {
      // サンドボックス環境では直接エラーメッセージを表示
      this.showPrintErrorToast();
      return;
    }

    try {
      // 通常環境では印刷を試行
      window.print();

      // コンソールエラーを監視（短時間）
      this.monitorPrintErrors();
    } catch (error) {
      console.warn('Print function error:', error);
      this.showPrintErrorToast();
    }
  }

  detectSandboxEnvironment() {
    // 既知のサンドボックス環境をチェック
    return (
      location.hostname.includes('raw.githubusercontent.com') ||
      location.hostname.includes('githubusercontent.com') ||
      document.documentElement.hasAttribute('sandbox') ||
      (window.parent !== window &&
        window.parent.location.hostname !== location.hostname)
    );
  }

  monitorPrintErrors() {
    const originalConsoleError = console.error;
    let errorDetected = false;

    // コンソールエラーを一時的に監視
    console.error = (...args) => {
      const errorMessage = args.join(' ');
      if (
        errorMessage.includes('print') ||
        errorMessage.includes('sandboxed') ||
        errorMessage.includes('allow-modals') ||
        errorMessage.includes('Blocked') ||
        errorMessage.includes('Ignored call')
      ) {
        errorDetected = true;
      }
      originalConsoleError.apply(console, args);
    };

    // 500ms後にチェック
    setTimeout(() => {
      console.error = originalConsoleError;
      if (errorDetected) {
        this.showPrintErrorToast();
      }
    }, window.TIMEOUTS?.LONG_DELAY || window.FALLBACK?.LONG_DELAY);
  }

  downloadPrintableVersion() {
    const printContent = document.getElementById('markdown-content').innerHTML;
    const currentTitle = document.title || 'markdown-document';
    const timestamp = new Date()
      .toISOString()
      .slice(
        0,
        window.SIZES?.ANIMATION_OFFSET || window.FALLBACK?.ANIMATION_OFFSET
      )
      .replace(/:/g, '-');

    const htmlContent = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Print - ${currentTitle}</title>
    <style>
        body { 
            font-family: -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            line-height: 1.6;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            color: #333;
        }
        h1, h2, h3, h4, h5, h6 { 
            margin-top: 1.5em; 
            margin-bottom: 0.5em; 
            font-weight: 600;
        }
        h1 { font-size: 2em; border-bottom: 2px solid #eee; padding-bottom: 0.3em; }
        h2 { font-size: 1.5em; border-bottom: 1px solid #eee; padding-bottom: 0.3em; }
        h3 { font-size: 1.25em; }
        code { 
            background: #f6f8fa; 
            padding: 2px 4px; 
            border-radius: 3px; 
            font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
            font-size: 85%;
        }
        pre { 
            background: #f6f8fa; 
            padding: 16px; 
            border-radius: 6px; 
            overflow-x: auto;
            font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
            font-size: 85%;
        }
        pre code {
            background: transparent;
            padding: 0;
        }
        blockquote {
            border-left: 4px solid #dfe2e5;
            margin: 0;
            padding-left: 16px;
            color: #6a737d;
        }
        table {
            border-collapse: collapse;
            width: 100%;
            margin: 1em 0;
        }
        th, td {
            border: 1px solid #dfe2e5;
            padding: 8px 12px;
            text-align: left;
        }
        th {
            background-color: #f6f8fa;
            font-weight: 600;
        }
        ul, ol {
            padding-left: 2em;
        }
        a {
            color: #0366d6;
            text-decoration: none;
        }
        a:hover {
            text-decoration: underline;
        }
        @media print {
            body { 
                font-size: 12pt; 
                line-height: 1.4;
            }
            h1 { font-size: 18pt; }
            h2 { font-size: 16pt; }
            h3 { font-size: 14pt; }
            h4 { font-size: 13pt; }
            h5, h6 { font-size: 12pt; }
            pre, code {
                font-size: 10pt;
            }
        }
        .print-header {
            text-align: center;
            margin-bottom: 2em;
            padding-bottom: 1em;
            border-bottom: 2px solid #eee;
        }
        .print-footer {
            margin-top: 3em;
            padding-top: 1em;
            border-top: 1px solid #eee;
            text-align: center;
            font-size: 0.9em;
            color: #666;
        }
    </style>
</head>
<body>
    <div class="print-header">
        <h1>Markdown Document</h1>
        <p>Generated on ${new Date().toLocaleString()}</p>
        <p>Source: ${location.href}</p>
    </div>
    
    ${printContent}
    
    <div class="print-footer">
        <p>Generated by Markdown Viewer with Mermaid Extension</p>
    </div>
</body>
</html>`;

    // Create blob and download
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    // Create download link
    const downloadLink = document.createElement('a');
    downloadLink.href = url;
    downloadLink.download = `markdown-document-${timestamp}.html`;
    downloadLink.style.display = 'none';

    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);

    // Clean up
    setTimeout(() => URL.revokeObjectURL(url), TIMEOUTS.VERY_LONG_DELAY);

    // Show success message
    this.showDownloadSuccess();
  }

  showDownloadSuccess() {
    const message = document.createElement('div');
    message.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #4caf50;
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: ${window.TIMEOUTS?.MAX_TIMEOUT || window.FALLBACK?.MAX_TIMEOUT};
            font-size: 14px;
            max-width: 350px;
        `;
    message.innerHTML = `
            <div style="display: flex; align-items: center;">
                <span style="font-size: 18px; margin-right: 10px;">✅</span>
                <div>
                    <strong>ダウンロード完了！</strong><br>
                    <small>HTMLファイルをダウンロードしました。ブラウザで開いて印刷できます。</small>
                </div>
            </div>
        `;
    document.body.appendChild(message);

    // Auto-hide after 5 seconds
    setTimeout(() => {
      if (message.parentNode) {
        message.parentNode.removeChild(message);
      }
    }, window.TIMEOUTS?.HEAVY_PROCESS_TIMEOUT || window.FALLBACK?.HEAVY_PROCESS_TIMEOUT);
  }

  showPrintFallback() {
    const message = document.createElement('div');
    message.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: white;
            border: 2px solid #ccc;
            border-radius: 10px;
            padding: 20px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.3);
            z-index: ${window.TIMEOUTS?.MAX_TIMEOUT || window.FALLBACK?.MAX_TIMEOUT};
            text-align: center;
            max-width: 400px;
        `;
    message.innerHTML = `
            <h3>印刷機能について</h3>
            <p>この環境では印刷機能が制限されています。</p>
            <p>以下の方法をお試しください：</p>
            <ul style="text-align: left;">
                <li>ブラウザの印刷機能を使用</li>
                <li>ページを別のタブで開いてから印刷</li>
                <li>コンテンツをコピー&ペーストして印刷</li>
            </ul>
            <button class="fallback-close-btn" style="
                background: #2196f3; 
                color: white; 
                border: none; 
                padding: 10px 20px; 
                border-radius: 5px; 
                cursor: pointer;
                margin-top: 10px;
            ">閉じる</button>
        `;
    document.body.appendChild(message);

    // 閉じるボタンのイベントリスナーを追加
    const fallbackCloseBtn = message.querySelector('.fallback-close-btn');
    if (fallbackCloseBtn) {
      fallbackCloseBtn.addEventListener('click', () => {
        message.remove();
      });
    }

    // Auto-hide after 10 seconds
    setTimeout(() => {
      if (message.parentNode) {
        message.parentNode.removeChild(message);
      }
    }, window.TIMEOUTS?.MAX_TIMEOUT || window.FALLBACK?.MAX_TIMEOUT);
  }

  showPrintErrorToast() {
    // 既存のトーストがあれば削除
    const existingToast = document.querySelector('.print-error-toast');
    if (existingToast) {
      existingToast.remove();
    }

    const toast = document.createElement('div');
    toast.className = 'print-error-toast';
    toast.innerHTML = `
            <div class="toast-content">
                <div class="toast-icon">⚠️</div>
                <div class="toast-message">
                    <strong>印刷機能について</strong><br>
                    この画面はこのボタンでは印刷できません。<br>
                    ブラウザの印刷機能をご利用ください。
                </div>
                <button class="toast-close">×</button>
            </div>
        `;

    // スタイルを設定
    toast.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10010;
            max-width: 350px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            animation: slideInRight 0.3s ease;
        `;

    // コンテンツのスタイル
    const content = toast.querySelector('.toast-content');
    content.style.cssText = `
            display: flex;
            align-items: flex-start;
            padding: 16px;
            gap: 12px;
        `;

    // アイコンのスタイル
    const icon = toast.querySelector('.toast-icon');
    icon.style.cssText = `
            font-size: 20px;
            flex-shrink: 0;
        `;

    // メッセージのスタイル
    const message = toast.querySelector('.toast-message');
    message.style.cssText = `
            flex: 1;
            font-size: 14px;
            line-height: 1.4;
            color: #856404;
        `;

    // 閉じるボタンのスタイル
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.style.cssText = `
            background: none;
            border: none;
            font-size: 18px;
            cursor: pointer;
            color: #856404;
            padding: 0;
            width: 24px;
            height: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 4px;
            flex-shrink: 0;
        `;

    // CSSアニメーションを追加
    if (!document.querySelector('#toast-animations')) {
      const style = document.createElement('style');
      style.id = 'toast-animations';
      style.textContent = `
                @keyframes slideInRight {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                
                .toast-close:hover {
                    background: rgba(0,0,0,0.1) !important;
                }
            `;
      document.head.appendChild(style);
    }

    // 閉じるボタンのイベントリスナーを追加
    closeBtn.addEventListener('click', () => {
      toast.remove();
    });

    document.body.appendChild(toast);

    // 8秒後に自動で消す
    setTimeout(() => {
      if (toast.parentElement) {
        toast.style.animation = 'slideInRight 0.3s ease reverse';
        setTimeout(() => {
          toast.remove();
        }, window.ANIMATION?.FADE_DURATION || window.FALLBACK?.STANDARD_DELAY);
      }
    }, window.PERFORMANCE?.HEAVY_TIMEOUT || window.FALLBACK?.HEAVY_TIMEOUT);
  }

  addPrintStyles() {
    const printStyles = `
            @media print {
                .main-toolbar,
                .toc-panel,
                .search-panel {
                    display: none !important;
                }
                
                body {
                    margin: 0 !important;
                    padding: 20px !important;
                    font-size: 12pt !important;
                    line-height: 1.4 !important;
                }
                
                h1, h2, h3, h4, h5, h6 {
                    page-break-after: avoid;
                }
                
                pre, blockquote {
                    page-break-inside: avoid;
                }
                
                .mermaid {
                    page-break-inside: avoid;
                    max-width: 100% !important;
                }
                
                a {
                    text-decoration: none !important;
                    color: inherit !important;
                }
                
                a[href^="http"]:after {
                    content: " (" attr(href) ")";
                    font-size: 10pt;
                    color: #666;
                }
            }
        `;

    const existingPrintStyle = document.getElementById('print-styles');
    if (!existingPrintStyle) {
      const style = document.createElement('style');
      style.id = 'print-styles';
      style.textContent = printStyles;
      document.head.appendChild(style);
    }
  }

  openSettings() {
    // Create settings modal
    const modal = this.createSettingsModal();
    document.body.appendChild(modal);
  }

  createSettingsModal() {
    const modal = document.createElement('div');
    modal.className = 'settings-modal';
    modal.innerHTML = `
            <div class="modal-overlay">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>設定</h3>
                        <button class="modal-close">×</button>
                    </div>
                    <div class="modal-body">
                        <div class="settings-section">
                            <h4>ツールバーボタン</h4>
                            <p class="settings-help">上から順にツールバー左方向の表示順になります。行をドラッグして並べ替えできます。</p>
                            <div class="toolbar-config-table-wrap">
                                <table class="toolbar-config-table">
                                    <thead>
                                        <tr>
                                            <th scope="col" class="toolbar-config-col-handle"></th>
                                            <th scope="col" class="toolbar-config-col-icon">アイコン</th>
                                            <th scope="col" class="toolbar-config-col-visibility">表示</th>
                                            <th scope="col" class="toolbar-config-col-description">説明</th>
                                        </tr>
                                    </thead>
                                    <tbody class="toolbar-config-body"></tbody>
                                </table>
                            </div>
                        </div>

                        <div class="settings-section">
                            <h4>検索設定</h4>
                            <div class="setting-item">
                                <label>ハイライト色:</label>
                                <div class="color-selection-grid">
                                    <div class="color-option" data-color="#ffff00" style="background-color: #ffff00;" title="黄色（デフォルト）"></div>
                                    <div class="color-option" data-color="#ff0000" style="background-color: #ff0000;" title="赤色"></div>
                                    <div class="color-option" data-color="#00ff00" style="background-color: #00ff00;" title="緑色"></div>
                                    <div class="color-option" data-color="#0000ff" style="background-color: #0000ff;" title="青色"></div>
                                    <div class="color-option" data-color="#ff00ff" style="background-color: #ff00ff;" title="マゼンタ"></div>
                                    <div class="color-option" data-color="#00ffff" style="background-color: #00ffff;" title="シアン"></div>
                                    <div class="color-option" data-color="#ffa500" style="background-color: #ffa500;" title="オレンジ"></div>
                                    <div class="color-option" data-color="#800080" style="background-color: #800080;" title="紫色"></div>
                                </div>
                                <input type="hidden" id="setting-highlight-color" value="#ffff00">
                            </div>
                        </div>
                        
                        <div class="settings-section">
                            <h4>キーボードショートカット</h4>
                            <div class="setting-item">
                                <table style="width: 100%; border-collapse: collapse;">
                                    <tr><td>Ctrl+F</td><td>検索パネル表示</td></tr>
                                    <tr><td>Ctrl+Shift+U</td><td>テーマ選択</td></tr>
                                    <tr><td>Ctrl+Shift+P</td><td>印刷</td></tr>
                                    <tr><td>Ctrl+Alt+-</td><td>文字サイズ縮小</td></tr>
                                    <tr><td>Ctrl+Alt+=</td><td>文字サイズ拡大</td></tr>
                                    <tr><td>Ctrl+E</td><td>編集モード切替</td></tr>
                                    <tr><td>Ctrl+S</td><td>Markdown保存</td></tr>
                                    <tr><td>Ctrl+Alt+S</td><td>ソース表示切替</td></tr>
                                    <tr><td>Ctrl+Alt+R</td><td>自動リロード ON/OFF</td></tr>
                                    <tr><td>Ctrl+Shift+E</td><td>HTMLエクスポート</td></tr>
                                    <tr><td>Ctrl+,</td><td>設定</td></tr>
                                    <tr><td>Ctrl+T</td><td>目次表示切り替え</td></tr>
                                    <tr><td>F11</td><td>ツールバー表示/非表示</td></tr>
                                    <tr><td>Esc</td><td>ツールバー表示（非表示時）</td></tr>
                                </table>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                    </div>
                </div>
            </div>
        `;

    this.renderToolbarConfigSettings(modal);

    // Color selection events with immediate application
    modal.querySelectorAll('.color-option').forEach(option => {
      option.addEventListener('click', () => {
        // Remove previous selection
        modal
          .querySelectorAll('.color-option')
          .forEach(opt => opt.classList.remove('selected'));
        // Select current option
        option.classList.add('selected');
        // Update hidden input
        const hiddenInput = modal.querySelector('#setting-highlight-color');
        hiddenInput.value = option.dataset.color;

        // Apply immediately
        this.applyHighlightColor(option.dataset.color);
      });
    });

    // Set initial selection
    const defaultColor = '#ffff00';
    const defaultOption = modal.querySelector(`[data-color="${defaultColor}"]`);
    if (defaultOption) {
      defaultOption.classList.add('selected');
    }

    // Modal events
    modal.addEventListener('click', e => {
      if (
        e.target.classList.contains('modal-overlay') ||
        e.target.classList.contains('modal-close')
      ) {
        modal.remove();
      }
    });

    return modal;
  }

  /**
   * 設定モーダル内のツールバーボタン編集テーブルを描画
   * @param {HTMLElement} modal
   * @returns {void}
   */
  renderToolbarConfigSettings(modal) {
    const tbody = modal.querySelector('.toolbar-config-body');
    if (!tbody || typeof ToolbarConfig === 'undefined') {
      return;
    }

    tbody.innerHTML = '';
    const workingConfig = ToolbarConfig.normalizeConfig(this.toolbarConfig);

    workingConfig.forEach((item, index) => {
      const definition = ToolbarConfig.getDefinition(item.id);
      if (!definition) {
        return;
      }

      const row = document.createElement('tr');
      row.className = 'toolbar-config-row';
      row.dataset.buttonId = item.id;
      row.dataset.index = String(index);
      row.draggable = true;

      const handleCell = document.createElement('td');
      handleCell.className = 'toolbar-config-col-handle';
      handleCell.textContent = '⋮⋮';
      handleCell.title = 'ドラッグして並べ替え';

      const iconCell = document.createElement('td');
      iconCell.className = 'toolbar-config-col-icon';
      iconCell.textContent = definition.icon;

      const visibilityCell = document.createElement('td');
      visibilityCell.className = 'toolbar-config-col-visibility';
      if (ToolbarConfig.isAlwaysVisible(item.id)) {
        const fixedLabel = document.createElement('span');
        fixedLabel.className = 'toolbar-config-fixed-label';
        fixedLabel.textContent = '常時表示';
        visibilityCell.appendChild(fixedLabel);
      } else {
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'toolbar-config-toggle-btn';
        toggleBtn.textContent = item.visible ? '非表示' : '表示';
        toggleBtn.addEventListener('click', () => {
          item.visible = !item.visible;
          toggleBtn.textContent = item.visible ? '非表示' : '表示';
          row.classList.toggle('toolbar-config-row-hidden', !item.visible);
          this.persistToolbarConfig(workingConfig);
          this.renderToolbarConfigSettings(modal);
        });
        visibilityCell.appendChild(toggleBtn);
      }

      const descriptionCell = document.createElement('td');
      descriptionCell.className = 'toolbar-config-col-description';
      descriptionCell.textContent = definition.description;

      if (!item.visible) {
        row.classList.add('toolbar-config-row-hidden');
      }

      row.appendChild(handleCell);
      row.appendChild(iconCell);
      row.appendChild(visibilityCell);
      row.appendChild(descriptionCell);
      tbody.appendChild(row);
    });

    this.setupToolbarConfigDragDrop(tbody, () => workingConfig, newConfig => {
      this.persistToolbarConfig(newConfig);
      this.renderToolbarConfigSettings(modal);
    });
  }

  /**
   * ツールバー設定テーブルのドラッグ&ドロップ並べ替え
   * @param {HTMLTableSectionElement} tbody
   * @param {() => Array<{id: string, visible: boolean}>} getConfig
   * @param {(config: Array<{id: string, visible: boolean}>) => void} onReorder
   * @returns {void}
   */
  setupToolbarConfigDragDrop(tbody, getConfig, onReorder) {
    let draggedRow = null;

    tbody.querySelectorAll('.toolbar-config-row').forEach(row => {
      row.addEventListener('dragstart', e => {
        draggedRow = row;
        row.classList.add('toolbar-config-row-dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', row.dataset.buttonId || '');
        }
      });

      row.addEventListener('dragend', () => {
        row.classList.remove('toolbar-config-row-dragging');
        tbody.querySelectorAll('.toolbar-config-row').forEach(r => {
          r.classList.remove('toolbar-config-row-over');
        });
        draggedRow = null;
      });

      row.addEventListener('dragover', e => {
        e.preventDefault();
        if (!draggedRow || draggedRow === row) {
          return;
        }
        row.classList.add('toolbar-config-row-over');
        if (e.dataTransfer) {
          e.dataTransfer.dropEffect = 'move';
        }
      });

      row.addEventListener('dragleave', () => {
        row.classList.remove('toolbar-config-row-over');
      });

      row.addEventListener('drop', e => {
        e.preventDefault();
        row.classList.remove('toolbar-config-row-over');
        if (!draggedRow || draggedRow === row) {
          return;
        }

        const config = getConfig().slice();
        const fromIndex = config.findIndex(
          item => item.id === draggedRow.dataset.buttonId
        );
        const toIndex = config.findIndex(
          item => item.id === row.dataset.buttonId
        );
        if (fromIndex < 0 || toIndex < 0) {
          return;
        }

        const [moved] = config.splice(fromIndex, 1);
        config.splice(toIndex, 0, moved);
        onReorder(config);
      });
    });
  }

  applyHighlightColor(color) {
    // Remove existing highlight style
    const existingStyle = document.getElementById('custom-highlight-style');
    if (existingStyle) {
      existingStyle.remove();
    }

    // Apply new highlight style
    const style = document.createElement('style');
    style.id = 'custom-highlight-style';
    style.textContent = `.search-highlight { background-color: ${color} !important; }`;
    document.head.appendChild(style);

    console.log('Highlight color applied:', color);
  }

  disableTOCButton() {
    const tocBtn = this.toolbarElement?.querySelector('#toggle-toc-btn');
    if (tocBtn) {
      tocBtn.disabled = true;
      tocBtn.style.opacity = '0.5';
      tocBtn.title = '目次生成不可（見出しがありません）';
    }
  }

  createShowButton() {
    this.showButtonElement = document.createElement('button');
    this.showButtonElement.className = 'toolbar-show-btn';
    this.showButtonElement.innerHTML = '📋';
    this.showButtonElement.title =
      'ツールバーを表示 (F11 または Esc) - ドラッグで移動可能';
    this.showButtonElement.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            width: 50px;
            height: 50px;
            background: var(--toolbar-bg);
            border: 1px solid var(--toolbar-border);
            border-radius: 8px;
            display: none;
            align-items: center;
            justify-content: center;
            z-index: 1002;
            box-shadow: 0 4px 12px var(--shadow);
            cursor: move;
            font-size: 18px;
            user-select: none;
        `;

    this.showButtonElement.addEventListener('click', _e => {
      // ドラッグ操作でない場合のみツールバーを表示
      if (!this.isDragging) {
        this.showToolbar();
      }
    });

    this.makeDraggable(this.showButtonElement);
    this.container.appendChild(this.showButtonElement);
  }

  makeDraggable(element) {
    let isDragging = false;
    let startX, startY, startLeft, startTop;
    const isToolbar = element === this.toolbarElement;

    // ツールバーの場合はドラッグハンドルまたはツールバー自体でドラッグ開始
    const dragTrigger = isToolbar ? element : element;

    dragTrigger.addEventListener('mousedown', e => {
      // ツールバーの場合、ボタンクリックは無視
      if (
        isToolbar &&
        (e.target.tagName === 'BUTTON' || e.target.closest('button'))
      ) {
        return;
      }

      e.preventDefault();
      isDragging = false;
      startX = e.clientX;
      startY = e.clientY;

      const rect = element.getBoundingClientRect();
      startLeft = rect.left;
      startTop = rect.top;

      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    });

    const handleMouseMove = e => {
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;

      // 5px以上移動したらドラッグとみなす
      if (
        !isDragging &&
        (Math.abs(deltaX) > window.FALLBACK?.FIVE ||
          Math.abs(deltaY) > window.FALLBACK?.FIVE)
      ) {
        isDragging = true;
        this.isDragging = true;
      }

      if (isDragging) {
        const elementWidth = element.offsetWidth;
        const elementHeight = element.offsetHeight;
        const newLeft = Math.max(
          0,
          Math.min(window.innerWidth - elementWidth, startLeft + deltaX)
        );
        const newTop = Math.max(
          0,
          Math.min(window.innerHeight - elementHeight, startTop + deltaY)
        );

        element.style.left = `${newLeft}px`;
        element.style.top = `${newTop}px`;
        element.style.right = 'auto';

        // 位置を保存
        if (isToolbar) {
          this.saveToolbarPosition(newLeft, newTop);
        }
      }
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);

      // ドラッグ終了後、少し遅らせてクリックフラグをクリア
      setTimeout(() => {
        this.isDragging = false;
      }, window.FALLBACK?.MEDIUM);
    };
  }

  saveToolbarPosition(left, top) {
    if (window.SafeStorage) {
      window.SafeStorage.setItem(
        'toolbar-position',
        JSON.stringify({ left, top })
      );
    }
  }

  restoreToolbarPosition() {
    if (window.SafeStorage) {
      window.SafeStorage.getItem('toolbar-position', saved => {
        this.applyToolbarPosition(saved);
      });
    } else {
      this.applyToolbarPosition(null);
    }
  }

  applyToolbarPosition(saved) {
    if (saved) {
      try {
        const { left, top } = JSON.parse(saved);
        const toolbarWidth = this.toolbarElement.offsetWidth || 300;
        const toolbarHeight = this.toolbarElement.offsetHeight || 50;
        const safeLeft = Math.max(
          0,
          Math.min(window.innerWidth - toolbarWidth, left)
        );
        const safeTop = Math.max(
          0,
          Math.min(window.innerHeight - toolbarHeight, top)
        );
        this.toolbarElement.style.left = `${safeLeft}px`;
        this.toolbarElement.style.top = `${safeTop}px`;
        this.toolbarElement.style.right = 'auto';
      } catch (e) {
        console.warn('Failed to restore toolbar position:', e);
      }
    }
    this.toolbarElement.style.display = 'flex';
  }

  hideToolbar() {
    // ツールバーの位置を表示ボタンに反映（右端に合わせる）
    const _toolbarRect = this.toolbarElement.getBoundingClientRect();
    const showButtonWidth = 50; // 表示ボタンの幅

    if (this.toolbarElement.style.left && this.toolbarElement.style.top) {
      // ツールバーの右端から表示ボタンの幅を引いて位置調整
      const toolbarLeft = parseInt(this.toolbarElement.style.left);
      const toolbarWidth = this.toolbarElement.offsetWidth;
      const showButtonLeft = toolbarLeft + toolbarWidth - showButtonWidth;

      this.showButtonElement.style.left = `${showButtonLeft}px`;
      this.showButtonElement.style.top = this.toolbarElement.style.top;
      this.showButtonElement.style.right = 'auto';
    }

    this.toolbarElement.style.display = 'none';
    this.showButtonElement.style.display = 'flex';
    this.hideToolbarHint();
  }

  showToolbar() {
    // 表示ボタンの位置からツールバーの位置を計算（右端に合わせる）
    if (this.showButtonElement.style.left && this.showButtonElement.style.top) {
      const showButtonLeft = parseInt(this.showButtonElement.style.left);
      const showButtonWidth = 50; // 表示ボタンの幅

      // ツールバーが表示された後に幅を取得するため、一時的に表示
      this.toolbarElement.style.display = 'flex';
      this.toolbarElement.style.visibility = 'hidden';

      const toolbarWidth = this.toolbarElement.offsetWidth;

      // ツールバーの左端位置を計算（表示ボタンの右端がツールバーの右端になるように）
      const toolbarLeft = showButtonLeft + showButtonWidth - toolbarWidth;

      this.toolbarElement.style.left = `${toolbarLeft}px`;
      this.toolbarElement.style.top = this.showButtonElement.style.top;
      this.toolbarElement.style.right = 'auto';
      this.toolbarElement.style.visibility = 'visible';

      // 新しい位置を保存
      this.saveToolbarPosition(
        toolbarLeft,
        parseInt(this.showButtonElement.style.top)
      );
    } else {
      this.toolbarElement.style.display = 'flex';
    }

    this.showButtonElement.style.display = 'none';
    this.hideToolbarHint();
  }

  toggleToolbar() {
    if (this.isToolbarHidden()) {
      this.showToolbar();
    } else {
      this.hideToolbar();
    }
  }

  isToolbarHidden() {
    return this.toolbarElement.style.display === 'none';
  }

  showToolbarHint() {
    const hint = document.createElement('div');
    hint.id = 'toolbar-hint';
    hint.innerHTML =
      '📌 ツールバーが隠れています。<kbd>F11</kbd> または <kbd>Esc</kbd> で表示';
    hint.style.cssText = `
            position: fixed;
            top: 10px;
            right: 10px;
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 8px 12px;
            border-radius: 4px;
            font-size: 12px;
            z-index: 9999;
            opacity: 0.9;
            font-family: inherit;
        `;

    // 既存のヒントを削除
    this.hideToolbarHint();

    document.body.appendChild(hint);

    // 5秒後に自動的に隠す
    setTimeout(() => {
      this.hideToolbarHint();
    }, window.TIMEOUTS?.HEAVY_PROCESS_TIMEOUT || window.FALLBACK?.HEAVY_PROCESS_TIMEOUT);
  }

  hideToolbarHint() {
    const hint = document.getElementById('toolbar-hint');
    if (hint) {
      hint.remove();
    }
  }

  /**
   * 文字サイズを縮小する
   *
   * @method decreaseFontSize
   * @description マークダウンコンテンツの文字サイズを2px縮小します（最小10px）
   * @returns {void} 戻り値なし
   * @since 1.1.0
   */
  decreaseFontSize() {
    const contentElement = document.getElementById('markdown-content');
    if (!contentElement) {
      console.warn('Font size adjustment: markdown-content not found');
      return;
    }

    const currentSize = parseInt(
      window.getComputedStyle(contentElement).fontSize
    );
    const newSize = Math.max(10, currentSize - 2);

    contentElement.style.fontSize = `${newSize}px`;
    this.saveFontSize(newSize);

    console.log(`Font size decreased to ${newSize}px`);
  }

  /**
   * 文字サイズを拡大する
   *
   * @method increaseFontSize
   * @description マークダウンコンテンツの文字サイズを2px拡大します（最大28px）
   * @returns {void} 戻り値なし
   * @since 1.1.0
   */
  increaseFontSize() {
    const contentElement = document.getElementById('markdown-content');
    if (!contentElement) {
      console.warn('Font size adjustment: markdown-content not found');
      return;
    }

    const currentSize = parseInt(
      window.getComputedStyle(contentElement).fontSize
    );
    const newSize = Math.min(28, currentSize + 2);

    contentElement.style.fontSize = `${newSize}px`;
    this.saveFontSize(newSize);

    console.log(`Font size increased to ${newSize}px`);
  }

  /**
   * 文字サイズをセーフストレージに保存する
   *
   * @method saveFontSize
   * @param {number} fontSize - 保存する文字サイズ（ピクセル）
   * @description SafeStorageを使用して文字サイズを永続化します
   * @returns {void} 戻り値なし
   * @since 1.1.0
   */
  saveFontSize(fontSize) {
    if (window.SafeStorage) {
      window.SafeStorage.setItem('markdown-font-size', fontSize.toString());
    }
  }

  /**
   * セーフストレージから文字サイズを復元する
   *
   * @method restoreFontSize
   * @description 保存された文字サイズをセーフストレージから復元して適用します
   * @returns {void} 戻り値なし
   * @since 1.1.0
   */
  restoreFontSize() {
    if (!window.SafeStorage) {
      return;
    }

    window.SafeStorage.getItem('markdown-font-size', saved => {
      if (saved) {
        try {
          const fontSize = parseInt(saved);
          if (!isNaN(fontSize) && fontSize >= 10 && fontSize <= 28) {
            const contentElement = document.getElementById('markdown-content');
            if (contentElement) {
              contentElement.style.fontSize = `${fontSize}px`;
              console.log(`Font size restored to ${fontSize}px`);
            }
          }
        } catch (error) {
          console.warn('Failed to restore font size:', error);
        }
      }
    });
  }

  toggleSourceView() {
    const contentEl = document.getElementById('markdown-content');
    if (!contentEl) {
      return;
    }

    if (this.isEditViewActive()) {
      this.closeEditView();
    }

    let sourceEl = document.getElementById('source-view-container');
    const btn = this.toolbarElement.querySelector('#source-toggle-btn');
    const rawMd = document.body.dataset.originalMarkdown || '';

    if (!sourceEl) {
      sourceEl = document.createElement('pre');
      sourceEl.id = 'source-view-container';
      sourceEl.className = 'source-view-container';
      contentEl.parentElement.appendChild(sourceEl);
    }
    sourceEl.textContent = rawMd;

    this.syncSourceViewLayout(contentEl, sourceEl);

    const isSourceActive = sourceEl.classList.contains('active');
    if (isSourceActive) {
      sourceEl.classList.remove('active');
      contentEl.classList.remove('source-hidden');
      if (btn) {
        btn.classList.remove('active');
      }
    } else {
      sourceEl.classList.add('active');
      contentEl.classList.add('source-hidden');
      if (btn) {
        btn.classList.add('active');
      }
    }

    this.syncSourceViewLayout(contentEl, sourceEl);
  }

  toggleEditView() {
    if (this.isEditViewActive()) {
      this.applyEditChanges();
      return;
    }

    this.openEditView();
  }

  isEditViewActive() {
    const editEl = document.getElementById('edit-view-container');
    return !!editEl?.classList.contains('active');
  }

  openEditView() {
    const contentEl = document.getElementById('markdown-content');
    if (!contentEl) {
      return;
    }

    // Store original content for cancel operation
    this._editOriginalContent = document.body.dataset.originalMarkdown || '';

    this.closeSourceView();

    let editEl = document.getElementById('edit-view-container');
    let editorEl = document.getElementById('markdown-editor-input');

    if (!editEl) {
      editEl = document.createElement('div');
      editEl.id = 'edit-view-container';
      editEl.className = 'edit-view-container';

      // Create action bar with Apply, Save, Cancel buttons
      const actionBar = this.createEditActionBar();

      const editorPane = document.createElement('div');
      editorPane.className = 'edit-pane edit-code-pane';

      editorEl = document.createElement('textarea');
      editorEl.id = 'markdown-editor-input';
      editorEl.className = 'markdown-editor-input';
      editorEl.setAttribute('spellcheck', 'false');
      editorEl.setAttribute('aria-label', 'Markdown source editor');

      editorPane.appendChild(editorEl);

      const previewPane = document.createElement('div');
      previewPane.className = 'edit-pane edit-preview-pane';
      previewPane.appendChild(contentEl);

      const divider = document.createElement('div');
      divider.className = 'edit-pane-divider';

      editEl.appendChild(actionBar);
      editEl.appendChild(editorPane);
      editEl.appendChild(divider);
      editEl.appendChild(previewPane);
      this.container.querySelector('#container')?.appendChild(editEl) ||
        this.container.appendChild(editEl);

      editorEl.addEventListener('input', () => {
        this.updateEditMarkdown(editorEl.value);
      });

      this._setupHeadingSync(editorEl);

      this.setupEditDividerDrag(divider, editEl);
    }

    if (editorEl) {
      editorEl.value = document.body.dataset.originalMarkdown || '';
    }

    contentEl.classList.add('edit-preview-content');
    editEl.classList.add('active');
    document.body.classList.add('edit-mode-active');

    const editBtn = this.toolbarElement.querySelector('#edit-toggle-btn');
    if (editBtn) {
      editBtn.classList.add('active');
    }

    this.syncEditViewLayout(contentEl, editEl);

    if (editorEl) {
      editorEl.focus();
      editorEl.setSelectionRange(0, 0);
      editorEl.scrollTop = 0;
    }

    if (this.searchEngine?.setEditModeActive) {
      this.searchEngine.setEditModeActive(true);
    }
  }

  /**
   * Creates the action bar with Apply, Save, and Cancel buttons for the edit view.
   * @returns {HTMLElement} The action bar element
   */
  createEditActionBar() {
    const actionBar = document.createElement('div');
    actionBar.className = 'edit-action-bar';

    const applyBtn = document.createElement('button');
    applyBtn.className = 'edit-action-btn edit-apply-btn';
    applyBtn.textContent = '反映する';
    applyBtn.title = '編集内容を反映して編集モードを閉じる';
    applyBtn.addEventListener('click', () => this.applyEditChanges());

    const saveBtn = document.createElement('button');
    saveBtn.className = 'edit-action-btn edit-save-btn';
    saveBtn.textContent = '保存する';
    saveBtn.title = 'Markdownファイルを保存';
    saveBtn.addEventListener('click', () => this.saveMarkdownFile());

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'edit-action-btn edit-cancel-btn';
    cancelBtn.textContent = 'キャンセル';
    cancelBtn.title = '編集を破棄して元に戻す';
    cancelBtn.addEventListener('click', () => this.cancelEditChanges());

    actionBar.appendChild(applyBtn);
    actionBar.appendChild(saveBtn);
    actionBar.appendChild(cancelBtn);

    return actionBar;
  }

  /**
   * Applies the edited markdown changes and closes edit mode.
   * Changes are already reflected in the live preview,
   * so this just closes the edit view.
   */
  applyEditChanges() {
    this.closeEditView(false);
  }

  /**
   * Cancels all edits, restores original content, and closes edit mode.
   */
  cancelEditChanges() {
    this.closeEditView(true);
  }

  closeEditView(discardChanges = false) {
    const editEl = document.getElementById('edit-view-container');
    const contentEl = document.getElementById('markdown-content');

    if (this._editUpdateTimer) {
      clearTimeout(this._editUpdateTimer);
      this._editUpdateTimer = null;
    }

    // If cancelling, restore the original content
    if (discardChanges && this._editOriginalContent) {
      const originalContent = this._editOriginalContent;
      document.body.dataset.originalMarkdown = originalContent;
      if (contentEl) {
        if (typeof window.updateMarkdownPreview === 'function') {
          window.updateMarkdownPreview(originalContent);
        } else if (typeof window.renderMarkdown === 'function') {
          contentEl.innerHTML = window.renderMarkdown(originalContent);
          this.refreshAfterMarkdownUpdate();
        }
      }
    }

    if (editEl && contentEl) {
      const container = document.getElementById('container') || this.container;
      container.insertBefore(contentEl, editEl);
      contentEl.classList.remove('edit-preview-content');
      editEl.remove();
    }

    document.body.classList.remove('edit-mode-active');

    if (this.searchEngine?.setEditModeActive) {
      this.searchEngine.setEditModeActive(false);
    }

    const editBtn = this.toolbarElement.querySelector('#edit-toggle-btn');
    if (editBtn) {
      editBtn.classList.remove('active');
    }

    if (this.tocGenerator?.adjustContentMargin) {
      this.tocGenerator.adjustContentMargin();
    }
  }

  closeSourceView() {
    const sourceEl = document.getElementById('source-view-container');
    const contentEl = document.getElementById('markdown-content');
    const sourceBtn = this.toolbarElement.querySelector('#source-toggle-btn');

    if (sourceEl) {
      sourceEl.classList.remove('active');
    }
    if (contentEl) {
      contentEl.classList.remove('source-hidden');
    }
    if (sourceBtn) {
      sourceBtn.classList.remove('active');
    }
  }

  updateEditMarkdown(markdown) {
    document.body.dataset.originalMarkdown = markdown;

    if (this._editUpdateTimer) {
      clearTimeout(this._editUpdateTimer);
    }

    const sequence = ++this._editUpdateSequence;
    this._editUpdateTimer = setTimeout(async () => {
      this._editUpdateTimer = null;

      try {
        if (
          sequence === this._editUpdateSequence &&
          typeof window.updateMarkdownPreview === 'function'
        ) {
          await window.updateMarkdownPreview(markdown);
        } else if (
          sequence === this._editUpdateSequence &&
          typeof window.renderMarkdown === 'function'
        ) {
          const contentEl = document.getElementById('markdown-content');
          if (contentEl) {
            contentEl.innerHTML = window.renderMarkdown(markdown);
            this.refreshAfterMarkdownUpdate();
          }
        }
      } catch (error) {
        console.error('Markdown preview update failed:', error);
        this.setSaveStatus('プレビュー更新失敗', 'error');
      }
    }, window.TIMEOUTS?.STANDARD_DELAY);
  }

  getCurrentMarkdown() {
    const editorEl = document.getElementById('markdown-editor-input');
    if (editorEl && 'value' in editorEl) {
      return editorEl.value;
    }

    return document.body.dataset.originalMarkdown || '';
  }

  getSuggestedMarkdownFileName() {
    const fallback = 'markdown-document.md';

    try {
      const path = decodeURIComponent(window.location.pathname || '');
      const fileName = path.split('/').filter(Boolean).pop();
      if (fileName && /\.(md|markdown|mkd|mdx)$/i.test(fileName)) {
        return fileName;
      }
    } catch (error) {
      console.warn('Could not derive markdown file name:', error);
    }

    return fallback;
  }

  async saveMarkdownFile() {
    const markdown = this.getCurrentMarkdown();
    document.body.dataset.originalMarkdown = markdown;

    const saveBtn = this.toolbarElement?.querySelector('#save-markdown-btn');
    if (saveBtn) {
      saveBtn.disabled = true;
    }

    try {
      await this.writeMarkdownFile(markdown);
      this.setSaveStatus('保存しました', 'success');
    } catch (error) {
      if (error?.name === 'AbortError') {
        this.setSaveStatus('保存をキャンセルしました', 'idle');
        return;
      }

      console.error('Markdown save failed:', error);
      this.setSaveStatus('保存に失敗しました', 'error');
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
      }
    }
  }

  async writeMarkdownFile(markdown) {
    const fileName = this.getSuggestedMarkdownFileName();

    if (typeof window.showSaveFilePicker === 'function') {
      const fileHandle = await window.showSaveFilePicker({
        suggestedName: fileName,
        types: [
          {
            description: 'Markdown file',
            accept: {
              'text/markdown': ['.md', '.markdown', '.mkd', '.mdx'],
            },
          },
        ],
      });
      const writable = await fileHandle.createWritable();
      await writable.write(markdown);
      await writable.close();
      return;
    }

    this.downloadMarkdownFile(markdown, fileName);
  }

  downloadMarkdownFile(markdown, fileName) {
    const blob = new Blob([markdown], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  setSaveStatus(message, status) {
    const saveBtn = this.toolbarElement?.querySelector('#save-markdown-btn');
    if (!saveBtn) {
      return;
    }

    saveBtn.title = message;
    saveBtn.classList.remove('save-success', 'save-error');

    if (status === 'success') {
      saveBtn.classList.add('save-success');
    } else if (status === 'error') {
      saveBtn.classList.add('save-error');
    }

    setTimeout(() => {
      saveBtn.title = 'Markdownを保存';
      saveBtn.classList.remove('save-success', 'save-error');
    }, window.TIMEOUTS?.FILE_ACCESS_CHECK_INTERVAL);
  }

  syncEditViewLayout(contentEl, editEl) {
    editEl.style.marginLeft = '0px';
    editEl.style.marginRight = '0px';
    editEl.style.marginTop =
      editEl.style.marginTop ||
      contentEl.style.marginTop ||
      '0px';
    editEl.style.width = '100%';
    editEl.style.maxWidth = 'none';
    contentEl.style.marginLeft = '';
    contentEl.style.marginRight = '';
    contentEl.style.marginTop = '';
  }

  /**
   * Sets up a draggable divider between editor and preview panes.
   * @param {HTMLElement} divider - The divider element
   * @param {HTMLElement} editEl - The edit view container element
   */
  setupEditDividerDrag(divider, editEl) {
    let isDragging = false;

    divider.addEventListener('mousedown', e => {
      e.preventDefault();
      isDragging = true;
      divider.classList.add('dragging');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';

      const onMove = e => {
        if (!isDragging) {return;}
        const rect = editEl.getBoundingClientRect();
        const mouseXRatio = (e.clientX - rect.left) / rect.width;
        const clampedRatio = Math.max(0.15, Math.min(0.85, mouseXRatio));
        const editorPct = clampedRatio * 100;
        const previewPct = 100 - editorPct;
        editEl.style.gridTemplateColumns = `${editorPct}% 6px ${previewPct}%`;
      };

      const onUp = () => {
        if (!isDragging) {return;}
        isDragging = false;
        divider.classList.remove('dragging');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
      };

      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });
  }

  _setupHeadingSync(editorEl) {
    const sync = () => this._syncCursorHeadingToPreview(editorEl);
    editorEl.addEventListener('click', sync);
    editorEl.addEventListener('keyup', sync);
  }

  _syncCursorHeadingToPreview(editorEl) {
    const text = editorEl.value;
    const cursorPos = editorEl.selectionStart;

    const currentLineIndex = text.substring(0, cursorPos).split('\n').length - 1;
    const currentLine = text.split('\n')[currentLineIndex] || '';

    if (!/^#{1,6}\s/.test(currentLine)) {
      return;
    }

    const allLines = text.split('\n');
    const headingLineIndices = [];
    allLines.forEach((line, i) => {
      if (/^#{1,6}\s/.test(line)) {
        headingLineIndices.push(i);
      }
    });

    const headingRank = headingLineIndices.indexOf(currentLineIndex);
    if (headingRank === -1) {
      return;
    }

    const previewHeadings = document.querySelectorAll(
      '#markdown-content h1, #markdown-content h2, #markdown-content h3, ' +
      '#markdown-content h4, #markdown-content h5, #markdown-content h6'
    );

    if (headingRank >= previewHeadings.length) {
      return;
    }

    const targetHeading = previewHeadings[headingRank];
    const previewPane = document.querySelector('.edit-preview-pane');

    if (previewPane) {
      const paneRect = previewPane.getBoundingClientRect();
      const headingRect = targetHeading.getBoundingClientRect();
      const scrollOffset = headingRect.top - paneRect.top + previewPane.scrollTop - 20;
      previewPane.scrollTo({ top: scrollOffset, behavior: 'smooth' });
    }

    document.querySelectorAll('.heading-sync-highlight').forEach(el => {
      el.classList.remove('heading-sync-highlight');
    });
    targetHeading.classList.add('heading-sync-highlight');
    setTimeout(() => targetHeading.classList.remove('heading-sync-highlight'), 1500);
  }

  refreshAfterMarkdownUpdate() {
    if (this.tocGenerator) {
      this.tocGenerator.destroy();
      this.tocGenerator = null;
    }

    const headings = document.querySelectorAll(
      '#markdown-content h1, #markdown-content h2, #markdown-content h3, #markdown-content h4, #markdown-content h5, #markdown-content h6'
    );
    if (headings.length > 0 && typeof TOCGenerator !== 'undefined') {
      this.tocGenerator = new TOCGenerator();
    }

    const contentEl = document.getElementById('markdown-content');
    const editEl = document.getElementById('edit-view-container');
    const sourceEl = document.getElementById('source-view-container');

    if (contentEl && editEl?.classList.contains('active')) {
      this.syncEditViewLayout(contentEl, editEl);
    } else if (contentEl && sourceEl?.classList.contains('active')) {
      this.syncSourceViewLayout(contentEl, sourceEl);
    }

    if (this.searchEngine?.refreshPreviewSearchIfActive) {
      this.searchEngine.refreshPreviewSearchIfActive();
    }
  }

  syncSourceViewLayout(contentEl, sourceEl) {
    if (this.tocGenerator?.adjustContentMargin) {
      this.tocGenerator.adjustContentMargin();
    }

    const marginLeft = contentEl.style.marginLeft || '0px';
    const marginRight = contentEl.style.marginRight || '0px';

    sourceEl.style.marginLeft = marginLeft;
    sourceEl.style.marginRight = marginRight;
    sourceEl.style.marginTop =
      contentEl.style.marginTop || '0px';
    sourceEl.style.width = 'auto';
    sourceEl.style.maxWidth = this.calculateSourceViewMaxWidth(
      marginLeft,
      marginRight
    );
  }

  calculateSourceViewMaxWidth(marginLeft, marginRight) {
    const safeMarginLeft = marginLeft || '0px';
    const safeMarginRight = marginRight || '0px';
    return `calc(100vw - (${safeMarginLeft}) - (${safeMarginRight}) - 40px)`;
  }

  toggleAutoReload(btn) {
    if (this._autoReloadInterval) {
      clearInterval(this._autoReloadInterval);
      this._autoReloadInterval = null;
      if (btn) {
        btn.classList.remove('active');
      }
      console.log('Auto reload disabled');
      return;
    }

    this._lastContent = document.body.dataset.originalMarkdown || '';

    this._autoReloadInterval = setInterval(async () => {
      try {
        const resp = await fetch(location.href);
        if (!resp.ok) {
          return;
        }
        const newContent = await resp.text();
        if (newContent !== this._lastContent) {
          this._lastContent = newContent;
          document.body.dataset.originalMarkdown = newContent;
          const contentEl = document.getElementById('markdown-content');
          if (contentEl && typeof window.renderMarkdown === 'function') {
            contentEl.innerHTML = window.renderMarkdown(newContent);
          } else {
            location.reload();
          }
        }
      } catch {
        // fetch may fail for file:// protocol
      }
    }, 3000);

    if (btn) {
      btn.classList.add('active');
    }
    console.log('Auto reload enabled (3s interval)');
  }

  destroy() {
    if (this._autoReloadInterval) {
      clearInterval(this._autoReloadInterval);
    }
    if (this.toolbarElement) {
      this.toolbarElement.remove();
    }

    if (this.themeManager) {
      this.themeManager.destroy();
    }

    if (this.searchEngine) {
      this.searchEngine.destroy();
    }

    if (this.tocGenerator) {
      this.tocGenerator.destroy();
    }

    document.body.style.paddingTop = '';
  }

  exportAsHTML() {
    try {
      console.log('HTML Export attempted');

      // サンドボックス環境の検出
      const isSandboxed = this.detectSandboxEnvironment();

      if (isSandboxed) {
        console.log('HTML export blocked in sandbox environment');
        this.showExportErrorMessage();
        return;
      }

      // HTML生成とダウンロード
      const htmlContent = this.generateCompleteHTML();
      this.downloadHTMLFile(htmlContent);
      this.showExportSuccessMessage();
    } catch (error) {
      console.error('HTML export failed:', error);
      this.showExportErrorMessage();
    }
  }

  // PDFエクスポート機能を削除しました
  // コメントアウトされたコードはコード簡素化のため削除

  // 以下のメソッドは、PDF関連の大量コードを削除しました:
  // - exportAsPDF()
  // - generatePDF()
  // - loadPDFLibraries()
  // - generateImageBasedPDF()
  // - generateDirectPDF()
  // - addElementToPDF()
  // - addTextToPDF()
  // - getTextHeight()
  // - prepareElementsForPDF()
  // - renderOptimizedPDF()
  // - renderSafePDF()
  // - fallbackToPrintDialog()
  // - applyPrintStyles()
  // - removePrintStyles()
  // - showPDFGeneratingMessage()
  // - showPDFDirectSuccessMessage()
  // - showPDFSuccessMessage()
  // - removePDFMessages()
  // - showPDFErrorMessage()

  // 重複した旧showExportSuccessMessageメソッドを削除しました

  /**
   * 完全なHTMLファイルを生成する
   * @returns {string} HTMLコンテンツ
   */
  generateCompleteHTML() {
    const markdownContent = document.getElementById('markdown-content');
    if (!markdownContent) {
      throw new Error('Markdown content not found');
    }

    // ページタイトルを取得
    const title = document.title || 'Markdown Document';

    // 現在のスタイルを取得
    const styles = Array.from(document.styleSheets)
      .map(sheet => {
        try {
          return Array.from(sheet.cssRules)
            .map(rule => rule.cssText)
            .join('\n');
        } catch {
          // CORSエラーやアクセスできないスタイルシートをスキップ
          return '';
        }
      })
      .join('\n');

    // HTMLテンプレートを生成
    const htmlTemplate = `<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <style>
        /* リセットスタイル */
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #fff;
            padding: 20px;
            max-width: 1200px;
            margin: 0 auto;
        }
        
        /* Markdownコンテンツのスタイル */
        ${styles}
        
        /* エクスポート用追加スタイル */
        .markdown-content {
            max-width: none;
        }
        
        /* ツールバーや他のUI要素を非表示 */
        .toolbar, .toc-panel, .search-panel {
            display: none !important;
        }
        
        @media print {
            body {
                padding: 0;
            }
        }
    </style>
</head>
<body>
    <div class="markdown-content">
        ${markdownContent.innerHTML}
    </div>
    
    <footer style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #eee; color: #666; font-size: 12px;">
        <p>エクスポート日時: ${new Date().toLocaleString('ja-JP')}</p>
        <p>Generated by Markdown Viewer with Mermaid Chrome Extension</p>
    </footer>
</body>
</html>`;

    return htmlTemplate;
  }

  /**
   * HTMLファイルをダウンロードする
   * @param {string} htmlContent HTMLコンテンツ
   */
  downloadHTMLFile(htmlContent) {
    try {
      // Blobを作成
      const blob = new Blob([htmlContent], {
        type: 'text/html;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);

      // ダウンロードリンクを作成
      const link = document.createElement('a');
      link.href = url;

      // ファイル名を生成（タイトル + タイムスタンプ）
      const timestamp = new Date()
        .toISOString()
        .slice(0, SIZES.ANIMATION_OFFSET)
        .replace(/:/g, '-');
      const title = document.title || 'markdown-document';
      const filename = `${title.replace(/[^a-zA-Z0-9\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/g, '_')}-${timestamp}.html`;

      link.download = filename;
      link.style.display = 'none';

      // ダウンロードを実行
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      console.log(`HTMLファイルをダウンロードしました: ${filename}`);
    } catch (error) {
      console.error('HTMLファイルのダウンロードに失敗しました:', error);
      throw error;
    }
  }

  // === PDF関連コードを完全削除しました ===
  showExportSuccessMessage() {
    const message = document.createElement('div');
    message.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #d4edda;
            border: 1px solid #c3e6cb;
            color: #155724;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: ${window.TIMEOUTS?.MAX_TIMEOUT || window.FALLBACK?.MAX_TIMEOUT};
            font-size: 14px;
            max-width: 350px;
        `;
    message.innerHTML = `
            <div style="display: flex; align-items: center;">
                <span style="font-size: 18px; margin-right: 10px;">✅</span>
                <div>
                    <strong>HTMLエクスポート完了！</strong><br>
                    <small>ファイルをダウンロードしました。</small>
                </div>
            </div>
        `;
    document.body.appendChild(message);

    // Auto-hide after 3 seconds
    setTimeout(() => {
      if (message.parentNode) {
        message.parentNode.removeChild(message);
      }
    }, window.FALLBACK?.NETWORK_TIMEOUT);
  }

  showExportErrorMessage() {
    // 既存のトーストがあれば削除
    const existingToast = document.querySelector('.export-error-toast');
    if (existingToast) {
      existingToast.remove();
    }

    // 印刷エラーと完全に同じスタイル
    const toast = document.createElement('div');
    toast.className = 'export-error-toast';
    toast.innerHTML = `
            <div class="toast-content">
                <div class="toast-icon">⚠️</div>
                <div class="toast-message">
                    <strong>エクスポート機能について</strong><br>
                    この環境ではエクスポート機能を利用できません。<br>
                    ブラウザの印刷機能をご利用ください。
                </div>
                <button class="toast-close">×</button>
            </div>
        `;

    // スタイルを設定 - 印刷エラーと完全に同じ
    toast.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10010;
            max-width: 350px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            animation: slideInRight 0.3s ease;
        `;

    // コンテンツのスタイル
    const content = toast.querySelector('.toast-content');
    content.style.cssText = `
            display: flex;
            align-items: flex-start;
            padding: 16px;
            gap: 12px;
        `;

    // アイコンのスタイル
    const icon = toast.querySelector('.toast-icon');
    icon.style.cssText = `
            font-size: 20px;
            flex-shrink: 0;
        `;

    // メッセージのスタイル
    const message = toast.querySelector('.toast-message');
    message.style.cssText = `
            flex: 1;
            font-size: 14px;
            line-height: 1.4;
            color: #856404;
        `;

    // 閉じるボタンのスタイル
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.style.cssText = `
            background: none;
            border: none;
            font-size: 18px;
            cursor: pointer;
            color: #856404;
            padding: 0;
            width: 24px;
            height: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 4px;
            flex-shrink: 0;
        `;

    // CSSアニメーションを追加
    if (!document.querySelector('#toast-animations')) {
      const style = document.createElement('style');
      style.id = 'toast-animations';
      style.textContent = `
                @keyframes slideInRight {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                
                .toast-close:hover {
                    background: rgba(0,0,0,0.1) !important;
                }
            `;
      document.head.appendChild(style);
    }

    document.body.appendChild(toast);

    // 閉じるボタンのイベントリスナー
    closeBtn.addEventListener('click', () => {
      toast.remove();
    });

    // ホバー効果
    closeBtn.addEventListener('mouseenter', () => {
      closeBtn.style.backgroundColor = 'rgba(0,0,0,0.1)';
    });
    closeBtn.addEventListener('mouseleave', () => {
      closeBtn.style.backgroundColor = 'transparent';
    });

    // 5秒後に自動で閉じる
    setTimeout(() => {
      if (toast.parentNode) {
        toast.remove();
      }
    }, window.TIMEOUTS?.HEAVY_PROCESS_TIMEOUT || window.FALLBACK?.HEAVY_PROCESS_TIMEOUT);
  }
}

// Ensure class is available globally
window.Toolbar = Toolbar;

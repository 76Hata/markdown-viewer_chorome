/**
 * @fileoverview ツールバーボタンの表示順・表示/非表示設定
 */

/** @type {string} SafeStorage / chrome.storage キー */
const TOOLBAR_CONFIG_STORAGE_KEY = 'toolbar-button-config';

/** @type {Set<string>} 表示/非表示の切替不可（常に表示）のボタンID */
const ALWAYS_VISIBLE_BUTTON_IDS = new Set(['settings', 'hide']);

/**
 * 設定対象のツールバーボタン定義（drag-handle は固定のため含めない）
 * @type {Array<{id: string, icon: string, description: string}>}
 */
const TOOLBAR_BUTTON_DEFINITIONS = [
  { id: 'search', icon: '🔍', description: '検索 (Ctrl+F)' },
  { id: 'theme', icon: '🎨', description: 'テーマを選択 (Ctrl+Shift+U)' },
  { id: 'print', icon: '🖨️', description: '印刷 (Ctrl+Shift+P)' },
  { id: 'font-decrease', icon: 'A-', description: '文字サイズ縮小 (Ctrl+Alt+-)' },
  { id: 'font-increase', icon: 'A+', description: '文字サイズ拡大 (Ctrl+Alt+=)' },
  { id: 'edit', icon: '✎', description: '編集モード切替 (Ctrl+E)' },
  { id: 'save', icon: '💾', description: 'Markdownを保存 (Ctrl+S)' },
  { id: 'source', icon: '</>', description: 'ソース表示切替 (Ctrl+Alt+S)' },
  { id: 'auto-reload', icon: '🔄', description: '自動リロード ON/OFF (Ctrl+Alt+R)' },
  { id: 'export', icon: '📤', description: 'HTMLエクスポート (Ctrl+Shift+E)' },
  { id: 'settings', icon: '⚙️', description: '設定 (Ctrl+,)' },
  { id: 'hide', icon: '✕', description: 'ツールバーを隠す (F11)' },
];

/**
 * ツールバーボタンのキーボードショートカット定義
 * @type {Array<{id: string, ctrl?: boolean, shift?: boolean, alt?: boolean, key: string}>}
 */
const TOOLBAR_SHORTCUT_SPECS = [
  { id: 'search', ctrl: true, key: 'f' },
  { id: 'theme', ctrl: true, shift: true, key: 'u' },
  { id: 'print', ctrl: true, shift: true, key: 'p' },
  { id: 'font-decrease', ctrl: true, alt: true, key: '-' },
  { id: 'font-increase', ctrl: true, alt: true, key: '=' },
  { id: 'edit', ctrl: true, key: 'e' },
  { id: 'save', ctrl: true, key: 's' },
  { id: 'source', ctrl: true, alt: true, key: 's' },
  { id: 'auto-reload', ctrl: true, alt: true, key: 'r' },
  { id: 'export', ctrl: true, shift: true, key: 'e' },
  { id: 'settings', ctrl: true, key: ',' },
  { id: 'hide', key: 'F11' },
];

/**
 * デフォルト設定（上から順にツールバー左方向）
 * @returns {Array<{id: string, visible: boolean}>}
 */
function getDefaultToolbarConfig() {
  return TOOLBAR_BUTTON_DEFINITIONS.map(def => ({
    id: def.id,
    visible: true,
  }));
}

/**
 * 保存値を既定定義とマージして正規化
 * @param {unknown} saved
 * @returns {Array<{id: string, visible: boolean}>}
 */
function normalizeToolbarConfig(saved) {
  const defaults = getDefaultToolbarConfig();
  if (!saved || !Array.isArray(saved)) {
    return defaults;
  }

  const knownIds = new Set(
    TOOLBAR_BUTTON_DEFINITIONS.map(def => def.id)
  );
  const result = [];
  const seen = new Set();

  saved.forEach(item => {
    if (!item || typeof item.id !== 'string' || !knownIds.has(item.id)) {
      return;
    }
    if (seen.has(item.id)) {
      return;
    }
    seen.add(item.id);
    result.push({
      id: item.id,
      visible: ALWAYS_VISIBLE_BUTTON_IDS.has(item.id)
        ? true
        : item.visible !== false,
    });
  });

  defaults.forEach(def => {
    if (!seen.has(def.id)) {
      result.push({ ...def });
    }
  });

  return result;
}

/**
 * ボタン定義を ID で取得
 * @param {string} id
 * @returns {{id: string, icon: string, description: string}|undefined}
 */
function getToolbarButtonDefinition(id) {
  return TOOLBAR_BUTTON_DEFINITIONS.find(def => def.id === id);
}

/**
 * 常時表示（非表示不可）のボタンかどうか
 * @param {string} id
 * @returns {boolean}
 */
function isAlwaysVisibleButton(id) {
  return ALWAYS_VISIBLE_BUTTON_IDS.has(id);
}

/**
 * 修飾キー状態がショートカット定義と一致するか
 * @param {KeyboardEvent|{ctrlKey?: boolean, metaKey?: boolean, shiftKey?: boolean, altKey?: boolean, key?: string}} event
 * @param {{ctrl?: boolean, shift?: boolean, alt?: boolean, key: string}} spec
 * @returns {boolean}
 */
function matchesToolbarShortcut(event, spec) {
  const needsCtrl = spec.ctrl === true;
  const needsShift = spec.shift === true;
  const needsAlt = spec.alt === true;
  const ctrlActive = !!(event.ctrlKey || event.metaKey);
  const shiftActive = !!event.shiftKey;
  const altActive = !!event.altKey;

  if (needsCtrl !== ctrlActive) {
    return false;
  }
  if (needsShift !== shiftActive) {
    return false;
  }
  if (needsAlt !== altActive) {
    return false;
  }

  const eventKey = (event.key || '').toLowerCase();
  const specKey = spec.key.toLowerCase();

  if (specKey === 'f11') {
    return eventKey === 'f11';
  }

  if (specKey === '=' && (eventKey === '=' || eventKey === '+')) {
    return true;
  }

  if (specKey === '-' && (eventKey === '-' || eventKey === '_')) {
    return true;
  }

  return eventKey === specKey;
}

/**
 * キーボードイベントに一致するツールバーボタンIDを返す
 * @param {KeyboardEvent|{ctrlKey?: boolean, metaKey?: boolean, shiftKey?: boolean, altKey?: boolean, key?: string}} event
 * @returns {string|null}
 */
function getToolbarShortcutActionId(event) {
  for (const spec of TOOLBAR_SHORTCUT_SPECS) {
    if (matchesToolbarShortcut(event, spec)) {
      return spec.id;
    }
  }
  return null;
}

/**
 * 設定を読み込む
 * @param {(config: Array<{id: string, visible: boolean}>) => void} callback
 */
function loadToolbarConfig(callback) {
  const finish = raw => {
    let parsed = raw;
    if (typeof raw === 'string') {
      try {
        parsed = JSON.parse(raw);
      } catch (_e) {
        parsed = null;
      }
    }
    callback(normalizeToolbarConfig(parsed));
  };

  if (
    typeof chrome !== 'undefined' &&
    chrome.storage &&
    chrome.storage.sync
  ) {
    chrome.storage.sync.get([TOOLBAR_CONFIG_STORAGE_KEY], result => {
      finish(result[TOOLBAR_CONFIG_STORAGE_KEY]);
    });
    return;
  }

  if (typeof window !== 'undefined' && window.SafeStorage) {
    window.SafeStorage.getItem(TOOLBAR_CONFIG_STORAGE_KEY, finish);
    return;
  }

  finish(null);
}

/**
 * 設定を保存
 * @param {Array<{id: string, visible: boolean}>} config
 * @param {() => void} [callback]
 */
function saveToolbarConfig(config, callback) {
  const normalized = normalizeToolbarConfig(config);
  const payload = JSON.stringify(normalized);

  const done = () => {
    if (callback) {
      callback();
    }
  };

  if (
    typeof chrome !== 'undefined' &&
    chrome.storage &&
    chrome.storage.sync
  ) {
    chrome.storage.sync.set(
      { [TOOLBAR_CONFIG_STORAGE_KEY]: normalized },
      done
    );
    return;
  }

  if (typeof window !== 'undefined' && window.SafeStorage) {
    window.SafeStorage.setItem(TOOLBAR_CONFIG_STORAGE_KEY, payload);
    done();
    return;
  }

  done();
}

const ToolbarConfig = {
  STORAGE_KEY: TOOLBAR_CONFIG_STORAGE_KEY,
  DEFINITIONS: TOOLBAR_BUTTON_DEFINITIONS,
  SHORTCUT_SPECS: TOOLBAR_SHORTCUT_SPECS,
  ALWAYS_VISIBLE_IDS: ALWAYS_VISIBLE_BUTTON_IDS,
  getDefaultConfig: getDefaultToolbarConfig,
  normalizeConfig: normalizeToolbarConfig,
  getDefinition: getToolbarButtonDefinition,
  isAlwaysVisible: isAlwaysVisibleButton,
  matchesShortcut: matchesToolbarShortcut,
  getShortcutActionId: getToolbarShortcutActionId,
  loadConfig: loadToolbarConfig,
  saveConfig: saveToolbarConfig,
};

if (typeof window !== 'undefined') {
  window.ToolbarConfig = ToolbarConfig;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ToolbarConfig;
}

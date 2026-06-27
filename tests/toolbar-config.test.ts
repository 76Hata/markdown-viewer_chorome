import fs from 'fs';
import path from 'path';

const loadScript = (relativePath: string) => {
  const source = fs.readFileSync(
    path.join(__dirname, '..', relativePath),
    'utf8'
  );
  const script = new Function(source);
  script();
};

describe('ToolbarConfig', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    loadScript('js/toolbar-config.js');
  });

  test('デフォルト設定は定義順で全ボタンが表示', () => {
    const config = (global as any).ToolbarConfig.getDefaultConfig();
    expect(config).toHaveLength(12);
    expect(config.every((item: { visible: boolean }) => item.visible)).toBe(
      true
    );
    expect(config[0].id).toBe('search');
    expect(config[config.length - 1].id).toBe('hide');
  });

  test('normalizeConfig は未知IDを除外し不足分を補完', () => {
    const normalized = (global as any).ToolbarConfig.normalizeConfig([
      { id: 'hide', visible: false },
      { id: 'search', visible: true },
      { id: 'unknown', visible: true },
    ]);

    expect(normalized[0]).toEqual({ id: 'hide', visible: true });
    expect(normalized[1]).toEqual({ id: 'search', visible: true });
    expect(normalized.find((item: { id: string }) => item.id === 'theme')).toEqual(
      { id: 'theme', visible: true }
    );
    expect(
      normalized.some((item: { id: string }) => item.id === 'unknown')
    ).toBe(false);
  });

  test('settings ボタンは保存値が false でも常に表示', () => {
    const normalized = (global as any).ToolbarConfig.normalizeConfig([
      { id: 'settings', visible: false },
      { id: 'search', visible: true },
    ]);

    expect(
      normalized.find((item: { id: string }) => item.id === 'settings')
    ).toEqual({ id: 'settings', visible: true });
    expect((global as any).ToolbarConfig.isAlwaysVisible('settings')).toBe(
      true
    );
    expect((global as any).ToolbarConfig.isAlwaysVisible('search')).toBe(false);
  });

  test('hide ボタンは保存値が false でも常に表示', () => {
    const normalized = (global as any).ToolbarConfig.normalizeConfig([
      { id: 'hide', visible: false },
      { id: 'search', visible: true },
    ]);

    expect(
      normalized.find((item: { id: string }) => item.id === 'hide')
    ).toEqual({ id: 'hide', visible: true });
    expect((global as any).ToolbarConfig.isAlwaysVisible('hide')).toBe(true);
  });

  test('getShortcutActionId がショートカット定義を解決', () => {
    expect(
      (global as any).ToolbarConfig.getShortcutActionId({
        ctrlKey: true,
        metaKey: false,
        shiftKey: true,
        altKey: false,
        key: 'P',
      })
    ).toBe('print');

    expect(
      (global as any).ToolbarConfig.getShortcutActionId({
        ctrlKey: true,
        metaKey: false,
        shiftKey: false,
        altKey: false,
        key: ',',
      })
    ).toBe('settings');

    expect(
      (global as any).ToolbarConfig.getShortcutActionId({
        ctrlKey: false,
        metaKey: false,
        shiftKey: false,
        altKey: false,
        key: 'F11',
      })
    ).toBe('hide');
  });

  test('saveConfig / loadConfig が chrome.storage.sync 経由で動作', () => {
    const storage: Record<string, unknown> = {};
    const syncGet = jest.fn((keys, callback) => {
      const key = Array.isArray(keys) ? keys[0] : Object.keys(keys)[0];
      callback({ [key]: storage[key] });
    });
    const syncSet = jest.fn((data, callback) => {
      Object.assign(storage, data);
      if (callback) {
        callback();
      }
    });

    (global as any).chrome.storage.sync.get = syncGet;
    (global as any).chrome.storage.sync.set = syncSet;

    const customConfig = [
      { id: 'print', visible: true },
      { id: 'search', visible: false },
    ];

    (global as any).ToolbarConfig.saveConfig(customConfig);

    return new Promise<void>(resolve => {
      (global as any).ToolbarConfig.loadConfig(
        (loaded: Array<{ id: string; visible: boolean }>) => {
          expect(loaded[0]).toEqual({ id: 'print', visible: true });
          expect(loaded[1]).toEqual({ id: 'search', visible: false });
          expect(syncSet).toHaveBeenCalled();
          expect(syncGet).toHaveBeenCalled();
          resolve();
        }
      );
    });
  });
});

/**
 * @fileoverview Task List Styler - GFM Task List Support
 *
 * このファイルは、GitHub Flavored Markdown（GFM）のタスクリスト機能をスタイリングします。
 * マークダウンの以下の形式をサポートします：
 * - [ ] 未完了のタスク
 * - [x] 完了したタスク
 *
 * @author 76Hata
 * @version 1.0.0
 * @since 1.1.0
 */

/**
 * タスクリストスタイラークラス
 * GitHub Flavored Markdownのタスクリスト要素にスタイルを適用します
 *
 * @class TaskListStyler
 * @description このクラスは以下の機能を提供します：
 * - タスクリストアイテムの検出
 * - タスクリストコンテナのスタイリング
 * - チェックボックスの表示カスタマイズ
 * - チェックボックスの読み取り専用化
 *
 * @example
 * // ページロード時に自動的に初期化
 * if (typeof TaskListStyler !== 'undefined') {
 *   new TaskListStyler();
 * }
 *
 * @author 76Hata
 * @since 1.1.0
 */
class TaskListStyler {
  /**
   * TaskListStylerクラスのコンストラクタ
   *
   * @constructor
   * @description コンストラクタが呼ばれると自動的にinit()メソッドを実行します
   * @since 1.0.0
   */
  constructor() {
    this.init();
  }

  /**
   * タスクリストスタイラーの初期化処理
   *
   * @method init
   * @description マークダウンコンテンツ内のタスクリスト要素を検出し、
   *              適切なスタイルとクラスを適用します。
   * @returns {void} 戻り値なし
   * @since 1.0.0
   */
  init() {
    try {
      const markdownContent = document.getElementById('markdown-content');

      if (!markdownContent) {
        console.warn('TaskListStyler: markdown-content element not found');
        return;
      }

      // Find all list items containing checkboxes
      const listItems = markdownContent.querySelectorAll('li');
      let taskListCount = 0;

      listItems.forEach(li => {
        const checkbox = li.querySelector('input[type="checkbox"]');

        if (checkbox) {
          // Mark this list item as a task list item
          li.classList.add('task-list-item');

          // Make checkbox read-only (disabled)
          checkbox.disabled = true;

          // Find the parent ul/ol and mark it as task-list
          const parentList = li.parentElement;
          if (parentList && (parentList.tagName === 'UL' || parentList.tagName === 'OL')) {
            // Only add task-list class if not already present
            if (!parentList.classList.contains('task-list')) {
              parentList.classList.add('task-list');
            }
          }

          taskListCount++;
        }
      });

      if (taskListCount > 0) {
        console.log(`✅ TaskListStyler initialized: ${taskListCount} task list items found`);
      } else {
        console.log('TaskListStyler: No task list items found');
      }
    } catch (error) {
      console.error('TaskListStyler initialization error:', error);
    }
  }

  /**
   * タスクリストスタイラーの破棄処理
   *
   * @method destroy
   * @description 必要に応じてリソースをクリーンアップします
   * @returns {void} 戻り値なし
   * @since 1.0.0
   */
  destroy() {
    // Currently no resources to clean up
    // But keeping this method for future extensibility
  }
}

// Ensure class is available globally
window.TaskListStyler = TaskListStyler;

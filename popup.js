/**
 * @fileoverview Popup Script - Markdown Viewer with Mermaid Chrome拡張機能
 *
 * このファイルは、Chrome拡張機能のポップアップウィンドウの動作を制御します。
 * ファイルアクセス権限の確認、Cipher状態の確認、各種テスト機能の提供を行います。
 *
 * @author 76Hata
 * @version 2.0.0
 * @since 1.0.0
 *
 * @requires chrome.extension - Chrome拡張機能API
 * @requires chrome.runtime - Chrome拡張機能ランタイムAPI
 * @requires chrome.tabs - Chrome拡張機能タブAPI
 */

/**
 * DOMContentLoadedイベントリスナー
 * ポップアップウィンドウが読み込み完了したときに実行される初期化関数
 *
 * @description ファイルアクセス状態の確認、Cipher状態の確認、イベントリスナーの設定を行います
 * @listens DOMContentLoaded
 * @since 1.0.0
 */
document.addEventListener('DOMContentLoaded', function () {
  checkFileAccessStatus();
  checkCipherStatus();
  setupEventListeners();
});

/**
 * ファイルアクセス権限の状態を確認して表示する関数
 *
 * @description Chrome拡張機能の「ファイルのURLへのアクセスを許可する」設定を確認し、
 *              ポップアップウィンドウに適切な状態メッセージを表示します。
 * @function checkFileAccessStatus
 * @since 1.0.0
 *
 * @returns {void} 戻り値なし。DOM要素を直接更新します。
 *
 * @example
 * // ファイルアクセス権限の状態を手動で再確認する場合
 * checkFileAccessStatus();
 */
async function checkFileAccessStatus() {
  /** @type {HTMLElement} ステータスメッセージを表示するコンテナ要素 */
  const statusContainer = document.getElementById('status-container');

  /** @type {HTMLElement} */

  try {
    // Chrome拡張機能APIを使用してファイルアクセス権限をチェック
    if (chrome.extension && chrome.extension.isAllowedFileSchemeAccess) {
      /** @type {boolean} ファイルアクセス権限の有無 */
      const hasAccess = await chrome.extension.isAllowedFileSchemeAccess();

      if (hasAccess) {
        // Clear existing content
        statusContainer.textContent = '';

        const statusDiv = document.createElement('div');
        statusDiv.className = 'status working';
        statusDiv.textContent = '✅ ローカルファイルアクセス: 有効';

        const brElement = document.createElement('br');
        statusDiv.appendChild(brElement);

        const smallElement = document.createElement('small');
        smallElement.textContent = 'Markdownファイルを開いて使用できます';
        statusDiv.appendChild(smallElement);

        statusContainer.appendChild(statusDiv);
      } else {
        // Clear existing content
        statusContainer.textContent = '';

        const statusDiv = document.createElement('div');
        statusDiv.className = 'status needs-setup';
        statusDiv.textContent = '⚠️ ローカルファイルアクセス: 無効';

        const brElement = document.createElement('br');
        statusDiv.appendChild(brElement);

        const smallElement = document.createElement('small');
        smallElement.textContent = '設定が必要です';
        statusDiv.appendChild(smallElement);

        statusContainer.appendChild(statusDiv);
      }
    } else {
      // Manifest V3やその他の制限によりAPIが利用できない場合
      statusContainer.textContent = '';

      const statusDiv = document.createElement('div');
      statusDiv.className = 'status needs-setup';
      statusDiv.textContent = '❓ ファイルアクセス状態: 確認できません';

      const brElement = document.createElement('br');
      statusDiv.appendChild(brElement);

      const smallElement = document.createElement('small');
      smallElement.textContent = '設定を確認してください';
      statusDiv.appendChild(smallElement);

      statusContainer.appendChild(statusDiv);
    }
  } catch (error) {
    console.error('Error checking file access status:', error);
    statusContainer.textContent = '';

    const statusDiv = document.createElement('div');
    statusDiv.className = 'status needs-setup';
    statusDiv.textContent = '⚠️ 設定確認中にエラーが発生しました';

    const brElement = document.createElement('br');
    statusDiv.appendChild(brElement);

    const smallElement = document.createElement('small');
    smallElement.textContent = '手動で設定を確認してください';
    statusDiv.appendChild(smallElement);

    statusContainer.appendChild(statusDiv);
  }
}

/**
 * Cipherサービスの状態を確認して表示する関数
 *
 * @description バックグラウンドスクリプトにメッセージを送信してCipherサービスの
 *              自動起動設定と初期化状態を確認し、ポップアップに表示します。
 * @function checkCipherStatus
 * @since 1.0.0
 *
 * @returns {void} 戻り値なし。DOM要素を直接更新します。
 *
 * @example
 * // Cipherサービスの状態を手動で再確認する場合
 * checkCipherStatus();
 */
function checkCipherStatus() {
  // バックグラウンドスクリプトにCipherサービスの状態確認を要求
  chrome.runtime.sendMessage(
    { action: 'checkCipherStatus' },
    function (response) {
      /** @type {HTMLElement|null} Cipher状態表示用コンテナ */
      const cipherContainer = document.getElementById(
        'cipher-status-container'
      );
      if (!cipherContainer) {
        // Cipher状態表示コンテナが存在しない場合は作成
        const statusContainer = document.getElementById('status-container');
        const cipherDiv = document.createElement('div');
        cipherDiv.id = 'cipher-status-container';
        statusContainer.parentNode.insertBefore(
          cipherDiv,
          statusContainer.nextSibling
        );
      }

      /** @type {HTMLElement} Cipher状態表示用コンテナ */
      const container = document.getElementById('cipher-status-container');
      if (response && response.success) {
        if (response.autoStart) {
          /** @type {string} 初期化日時の文字列表記 */
          const initDate = response.initialized
            ? new Date(response.initialized).toLocaleString()
            : '不明';

          container.textContent = '';
          const statusDiv = document.createElement('div');
          statusDiv.className = 'status working';
          statusDiv.textContent = '🔐 Cipher: 自動起動有効';

          const brElement = document.createElement('br');
          statusDiv.appendChild(brElement);

          const smallElement = document.createElement('small');
          smallElement.textContent = `初期化済み (${initDate})`;
          statusDiv.appendChild(smallElement);

          container.appendChild(statusDiv);
        } else {
          container.textContent = '';
          const statusDiv = document.createElement('div');
          statusDiv.className = 'status needs-setup';
          statusDiv.textContent = '🔐 Cipher: 未設定';

          const brElement = document.createElement('br');
          statusDiv.appendChild(brElement);

          const smallElement = document.createElement('small');
          smallElement.textContent = '自動起動を有効にしてください';
          statusDiv.appendChild(smallElement);

          container.appendChild(statusDiv);
        }
      } else {
        container.textContent = '';
        const statusDiv = document.createElement('div');
        statusDiv.className = 'status needs-setup';
        statusDiv.textContent = '🔐 Cipher: 状態確認エラー';

        const brElement = document.createElement('br');
        statusDiv.appendChild(brElement);

        const smallElement = document.createElement('small');
        smallElement.textContent = '設定を確認してください';
        statusDiv.appendChild(smallElement);

        container.appendChild(statusDiv);
      }
    }
  );
}

/**
 * イベントリスナーを設定する関数
 *
 * @description ポップアップウィンドウ内の各ボタンとUI要素にイベントリスナーを設定し、
 *              ユーザーの操作に応じた処理を定義します。
 * @function setupEventListeners
 * @since 1.0.0
 *
 * @returns {void} 戻り値なし
 *
 * @example
 * // ポップアップ初期化時に呼び出される
 * setupEventListeners();
 */
function setupEventListeners() {
  // Chrome拡張機能設定ページを開く
  document
    .getElementById('open-extensions')
    .addEventListener('click', function () {
      chrome.tabs.create({
        url: 'chrome://extensions/?id=' + chrome.runtime.id,
      });
      window.close();
    });

  // Cipher test functions
  document
    .getElementById('test-cipher-init')
    ?.addEventListener('click', function () {
      chrome.runtime.sendMessage(
        { action: 'initializeCipher' },
        function (response) {
          if (response && response.success) {
            console.log('Cipher initialization requested');
            // Refresh cipher status after a short delay
            setTimeout(
              checkCipherStatus,
              window.TIMEOUTS?.LONG_DELAY || window.FALLBACK?.LONG_DELAY
            );
          }
        }
      );
    });

  document
    .getElementById('test-cipher-status')
    ?.addEventListener('click', function () {
      checkCipherStatus();
    });
}

/**
 * 定期的な状態更新処理
 *
 * @description ポップアップが開いている間、3秒おきに
 *              ファイルアクセス権限とCipherサービスの状態を更新します。
 * @type {number} インターバルID（必要に応じてクリア可能）
 * @since 1.0.0
 *
 * @example
 * // インターバルをクリアする場合
 * clearInterval(_statusUpdateInterval);
 */
const _statusUpdateInterval = setInterval(() => {
  checkFileAccessStatus();
  checkCipherStatus();
}, window.TIMEOUTS?.NETWORK_TIMEOUT || window.FALLBACK?.NETWORK_TIMEOUT);

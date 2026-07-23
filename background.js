/**
 * インストール直後に設定画面を開き、ローカルルート未設定での誤動作を防ぐ。
 */
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    chrome.runtime.openOptionsPage();
  }
});

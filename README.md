# Open GitHub in Editor

GitHub の **Files changed / Conversation / blob** から、ローカルの Cursor または VS Code で同じファイル・行を開く最小 Chrome 拡張です。

- リポジトリ: https://github.com/iwasakitakuya1225/open-github-in-editor
- プライバシーポリシー: https://github.com/iwasakitakuya1225/open-github-in-editor/blob/main/PRIVACY.md

- 権限: `storage` と `https://github.com/*` のみ
- 通信なし（設定は `chrome.storage.sync` のみ）
- ビルドなし（素の JS。中身をそのまま読める）

## インストール（Load unpacked）

1. Chrome で `chrome://extensions` を開く
2. **デベロッパーモード** を ON
3. **パッケージ化されていない拡張機能を読み込む** → このフォルダを選択
4. 拡張アイコンをクリックし、ローカル親ディレクトリを保存する

例:

```text
/Users/you/Documents/GitHub
```

`https://github.com/owner/my-repo/...` のファイルは次に解決されます。

```text
/Users/you/Documents/GitHub/my-repo/<相対パス>:<行>
```

## 使い方

1. 対象リポジトリを Cursor / VS Code で開いておく（推奨）
2. GitHub の PR → **Files changed**（新 UI の `/changes` も可）
3. 拡張設定で開くエディタ（**Cursor** / **VS Code**）を選ぶ
4. ファイルだけ開く: ファイル右上 **…** → **Cursorで開く** / **VS Codeで開く**
5. 特定行を開く: 行右の **▼** メニュー → 同上

`/pull/*/changes`（新 Files changed）と `/files`（旧 UI）の両方に対応しています。

### 何も出ないとき

1. `chrome://extensions` で本拡張の **再読み込み**
2. GitHub タブをハードリロード（⌘⇧R）
3. DevTools Console に `[open-github-in-editor] content script loaded` が出るか確認
4. 設定が空なら親ディレクトリを保存する

起動 URL の形:

```text
cursor://file/Users/you/Documents/GitHub/my-repo/src/app.ts:51
vscode://file/Users/you/Documents/GitHub/my-repo/src/app.ts:51
```

## ファイル構成

| ファイル | 役割 |
|---|---|
| `manifest.json` | 権限・content script 定義 |
| `content.js` | GitHub DOM にボタン注入 / `cursor://`・`vscode://` 起動 |
| `content.css` | ボタン見た目 |
| `options.html` / `options.js` | ローカル親パス設定 |
| `background.js` | 初回インストール時に設定を開くだけ |
| `icons/` | アイコン |
| `PRIVACY.md` | プライバシーポリシー |
| `store/` | Chrome Web Store 申請用素材 |

## 注意

- リポジトリの clone 場所が `{親}/{repo名}` である前提です（`ghq` の `owner/repo` 配置には未対応）
- GitHub UI 変更でセレクタが外れたら `content.js` の注入箇所を直す必要があります
- Cursor は `cursor://`、VS Code は `vscode://` が OS に登録されている必要があります（通常はインストール時に登録済み）

# Chrome Web Store 申請用テキスト

ダッシュボードへコピペして使う。画像は同フォルダの PNG をアップロードする。

## 基本情報

| 項目 | 値 |
|---|---|
| 名前 | Open GitHub in Editor |
| 言語 | 日本語（必要なら English も追加） |
| カテゴリ | Developer Tools |
| 公開範囲 | Unlisted 推奨（社内・自分用） / Public も可 |

## 短い説明（manifest / Summary）

132 文字以内。manifest.json と揃えている。

```text
GitHub の Files changed / blob から Cursor または VS Code で同ファイル・同行を開く
```

English（任意）:

```text
Open the same file and line from GitHub PR diffs in Cursor or VS Code.
```

## 詳細説明（Store listing）

```text
GitHub の Pull Request（Files changed）やファイル表示から、ローカルの Cursor / VS Code で同じファイル・同じ行を開けます。

【できること】
・ファイル右上の「…」メニューから、ファイルをエディタで開く
・行の「▼」メニューから、その行をエディタで開く
・開くエディタを Cursor / VS Code から選択

【使い方】
1. 拡張をインストールし、アイコンから設定を開く
2. ローカルリポジトリの親ディレクトリを保存（例: /Users/you/Documents/GitHub）
3. 開くエディタ（Cursor または VS Code）を選ぶ
4. GitHub の PR → Files changed でメニューから開く

【パスの解決】
GitHub の owner/repo を {親ディレクトリ}/{repo}/{相対パス} に対応づけます。
リポジトリが親ディレクトリ直下に clone されている必要があります。

【プライバシー】
・外部サーバーへの通信はありません
・設定は chrome.storage.sync にのみ保存します（親ディレクトリ・エディタ選択など）
・GitHub のページ内容を収集・送信しません

GitHub / Cursor / VS Code は各社の商標です。本拡張はそれらと提携・公認されたものではありません。
```

English（任意）:

```text
Open the same file and line from GitHub Pull Request diffs in your local Cursor or VS Code.

Features:
• Open a file from the file “…” menu
• Open a specific line from the line “▼” menu
• Choose Cursor or VS Code as the target editor

Setup:
1. Install the extension and open its options
2. Save the parent directory of your local repositories
3. Choose Cursor or VS Code
4. On GitHub Files changed, use the injected menu items

Path mapping:
Resolves GitHub owner/repo to {parent}/{repo}/{relative path}.
Repositories must be cloned directly under the parent directory.

Privacy:
• No network requests to external servers
• Settings are stored only in chrome.storage.sync
• Does not collect or transmit GitHub page contents

GitHub, Cursor, and VS Code are trademarks of their respective owners. This extension is not affiliated with or endorsed by them.
```

## 権限の説明（審査用）

ダッシュボードの Privacy / 権限質問への回答案。

### storage

```text
ローカルリポジトリの親ディレクトリ、開くエディタ（Cursor / VS Code）、メニュー表示の ON/OFF を保存するために使用します。外部へ送信しません。
```

### Host permission: https://github.com/*

```text
GitHub の Files changed / blob 画面に「エディタで開く」メニュー項目を追加するために必要です。github.com 以外のサイトでは動作しません。ページ内容の収集・送信は行いません。
```

### 単一目的（Single purpose）

```text
GitHub 上のファイル・行を、ローカルのコードエディタ（Cursor または VS Code）で開くこと。
```

### データ利用

| 質問の趣旨 | 回答 |
|---|---|
| 個人情報を収集するか | いいえ |
| ウェブサイトの内容を収集するか | いいえ（DOM にメニューを差し込むのみ） |
| リモートコードを使うか | いいえ |
| 売却・広告目的か | いいえ |

Privacy practices で選べる場合の目安:

- Personally identifiable information: **No**
- Health information: **No**
- Financial and payment information: **No**
- Authentication information: **No**
- Personal communications: **No**
- Location: **No**
- Web history: **No**（GitHub 閲覧履歴は保存しない）
- User activity: **No**
- Website content: **No**（送信しない。ローカルで path/line を組み立てて `cursor://` / `vscode://` を起動するのみ）

## アップロードする画像

| ファイル | 用途 | サイズ |
|---|---|---|
| `icon-128.png` | ストアアイコン | 128×128 |
| `promo-small-440x280.png` | Small promo tile | 440×280 |
| `promo-marquee-1400x560.png` | Marquee promo tile | 1400×560 |
| `screenshot-1280x800.png` | スクリーンショット（モック） | 1280×800 |

補足:

- 審査・掲載品質を上げるなら、実機の GitHub 画面スクショ（メニューに「Cursorで開く」が出ているもの）を `screenshot-1280x800.png` の代わりに使うのが望ましい
- 拡張本体のツールバーアイコンは `../icons/` を使用（ストア用とデザインを揃え済み）

## 公式ドキュメント

- https://developer.chrome.com/docs/webstore/publish
- https://developer.chrome.com/docs/webstore/cws-dashboard-listing

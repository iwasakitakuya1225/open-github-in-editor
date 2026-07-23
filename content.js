(() => {
  const MARK = "data-open-gh-cursor";
  const DEFAULTS = {
    localRoot: "",
    /** @type {"cursor" | "vscode"} */
    editor: "cursor",
    showOnFileHeaders: true,
    /** 行メニュー（Add comment などが出る方）に「◯◯で開く」を出す */
    showOnLineNumbers: true,
  };

  /** @type {typeof DEFAULTS} */
  let options = { ...DEFAULTS };

  /**
   * 行メニューを開いたときの path/line（メニュー DOM 生成までの橋渡し）
   * @type {{ path: string, line: string } | null}
   */
  let pendingLineContext = null;

  function getRepoName() {
    const parts = location.pathname.split("/").filter(Boolean);
    return parts.length >= 2 ? parts[1] : "";
  }

  function normalizeEditor(value) {
    return value === "vscode" ? "vscode" : "cursor";
  }

  function getEditorScheme() {
    return normalizeEditor(options.editor) === "vscode" ? "vscode" : "cursor";
  }

  function getOpenLabel() {
    return normalizeEditor(options.editor) === "vscode"
      ? "VS Codeで開く"
      : "Cursorで開く";
  }

  function removeInjectedMenuItems() {
    document
      .querySelectorAll(`[${MARK}="menu"], [${MARK}="menu-divider"], [${MARK}="line-menu"]`)
      .forEach((el) => el.remove());
  }

  /**
   * @param {string} relativePath
   * @param {string | number | null | undefined} line
   */
  function buildEditorUrl(relativePath, line) {
    const root = (options.localRoot || "").replace(/\/+$/, "");
    const repo = getRepoName();
    if (!root) {
      alert(
        "Open GitHub in Editor: 拡張アイコン → ローカル親ディレクトリを保存してください。\n例: /Users/you/Documents/GitHub",
      );
      return null;
    }
    if (!repo || !relativePath) return null;

    const abs = `${root}/${repo}/${relativePath.replace(/^\/+/, "")}`;
    const linePart = line != null && String(line) !== "" ? `:${line}` : "";
    // Cursor / VS Code とも file スキームは同じ形（絶対パス + 任意で :行）
    return `${getEditorScheme()}://file${abs}${linePart}`;
  }

  /**
   * @param {string} relativePath
   * @param {string | number | null | undefined} line
   */
  function openInEditor(relativePath, line) {
    const url = buildEditorUrl(relativePath, line);
    if (!url) return;
    console.info("[open-github-in-editor] open", url);
    location.href = url;
  }

  function normalizeFilePath(text) {
    return (
      text
        .split("→")
        .pop()
        ?.trim()
        .replace(/\s+/g, " ") || ""
    );
  }

  /**
   * @param {Element} el
   */
  function resolvePathFromScope(el) {
    let cur = el;
    while (cur) {
      const direct =
        cur.getAttribute("data-file-path") ||
        cur.getAttribute("data-tagsearch-path") ||
        cur.getAttribute("data-path");
      if (direct && !direct.endsWith("/")) return direct;

      const header = cur.querySelector?.(
        ".file-header[data-path], .js-file-header[data-path], [data-testid='file-header'][data-path]",
      );
      const fromHeader = header?.getAttribute("data-path");
      if (fromHeader && !fromHeader.endsWith("/")) return fromHeader;

      const titled = cur.querySelector?.("a.Link--primary[title], a.Truncate-text[title]");
      const fromTitle = titled?.getAttribute("title");
      if (fromTitle && (fromTitle.includes("/") || fromTitle.includes("."))) {
        return normalizeFilePath(fromTitle);
      }

      cur = cur.parentElement;
    }
    return "";
  }

  /**
   * @param {Element} header
   */
  function resolvePathFromNewFileHeader(header) {
    const region = header.closest('div[id^="diff-"]') || header.parentElement;
    const table = region?.querySelector?.('table[aria-label^="Diff for:"]');
    if (table) {
      const label = table.getAttribute("aria-label") || "";
      const path = label.replace(/^Diff for:\s*/, "").trim();
      if (path) return path;
    }

    const fileNameEl = header.querySelector(
      '[class^="DiffFileHeader-module__file-name"], [class*="DiffFileHeader-module__file-name"]',
    );
    if (fileNameEl) {
      const span = fileNameEl.querySelector("span:not(.sr-only)");
      const text = (span ?? fileNameEl).textContent || "";
      const cleaned = text.replaceAll("\u200E", "").trim();
      const path =
        normalizeFilePath(cleaned.split(/\s{2,}/).pop() || cleaned) ||
        normalizeFilePath(cleaned);
      if (path) return path;
    }

    return resolvePathFromScope(header);
  }

  /**
   * @param {Element} el
   */
  function resolvePathFromLineContext(el) {
    const entry = el.closest("copilot-diff-entry[data-file-path]");
    if (entry) {
      const p = entry.getAttribute("data-file-path");
      if (p) return p;
    }

    const withPath = el.closest("[data-tagsearch-path], [data-path], .file-header[data-path]");
    if (withPath instanceof HTMLElement) {
      const p =
        withPath.getAttribute("data-tagsearch-path") ||
        withPath.getAttribute("data-path");
      if (p && !p.endsWith("/")) return p;
    }

    const region = el.closest('div[id^="diff-"]');
    const regionTable = region?.querySelector('table[aria-label^="Diff for:"]');
    if (regionTable) {
      const label = regionTable.getAttribute("aria-label") || "";
      const p = label.replace(/^Diff for:\s*/, "").trim();
      if (p) return p;
    }

    const table = el.closest('table[aria-label^="Diff for:"]');
    if (table) {
      const label = table.getAttribute("aria-label") || "";
      const p = label.replace(/^Diff for:\s*/, "").trim();
      if (p) return p;
    }

    const newHeader =
      el.closest(
        '[class^="DiffFileHeader-module__diff-file-header"], [class*="DiffFileHeader-module__diff-file-header"]',
      ) ||
      region?.querySelector(
        '[class^="DiffFileHeader-module__diff-file-header"], [class*="DiffFileHeader-module__diff-file-header"]',
      );
    if (newHeader) {
      const p = resolvePathFromNewFileHeader(newHeader);
      if (p) return p;
    }

    return resolvePathFromScope(el);
  }

  function createCodeOcticon() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("class", "octicon octicon-code");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("fill", "currentColor");
    const path = document.createElementNS(ns, "path");
    path.setAttribute(
      "d",
      "m11.28 3.22 4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734L13.94 8l-3.72-3.72a.749.749 0 0 1 .326-1.275.749.749 0 0 1 .734.215Zm-6.56 0a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042L2.06 8l3.72 3.72a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L.47 8.53a.75.75 0 0 1 0-1.06Z",
    );
    svg.appendChild(path);
    return svg;
  }

  /**
   * clone 由来の id / aria 参照が残ると、元メニュー項目（Suggest change 等）が
   * 非表示・誤紐付けになることがあるので除去する。
   * @param {Element} root
   */
  function sanitizeClonedActionListItem(root) {
    root.removeAttribute("id");
    root.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    root
      .querySelectorAll("[aria-labelledby], [aria-controls], [aria-owns], [aria-activedescendant]")
      .forEach((el) => {
        el.removeAttribute("aria-labelledby");
        el.removeAttribute("aria-controls");
        el.removeAttribute("aria-owns");
        el.removeAttribute("aria-activedescendant");
      });
  }

  /**
   * ActionList の末尾（ネイティブ項目の後）へ挿入する。
   * Add comment の直後に挟むと React の2番目スロット（Suggest change）が消える。
   * @param {Element} list
   * @param {Element} item
   */
  function appendActionListItem(list, item) {
    const natives = [...list.children].filter(
      (el) => el instanceof Element && !el.hasAttribute(MARK),
    );
    const last = natives[natives.length - 1];
    if (last) last.after(item);
    else list.append(item);
  }

  /**
   * ActionList 項目を clone してエディタ起動用に差し替える。
   * @param {Element} templateItem
   * @param {string} markValue
   * @param {string} relativePath
   * @param {string | null} line
   * @param {string} labelText
   */
  function cloneActionListCursorItem(templateItem, markValue, relativePath, line, labelText) {
    const item = /** @type {HTMLElement} */ (templateItem.cloneNode(true));
    sanitizeClonedActionListItem(item);
    item.setAttribute(MARK, markValue);
    item.dataset.openGhCursorPath = relativePath;
    if (line) item.dataset.openGhCursorLine = line;
    item.classList.add("open-gh-cursor-action-list-item");

    const link = item.querySelector("a");
    if (link instanceof HTMLAnchorElement) {
      link.href = "#";
      link.removeAttribute("aria-labelledby");
      link.dataset.openGhCursorPath = relativePath;
      if (line) link.dataset.openGhCursorLine = line;
    }

    const label = item.querySelector('[class^="prc-ActionList-ItemLabel"]');
    if (label) {
      label.textContent = labelText;
      label.classList.add("open-gh-cursor-action-list-label");
    }

    const leading = item.querySelector('[class^="prc-ActionList-LeadingVisual"]');
    if (leading) leading.replaceChildren(createCodeOcticon());

    const open = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      openInEditor(relativePath, line);
      document.querySelector('[data-focus-trap="active"]')?.remove();
    };
    item.addEventListener("click", open, true);
    link?.addEventListener("click", open, true);
    return item;
  }

  // ----- 旧 UI: details-menu（ファイル …） -----

  function syncMenuItemLabel(btn, relativePath) {
    const fileName = relativePath.split("/").pop() || relativePath;
    const editorName =
      normalizeEditor(options.editor) === "vscode" ? "VS Code" : "Cursor";
    btn.textContent = getOpenLabel();
    btn.title = `${fileName} を ${editorName} で開く`;
  }

  function createMenuItem(relativePath, details) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("role", "menuitem");
    btn.className = "tmp-pl-5 dropdown-item btn-link open-gh-cursor-menuitem";
    btn.setAttribute(MARK, "menu");
    btn.dataset.openGhCursorPath = relativePath;
    syncMenuItemLabel(btn, relativePath);
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (details instanceof HTMLDetailsElement) details.open = false;
      openInEditor(relativePath, null);
    });
    return btn;
  }

  function appendMenuItem(host, relativePath, details) {
    if (host.querySelector(`[${MARK}="menu"]`)) return false;

    const divider = document.createElement("div");
    divider.setAttribute("role", "none");
    divider.className = "dropdown-divider";
    divider.setAttribute(MARK, "menu-divider");

    const slot = host.querySelector(
      '[data-target="copilot-diff-entry.menuItemsSlot"], [data-targets*="menuItemsSlot"]',
    );
    const btn = createMenuItem(relativePath, details);
    if (slot) {
      slot.append(divider, btn);
      return true;
    }
    host.append(divider, btn);
    return true;
  }

  function ensureMenuItemInDetails(details, forcedPath) {
    if (!options.showOnFileHeaders) return false;
    const relativePath =
      forcedPath ||
      resolvePathFromScope(
        details.closest("copilot-diff-entry, .file, .js-file") || details,
      );
    if (!relativePath) return false;

    const menu =
      details.querySelector("details-menu") ||
      details.querySelector('[role="menu"]') ||
      details.querySelector(".dropdown-menu");
    if (!menu) return false;
    return appendMenuItem(menu, relativePath, details);
  }

  /**
   * @param {ParentNode} root
   * @param {string} selector
   * @returns {Element[]}
   */
  function queryAllDeep(root, selector) {
    /** @type {Element[]} */
    const results = [];
    try {
      results.push(...root.querySelectorAll(selector));
    } catch {
      return results;
    }
    root.querySelectorAll("*").forEach((el) => {
      if (el.shadowRoot) results.push(...queryAllDeep(el.shadowRoot, selector));
    });
    return results;
  }

  function injectAllFileMenus() {
    if (!options.showOnFileHeaders) return 0;
    let added = 0;

    queryAllDeep(
      document,
      "details.js-file-header-dropdown, details.file-header-dropdown, .file-actions details.dropdown",
    ).forEach((details) => {
      if (!(details instanceof HTMLDetailsElement)) return;
      if (ensureMenuItemInDetails(details)) added++;
    });

    queryAllDeep(document, '[data-target="copilot-diff-entry.menuItemsSlot"]').forEach(
      (slot) => {
        if (!(slot instanceof HTMLElement)) return;
        if (slot.querySelector(`[${MARK}="menu"]`)) return;
        const scope = slot.closest("copilot-diff-entry, .file, details") || slot;
        const path = resolvePathFromScope(scope);
        if (!path) return;
        const details = slot.closest("details");
        const divider = document.createElement("div");
        divider.setAttribute("role", "none");
        divider.className = "dropdown-divider";
        divider.setAttribute(MARK, "menu-divider");
        slot.append(divider, createMenuItem(path, details));
        added++;
      },
    );

    return added;
  }

  function scheduleMenuInject(details) {
    ensureMenuItemInDetails(details);
    window.setTimeout(() => ensureMenuItemInDetails(details), 0);
    window.setTimeout(() => ensureMenuItemInDetails(details), 50);
    window.setTimeout(() => ensureMenuItemInDetails(details), 200);
  }

  function onDetailsToggle(e) {
    const details = e.target;
    if (!(details instanceof HTMLDetailsElement) || !details.open) return;
    if (
      !details.classList.contains("js-file-header-dropdown") &&
      !details.classList.contains("file-header-dropdown") &&
      !details.closest(".file-actions")
    ) {
      return;
    }
    scheduleMenuInject(details);
  }

  function onFileMenuSummaryClick(e) {
    if (!(e.target instanceof Element)) return;
    const summary = e.target.closest(
      "details.js-file-header-dropdown > summary, details.file-header-dropdown > summary, .file-actions details.dropdown > summary",
    );
    if (!summary) return;
    const details = summary.parentElement;
    if (!(details instanceof HTMLDetailsElement)) return;
    scheduleMenuInject(details);
  }

  // ----- 新 UI: ファイル …（ActionList） -----

  function injectNewUiFileMenuItem(relativePath) {
    if (!options.showOnFileHeaders || !relativePath) return false;

    const viewFile = document.querySelector(
      '[class^="prc-ActionList-ActionListItem"]:has(.octicon-eye)',
    );
    if (!viewFile) return false;

    const list = viewFile.parentElement;
    if (!list || list.querySelector(`[${MARK}="menu"]`)) return false;

    // 行メニューと誤認しない（Add comment on line(s) があるメニューはファイルメニューではない）
    if (
      [...list.querySelectorAll('[class^="prc-ActionList-ActionListItem"]')].some((el) =>
        /Add comment on lines?|行にコメント/i.test(el.textContent || ""),
      )
    ) {
      return false;
    }

    const item = cloneActionListCursorItem(
      viewFile,
      "menu",
      relativePath,
      null,
      getOpenLabel(),
    );
    appendActionListItem(list, item);
    console.info("[open-github-in-editor] file menu item injected", relativePath);
    return true;
  }

  function onNewUiFileKebabClick(e) {
    if (!options.showOnFileHeaders) return;
    if (!(e.target instanceof Element)) return;

    const kebabIcon = e.target.closest(".octicon-kebab-horizontal");
    const button = kebabIcon?.closest("button") || e.target.closest("button");
    if (!button || !button.querySelector(":scope > .octicon-kebab-horizontal")) return;

    const header = button.closest(
      '[class^="DiffFileHeader-module__diff-file-header"], [class*="DiffFileHeader-module__diff-file-header"]',
    );
    if (!header) return;

    const relativePath = resolvePathFromNewFileHeader(header);
    if (!relativePath) return;

    const tryInject = () => {
      if (button.getAttribute("aria-expanded") === "false") return;
      injectNewUiFileMenuItem(relativePath);
    };
    requestAnimationFrame(tryInject);
    window.setTimeout(tryInject, 0);
    window.setTimeout(tryInject, 50);
    window.setTimeout(tryInject, 150);
    window.setTimeout(tryInject, 300);
  }

  // ----- 新 UI: 行メニュー（DiffLinesMenu） -----

  /**
   * @param {Element} el
   */
  function isVisibleElement(el) {
    return el.getClientRects().length > 0;
  }

  /**
   * 単一行 "Add comment on line L180" / "R844"、複数行 "Add comment on lines L171-L180"。
   * Suggest change は別項目なので除外する。
   * @param {string} text
   */
  function isAddCommentOnLineText(text) {
    if (/Suggest change on line/i.test(text)) return false;
    if (/Add comment on lines?\b/i.test(text) && /[LR]\d+/i.test(text)) return true;
    if (/[LR]\d+/i.test(text) && /コメントを追加|行にコメント/i.test(text)) return true;
    return false;
  }

  /**
   * @param {Element} item
   */
  function isAddCommentOnLineItem(item) {
    return isAddCommentOnLineText(item.textContent || "");
  }

  /**
   * 範囲指定なら先頭行（L171-L180 → 171）。R844 / L180 両対応。
   * @param {Element} item
   */
  function parseLineFromMenuItem(item) {
    const m = (item.textContent || "").match(/[LR](\d+)/i);
    return m?.[1] || null;
  }

  /**
   * メニュー項目が揃ってから注入する（早すぎると Suggest change が描画されない）。
   * @param {Element} list
   */
  function isLineMenuReady(list) {
    const text = list.textContent || "";
    if (!/Add comment on lines?\b/i.test(text)) return false;
    return (
      /Suggest change on line/i.test(text) ||
      /\bCopilot\b/i.test(text) ||
      /Copy link/i.test(text) ||
      /Expand below/i.test(text)
    );
  }

  /**
   * メニュー文言の行番号から、diff 上のセルを辿って path を復元する。
   * クリック検知を外しても MutationObserver 経由で注入できるようにする。
   * @param {string} line
   * @returns {{ path: string, line: string } | null}
   */
  function resolveContextFromLineNumber(line) {
    if (!line) return null;
    const cells = document.querySelectorAll(
      `td[data-line-number="${line}"], [data-line-number="${line}"]`,
    );
    for (const cell of cells) {
      if (!(cell instanceof Element)) continue;
      // 右（新）側を優先
      const side = cell.getAttribute("data-diff-side");
      if (side && side !== "right") continue;
      const path = resolvePathFromLineContext(cell);
      if (path) return { path, line };
    }
    for (const cell of cells) {
      if (!(cell instanceof Element)) continue;
      const path = resolvePathFromLineContext(cell);
      if (path) return { path, line };
    }
    return null;
  }

  /**
   * @param {Element} addComment
   * @returns {{ path: string, line: string } | null}
   */
  function resolveContextForLineMenu(addComment) {
    const menuLine = parseLineFromMenuItem(addComment);
    const fromDom = menuLine ? resolveContextFromLineNumber(menuLine) : null;
    const ctx = pendingLineContext;

    const path = ctx?.path || fromDom?.path || "";
    const line = (ctx?.line ? ctx.line : null) || fromDom?.line || menuLine || "";
    if (!path || !line) return null;
    return { path, line };
  }

  /**
   * 閉じたまま残ったポータルではなく、今見えている行メニューだけを対象にする。
   * （非表示の古い DOM に「注入済み」が残ると、OFF→ON 後に新しいメニューへ入らない）
   * @returns {Element[]}
   */
  function findVisibleAddCommentMenuItems() {
    const items = document.querySelectorAll(
      '[class^="prc-ActionList-ActionListItem"], [class*="ActionListItem"], [role="menuitem"]',
    );
    /** @type {Element[]} */
    const found = [];
    /** @type {Set<Element>} */
    const lists = new Set();

    for (const item of items) {
      if (!isAddCommentOnLineItem(item)) continue;
      if (!isVisibleElement(item)) continue;

      // 内側の子要素ではなく、リスト直下の項目だけを使う
      const listItem =
        item.closest('[class^="prc-ActionList-ActionListItem"], [class*="ActionListItem"]') ||
        item;
      if (!(listItem instanceof Element) || !isVisibleElement(listItem)) continue;
      if (!isAddCommentOnLineItem(listItem)) continue;

      const list = listItem.parentElement;
      if (!list || lists.has(list)) continue;
      lists.add(list);
      found.push(listItem);
    }
    return found;
  }

  function removeLineMenuItems() {
    document.querySelectorAll(`[${MARK}="line-menu"]`).forEach((el) => el.remove());
  }

  /**
   * 開いている行メニューへ「◯◯で開く」を入れる。
   * @returns {number} 追加件数
   */
  function syncOpenLineMenus() {
    if (!options.showOnLineNumbers) {
      removeLineMenuItems();
      return 0;
    }

    let added = 0;
    const label = getOpenLabel();

    for (const addComment of findVisibleAddCommentMenuItems()) {
      const list = addComment.parentElement;
      if (!list) continue;
      if (list.querySelector(`[${MARK}="line-menu"]`)) continue;
      // Add comment 直後に差し込むと2番目（Suggest change）が消えるため、揃ってから末尾へ追加
      if (!isLineMenuReady(list)) continue;

      const resolved = resolveContextForLineMenu(addComment);
      if (!resolved) continue;

      // 以降の同期でも使えるよう保持
      pendingLineContext = resolved;

      const item = cloneActionListCursorItem(
        addComment,
        "line-menu",
        resolved.path,
        resolved.line,
        label,
      );
      appendActionListItem(list, item);
      added++;
      console.info(
        "[open-github-in-editor] line menu item injected",
        resolved.path,
        resolved.line,
      );
    }
    return added;
  }

  /**
   * 行右の ▼ メニュー（DiffLinesMenu）クリック。
   * オプション OFF でも path/line は記録し、ON に戻した直後でも注入できるようにする。
   * @param {MouseEvent} e
   */
  function onLineMenuButtonClick(e) {
    if (!(e.target instanceof Element)) return;

    // ファイルヘッダーの … は除外
    if (e.target.closest('[class*="DiffFileHeader-module"]')) return;
    const maybeFileKebab = e.target.closest("button");
    if (maybeFileKebab?.querySelector(":scope > .octicon-kebab-horizontal")) return;

    const lineMenuRoot = e.target.closest(
      '[class*="DiffLinesMenu-module"], [data-testid="more-copilot-button"]',
    );
    const button = e.target.closest("button");
    if (!button) return;

    const row =
      button.closest("tr") ||
      button.closest('[class*="DiffLine"]')?.closest("tr") ||
      null;

    const inDiff =
      lineMenuRoot ||
      button.closest(
        'div[id^="diff-"], table[data-diff-anchor], .file, [class*="DiffLine"], [class*="DiffFile"]',
      );
    if (!inDiff) return;

    // 行メニューは chevron 以外の見た目もあるので、diff 内ボタンは広めに拾う
    const looksLikeLineMenu =
      Boolean(lineMenuRoot) ||
      Boolean(
        button.querySelector(
          ".octicon-chevron-down, .octicon-triangle-down, .octicon-kebab-horizontal",
        ),
      ) ||
      button.getAttribute("aria-haspopup") === "true" ||
      button.getAttribute("aria-expanded") != null ||
      /menu|more|actions/i.test(button.getAttribute("aria-label") || "");
    if (!looksLikeLineMenu) return;

    let line = null;
    let path = "";

    if (row) {
      const cell = row.querySelector(
        'td.new-diff-line-number[data-diff-side="right"][data-line-number], td.new-diff-line-number[data-line-number], td.blob-num[data-line-number], [data-line-number]',
      );
      line = cell?.getAttribute("data-line-number") || null;
      path = cell
        ? resolvePathFromLineContext(cell)
        : resolvePathFromLineContext(row);
    } else {
      path = resolvePathFromLineContext(button);
    }

    if (path) {
      pendingLineContext = { path, line: line || "" };
    }

    const tryInject = () => {
      // 閉じたあとも残る非表示メニューを誤って触らないよう、可視メニューだけ同期する
      syncOpenLineMenus();
    };

    requestAnimationFrame(tryInject);
    window.setTimeout(tryInject, 0);
    window.setTimeout(tryInject, 50);
    window.setTimeout(tryInject, 150);
    window.setTimeout(tryInject, 300);
    window.setTimeout(tryInject, 600);
  }

  function removeLegacyArtifacts() {
    document.getElementById("open-gh-cursor-badge")?.remove();
    document.getElementById("open-gh-cursor-selection-bar")?.remove();
    document.querySelectorAll(`button[${MARK}="header"]`).forEach((el) => el.remove());
    document
      .querySelectorAll(
        `[${MARK}="line"], [${MARK}="line-action"], [${MARK}="selection-open"], [${MARK}="selection-close"], #open-gh-cursor-line-action`,
      )
      .forEach((el) => el.remove());
  }

  function injectAll() {
    removeLegacyArtifacts();
    const menus = injectAllFileMenus();
    const lineMenus = syncOpenLineMenus();
    const menuCount = document.querySelectorAll(`[${MARK}="menu"]`).length;
    const legacyDropdowns = document.querySelectorAll(
      "details.js-file-header-dropdown",
    ).length;
    const newUiHeaders = document.querySelectorAll(
      '[class^="DiffFileHeader-module__diff-file-header"], [class*="DiffFileHeader-module__diff-file-header"]',
    ).length;
    console.info(
      `[open-github-in-editor] inject menus+=${menus} lineMenus+=${lineMenus} total=${menuCount} dropdowns=${legacyDropdowns} newUiHeaders=${newUiHeaders} path=${location.pathname}`,
    );
  }

  function debounce(fn, wait = 200) {
    let t = 0;
    return (...args) => {
      window.clearTimeout(t);
      t = window.setTimeout(() => fn(...args), wait);
    };
  }

  const scheduleInject = debounce(() => injectAll(), 300);

  async function start() {
    options = { ...DEFAULTS, ...(await chrome.storage.sync.get(DEFAULTS)) };
    options.editor = normalizeEditor(options.editor);
    console.info("[open-github-in-editor] content script loaded", {
      path: location.pathname,
      localRoot: options.localRoot || "(empty)",
      editor: options.editor,
    });

    document.addEventListener("toggle", onDetailsToggle, true);
    document.addEventListener("click", onFileMenuSummaryClick, true);
    document.addEventListener("click", onNewUiFileKebabClick, true);
    document.addEventListener("click", onLineMenuButtonClick, true);

    injectAll();

    const observer = new MutationObserver((mutations) => {
      const onlyOwn = mutations.every((m) => {
        const t = m.target;
        if (!(t instanceof Element)) return false;
        if (t.hasAttribute?.(MARK) || t.closest?.(`[${MARK}]`)) return true;
        return false;
      });
      if (onlyOwn) return;

      // 行メニューの ActionList が後から生えるので、即同期も試す
      syncOpenLineMenus();
      scheduleInject();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });

    window.addEventListener("popstate", scheduleInject);
    window.addEventListener("hashchange", scheduleInject);

    let lastPathname = location.pathname;
    setInterval(() => {
      if (location.pathname !== lastPathname) {
        lastPathname = location.pathname;
        pendingLineContext = null;
        scheduleInject();
      }
    }, 800);
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    let editorChanged = false;
    for (const [key, { newValue }] of Object.entries(changes)) {
      if (!(key in DEFAULTS)) continue;
      // storage 削除時は undefined になるのでデフォルトへ戻す
      const next = newValue === undefined ? DEFAULTS[key] : newValue;
      if (key === "editor") {
        options.editor = normalizeEditor(next);
        editorChanged = true;
      } else {
        options[key] = next;
      }
    }
    // エディタ切替時は文言・URL が変わるので既存注入を捨てて入れ直す
    if (editorChanged) removeInjectedMenuItems();
    // OFF にした注入物を即消し、ON なら開いているメニューへ即入れる
    syncOpenLineMenus();
    scheduleInject();
  });

  void start();
})();

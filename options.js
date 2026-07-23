const DEFAULTS = {
  localRoot: "",
  editor: "cursor",
  showOnFileHeaders: true,
  showOnLineNumbers: true,
};

function normalizeEditor(value) {
  return value === "vscode" ? "vscode" : "cursor";
}

async function load() {
  const data = await chrome.storage.sync.get(DEFAULTS);
  document.getElementById("localRoot").value = data.localRoot ?? "";
  document.getElementById("editor").value = normalizeEditor(data.editor);
  document.getElementById("showOnFileHeaders").checked = Boolean(data.showOnFileHeaders);
  document.getElementById("showOnLineNumbers").checked = Boolean(data.showOnLineNumbers);
}

async function save() {
  const localRoot = document.getElementById("localRoot").value.trim().replace(/\/+$/, "");
  await chrome.storage.sync.set({
    localRoot,
    editor: normalizeEditor(document.getElementById("editor").value),
    showOnFileHeaders: document.getElementById("showOnFileHeaders").checked,
    showOnLineNumbers: document.getElementById("showOnLineNumbers").checked,
  });
  const status = document.getElementById("status");
  status.textContent = localRoot
    ? "保存しました（GitHub タブは再読み込み不要です）。"
    : "親ディレクトリが空です。";
}

document.getElementById("save").addEventListener("click", () => {
  void save();
});

void load();

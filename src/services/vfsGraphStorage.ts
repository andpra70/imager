import type { VfsSelection, VfsWidgetApi } from "../models/vfs";

async function getVfsWidget() {
  if (!window.VfsAuth) throw new Error("ProfileWidget non disponibile");
  if (!window.VfsWidget) throw new Error("VfsWidget non disponibile");
  return window.VfsWidget;
}

function assertSupportedSelection(selection: VfsSelection) {
  if (selection.type !== "file" || !selection.path) throw new Error("Selezione file non valida");
  if (selection.volume !== "local" && selection.volume !== "private") {
    throw new Error("Scegli il volume Locale o Privato");
  }
}

async function fetchPrivateFile(widget: VfsWidgetApi, path: string) {
  const url = widget.downloadUrl(path, false);
  if (window.VfsAuth?.authenticatedFetch) return window.VfsAuth.authenticatedFetch(url);
  if (!window.VfsAuth) throw new Error("Sessione privata non disponibile");
  const token = await window.VfsAuth.getAccessToken();
  return fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
}

export async function saveGraphToVfsSelection(selection: VfsSelection, content: string) {
  assertSupportedSelection(selection);
  const widget = await getVfsWidget();
  if (selection.volume === "local") {
    if (!widget.localVfs) throw new Error("Filesystem locale non supportato dal browser");
    await widget.localVfs.salvaFileTesto(selection.path, content, "application/json");
  } else {
    await widget.salvaFileTesto(selection.path, content, "application/json");
  }
}

export async function saveGraphWithVfs(content: string, suggestedName: string) {
  const widget = await getVfsWidget();
  const selection = await widget.open(undefined, {
    mode: "save",
    suggestedName,
    accept: [".json"],
  });
  if (!selection) return null;
  await saveGraphToVfsSelection(selection, content);
  return selection;
}

export async function loadGraphWithVfs() {
  const widget = await getVfsWidget();
  const selection = await widget.open(undefined, { mode: "file", accept: [".json"] });
  if (!selection) return null;
  assertSupportedSelection(selection);
  let text: string;
  if (selection.volume === "local") {
    if (!widget.localVfs) throw new Error("Filesystem locale non supportato dal browser");
    text = await (await widget.localVfs.readFile(selection.path)).text();
  } else {
    const response = await fetchPrivateFile(widget, selection.path);
    if (!response.ok) throw new Error(`Lettura VFS fallita (${response.status})`);
    text = await response.text();
  }
  return { selection, data: JSON.parse(text) as unknown };
}

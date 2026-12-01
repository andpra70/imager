import type { NodePaletteCategoryId, NodePaletteItem } from "./nodePalette";

export type EditorCommandId =
  | "save"
  | "load"
  | "save-vfs"
  | "save-vfs-as"
  | "load-vfs"
  | "export"
  | "import"
  | "fit"
  | "reset"
  | "copy"
  | "paste"
  | "cut";

export interface EditorCommand {
  id: EditorCommandId;
  label: string;
  shortcut?: string;
  danger?: boolean;
}

export interface NodePaletteCategory {
  id: NodePaletteCategoryId;
  label: string;
  nodes: NodePaletteItem[];
}

export type GraphLayoutMode = "hierarchical-horizontal" | "hierarchical-vertical" | "tree" | "grid";

export interface GraphLayoutSettings {
  spacing: number;
}

export const GRAPH_LAYOUT_SPACING = {
  default: 90,
  min: 20,
  max: 300,
  step: 10,
} as const;

export interface GraphLayoutOption {
  id: GraphLayoutMode;
  label: string;
  description: string;
  native: boolean;
}

export const graphLayoutOptions: GraphLayoutOption[] = [
  { id: "hierarchical-horizontal", label: "Gerarchico orizzontale", description: "Flusso da sinistra a destra", native: true },
  { id: "hierarchical-vertical", label: "Gerarchico verticale", description: "Flusso dall'alto verso il basso", native: true },
  { id: "tree", label: "Albero compatto", description: "Livelli centrati e ravvicinati", native: false },
  { id: "grid", label: "Griglia", description: "Nodi disposti in righe regolari", native: false },
];

export const fileCommands: EditorCommand[] = [
  { id: "save-vfs", label: "Salva", shortcut: "Ctrl+S" },
  { id: "save-vfs-as", label: "Salva con nome…" },
  { id: "load-vfs", label: "Carica da VFS…" },
  { id: "save", label: "Salva nel browser" },
  { id: "load", label: "Carica dal browser" },
  { id: "export", label: "Esporta grafo JSON" },
  { id: "import", label: "Importa grafo JSON" },
  { id: "fit", label: "Adatta alla vista", shortcut: "F" },
  { id: "reset", label: "Ripristina grafo", danger: true },
];

export const editCommands: EditorCommand[] = [
  { id: "copy", label: "Copia nodo selezionato", shortcut: "Ctrl+C" },
  { id: "paste", label: "Incolla nodo", shortcut: "Ctrl+V" },
  { id: "cut", label: "Taglia nodo selezionato", shortcut: "Ctrl+X" },
];

const paletteCategoryOrder: NodePaletteCategoryId[] = [
  "io", "prepare", "analysis", "painting", "pencil", "lines", "screen", "patterns",
  "vector", "generation", "machine", "print", "experimental",
];

const categoryLabels: Record<NodePaletteCategoryId, string> = {
  io: "Immagini e controlli",
  prepare: "Correzioni e preparazione",
  analysis: "Analisi e rilevamento",
  painting: "Pittura e pennellate",
  pencil: "Matita e schizzi",
  lines: "Linee e tratteggi",
  screen: "Punti e retini",
  patterns: "Scansioni e pattern",
  vector: "Vettoriale e forme",
  generation: "Generazione AI",
  machine: "Plotter e GCode",
  print: "Stampa ed esportazione",
  experimental: "Sperimentali",
};

export function buildNodePaletteCategories(items: NodePaletteItem[]): NodePaletteCategory[] {
  const groups = new Map<NodePaletteCategoryId, NodePaletteItem[]>();
  items.forEach((item) => groups.set(item.category, [...(groups.get(item.category) ?? []), item]));
  return paletteCategoryOrder
    .filter((id) => groups.has(id))
    .map((id) => ({
      id,
      label: categoryLabels[id],
      nodes: (groups.get(id) ?? []).sort((a, b) => a.shortLabel.localeCompare(b.shortLabel, "it", { sensitivity: "base" })),
    }));
}

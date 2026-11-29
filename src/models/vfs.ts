export type VfsVolume = "local" | "private" | "public";

export interface VfsSelection {
  volume: VfsVolume;
  type: "file" | "directory";
  name: string;
  path: string;
  exists?: boolean;
}

export interface VfsOpenOptions {
  mode: "file" | "directory" | "save";
  suggestedName?: string;
  accept?: string[];
}

export interface LocalVfsApi {
  salvaFileTesto: (path: string, content: string, mimeType?: string) => Promise<unknown>;
  readFile: (path: string) => Promise<File>;
}

export interface VfsWidgetApi {
  open: (path?: string, options?: VfsOpenOptions) => Promise<VfsSelection | null>;
  salvaFileTesto: (path: string, content: string, mimeType?: string) => Promise<unknown>;
  downloadUrl: (path: string, forceDownload?: boolean) => string;
  localVfs: LocalVfsApi | null;
}

export interface VfsAuthApi {
  getAccessToken: () => Promise<string>;
  authenticatedFetch?: (url: string, options?: RequestInit) => Promise<Response>;
}

declare global {
  interface Window {
    VfsAuth?: VfsAuthApi;
    VfsWidget?: VfsWidgetApi;
  }
}

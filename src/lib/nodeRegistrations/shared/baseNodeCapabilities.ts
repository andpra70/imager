import type { NodeCtor, RegisterNodeTypeFn } from "./types";
import { deserializeGraphImage, serializeCompressedGraphImage } from "../../imageUtils";
import { appendNodeInspectorLog, captureNodeInspectorState, withNodeInspector } from "./nodeInspector";
import { NODE_ENABLED_PROPERTY } from "./nodeRuntimeControls";
import { removeGraphNodeProgress, reportGraphNodeProgress } from "../../../models/graphProgress";
import { graphImageSignature } from "../../imageSignature";

interface ExecutionStats {
  signature: string;
  outputs: Map<number, unknown>;
  startedAt: number;
  elapsedMs: number;
  cachedMs: number;
  progress: number;
  running: boolean;
  cached: boolean;
  hasResult: boolean;
  durations: number[];
  initialExecutionMs: number | null;
  observedWork: boolean;
  serializedImageOutputs: Map<number, string>;
  previewBeforeBypass: HTMLCanvasElement | null;
  bypassed: boolean;
}

interface RuntimeNode {
  id?: number;
  title?: string;
  type?: string;
  inputs?: Array<{ name?: string; type?: unknown }>;
  properties?: Record<string, unknown>;
  getInputData(slot: number): unknown;
  setOutputData(slot: number, value: unknown): void;
  setDirtyCanvas?(foreground?: boolean, background?: boolean): void;
  onExecute?(): unknown;
  onDrawForeground?(context: CanvasRenderingContext2D, ...args: unknown[]): void;
  onRemoved?(): void;
  onSerialize?(data: Record<string, unknown>): void;
  onConfigure?(data: Record<string, unknown>): void;
  size?: [number, number];
  isRendering?: boolean;
  isProcessing?: boolean;
  processing?: boolean;
  loading?: boolean;
  isRunning?: boolean;
  isPlaying?: boolean;
  pendingRun?: boolean;
  pendingRunSignature?: string;
  debouncedRunSignature?: string;
  executionMs?: number | null;
  progress?: number | { overall?: number; progress?: number } | null;
  job?: unknown;
  preview?: HTMLCanvasElement | null;
  refreshPreviewLayout?(): void;
  outputs?: Array<{ name?: string; type?: unknown }>;
  widgets?: Array<{ name?: string; value?: unknown; callback?: (...args: unknown[]) => void }>;
  addWidget?(type: string, name: string, value: unknown, callback: (value: unknown) => void, options?: Record<string, unknown>): unknown;
  graph?: { onGraphStateChange?: () => void };
}

const CAPABILITY = Symbol("base-node-capability");
const ORIGINAL_SET_OUTPUT = Symbol("base-node-original-set-output");
const objectIds = new WeakMap<object, number>();
let nextObjectId = 1;
const HISTORY_LIMIT = 8;
const STORAGE_PREFIX = "plotterfun.node-duration.";
const MIN_RECORDED_DURATION_MS = 0.01;
const SERIALIZED_IMAGE_OUTPUTS_KEY = "__plotterfunCachedImageOutputs";
function supportsBypass(node: RuntimeNode) {
  return Boolean(node.inputs?.length && node.outputs?.length);
}

function isNodeEnabled(node: RuntimeNode) {
  return node.properties?.[NODE_ENABLED_PROPERTY] !== false;
}

function ensureEnableControl(node: RuntimeNode) {
  if (!supportsBypass(node)) return;
  node.properties ??= {};
  if (!(NODE_ENABLED_PROPERTY in node.properties)) node.properties[NODE_ENABLED_PROPERTY] = true;
}

function createExecutionStats(nodeType: string): ExecutionStats {
  return {
    signature: "", outputs: new Map(), startedAt: 0, elapsedMs: 0, cachedMs: 0, progress: 0,
    running: false, cached: false, hasResult: false, durations: readDurations(nodeType),
    initialExecutionMs: null, observedWork: false, serializedImageOutputs: new Map(),
    previewBeforeBypass: null, bypassed: false,
  };
}

function readSerializedImageOutputs(data: Record<string, unknown>) {
  const raw = data[SERIALIZED_IMAGE_OUTPUTS_KEY];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return new Map<number, string>();
  const outputs = new Map<number, string>();
  for (const [slotText, value] of Object.entries(raw as Record<string, unknown>)) {
    const slot = Number(slotText);
    if (Number.isInteger(slot) && slot >= 0 && typeof value === "string" && value.startsWith("data:image/")) outputs.set(slot, value);
  }
  return outputs;
}

function objectId(value: object) {
  let id = objectIds.get(value);
  if (!id) { id = nextObjectId++; objectIds.set(value, id); }
  return id;
}

function hashText(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index); hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function valueSignature(value: unknown): string {
  if (value === null || value === undefined) return String(value);
  if (typeof value === "string") return `s:${value.length}:${hashText(value)}`;
  if (typeof value === "number" || typeof value === "boolean") return `${typeof value}:${String(value)}`;
  if (typeof HTMLCanvasElement !== "undefined" && value instanceof HTMLCanvasElement) return graphImageSignature(value);
  if (ArrayBuffer.isView(value)) return `view:${value.constructor.name}:${value.byteLength}:${objectId(value)}`;
  if (typeof value === "object") return `object:${objectId(value)}`;
  return `${typeof value}:${String(value)}`;
}

function stableProperties(properties: Record<string, unknown> | undefined) {
  if (!properties) return "{}";
  const normalized: Record<string, unknown> = {};
  for (const key of Object.keys(properties).sort()) {
    const value = properties[key];
    if (typeof value !== "function") normalized[key] = value;
  }
  try { return JSON.stringify(normalized); } catch { return Object.keys(normalized).join("|"); }
}

function executionSignature(node: RuntimeNode) {
  const count = node.inputs?.length ?? 0;
  const inputs = Array.from({ length: count }, (_, slot) => valueSignature(node.getInputData(slot)));
  const debounceState = node.pendingRunSignature === undefined && node.debouncedRunSignature === undefined
    ? ""
    : `#debounce:${node.pendingRunSignature ?? ""}:${node.debouncedRunSignature ?? ""}`;
  return `${inputs.join(";")}#${hashText(stableProperties(node.properties))}#pending:${Boolean(node.pendingRun)}${debounceState}`;
}

function readDurations(nodeType: string) {
  try {
    const value = JSON.parse(localStorage.getItem(`${STORAGE_PREFIX}${nodeType}`) ?? "[]");
    return Array.isArray(value) ? value.filter(item => Number.isFinite(item) && item >= MIN_RECORDED_DURATION_MS).slice(-HISTORY_LIMIT) : [];
  } catch { return []; }
}

function saveDurations(nodeType: string, durations: number[]) {
  try { localStorage.setItem(`${STORAGE_PREFIX}${nodeType}`, JSON.stringify(durations.slice(-HISTORY_LIMIT))); } catch { /* storage is optional */ }
}

function lastDuration(values: number[]) { return values.length ? values[values.length - 1] : 0; }
function formatDurationMs(value: number) {
  if (value < 10) return `${value.toFixed(2)} ms`;
  return `${value.toFixed(0)} ms`;
}
function asyncBusy(node: RuntimeNode) { return Boolean(node.isRendering || node.isProcessing || node.processing || node.loading || node.isRunning || node.job); }
function nativeProgress(node: RuntimeNode) {
  if (typeof node.progress === "number") return Math.max(0, Math.min(1, node.progress));
  if (node.progress && typeof node.progress === "object") {
    const value = Number(node.progress.overall ?? node.progress.progress);
    if (Number.isFinite(value)) return Math.max(0, Math.min(1, value));
  }
  return null;
}

function progressKey(node: RuntimeNode, nodeType: string) { return `${nodeType}:${node.id ?? "pending"}`; }
function reportProgress(node: RuntimeNode, nodeType: string, state: ExecutionStats, status: "running" | "complete" | "cached" | "bypassed" | "error") {
  const elapsedMs = status === "cached" ? state.cachedMs : state.running ? performance.now() - state.startedAt : state.elapsedMs;
  reportGraphNodeProgress({ key: progressKey(node, nodeType), label: node.title || nodeType, progress: status === "running" ? state.progress : status === "error" ? state.progress : 1, status, elapsedMs: status === "bypassed" ? 0 : elapsedMs, cachedMs: state.cachedMs, lastExecutionMs: lastDuration(state.durations) });
}

function drawProgress(node: RuntimeNode, context: CanvasRenderingContext2D, state: ExecutionStats) {
  const width = Math.max(80, node.size?.[0] ?? 160), barX = 8, barWidth = width - 16, barHeight = 5, y = 24;
  const elapsed = state.running ? performance.now() - state.startedAt : state.elapsedMs;
  const estimate = lastDuration(state.durations);
  const reportedProgress = nativeProgress(node);
  const estimatedProgress = estimate > 0 ? Math.min(.95, elapsed / estimate) : state.progress;
  const derivedProgress = state.running ? Math.max(reportedProgress ?? 0, estimatedProgress) : state.progress;
  // ETA is based on the complete duration of the last generation. Native stage
  // progress may advance the bar, but must not shorten the learned total time.
  const remaining = state.running && estimate > 0 ? Math.max(0, estimate - elapsed) : null;
  const workDuration = estimate > 0 ? formatDurationMs(estimate) : "--";
  context.save();
  context.fillStyle = "rgba(0,0,0,.35)"; context.fillRect(barX, y, barWidth, barHeight);
  context.fillStyle = state.cached ? "#69b578" : state.running ? "#e7ad47" : "#62a8e5";
  context.fillRect(barX, y, barWidth * Math.max(0, Math.min(1, derivedProgress)), barHeight);
  context.font = "9px sans-serif"; context.fillStyle = "rgba(255,255,255,.82)";
  const label = state.cached
    ? `cache ${formatDurationMs(state.cachedMs)} · lavoro ${workDuration}`
    : state.running
      ? `${Math.round(derivedProgress * 100)}% · ora ${formatDurationMs(elapsed)} · lavoro ${workDuration} · ETA ${remaining === null ? "--" : formatDurationMs(remaining)}`
      : `lavoro ${formatDurationMs(elapsed)} · cache ${state.cachedMs > 0 ? formatDurationMs(state.cachedMs) : "--"}`;
  context.fillText(label, barX, y - 2); context.restore();
}

function finish(node: RuntimeNode, nodeType: string, state: ExecutionStats, completedSignature: string) {
  if (!state.running) return;
  const measuredElapsedMs = performance.now() - state.startedAt;
  const nodeExecutionMs = Number(node.executionMs);
  const hasFreshNodeDuration = Number.isFinite(nodeExecutionMs)
    && nodeExecutionMs >= MIN_RECORDED_DURATION_MS
    && nodeExecutionMs !== state.initialExecutionMs;
  state.elapsedMs = hasFreshNodeDuration ? nodeExecutionMs : measuredElapsedMs;
  state.progress = 1; state.running = false; state.cached = false;
  state.hasResult = true;
  // Keep the signature of the inputs that actually produced these outputs.
  // Inputs may change while an asynchronous job is still running; recording
  // the latest signature here would incorrectly cache the old result for them.
  state.signature = completedSignature;
  if ((state.observedWork || hasFreshNodeDuration) && state.elapsedMs >= MIN_RECORDED_DURATION_MS) {
    state.durations.push(state.elapsedMs); state.durations = state.durations.slice(-HISTORY_LIMIT); saveDurations(nodeType, state.durations);
  }
  node.setDirtyCanvas?.(true, true);
  reportProgress(node, nodeType, state, "complete");
}

function waitForAsyncCompletion(node: RuntimeNode, nodeType: string, state: ExecutionStats, runSignature: string) {
  if (!state.running) return;
  captureNodeInspectorState(node);
  if (asyncBusy(node)) state.observedWork = true;
  if (!asyncBusy(node)) { finish(node, nodeType, state, runSignature); return; }
  state.elapsedMs = performance.now() - state.startedAt;
  const estimate = lastDuration(state.durations), reportedProgress = nativeProgress(node);
  state.progress = reportedProgress ?? (estimate > 0 ? Math.min(.95, state.elapsedMs / estimate) : Math.min(.9, state.progress + .02));
  reportProgress(node, nodeType, state, "running");
  node.setDirtyCanvas?.(true, true);
  window.setTimeout(() => waitForAsyncCompletion(node, nodeType, state, runSignature), 50);
}

export function withBaseNodeCapabilities(nodeType: string, ctor: NodeCtor): NodeCtor {
  type DecoratedNode = RuntimeNode & {
    [CAPABILITY]?: ExecutionStats;
    [ORIGINAL_SET_OUTPUT]?: (slot: number, value: unknown) => void;
  };
  const prototype = (ctor as unknown as { prototype: DecoratedNode }).prototype;
  const originalExecute = prototype.onExecute;
  const originalDrawForeground = prototype.onDrawForeground;
  const originalRemoved = prototype.onRemoved;
  const originalSerialize = prototype.onSerialize;
  const originalConfigure = prototype.onConfigure;

  prototype.onExecute = function(this: DecoratedNode) {
    ensureEnableControl(this);
    captureNodeInspectorState(this);
    const state = this[CAPABILITY] ??= createExecutionStats(nodeType);
    if (!this[ORIGINAL_SET_OUTPUT]) {
      const setOutput = this.setOutputData.bind(this);
      this[ORIGINAL_SET_OUTPUT] = setOutput;
      this.setOutputData = (slot: number, value: unknown) => {
        const nextValue = isNodeEnabled(this) ? value : slot === 0 ? this.getInputData(0) : null;
        state.outputs.set(slot, nextValue); setOutput(slot, nextValue);
      };
    }
    const setOutput = this[ORIGINAL_SET_OUTPUT];
    if (!isNodeEnabled(this) && supportsBypass(this)) {
      const input = this.getInputData(0);
      if (!state.bypassed) state.previewBeforeBypass = this.preview ?? null;
      state.bypassed = true;
      if (typeof HTMLCanvasElement !== "undefined" && input instanceof HTMLCanvasElement && "preview" in this) {
        this.preview = input;
        this.refreshPreviewLayout?.();
      }
      state.running = false; state.cached = false; state.hasResult = false; state.signature = ""; state.outputs.clear();
      for (let slot = 0; slot < (this.outputs?.length ?? 0); slot += 1) {
        const value = slot === 0 ? input : null;
        state.outputs.set(slot, value); setOutput(slot, value);
      }
      this.setDirtyCanvas?.(true, true);
      reportProgress(this, nodeType, state, "bypassed");
      return;
    }
    if (state.bypassed) {
      state.bypassed = false;
      if ("preview" in this) {
        this.preview = state.previewBeforeBypass;
        this.refreshPreviewLayout?.();
      }
      state.previewBeforeBypass = null;
    }
    const signatureStartedAt = performance.now();
    const signature = executionSignature(this);
    if (state.running && asyncBusy(this)) {
      for (const [slot, value] of state.outputs) setOutput(slot, value);
      return;
    }
    if (this.isPlaying) {
      const result = originalExecute?.call(this);
      this.setDirtyCanvas?.(true, true);
      return result;
    }
    if (state.signature === signature && state.hasResult) {
      state.cached = true;
      for (const [slot, value] of state.outputs) setOutput(slot, value);
      state.cachedMs = performance.now() - signatureStartedAt;
      this.setDirtyCanvas?.(true, true);
      reportProgress(this, nodeType, state, "cached");
      return;
    }
    state.signature = signature; state.outputs.clear(); state.startedAt = performance.now(); state.elapsedMs = 0; state.progress = 0; state.running = true; state.cached = false; state.hasResult = false;
    state.initialExecutionMs = Number.isFinite(Number(this.executionMs)) ? Number(this.executionMs) : null;
    state.observedWork = false;
    reportProgress(this, nodeType, state, "running");
    let result: unknown;
    try { result = originalExecute?.call(this); }
    catch (error) { appendNodeInspectorLog(this, error); finish(this, nodeType, state, signature); reportProgress(this, nodeType, state, "error"); throw error; }
    state.observedWork = asyncBusy(this);
    if (result instanceof Promise) { state.observedWork = true; void result.then(() => finish(this, nodeType, state, signature), error => { appendNodeInspectorLog(this, error); finish(this, nodeType, state, signature); reportProgress(this, nodeType, state, "error"); }); }
    else window.setTimeout(() => waitForAsyncCompletion(this, nodeType, state, signature), 0);
    return result;
  };
  prototype.onDrawForeground = function(this: DecoratedNode, context: CanvasRenderingContext2D, ...args: unknown[]) {
    ensureEnableControl(this);
    originalDrawForeground?.call(this, context, ...args);
    const state = this[CAPABILITY]; if (state) drawProgress(this, context, state);
  };
  prototype.onSerialize = function(this: DecoratedNode, data: Record<string, unknown>) {
    originalSerialize?.call(this, data);
    const state = this[CAPABILITY] ??= createExecutionStats(nodeType);
    const serialized: Record<string, string> = {};
    for (const [slot, value] of state.outputs) {
      if (typeof HTMLCanvasElement !== "undefined" && value instanceof HTMLCanvasElement && value.width > 0 && value.height > 0) {
        try {
          const encoded = serializeCompressedGraphImage(value);
          state.serializedImageOutputs.set(slot, encoded);
        } catch (error) {
          appendNodeInspectorLog(this, error);
        }
      }
    }
    for (const [slot, encoded] of state.serializedImageOutputs) serialized[String(slot)] = encoded;
    if (Object.keys(serialized).length) data[SERIALIZED_IMAGE_OUTPUTS_KEY] = serialized;
  };
  prototype.onConfigure = function(this: DecoratedNode, data: Record<string, unknown>) {
    originalConfigure?.call(this, data);
    const state = this[CAPABILITY] ??= createExecutionStats(nodeType);
    const serialized = readSerializedImageOutputs(data);
    state.serializedImageOutputs = serialized;
    for (const [slot, encoded] of serialized) {
      void deserializeGraphImage(encoded)
        .then((image) => {
          state.outputs.set(slot, image);
          // I nodi immagine (Klein compreso) ripubblicano normalmente `preview`
          // durante onExecute: mantenerlo sincronizzato impedisce che la cache
          // appena restaurata venga sostituita da null al primo cambio input.
          if ("preview" in this && !this.preview) {
            this.preview = image;
            this.refreshPreviewLayout?.();
          }
          this.setOutputData(slot, image);
          if (!asyncBusy(this)) {
            state.signature = executionSignature(this);
            state.hasResult = true;
            state.running = false;
            state.cached = true;
            state.progress = 1;
          }
          this.setDirtyCanvas?.(true, true);
        })
        .catch((error) => appendNodeInspectorLog(this, error));
    }
  };
  prototype.onRemoved = function(this: DecoratedNode) {
    try {
      originalRemoved?.call(this);
    } finally {
      const resources = this as DecoratedNode & {
      renderToken?: number;
      statsToken?: number;
      generation?: number;
      token?: number;
      job?: { cancel?: () => void } | null;
      controller?: AbortController | null;
      abortController?: AbortController | null;
      debounceTimerId?: number | null;
      timeoutId?: number | null;
      statsTimerId?: number | null;
      animationFrameId?: number | null;
      pendingRun?: boolean;
      isRendering?: boolean;
      isRunning?: boolean;
      isProcessing?: boolean;
    };
      if (typeof resources.renderToken === "number") resources.renderToken += 1;
      if (typeof resources.statsToken === "number") resources.statsToken += 1;
      if (typeof resources.generation === "number") resources.generation += 1;
      if (typeof resources.token === "number") resources.token += 1;
      resources.job?.cancel?.();
      resources.job = null;
      resources.controller?.abort();
      resources.controller = null;
      resources.abortController?.abort();
      resources.abortController = null;
      for (const key of ["debounceTimerId", "timeoutId", "statsTimerId"] as const) {
        const timerId = resources[key];
        if (typeof timerId === "number") window.clearTimeout(timerId);
        resources[key] = null;
      }
      if (typeof resources.animationFrameId === "number") {
        window.cancelAnimationFrame(resources.animationFrameId);
        resources.animationFrameId = null;
      }
      resources.pendingRun = false;
      resources.isRendering = false;
      resources.isRunning = false;
      resources.isProcessing = false;
      const state = this[CAPABILITY];
      if (state) state.running = false;
      removeGraphNodeProgress(progressKey(this, nodeType));
    }
  };
  return ctor;
}

export function createBaseNodeRegister(registerNodeType: RegisterNodeTypeFn): RegisterNodeTypeFn {
  return (nodeType, ctor) => {
    const capableCtor = nodeType.startsWith("input/") ? ctor : withBaseNodeCapabilities(nodeType, ctor);
    registerNodeType(nodeType, withNodeInspector(nodeType, capableCtor));
  };
}

export interface RuntimeWorkerRecord {
  id: number;
  label: string;
  busy: boolean;
}

export interface RuntimeDiagnosticsSnapshot {
  workerCount: number;
  busyWorkerCount: number;
  workers: RuntimeWorkerRecord[];
}

const workers = new Map<number, RuntimeWorkerRecord>();
const workerIds = new WeakMap<Worker, number>();
const listeners = new Set<() => void>();
let nextWorkerId = 1;
let snapshot: RuntimeDiagnosticsSnapshot = { workerCount: 0, busyWorkerCount: 0, workers: [] };

function rebuildSnapshot() {
  const records = [...workers.values()];
  snapshot = {
    workerCount: records.length,
    busyWorkerCount: records.filter((worker) => worker.busy).length,
    workers: records,
  };
}

function notify() {
  rebuildSnapshot();
  listeners.forEach((listener) => listener());
}

export function trackWorker(worker: Worker, label: string, busy = true) {
  const id = nextWorkerId++;
  workerIds.set(worker, id);
  workers.set(id, { id, label, busy });
  const terminate = worker.terminate.bind(worker);
  let released = false;
  worker.terminate = () => {
    if (!released) {
      released = true;
      workers.delete(id);
      notify();
    }
    terminate();
  };
  notify();
  return worker;
}

export function setWorkerBusy(worker: Worker, busy: boolean) {
  const id = workerIds.get(worker);
  const record = id === undefined ? undefined : workers.get(id);
  if (!record || record.busy === busy) return;
  workers.set(id!, { ...record, busy });
  notify();
}

export function subscribeRuntimeDiagnostics(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getRuntimeDiagnosticsSnapshot() {
  return snapshot;
}

import { useEffect, useState, useSyncExternalStore } from "react";
import type { GraphProgressSnapshot } from "../../models/graphProgress";
import { getRuntimeDiagnosticsSnapshot, subscribeRuntimeDiagnostics } from "../../models/runtimeDiagnostics";

interface RuntimeMonitorProps {
  graphProgress: GraphProgressSnapshot;
}

interface HeapUsage {
  used: number;
  limit: number;
}

interface DomUsage {
  elements: number;
  bodyChildren: number;
}

interface PerformanceWithMemory extends Performance {
  memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number };
}

function readHeapUsage(): HeapUsage | null {
  const memory = (performance as PerformanceWithMemory).memory;
  return memory && Number.isFinite(memory.usedJSHeapSize) && Number.isFinite(memory.jsHeapSizeLimit)
    ? { used: memory.usedJSHeapSize, limit: memory.jsHeapSizeLimit }
    : null;
}

function readDomUsage(): DomUsage {
  return {
    elements: document.getElementsByTagName("*").length,
    bodyChildren: document.body?.childElementCount ?? 0,
  };
}

function formatBytes(bytes: number) {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(unitIndex > 0 ? 1 : 0)} ${units[unitIndex]}`;
}

function formatDuration(milliseconds: number) {
  return milliseconds >= 1000 ? `${(milliseconds / 1000).toFixed(1)} s` : `${Math.round(milliseconds)} ms`;
}

export default function RuntimeMonitor({ graphProgress }: RuntimeMonitorProps) {
  const workers = useSyncExternalStore(subscribeRuntimeDiagnostics, getRuntimeDiagnosticsSnapshot, getRuntimeDiagnosticsSnapshot);
  const [heap, setHeap] = useState(readHeapUsage);
  const [dom, setDom] = useState(readDomUsage);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeap(readHeapUsage());
      setDom(readDomUsage());
    }, 2000);
    return () => window.clearInterval(timer);
  }, []);

  const heapRatio = heap ? heap.used / heap.limit : 0;
  const activeSlowNode = graphProgress.nodes.find((node) => node.status === "running" && node.elapsedMs >= 5000);
  const blockedNode = graphProgress.nodes.find((node) => node.status === "running" && node.elapsedMs >= 30000);
  const level = blockedNode ? "blocked" : heapRatio >= 0.9 ? "critical" : activeSlowNode || heapRatio >= 0.75 ? "warning" : "";
  const workerGroups = [...workers.workers.reduce((groups, worker) => {
    const group = groups.get(worker.label) ?? { count: 0, busy: 0 };
    group.count += 1;
    if (worker.busy) group.busy += 1;
    groups.set(worker.label, group);
    return groups;
  }, new Map<string, { count: number; busy: number }>()).entries()];
  const slowNodes = graphProgress.nodes.filter((node) => node.lastExecutionMs >= 500 || (node.status === "running" && node.elapsedMs >= 500)).slice(0, 6);

  return (
    <div aria-label="Monitor risorse e prestazioni" className={`topbar-runtime-monitor ${level}`} role="group" tabIndex={0}>
      <span className="runtime-monitor-chip">{heap ? `${formatBytes(heap.used)} heap` : "RAM n/d"}</span>
      <span className="runtime-monitor-chip">{dom.elements.toLocaleString("it-IT")} DOM</span>
      <span className="runtime-monitor-chip">{workers.busyWorkerCount}/{workers.workerCount} worker</span>
      <div className="runtime-monitor-popover" role="tooltip">
        <strong>Risorse runtime</strong>
        <div className="runtime-monitor-detail">
          <span>Heap JS</span>
          <b>{heap ? `${formatBytes(heap.used)} / ${formatBytes(heap.limit)}` : "Non esposto dal browser"}</b>
        </div>
        <div className="runtime-monitor-detail">
          <span>Nodi DOM</span>
          <b>{dom.elements.toLocaleString("it-IT")} elementi · {dom.bodyChildren} figli diretti del body</b>
        </div>
        <div className="runtime-monitor-detail">
          <span>Web Workers</span>
          <b>{workers.busyWorkerCount} attivi · {workers.workerCount} totali</b>
        </div>
        {workerGroups.length > 0 && (
          <div className="runtime-monitor-list">
            <small>Worker presenti</small>
            {workerGroups.map(([label, group]) => (
              <div key={label}><span>{label}</span><b>{group.busy}/{group.count} attivi</b></div>
            ))}
          </div>
        )}
        <div className="runtime-monitor-list">
          <small>{blockedNode ? "Possibile blocco · oltre 30 s" : activeSlowNode ? "Nodo lento · oltre 5 s" : "Tempi recenti dei nodi"}</small>
          {slowNodes.length ? slowNodes.map((node) => (
            <div className={node.status === "running" && node.elapsedMs >= 30000 ? "runtime-node-blocked" : node.status === "running" && node.elapsedMs >= 5000 ? "runtime-node-slow" : ""} key={node.key}>
              <span>{node.label}</span><b>{node.status === "running"
                ? `ora ${formatDuration(node.elapsedMs)} · ultimo ${formatDuration(node.lastExecutionMs)}`
                : `cache ${node.cachedMs > 0 ? formatDuration(node.cachedMs) : "--"} · lavoro ${node.lastExecutionMs > 0 ? formatDuration(node.lastExecutionMs) : "--"} · ${node.status}`}</b>
            </div>
          )) : <p>Nessun rallentamento misurato.</p>}
        </div>
        {!heap && <p className="runtime-monitor-note">La memoria heap è disponibile solo nei browser che espongono performance.memory.</p>}
      </div>
    </div>
  );
}

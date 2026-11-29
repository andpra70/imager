import { drawImagePreview } from "../../../../imageUtils";
import type { GraphImage } from "../../../../../models/graphImage";
import type { GraphSvg } from "../../../../../models/graphSvg";
import type { NodeCtor, PreviewAwareNode } from "../../../shared";
import { createToolTitle, formatExecutionInfo, getGraphImageSignature, notifyGraphStateChange, refreshNode } from "../../shared";
import { floydDefaults, floydSpecs, type FloydOptions, type FloydSpec } from "./model";
import { executeFloyd } from "./runtime";

function numberWidget(node: PreviewAwareNode, label: string, key: keyof FloydOptions, min: number, max: number, step = 1) {
  node.addWidget("slider", label, floydDefaults[key], value => {
    node.properties[key] = Number(value); notifyGraphStateChange(node);
  }, { min, max, step, precision: step < 1 ? 2 : 0 });
}

function createFloydNode(spec: FloydSpec): NodeCtor {
  class FloydNode {
    size: [number, number] = [320, spec.id === "floyd" ? 380 : 600];
    preview: GraphImage | null = null; svg: GraphSvg | null = null;
    pointCount = 0; executionMs: number | null = null; status = "waiting image";
    lastSignature = ""; lastOptions = "";

    constructor() {
      const node = this as unknown as PreviewAwareNode & FloydNode;
      node.title = createToolTitle(`Colors/Floyd/${spec.label}`);
      node.properties = { ...floydDefaults, mode: spec.id === "stippling" ? "stippling" : floydDefaults.mode };
      node.addInput("image", "image"); node.addOutput("image", "image");
      if (spec.hasSvg) node.addOutput("svg", "svg");
      if (spec.id === "floyd") {
        numberWidget(node, "Gray levels", "grayLevels", 2, 256);
        numberWidget(node, "Threshold", "threshold", 0, 255);
      } else {
        numberWidget(node, "C levels", "levelsC", 2, 255);
        numberWidget(node, "M levels", "levelsM", 2, 255);
        numberWidget(node, "Y levels", "levelsY", 2, 255);
        numberWidget(node, "K levels", "levelsK", 2, 255);
        if (spec.id === "stippling") numberWidget(node, "Downsample", "downsampling", 1, 20);
        numberWidget(node, "Output scale", "upsampling", 1, 10);
        numberWidget(node, "Channel offset", "delta", 1, 10);
        if (spec.id !== "cmyk") {
          const defaultMode = spec.id === "stippling" ? "stippling" : floydDefaults.mode;
          node.addWidget("combo", "Mode", defaultMode, value => { node.properties.mode = String(value); notifyGraphStateChange(node); }, { values: ["halftone", "stippling"] });
          numberWidget(node, "Alpha", "alpha", 0, 1, .05);
        }
      }
      node.refreshPreviewLayout = () => refreshNode(node, node.preview, 4); node.refreshPreviewLayout();
    }

    onExecute(this: PreviewAwareNode & FloydNode) {
      const input = this.getInputData(0) as GraphImage | null;
      if (!input) {
        this.preview = null; this.svg = null; this.status = "waiting image"; this.pointCount = 0;
        this.setOutputData(0, null); if (spec.hasSvg) this.setOutputData(1, null); this.refreshPreviewLayout(); return;
      }
      const signature = getGraphImageSignature(input), optionsSignature = JSON.stringify(this.properties);
      if (signature !== this.lastSignature || optionsSignature !== this.lastOptions) {
        const started = performance.now();
        try {
          const result = executeFloyd(input, spec.id, this.properties as unknown as FloydOptions);
          this.preview = result.preview; this.svg = result.svg; this.pointCount = result.pointCount;
          this.executionMs = performance.now() - started; this.status = "ready";
          this.lastSignature = signature; this.lastOptions = optionsSignature;
        } catch (error) {
          this.status = error instanceof Error ? error.message : "Floyd error"; this.lastSignature = "";
        }
      }
      this.setOutputData(0, this.preview); if (spec.hasSvg) this.setOutputData(1, this.svg); this.refreshPreviewLayout();
    }

    onDrawBackground(this: PreviewAwareNode & FloydNode, context: CanvasRenderingContext2D) {
      const layout = drawImagePreview(context, this, this.preview, { footerLines: 4 });
      context.save(); context.fillStyle = "rgba(255,255,255,.65)"; context.font = "12px sans-serif";
      context.fillText(`${spec.description} | ${this.status}`, 10, layout.footerTop + 12);
      context.fillText(`points: ${this.pointCount}`, 10, layout.footerTop + 30);
      context.fillText(`source: ${spec.source}`, 10, layout.footerTop + 48);
      context.fillText(formatExecutionInfo(this.executionMs), 10, layout.footerTop + 66); context.restore();
    }
  }
  return FloydNode as unknown as NodeCtor;
}

export const floydNodeCtors = Object.fromEntries(floydSpecs.map(spec => [spec.id, createFloydNode(spec)])) as Record<string, NodeCtor>;

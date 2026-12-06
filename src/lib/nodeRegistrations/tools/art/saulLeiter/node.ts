import { drawImagePreview } from "../../../../imageUtils";
import type { GraphImage } from "../../../../../models/graphImage";
import type { PreviewAwareNode } from "../../../shared";
import { createToolTitle, formatExecutionInfo, getGraphImageSignature, notifyGraphStateChange, refreshNode } from "../../shared";
import { OptimizedToolNode } from "../../shared";
import { SAUL_LEITER_RAIN_DEFAULTS, type SaulLeiterRainOptions } from "./model";
import { saulLeiterRainImage } from "./runtime";

export class SaulLeiterRainToolNode extends OptimizedToolNode {
  size: [number, number] = [280, 430];
  preview: GraphImage | null = null;

  constructor() {
    super();
    const node = this as unknown as PreviewAwareNode & SaulLeiterRainToolNode;
    node.title = createToolTitle("Saul Leiter · Rain on Glass");
    node.properties = { ...SAUL_LEITER_RAIN_DEFAULTS };
    node.addInput("image", "image"); node.addOutput("image", "image");
    const slider = (label: string, key: keyof SaulLeiterRainOptions, min: number, max: number, step: number) => node.addWidget("slider", label, Number(node.properties[key]), value => {
      node.properties[key] = Number(value); notifyGraphStateChange(node);
    }, { min, max, step, precision: step < 1 ? 1 : 0 });
    slider("Rain density", "density", 0, 180, 1);
    slider("Droplet size", "dropletSize", 2, 24, 0.5);
    slider("Refraction", "distortion", 0, 24, 0.5);
    slider("Background blur", "backgroundBlur", 0, 8, 0.1);
    slider("Streak length", "streakLength", 0, 100, 1);
    node.refreshPreviewLayout = () => refreshNode(node, node.preview, 2);
    node.refreshPreviewLayout();
  }

  onExecute(this: PreviewAwareNode & SaulLeiterRainToolNode) {
    const start = performance.now(), input = this.getInputData(0);
    if (!input) {
      this.preview = null; this.completeOptimizedExecution(start); this.resetOptimizedCache();
      this.setOutputData(0, null); this.refreshPreviewLayout(); return;
    }
    const options = { ...SAUL_LEITER_RAIN_DEFAULTS, ...this.properties } as SaulLeiterRainOptions;
    const signature = getGraphImageSignature(input), optionsSignature = JSON.stringify(options);
    if (this.canReuseOptimizedResult(signature, optionsSignature)) { this.setOutputData(0, this.preview); this.refreshPreviewLayout(); return; }
    this.preview = saulLeiterRainImage(input, options);
    this.completeOptimizedExecution(start, signature, optionsSignature);
    this.setOutputData(0, this.preview); this.refreshPreviewLayout();
  }

  onDrawBackground(this: PreviewAwareNode & SaulLeiterRainToolNode, context: CanvasRenderingContext2D) {
    const layout = drawImagePreview(context, this, this.preview, { footerLines: 2 });
    context.save(); context.fillStyle = "rgba(255,255,255,.68)"; context.font = "12px sans-serif";
    context.fillText("Effetto vetro bagnato · Saul Leiter", 10, layout.footerTop + 12);
    context.fillText(formatExecutionInfo(this.executionMs), 10, layout.footerTop + 30); context.restore();
  }
}

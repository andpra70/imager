import type { NodeCtor, RegisterNodeTypeFn } from "../../shared";
import { mosaicSpecs } from "./mosaic";

interface ColorToolNodeCtors {
  InvertToolNode: NodeCtor;
  SabattierToolNode: NodeCtor;
  GrayscaleToolNode: NodeCtor;
  ThresholdToolNode: NodeCtor;
  HalftoningToolNode: NodeCtor;
  HistogramToolNode: NodeCtor;
  LevelsToolNode: NodeCtor;
  RgbSplitToolNode: NodeCtor;
  CmykSplitToolNode: NodeCtor;
  RgbCombineToolNode: NodeCtor;
  CmykCombineToolNode: NodeCtor;
  QuantizeToolNode: NodeCtor;
  QuantizeLevelsToolNode: NodeCtor;
  BlendToolNode: NodeCtor;
  LayersToolNode: NodeCtor;
  BrightnessContrastToolNode: NodeCtor;
  AwbToolNode: NodeCtor;
  FloydToolNode: NodeCtor;
  FloydCmykToolNode: NodeCtor;
  FloydCmyk2ToolNode: NodeCtor;
  FloydStipplingToolNode: NodeCtor;
  MosaicNodeCtors: Record<string, NodeCtor>;
}

export function registerColorToolNodes(registerNodeType: RegisterNodeTypeFn, ctors: ColorToolNodeCtors) {
  registerNodeType("tools/colors/invert", ctors.InvertToolNode);
  registerNodeType("tools/colors/sabattier", ctors.SabattierToolNode);
  registerNodeType("tools/colors/grayscale", ctors.GrayscaleToolNode);
  registerNodeType("tools/colors/threshold", ctors.ThresholdToolNode);
  registerNodeType("tools/colors/halftoning", ctors.HalftoningToolNode);
  registerNodeType("tools/colors/histogram", ctors.HistogramToolNode);
  registerNodeType("tools/colors/levels", ctors.LevelsToolNode);
  registerNodeType("tools/colors/rgb-split", ctors.RgbSplitToolNode);
  registerNodeType("tools/colors/cmyk-split", ctors.CmykSplitToolNode);
  registerNodeType("tools/colors/cymk-split", ctors.CmykSplitToolNode);
  registerNodeType("tools/colors/rgb-combine", ctors.RgbCombineToolNode);
  registerNodeType("tools/colors/cmyk-combine", ctors.CmykCombineToolNode);
  registerNodeType("tools/colors/cymk-combine", ctors.CmykCombineToolNode);
  registerNodeType("tools/colors/quantize", ctors.QuantizeToolNode);
  registerNodeType("tools/colors/quantize-levels", ctors.QuantizeLevelsToolNode);
  registerNodeType("tools/colors/blend", ctors.BlendToolNode);
  registerNodeType("tools/colors/layers", ctors.LayersToolNode);
  registerNodeType("tools/colors/brightness-contrast", ctors.BrightnessContrastToolNode);
  registerNodeType("tools/colors/AWB", ctors.AwbToolNode);
  registerNodeType("tools/colors/floyd/floyd", ctors.FloydToolNode);
  registerNodeType("tools/colors/floyd/cmyk", ctors.FloydCmykToolNode);
  registerNodeType("tools/colors/floyd/cmyk2", ctors.FloydCmyk2ToolNode);
  registerNodeType("tools/colors/floyd/stippling", ctors.FloydStipplingToolNode);
  mosaicSpecs.forEach((spec) => registerNodeType(spec.type, ctors.MosaicNodeCtors[spec.id]));
}

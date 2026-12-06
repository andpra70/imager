import type { NodeCtor } from "../../shared";
import {
  InvertToolNode,
  SabattierToolNode,
  GrayscaleToolNode,
  ThresholdToolNode,
  HalftoningToolNode,
  HistogramToolNode,
  LevelsToolNode,
  RgbSplitToolNode,
  CmykSplitToolNode,
  RgbCombineToolNode,
  CmykCombineToolNode,
  QuantizeToolNode,
  QuantizeLevelsToolNode,
  BlendToolNode,
  LayersToolNode,
  BrightnessContrastToolNode,
} from "./nodes";
import { AwbToolNode } from "./awb";
import { floydNodeCtors } from "./floyd";
import { mosaicNodeCtors } from "./mosaic";

export interface ToolColorsNodeCtors {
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

export function createToolColorsNodeCtors(): ToolColorsNodeCtors {
  return {
    InvertToolNode: InvertToolNode as NodeCtor,
    SabattierToolNode: SabattierToolNode as NodeCtor,
    GrayscaleToolNode: GrayscaleToolNode as NodeCtor,
    ThresholdToolNode: ThresholdToolNode as NodeCtor,
    HalftoningToolNode: HalftoningToolNode as NodeCtor,
    HistogramToolNode: HistogramToolNode as NodeCtor,
    LevelsToolNode: LevelsToolNode as NodeCtor,
    RgbSplitToolNode: RgbSplitToolNode as NodeCtor,
    CmykSplitToolNode: CmykSplitToolNode as NodeCtor,
    RgbCombineToolNode: RgbCombineToolNode as NodeCtor,
    CmykCombineToolNode: CmykCombineToolNode as NodeCtor,
    QuantizeToolNode: QuantizeToolNode as NodeCtor,
    QuantizeLevelsToolNode: QuantizeLevelsToolNode as NodeCtor,
    BlendToolNode: BlendToolNode as NodeCtor,
    LayersToolNode: LayersToolNode as NodeCtor,
    BrightnessContrastToolNode: BrightnessContrastToolNode as NodeCtor,
    AwbToolNode: AwbToolNode as NodeCtor,
    FloydToolNode: floydNodeCtors.floyd,
    FloydCmykToolNode: floydNodeCtors.cmyk,
    FloydCmyk2ToolNode: floydNodeCtors.cmyk2,
    FloydStipplingToolNode: floydNodeCtors.stippling,
    MosaicNodeCtors: mosaicNodeCtors,
  };
}

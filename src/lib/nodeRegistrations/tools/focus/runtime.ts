import type { NodeCtor } from "../../shared";
import { BlownGlassToolNode, BlurToolNode, SharpenToolNode, SobelToolNode } from "./nodes";

export interface ToolFocusNodeCtors {
  BlownGlassToolNode: NodeCtor;
  BlurToolNode: NodeCtor;
  SharpenToolNode: NodeCtor;
  SobelToolNode: NodeCtor;
}

export function createToolFocusNodeCtors(): ToolFocusNodeCtors {
  return {
    BlownGlassToolNode: BlownGlassToolNode as NodeCtor,
    BlurToolNode: BlurToolNode as NodeCtor,
    SharpenToolNode: SharpenToolNode as NodeCtor,
    SobelToolNode: SobelToolNode as NodeCtor,
  };
}

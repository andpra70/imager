import type { NodeCtor, RegisterNodeTypeFn } from "../../shared";

interface FocusToolNodeCtors {
  BlownGlassToolNode: NodeCtor;
  BlurToolNode: NodeCtor;
  SharpenToolNode: NodeCtor;
  SobelToolNode: NodeCtor;
}

export function registerFocusToolNodes(registerNodeType: RegisterNodeTypeFn, ctors: FocusToolNodeCtors) {
  registerNodeType("tools/focus/blown-glass", ctors.BlownGlassToolNode);
  registerNodeType("tools/focus/blur", ctors.BlurToolNode);
  registerNodeType("tools/focus/sharpen", ctors.SharpenToolNode);
  registerNodeType("tools/focus/sobel", ctors.SobelToolNode);
}

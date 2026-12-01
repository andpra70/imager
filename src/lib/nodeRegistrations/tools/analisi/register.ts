import type { NodeCtor, RegisterNodeTypeFn } from "../../shared";
import { StructuralAbstractionNode, VisualGrammarNode } from "./nodes";
export function registerAnalysisNodes(registerNodeType:RegisterNodeTypeFn){registerNodeType("tools/analisi/astrazione-strutturale",StructuralAbstractionNode as unknown as NodeCtor);registerNodeType("tools/analisi/grammatica_3",VisualGrammarNode as unknown as NodeCtor);}

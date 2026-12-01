import type { GraphImage } from "../../../../models/graphImage";

export interface AnalysisPaletteColor { rgb: [number, number, number]; percentuale: number; }
export interface AnalysisRegion { area: number; centro: [number, number]; compattezza: number; allungamento: number; colore: [number, number, number]; bordo: boolean; }
export interface AnalysisColorInterpretation extends AnalysisPaletteColor { hue: number; saturazione: number; ipotesi: string; }
export interface AnalysisPeak { x: number; y: number; score: number; }
export interface VisualGrammarReport {
  schemaVersion: 1; source: { width: number; height: number }; analysis: { width: number; height: number };
  parametri: { tones: number; colors: number; threshold: number; simplify: number; protect: number };
  statistiche: { luminanzaMedia: number; deviazioneLuminanza: number; densitaBordi: number; simmetriaOrizzontale: number; simmetriaVerticale: number; uniformita: number };
  palette: AnalysisPaletteColor[]; focalPoint: { x: number; y: number }; puntiFocali: AnalysisPeak[];
  avanzata: { entropia: number; coerenza: number; dinamismo: number; ritmoX: Array<{ periodo: number; correlazione: number }>; ritmoY: Array<{ periodo: number; correlazione: number }>; regioni: AnalysisRegion[]; sfondoCandidato: number; simbolismo: AnalysisColorInterpretation[]; complementari: Array<[number[],number[]]>; compatibilitaModelli: Array<{ modello:string; arricchimento:number }>; candidatiSintesi: Array<{ colori:number; erroreLab:number; costo:number }>; coloriScelti:number; paletteLab:number[][]; limiti:string };
  semantica: Record<string, string>;
}
export interface VisualGrammarResult { report: VisualGrammarReport; maps: Record<string, GraphImage>; }
export interface StructuralShape { points: Array<[number, number]>; fill: string; }
export interface StructuralAbstractionResult { image: GraphImage; svg: string; shapes: StructuralShape[]; width: number; height: number; style: string; seed: number; }

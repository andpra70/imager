export type FloydVariant = "floyd" | "cmyk" | "cmyk2" | "stippling";
export type FloydCmykMode = "halftone" | "stippling";

export interface FloydOptions {
  threshold: number;
  grayLevels: number;
  levelsC: number;
  levelsM: number;
  levelsY: number;
  levelsK: number;
  upsampling: number;
  downsampling: number;
  delta: number;
  alpha: number;
  mode: FloydCmykMode;
}

export interface FloydSpec {
  id: FloydVariant;
  type: string;
  label: string;
  description: string;
  source: string;
  hasSvg: boolean;
}

export const floydDefaults: FloydOptions = {
  threshold: 128,
  grayLevels: 8,
  levelsC: 8,
  levelsM: 8,
  levelsY: 8,
  levelsK: 8,
  upsampling: 3,
  downsampling: 1,
  delta: 2,
  alpha: 1,
  mode: "halftone",
};

export const floydSpecs: FloydSpec[] = [
  { id: "floyd", type: "tools/colors/floyd/floyd", label: "Floyd", description: "Floyd–Steinberg monocromatico", source: "toport2/floyd.html", hasSvg: false },
  { id: "cmyk", type: "tools/colors/floyd/cmyk", label: "Floyd CMYK", description: "Retino CMYK a punti fissi", source: "toport2/floyd cymk.html", hasSvg: true },
  { id: "cmyk2", type: "tools/colors/floyd/cmyk2", label: "Floyd CMYK 2", description: "Retino CMYK halftone o stippling", source: "toport2/floyd cymk 2.html", hasSvg: true },
  { id: "stippling", type: "tools/colors/floyd/stippling", label: "Floyd Stippling", description: "Stippling CMYK con downsampling", source: "toport2/floyd stippling.html", hasSvg: true },
];

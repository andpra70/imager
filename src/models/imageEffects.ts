export interface SabattierOptions {
  threshold: number;
  softness: number;
  strength: number;
  contrast: number;
  invertHighlights: boolean;
}

export interface BlownGlassOptions {
  distortion: number;
  scale: number;
  detail: number;
  smoothness: number;
}

export const SABATTIER_DEFAULTS: SabattierOptions = {
  threshold: 0.52,
  softness: 0.12,
  strength: 0.75,
  contrast: 1.25,
  invertHighlights: true,
};

export const BLOWN_GLASS_DEFAULTS: BlownGlassOptions = {
  distortion: 12,
  scale: 36,
  detail: 0.55,
  smoothness: 0.65,
};

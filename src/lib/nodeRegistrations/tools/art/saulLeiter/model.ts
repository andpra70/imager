export interface SaulLeiterRainOptions {
  density: number;
  dropletSize: number;
  distortion: number;
  backgroundBlur: number;
  streakLength: number;
}

export const SAUL_LEITER_RAIN_DEFAULTS: SaulLeiterRainOptions = {
  density: 48,
  dropletSize: 8,
  distortion: 9,
  backgroundBlur: 1.5,
  streakLength: 26,
};

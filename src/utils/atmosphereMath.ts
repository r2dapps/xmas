import { LightingPreset, SkyTheme } from '../types/christmas';

export interface MountainFogParams {
  /** Clamped 0..1 mist intensity */
  mistDensity: number;
  /** Effective THREE.FogExp2 density blended safely so the foreground tree stays sharp */
  expFogDensity: number;
  /** Opacity multiplier for low drifting valley mist sheets */
  valleySheetOpacity: number;
  /** Opacity multiplier for distant alpine ridge haze veil */
  ridgeVeilOpacity: number;
  /** Primary mist tint hex harmonized with active sky/lighting */
  mistColorHex: number;
  /** Secondary horizon warm/cool scatter tint */
  mistGlowHex: number;
}

const SKY_MIST_TINTS: Record<SkyTheme, { base: number; glow: number }> = {
  evening_pine: { base: 0xc9ddd4, glow: 0xf2d9b1 },
  midnight_indigo: { base: 0xaec8e8, glow: 0xd6e8ff },
  golden_sunset: { base: 0xe6c3b0, glow: 0xffcfa0 },
  aurora_borealis: { base: 0xa9e0d2, glow: 0x8ef0cf },
  dawn_rose: { base: 0xe6c8d2, glow: 0xffd7c9 },
  starlit_velvet: { base: 0xcabbd9, glow: 0xf0d2e2 },
  bethlehem_night: { base: 0xc9d7e8, glow: 0xf7dca2 },
};

const PRESET_MIST_TINTS: Record<LightingPreset, { base: number; glow: number }> = {
  candlelight_evening: { base: 0xc9ddd4, glow: 0xf2d9b1 },
  midnight_starlight: { base: 0xaec8e8, glow: 0xd6e8ff },
  christmas_eve_glow: { base: 0xdcd4c0, glow: 0xffdba1 },
};

/**
 * Pure calculation driving both exponential distance fog and procedural
 * height-based snow-mountain mist layers so the tree remains clear up close
 * while the snowy valley and distant pines glow in alpine mist.
 */
export function computeMountainFogParams(
  rawMistDensity: number,
  baseFogDensity: number,
  preset: LightingPreset,
  skyTheme?: SkyTheme,
): MountainFogParams {
  const mistDensity = Math.max(0, Math.min(1, Number.isFinite(rawMistDensity) ? rawMistDensity : 0.45));
  const safeBase = Math.max(0.008, Math.min(0.05, baseFogDensity));
  // Keep exponential fog gentle enough that the hero tree (distance ~8-11) stays crisp
  const expFogDensity = Number((safeBase + mistDensity * 0.018).toFixed(5));
  const valleySheetOpacity = Number((mistDensity * 0.56).toFixed(4));
  const ridgeVeilOpacity = Number((mistDensity * 0.48).toFixed(4));
  const palette = skyTheme ? SKY_MIST_TINTS[skyTheme] : PRESET_MIST_TINTS[preset];

  return {
    mistDensity,
    expFogDensity,
    valleySheetOpacity,
    ridgeVeilOpacity,
    mistColorHex: palette.base,
    mistGlowHex: palette.glow,
  };
}

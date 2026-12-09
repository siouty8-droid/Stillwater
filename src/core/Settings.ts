import { Storage } from "./Storage";

export interface SettingsData {
  masterVolume: number;
  sfxVolume: number;
  ambienceVolume: number;
  mouseSensitivity: number;
  invertY: boolean;
  fovDeg: number;
  brightness: number;
  vhsIntensity: number;
  camcorderToggle: boolean;
  keyboardLayout: "azerty" | "qwerty";
  showFps: boolean;
  showSplits: boolean;
  showGhost: boolean;
  dynamicResolution: boolean;
  subtitles: boolean;
  brightnessCalibrated: boolean;
}

export const DEFAULT_SETTINGS: SettingsData = {
  masterVolume: 0.82,
  sfxVolume: 0.9,
  ambienceVolume: 0.8,
  mouseSensitivity: 1.0,
  invertY: false,
  fovDeg: 82,
  brightness: 1.0,
  vhsIntensity: 0.72,
  camcorderToggle: false,
  keyboardLayout: "azerty",
  showFps: false,
  showSplits: true,
  showGhost: true,
  dynamicResolution: true,
  subtitles: true,
  brightnessCalibrated: false,
};

export class Settings {
  data: SettingsData;
  private listeners = new Set<(s: SettingsData) => void>();

  constructor() {
    const saved = Storage.get<Partial<SettingsData>>("settings", {});
    this.data = { ...DEFAULT_SETTINGS, ...saved };
  }

  update(patch: Partial<SettingsData>): void {
    this.data = { ...this.data, ...patch };
    Storage.set("settings", this.data);
    for (const fn of this.listeners) fn(this.data);
  }

  onChange(fn: (s: SettingsData) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  reset(): void {
    this.update({ ...DEFAULT_SETTINGS, brightnessCalibrated: true });
  }
}

export interface EqualizerPreset {
  name: string;
  bands: number[]; // [60Hz, 230Hz, 910Hz, 3.6kHz, 14kHz] in dB (-12 to +12)
}

export const EQ_PRESETS: Record<string, EqualizerPreset> = {
  "Flat": {
    name: "Flat",
    bands: [0, 0, 0, 0, 0],
  },
  "Bass Boost": {
    name: "Bass Boost",
    bands: [8, 6, 2, -1, -2],
  },
  "Vocal Booster": {
    name: "Vocal Booster",
    bands: [-2, 1, 6, 5, 2],
  },
  "Hip-Hop": {
    name: "Hip-Hop",
    bands: [7, 5, 0, 2, 4],
  },
  "Electronic": {
    name: "Electronic",
    bands: [6, 4, 1, 3, 5],
  },
  "Rock": {
    name: "Rock",
    bands: [5, 3, -1, 3, 6],
  },
  "Pop": {
    name: "Pop",
    bands: [2, 3, 5, 4, 2],
  },
  "Chill / Lofi": {
    name: "Chill / Lofi",
    bands: [4, 3, 1, -2, -4],
  },
  "Acoustic": {
    name: "Acoustic",
    bands: [3, 2, 3, 4, 3],
  },
};

export class EqualizerService {
  private static instance: EqualizerService;

  private isEnabled = true;
  private currentPresetName = "Bass Boost";
  private currentBands = [8, 6, 2, -1, -2];

  // Web Audio Context & Filters
  private audioContext: any = null;
  private filters: any[] = [];

  private constructor() {
    this.initWebAudio();
  }

  public static getInstance(): EqualizerService {
    if (!EqualizerService.instance) {
      EqualizerService.instance = new EqualizerService();
    }
    return EqualizerService.instance;
  }

  private initWebAudio() {
    if (typeof window === "undefined") return;

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.audioContext = new AudioCtx();
        const frequencies = [60, 230, 910, 3600, 14000];
        this.filters = frequencies.map((freq) => {
          const filter = this.audioContext.createBiquadFilter();
          filter.type = "peaking";
          filter.frequency.value = freq;
          filter.Q.value = 1.0;
          filter.gain.value = 0;
          return filter;
        });

        // Chain filters together
        for (let i = 0; i < this.filters.length - 1; i++) {
          this.filters[i].connect(this.filters[i + 1]);
        }
        if (this.filters.length > 0) {
          this.filters[this.filters.length - 1].connect(this.audioContext.destination);
        }
      }
    } catch (e) {
      console.warn("Web Audio Equalizer init notice:", e);
    }
  }

  public getPresetName(): string {
    return this.currentPresetName;
  }

  public getBands(): number[] {
    return [...this.currentBands];
  }

  public getIsEnabled(): boolean {
    return this.isEnabled;
  }

  public setIsEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    this.applyBands(enabled ? this.currentBands : [0, 0, 0, 0, 0]);
  }

  public applyPreset(name: string): void {
    const preset = EQ_PRESETS[name];
    if (!preset) return;

    this.currentPresetName = name;
    this.currentBands = [...preset.bands];
    if (this.isEnabled) {
      this.applyBands(this.currentBands);
    }
  }

  public setBandGain(index: number, gainDb: number): void {
    if (index >= 0 && index < this.currentBands.length) {
      this.currentBands[index] = Math.max(-12, Math.min(12, gainDb));
      this.currentPresetName = "Custom";
      if (this.isEnabled) {
        this.applyBands(this.currentBands);
      }
    }
  }

  private applyBands(bands: number[]) {
    if (this.filters.length === 5) {
      bands.forEach((gain, i) => {
        if (this.filters[i]) {
          this.filters[i].gain.value = gain;
        }
      });
    }
  }
}

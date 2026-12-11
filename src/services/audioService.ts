// Procedural Web Audio Christmas carol synthesizer (Zero external audio files, zero 404s).
// Selects peaceful daily Advent melodies across Dec 1-24 and joyful Jingle Bells + Joy to the World on Dec 25.

import { CarolMode } from '../types/christmas';

export interface CarolPhraseNote {
  freq: number;
  bass: number;
  durationMs: number;
}

export interface DailyCarolSelection {
  day: number;
  themeId: Exclude<CarolMode, 'auto'>;
  title: string;
}

export function getDailyCarolForDate(
  date: Date = new Date(),
  overrideMode: CarolMode = 'auto',
): DailyCarolSelection {
  const month = date.getMonth(); // 11 = December
  const day = month === 11 ? Math.min(25, Math.max(1, date.getDate())) : 1;

  if (overrideMode !== 'auto') {
    if (overrideMode === 'jingle_bells') {
      return { day, themeId: 'jingle_bells', title: 'Jingle Bells & Joyful Chimes' };
    }
    if (overrideMode === 'silent_night') {
      return { day, themeId: 'silent_night', title: 'Silent Night (Sacred Celesta)' };
    }
    if (overrideMode === 'joy_to_world') {
      return { day, themeId: 'joy_to_world', title: 'Joy to the World (Nativity Bells)' };
    }
    return { day, themeId: 'advent_harp', title: 'Bethlehem Star Harp' };
  }

  // On December 25th (Christmas Day), celebrate Jesus' birthday with joyful Jingle Bells & Joy chimes!
  if (month === 11 && day === 25) {
    return { day: 25, themeId: 'jingle_bells', title: 'Dec 25 · Jingle Bells & Joy to the World' };
  }
  if (month === 11 && day === 24) {
    return { day: 24, themeId: 'silent_night', title: 'Dec 24 · Silent Night Vigil' };
  }

  // Daily rotation across Dec 1..23 so each day of December brings a living Christmas atmosphere
  const cycle: Exclude<CarolMode, 'auto'>[] = [
    'advent_harp',
    'silent_night',
    'joy_to_world',
    'jingle_bells',
  ];
  const themeId = cycle[(day - 1) % cycle.length];
  const labels: Record<Exclude<CarolMode, 'auto'>, string> = {
    advent_harp: `Dec ${day} · Starlight Advent Harp`,
    silent_night: `Dec ${day} · Peaceful Nativity Chimes`,
    joy_to_world: `Dec ${day} · Joyful Expectation Bells`,
    jingle_bells: `Dec ${day} · Sleigh Bell Jubilee`,
  };
  return { day, themeId, title: labels[themeId] };
}

// Note frequency dictionary (Hz)
const N = {
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
};

const CAROL_SEQUENCES: Record<Exclude<CarolMode, 'auto'>, CarolPhraseNote[]> = {
  // Festive Jingle Bells chorus + Joy to the World celebratory cadence (key of G/C bright sleigh bells)
  jingle_bells: [
    // "Jin-gle bells, jin-gle bells, jin-gle all the way"
    { freq: N.B4, bass: N.G3, durationMs: 360 },
    { freq: N.B4, bass: N.G3, durationMs: 360 },
    { freq: N.B4, bass: N.G3, durationMs: 680 },
    { freq: N.B4, bass: N.G3, durationMs: 360 },
    { freq: N.B4, bass: N.G3, durationMs: 360 },
    { freq: N.B4, bass: N.G3, durationMs: 680 },
    { freq: N.B4, bass: N.G3, durationMs: 360 },
    { freq: N.D5, bass: N.G3, durationMs: 360 },
    { freq: N.G4, bass: N.G3, durationMs: 460 },
    { freq: N.A4, bass: N.D4, durationMs: 260 },
    { freq: N.B4, bass: N.G3, durationMs: 980 },
    // "Oh what fun it is to ride..."
    { freq: N.C5, bass: N.C4, durationMs: 360 },
    { freq: N.C5, bass: N.C4, durationMs: 360 },
    { freq: N.C5, bass: N.C4, durationMs: 460 },
    { freq: N.C5, bass: N.C4, durationMs: 260 },
    { freq: N.C5, bass: N.C4, durationMs: 360 },
    { freq: N.B4, bass: N.G3, durationMs: 360 },
    { freq: N.B4, bass: N.G3, durationMs: 360 },
    { freq: N.B4, bass: N.G3, durationMs: 360 },
    { freq: N.D5, bass: N.D4, durationMs: 360 },
    { freq: N.D5, bass: N.D4, durationMs: 360 },
    { freq: N.C5, bass: N.D4, durationMs: 360 },
    { freq: N.A4, bass: N.D4, durationMs: 360 },
    { freq: N.G4, bass: N.G3, durationMs: 1100 },
  ],
  // Silent Night inspired peaceful celesta melody
  silent_night: [
    { freq: N.G4, bass: N.C4, durationMs: 680 },
    { freq: N.A4, bass: N.C4, durationMs: 320 },
    { freq: N.G4, bass: N.C4, durationMs: 580 },
    { freq: N.E4, bass: N.C4, durationMs: 1100 },
    { freq: N.G4, bass: N.C4, durationMs: 680 },
    { freq: N.A4, bass: N.C4, durationMs: 320 },
    { freq: N.G4, bass: N.C4, durationMs: 580 },
    { freq: N.E4, bass: N.C4, durationMs: 1100 },
    { freq: N.D5, bass: N.G3, durationMs: 760 },
    { freq: N.D5, bass: N.G3, durationMs: 460 },
    { freq: N.B4, bass: N.G3, durationMs: 1100 },
    { freq: N.C5, bass: N.C4, durationMs: 760 },
    { freq: N.C5, bass: N.C4, durationMs: 460 },
    { freq: N.G4, bass: N.C4, durationMs: 1150 },
  ],
  // Joy to the World descending celebratory scale
  joy_to_world: [
    { freq: N.G5, bass: N.G3, durationMs: 560 },
    { freq: N.Fs5, bass: N.D4, durationMs: 420 },
    { freq: N.E5, bass: N.C4, durationMs: 300 },
    { freq: N.D5, bass: N.G3, durationMs: 760 },
    { freq: N.C5, bass: N.C4, durationMs: 420 },
    { freq: N.B4, bass: N.G3, durationMs: 520 },
    { freq: N.A4, bass: N.D4, durationMs: 520 },
    { freq: N.G4, bass: N.G3, durationMs: 920 },
    { freq: N.D5, bass: N.D4, durationMs: 480 },
    { freq: N.E5, bass: N.C4, durationMs: 760 },
    { freq: N.E5, bass: N.C4, durationMs: 480 },
    { freq: N.Fs5, bass: N.D4, durationMs: 760 },
    { freq: N.G5, bass: N.G3, durationMs: 1150 },
  ],
  // Gentle Advent Starlight Harp arpeggio
  advent_harp: [
    { freq: N.G4, bass: N.G3, durationMs: 650 },
    { freq: N.B4, bass: N.G3, durationMs: 650 },
    { freq: N.D5, bass: N.G3, durationMs: 650 },
    { freq: N.G5, bass: N.G3, durationMs: 900 },
    { freq: N.E5, bass: N.C4, durationMs: 650 },
    { freq: N.C5, bass: N.C4, durationMs: 650 },
    { freq: N.D5, bass: N.D4, durationMs: 650 },
    { freq: N.B4, bass: N.G3, durationMs: 950 },
  ],
};

const CUSTOM_AUDIO_DB = 'Noel_CustomAudio';
const CUSTOM_AUDIO_STORE = 'tracks';

export interface CustomTrackInfo {
  id: string;
  name: string;
}

export interface BundledTrackInfo {
  id: string;
  name: string;
  url: string;
}

export interface AudioPlaybackState {
  playing: boolean;
  muted: boolean;
  currentTime: number;
  duration: number;
  trackName: string;
  hasCustomPlaylist: boolean;
  trackCount: number;
  source: 'procedural' | 'custom' | 'bundled';
}

interface StoredAudioTrack {
  id: string;
  name: string;
  blob: Blob;
  updatedAt: number;
}

interface LoadedCustomTrack {
  id: string;
  name: string;
  url: string;
}

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(CUSTOM_AUDIO_DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(CUSTOM_AUDIO_STORE)) {
        req.result.createObjectStore(CUSTOM_AUDIO_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

class ChristmasAudioService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private loopTimer: number | null = null;
  private stepIndex = 0;
  private muted = false;
  private volume = 0.45;
  private isPlaying = false;
  private carolMode: CarolMode = 'auto';
  private activeDayOffset = 0; // Optional preview day shift for Dec 1-25
  private customAudioEl: HTMLAudioElement | null = null;
  private customTracks: LoadedCustomTrack[] = [];
  private customTrackIndex = 0;
  private bundledTracks: BundledTrackInfo[] = [];
  private bundledTrackIndex = 0;
  private activeSource: 'procedural' | 'custom' | 'bundled' = 'procedural';
  private playbackListeners = new Set<(state: AudioPlaybackState) => void>();

  constructor() {
    if (typeof window !== 'undefined' && 'indexedDB' in window) {
      void this.loadCustomAudioFromStorage();
    }
  }

  public getCustomTrackName(): string | null {
    return this.customTracks[this.customTrackIndex]?.name ?? null;
  }

  public getCustomTracks(): CustomTrackInfo[] {
    return this.customTracks.map((t) => ({ id: t.id, name: t.name }));
  }

  public getActiveCustomTrackId(): string | null {
    return this.customTracks[this.customTrackIndex]?.id ?? null;
  }

  public getBundledJesusSongs(): BundledTrackInfo[] {
    return this.bundledTracks;
  }

  public getActiveBundledTrackId(): string | null {
    return this.bundledTracks[this.bundledTrackIndex]?.id ?? null;
  }

  public isBundledMode(): boolean {
    return this.activeSource === 'bundled';
  }

  public async loadBundledJesusSongs(): Promise<BundledTrackInfo[]> {
    if (this.bundledTracks.length > 0) return this.bundledTracks;
    try {
      const base = import.meta.env.BASE_URL || '/';
      const resp = await fetch(`${base}Jesus_songs/manifest.json`);
      if (!resp.ok) return [];
      const data = (await resp.json()) as BundledTrackInfo[];
      if (Array.isArray(data)) {
        this.bundledTracks = data;
      }
    } catch {
      // Ignore missing manifest
    }
    return this.bundledTracks;
  }

  public async enableBundledJesusSongs(trackId?: string): Promise<void> {
    const list = await this.loadBundledJesusSongs();
    if (list.length === 0) return;
    if (trackId) {
      const idx = list.findIndex((t) => t.id === trackId);
      if (idx >= 0) this.bundledTrackIndex = idx;
    }
    this.stop();
    this.activeSource = 'bundled';
    this.muted = false;
    this.syncActiveTrackSrc();
    this.start();
    this.emitPlayback();
  }

  public disableBundledJesusSongs(): void {
    this.stop();
    this.activeSource = this.customTracks.length > 0 ? 'custom' : 'procedural';
    if (this.activeSource === 'custom') {
      this.syncActiveTrackSrc();
    }
    if (!this.muted) {
      this.start();
    }
    this.emitPlayback();
  }

  private emitPlayback(): void {
    const state = this.getPlaybackState();
    this.playbackListeners.forEach((cb) => cb(state));
  }

  public subscribePlayback(listener: (state: AudioPlaybackState) => void): () => void {
    this.playbackListeners.add(listener);
    listener(this.getPlaybackState());
    return () => {
      this.playbackListeners.delete(listener);
    };
  }

  public getPlaybackState(): AudioPlaybackState {
    const isAudioFile =
      (this.activeSource === 'bundled' && this.bundledTracks.length > 0) ||
      (this.activeSource === 'custom' && this.customTracks.length > 0);
    const el = this.customAudioEl;
    const trackName =
      this.activeSource === 'bundled' && this.bundledTracks.length > 0
        ? this.bundledTracks[this.bundledTrackIndex]?.name ?? 'Jesus Song'
        : this.activeSource === 'custom' && this.customTracks.length > 0
          ? this.customTracks[this.customTrackIndex]?.name ?? 'Custom Track'
          : this.getCurrentSelection().title;
    return {
      playing: this.isPlaying && !this.muted,
      muted: this.muted,
      currentTime: isAudioFile && el ? el.currentTime || 0 : 0,
      duration: isAudioFile && el && Number.isFinite(el.duration) ? el.duration : 0,
      trackName,
      hasCustomPlaylist: isAudioFile,
      trackCount:
        this.activeSource === 'bundled'
          ? this.bundledTracks.length
          : this.customTracks.length,
      source: this.activeSource,
    };
  }

  public seek(seconds: number): void {
    if (!this.customAudioEl || this.activeSource === 'procedural') return;
    const dur = Number.isFinite(this.customAudioEl.duration) ? this.customAudioEl.duration : 0;
    this.customAudioEl.currentTime = Math.max(0, Math.min(dur || seconds, seconds));
    this.emitPlayback();
  }

  public nextTrack(): void {
    if (this.activeSource === 'bundled' && this.bundledTracks.length > 0) {
      this.stop();
      this.bundledTrackIndex = (this.bundledTrackIndex + 1) % this.bundledTracks.length;
      this.syncActiveTrackSrc();
      this.muted = false;
      this.start();
      this.emitPlayback();
      return;
    }
    if (this.activeSource === 'custom' && this.customTracks.length > 0) {
      this.stop();
      this.customTrackIndex = (this.customTrackIndex + 1) % this.customTracks.length;
      this.syncActiveTrackSrc();
      this.muted = false;
      this.start();
      this.emitPlayback();
      return;
    }
    const modes: CarolMode[] = ['auto', 'jingle_bells', 'silent_night', 'joy_to_world', 'advent_harp'];
    const idx = modes.indexOf(this.carolMode);
    this.setCarolMode(modes[(idx + 1) % modes.length]);
    this.muted = false;
    this.start();
    this.emitPlayback();
  }

  public prevTrack(): void {
    if (this.activeSource === 'bundled' && this.bundledTracks.length > 0) {
      this.stop();
      this.bundledTrackIndex =
        (this.bundledTrackIndex - 1 + this.bundledTracks.length) % this.bundledTracks.length;
      this.syncActiveTrackSrc();
      this.muted = false;
      this.start();
      this.emitPlayback();
      return;
    }
    if (this.activeSource === 'custom' && this.customTracks.length > 0) {
      this.stop();
      this.customTrackIndex =
        (this.customTrackIndex - 1 + this.customTracks.length) % this.customTracks.length;
      this.syncActiveTrackSrc();
      this.muted = false;
      this.start();
      this.emitPlayback();
      return;
    }
    const modes: CarolMode[] = ['auto', 'jingle_bells', 'silent_night', 'joy_to_world', 'advent_harp'];
    const idx = modes.indexOf(this.carolMode);
    this.setCarolMode(modes[(idx - 1 + modes.length) % modes.length]);
    this.muted = false;
    this.start();
    this.emitPlayback();
  }

  private ensureAudioEl(): HTMLAudioElement {
    if (!this.customAudioEl) {
      this.customAudioEl = new Audio();
      this.customAudioEl.addEventListener('timeupdate', () => this.emitPlayback());
      this.customAudioEl.addEventListener('loadedmetadata', () => this.emitPlayback());
      this.customAudioEl.addEventListener('play', () => this.emitPlayback());
      this.customAudioEl.addEventListener('pause', () => this.emitPlayback());
      this.customAudioEl.onended = () => {
        if (this.activeSource === 'bundled' && this.bundledTracks.length > 0) {
          this.bundledTrackIndex = (this.bundledTrackIndex + 1) % this.bundledTracks.length;
          this.syncActiveTrackSrc();
          this.customAudioEl?.play().catch(() => undefined);
          this.emitPlayback();
          return;
        }
        if (this.activeSource === 'custom' && this.customTracks.length > 0) {
          this.customTrackIndex = (this.customTrackIndex + 1) % this.customTracks.length;
          this.syncActiveTrackSrc();
          this.customAudioEl?.play().catch(() => undefined);
          this.emitPlayback();
        }
      };
    }
    return this.customAudioEl;
  }

  private syncActiveTrackSrc(): void {
    const list =
      this.activeSource === 'bundled'
        ? this.bundledTracks
        : this.activeSource === 'custom'
          ? this.customTracks
          : [];
    if (list.length === 0) return;

    const index =
      this.activeSource === 'bundled'
        ? (this.bundledTrackIndex = this.bundledTrackIndex % list.length)
        : (this.customTrackIndex = this.customTrackIndex % list.length);
    const active = list[index];
    const el = this.ensureAudioEl();
    el.loop = list.length === 1;
    const resolved = new URL(active.url, window.location.href).href;
    if (el.src !== resolved) {
      el.src = active.url;
    }
    el.volume = this.muted ? 0 : this.volume;
  }

  public async loadCustomAudioFromStorage(): Promise<CustomTrackInfo[]> {
    try {
      const db = await openAudioDb();
      const records = await new Promise<StoredAudioTrack[]>((resolve, reject) => {
        const tx = db.transaction(CUSTOM_AUDIO_STORE, 'readonly');
        const req = tx.objectStore(CUSTOM_AUDIO_STORE).getAll();
        req.onsuccess = () => resolve((req.result as StoredAudioTrack[]) ?? []);
        req.onerror = () => reject(req.error);
      });
      this.customTracks.forEach((t) => URL.revokeObjectURL(t.url));
      this.customTracks = records
        .filter((r) => Boolean(r?.blob))
        .sort((a, b) => a.updatedAt - b.updatedAt)
        .map((r) => ({
          id: r.id,
          name: r.name,
          url: URL.createObjectURL(r.blob),
        }));
      if (this.customTracks.length > 0 && this.activeSource !== 'bundled') {
        const wasPlaying = this.isPlaying;
        if (this.loopTimer !== null) {
          window.clearTimeout(this.loopTimer);
          this.loopTimer = null;
        }
        this.activeSource = 'custom';
        this.customTrackIndex = 0;
        this.syncActiveTrackSrc();
        if (wasPlaying && !this.muted) {
          this.customAudioEl?.play().catch(() => undefined);
        }
      }
      this.emitPlayback();
      return this.getCustomTracks();
    } catch {
      return [];
    }
  }

  public async saveCustomAudioFiles(files: FileList | File[]): Promise<CustomTrackInfo[]> {
    const fileList = Array.from(files);
    if (fileList.length === 0) return this.getCustomTracks();

    const db = await openAudioDb();
    const now = Date.now();
    const added: LoadedCustomTrack[] = [];

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(CUSTOM_AUDIO_STORE, 'readwrite');
      const store = tx.objectStore(CUSTOM_AUDIO_STORE);
      fileList.forEach((file, idx) => {
        const id = `track_${now}_${idx}_${Math.random().toString(36).slice(2, 7)}`;
        const record: StoredAudioTrack = {
          id,
          name: file.name,
          blob: file,
          updatedAt: now + idx,
        };
        store.put(record);
        added.push({
          id,
          name: file.name,
          url: URL.createObjectURL(file),
        });
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    const prevCount = this.customTracks.length;
    this.customTracks.push(...added);
    this.customTrackIndex = prevCount;
    this.stop();
    this.activeSource = 'custom';
    this.syncActiveTrackSrc();
    this.muted = false;
    this.start();
    return this.getCustomTracks();
  }

  public playCustomTrackById(id: string): void {
    const idx = this.customTracks.findIndex((t) => t.id === id);
    if (idx < 0) return;
    this.stop();
    this.activeSource = 'custom';
    this.customTrackIndex = idx;
    this.syncActiveTrackSrc();
    this.muted = false;
    this.start();
  }

  public async removeCustomTrack(id: string): Promise<CustomTrackInfo[]> {
    const idx = this.customTracks.findIndex((t) => t.id === id);
    if (idx >= 0) {
      const [removed] = this.customTracks.splice(idx, 1);
      URL.revokeObjectURL(removed.url);
    }
    try {
      const db = await openAudioDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(CUSTOM_AUDIO_STORE, 'readwrite');
        tx.objectStore(CUSTOM_AUDIO_STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Ignore
    }

    if (this.customTracks.length === 0) {
      if (this.customAudioEl && this.activeSource === 'custom') {
        this.customAudioEl.pause();
        this.customAudioEl.src = '';
      }
      if (this.activeSource === 'custom') {
        this.activeSource = 'procedural';
        this.isPlaying = false;
        if (!this.muted) {
          this.start();
        }
      }
    } else {
      this.customTrackIndex = Math.min(this.customTrackIndex, this.customTracks.length - 1);
      if (this.activeSource === 'custom') {
        this.syncActiveTrackSrc();
        if (this.isPlaying && !this.muted) {
          this.customAudioEl?.play().catch(() => undefined);
        }
      }
    }
    this.emitPlayback();
    return this.getCustomTracks();
  }

  public async clearCustomAudio(): Promise<void> {
    if (this.customAudioEl && this.activeSource === 'custom') {
      this.customAudioEl.pause();
      this.customAudioEl.src = '';
    }
    this.customTracks.forEach((t) => URL.revokeObjectURL(t.url));
    this.customTracks = [];
    this.customTrackIndex = 0;
    try {
      const db = await openAudioDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(CUSTOM_AUDIO_STORE, 'readwrite');
        tx.objectStore(CUSTOM_AUDIO_STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Ignore
    }
    if (this.activeSource === 'custom') {
      this.activeSource = 'procedural';
      this.isPlaying = false;
      if (!this.muted) {
        this.start();
      }
    }
    this.emitPlayback();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.28;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    this.applyGain();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyGain();
    this.emitPlayback();
  }

  public setCarolMode(mode: CarolMode): void {
    this.carolMode = mode;
    this.stepIndex = 0;
    this.emitPlayback();
  }

  public previewCarolForDay(day: number): void {
    this.stop();
    this.activeSource = 'procedural';
    this.activeDayOffset = day;
    this.stepIndex = 0;
    this.muted = false;
    this.applyGain();
    this.start();
    this.emitPlayback();
  }

  public getCurrentSelection(): DailyCarolSelection {
    const refDate = new Date();
    if (this.activeDayOffset >= 1 && this.activeDayOffset <= 25) {
      return getDailyCarolForDate(new Date(refDate.getFullYear(), 11, this.activeDayOffset), this.carolMode);
    }
    return getDailyCarolForDate(refDate, this.carolMode);
  }

  private applyGain(): void {
    if (this.customAudioEl) {
      this.customAudioEl.volume = this.muted ? 0 : this.volume;
    }
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : this.volume * 0.28;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15);
  }

  public start(): void {
    if (
      (this.activeSource === 'bundled' && this.bundledTracks.length > 0) ||
      (this.activeSource === 'custom' && this.customTracks.length > 0)
    ) {
      if (this.loopTimer !== null) {
        window.clearTimeout(this.loopTimer);
        this.loopTimer = null;
      }
      this.isPlaying = true;
      this.syncActiveTrackSrc();
      this.customAudioEl?.play().catch(() => undefined);
      this.emitPlayback();
      return;
    }
    if (this.customAudioEl) {
      this.customAudioEl.pause();
    }
    if (this.isPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isPlaying = true;
    this.scheduleNextPhrase();
    this.emitPlayback();
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.customAudioEl) {
      this.customAudioEl.pause();
    }
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    this.emitPlayback();
  }

  public playSoftChime(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    this.triggerBellVoice(ctx, 1046.5, now, 1.2, 0.12);
    this.triggerBellVoice(ctx, 1318.5, now + 0.08, 1.4, 0.09);
  }

  public playSleighJingle(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [1318.5, 1567.98, 2093.0].forEach((f, idx) => {
      this.triggerBellVoice(ctx, f, now + idx * 0.045, 0.55, 0.07);
    });
  }

  private scheduleNextPhrase(): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;
    const selection = this.getCurrentSelection();
    const seq = CAROL_SEQUENCES[selection.themeId];
    const step = seq[this.stepIndex % seq.length];
    this.stepIndex += 1;

    const now = this.ctx.currentTime;
    const durSec = step.durationMs / 1000;

    // Warm string bass drone on phrase accents
    if (this.stepIndex % 2 === 1) {
      this.triggerPadVoice(this.ctx, step.bass, now, Math.max(1.2, durSec * 2), 0.12);
    }

    // Crisp celesta / sleigh bell voice
    this.triggerBellVoice(
      this.ctx,
      step.freq,
      now,
      Math.max(0.75, durSec * 1.45),
      selection.themeId === 'jingle_bells' ? 0.13 : 0.1,
    );

    // Light silver sleigh bell shimmer on Dec 25 or Jingle Bells beat
    if (selection.themeId === 'jingle_bells' && this.stepIndex % 2 === 0) {
      this.triggerBellVoice(this.ctx, step.freq * 2, now + 0.015, 0.25, 0.035);
    }

    this.loopTimer = window.setTimeout(() => {
      this.scheduleNextPhrase();
    }, step.durationMs);
  }

  private triggerPadVoice(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    durationSec: number,
    peakGain: number,
  ): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + durationSec * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.05);
  }

  private triggerBellVoice(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    durationSec: number,
    peakGain: number,
  ): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const shimmer = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(freq * 2, startTime);

    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.18, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(gain);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    shimmer.start(startTime);
    osc.stop(startTime + durationSec + 0.05);
    shimmer.stop(startTime + durationSec + 0.05);
  }
}

export const audioService = new ChristmasAudioService();

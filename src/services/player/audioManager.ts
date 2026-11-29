import { Audio, AVPlaybackStatus } from "expo-av";
import { Platform } from "react-native";
import { resolveAudioStream } from "../youtube/innertube";
import { offlineMusicService } from "../storage/offlineMusicService";

export interface PlaybackState {
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  isBuffering: boolean;
  error?: string | null;
}

export interface PlayerController {
  playVideo: (videoId: string) => void;
  pauseVideo: () => void;
  resumeVideo: () => void;
  seekTo: (seconds: number) => void;
}

type PlaybackListener = (state: PlaybackState) => void;

export class AudioManager {
  private static instance: AudioManager;

  private currentSound: Audio.Sound | null = null;
  private currentVideoId: string | null = null;

  // External controller (used for Web YouTube iframe player fallback)
  private webController: PlayerController | null = null;
  // Local direct HTML5 audio element (pure ad-free playback)
  private localAudioElement: any = null;
  private isUsingHtmlAudio = false;

  // Preloaded sound for instant playback on next swipe
  private preloadedSound: Audio.Sound | null = null;
  private preloadedVideoId: string | null = null;

  private listeners: Set<PlaybackListener> = new Set();
  private isAudioInitialized = false;

  private state: PlaybackState = {
    isPlaying: false,
    positionMs: 0,
    durationMs: 0,
    isBuffering: false,
    error: null,
  };

  private constructor() {
    this.initAudioMode();
  }

  public registerPlayerController(controller: PlayerController) {
    this.webController = controller;
  }

  public getIsUsingHtmlAudio(): boolean {
    return this.isUsingHtmlAudio;
  }

  public setWebPlaybackState(partial: Partial<PlaybackState>) {
    if (this.isUsingHtmlAudio) return; // Ignore iframe events when playing ad-free direct audio
    this.updateState(partial);
  }

  public static getInstance(): AudioManager {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager();
    }
    return AudioManager.instance;
  }

  private async initAudioMode() {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
      this.isAudioInitialized = true;
    } catch (e) {
      console.warn("Failed to set audio mode:", e);
    }
  }

  public subscribe(listener: PlaybackListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private updateState(partial: Partial<PlaybackState>) {
    this.state = { ...this.state, ...partial };
    this.listeners.forEach((cb) => cb(this.state));
  }

  public getState(): PlaybackState {
    return this.state;
  }

  /**
   * Play a track by video ID.
   * If it was already preloaded, start immediately!
   */
  public async playTrack(videoId: string): Promise<boolean> {
    this.currentVideoId = videoId;

    // 1. Check if track is cached in offline IndexedDB library
    try {
      const offlineBlobUrl = await offlineMusicService.getTrackAudioBlobUrl(videoId);
      if (offlineBlobUrl) {
        return this.playLocalBlobAudio(offlineBlobUrl, videoId);
      }
    } catch (e) {}

    // 2. On Web: attempt pure ad-free direct audio streaming
    if (Platform.OS === "web") {
      this.updateState({ isBuffering: true, error: null });
      try {
        const streamUrl = await resolveAudioStream(videoId);
        if (streamUrl) {
          return this.playHtmlAudio(streamUrl, videoId);
        }
      } catch (err) {
        console.warn("Direct stream fetch error:", err);
      }

      // Fallback to YouTube iframe if direct stream is not resolved
      if (this.webController) {
        if (this.isUsingHtmlAudio && this.localAudioElement) {
          try {
            this.localAudioElement.pause();
          } catch (e) {}
          this.isUsingHtmlAudio = false;
        }
        this.webController.playVideo(videoId);
        return true;
      }
    }

    if (this.currentVideoId === videoId && this.currentSound) {
      await this.currentSound.playAsync();
      this.updateState({ isPlaying: true });
      return true;
    }

    this.updateState({ isBuffering: true, error: null });

    try {
      // 1. Unload old current sound
      if (this.currentSound) {
        await this.currentSound.stopAsync();
        await this.currentSound.unloadAsync();
        this.currentSound = null;
      }

      // 2. Check if we have this preloaded
      if (this.preloadedVideoId === videoId && this.preloadedSound) {
        this.currentSound = this.preloadedSound;
        this.currentVideoId = videoId;
        this.preloadedSound = null;
        this.preloadedVideoId = null;

        this.attachPlaybackStatusListener(this.currentSound);
        await this.currentSound.playAsync();
        this.updateState({ isPlaying: true, isBuffering: false });
        return true;
      }

      // Clean up mismatched preload
      if (this.preloadedSound) {
        await this.preloadedSound.unloadAsync();
        this.preloadedSound = null;
        this.preloadedVideoId = null;
      }

      // 3. Resolve direct audio stream
      const streamUrl = await resolveAudioStream(videoId);
      if (!streamUrl) {
        this.updateState({
          isBuffering: false,
          isPlaying: false,
          error: "Stream unavailable",
        });
        return false;
      }

      this.currentVideoId = videoId;

      // 4. Create and play sound
      try {
        const { sound } = await Audio.Sound.createAsync(
          { uri: streamUrl },
          { shouldPlay: true, progressUpdateIntervalMillis: 500 },
          this.onPlaybackStatusUpdate
        );

        this.currentSound = sound;
        this.updateState({ isPlaying: true, isBuffering: false });
        return true;
      } catch (playErr: any) {
        // In web browsers, automatic playback before user gesture is blocked by browser autoplay policy.
        // We create the sound object without forced autoplay so the first tap starts it instantly.
        console.warn("Autoplay blocked by browser policy, awaiting user gesture:", playErr.message);
        try {
          const { sound } = await Audio.Sound.createAsync(
            { uri: streamUrl },
            { shouldPlay: false, progressUpdateIntervalMillis: 500 },
            this.onPlaybackStatusUpdate
          );
          this.currentSound = sound;
          this.updateState({ isPlaying: false, isBuffering: false });
          return true;
        } catch (fallbackErr) {
          throw playErr;
        }
      }
    } catch (err: any) {
      console.error("Failed to play track:", err);
      this.updateState({
        isBuffering: false,
        isPlaying: false,
        error: err.message || "Playback error",
      });
      return false;
    }
  }

  /**
   * Pre-buffer the next track in the swipe feed so it starts with zero lag
   */
  public async preloadNextTrack(videoId: string): Promise<void> {
    if (Platform.OS === "web") {
      // On Web, playback is handled via the YouTube Iframe controller
      return;
    }

    if (
      this.preloadedVideoId === videoId ||
      this.currentVideoId === videoId ||
      !videoId
    ) {
      return;
    }

    try {
      if (this.preloadedSound) {
        await this.preloadedSound.unloadAsync();
        this.preloadedSound = null;
        this.preloadedVideoId = null;
      }

      const streamUrl = await resolveAudioStream(videoId);
      if (!streamUrl) return;

      const { sound } = await Audio.Sound.createAsync(
        { uri: streamUrl },
        { shouldPlay: false }
      );

      this.preloadedSound = sound;
      this.preloadedVideoId = videoId;
    } catch (e) {
      // Preload errors are non-fatal
      console.warn(`Preload failed for ${videoId}:`, e);
    }
  }

  public async playHtmlAudio(audioUrl: string, videoId: string): Promise<boolean> {
    this.currentVideoId = videoId;
    this.isUsingHtmlAudio = true;

    // Pause online YouTube player if active
    if (this.webController) {
      try {
        this.webController.pauseVideo();
      } catch (e) {}
    }

    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (!this.localAudioElement) {
        this.localAudioElement = new (window as any).Audio();
        this.localAudioElement.addEventListener("timeupdate", () => {
          this.updateState({
            positionMs: Math.floor((this.localAudioElement.currentTime || 0) * 1000),
            durationMs:
              Math.floor((this.localAudioElement.duration || 0) * 1000) ||
              this.state.durationMs,
          });
        });
        this.localAudioElement.addEventListener("play", () => {
          this.updateState({ isPlaying: true, isBuffering: false });
        });
        this.localAudioElement.addEventListener("playing", () => {
          this.updateState({ isPlaying: true, isBuffering: false });
        });
        this.localAudioElement.addEventListener("pause", () => {
          this.updateState({ isPlaying: false });
        });
        this.localAudioElement.addEventListener("ended", () => {
          this.updateState({ isPlaying: false });
        });
        this.localAudioElement.addEventListener("waiting", () => {
          this.updateState({ isBuffering: true });
        });
        this.localAudioElement.addEventListener("error", (e: any) => {
          console.warn("Direct stream playback error, falling back to YouTube:", e);
          if (this.webController && this.currentVideoId) {
            this.isUsingHtmlAudio = false;
            this.webController.playVideo(this.currentVideoId);
          }
        });
      }

      this.localAudioElement.src = audioUrl;
      this.localAudioElement
        .play()
        .then(() => {
          this.updateState({ isPlaying: true, isBuffering: false });
        })
        .catch((e: any) => {
          console.warn("Direct stream autoplay policy notice:", e?.message);
        });
      this.updateState({ isPlaying: true, isBuffering: false });
      return true;
    }
    return false;
  }

  public async playLocalBlobAudio(blobUrl: string, videoId: string): Promise<boolean> {
    return this.playHtmlAudio(blobUrl, videoId);
  }

  public async pause(): Promise<void> {
    if (this.isUsingHtmlAudio && this.localAudioElement) {
      this.localAudioElement.pause();
      this.updateState({ isPlaying: false });
      return;
    }

    if (Platform.OS === "web" && this.webController) {
      this.webController.pauseVideo();
      this.updateState({ isPlaying: false });
      return;
    }

    if (this.currentSound) {
      await this.currentSound.pauseAsync();
      this.updateState({ isPlaying: false });
    }
  }

  public async resume(): Promise<void> {
    if (this.isUsingHtmlAudio && this.localAudioElement) {
      this.localAudioElement.play();
      this.updateState({ isPlaying: true });
      return;
    }

    if (Platform.OS === "web" && this.webController) {
      this.webController.resumeVideo();
      this.updateState({ isPlaying: true });
      return;
    }

    if (this.currentSound) {
      await this.currentSound.playAsync();
      this.updateState({ isPlaying: true });
    }
  }

  public async togglePlay(): Promise<void> {
    if (this.state.isPlaying) {
      await this.pause();
    } else {
      if (this.isUsingHtmlAudio && this.localAudioElement) {
        this.localAudioElement.play();
        this.updateState({ isPlaying: true });
      } else if (Platform.OS === "web" && this.webController) {
        if (!this.currentVideoId && this.state.durationMs === 0) {
          return;
        }
        this.webController.resumeVideo();
        this.updateState({ isPlaying: true });
      } else if (!this.currentSound && this.currentVideoId) {
        await this.playTrack(this.currentVideoId);
      } else {
        await this.resume();
      }
    }
  }

  public async seekTo(positionMs: number): Promise<void> {
    if (this.isUsingHtmlAudio && this.localAudioElement) {
      this.localAudioElement.currentTime = positionMs / 1000;
      return;
    }

    if (Platform.OS === "web" && this.webController) {
      this.webController.seekTo(positionMs / 1000);
      return;
    }

    if (this.currentSound) {
      await this.currentSound.setPositionAsync(positionMs);
    }
  }

  private attachPlaybackStatusListener(sound: Audio.Sound) {
    sound.setOnPlaybackStatusUpdate(this.onPlaybackStatusUpdate);
  }

  private onPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) {
      if (status.error) {
        this.updateState({ isBuffering: false, error: status.error });
      }
      return;
    }

    this.updateState({
      isPlaying: status.isPlaying,
      positionMs: status.positionMillis,
      durationMs: status.durationMillis || this.state.durationMs,
      isBuffering: status.isBuffering,
    });
  };
}

import { Track, fetchRadioTracks, searchTracks } from "../youtube/innertube";

export type InteractionType = "SKIPPED" | "WATCHED" | "LIKED" | "DISLIKED";

interface ArtistAffinity {
  score: number; // 0.0 to 1.0
  plays: number;
  skips: number;
  lastInteractionMs: number;
}

const STORAGE_KEY_LIKED = "swipe_music_liked_tracks";
const STORAGE_KEY_AFFINITY = "swipe_music_affinity";
const STORAGE_KEY_LAST_SESSION = "swipe_music_last_session";

export class TasteEngine {
  private static instance: TasteEngine;

  // Artist key (normalized lowercase) -> Affinity
  private artistAffinity: Map<string, ArtistAffinity> = new Map();
  // Artist key -> Dislike timestamp (ms)
  private dislikedArtists: Map<string, number> = new Map();
  // Set of explicitly liked track IDs
  private likedTrackIds: Set<string> = new Set();
  // Full details of liked tracks
  private likedTracksList: Track[] = [];
  // History of recently played track IDs to avoid duplicates
  private recentlyPlayed: Set<string> = new Set();

  // Thresholds
  private readonly SKIP_THRESHOLD_SEC = 8; // Under 8s is a quick swipe / rejection
  private readonly WATCH_THRESHOLD_SEC = 20; // Over 20s or 40% duration is engaged
  private readonly DISLIKE_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour cooldown for disliked artists
  private readonly ALPHA = 0.35; // Exponential moving average weight

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): TasteEngine {
    if (!TasteEngine.instance) {
      TasteEngine.instance = new TasteEngine();
    }
    return TasteEngine.instance;
  }

  private normalizeKey(name: string): string {
    return name.trim().toLowerCase();
  }

  private loadFromStorage() {
    if (typeof window === "undefined" || !window.localStorage) return;

    try {
      const savedLiked = localStorage.getItem(STORAGE_KEY_LIKED);
      if (savedLiked) {
        const parsed: Track[] = JSON.parse(savedLiked);
        this.likedTracksList = parsed;
        this.likedTrackIds = new Set(parsed.map((t) => t.id));
      }

      const savedAffinity = localStorage.getItem(STORAGE_KEY_AFFINITY);
      if (savedAffinity) {
        const parsed = JSON.parse(savedAffinity);
        this.artistAffinity = new Map(Object.entries(parsed));
      }
    } catch (e) {
      console.warn("Storage load notice:", e);
    }
  }

  private saveToStorage() {
    if (typeof window === "undefined" || !window.localStorage) return;

    try {
      localStorage.setItem(
        STORAGE_KEY_LIKED,
        JSON.stringify(this.likedTracksList)
      );

      const affinityObj = Object.fromEntries(this.artistAffinity.entries());
      localStorage.setItem(STORAGE_KEY_AFFINITY, JSON.stringify(affinityObj));
    } catch (e) {
      console.warn("Storage save notice:", e);
    }
  }

  public saveLastSession(track: Track, positionMs: number) {
    if (typeof window === "undefined" || !window.localStorage) return;

    try {
      localStorage.setItem(
        STORAGE_KEY_LAST_SESSION,
        JSON.stringify({
          track,
          positionMs,
          timestamp: Date.now(),
        })
      );
    } catch (e) {}
  }

  public getLastSession(): { track?: Track; positionMs?: number } | null {
    if (typeof window === "undefined" || !window.localStorage) return null;

    try {
      const raw = localStorage.getItem(STORAGE_KEY_LAST_SESSION);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return { track: data.track, positionMs: data.positionMs || 0 };
    } catch (e) {
      return null;
    }
  }

  public clearAllMemory() {
    this.artistAffinity.clear();
    this.dislikedArtists.clear();
    this.likedTrackIds.clear();
    this.likedTracksList = [];
    this.recentlyPlayed.clear();

    if (typeof window !== "undefined" && window.localStorage) {
      try {
        localStorage.removeItem(STORAGE_KEY_LIKED);
        localStorage.removeItem(STORAGE_KEY_AFFINITY);
        localStorage.removeItem(STORAGE_KEY_LAST_SESSION);
      } catch (e) {}
    }
  }

  public getLikedTrackIds(): Set<string> {
    return new Set(this.likedTrackIds);
  }

  public getLikedTracks(): Track[] {
    return [...this.likedTracksList];
  }

  /**
   * Process a track completion or swipe-away event
   */
  public async onTrackInteracted(
    track: Track,
    listenedDurationSec: number,
    totalDurationSec: number = 180
  ): Promise<{
    interaction: InteractionType;
    newRecommendations: Track[];
  }> {
    const artistKey = this.normalizeKey(track.artist);
    this.recentlyPlayed.add(track.id);

    const percent =
      totalDurationSec > 0
        ? Math.min(1, listenedDurationSec / totalDurationSec)
        : 0;

    let interaction: InteractionType;

    if (listenedDurationSec < this.SKIP_THRESHOLD_SEC) {
      // 1. QUICK SWIPE AWAY (< 8 seconds): User didn't like it
      interaction = "SKIPPED";
      this.applySkip(artistKey);

      return {
        interaction,
        newRecommendations: [],
      };
    } else if (
      listenedDurationSec >= this.WATCH_THRESHOLD_SEC ||
      percent >= 0.35
    ) {
      // 2. ENGAGED LISTEN (> 20s or > 35%): User enjoyed it!
      interaction = "WATCHED";
      this.applyWatch(artistKey);

      // Seed next songs from this track's radio cluster
      const radioTracks = await fetchRadioTracks(track.id);
      const filtered = this.filterAndRankTracks(radioTracks);

      return {
        interaction,
        newRecommendations: filtered,
      };
    } else {
      // Neutral listen (between 8s and 20s)
      return {
        interaction: "WATCHED",
        newRecommendations: [],
      };
    }
  }

  /**
   * Explicit like from the UI heart button
   */
  public async onExplicitLike(track: Track): Promise<Track[]> {
    const artistKey = this.normalizeKey(track.artist);
    this.likedTrackIds.add(track.id);

    if (!this.likedTracksList.some((t) => t.id === track.id)) {
      this.likedTracksList.push(track);
    }

    this.dislikedArtists.delete(artistKey); // Forgive dislike

    const current = this.artistAffinity.get(artistKey) || {
      score: 0.5,
      plays: 0,
      skips: 0,
      lastInteractionMs: Date.now(),
    };
    current.score = 1.0; // Maximum affinity
    current.plays += 2;
    current.lastInteractionMs = Date.now();
    this.artistAffinity.set(artistKey, current);
    this.saveToStorage();

    // Fetch new recommendations immediately based on this liked track
    const radio = await fetchRadioTracks(track.id);
    return this.filterAndRankTracks(radio);
  }

  /**
   * Explicit unlike from the UI heart button
   */
  public onExplicitUnlike(trackId: string): void {
    this.likedTrackIds.delete(trackId);
    this.likedTracksList = this.likedTracksList.filter((t) => t.id !== trackId);
    this.saveToStorage();
  }

  /**
   * Explicit dislike from the UI skip/dislike button
   */
  public onExplicitDislike(track: Track): void {
    const artistKey = this.normalizeKey(track.artist);
    this.applySkip(artistKey, true);
  }

  public isTrackLiked(trackId: string): boolean {
    return this.likedTrackIds.has(trackId);
  }

  private applySkip(artistKey: string, forceDislike = false) {
    const now = Date.now();
    const current = this.artistAffinity.get(artistKey) || {
      score: 0.5,
      plays: 0,
      skips: 0,
      lastInteractionMs: now,
    };

    current.skips += 1;
    // Downrank affinity score using EMA
    current.score = Math.max(0.05, current.score * 0.5);
    current.lastInteractionMs = now;
    this.artistAffinity.set(artistKey, current);

    // Put artist on cooldown so subsequent songs from them are suppressed
    if (forceDislike || current.skips >= 2) {
      this.dislikedArtists.set(artistKey, now);
    }
    this.saveToStorage();
  }

  private applyWatch(artistKey: string) {
    const now = Date.now();
    this.dislikedArtists.delete(artistKey);

    const current = this.artistAffinity.get(artistKey) || {
      score: 0.5,
      plays: 0,
      skips: 0,
      lastInteractionMs: now,
    };

    current.plays += 1;
    // Boost affinity towards 1.0 using EMA
    current.score = current.score + (1.0 - current.score) * this.ALPHA;
    current.lastInteractionMs = now;
    this.artistAffinity.set(artistKey, current);
    this.saveToStorage();
  }

  /**
   * Generate "My Vibe" feed: pulls radio recommendations based on user's liked tracks & top artists
   */
  public async getMyVibeFeed(seedTrack?: Track): Promise<Track[]> {
    const candidates: Track[] = [];

    // If seedTrack provided, fetch its radio
    if (seedTrack) {
      try {
        const radio = await fetchRadioTracks(seedTrack.id);
        candidates.push(...radio);
      } catch (e) {}
    }

    // If user has liked tracks, pick from liked tracks to seed radio
    if (this.likedTracksList.length > 0) {
      const recent = this.likedTracksList.slice(-2);
      for (const t of recent) {
        try {
          const radio = await fetchRadioTracks(t.id);
          candidates.push(...radio);
        } catch (e) {}
      }
    }

    // Also pick top affinity artists
    const topArtists = Array.from(this.artistAffinity.entries())
      .filter(([_, aff]) => aff.score > 0.6)
      .sort((a, b) => b[1].score - a[1].score)
      .slice(0, 3)
      .map(([name]) => name);

    if (topArtists.length > 0) {
      const artistQuery = topArtists[Math.floor(Math.random() * topArtists.length)];
      try {
        const tracks = await searchTracks(artistQuery);
        candidates.push(...tracks);
      } catch (e) {}
    }

    if (candidates.length === 0) {
      return this.getDiscoveryTracks();
    }

    return this.filterAndRankTracks(candidates);
  }

  /**
   * Filter out disliked/recently played tracks and rank by affinity
   */
  public filterAndRankTracks(candidates: Track[]): Track[] {
    const now = Date.now();

    return candidates
      .filter((track) => {
        // Exclude already recently played
        if (this.recentlyPlayed.has(track.id)) return false;

        const artistKey = this.normalizeKey(track.artist);
        const dislikeTimestamp = this.dislikedArtists.get(artistKey);

        // Check if artist is in active dislike cooldown
        if (
          dislikeTimestamp &&
          now - dislikeTimestamp < this.DISLIKE_COOLDOWN_MS
        ) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const isLikedA = this.likedTrackIds.has(a.id) ? 1 : 0;
        const isLikedB = this.likedTrackIds.has(b.id) ? 1 : 0;
        if (isLikedA !== isLikedB) return isLikedB - isLikedA;

        const scoreA =
          this.artistAffinity.get(this.normalizeKey(a.artist))?.score || 0.5;
        const scoreB =
          this.artistAffinity.get(this.normalizeKey(b.artist))?.score || 0.5;
        return scoreB - scoreA;
      });
  }

  /**
   * Random / Explore discovery across assorted diverse genres
   */
  public async getDiscoveryTracks(): Promise<Track[]> {
    const genres = [
      "Top Billboard Hits 2026",
      "Hip Hop R&B Hits",
      "Global Electronic Pop",
      "Afrobeats Summer Vibes",
      "Indie Rock Classics",
      "Latin Pop Urban",
      "Lo-Fi Chill Beats",
      "Synthwave Retro Waves",
    ];
    const randomGenre = genres[Math.floor(Math.random() * genres.length)];
    const tracks = await searchTracks(randomGenre);
    return tracks;
  }
}

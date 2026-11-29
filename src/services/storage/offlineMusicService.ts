import { Track } from "../youtube/innertube";

export interface DownloadedTrack {
  id: string;
  title: string;
  artist: string;
  thumbnail: string;
  durationSec?: number;
  sizeBytes: number;
  downloadedAt: number;
}

const DB_NAME = "SwipeMusicOfflineDB";
const DB_VERSION = 1;
const STORE_TRACKS = "tracks";
const STORE_AUDIO = "audio_blobs";

class OfflineMusicService {
  private static instance: OfflineMusicService;
  private dbPromise: Promise<IDBDatabase> | null = null;
  private activeBlobUrls: Map<string, string> = new Map();

  private constructor() {
    this.initDB();
  }

  public static getInstance(): OfflineMusicService {
    if (!OfflineMusicService.instance) {
      OfflineMusicService.instance = new OfflineMusicService();
    }
    return OfflineMusicService.instance;
  }

  private initDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    if (typeof window === "undefined" || !window.indexedDB) {
      return Promise.reject(new Error("IndexedDB not available in this environment"));
    }

    this.dbPromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_TRACKS)) {
          db.createObjectStore(STORE_TRACKS, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORE_AUDIO)) {
          db.createObjectStore(STORE_AUDIO, { keyPath: "id" });
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(request.error);
      };
    });

    return this.dbPromise;
  }

  /**
   * Download a track from the proxy, save its MP3 blob in IndexedDB for offline play,
   * and trigger local device file download.
   */
  public async downloadAndSaveTrack(
    track: Track,
    onProgress?: (status: string) => void
  ): Promise<boolean> {
    const filename = `${track.title} - ${track.artist}`;
    const downloadUrl = `http://localhost:8082/download?v=${track.id}&title=${encodeURIComponent(filename)}`;

    try {
      onProgress?.("Downloading MP3...");
      const res = await fetch(downloadUrl);
      if (!res.ok) {
        throw new Error(`Download HTTP error: ${res.status}`);
      }

      const blob = await res.blob();
      const sizeBytes = blob.size;

      // 1. Store in IndexedDB for offline in-app playback
      const db = await this.initDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_TRACKS, STORE_AUDIO], "readwrite");
        const tracksStore = tx.objectStore(STORE_TRACKS);
        const audioStore = tx.objectStore(STORE_AUDIO);

        const metadata: DownloadedTrack = {
          id: track.id,
          title: track.title,
          artist: track.artist,
          thumbnail: track.thumbnail,
          durationSec: track.durationSec,
          sizeBytes,
          downloadedAt: Date.now(),
        };

        tracksStore.put(metadata);
        audioStore.put({ id: track.id, blob });

        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });

      // 2. Also trigger standard local device download
      if (typeof window !== "undefined" && window.document) {
        const localBlobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = localBlobUrl;
        a.setAttribute("download", `${filename}.mp3`);
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(localBlobUrl), 10000);
      }

      onProgress?.("Saved Offline!");
      return true;
    } catch (err) {
      console.error("Failed to download and store track offline:", err);
      onProgress?.("Download Failed");
      return false;
    }
  }

  /**
   * Check if a specific track is already downloaded
   */
  public async isTrackDownloaded(trackId: string): Promise<boolean> {
    try {
      const db = await this.initDB();
      return new Promise<boolean>((resolve) => {
        const tx = db.transaction(STORE_TRACKS, "readonly");
        const store = tx.objectStore(STORE_TRACKS);
        const req = store.get(trackId);
        req.onsuccess = () => resolve(!!req.result);
        req.onerror = () => resolve(false);
      });
    } catch {
      return false;
    }
  }

  /**
   * Get all tracks stored in the offline library
   */
  public async getDownloadedTracks(): Promise<DownloadedTrack[]> {
    try {
      const db = await this.initDB();
      return new Promise<DownloadedTrack[]>((resolve) => {
        const tx = db.transaction(STORE_TRACKS, "readonly");
        const store = tx.objectStore(STORE_TRACKS);
        const req = store.getAll();
        req.onsuccess = () => {
          const list = (req.result || []) as DownloadedTrack[];
          list.sort((a, b) => b.downloadedAt - a.downloadedAt);
          resolve(list);
        };
        req.onerror = () => resolve([]);
      });
    } catch {
      return [];
    }
  }

  /**
   * Get an offline playable blob URL for a downloaded song
   */
  public async getTrackAudioBlobUrl(trackId: string): Promise<string | null> {
    // Check cached active URL
    if (this.activeBlobUrls.has(trackId)) {
      return this.activeBlobUrls.get(trackId)!;
    }

    try {
      const db = await this.initDB();
      return new Promise<string | null>((resolve) => {
        const tx = db.transaction(STORE_AUDIO, "readonly");
        const store = tx.objectStore(STORE_AUDIO);
        const req = store.get(trackId);
        req.onsuccess = () => {
          if (req.result && req.result.blob) {
            const url = URL.createObjectURL(req.result.blob);
            this.activeBlobUrls.set(trackId, url);
            resolve(url);
          } else {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }

  /**
   * Delete a downloaded track from in-app storage
   */
  public async deleteDownloadedTrack(trackId: string): Promise<boolean> {
    try {
      // Revoke any active blob URL
      const activeUrl = this.activeBlobUrls.get(trackId);
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
        this.activeBlobUrls.delete(trackId);
      }

      const db = await this.initDB();
      return new Promise<boolean>((resolve) => {
        const tx = db.transaction([STORE_TRACKS, STORE_AUDIO], "readwrite");
        tx.objectStore(STORE_TRACKS).delete(trackId);
        tx.objectStore(STORE_AUDIO).delete(trackId);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch {
      return false;
    }
  }

  /**
   * Get total storage size and count of downloaded songs
   */
  public async getStorageStats(): Promise<{ count: number; totalMb: string }> {
    const tracks = await this.getDownloadedTracks();
    const totalBytes = tracks.reduce((acc, t) => acc + (t.sizeBytes || 0), 0);
    const totalMb = (totalBytes / (1024 * 1024)).toFixed(1);
    return {
      count: tracks.length,
      totalMb,
    };
  }
}

export const offlineMusicService = OfflineMusicService.getInstance();

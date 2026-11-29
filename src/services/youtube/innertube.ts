import { Platform } from "react-native";

export interface Track {
  id: string;
  title: string;
  artist: string;
  thumbnail: string;
  durationSec?: number;
  genre?: string;
  streamUrl?: string;
}

const isLocalhost =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1");

// On local dev, use the local proxy to bypass CORS.
// On live web (GitHub Pages / production), avoid Mixed Content blocks.
const IS_WEB = Platform.OS === "web";
const PROXY_BASE = isLocalhost
  ? "http://localhost:8082/youtubei/v1"
  : "https://music.youtube.com/youtubei/v1";

const YT_MUSIC_BASE = PROXY_BASE;
const YT_MAIN_BASE = isLocalhost
  ? "http://localhost:8082/youtubei/v1"
  : "https://www.youtube.com/youtubei/v1";

const FALLBACK_STARTER_TRACKS: Track[] = [
  {
    id: "4NRXx6U8ABQ",
    title: "Blinding Lights",
    artist: "The Weeknd",
    thumbnail: "https://i.ytimg.com/vi/4NRXx6U8ABQ/hqdefault.jpg",
    durationSec: 200,
  },
  {
    id: "TUVcZfQe-Kw",
    title: "Levitating",
    artist: "Dua Lipa",
    thumbnail: "https://i.ytimg.com/vi/TUVcZfQe-Kw/hqdefault.jpg",
    durationSec: 203,
  },
  {
    id: "ApXoWvfEYVU",
    title: "Sunflower",
    artist: "Post Malone & Swae Lee",
    thumbnail: "https://i.ytimg.com/vi/ApXoWvfEYVU/hqdefault.jpg",
    durationSec: 158,
  },
  {
    id: "H5v3kku4y6Q",
    title: "As It Was",
    artist: "Harry Styles",
    thumbnail: "https://i.ytimg.com/vi/H5v3kku4y6Q/hqdefault.jpg",
    durationSec: 167,
  },
  {
    id: "mTRks_6kL_Y",
    title: "Leave the Door Open",
    artist: "Bruno Mars, Anderson .Paak, Silk Sonic",
    thumbnail: "https://i.ytimg.com/vi/mTRks_6kL_Y/hqdefault.jpg",
    durationSec: 242,
  },
  {
    id: "dyRsYk0LyA8",
    title: "bad guy",
    artist: "Billie Eilish",
    thumbnail: "https://i.ytimg.com/vi/dyRsYk0LyA8/hqdefault.jpg",
    durationSec: 194,
  },
  {
    id: "JGwWNGJdvx8",
    title: "Shape of You",
    artist: "Ed Sheeran",
    thumbnail: "https://i.ytimg.com/vi/JGwWNGJdvx8/hqdefault.jpg",
    durationSec: 234,
  },
  {
    id: "mRD0-GxqHVo",
    title: "Heat Waves",
    artist: "Glass Animals",
    thumbnail: "https://i.ytimg.com/vi/mRD0-GxqHVo/hqdefault.jpg",
    durationSec: 239,
  },
  {
    id: "dvgZkm1xWPE",
    title: "Viva La Vida",
    artist: "Coldplay",
    thumbnail: "https://i.ytimg.com/vi/dvgZkm1xWPE/hqdefault.jpg",
    durationSec: 242,
  },
  {
    id: "5NV6Rdv1a3w",
    title: "Get Lucky",
    artist: "Daft Punk ft. Pharrell Williams",
    thumbnail: "https://i.ytimg.com/vi/5NV6Rdv1a3w/hqdefault.jpg",
    durationSec: 248,
  },
  {
    id: "kJQP7kiw5Fk",
    title: "Despacito",
    artist: "Luis Fonsi ft. Daddy Yankee",
    thumbnail: "https://i.ytimg.com/vi/kJQP7kiw5Fk/hqdefault.jpg",
    durationSec: 230,
  },
  {
    id: "fJ9rUzIMcZQ",
    title: "Bohemian Rhapsody",
    artist: "Queen",
    thumbnail: "https://i.ytimg.com/vi/fJ9rUzIMcZQ/hqdefault.jpg",
    durationSec: 360,
  },
  {
    id: "OPf0YbXqDm0",
    title: "Uptown Funk",
    artist: "Mark Ronson ft. Bruno Mars",
    thumbnail: "https://i.ytimg.com/vi/OPf0YbXqDm0/hqdefault.jpg",
    durationSec: 270,
  },
];

const MUSIC_CONTEXT = {
  client: {
    clientName: "WEB_REMIX",
    clientVersion: "1.20241021.01.00",
    hl: "en",
    gl: "US",
  },
};

const IOS_CONTEXT = {
  client: {
    clientName: "IOS",
    clientVersion: "21.03.1",
    deviceMake: "Apple",
    deviceModel: "iPhone16,2",
    userAgent: "com.google.ios.youtube/21.03.1 (iPhone16,2; U; CPU iOS 18_2 like Mac OS X;)",
    osName: "iOS",
    osVersion: "18.2.22C152",
    hl: "en",
    gl: "US",
  },
};

/**
 * Fetch Top / Trending Music tracks for Cold Start (when the app opens)
 */
export async function fetchTrendingTracks(): Promise<Track[]> {
  try {
    const res = await fetch(`${YT_MUSIC_BASE}/browse`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://music.youtube.com",
        Referer: "https://music.youtube.com/",
      },
      body: JSON.stringify({
        context: MUSIC_CONTEXT,
        browseId: "FEmusic_charts",
      }),
    });

    const data = await res.json();
    const tracks: Track[] = [];

    // Parse sections from charts
    const sections =
      data.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer
        ?.content?.sectionListRenderer?.contents || [];

    for (const section of sections) {
      const shelf =
        section.musicCarouselShelfRenderer || section.musicShelfRenderer;
      if (!shelf) continue;

      const items = shelf.contents || [];
      for (const item of items) {
        const renderer =
          item.musicResponsiveListItemRenderer || item.musicTwoRowItemRenderer;
        if (!renderer) continue;

        const id =
          renderer.navigationEndpoint?.watchEndpoint?.videoId ||
          renderer.onTap?.watchEndpoint?.videoId ||
          renderer.playlistItemData?.videoId;

        if (!id) continue;

        const title =
          renderer.title?.runs?.[0]?.text ||
          renderer.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer
            ?.title?.runs?.[0]?.text ||
          "Unknown Title";

        const artist =
          renderer.subtitle?.runs?.[0]?.text ||
          renderer.flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer
            ?.title?.runs?.[0]?.text ||
          "Unknown Artist";

        const thumbnails =
          renderer.thumbnailRenderer?.musicThumbnailRenderer?.thumbnail
            ?.thumbnails ||
          renderer.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails ||
          [];

        const bestThumb =
          thumbnails.length > 0
            ? thumbnails[thumbnails.length - 1].url
            : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

        if (!tracks.some((t) => t.id === id)) {
          tracks.push({
            id,
            title,
            artist,
            thumbnail: bestThumb,
          });
        }
      }
    }

    if (tracks.length > 0) {
      return tracks;
    }
  } catch (err) {
    console.warn("Failed to fetch charts, using fallback trending search:", err);
  }

  // Fallback: search for top global hits, or return starter tracks
  try {
    const searchFallback = await searchTracks("Top Billboard Hits Today");
    if (searchFallback.length > 0) return searchFallback;
  } catch (e) {
    // ignore
  }

  return FALLBACK_STARTER_TRACKS;
}

/**
 * Fetch Related / Radio tracks seeded by a specific song
 * This returns ~50 genre-coherent songs matching the seed song's style.
 */
export async function fetchRadioTracks(seedVideoId: string): Promise<Track[]> {
  try {
    const res = await fetch(`${YT_MUSIC_BASE}/next`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://music.youtube.com",
        Referer: "https://music.youtube.com/",
      },
      body: JSON.stringify({
        context: MUSIC_CONTEXT,
        videoId: seedVideoId,
        playlistId: `RDAMVM${seedVideoId}`,
      }),
    });

    const data = await res.json();
    const queue =
      data.contents?.singleColumnMusicWatchNextResultsRenderer?.tabbedRenderer
        ?.watchNextTabbedResultsRenderer?.tabs?.[0]?.tabRenderer?.content
        ?.musicQueueRenderer?.content?.playlistPanelRenderer?.contents || [];

    const tracks: Track[] = [];

    for (const item of queue) {
      const r = item.playlistPanelVideoRenderer;
      if (!r || !r.videoId || r.videoId === seedVideoId) continue;

      const title = r.title?.runs?.[0]?.text || "Unknown Title";
      const artist = r.longBylineText?.runs?.[0]?.text || "Unknown Artist";
      const thumbnails = r.thumbnail?.thumbnails || [];
      const thumbnail =
        thumbnails.length > 0
          ? thumbnails[thumbnails.length - 1].url
          : `https://i.ytimg.com/vi/${r.videoId}/hqdefault.jpg`;

      // Extract duration if present
      let durationSec = 180;
      const lengthText = r.lengthText?.runs?.[0]?.text;
      if (lengthText) {
        const parts = lengthText.split(":").map(Number);
        if (parts.length === 2) {
          durationSec = parts[0] * 60 + parts[1];
        } else if (parts.length === 3) {
          durationSec = parts[0] * 3600 + parts[1] * 60 + parts[2];
        }
      }

      tracks.push({
        id: r.videoId,
        title,
        artist,
        thumbnail,
        durationSec,
      });
    }

    return tracks;
  } catch (err) {
    console.error("Failed to fetch radio tracks:", err);
    return [];
  }
}

/**
 * Search YouTube Music & YouTube with instantaneous song extraction
 */
export async function searchTracks(query: string): Promise<Track[]> {
  const tracks: Track[] = [];

  // 1. Try YouTube Music Search
  try {
    const res = await fetch(`${YT_MUSIC_BASE}/search`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://music.youtube.com",
        Referer: "https://music.youtube.com/",
      },
      body: JSON.stringify({
        context: MUSIC_CONTEXT,
        query,
      }),
    });

    const data = await res.json();
    const sections =
      data.contents?.tabbedSearchResultsRenderer?.tabs?.[0]?.tabRenderer
        ?.content?.sectionListRenderer?.contents || [];

    for (const sec of sections) {
      const shelf = sec.musicShelfRenderer || sec.musicCardShelfRenderer;
      if (!shelf || !shelf.contents) continue;

      for (const item of shelf.contents) {
        const r = item.musicResponsiveListItemRenderer;
        if (!r) continue;

        const col0 = r.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer;
        const col1 = r.flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer;

        const id =
          r.playlistItemData?.videoId ||
          col0?.text?.runs?.[0]?.navigationEndpoint?.watchEndpoint?.videoId ||
          col0?.title?.runs?.[0]?.navigationEndpoint?.watchEndpoint?.videoId ||
          r.overlay?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer?.playNavigationEndpoint?.watchEndpoint?.videoId;

        if (!id) continue;

        const title =
          col0?.text?.runs?.[0]?.text ||
          col0?.title?.runs?.[0]?.text ||
          "Unknown Title";

        const artist =
          col1?.text?.runs?.[0]?.text ||
          col1?.title?.runs?.[0]?.text ||
          "Unknown Artist";

        const thumbs =
          r.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || [];
        const thumbnail =
          thumbs.length > 0
            ? thumbs[thumbs.length - 1].url
            : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

        if (!tracks.some((t) => t.id === id)) {
          tracks.push({
            id,
            title,
            artist,
            thumbnail,
          });
        }
      }
    }
  } catch (err) {
    console.warn("YouTube Music search notice:", err);
  }

  // 2. Fallback / Enrichment via YouTube Search endpoint if fewer than 5 tracks found
  if (tracks.length < 5) {
    try {
      const ytSearchUrl = IS_WEB
        ? "http://localhost:8082/search_main"
        : "https://www.youtube.com/youtubei/v1/search";

      const resYt = await fetch(ytSearchUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          context: {
            client: {
              clientName: "WEB",
              clientVersion: "2.20241021.01.00",
              hl: "en",
              gl: "US",
            },
          },
          query: `${query} music`,
        }),
      });

      const dataYt = await resYt.json();
      const items =
        dataYt.contents?.twoColumnSearchResultsRenderer?.primaryContents
          ?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents || [];

      for (const item of items) {
        const v = item.videoRenderer;
        if (!v || !v.videoId) continue;

        const id = v.videoId;
        const title = v.title?.runs?.[0]?.text || "Unknown Title";
        const artist = v.ownerText?.runs?.[0]?.text || "YouTube Music";
        const thumbs = v.thumbnail?.thumbnails || [];
        const thumbnail =
          thumbs.length > 0
            ? thumbs[thumbs.length - 1].url
            : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

        if (!tracks.some((t) => t.id === id)) {
          tracks.push({
            id,
            title,
            artist,
            thumbnail,
          });
        }
      }
    } catch (e) {
      console.warn("YouTube web search fallback notice:", e);
    }
  }

  return tracks;
}

/**
 * Resolve Direct Ad-Free Audio Stream URL
 * 1. On localhost, uses high-speed direct stream proxy
 * 2. On live web, uses direct Invidious streaming API
 * 3. Falls back to iOS InnerTube player
 */
export async function resolveAudioStream(
  videoId: string
): Promise<string | null> {
  // 1. Localhost proxy for fast local playback
  if (isLocalhost) {
    return `http://localhost:8082/audio?v=${videoId}`;
  }

  // 2. Production web: Query public ad-free streaming endpoints
  if (IS_WEB) {
    const streamGateways = [
      "https://yt.chocolatemoo53.com",
      "https://invidious.nerdvpn.de",
    ];

    for (const gw of streamGateways) {
      try {
        const res = await fetch(`${gw}/api/v1/videos/${videoId}`, {
          signal: AbortSignal.timeout(3500),
        });
        if (res.ok) {
          const data = await res.json();
          const adaptive = data.adaptiveFormats || [];
          const audioFormats = adaptive.filter(
            (f: any) =>
              (f.type?.includes("audio") || f.mimeType?.includes("audio")) &&
              f.url
          );
          if (audioFormats.length > 0) {
            audioFormats.sort(
              (a: any, b: any) => (b.bitrate || 0) - (a.bitrate || 0)
            );
            return audioFormats[0].url;
          }
          const format18 = data.formatStreams?.find(
            (f: any) => f.itag === "18" && f.url
          );
          if (format18?.url) return format18.url;
        }
      } catch (e) {
        // Fallback to next gateway
      }
    }
    return null;
  }

  try {
    const res = await fetch(`${YT_MAIN_BASE}/player`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "com.google.ios.youtube/21.03.1 (iPhone16,2; U; CPU iOS 18_2 like Mac OS X;)",
      },
      body: JSON.stringify({
        context: IOS_CONTEXT,
        videoId,
      }),
    });

    const data = await res.json();
    if (data.playabilityStatus?.status !== "OK") {
      console.warn(
        `Track ${videoId} not playable:`,
        data.playabilityStatus?.reason
      );
      return null;
    }

    const adaptive = data.streamingData?.adaptiveFormats || [];
    const audioFormats = adaptive.filter(
      (f: any) => f.mimeType && f.mimeType.startsWith("audio/") && f.url
    );

    if (audioFormats.length === 0) {
      console.warn(`No direct audio stream found for ${videoId}`);
      return null;
    }

    // Prefer highest bitrate audio
    audioFormats.sort((a: any, b: any) => (b.bitrate || 0) - (a.bitrate || 0));
    return audioFormats[0].url;
  } catch (err) {
    console.error(`Failed to resolve audio stream for ${videoId}:`, err);
    return null;
  }
}
